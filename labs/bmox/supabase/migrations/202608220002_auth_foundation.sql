-- BMOX authentication foundation
-- Applies safe account-type creation and removes direct profile creation privileges.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_account_type public.account_type;
begin
  selected_account_type := case
    when new.raw_user_meta_data ->> 'account_type' = 'company'
      then 'company'::public.account_type
    else 'candidate'::public.account_type
  end;

  insert into public.profiles (id, account_type, full_name)
  values (
    new.id,
    selected_account_type,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120)
  )
  on conflict (id) do nothing;

  if selected_account_type = 'candidate' then
    insert into public.candidate_profiles (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

create or replace function public.protect_user_managed_system_fields()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    if tg_table_name = 'profiles' then
      if tg_op = 'UPDATE' then
        new.account_type = old.account_type;
      end if;
    else
      if tg_op = 'INSERT' then
        new.verification_status = 'unverified';
        new.verified_at = null;
      else
        new.verification_status = old.verification_status;
        new.verified_at = old.verified_at;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop policy if exists "Users insert their own profile" on public.profiles;
drop policy if exists "Candidates create their own details" on public.candidate_profiles;

revoke insert, update on public.profiles from authenticated;
grant update (full_name, headline, bio, avatar_path, city, country_code, is_discoverable)
on public.profiles to authenticated;

revoke insert on public.candidate_profiles from authenticated;
