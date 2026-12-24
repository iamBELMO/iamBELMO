begin;
create table public.account_restrictions(
 user_id uuid primary key references public.profiles(id),until_at timestamptz not null,
 reason text not null check(char_length(reason) between 5 and 1000),revision integer not null default 1,
 updated_at timestamptz not null default now()
);
create table public.account_appeals(
 user_id uuid primary key references public.profiles(id),body text not null check(char_length(body) between 10 and 3000),
 status text not null default 'open' check(status in ('open','reviewed')),reply text,
 updated_at timestamptz not null default now()
);
alter table public.account_restrictions enable row level security;
alter table public.account_appeals enable row level security;
revoke all on public.account_restrictions,public.account_appeals from public,anon,authenticated;
create policy own_restriction on public.account_restrictions for select to authenticated using(user_id=auth.uid());
create policy own_appeal on public.account_appeals for select to authenticated using(user_id=auth.uid());
grant select on public.account_restrictions,public.account_appeals to authenticated;

create function public.enforce_account_restriction() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.account_restrictions where user_id=auth.uid() and until_at>now()) then
  raise exception using errcode='PT423',message='Account activity is temporarily restricted. Open Account review in Settings to appeal.';
 end if;
 if tg_op='DELETE' then return old; end if; return new;
end; $$;
-- Apply to direct writes AND writes through existing SECURITY DEFINER RPCs.
-- Reading, signing out and submitting an appeal remain available.
do $$ declare t record; begin
 for t in select tablename from pg_tables where schemaname='public' and tablename not in
 ('account_restrictions','account_appeals','platform_staff','platform_audit_log') loop
 execute format('create trigger account_activity_guard before insert or update or delete on public.%I for each row execute function public.enforce_account_restriction()',t.tablename);
 end loop;
end $$;

create function public.submit_account_appeal(p_body text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.account_restrictions where user_id=auth.uid() and until_at>now()) then raise exception 'No current restriction'; end if;
 insert into public.account_appeals(user_id,body) values(auth.uid(),trim(p_body)) on conflict(user_id) do update set body=excluded.body,status='open',reply=null,updated_at=now();
end; $$;
create function public.platform_restrict_account(p_user uuid,p_days integer,p_reason text,p_expected integer) returns void
language plpgsql security definer set search_path='' as $$
declare r public.account_restrictions;
begin
 perform public.require_platform_scope('accounts',true);
 if p_user=auth.uid() or exists(select 1 from public.platform_staff where user_id=p_user) then raise exception 'Staff accounts must not be restricted here'; end if;
 if p_days is null or p_days not between 0 and 90 then raise exception 'Duration must be 0–90 days'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,1));
 select * into r from public.account_restrictions where user_id=p_user for update;
 if coalesce(r.revision,0) is distinct from p_expected then raise exception using errcode='PT409',message='Restriction changed. Reload first'; end if;
 insert into public.account_restrictions(user_id,until_at,reason) values(p_user,now()+make_interval(days=>p_days),p_reason)
 on conflict(user_id) do update set until_at=excluded.until_at,reason=excluded.reason,revision=account_restrictions.revision+1,updated_at=now();
 perform public.record_platform_action(case when p_days=0 then 'restore_activity' else 'restrict_activity' end,'user',p_user,p_reason,coalesce(to_jsonb(r),'{}'),jsonb_build_object('days',p_days));
end; $$;
create function public.platform_account_review(p_user uuid,p_reply text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform public.require_platform_scope('appeals',p_reply is not null);
 if p_reply is not null then
  if char_length(trim(p_reply)) not between 5 and 1000 then raise exception 'Reply must be 5–1000 characters'; end if;
  update public.account_appeals set reply=trim(p_reply),status='reviewed',updated_at=now() where user_id=p_user;
  if not found then raise exception 'Appeal not found'; end if;
  perform public.record_platform_action('reply_appeal','user',p_user,p_reply,'{}','{}');
 end if;
 return jsonb_build_object('restriction',(select to_jsonb(r) from public.account_restrictions r where user_id=p_user),'appeal',(select to_jsonb(a) from public.account_appeals a where user_id=p_user));
end; $$;
create function public.platform_appeal_queue() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.require_platform_scope('appeals');
 return coalesce((select jsonb_agg(r) from(select a.user_id,a.body,a.updated_at,u.email from public.account_appeals a join auth.users u on u.id=a.user_id where a.status='open' order by a.updated_at limit 100)r),'[]');
end; $$;
revoke all on function public.platform_appeal_queue() from public,anon,authenticated;
grant execute on function public.platform_appeal_queue() to authenticated;
revoke all on function public.enforce_account_restriction(),public.submit_account_appeal(text),public.platform_restrict_account(uuid,integer,text,integer),public.platform_account_review(uuid,text) from public,anon,authenticated;
grant execute on function public.submit_account_appeal(text),public.platform_restrict_account(uuid,integer,text,integer),public.platform_account_review(uuid,text) to authenticated;
commit;
