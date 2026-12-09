-- =========================================================
-- Migration 9: AI usage log and daily limits
-- =========================================================

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature text not null check (feature in ('tutor', 'quiz_gen')),
  created_at timestamptz not null default now()
);
create index idx_ai_usage_lookup
  on public.ai_usage (user_id, feature, created_at);

alter table public.ai_usage enable row level security;

create policy "ai_usage_select_own_or_admin" on public.ai_usage
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Read-only for the app. Only use_ai_quota() writes to this table.
grant select on public.ai_usage to authenticated;

-- Call this BEFORE every AI request. It counts today's usage (Ghana time),
-- refuses when the daily limit is reached, and otherwise records the request.
-- Limits live here in the database: 15 tutor questions and 10 quiz
-- generations per user per day.
create or replace function public.use_ai_quota(p_feature text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_limit integer;
  v_day_start timestamptz :=
    date_trunc('day', now() at time zone 'Africa/Accra') at time zone 'Africa/Accra';
  v_used integer;
begin
  if v_user is null then
    raise exception 'Not logged in';
  end if;

  v_limit := case p_feature
    when 'tutor' then 15
    when 'quiz_gen' then 10
    else null
  end;
  if v_limit is null then
    raise exception 'Unknown feature';
  end if;

  -- Stops two fast clicks from slipping past the limit together
  perform pg_advisory_xact_lock(hashtext(v_user::text || p_feature));

  select count(*) into v_used
  from public.ai_usage
  where user_id = v_user
    and feature = p_feature
    and created_at >= v_day_start;

  if v_used >= v_limit then
    return jsonb_build_object(
      'allowed', false, 'used', v_used, 'limit', v_limit, 'remaining', 0
    );
  end if;

  insert into public.ai_usage (user_id, feature) values (v_user, p_feature);

  return jsonb_build_object(
    'allowed', true,
    'used', v_used + 1,
    'limit', v_limit,
    'remaining', v_limit - v_used - 1
  );
end;
$$;

revoke execute on function public.use_ai_quota(text) from public, anon;
grant execute on function public.use_ai_quota(text) to authenticated;