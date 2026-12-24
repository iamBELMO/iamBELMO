begin;
create table public.preparation_workspaces (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
 scope text not null check(scope='general' or scope ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
 document jsonb not null default '{}' check(jsonb_typeof(document)='object' and octet_length(document::text)<=400000),
 version integer not null default 1,
 shared_entries jsonb not null default '{}',
 updated_at timestamptz not null default now(),
 unique(user_id,scope)
);
alter table public.preparation_workspaces enable row level security;
create policy "Private preparation reads" on public.preparation_workspaces for select to authenticated using(user_id=auth.uid());
create policy "Private preparation deletion" on public.preparation_workspaces for delete to authenticated using(user_id=auth.uid());
grant select,delete on public.preparation_workspaces to authenticated;
-- Writes use compare-and-swap. A stale tab must never overwrite newer work.
create function public.save_preparation(p_scope text,p_document jsonb,p_version integer)
returns public.preparation_workspaces language plpgsql security definer set search_path=public as $$
declare saved public.preparation_workspaces;
begin
 if auth.uid() is null or not exists(select 1 from candidate_profiles where user_id=auth.uid()) then raise exception 'Candidate account required' using errcode='42501'; end if;
 if jsonb_typeof(p_document) is distinct from 'object' or octet_length(p_document::text)>400000 or p_version is null or p_version<0 then raise exception 'Invalid preparation document' using errcode='22023'; end if;
 if p_version=0 then
  insert into preparation_workspaces(user_id,scope,document) values(auth.uid(),p_scope,p_document) on conflict(user_id,scope) do nothing returning * into saved;
 else
  update preparation_workspaces set document=p_document,version=version+1,updated_at=now() where user_id=auth.uid() and scope=p_scope and version=p_version returning * into saved;
 end if;
 if saved.id is null then raise exception 'Preparation changed in another tab. Reload before saving.' using errcode='40001'; end if;
 return saved;
end $$;
revoke all on function public.save_preparation(text,jsonb,integer) from public;
grant execute on function public.save_preparation(text,jsonb,integer) to authenticated;
-- Only an explicit practice snapshot is shared. Interview answers remain in the private workspace.
create function public.share_preparation_practice(p_workspace uuid,p_field text,p_title text,p_version integer)
returns uuid language plpgsql security definer set search_path=public as $$
declare w preparation_workspaces; result uuid; mission text;
begin
 select * into w from preparation_workspaces where id=p_workspace and user_id=auth.uid() for update;
 if not found then raise exception 'Workspace not found' using errcode='42501'; end if;
 if p_version is distinct from w.version then raise exception 'Preparation changed. Reload and preview the current version before sharing.' using errcode='40001'; end if;
 mission:=w.document->>'mission';
 if mission is null or mission not in ('brief','ledger','campaign','lesson') then raise exception 'Unknown mission'; end if;
 result:=(w.shared_entries->>mission)::uuid;
 if result is not null and exists(select 1 from professional_entries where id=result and user_id=auth.uid()) then return result; end if;
 if char_length(coalesce(w.document->>'solution',''))<40 then raise exception 'Write a practice solution first'; end if;
 insert into professional_entries(user_id,field_slug,kind,title,organization,description)
 values(auth.uid(),p_field,'practice',p_title,'BMOX · Self-reviewed simulation',left(w.document->>'solution',2000)) returning id into result;
 update preparation_workspaces set shared_entries=jsonb_set(shared_entries,array[mission],to_jsonb(result::text)) where id=w.id;
 return result;
end $$;
revoke all on function public.share_preparation_practice(uuid,text,text,integer) from public;
grant execute on function public.share_preparation_practice(uuid,text,text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
