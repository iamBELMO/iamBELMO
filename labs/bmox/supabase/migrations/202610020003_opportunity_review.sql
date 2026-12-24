begin;
alter table public.jobs add column review_state text not null default 'pending' check(review_state in ('pending','approved','returned'));
alter table public.jobs add column review_note text;
alter table public.jobs add column review_version integer not null default 1;
-- Already published jobs keep their current visibility. Future publication is reviewed.
update public.jobs set review_state='approved' where status='active';
create function public.enforce_opportunity_review() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.title,new.description,new.company_id,new.salary_min,new.salary_max,new.requirements,new.responsibilities) is distinct from
 (old.title,old.description,old.company_id,old.salary_min,old.salary_max,old.requirements,old.responsibilities) then
  new.review_state:='pending'; new.review_note:=null; new.review_version:=old.review_version+1;
 end if;
 if new.status='active' and new.review_state<>'approved' then new.status:='paused'; new.published_at:=null; end if;
 return new;
end; $$;
create trigger jobs_publication_review before insert or update on public.jobs for each row execute function public.enforce_opportunity_review();
create function public.platform_job_queue() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.require_platform_scope('jobs');
 return coalesce((select jsonb_agg(r) from (select j.id,j.title,j.description,j.review_state,j.review_version,j.review_note,j.created_at,c.name company,
   char_length(coalesce(j.description,''))<80 as incomplete,
   exists(select 1 from public.jobs other where other.company_id=j.company_id and other.id<>j.id and lower(trim(other.title))=lower(trim(j.title)) and other.status in ('active','paused')) as possible_duplicate
 from public.jobs j join public.companies c on c.id=j.company_id where j.review_state='pending' and j.status='paused' order by j.created_at,j.id limit 100)r),'[]');
end; $$;
create function public.platform_decide_job(p_id uuid,p_version integer,p_approve boolean,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare j public.jobs;
begin
 perform public.require_platform_scope('jobs',true);
 select * into j from public.jobs where id=p_id for update;
 if not found or j.review_version is distinct from p_version or j.review_state<>'pending' or j.status<>'paused' then raise exception using errcode='PT409',message='Opportunity changed. Reload the queue'; end if;
 if p_approve is null then raise exception 'Decision required'; end if;
 if p_approve and (j.admin_hidden or char_length(coalesce(j.description,''))<80 or j.expires_at<=now()) then raise exception 'Resolve the hold, description or expiry before approval'; end if;
 update public.jobs set review_state=case when p_approve then 'approved' else 'returned' end,review_note=p_reason,review_version=review_version+1,
 status=case when p_approve then 'active'::public.job_status else 'draft'::public.job_status end,published_at=case when p_approve then now() else null end where id=p_id;
 perform public.record_platform_action('publication_review','job',p_id,p_reason,jsonb_build_object('state',j.review_state),jsonb_build_object('approved',p_approve));
end; $$;
create function public.resubmit_opportunity(p_id uuid,p_version integer,p_description text) returns void language plpgsql security definer set search_path='' as $$
declare j public.jobs;
begin
 select * into j from public.jobs where id=p_id for update;
 if not found or not public.can_manage_company(j.company_id) then raise exception using errcode='42501',message='Hiring team required'; end if;
 if j.review_version is distinct from p_version or j.admin_hidden or j.status not in ('draft','paused') then raise exception using errcode='PT409',message='Opportunity changed or held by moderation'; end if;
 if char_length(trim(p_description)) not between 80 and 10000 then raise exception 'Description must be 80–10000 characters'; end if;
 update public.jobs set description=trim(p_description),review_state='pending',review_note=null,review_version=review_version+1,status='paused' where id=p_id;
end; $$;
revoke all on function public.resubmit_opportunity(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.resubmit_opportunity(uuid,integer,text) to authenticated;
revoke all on function public.enforce_opportunity_review(),public.platform_job_queue(),public.platform_decide_job(uuid,integer,boolean,text) from public,anon,authenticated;
grant execute on function public.platform_job_queue(),public.platform_decide_job(uuid,integer,boolean,text) to authenticated;
commit;
