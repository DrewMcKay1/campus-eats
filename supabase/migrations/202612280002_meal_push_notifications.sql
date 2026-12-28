-- Campus Eats: per-device Web Push subscriptions and meal reminder delivery log.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_subscriptions_user_endpoint_key unique (user_id, endpoint)
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;

drop policy if exists "Users can read their own push subscriptions" on public.push_subscriptions;
create policy "Users can read their own push subscriptions"
  on public.push_subscriptions for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add their own push subscriptions" on public.push_subscriptions;
create policy "Users can add their own push subscriptions"
  on public.push_subscriptions for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own push subscriptions" on public.push_subscriptions;
create policy "Users can update their own push subscriptions"
  on public.push_subscriptions for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own push subscriptions" on public.push_subscriptions;
create policy "Users can delete their own push subscriptions"
  on public.push_subscriptions for delete to authenticated
  using (auth.uid() = user_id);

create table if not exists public.meal_push_log (
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  local_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner')),
  status text not null check (status in ('sending', 'sent', 'failed')),
  attempts integer not null default 1 check (attempts between 1 and 3),
  attempted_at timestamptz not null default now(),
  sent_at timestamptz,
  last_error text,
  primary key (subscription_id, local_date, meal_type)
);

alter table public.meal_push_log enable row level security;
revoke all on public.meal_push_log from anon, authenticated;
grant all on public.meal_push_log to service_role;

-- Atomic claim keeps overlapping Cron invocations from sending duplicates.
-- A failed delivery can be retried up to two more times in the same time window.
create or replace function public.claim_meal_push(
  p_subscription_id uuid,
  p_local_date date,
  p_meal_type text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  claimed_subscription_id uuid;
begin
  insert into public.meal_push_log (
    subscription_id, local_date, meal_type, status, attempts, attempted_at
  ) values (
    p_subscription_id, p_local_date, p_meal_type, 'sending', 1, now()
  )
  on conflict (subscription_id, local_date, meal_type) do update
    set status = 'sending',
        attempts = public.meal_push_log.attempts + 1,
        attempted_at = now(),
        last_error = null
    where public.meal_push_log.status = 'failed'
      and public.meal_push_log.attempts < 3
      and public.meal_push_log.attempted_at < now() - interval '40 seconds'
  returning subscription_id into claimed_subscription_id;

  return claimed_subscription_id is not null;
end;
$$;

revoke all on function public.claim_meal_push(uuid, date, text) from public, anon, authenticated;
grant execute on function public.claim_meal_push(uuid, date, text) to service_role;
