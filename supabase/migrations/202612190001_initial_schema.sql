create extension if not exists pgcrypto;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'My Little World',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.validate_profile_timezone()
returns trigger language plpgsql set search_path = public
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Invalid IANA timezone';
  end if;
  return new;
end;
$$;

create trigger profiles_validate_timezone
before insert or update of timezone on public.profiles
for each row execute function public.validate_profile_timezone();

create table public.dogs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'Mochi' check (char_length(name) between 1 and 24),
  breed text not null default 'Cavapoo',
  personality text not null default 'gentle',
  appearance jsonb not null default '{"coat":"cream","markings":"none"}'::jsonb,
  level integer not null default 1 check (level >= 1),
  experience integer not null default 0 check (experience >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  experience integer not null default 0 check (experience >= 0),
  updated_at timestamptz not null default now()
);

create table public.recurring_task_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  category text not null default 'Other' check (category in ('Work','Study','Exercise','Health','Self-care','Household','Personal','Shopping','Other')),
  priority text not null default 'Normal' check (priority in ('Easy','Normal','Difficult','Milestone')),
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly')),
  interval_count smallint not null default 1 check (interval_count between 1 and 30),
  weekdays smallint[] not null default '{}',
  start_on date not null default current_date,
  ends_on date,
  due_time time not null default '09:00',
  reminder_minutes integer check (reminder_minutes between 1 and 10080),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  check (array_position(weekdays, 0) is null and array_position(weekdays, 8) is null),
  unique (user_id, id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recurring_rule_id uuid,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  category text not null default 'Other' check (category in ('Work','Study','Exercise','Health','Self-care','Household','Personal','Shopping','Other')),
  priority text not null default 'Normal' check (priority in ('Easy','Normal','Difficult','Milestone')),
  recurrence_frequency text check (recurrence_frequency in ('daily','weekly','monthly')),
  due_at timestamptz,
  due_date date not null default current_date,
  reminder_minutes integer check (reminder_minutes between 1 and 10080),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_recurring_rule_owner_fk foreign key (user_id, recurring_rule_id)
    references public.recurring_task_rules(user_id, id) on delete restrict
);

create index tasks_user_due_idx on public.tasks(user_id, due_date, status);
create index tasks_reminder_idx on public.tasks(due_at) where reminder_minutes is not null and status = 'active';
create unique index tasks_recurring_instance_unique on public.tasks(recurring_rule_id, due_date) where recurring_rule_id is not null;
create index recurring_rules_user_idx on public.recurring_task_rules(user_id);

create table public.task_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  occurrence_date date not null,
  completed_at timestamptz not null default now(),
  reward_amount integer not null check (reward_amount in (10,20,40,60)),
  unique (task_id),
  unique (task_id, occurrence_date),
  unique (user_id, id)
);

create index task_completions_user_date_idx on public.task_completions(user_id, occurrence_date desc);

create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null check (reason in ('task_reward','shop_purchase','admin_adjustment')),
  reference_id uuid,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index coin_transactions_user_date_idx on public.coin_transactions(user_id, created_at desc);

create table public.shop_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('Food','Treats','Outfits','Accessories','Toys','Home','Decor','World')),
  price integer not null check (price >= 0),
  icon text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.user_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.shop_items(id),
  quantity integer not null default 1 check (quantity > 0),
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table public.dog_equipment (
  dog_id uuid not null references public.dogs(id) on delete cascade,
  item_id text not null references public.shop_items(id),
  slot text not null check (slot in ('collar','outfit','toy','bed','accessory')),
  equipped_at timestamptz not null default now(),
  primary key (dog_id, slot)
);

create table public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  requirement integer not null check (requirement > 0)
);

create table public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null references public.achievements(id),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  reminder_minutes integer not null default 15 check (reminder_minutes between 1 and 10080),
  quiet_start time,
  quiet_end time,
  morning_summary boolean not null default false,
  morning_time time not null default '08:00',
  evening_summary boolean not null default false,
  evening_time time not null default '20:00',
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  expiration_time timestamptz,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index push_subscriptions_user_idx on public.push_subscriptions(user_id);

create table public.scheduled_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed','cancelled')),
  attempts smallint not null default 0 check (attempts >= 0),
  sending_started_at timestamptz,
  next_attempt_at timestamptz not null,
  delivered_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (task_id, scheduled_for)
);

create index scheduled_reminders_due_idx on public.scheduled_reminders(next_attempt_at) where status in ('pending','failed');

create table public.push_delivery_receipts (
  reminder_id uuid not null references public.scheduled_reminders(id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('sending','sent','failed')),
  attempts smallint not null default 0 check (attempts >= 0),
  delivered_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (reminder_id, subscription_id)
);

create table public.scheduled_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  kind text not null check (kind in ('morning','evening')),
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed')),
  attempts smallint not null default 0 check (attempts >= 0),
  sending_started_at timestamptz,
  next_attempt_at timestamptz not null,
  delivered_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (user_id, local_date, kind)
);

create index scheduled_summaries_due_idx on public.scheduled_summaries(next_attempt_at) where status in ('pending','failed');

create table public.summary_delivery_receipts (
  summary_id uuid not null references public.scheduled_summaries(id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('sending','sent','failed')),
  attempts smallint not null default 0 check (attempts >= 0),
  delivered_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (summary_id, subscription_id)
);

alter table public.push_delivery_receipts enable row level security;
create policy "Push receipts belong to their user" on public.push_delivery_receipts
  for select to authenticated using (user_id = auth.uid());
grant select on public.push_delivery_receipts to authenticated;

create table public.daily_statistics (
  user_id uuid not null references auth.users(id) on delete cascade,
  stat_date date not null,
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  coins_earned integer not null default 0 check (coins_earned >= 0),
  coins_spent integer not null default 0 check (coins_spent >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, stat_date)
);

create table public.virtual_worlds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'meadow',
  layout jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.world_decorations (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.virtual_worlds(id) on delete cascade,
  item_id text not null references public.shop_items(id),
  position_x numeric(5,2) not null default 50 check (position_x between 0 and 100),
  position_y numeric(5,2) not null default 50 check (position_y between 0 and 100),
  rotation smallint not null default 0 check (rotation between -180 and 180),
  created_at timestamptz not null default now()
);

create index world_decorations_world_idx on public.world_decorations(world_id);

insert into public.shop_items (id,name,category,price,icon) values
  ('salmon-bites','Salmon bites','Treats',18,'🐟'),
  ('cozy-sweater','Cozy sweater','Outfits',90,'🧶'),
  ('sunny-ball','Sunny ball','Toys',45,'🎾'),
  ('cloud-bed','Cloud bed','Home',120,'🛏️'),
  ('flower-collar','Daisy collar','Accessories',65,'🌼'),
  ('tiny-plant','Little plant','Decor',35,'🪴')
on conflict (id) do nothing;

insert into public.achievements (id,name,description,icon,requirement) values
  ('first-step','First little step','Complete your first task','🌱',1),
  ('handful-of-wins','A lovely handful','Complete 5 tasks','🌷',5),
  ('paw-some-planner','Paw-some planner','Complete 20 tasks','🐾',20)
on conflict (id) do nothing;

create or replace function public.provision_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  insert into public.wallets (user_id) values (new.id) on conflict do nothing;
  insert into public.dogs (user_id) values (new.id) on conflict do nothing;
  insert into public.notification_preferences (user_id) values (new.id) on conflict do nothing;
  insert into public.virtual_worlds (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.provision_new_user();

create or replace function public.schedule_task_reminder()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if row(old.title, old.due_at, old.due_date, old.reminder_minutes, old.status)
      is not distinct from row(new.title, new.due_at, new.due_date, new.reminder_minutes, new.status) then
      return new;
    end if;
    update public.scheduled_reminders
      set status = 'cancelled'
      where task_id = old.id and status in ('pending','failed','sending');
  end if;

  if new.status = 'active' and new.reminder_minutes is not null and new.due_at is not null then
    insert into public.scheduled_reminders (user_id, task_id, scheduled_for, next_attempt_at)
    values (new.user_id, new.id, new.due_at - make_interval(mins => new.reminder_minutes), new.due_at - make_interval(mins => new.reminder_minutes))
    on conflict (task_id, scheduled_for) do update
      set status = 'pending', next_attempt_at = excluded.next_attempt_at, attempts = 0, last_error = null
      where scheduled_reminders.status <> 'sent';
  end if;
  return new;
end;
$$;

create trigger tasks_schedule_reminder
after insert or update on public.tasks
for each row execute function public.schedule_task_reminder();

create or replace function public.generate_recurring_tasks()
returns integer language plpgsql security definer set search_path = public
as $$
declare
  v_created integer;
begin
  insert into public.tasks (user_id, recurring_rule_id, title, description, category, priority, due_date, due_at, reminder_minutes)
  select r.user_id, r.id, r.title, r.description, r.category, r.priority,
         d.local_day,
         (d.local_day + r.due_time) at time zone coalesce(nullif(p.timezone, ''), 'UTC'),
         r.reminder_minutes
  from public.recurring_task_rules r
  join public.profiles p on p.user_id = r.user_id
  cross join lateral (select (now() at time zone coalesce(nullif(p.timezone, ''), 'UTC'))::date as local_day) d
  where r.enabled
    and d.local_day >= r.start_on
    and (r.ends_on is null or d.local_day <= r.ends_on)
    and case r.frequency
      when 'daily' then mod(d.local_day - r.start_on, r.interval_count) = 0
      when 'weekly' then mod(((d.local_day - r.start_on) / 7), r.interval_count) = 0
        and (cardinality(r.weekdays) = 0 or extract(isodow from d.local_day)::smallint = any(r.weekdays))
      when 'monthly' then mod(((extract(year from d.local_day) - extract(year from r.start_on)) * 12
        + extract(month from d.local_day) - extract(month from r.start_on))::integer, r.interval_count) = 0
        and extract(day from d.local_day) = least(extract(day from r.start_on), extract(day from (date_trunc('month', d.local_day::timestamp) + interval '1 month - 1 day')))
      else false
    end
  on conflict (recurring_rule_id, due_date) where recurring_rule_id is not null do nothing;
  get diagnostics v_created = row_count;
  return v_created;
end;
$$;

create or replace function public.complete_task(p_task_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_priority text;
  v_reward integer;
  v_completion_id uuid;
  v_occurrence_date date;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select priority, due_date into v_priority, v_occurrence_date
    from public.tasks where id = p_task_id and user_id = v_user_id and status = 'active' for update;
  if not found then raise exception 'Task not found'; end if;
  v_reward := case v_priority when 'Easy' then 10 when 'Normal' then 20 when 'Difficult' then 40 when 'Milestone' then 60 end;

  insert into public.task_completions (user_id, task_id, occurrence_date, reward_amount)
  values (v_user_id, p_task_id, v_occurrence_date, v_reward)
  on conflict (task_id, occurrence_date) do nothing
  returning id into v_completion_id;

  if v_completion_id is null then
    return jsonb_build_object('awarded', false, 'reward', 0);
  end if;

  update public.wallets set balance = balance + v_reward, experience = experience + v_reward, updated_at = now()
    where user_id = v_user_id;
  insert into public.coin_transactions (user_id, amount, reason, reference_id, idempotency_key)
    values (v_user_id, v_reward, 'task_reward', v_completion_id, 'task:' || p_task_id::text);
  insert into public.daily_statistics (user_id, stat_date, tasks_completed, coins_earned)
    values (v_user_id, v_occurrence_date, 1, v_reward)
    on conflict (user_id, stat_date) do update set
      tasks_completed = daily_statistics.tasks_completed + 1,
      coins_earned = daily_statistics.coins_earned + v_reward,
      updated_at = now();
  update public.scheduled_reminders set status = 'cancelled'
    where task_id = p_task_id and status in ('pending','failed','sending');
  return jsonb_build_object('awarded', true, 'reward', v_reward, 'completion_id', v_completion_id);
end;
$$;

create or replace function public.purchase_shop_item(p_item_id text, p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_price integer;
  v_balance integer;
  v_tx_id uuid := gen_random_uuid();
  v_existing public.coin_transactions%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 1 and 120 then raise exception 'Invalid idempotency key'; end if;
  select price into v_price from public.shop_items where id = p_item_id and active = true;
  if not found then raise exception 'Shop item unavailable'; end if;
  select balance into v_balance from public.wallets where user_id = v_user_id for update;
  select * into v_existing from public.coin_transactions where user_id = v_user_id and idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('purchased', false, 'duplicate', true, 'price', abs(v_existing.amount), 'balance', v_balance);
  end if;
  if v_balance is null or v_balance < v_price then raise exception 'Not enough Paw Coins'; end if;

  update public.wallets set balance = balance - v_price, updated_at = now() where user_id = v_user_id;
  insert into public.user_inventory (user_id, item_id, quantity)
    values (v_user_id, p_item_id, 1)
    on conflict (user_id, item_id) do update set quantity = user_inventory.quantity + 1, purchased_at = now();
  insert into public.coin_transactions (id, user_id, amount, reason, reference_id, idempotency_key)
    values (v_tx_id, v_user_id, -v_price, 'shop_purchase', null, p_idempotency_key);
  insert into public.daily_statistics (user_id, stat_date, coins_spent)
    values (v_user_id, current_date, v_price)
    on conflict (user_id, stat_date) do update set coins_spent = daily_statistics.coins_spent + v_price, updated_at = now();
  return jsonb_build_object('purchased', true, 'item_id', p_item_id, 'price', v_price, 'balance', v_balance - v_price);
end;
$$;

create or replace function public.claim_due_reminders(p_batch_size integer default 40)
returns table (id uuid, user_id uuid, task_id uuid, title text, due_at timestamptz)
language plpgsql security definer set search_path = public
as $$
begin
  perform public.generate_recurring_tasks();
  return query
    with due as (
      select r.id
      from public.scheduled_reminders r
      join public.tasks t on t.id = r.task_id and t.status = 'active'
      join public.notification_preferences p on p.user_id = r.user_id and p.enabled = true
      where (r.status in ('pending','failed') or (r.status = 'sending' and r.sending_started_at < now() - interval '10 minutes'))
        and r.next_attempt_at <= now()
        and r.attempts < 5
        and not exists (select 1 from public.task_completions c where c.task_id = r.task_id)
        and not (
          p.quiet_start is not null and p.quiet_end is not null
          and case when p.quiet_start = p.quiet_end then false
            when p.quiet_start < p.quiet_end
            then (now() at time zone coalesce((select pr.timezone from public.profiles pr where pr.user_id = r.user_id), 'UTC'))::time >= p.quiet_start
              and (now() at time zone coalesce((select pr.timezone from public.profiles pr where pr.user_id = r.user_id), 'UTC'))::time < p.quiet_end
            else (now() at time zone coalesce((select pr.timezone from public.profiles pr where pr.user_id = r.user_id), 'UTC'))::time >= p.quiet_start
              or (now() at time zone coalesce((select pr.timezone from public.profiles pr where pr.user_id = r.user_id), 'UTC'))::time < p.quiet_end
          end
        )
      order by r.next_attempt_at
      for update of r skip locked
      limit least(greatest(p_batch_size, 1), 100)
    ),
    claimed as (
      update public.scheduled_reminders r
      set status = 'sending', attempts = attempts + 1, sending_started_at = now(), last_error = null
      from due
      where r.id = due.id
      returning r.id, r.user_id, r.task_id
    )
    select c.id, c.user_id, c.task_id, t.title, t.due_at
    from claimed c join public.tasks t on t.id = c.task_id;
end;
$$;

create or replace function public.finish_reminder(p_reminder_id uuid, p_error text default null)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.scheduled_reminders
  set status = case when p_error is null then 'sent' else 'failed' end,
      delivered_at = case when p_error is null then now() else null end,
      sending_started_at = null,
      last_error = left(p_error, 1000),
      next_attempt_at = case when p_error is null then next_attempt_at
        else now() + make_interval(mins => least(1440, power(2, attempts)::integer * 5)) end
  where id = p_reminder_id and status = 'sending';
end;
$$;

create or replace function public.queue_due_summaries()
returns integer language plpgsql security definer set search_path = public
as $$
declare
  v_created integer;
begin
  insert into public.scheduled_summaries (user_id, local_date, kind, scheduled_for, next_attempt_at)
  select candidates.user_id, candidates.local_date, candidates.kind, candidates.scheduled_for, candidates.scheduled_for
  from (
    select p.user_id, local_now.local_date, 'morning'::text as kind,
      (local_now.local_date + p.morning_time) at time zone coalesce(nullif(profile.timezone, ''), 'UTC') as scheduled_for
    from public.notification_preferences p
    join public.profiles profile on profile.user_id = p.user_id
    cross join lateral (
      select now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC') as local_time,
        (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::date as local_date
    ) local_now
    where p.enabled and p.morning_summary
      and local_now.local_time >= local_now.local_date + p.morning_time
      and local_now.local_time < local_now.local_date + p.morning_time + interval '1 hour'
    union all
    select p.user_id, local_now.local_date, 'evening'::text as kind,
      (local_now.local_date + p.evening_time) at time zone coalesce(nullif(profile.timezone, ''), 'UTC') as scheduled_for
    from public.notification_preferences p
    join public.profiles profile on profile.user_id = p.user_id
    cross join lateral (
      select now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC') as local_time,
        (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::date as local_date
    ) local_now
    where p.enabled and p.evening_summary
      and local_now.local_time >= local_now.local_date + p.evening_time
      and local_now.local_time < local_now.local_date + p.evening_time + interval '1 hour'
  ) candidates
  on conflict (user_id, local_date, kind) do nothing;
  get diagnostics v_created = row_count;
  return v_created;
end;
$$;

create or replace function public.claim_due_summaries(p_batch_size integer default 40)
returns table (id uuid, user_id uuid, kind text, local_date date)
language plpgsql security definer set search_path = public
as $$
begin
  return query
    with due as (
      select s.id
      from public.scheduled_summaries s
      join public.notification_preferences p on p.user_id = s.user_id and p.enabled = true
      join public.profiles profile on profile.user_id = s.user_id
      where (s.status in ('pending','failed') or (s.status = 'sending' and s.sending_started_at < now() - interval '10 minutes'))
        and s.next_attempt_at <= now() and s.attempts < 5
        and not (
          p.quiet_start is not null and p.quiet_end is not null
          and case when p.quiet_start = p.quiet_end then false
            when p.quiet_start < p.quiet_end
            then (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::time >= p.quiet_start
              and (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::time < p.quiet_end
            else (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::time >= p.quiet_start
              or (now() at time zone coalesce(nullif(profile.timezone, ''), 'UTC'))::time < p.quiet_end
          end
        )
      order by s.next_attempt_at
      for update of s skip locked
      limit least(greatest(p_batch_size, 1), 100)
    ),
    claimed as (
      update public.scheduled_summaries s
      set status = 'sending', attempts = attempts + 1, sending_started_at = now(), last_error = null
      from due
      where s.id = due.id
      returning s.id, s.user_id, s.kind, s.local_date
    )
    select c.id, c.user_id, c.kind, c.local_date from claimed c;
end;
$$;

create or replace function public.finish_summary(p_summary_id uuid, p_error text default null)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.scheduled_summaries
  set status = case when p_error is null then 'sent' else 'failed' end,
      delivered_at = case when p_error is null then now() else null end,
      sending_started_at = null,
      last_error = left(p_error, 1000),
      next_attempt_at = case when p_error is null then next_attempt_at
        else now() + make_interval(mins => least(1440, power(2, attempts)::integer * 5)) end
  where id = p_summary_id and status = 'sending';
end;
$$;

alter table public.profiles enable row level security;
alter table public.dogs enable row level security;
alter table public.wallets enable row level security;
alter table public.recurring_task_rules enable row level security;
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.shop_items enable row level security;
alter table public.user_inventory enable row level security;
alter table public.dog_equipment enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.scheduled_reminders enable row level security;
alter table public.scheduled_summaries enable row level security;
alter table public.summary_delivery_receipts enable row level security;
alter table public.daily_statistics enable row level security;
alter table public.virtual_worlds enable row level security;
alter table public.world_decorations enable row level security;

create policy "Profiles are private" on public.profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Dogs are private" on public.dogs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Wallet is readable by its owner" on public.wallets for select to authenticated using (user_id = auth.uid());
create policy "Rules belong to their owner" on public.recurring_task_rules for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Tasks belong to their owner" on public.tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Completions are readable by their owner" on public.task_completions for select to authenticated using (user_id = auth.uid());
create policy "Transactions are readable by their owner" on public.coin_transactions for select to authenticated using (user_id = auth.uid());
create policy "Shop catalog is public" on public.shop_items for select to anon, authenticated using (active = true);
create policy "Inventory belongs to its owner" on public.user_inventory for select to authenticated using (user_id = auth.uid());
create policy "Equipment belongs to its dog owner" on public.dog_equipment for all to authenticated
  using (exists (select 1 from public.dogs d where d.id = dog_id and d.user_id = auth.uid()))
  with check (exists (select 1 from public.dogs d where d.id = dog_id and d.user_id = auth.uid())
    and exists (select 1 from public.user_inventory i where i.user_id = auth.uid() and i.item_id = dog_equipment.item_id));
create policy "Achievement catalog is public" on public.achievements for select to anon, authenticated using (true);
create policy "Unlocked achievements are private" on public.user_achievements for select to authenticated using (user_id = auth.uid());
create policy "Notification preferences belong to their owner" on public.notification_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Push subscriptions belong to their owner" on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Reminders are readable by their owner" on public.scheduled_reminders for select to authenticated using (user_id = auth.uid());
create policy "Summaries belong to their owner" on public.scheduled_summaries for select to authenticated using (user_id = auth.uid());
create policy "Summary receipts belong to their user" on public.summary_delivery_receipts for select to authenticated using (user_id = auth.uid());
create policy "Statistics belong to their owner" on public.daily_statistics for select to authenticated using (user_id = auth.uid());
create policy "World belongs to its owner" on public.virtual_worlds for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Decorations belong to their world owner" on public.world_decorations for all to authenticated
  using (exists (select 1 from public.virtual_worlds w where w.id = world_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.virtual_worlds w where w.id = world_id and w.user_id = auth.uid())
    and exists (select 1 from public.virtual_worlds w join public.user_inventory i on i.user_id = w.user_id
      where w.id = world_decorations.world_id and w.user_id = auth.uid() and i.item_id = world_decorations.item_id));

revoke all on function public.provision_new_user() from public, anon, authenticated;
revoke all on function public.validate_profile_timezone() from public, anon, authenticated;
revoke all on function public.schedule_task_reminder() from public, anon, authenticated;
revoke all on function public.generate_recurring_tasks() from public, anon, authenticated;
revoke all on function public.claim_due_reminders(integer) from public, anon, authenticated;
revoke all on function public.finish_reminder(uuid, text) from public, anon, authenticated;
revoke all on function public.queue_due_summaries() from public, anon, authenticated;
revoke all on function public.claim_due_summaries(integer) from public, anon, authenticated;
revoke all on function public.finish_summary(uuid, text) from public, anon, authenticated;
revoke all on function public.complete_task(uuid) from public, anon;
revoke all on function public.purchase_shop_item(text, text) from public, anon;
grant execute on function public.complete_task(uuid) to authenticated;
grant execute on function public.purchase_shop_item(text, text) to authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;
grant execute on function public.finish_reminder(uuid, text) to service_role;
grant execute on function public.queue_due_summaries() to service_role;
grant execute on function public.claim_due_summaries(integer) to service_role;
grant execute on function public.finish_summary(uuid, text) to service_role;
grant execute on function public.generate_recurring_tasks() to service_role;

grant select on public.profiles, public.dogs, public.wallets, public.recurring_task_rules,
  public.tasks, public.task_completions, public.coin_transactions, public.shop_items,
  public.user_inventory, public.dog_equipment, public.achievements, public.user_achievements,
  public.notification_preferences, public.push_subscriptions, public.scheduled_reminders,
  public.scheduled_summaries, public.summary_delivery_receipts, public.push_delivery_receipts,
  public.daily_statistics, public.virtual_worlds, public.world_decorations to authenticated;
grant all on public.push_subscriptions, public.scheduled_reminders, public.push_delivery_receipts to service_role;
grant all on public.scheduled_summaries, public.summary_delivery_receipts to service_role;
grant select on public.tasks, public.task_completions, public.profiles, public.notification_preferences to service_role;
grant insert, update, delete on public.profiles, public.dogs, public.recurring_task_rules,
  public.tasks, public.notification_preferences, public.push_subscriptions,
  public.dog_equipment, public.virtual_worlds, public.world_decorations to authenticated;
grant select on public.shop_items, public.achievements to anon;
