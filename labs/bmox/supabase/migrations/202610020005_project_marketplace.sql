begin;

-- First release coordinates requests and delivery. It does not collect or certify payments.
create table public.market_projects (
 id uuid primary key, owner_id uuid not null references public.profiles(id),
 title text not null check(char_length(title) between 4 and 120),
 summary text not null default '' check(char_length(summary)<=240),
 description text not null default '' check(char_length(description)<=10000),
 field_slug text not null references public.career_fields(slug),
 kind text not null check(kind in ('software','hardware','design','research','education','other')),
 tools text[] not null default '{}' check(cardinality(tools)<=15),
 price numeric(10,2) not null check(price>=0 and price<=50000),
 hours numeric(8,1) not null check(hours>=0 and hours<=100000),
 deliverables text not null default '' check(char_length(deliverables)<=4000),
 requirements text not null default '' check(char_length(requirements)<=3000),
 support text not null default '' check(char_length(support)<=2000),
 license text not null check(license in ('personal','commercial')),
 demo_url text not null default '', video_url text not null default '',
 preview_paths text[] not null default '{}' check(cardinality(preview_paths)<=6),
 rights_confirmed boolean not null default false,
 status text not null default 'draft' check(status in ('draft','pending','published','returned','hidden','archived')),
 review_note text not null default '', featured boolean not null default false,
 revision integer not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(demo_url='' or (demo_url ~ '^https://[^[:space:]/@]+([/?#][^[:space:]]*)?$' and char_length(demo_url)<=2000)),
 check(video_url='' or (video_url ~ '^https://[^[:space:]/@]+([/?#][^[:space:]]*)?$' and char_length(video_url)<=2000))
);
create index market_catalog on public.market_projects(status,field_slug,created_at desc,id);
create index market_owners on public.market_projects(owner_id,updated_at desc);
create table public.market_team (
 project_id uuid not null references public.market_projects(id), user_id uuid not null references public.profiles(id),
 contribution text not null check(char_length(contribution) between 3 and 240),
 consent text not null default 'pending' check(consent in ('pending','accepted','declined')),
 primary key(project_id,user_id)
);
create table public.market_orders (
 id uuid primary key, project_id uuid not null references public.market_projects(id),
 buyer_id uuid not null references public.profiles(id), seller_id uuid not null references public.profiles(id),
 mode text not null check(mode in ('ready','custom','similar')),
 request text not null check(char_length(request) between 10 and 4000),
 snapshot jsonb not null,
 status text not null default 'requested' check(status in ('requested','quoted','accepted','delivered','completed','disputed','cancelled','declined')),
 quote jsonb, delivery jsonb, revision integer not null default 1, revisions_used integer not null default 0,
 due_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(buyer_id<>seller_id)
);
create index market_buyer_orders on public.market_orders(buyer_id,updated_at desc,id);
create index market_seller_orders on public.market_orders(seller_id,updated_at desc,id);
create unique index market_one_active_request on public.market_orders(project_id,buyer_id) where status in ('requested','quoted','accepted','delivered','disputed');
create table public.market_messages (
 id uuid primary key, seq bigint generated always as identity unique,
 order_id uuid not null references public.market_orders(id), sender_id uuid not null references public.profiles(id),
 kind text not null check(kind in ('message','event')),
 body text not null check(char_length(body) between 1 and case when kind='event' then 5000 else 4000 end), created_at timestamptz not null default now()
);
create index market_order_messages on public.market_messages(order_id,seq desc);
create table public.market_reviews (
 order_id uuid primary key references public.market_orders(id), project_id uuid not null references public.market_projects(id),
 buyer_id uuid not null references public.profiles(id), rating integer not null check(rating between 1 and 5),
 body text not null check(char_length(body) between 20 and 1500), created_at timestamptz not null default now()
);
create index market_reviews_project on public.market_reviews(project_id,created_at desc);
create index market_team_user on public.market_team(user_id,project_id);
create index market_disputes on public.market_orders(status,updated_at,id);
create table public.market_reports (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.market_projects(id),
 reporter_id uuid not null references public.profiles(id), reason text not null check(char_length(reason) between 10 and 3000),
 status text not null default 'open' check(status in ('open','resolved')), resolution text,
 revision integer not null default 1, created_at timestamptz not null default now()
);
create unique index market_open_report on public.market_reports(project_id,reporter_id) where status='open';

-- No client table writes: all mutations validate the actor, transition and expected revision.
do $$ declare t text; begin
 foreach t in array array['market_projects','market_team','market_orders','market_messages','market_reviews','market_reports'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('create trigger account_activity_guard before insert or update or delete on public.%I for each row execute function public.enforce_account_restriction()',t);
 end loop;
end $$;

create function public.market_actor() returns uuid language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=now())) then
 raise exception using errcode='42501',message='Sign in with an active confirmed account'; end if;
 if exists(select 1 from public.account_restrictions where user_id=auth.uid() and until_at>now()) then
 raise exception using errcode='PT423',message='Account activity is temporarily restricted'; end if;
 return auth.uid();
end; $$;
create function public.market_seller_active(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=now()))
 and not exists(select 1 from public.account_restrictions where user_id=p_user and until_at>now());
$$;
create function public.market_normalize(p_text text) returns text language sql immutable set search_path='' as $$
 select lower(translate(regexp_replace(coalesce(p_text,''),'[ًٌٍَُِّْٰـ]','','g'),'أإآٱى','ااااي'));
$$;
create function public.market_project_json(p public.market_projects) returns jsonb language sql stable security definer set search_path='' as $$
 select (to_jsonb(p)-'review_note'-'rights_confirmed') || jsonb_build_object(
 'review_note',case when p.owner_id=auth.uid() or public.current_platform_role() in ('platform_owner','platform_admin','moderator') then p.review_note else '' end,
 'rights_confirmed',case when p.owner_id=auth.uid() then p.rights_confirmed else false end,
 'seller_name',(select full_name from public.profiles where id=p.owner_id),
 'team',coalesce((select jsonb_agg(jsonb_build_object('user_id',t.user_id,'name',u.full_name,'contribution',t.contribution,'consent',t.consent) order by u.full_name)
 from public.market_team t join public.profiles u on u.id=t.user_id where t.project_id=p.id and (t.consent='accepted' or p.owner_id=auth.uid() or t.user_id=auth.uid())),'[]'),
 'rating',(select round(avg(rating),1) from public.market_reviews where project_id=p.id),
 'review_count',(select count(*) from public.market_reviews where project_id=p.id));
$$;
create function public.market_catalog(p_query text default '',p_field text default '',p_kind text default '',p_max numeric default 50000,p_sort text default 'newest',p_page integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception using errcode='42501',message='Sign in required'; end if;
 if p_page is null or p_page not between 0 and 10000 or char_length(p_query)>160 then raise exception 'Invalid search'; end if;
 with matches as (select p.* from public.market_projects p where status='published' and public.market_seller_active(owner_id)
 and (p_field='' or field_slug=p_field) and (p_kind='' or kind=p_kind) and price<=coalesce(p_max,50000)
 and not exists(select 1 from unnest(regexp_split_to_array(public.market_normalize(trim(p_query)),'\s+')) token
 where token<>'' and strpos(public.market_normalize(title||' '||summary||' '||description||' '||array_to_string(tools,' ')),token)=0)),
 page as(select * from matches order by featured desc,case when p_sort='price' then price end asc,created_at desc,id limit 24 offset p_page*24)
 select jsonb_build_object('items',coalesce((select jsonb_agg(public.market_project_json(page)) from page),'[]'),'total',(select count(*) from matches)) into result;
 return result;
end; $$;
create function public.market_get_project(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare p public.market_projects;
begin
 select * into p from public.market_projects where id=p_id;
 if auth.uid() is null or p.id is null or (p.owner_id=auth.uid() or (p.status='published' and public.market_seller_active(p.owner_id))
 or exists(select 1 from public.market_team where project_id=p_id and user_id=auth.uid() and consent<>'declined') or public.current_platform_role() in ('platform_owner','platform_admin','moderator')) is not true then return null; end if;
 return public.market_project_json(p)||jsonb_build_object('reviews',coalesce((select jsonb_agg(x) from(select r.rating,r.body,r.created_at,u.full_name from public.market_reviews r join public.profiles u on u.id=r.buyer_id where r.project_id=p_id order by r.created_at desc limit 30)x),'[]'));
end; $$;
create function public.market_workspace(p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or p_page is null or p_page not between 0 and 10000 then raise exception using errcode='42501',message='Sign in required'; end if;
 return jsonb_build_object('projects',coalesce((select jsonb_agg(public.market_project_json(x)) from(select * from public.market_projects where owner_id=auth.uid() order by updated_at desc,id limit 24 offset p_page*24)x),'[]'),
 'invitations',coalesce((select jsonb_agg(jsonb_build_object('project_id',p.id,'title',p.title,'contribution',t.contribution,'consent',t.consent,'revision',p.revision)) from public.market_team t join public.market_projects p on p.id=t.project_id where t.user_id=auth.uid() and t.consent<>'declined'),'[]'));
end; $$;

create function public.market_save_project(p_id uuid,p_expected integer,p_data jsonb,p_action text default 'save') returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); old public.market_projects; p public.market_projects; paths text[]; item text;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,15));
 select * into old from public.market_projects where id=p_id for update;
 if old.id is not null and old.owner_id<>actor then raise exception using errcode='42501',message='Only the seller can edit this project'; end if;
 if coalesce(old.revision,0) is distinct from p_expected then raise exception using errcode='PT409',message='Project changed. Reload before saving'; end if;
 if old.status='hidden' then raise exception 'This project is on an administrative hold'; end if;
 if p_action='archive' and old.id is not null then update public.market_projects set status='archived',revision=revision+1,updated_at=now() where id=p_id returning * into p; return public.market_project_json(p); end if;
 if p_action='submit' and old.id is not null then
  if old.status not in ('draft','returned') then raise exception 'Save a draft before submitting'; end if;
  if char_length(old.summary)<20 or char_length(old.description)<80 or char_length(old.deliverables)<20 or not old.rights_confirmed then raise exception 'Complete the summary, description, delivery contents and rights confirmation'; end if;
  if exists(select 1 from public.market_team where project_id=p_id and consent<>'accepted') then raise exception 'Every contributor must approve this version before review'; end if;
  update public.market_projects set status='pending',revision=revision+1,updated_at=now() where id=p_id returning * into p;
  return public.market_project_json(p);
 end if;
 if p_action<>'save' or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>30000 then raise exception 'Invalid project'; end if;
 paths:=array(select jsonb_array_elements_text(coalesce(p_data->'preview_paths','[]')));
 foreach item in array paths loop
  if split_part(item,'/',1)<>actor::text or split_part(item,'/',2)<>p_id::text or not exists(select 1 from storage.objects where bucket_id='market-previews' and name=item) then raise exception 'Invalid preview file'; end if;
 end loop;
 insert into public.market_projects(id,owner_id,title,summary,description,field_slug,kind,tools,price,hours,deliverables,requirements,support,license,demo_url,video_url,preview_paths,rights_confirmed)
 values(p_id,actor,trim(p_data->>'title'),coalesce(p_data->>'summary',''),coalesce(p_data->>'description',''),p_data->>'field_slug',p_data->>'kind',
 array(select jsonb_array_elements_text(coalesce(p_data->'tools','[]'))),(p_data->>'price')::numeric,(p_data->>'hours')::numeric,
 coalesce(p_data->>'deliverables',''),coalesce(p_data->>'requirements',''),coalesce(p_data->>'support',''),p_data->>'license',coalesce(p_data->>'demo_url',''),coalesce(p_data->>'video_url',''),paths,coalesce((p_data->>'rights_confirmed')::boolean,false))
 on conflict(id) do update set title=excluded.title,summary=excluded.summary,description=excluded.description,field_slug=excluded.field_slug,kind=excluded.kind,tools=excluded.tools,
 price=excluded.price,hours=excluded.hours,deliverables=excluded.deliverables,requirements=excluded.requirements,support=excluded.support,license=excluded.license,
 demo_url=excluded.demo_url,video_url=excluded.video_url,preview_paths=excluded.preview_paths,rights_confirmed=excluded.rights_confirmed,status='draft',featured=false,revision=market_projects.revision+1,updated_at=now()
 returning * into p;
 update public.market_team set consent='pending' where project_id=p_id;
 return public.market_project_json(p);
end; $$;

create function public.market_team_action(p_project uuid,p_expected integer,p_action text,p_email text default '',p_contribution text default '',p_user uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); p public.market_projects; member uuid;
begin
 select * into p from public.market_projects where id=p_project for update;
 if p.id is null or p.revision is distinct from p_expected then raise exception using errcode='PT409',message='Reload this project before changing the team'; end if;
 if p_action in ('accept','decline') then
  update public.market_team set consent=case when p_action='accept' then 'accepted' else 'declined' end where project_id=p_project and user_id=actor;
  if not found then raise exception using errcode='42501',message='No invitation for this account'; end if;
  if p_action='decline' and p.status<>'hidden' then update public.market_projects set status='draft',featured=false,revision=revision+1 where id=p_project; end if;
 elsif p_action in ('invite','remove') and p.owner_id=actor and p.status in ('draft','returned') then
  if p_action='remove' then delete from public.market_team where project_id=p_project and user_id=p_user;
  else
   if (select count(*) from public.market_team where project_id=p_project)>=12 then raise exception 'Maximum 12 additional contributors'; end if;
   select id into member from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=now());
   if member is null or member=actor then raise exception 'Use the confirmed BMOX email of a contributor'; end if;
   insert into public.market_team(project_id,user_id,contribution) values(p_project,member,trim(p_contribution)) on conflict(project_id,user_id) do update set contribution=excluded.contribution,consent='pending';
   insert into public.notifications(user_id,type,title,body,data) values(member,'system','Project team invitation / دعوة فريق مشروع',p.title,jsonb_build_object('market_project_id',p.id));
  end if;
  update public.market_projects set revision=revision+1,status='draft',featured=false where id=p_project;
 else raise exception using errcode='42501',message='Save a draft to manage its team'; end if;
end; $$;

create function public.market_request(p_id uuid,p_project uuid,p_mode text,p_request text) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); p public.market_projects; o public.market_orders;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,16));
 select * into o from public.market_orders where id=p_id;
 if found then
  if o.buyer_id=actor and o.project_id=p_project and o.mode=p_mode and o.request=trim(p_request) then return o.id; end if;
  raise exception using errcode='PT409',message='Request identity already used for different content';
 end if;
 select * into p from public.market_projects where id=p_project for share;
 if p.id is null or p.status<>'published' or not public.market_seller_active(p.owner_id) then raise exception 'Project is not available'; end if;
 if p.owner_id=actor or exists(select 1 from public.market_team where project_id=p_project and user_id=actor) then raise exception 'Contributors cannot order their own project'; end if;
 insert into public.market_orders(id,project_id,buyer_id,seller_id,mode,request,snapshot)
 values(p_id,p_project,actor,p.owner_id,p_mode,trim(p_request),jsonb_build_object('title',p.title,'summary',p.summary,'price',p.price,'currency','JOD','deliverables',p.deliverables,'requirements',p.requirements,'support',p.support,'license',p.license,'project_revision',p.revision,'seller_name',(select full_name from public.profiles where id=p.owner_id)));
 insert into public.notifications(user_id,type,title,body,data) values(p.owner_id,'system','New project request / طلب مشروع جديد',p.title,jsonb_build_object('market_order_id',p_id));
 return p_id;
end; $$;
create function public.market_orders_list(p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or p_page is null or p_page not between 0 and 10000 then raise exception using errcode='42501',message='Sign in required'; end if;
 return coalesce((select jsonb_agg(x) from(select id,project_id,buyer_id,seller_id,mode,status,snapshot->>'title' title,quote->>'price' price,updated_at from public.market_orders where auth.uid() in (buyer_id,seller_id) order by updated_at desc,id limit 24 offset p_page*24)x),'[]');
end; $$;
create function public.market_order_detail(p_id uuid,p_before bigint default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare o public.market_orders;
begin
 select * into o from public.market_orders where id=p_id;
 if auth.uid() is null or o.id is null or (auth.uid() in(o.buyer_id,o.seller_id) or (o.status='disputed' and public.current_platform_role() in('platform_owner','platform_admin','moderator'))) is not true then return null; end if;
 return to_jsonb(o)||jsonb_build_object('buyer_name',(select full_name from public.profiles where id=o.buyer_id),'seller_name',(select full_name from public.profiles where id=o.seller_id),
 'review',(select to_jsonb(r) from public.market_reviews r where order_id=o.id),
 'messages',coalesce((select jsonb_agg(x order by seq) from(select id,seq,sender_id,kind,body,created_at from public.market_messages where order_id=p_id and(p_before is null or seq<p_before) order by seq desc limit 50)x),'[]'));
end; $$;
create function public.market_message(p_id uuid,p_order uuid,p_body text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); o public.market_orders; m public.market_messages;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,17));
 select * into o from public.market_orders where id=p_order for share;
 if o.id is null or actor not in(o.buyer_id,o.seller_id) then raise exception using errcode='42501',message='Order participants only'; end if;
 select * into m from public.market_messages where id=p_id;
 if found then
  if m.order_id=p_order and m.sender_id=actor and m.kind='message' and m.body=trim(p_body) then return; end if;
  raise exception using errcode='PT409',message='Message identity already used';
 end if;
 if o.status in ('cancelled','declined','completed') then raise exception 'This request is closed'; end if;
 insert into public.market_messages(id,order_id,sender_id,kind,body) values(p_id,p_order,actor,'message',trim(p_body));
 insert into public.notifications(user_id,type,title,body,data) values(case when actor=o.buyer_id then o.seller_id else o.buyer_id end,'message','Project conversation / محادثة مشروع',o.snapshot->>'title',jsonb_build_object('market_order_id',o.id));
end; $$;
create function public.market_order_action(p_id uuid,p_expected integer,p_action text,p_data jsonb default '{}') returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); o public.market_orders; next_status text; q jsonb; f jsonb; days integer; revs integer; amount numeric; note text:=trim(coalesce(p_data->>'note','')); files jsonb;
begin
 select * into o from public.market_orders where id=p_id for update;
 if o.id is null or actor not in(o.buyer_id,o.seller_id) then raise exception using errcode='42501',message='Order participants only'; end if;
 if o.revision is distinct from p_expected then raise exception using errcode='PT409',message='Request changed. Refresh before acting'; end if;
 if jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>24000 then raise exception 'Invalid request data'; end if;
 if p_action='quote' and actor=o.seller_id and o.status in('requested','quoted') then
  amount:=(p_data->>'price')::numeric; days:=(p_data->>'days')::integer; revs:=(p_data->>'revisions')::integer;
  if amount is null or amount<0 or amount>50000 or days is null or days not between 1 and 90 or revs is null or revs not between 0 and 10 or char_length(note) not between 20 and 4000 then raise exception 'Complete price, delivery days, included revisions and scope'; end if;
  q:=jsonb_build_object('price',amount,'currency','JOD','days',days,'revisions',revs,'scope',note,'expires_at',now()+interval '7 days');
  update public.market_orders set quote=q where id=p_id; next_status:='quoted';
 elsif p_action='accept' and actor=o.buyer_id and o.status='quoted' then
  perform 1 from public.market_projects where id=o.project_id and status='published' for share;
  if not found or (o.quote->>'expires_at')::timestamptz<now() or not public.market_seller_active(o.seller_id) then raise exception 'The quote or project is no longer available'; end if;
  update public.market_orders set due_at=now()+make_interval(days=>(o.quote->>'days')::integer) where id=p_id; next_status:='accepted';
 elsif p_action='deliver' and actor=o.seller_id and o.status='accepted' then
  files:=p_data->'files';
  if jsonb_typeof(files) is distinct from 'array' or jsonb_array_length(files) not between 1 and 10 or char_length(note) not between 10 and 4000 then raise exception 'Add delivery files and a handover note'; end if;
  for f in select value from jsonb_array_elements(files) loop
   if jsonb_typeof(f)<>'object' or jsonb_typeof(f->'name') is distinct from 'string' or jsonb_typeof(f->'path') is distinct from 'string' or char_length(coalesce(f->>'name','')) not between 1 and 180 or split_part(f->>'path','/',1) is distinct from actor::text or split_part(f->>'path','/',2) is distinct from p_id::text or not exists(select 1 from storage.objects where bucket_id='market-deliveries' and name=f->>'path') then raise exception 'Invalid delivery file'; end if;
  end loop;
  update public.market_orders set delivery=jsonb_build_object('note',note,'files',files,'submitted_at',now()) where id=p_id; next_status:='delivered';
 elsif p_action='complete' and actor=o.buyer_id and o.status='delivered' then next_status:='completed';
 elsif p_action='revise' and actor=o.buyer_id and o.status='delivered' then
  if o.revisions_used>=(o.quote->>'revisions')::integer or char_length(note) not between 10 and 4000 then raise exception 'Describe the included revision, or open a dispute'; end if;
  update public.market_orders set revisions_used=revisions_used+1 where id=p_id; next_status:='accepted';
 elsif p_action='dispute' and o.status in('accepted','delivered') then
  if char_length(note) not between 10 and 4000 then raise exception 'Describe what needs review'; end if; next_status:='disputed';
 elsif p_action='cancel' and actor=o.buyer_id and o.status in('requested','quoted') then next_status:='cancelled';
 elsif p_action='decline' and actor=o.seller_id and o.status in('requested','quoted') then next_status:='declined';
 else raise exception using errcode='42501',message='This action is not available at this stage'; end if;
 update public.market_orders set status=next_status,revision=revision+1,updated_at=now() where id=p_id;
 insert into public.market_messages(id,order_id,sender_id,kind,body) values(gen_random_uuid(),p_id,actor,'event',p_action||case when note<>'' then ': '||note else '' end);
 insert into public.notifications(user_id,type,title,body,data) values(case when actor=o.buyer_id then o.seller_id else o.buyer_id end,'system','Project request updated / تحديث طلب مشروع',next_status,jsonb_build_object('market_order_id',p_id));
end; $$;
create function public.market_review(p_order uuid,p_rating integer,p_body text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor(); o public.market_orders;
begin
 select * into o from public.market_orders where id=p_order for share;
 if o.id is null or o.buyer_id<>actor or o.status<>'completed' then raise exception using errcode='42501',message='Only the buyer of a completed request can review'; end if;
 insert into public.market_reviews(order_id,project_id,buyer_id,rating,body) values(p_order,o.project_id,actor,p_rating,trim(p_body));
end; $$;
create function public.market_report(p_project uuid,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.market_actor();
begin
 if not exists(select 1 from public.market_projects where id=p_project and status='published') then raise exception 'Project unavailable'; end if;
 insert into public.market_reports(project_id,reporter_id,reason) values(p_project,actor,trim(p_reason));
end; $$;

create function public.market_admin_queue(p_section text default 'pending',p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.require_platform_scope('jobs');
 if p_page is null or p_page not between 0 and 10000 then raise exception 'Invalid page'; end if;
 if p_section in('pending','published','hidden','returned') then
 return coalesce((select jsonb_agg(public.market_project_json(x)) from(select * from public.market_projects where status=p_section order by updated_at,id limit 24 offset p_page*24)x),'[]');
 elsif p_section='reports' then
 return coalesce((select jsonb_agg(x) from(select r.*,p.title from public.market_reports r join public.market_projects p on p.id=r.project_id where r.status='open' order by r.created_at,r.id limit 24 offset p_page*24)x),'[]');
 elsif p_section='disputes' then
 return coalesce((select jsonb_agg(x) from(select id,project_id,status,revision,snapshot->>'title' title,updated_at from public.market_orders where status='disputed' order by updated_at,id limit 24 offset p_page*24)x),'[]');
 end if; raise exception 'Unknown queue';
end; $$;
create function public.market_admin_action(p_id uuid,p_expected integer,p_action text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare p public.market_projects; o public.market_orders; r public.market_reports; next_status text;
begin
 perform public.require_platform_scope('jobs',true);
 if char_length(trim(p_reason)) not between 5 and 1000 then raise exception 'Write a review reason of 5–1000 characters'; end if;
 if p_action in('approve','return','hide','release','feature','unfeature') then
  select * into p from public.market_projects where id=p_id for update;
  if p.id is null or p.revision is distinct from p_expected then raise exception using errcode='PT409',message='Project changed'; end if;
  if p_action in('approve','return') and p.status<>'pending' then raise exception 'Review a pending project'; end if;
  if p_action='approve' and (not p.rights_confirmed or char_length(p.description)<80 or exists(select 1 from public.market_team where project_id=p_id and consent<>'accepted')) then raise exception 'Rights and team approval required'; end if;
  if p_action='release' and p.status<>'hidden' then raise exception 'Project is not on hold'; end if;
  if p_action in('feature','unfeature') and p.status<>'published' then raise exception 'Only published projects can be featured'; end if;
  next_status:=case p_action when 'approve' then 'published' when 'return' then 'returned' when 'hide' then 'hidden' when 'release' then 'draft' else p.status end;
  update public.market_projects set status=next_status,review_note=trim(p_reason),featured=case when p_action='feature' then true when p_action='unfeature' or next_status<>'published' then false else featured end,revision=revision+1,updated_at=now() where id=p_id;
  perform public.record_platform_action('market_'||p_action,'market_project',p_id,p_reason,to_jsonb(p),jsonb_build_object('status',next_status));
  insert into public.notifications(user_id,type,title,body,data) values(p.owner_id,'system','Project review / مراجعة المشروع',p_reason,jsonb_build_object('market_project_id',p_id));
 elsif p_action='resolve_report' then
  select * into r from public.market_reports where id=p_id for update;
  if r.id is null or r.status<>'open' or r.revision is distinct from p_expected then raise exception using errcode='PT409',message='Report changed'; end if;
  update public.market_reports set status='resolved',resolution=p_reason,revision=revision+1 where id=p_id;
  perform public.record_platform_action('market_resolve_report','market_report',p_id,p_reason,to_jsonb(r),jsonb_build_object('status','resolved'));
 elsif p_action in('resolve_complete','resolve_cancel') then
  select * into o from public.market_orders where id=p_id for update;
  if o.id is null or o.status<>'disputed' or o.revision is distinct from p_expected then raise exception using errcode='PT409',message='Dispute changed'; end if;
  if p_action='resolve_complete' and o.delivery is null then raise exception 'No delivery exists'; end if;
  next_status:=case when p_action='resolve_complete' then 'completed' else 'cancelled' end;
  update public.market_orders set status=next_status,revision=revision+1,updated_at=now() where id=p_id;
  insert into public.market_messages(id,order_id,sender_id,kind,body) values(gen_random_uuid(),p_id,auth.uid(),'event',p_action||': '||p_reason);
  perform public.record_platform_action('market_'||p_action,'market_order',p_id,p_reason,jsonb_build_object('status',o.status),jsonb_build_object('status',next_status));
  insert into public.notifications(user_id,type,title,body,data) values(o.buyer_id,'system','Project dispute reviewed / مراجعة نزاع المشروع',p_reason,jsonb_build_object('market_order_id',p_id)),(o.seller_id,'system','Project dispute reviewed / مراجعة نزاع المشروع',p_reason,jsonb_build_object('market_order_id',p_id));
 else raise exception 'Unknown review action'; end if;
end; $$;

create function public.market_admin_metrics() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.require_platform_scope('jobs');
 return jsonb_build_object('as_of',now(),'period_start',now()-interval '7 days',
 'published',(select count(*) from public.market_projects where status='published'),
 'pending',(select count(*) from public.market_projects where status='pending'),
 'requests_7d',(select count(*) from public.market_orders where created_at>=now()-interval '7 days'),
 'completed',(select count(*) from public.market_orders where status='completed'),
 'disputes',(select count(*) from public.market_orders where status='disputed'));
end; $$;

-- Previews and order files have separate access rules and never use public buckets.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('market-previews','market-previews',false,5242880,array['image/jpeg','image/png','image/webp']),
 ('market-deliveries','market-deliveries',false,26214400,array['application/zip','application/x-zip-compressed','application/pdf','text/plain','image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create function public.market_file_access(p_bucket text,p_name text,p_write boolean default false) returns boolean language plpgsql stable security definer set search_path='' as $$
declare p public.market_projects; o public.market_orders;
begin
 if auth.uid() is null or array_length(string_to_array(p_name,'/'),1)<>3 then return false; end if;
 if p_write then perform public.market_actor(); end if;
 if p_bucket='market-previews' then
  select * into p from public.market_projects where id::text=split_part(p_name,'/',2);
  if p.id is null or p.owner_id::text<>split_part(p_name,'/',1) then return false; end if;
  if p_write then return p.owner_id=auth.uid() and p.status in('draft','returned') and not(p_name=any(p.preview_paths)); end if;
  return p.owner_id=auth.uid() or public.current_platform_role() in('platform_owner','platform_admin','moderator')
   or (p_name=any(p.preview_paths) and ((p.status='published' and public.market_seller_active(p.owner_id)) or exists(select 1 from public.market_team where project_id=p.id and user_id=auth.uid() and consent<>'declined')));
 elsif p_bucket='market-deliveries' then
  select * into o from public.market_orders where id::text=split_part(p_name,'/',2);
  if o.id is null or o.seller_id::text<>split_part(p_name,'/',1) then return false; end if;
  if p_write then return o.seller_id=auth.uid() and o.status='accepted' and not exists(select 1 from jsonb_array_elements(coalesce(o.delivery->'files','[]')) f where f->>'path'=p_name); end if;
  return o.seller_id=auth.uid() or ((o.buyer_id=auth.uid() or(o.status='disputed' and public.current_platform_role() in('platform_owner','platform_admin','moderator')))
   and exists(select 1 from jsonb_array_elements(coalesce(o.delivery->'files','[]')) f where f->>'path'=p_name));
 end if; return false;
end; $$;
create policy market_file_read on storage.objects for select to authenticated using(bucket_id in('market-previews','market-deliveries') and public.market_file_access(bucket_id,name,false));
create policy market_file_insert on storage.objects for insert to authenticated with check(bucket_id in('market-previews','market-deliveries') and public.market_file_access(bucket_id,name,true));
create policy market_file_delete on storage.objects for delete to authenticated using(bucket_id in('market-previews','market-deliveries') and public.market_file_access(bucket_id,name,true));
-- No UPDATE policy: reviewed images and delivered files cannot be silently overwritten.

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'market_%' loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 if f.proname not in ('market_actor','market_seller_active','market_normalize','market_project_json') then execute format('grant execute on function %s to authenticated',f.signature); end if;
 end loop;
end $$;
notify pgrst,'reload schema';
commit;
