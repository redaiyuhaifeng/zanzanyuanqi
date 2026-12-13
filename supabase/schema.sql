-- 攒攒元气 · 数据库结构与行级安全
-- 使用方法：Supabase 控制台 → SQL Editor → New query → 整段粘贴 → Run
-- 该脚本可重复执行（幂等），不会删除已有数据。

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------
-- 1. profiles：与 auth.users 一一对应，存元气与稀有券
-- ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '元气同学',
  energy integer not null default 0 check (energy >= 0),
  rare_tickets integer not null default 0 check (rare_tickets >= 0),
  last_ticket_week text,
  created_at timestamptz not null default now()
);

-- 老库补列：里程碑领券的去重标记（周次，如 2026-W50）
alter table public.profiles add column if not exists last_ticket_week text;

-- ---------------------------------------------------------------
-- 2. goals：目标
-- ---------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  type text not null default 'light' check (type in ('light', 'medium', 'heavy')),
  status text not null default 'active' check (status in ('active', 'done', 'archived')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 3. tasks：目标下拆解出的事件（轻 / 中 / 重）
-- ---------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type text not null default 'light' check (type in ('light', 'medium', 'heavy')),
  energy_value integer not null default 1 check (energy_value between 0 and 10),
  is_done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

-- 待办看板需要的补充字段（老库用 add column 补，新库同样可重复执行）
alter table public.tasks add column if not exists category text not null default 'other';
alter table public.tasks add column if not exists urgency text not null default 'mid';
alter table public.tasks add column if not exists note text;
alter table public.tasks add column if not exists assignee text;
alter table public.tasks add column if not exists deliverable text;
alter table public.tasks add column if not exists due_date date;
alter table public.tasks add column if not exists status text not null default 'todo';

-- 允许不挂在目标下的独立待办
alter table public.tasks alter column goal_id drop not null;

-- 已经完成过的事件，状态对齐
update public.tasks set status = 'done' where is_done = true;

-- ---------------------------------------------------------------
-- 4. checkins：打卡流水（连续天数统计用）
-- ---------------------------------------------------------------
create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  done_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 5. energy_ledger：元气流水（获得 / 兑换消耗 / 奖励）
-- ---------------------------------------------------------------
create table if not exists public.energy_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('checkin', 'gacha', 'reward', 'adjust')),
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 6. gacha_records：开盒记录（图鉴与保底依据）
-- ---------------------------------------------------------------
create table if not exists public.gacha_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id text not null,
  rarity text not null check (rarity in ('common', 'rare', 'limited')),
  source text not null default 'energy' check (source in ('heavy', 'energy', 'ticket')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 7. day_checkins：每日打卡（手账日历的数据源）
--    一人一天只能有一条，主键 (user_id, day) 天然去重
--    type 存打卡类型的 id，label 只有「自定义」才会填
-- ---------------------------------------------------------------
create table if not exists public.day_checkins (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  type text not null check (type in ('study', 'relax', 'move', 'shop', 'custom')),
  label text check (label is null or char_length(label) between 1 and 8),
  note text check (note is null or char_length(note) <= 50),
  energy_awarded integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- ---------------------------------------------------------------
-- 8. task_steps：待办卡片里的子任务（WBS）
--    顺序用 sort_order，勾选状态用 done
-- ---------------------------------------------------------------
create table if not exists public.task_steps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 索引
-- ---------------------------------------------------------------
create index if not exists goals_user_idx on public.goals (user_id, created_at desc);
create index if not exists tasks_user_done_idx on public.tasks (user_id, is_done);
create index if not exists tasks_goal_idx on public.tasks (goal_id);
create index if not exists checkins_user_time_idx on public.checkins (user_id, done_at desc);
create index if not exists gacha_user_time_idx on public.gacha_records (user_id, created_at desc);
create index if not exists ledger_user_time_idx on public.energy_ledger (user_id, created_at desc);
create index if not exists day_checkins_user_day_idx on public.day_checkins (user_id, day desc);
create index if not exists task_steps_task_idx on public.task_steps (task_id, sort_order);

-- ---------------------------------------------------------------
-- 行级安全：每个用户只能读写自己的行
-- ---------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.tasks enable row level security;
alter table public.checkins enable row level security;
alter table public.energy_ledger enable row level security;
alter table public.gacha_records enable row level security;
alter table public.day_checkins enable row level security;
alter table public.task_steps enable row level security;

-- profiles：用 id 对齐 auth.uid()
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own on public.profiles
  for delete using (auth.uid() = id);

-- 其余业务表：统一用 user_id 对齐 auth.uid()
do $$
declare
  t text;
begin
  foreach t in array array['goals', 'tasks', 'checkins', 'energy_ledger', 'gacha_records', 'day_checkins', 'task_steps']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for select using (auth.uid() = user_id)',
      t || '_select_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for insert with check (auth.uid() = user_id)',
      t || '_insert_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t || '_update_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format(
      'create policy %I on public.%I for delete using (auth.uid() = user_id)',
      t || '_delete_own', t
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------
-- 注册时自动创建 profile
-- ---------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nickname', ''),
      split_part(coalesce(new.email, '同学'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------
-- 表权限：只给登录用户（authenticated）授权，匿名用户 anon 不给表权限
-- 新版 Supabase 用 SQL Editor 建表后不会自动授权，缺少这一段会报
-- permission denied for table profiles
-- ---------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- 显式列出本次涉及的表，避免上面 all tables 在某些权限组合下不生效
grant select, insert, update, delete on
  public.profiles,
  public.goals,
  public.tasks,
  public.checkins,
  public.energy_ledger,
  public.gacha_records,
  public.day_checkins,
  public.task_steps
to authenticated;
