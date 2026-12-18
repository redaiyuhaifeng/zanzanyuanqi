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
-- 测试账号 ceshizhanghao@qq.com 默认 9999 元气，其余与普通新账号一致（默认 0）
-- ---------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname, energy)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nickname', ''),
      split_part(coalesce(new.email, '同学'), '@', 1)
    ),
    case when lower(new.email) = 'ceshizhanghao@qq.com' then 9999 else 0 end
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

-- ---------------------------------------------------------------
-- 9. 待办重构：日常任务（routines / routine_logs）
--    routines = 日常条目；is_habit 为「习惯日常」，靠「当天有没有记录」判断勾没勾，
--    所以次日自动变回未完成，不需要定时任务去重置。
--    routine_logs 一天一条（routine_id + day 唯一），同时记录当天是否拿到元气，
--    用来算「每日前 5 个完成 +1 元气」。
-- ---------------------------------------------------------------
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  is_habit boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.routine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_id uuid not null references public.routines (id) on delete cascade,
  day date not null,
  energy_awarded integer not null default 0 check (energy_awarded between 0 and 1),
  done_at timestamptz not null default now(),
  unique (routine_id, day)
);

-- ---------------------------------------------------------------
-- 10. 待办重构：项目（projects / project_steps）
--    duration 只是展示分类（周 / 月 / 长期）；
--    box_type 在创建时按「截止日期 − 当天」的天数定档：≤7 盲卡 / ≤60 盲袋 / >60 盲盒。
--    proof_note 必填（结算手账的成果说明），proof_image 存压缩后的图片 data URL，
--    跟着账号走，不额外建 Storage。
-- ---------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  duration text not null default 'week' check (duration in ('week', 'month', 'long')),
  due_date date not null,
  box_type text not null default 'card' check (box_type in ('card', 'bag', 'box')),
  status text not null default 'active' check (status in ('active', 'done')),
  proof_note text,
  proof_image text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.project_steps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists routines_user_idx on public.routines (user_id, created_at);
create index if not exists routine_logs_day_idx on public.routine_logs (user_id, day);
create index if not exists projects_user_idx on public.projects (user_id, status, created_at desc);
create index if not exists project_steps_project_idx on public.project_steps (project_id, sort_order);

alter table public.routines enable row level security;
alter table public.routine_logs enable row level security;
alter table public.projects enable row level security;
alter table public.project_steps enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['routines', 'routine_logs', 'projects', 'project_steps']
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

grant select, insert, update, delete on
  public.routines,
  public.routine_logs,
  public.projects,
  public.project_steps
to authenticated;

-- 项目完成也要开盒，来源多一个 project
alter table public.gacha_records drop constraint if exists gacha_records_source_check;
alter table public.gacha_records
  add constraint gacha_records_source_check
  check (source in ('heavy', 'energy', 'ticket', 'project'));

-- 项目子任务支持三层 WBS：0 阶段 / 1 动作 / 2 验收点
alter table public.project_steps add column if not exists depth smallint not null default 0;

-- ---------------------------------------------------------------
-- 9. collection_records：收藏获得记录（积分按记录累加）
--    每次获得写一条；重复获得也写，points 为减半后的分数
-- ---------------------------------------------------------------
create table if not exists public.collection_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_type text not null check (item_type in ('card', 'badge', 'figure')),
  item_id text not null,
  quality text check (quality is null or quality in ('normal', 'energy')),
  points integer not null check (points > 0),
  is_duplicate boolean not null default false,
  source text not null default 'gacha',
  created_at timestamptz not null default now()
);

create index if not exists collection_records_user_time_idx
  on public.collection_records (user_id, created_at desc);
create index if not exists collection_records_user_item_idx
  on public.collection_records (user_id, item_type, item_id);

alter table public.collection_records enable row level security;

drop policy if exists collection_records_select_own on public.collection_records;
create policy collection_records_select_own on public.collection_records
  for select using (auth.uid() = user_id);

drop policy if exists collection_records_insert_own on public.collection_records;
create policy collection_records_insert_own on public.collection_records
  for insert with check (auth.uid() = user_id);

drop policy if exists collection_records_update_own on public.collection_records;
create policy collection_records_update_own on public.collection_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists collection_records_delete_own on public.collection_records;
create policy collection_records_delete_own on public.collection_records
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.collection_records to authenticated;

-- 收藏等级已结算到哪一级，用来发「每升一级 66 元气」且不重复发
alter table public.profiles add column if not exists collection_level integer not null default 1;

-- ---------------------------------------------------------------
-- 10. shop_items：店铺待拆物品（每买一个写一条，拆开后标记 opened）
-- ---------------------------------------------------------------
create table if not exists public.shop_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('card', 'bag', 'box')),
  status text not null default 'unopened' check (status in ('unopened', 'opened')),
  created_at timestamptz not null default now(),
  opened_at timestamptz
);

create index if not exists shop_items_user_idx
  on public.shop_items (user_id, status, kind, created_at);

alter table public.shop_items enable row level security;

drop policy if exists shop_items_select_own on public.shop_items;
create policy shop_items_select_own on public.shop_items
  for select using (auth.uid() = user_id);

drop policy if exists shop_items_insert_own on public.shop_items;
create policy shop_items_insert_own on public.shop_items
  for insert with check (auth.uid() = user_id);

drop policy if exists shop_items_update_own on public.shop_items;
create policy shop_items_update_own on public.shop_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists shop_items_delete_own on public.shop_items;
create policy shop_items_delete_own on public.shop_items
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.shop_items to authenticated;

-- ---------------------------------------------------------------
-- 11. 探索模块：九宫格（explore_grids）与任意彩票（explore_lotteries）
--     九宫格：day 为本地日期 YYYY-MM-DD；一天最多创建 2 张（含放弃的）；
--             同一时间只保留 1 张 active；前一天未完成的在加载时标记 expired。
--     彩票：一人一天只能有一张（unique user_id + day），确认即占用当日机会；
--           前一天未完成的同样在加载时标记 expired。
-- ---------------------------------------------------------------
create table if not exists public.explore_grids (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day text not null,
  cells jsonb not null check (jsonb_typeof(cells) = 'array' and jsonb_array_length(cells) = 9),
  display_cells jsonb not null check (jsonb_typeof(display_cells) = 'array' and jsonb_array_length(display_cells) = 9),
  mode text not null default 'normal' check (mode in ('normal', 'scratch')),
  revealed jsonb not null default '[]'::jsonb,
  done jsonb not null default '[]'::jsonb,
  reward integer not null default 15,
  rewarded boolean not null default false,
  status text not null default 'active' check (status in ('active', 'done', 'abandoned', 'expired')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  abandoned_at timestamptz
);

create index if not exists explore_grids_user_day_idx
  on public.explore_grids (user_id, day, created_at);

alter table public.explore_grids enable row level security;

drop policy if exists explore_grids_select_own on public.explore_grids;
create policy explore_grids_select_own on public.explore_grids
  for select using (auth.uid() = user_id);

drop policy if exists explore_grids_insert_own on public.explore_grids;
create policy explore_grids_insert_own on public.explore_grids
  for insert with check (auth.uid() = user_id);

drop policy if exists explore_grids_update_own on public.explore_grids;
create policy explore_grids_update_own on public.explore_grids
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists explore_grids_delete_own on public.explore_grids;
create policy explore_grids_delete_own on public.explore_grids
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.explore_grids to authenticated;

create table if not exists public.explore_lotteries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day text not null,
  ticket_no smallint not null default 1 check (ticket_no between 1 and 3),
  tasks jsonb not null check (jsonb_typeof(tasks) = 'array'),
  lucky_numbers jsonb not null check (jsonb_typeof(lucky_numbers) = 'array' and jsonb_array_length(lucky_numbers) = 10),
  scratched boolean not null default false,
  rewarded boolean not null default false,
  reward_multiplier integer not null default 1,
  reward_energy integer not null default 0,
  status text not null default 'active' check (status in ('active', 'done', 'expired')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, day)
);

create index if not exists explore_lotteries_user_day_idx
  on public.explore_lotteries (user_id, day);

alter table public.explore_lotteries enable row level security;

drop policy if exists explore_lotteries_select_own on public.explore_lotteries;
create policy explore_lotteries_select_own on public.explore_lotteries
  for select using (auth.uid() = user_id);

drop policy if exists explore_lotteries_insert_own on public.explore_lotteries;
create policy explore_lotteries_insert_own on public.explore_lotteries
  for insert with check (auth.uid() = user_id);

drop policy if exists explore_lotteries_update_own on public.explore_lotteries;
create policy explore_lotteries_update_own on public.explore_lotteries
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists explore_lotteries_delete_own on public.explore_lotteries;
create policy explore_lotteries_delete_own on public.explore_lotteries
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.explore_lotteries to authenticated;

-- ---------------------------------------------------------------
-- 12. checkin_month_rewards：月度打卡节点奖励领取记录（去重用）
--     当月打卡到 7 / 14 / 21 / 28 天各发一张盲卡，满当月天数发盲袋；
--     主键 (user_id, month, milestone) 保证同一个月同一节点只发一次。
-- ---------------------------------------------------------------
create table if not exists public.checkin_month_rewards (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null,
  milestone text not null,
  kind text not null check (kind in ('card', 'bag')),
  created_at timestamptz not null default now(),
  primary key (user_id, month, milestone)
);

alter table public.checkin_month_rewards enable row level security;

drop policy if exists checkin_month_rewards_select_own on public.checkin_month_rewards;
create policy checkin_month_rewards_select_own on public.checkin_month_rewards
  for select using (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_insert_own on public.checkin_month_rewards;
create policy checkin_month_rewards_insert_own on public.checkin_month_rewards
  for insert with check (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_update_own on public.checkin_month_rewards;
create policy checkin_month_rewards_update_own on public.checkin_month_rewards
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_delete_own on public.checkin_month_rewards;
create policy checkin_month_rewards_delete_own on public.checkin_month_rewards
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.checkin_month_rewards to authenticated;
