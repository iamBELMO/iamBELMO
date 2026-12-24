-- BMOX Production Launch hardening
-- Authenticated-user controls, saved-search alerts, hiring workflow, messaging safety,
-- private attachments, privacy controls, client telemetry, and account lifecycle requests.

create table if not exists public.privacy_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  show_city boolean not null default true,
  show_avatar boolean not null default true,
  allow_direct_messages boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger privacy_settings_set_updated_at
before update on public.privacy_settings
for each row execute function public.set_updated_at();

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  query text not null default '',
  location_slug text,
  specialization_slug text,
  work_mode public.work_mode,
  employment_type public.employment_type,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_search_name_length check (char_length(name) between 2 and 120),
  constraint saved_search_query_length check (char_length(query) <= 160)
);

create index if not exists saved_searches_user_active_idx
on public.saved_searches (user_id, is_active, created_at desc);

create trigger saved_searches_set_updated_at
before update on public.saved_searches
for each row execute function public.set_updated_at();

create table if not exists public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null,
  created_at timestamptz not null default now(),
  constraint application_note_body_length check (char_length(body) between 1 and 4000)
);

create index if not exists application_notes_application_created_idx
on public.application_notes (application_id, created_at desc);

create table if not exists public.application_interviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  starts_at timestamptz not null,
  duration_minutes integer not null default 30,
  location_type text not null,
  location_text text,
  notes text,
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint application_interview_duration check (duration_minutes between 10 and 480),
  constraint application_interview_location_type check (location_type in ('video', 'phone', 'onsite')),
  constraint application_interview_status check (status in ('scheduled', 'completed', 'cancelled', 'no_show')),
  constraint application_interview_location_length check (location_text is null or char_length(location_text) <= 500),
  constraint application_interview_notes_length check (notes is null or char_length(notes) <= 4000)
);

create index if not exists application_interviews_application_starts_idx
on public.application_interviews (application_id, starts_at desc);

create trigger application_interviews_set_updated_at
before update on public.application_interviews
for each row execute function public.set_updated_at();

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_user_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_user_id)
);

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  category text not null,
  details text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  constraint user_report_not_self check (reporter_id <> reported_user_id),
  constraint user_report_category check (category in ('spam', 'harassment', 'fraud', 'unsafe', 'other')),
  constraint user_report_status check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  constraint user_report_details_length check (details is null or char_length(details) <= 4000)
);

create index if not exists user_reports_reporter_created_idx
on public.user_reports (reporter_id, created_at desc);

create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  created_at timestamptz not null default now(),
  constraint message_attachment_size check (size_bytes > 0 and size_bytes <= 15728640),
  constraint message_attachment_name_length check (char_length(file_name) between 1 and 255)
);

create index if not exists message_attachments_message_idx
on public.message_attachments (message_id, created_at);

create table if not exists public.account_deletion_requests (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'requested',
  requested_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint account_deletion_request_status check (status in ('requested', 'processing', 'cancelled', 'completed'))
);

create trigger account_deletion_requests_set_updated_at
before update on public.account_deletion_requests
for each row execute function public.set_updated_at();

create table if not exists public.client_errors (
  id bigint generated by default as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  route text,
  message text not null,
  stack text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint client_error_route_length check (route is null or char_length(route) <= 240),
  constraint client_error_message_length check (char_length(message) <= 2000),
  constraint client_error_stack_length check (stack is null or char_length(stack) <= 8000)
);

create index if not exists client_errors_created_idx on public.client_errors (created_at desc);
create index if not exists client_errors_user_created_idx on public.client_errors (user_id, created_at desc);

-- One safe public projection for hiring discovery. Privacy preferences are applied server-side.
create or replace function public.get_discoverable_candidate_profiles()
returns table (
  id uuid,
  full_name text,
  headline text,
  city text,
  proof_score numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.full_name,
    p.headline,
    case when coalesce(ps.show_city, true) then p.city else null end as city,
    cp.proof_score
  from public.profiles p
  join public.candidate_profiles cp on cp.user_id = p.id
  left join public.privacy_settings ps on ps.user_id = p.id
  where p.account_type = 'candidate'
    and p.is_discoverable;
$$;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;

  update public.conversation_members
  set last_read_at = now()
  where conversation_id = p_conversation_id
    and user_id = auth.uid();

  if not found then raise exception 'Conversation access denied.'; end if;
end;
$$;

create or replace function public.get_unread_conversation_counts()
returns table (conversation_id uuid, unread_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    cm.conversation_id,
    count(m.id)::bigint as unread_count
  from public.conversation_members cm
  left join public.messages m
    on m.conversation_id = cm.conversation_id
   and m.sender_id <> cm.user_id
   and m.created_at > coalesce(cm.last_read_at, cm.joined_at)
   and m.deleted_at is null
  where cm.user_id = auth.uid()
  group by cm.conversation_id;
$$;

create or replace function public.start_direct_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_conversation_id uuid;
begin
  if current_user_id is null then raise exception 'Authentication is required.'; end if;
  if p_other_user_id is null or p_other_user_id = current_user_id then
    raise exception 'Choose another BMOX member.';
  end if;

  if not exists (
    select 1
    from public.profiles p
    left join public.privacy_settings ps on ps.user_id = p.id
    where p.id = p_other_user_id
      and p.is_discoverable
      and coalesce(ps.allow_direct_messages, true)
  ) then
    raise exception 'This member is not accepting direct messages.';
  end if;

  if exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = current_user_id and ub.blocked_user_id = p_other_user_id)
       or (ub.blocker_id = p_other_user_id and ub.blocked_user_id = current_user_id)
  ) then
    raise exception 'Messaging is unavailable between these accounts.';
  end if;

  select c.id into target_conversation_id
  from public.conversations c
  where c.type = 'direct'
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = c.id and cm.user_id = current_user_id
    )
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = c.id and cm.user_id = p_other_user_id
    )
    and (select count(*) from public.conversation_members cm where cm.conversation_id = c.id) = 2
  limit 1;

  if target_conversation_id is null then
    insert into public.conversations (type, created_by)
    values ('direct', current_user_id)
    returning id into target_conversation_id;

    insert into public.conversation_members (conversation_id, user_id)
    values
      (target_conversation_id, current_user_id),
      (target_conversation_id, p_other_user_id);
  end if;

  return target_conversation_id;
end;
$$;

create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;

  insert into public.account_deletion_requests (user_id, status, requested_at)
  values (auth.uid(), 'requested', now())
  on conflict (user_id) do update
    set status = 'requested', requested_at = now(), updated_at = now()
  returning requested_at into requested;

  return requested;
end;
$$;

create or replace function public.get_my_data_export()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'generated_at', now(),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'candidate_profile', (select to_jsonb(cp) from public.candidate_profiles cp where cp.user_id = auth.uid()),
    'privacy_settings', (select to_jsonb(ps) from public.privacy_settings ps where ps.user_id = auth.uid()),
    'applications', coalesce((select jsonb_agg(to_jsonb(a) order by a.submitted_at desc) from public.applications a where a.candidate_id = auth.uid()), '[]'::jsonb),
    'saved_jobs', coalesce((select jsonb_agg(to_jsonb(sj) order by sj.created_at desc) from public.saved_jobs sj where sj.user_id = auth.uid()), '[]'::jsonb),
    'saved_searches', coalesce((select jsonb_agg(to_jsonb(ss) order by ss.created_at desc) from public.saved_searches ss where ss.user_id = auth.uid()), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(to_jsonb(pr) order by pr.created_at desc) from public.projects pr where pr.owner_id = auth.uid()), '[]'::jsonb),
    'work_experiences', coalesce((select jsonb_agg(to_jsonb(we) order by we.started_on desc) from public.work_experiences we where we.user_id = auth.uid()), '[]'::jsonb)
  )
  where auth.uid() is not null;
$$;

create or replace function public.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'active'
     or (tg_op = 'UPDATE' and old.status = 'active') then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  select
    ss.user_id,
    'job_match'::public.notification_type,
    'A saved BMOX search has a new match',
    new.title || case when new.city is not null then ' · ' || new.city else '' end,
    jsonb_build_object('job_id', new.id, 'saved_search_id', ss.id)
  from public.saved_searches ss
  left join public.locations l on l.id = new.location_id
  left join public.specializations s on s.id = new.specialization_id
  left join public.companies c on c.id = new.company_id
  where ss.is_active
    and (ss.work_mode is null or ss.work_mode = new.work_mode)
    and (ss.employment_type is null or ss.employment_type = new.employment_type)
    and (ss.location_slug is null or ss.location_slug = l.slug or new.work_mode = 'remote')
    and (ss.specialization_slug is null or ss.specialization_slug = s.slug)
    and (
      btrim(ss.query) = ''
      or lower(new.title || ' ' || coalesce(new.description, '') || ' ' || coalesce(c.name, ''))
         like '%' || lower(btrim(ss.query)) || '%'
    )
    and not exists (
      select 1 from public.notifications n
      where n.user_id = ss.user_id
        and n.type = 'job_match'
        and n.data ->> 'job_id' = new.id::text
        and n.data ->> 'saved_search_id' = ss.id::text
    );

  return new;
end;
$$;

drop trigger if exists jobs_notify_saved_search_matches on public.jobs;
create trigger jobs_notify_saved_search_matches
after insert or update of status on public.jobs
for each row execute function public.notify_saved_search_matches();

alter table public.privacy_settings enable row level security;
alter table public.saved_searches enable row level security;
alter table public.application_notes enable row level security;
alter table public.application_interviews enable row level security;
alter table public.user_blocks enable row level security;
alter table public.user_reports enable row level security;
alter table public.message_attachments enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.client_errors enable row level security;

drop policy if exists "Users read their privacy settings" on public.privacy_settings;
create policy "Users read their privacy settings" on public.privacy_settings
for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users create their privacy settings" on public.privacy_settings;
create policy "Users create their privacy settings" on public.privacy_settings
for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users update their privacy settings" on public.privacy_settings;
create policy "Users update their privacy settings" on public.privacy_settings
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Users manage their saved searches" on public.saved_searches;
create policy "Users manage their saved searches" on public.saved_searches
for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Hiring teams read application notes" on public.application_notes;
create policy "Hiring teams read application notes" on public.application_notes
for select to authenticated using (
  exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
);
drop policy if exists "Hiring teams create application notes" on public.application_notes;
create policy "Hiring teams create application notes" on public.application_notes
for insert to authenticated with check (
  author_id = auth.uid()
  and exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
);
drop policy if exists "Authors delete application notes" on public.application_notes;
create policy "Authors delete application notes" on public.application_notes
for delete to authenticated using (author_id = auth.uid());

drop policy if exists "Hiring teams read application interviews" on public.application_interviews;
create policy "Hiring teams read application interviews" on public.application_interviews
for select to authenticated using (
  exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
);
drop policy if exists "Hiring teams create application interviews" on public.application_interviews;
create policy "Hiring teams create application interviews" on public.application_interviews
for insert to authenticated with check (
  created_by = auth.uid()
  and exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
);
drop policy if exists "Hiring teams update application interviews" on public.application_interviews;
create policy "Hiring teams update application interviews" on public.application_interviews
for update to authenticated using (
  exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
) with check (
  exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.id = application_id and public.can_manage_company(j.company_id)
  )
);

drop policy if exists "Users manage their blocks" on public.user_blocks;
create policy "Users manage their blocks" on public.user_blocks
for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

drop policy if exists "Users read their reports" on public.user_reports;
create policy "Users read their reports" on public.user_reports
for select to authenticated using (reporter_id = auth.uid());
drop policy if exists "Users create reports" on public.user_reports;
create policy "Users create reports" on public.user_reports
for insert to authenticated with check (
  reporter_id = auth.uid()
  and (conversation_id is null or public.is_conversation_member(conversation_id))
);

drop policy if exists "Members read message attachments" on public.message_attachments;
create policy "Members read message attachments" on public.message_attachments
for select to authenticated using (public.is_conversation_member(conversation_id));
drop policy if exists "Members create message attachments" on public.message_attachments;
create policy "Members create message attachments" on public.message_attachments
for insert to authenticated with check (
  uploader_id = auth.uid()
  and public.is_conversation_member(conversation_id)
  and exists (
    select 1 from public.messages m
    where m.id = message_id
      and m.conversation_id = message_attachments.conversation_id
      and m.sender_id = auth.uid()
  )
);
drop policy if exists "Uploaders delete message attachments" on public.message_attachments;
create policy "Uploaders delete message attachments" on public.message_attachments
for delete to authenticated using (uploader_id = auth.uid());

drop policy if exists "Users read their deletion request" on public.account_deletion_requests;
create policy "Users read their deletion request" on public.account_deletion_requests
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users submit client errors" on public.client_errors;
create policy "Users submit client errors" on public.client_errors
for insert to authenticated with check (user_id is null or user_id = auth.uid());
drop policy if exists "Anonymous users submit client errors" on public.client_errors;
create policy "Anonymous users submit client errors" on public.client_errors
for insert to anon with check (user_id is null);

-- Blocked accounts cannot send messages even from a modified client.
drop policy if exists "Members send messages" on public.messages;
create policy "Members send messages" on public.messages
for insert to authenticated
with check (
  sender_id = auth.uid()
  and public.is_conversation_member(conversation_id)
  and not exists (
    select 1
    from public.conversation_members cm
    join public.user_blocks ub
      on (ub.blocker_id = auth.uid() and ub.blocked_user_id = cm.user_id)
      or (ub.blocker_id = cm.user_id and ub.blocked_user_id = auth.uid())
    where cm.conversation_id = messages.conversation_id
      and cm.user_id <> auth.uid()
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'message-attachments',
  'message-attachments',
  false,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Members read message attachment files" on storage.objects;
create policy "Members read message attachment files" on storage.objects
for select to authenticated using (
  bucket_id = 'message-attachments'
  and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id::text = (storage.foldername(name))[1]
      and cm.user_id = auth.uid()
  )
);

drop policy if exists "Members upload message attachment files" on storage.objects;
create policy "Members upload message attachment files" on storage.objects
for insert to authenticated with check (
  bucket_id = 'message-attachments'
  and (storage.foldername(name))[2] = auth.uid()::text
  and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id::text = (storage.foldername(name))[1]
      and cm.user_id = auth.uid()
  )
);

drop policy if exists "Members delete their message attachment files" on storage.objects;
create policy "Members delete their message attachment files" on storage.objects
for delete to authenticated using (
  bucket_id = 'message-attachments'
  and (storage.foldername(name))[2] = auth.uid()::text
);

grant select, insert, update, delete on public.privacy_settings to authenticated;
grant select, insert, update, delete on public.saved_searches to authenticated;
grant select, insert, delete on public.application_notes to authenticated;
grant select, insert, update on public.application_interviews to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert on public.user_reports to authenticated;
grant select, insert, delete on public.message_attachments to authenticated;
grant select on public.account_deletion_requests to authenticated;
grant insert on public.client_errors to anon, authenticated;
grant usage, select on sequence public.client_errors_id_seq to anon, authenticated;

grant execute on function public.get_discoverable_candidate_profiles() to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.get_unread_conversation_counts() to authenticated;
grant execute on function public.start_direct_conversation(uuid) to authenticated;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.get_my_data_export() to authenticated;
