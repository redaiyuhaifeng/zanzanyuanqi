-- 攒攒元气 · 数据库结构与行级安全
-- 使用方法：Supabase 控制台 → SQL Editor → New query → 整段粘贴 → Run
-- 该脚本可重复执行（幂等），不会删除已有数据。

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------
-- 1. profiles：与 auth.users 一一对应，存元气与收藏、会员信息
-- ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '元气同学',
  energy integer not null default 0 check (energy >= 0),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 2. energy_ledger：元气流水（获得 / 兑换消耗 / 奖励）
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
-- 索引
-- ---------------------------------------------------------------
create index if not exists gacha_user_time_idx on public.gacha_records (user_id, created_at desc);
create index if not exists ledger_user_time_idx on public.energy_ledger (user_id, created_at desc);
create index if not exists day_checkins_user_day_idx on public.day_checkins (user_id, day desc);

-- ---------------------------------------------------------------
-- 行级安全：每个用户只能读写自己的行
-- ---------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.energy_ledger enable row level security;
alter table public.gacha_records enable row level security;
alter table public.day_checkins enable row level security;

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
  foreach t in array array['energy_ledger', 'gacha_records', 'day_checkins']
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
  public.energy_ledger,
  public.gacha_records,
  public.day_checkins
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

-- ---------------------------------------------------------------
-- 13. 买断制会员体系（元气旅人 free / 元气守护者 guardian）
--     管理员只能在 Supabase 后台手动把 profiles.role 设为 admin。
--     权限字段不可由前端直接修改：profiles 的 insert/update 改成列级授权，
--     会员开通/收回统一走 admin-users Edge Function（service_role）。
-- ---------------------------------------------------------------
alter table public.profiles add column if not exists role text not null default 'user'
  check (role in ('user', 'admin'));
alter table public.profiles add column if not exists membership_tier text not null default 'free'
  check (membership_tier in ('free', 'guardian'));
alter table public.profiles add column if not exists membership_type text not null default 'none'
  check (membership_type in ('none', 'lifetime'));
alter table public.profiles add column if not exists membership_activated_at timestamptz;
alter table public.profiles add column if not exists membership_source text
  check (membership_source is null or membership_source = 'manual');
alter table public.profiles add column if not exists membership_note text;

-- 老库若曾留下兑换码 / 演示来源且确认没有这类记录，顺手把约束收紧到只允许手动开通
do $
begin
  if not exists (
    select 1 from public.profiles
    where membership_source is not null and membership_source <> 'manual'
  ) then
    alter table public.profiles drop constraint if exists profiles_membership_source_check;
    alter table public.profiles add constraint profiles_membership_source_check
      check (membership_source is null or membership_source = 'manual');
  end if;
  if not exists (select 1 from public.membership_audit where source <> 'manual') then
    alter table public.membership_audit drop constraint if exists membership_audit_source_check;
    alter table public.membership_audit add constraint membership_audit_source_check
      check (source = 'manual');
  end if;
end
$;

-- 会员操作审计：open / revoke / note
create table if not exists public.membership_audit (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null check (action in ('open', 'revoke', 'note')),
  operator uuid references auth.users (id) on delete set null,
  source text not null default 'manual' check (source = 'manual'),
  note text,
  created_at timestamptz not null default now()
);

-- 每日额外加成领取记录：唯一约束保证同一用户同一天同一加成只发一次
create table if not exists public.daily_bonus_claims (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  bonus_type text not null default 'checkin',
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, date, bonus_type)
);

-- 小元帮我拆（AI）每日次数：成功才 +1
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  feature text not null,
  count integer not null default 0 check (count >= 0),
  unique (user_id, date, feature)
);

create index if not exists membership_audit_time_idx
  on public.membership_audit (created_at desc);
create index if not exists membership_audit_user_time_idx
  on public.membership_audit (user_id, created_at desc);
create index if not exists daily_bonus_claims_date_idx
  on public.daily_bonus_claims (date, bonus_type);
create index if not exists ai_usage_date_idx
  on public.ai_usage (date, feature);
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_membership_idx on public.profiles (membership_tier);

-- 新表开启 RLS：普通用户只能读自己的记录；写入只允许服务端函数 / service_role
alter table public.membership_audit enable row level security;
alter table public.daily_bonus_claims enable row level security;
alter table public.ai_usage enable row level security;

drop policy if exists membership_audit_select_own on public.membership_audit;
create policy membership_audit_select_own on public.membership_audit
  for select using (auth.uid() = user_id);

drop policy if exists daily_bonus_claims_select_own on public.daily_bonus_claims;
create policy daily_bonus_claims_select_own on public.daily_bonus_claims
  for select using (auth.uid() = user_id);

drop policy if exists ai_usage_select_own on public.ai_usage;
create policy ai_usage_select_own on public.ai_usage
  for select using (auth.uid() = user_id);

-- 权限收紧：匿名/普通用户不能直接写这些记录，只能由后端校验后写入
revoke all on public.membership_audit from anon, authenticated;
revoke all on public.daily_bonus_claims from anon, authenticated;
revoke all on public.ai_usage from anon, authenticated;

grant select on
  public.membership_audit,
  public.daily_bonus_claims,
  public.ai_usage
to authenticated;

grant select, insert, update, delete on
  public.membership_audit,
  public.daily_bonus_claims,
  public.ai_usage
to service_role;
grant select, insert, update, delete on public.profiles to service_role;
grant usage on schema public to service_role;

-- profiles 列级授权：普通用户不能自己改 role / membership_* 字段
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, nickname) on public.profiles to authenticated;
grant update (nickname, energy, collection_level) on public.profiles to authenticated;

-- 后端判断会员身份：仅 membership_tier = 'guardian' 视为会员（买断制不自动过期）
create or replace function public.is_member(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and uid = auth.uid() and p.membership_tier = 'guardian'
  );
$$;

revoke all on function public.is_member(uuid) from public;
grant execute on function public.is_member(uuid) to authenticated, service_role;

-- 每日打卡（含会员 +5 加成）服务端原子发放：
-- 基础 +1；会员当天首次额外 +5（写 daily_bonus_claims 唯一约束去重）；同日重改不加；失败整体回滚不计。
-- 规则数值对照（修改需同步）：基础 +1、守护者加成 +5、加成类型 checkin；
-- 对应位置：src/lib/membership.js、supabase/functions/wbs-suggest/index.ts、supabase/functions/admin-users/index.ts
create or replace function public.save_day_checkin(
  p_day date,
  p_type text,
  p_label text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Shanghai')::date;
  v_profile public.profiles%rowtype;
  v_existing boolean := false;
  v_base integer := 0;
  v_bonus integer := 0;
  v_claimed integer := 0;
  v_energy integer := 0;
  v_bonus_claimed boolean := false;
  v_label text := nullif(btrim(coalesce(p_label, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_uid is null then
    raise exception '请先登录' using errcode = '28000';
  end if;
  if p_day is null or p_day <> v_today then
    raise exception '只能打今天的卡' using errcode = '22023';
  end if;
  if p_type not in ('study', 'relax', 'move', 'shop', 'custom') then
    raise exception '打卡类型不对' using errcode = '22023';
  end if;
  if p_type = 'custom' and (v_label is null or char_length(v_label) > 8) then
    raise exception '自定义类型需要 1～8 个字的名称' using errcode = '22023';
  end if;
  if p_type <> 'custom' then
    v_label := null;
  end if;
  if v_note is not null and char_length(v_note) > 50 then
    raise exception '备注最多 50 个字' using errcode = '22023';
  end if;

  -- 锁住本人资料行，串行处理同账号并发打卡
  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception '找不到个人信息' using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.day_checkins where user_id = v_uid and day = p_day
  ) into v_existing;

  if v_existing then
    update public.day_checkins
      set type = p_type, label = v_label, note = v_note, updated_at = now()
      where user_id = v_uid and day = p_day;

    select exists (
      select 1 from public.daily_bonus_claims
      where user_id = v_uid and date = v_today and bonus_type = 'checkin'
    ) into v_bonus_claimed;

    return jsonb_build_object(
      'created', false,
      'base_gained', 0,
      'bonus_gained', 0,
      'energy', v_profile.energy,
      'bonus_claimed', v_bonus_claimed
    );
  end if;

  insert into public.day_checkins (user_id, day, type, label, note, energy_awarded)
  values (v_uid, p_day, p_type, v_label, v_note, 1);

  v_base := 1;

  if v_profile.membership_tier = 'guardian' then
    insert into public.daily_bonus_claims (user_id, date, bonus_type, amount)
    values (v_uid, v_today, 'checkin', 5)
    on conflict (user_id, date, bonus_type) do nothing;
    get diagnostics v_claimed = row_count;
    if v_claimed > 0 then
      v_bonus := 5;
    end if;
  end if;

  v_bonus_claimed := (v_bonus > 0);
  v_energy := v_profile.energy + v_base + v_bonus;

  update public.profiles set energy = v_energy where id = v_uid;

  insert into public.energy_ledger (user_id, delta, reason, note)
  values (v_uid, v_base, 'checkin', '每日打卡');

  if v_bonus > 0 then
    insert into public.energy_ledger (user_id, delta, reason, note)
    values (v_uid, v_bonus, 'reward', '守护者每日打卡加成');
  end if;

  return jsonb_build_object(
    'created', true,
    'base_gained', v_base,
    'bonus_gained', v_bonus,
    'energy', v_energy,
    'bonus_claimed', v_bonus_claimed
  );
end;
$$;

revoke all on function public.save_day_checkin(date, text, text, text) from public;
grant execute on function public.save_day_checkin(date, text, text, text) to authenticated;

-- 小元帮我拆：成功后才原子占用一次额度；超过上限返回 -1，不生成记录
create or replace function public.consume_ai_usage(
  p_user uuid,
  p_feature text,
  p_limit integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'Asia/Shanghai')::date;
  v_count integer := null;
begin
  if p_user is null or p_feature is null or p_feature = '' then
    return -1;
  end if;
  if p_limit is null or p_limit < 1 then
    return -1;
  end if;

  insert into public.ai_usage as u (user_id, date, feature, count)
  values (p_user, v_day, p_feature, 1)
  on conflict (user_id, date, feature)
  do update set count = u.count + 1
  where u.count < p_limit
  returning u.count into v_count;

  if v_count is null then
    return -1;
  end if;

  return v_count;
end;
$$;

revoke all on function public.consume_ai_usage(uuid, text, integer) from public;
revoke all on function public.consume_ai_usage(uuid, text, integer) from anon, authenticated;
grant execute on function public.consume_ai_usage(uuid, text, integer) to service_role;

-- ---------------------------------------------------------------
-- 14. 管理员发放元气 + 用户首次打开到账弹窗（与 energy-grants.sql 内容一致）
-- ---------------------------------------------------------------
create table if not exists public.energy_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount integer not null check (amount > 0),
  operator uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);

create index if not exists energy_grants_user_pending_idx
  on public.energy_grants (user_id, created_at)
  where notified_at is null;

alter table public.energy_grants enable row level security;

drop policy if exists energy_grants_select_own on public.energy_grants;
create policy energy_grants_select_own on public.energy_grants
  for select using (auth.uid() = user_id);

revoke all on public.energy_grants from anon, authenticated;
grant select on public.energy_grants to authenticated;
grant select, insert, update, delete on public.energy_grants to service_role;

alter table public.membership_audit drop constraint if exists membership_audit_action_check;
alter table public.membership_audit add constraint membership_audit_action_check
  check (action in ('open', 'revoke', 'note', 'grant_energy'));

create or replace function public.admin_grant_energy(
  p_user_id uuid,
  p_amount integer,
  p_operator uuid,
  p_note text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_energy integer;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 200), '');
begin
  if p_amount is null or p_amount <= 0 or p_amount > 99999 then
    raise exception '发放数量需为 1～99999 的整数' using errcode = '22023';
  end if;
  if p_user_id is null then
    raise exception '用户 ID 不正确' using errcode = '22023';
  end if;

  update public.profiles set energy = energy + p_amount
  where id = p_user_id
  returning energy into v_energy;

  if not found then
    raise exception '该用户还没有个人资料，需先登录一次' using errcode = 'P0002';
  end if;

  insert into public.energy_ledger (user_id, delta, reason, note)
  values (p_user_id, p_amount, 'adjust', coalesce(v_note, '管理员发放元气'));

  insert into public.energy_grants (user_id, amount, operator)
  values (p_user_id, p_amount, p_operator);

  insert into public.membership_audit (user_id, action, operator, source, note)
  values (
    p_user_id,
    'grant_energy',
    p_operator,
    'manual',
    '发放 ' || p_amount || ' 元气' || case when v_note is not null then ' · ' || v_note else '' end
  );

  return v_energy;
end;
$$;

revoke all on function public.admin_grant_energy(uuid, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_grant_energy(uuid, integer, uuid, text) to service_role;

create or replace function public.mark_energy_grants_notified()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.energy_grants
  set notified_at = now()
  where user_id = auth.uid() and notified_at is null;
end;
$$;

revoke all on function public.mark_energy_grants_notified() from public, anon;
grant execute on function public.mark_energy_grants_notified() to authenticated;

-- ---------------------------------------------------------------
-- 15. 项目结算改发元气 + 交付物 + 私有存储桶（与 project-reward.sql 内容一致）
-- ---------------------------------------------------------------
alter table public.projects add column if not exists template_key text;
alter table public.projects add column if not exists current_phase text;
alter table public.projects add column if not exists reward_claimed boolean not null default false;
alter table public.projects add column if not exists deliverable_required boolean not null default true;
alter table public.projects add column if not exists deliverable_hint text;
alter table public.projects add column if not exists completed_at timestamptz;

update public.projects
set reward_claimed = true
where status = 'done' and reward_claimed = false;

alter table public.project_steps add column if not exists phase text;
alter table public.project_steps add column if not exists milestone text;

alter table public.energy_ledger add column if not exists source text;
alter table public.energy_ledger add column if not exists ref_id uuid;

alter table public.energy_ledger drop constraint if exists energy_ledger_reason_check;
alter table public.energy_ledger add constraint energy_ledger_reason_check
  check (reason in ('checkin', 'gacha', 'reward', 'adjust', 'project_complete'));

create unique index if not exists energy_ledger_project_complete_once_idx
  on public.energy_ledger (ref_id)
  where source = 'project_complete';

create table if not exists public.project_deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('text', 'file')),
  content text,
  file_path text,
  created_at timestamptz not null default now()
);

create index if not exists project_deliverables_project_idx
  on public.project_deliverables (project_id, created_at);

alter table public.project_deliverables enable row level security;

drop policy if exists project_deliverables_select_own on public.project_deliverables;
create policy project_deliverables_select_own on public.project_deliverables
  for select using (auth.uid() = user_id);

revoke all on public.project_deliverables from anon, authenticated;
grant select on public.project_deliverables to authenticated;
grant select, insert, update, delete on public.project_deliverables to service_role;

insert into storage.buckets (id, name, public, file_size_limit)
values ('project-deliverables', 'project-deliverables', false, 5242880)
on conflict (id) do nothing;

update storage.buckets
set public = false, file_size_limit = 5242880
where id = 'project-deliverables';

drop policy if exists project_deliverables_storage_select on storage.objects;
create policy project_deliverables_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'project-deliverables'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists project_deliverables_storage_insert on storage.objects;
create policy project_deliverables_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-deliverables'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists project_deliverables_storage_delete on storage.objects;
create policy project_deliverables_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'project-deliverables'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create or replace function public.settle_project_complete(
  p_project_id uuid,
  p_text text default null,
  p_file_path text default null,
  p_file_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_project public.projects%rowtype;
  v_text text := nullif(btrim(coalesce(p_text, '')), '');
  v_file_path text := nullif(btrim(coalesce(p_file_path, '')), '');
  v_file_name text := left(coalesce(nullif(btrim(coalesce(p_file_name, '')), ''), '交付文件'), 200);
  v_reward integer := 15;
  v_total integer := 0;
  v_done integer := 0;
  v_used integer := 0;
  v_balance integer := 0;
  v_new_balance integer := 0;
begin
  if v_uid is null then
    raise exception '请先登录后再结算';
  end if;
  if p_project_id is null then
    raise exception '找不到这个项目';
  end if;

  if v_text is not null and char_length(v_text) < 20 then
    raise exception '文字总结再写满 20 个字吧；只想交文件的话，把文字框清空也可以';
  end if;

  if v_file_path is not null then
    if v_file_path not like v_uid::text || '/%' then
      raise exception '文件路径不属于当前账号，请重新上传文件';
    end if;
    if not exists (
      select 1 from storage.objects
      where bucket_id = 'project-deliverables' and name = v_file_path
    ) then
      raise exception '上传的文件还没存好，请重新选择文件上传后再试';
    end if;
  end if;

  select * into v_project
  from public.projects
  where id = p_project_id and user_id = v_uid
  for update;

  if not found then
    raise exception '找不到这个项目';
  end if;
  if v_project.status = 'done' or v_project.reward_claimed then
    raise exception '这个项目已经结算过啦，不能重复领取哦';
  end if;

  if coalesce(v_project.deliverable_required, true) and v_text is null and v_file_path is null then
    raise exception '先写一段 20 字以上的总结，或上传一份文件再提交哦';
  end if;

  select energy into v_balance from public.profiles where id = v_uid for update;

  if v_project.duration = 'month' then
    v_reward := 25;
  elsif v_project.duration = 'long' then
    v_reward := 50;
  else
    v_reward := 15;
  end if;

  select coalesce(sum(delta), 0) into v_used
  from public.energy_ledger
  where user_id = v_uid
    and source = 'project_complete'
    and (created_at at time zone 'Asia/Shanghai')::date = (now() at time zone 'Asia/Shanghai')::date;

  if v_used + v_reward > 50 then
    raise exception '今天项目结算已经拿了 % / 50 元气啦，剩下的明天再结算也不迟', v_used;
  end if;

  if v_project.created_at is null or v_project.created_at > now() - interval '1 hour' then
    raise exception '项目创建满 1 小时后才能结算哦，可以先检查一下任务勾选';
  end if;

  select
    count(*) filter (where (depth = 2)) ,
    count(*) filter (where (depth = 2) and done = true)
  into v_total, v_done
  from public.project_steps
  where project_id = p_project_id and user_id = v_uid;

  if v_total = 0 then
    raise exception '项目里还没有可完成的任务，先添加任务并全部勾完吧';
  end if;
  if v_done < v_total then
    raise exception '还有 % 项任务没完成，完成率达到 100%% 就能结算啦', (v_total - v_done);
  end if;

  if v_text is not null then
    insert into public.project_deliverables (project_id, user_id, type, content)
    values (p_project_id, v_uid, 'text', v_text);
  end if;
  if v_file_path is not null then
    insert into public.project_deliverables (project_id, user_id, type, content, file_path)
    values (p_project_id, v_uid, 'file', v_file_name, v_file_path);
  end if;

  insert into public.energy_ledger (user_id, delta, reason, note, source, ref_id)
  values (
    v_uid,
    v_reward,
    'project_complete',
    '项目完成结算：' || left(v_project.name, 60),
    'project_complete',
    v_project.id
  );

  update public.projects
  set status = 'done',
      reward_claimed = true,
      completed_at = now(),
      proof_note = coalesce(v_text, proof_note)
  where id = p_project_id and user_id = v_uid;

  v_new_balance := coalesce(v_balance, 0) + v_reward;
  update public.profiles set energy = v_new_balance where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'reward', v_reward,
    'energy', v_new_balance,
    'today_used', v_used + v_reward,
    'completed_at', now()
  );
exception
  when unique_violation then
    raise exception '这个项目已经结算过啦，不能重复领取哦';
end;
$$;

revoke all on function public.settle_project_complete(uuid, text, text, text) from public, anon;
grant execute on function public.settle_project_complete(uuid, text, text, text) to authenticated;

revoke update on public.projects from anon, authenticated;
grant update (current_phase) on public.projects to authenticated;

-- ---------------------------------------------------------------
-- 16. 会员权益扩充 + 探索规则调整（与 membership-perks.sql 内容一致）
--     1) 会员每月 5 次补签：checkin_makeups 按月计数，不结转次月；
--        补签计入连续打卡与当月打卡天数，+1 元气，可触发月度签到奖励。
--     2) 九宫格每天 1 次，会员每天 2 次（次数判断在前端按会员身份进行）。
--     3) 彩票刷新任务：每张彩票最多刷新 5 次（5 条任务共用），
--        非会员每次扣 5 元气，会员免费；仅可刷新未完成任务。
-- ---------------------------------------------------------------
create table if not exists public.checkin_makeups (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create index if not exists checkin_makeups_user_month_idx
  on public.checkin_makeups (user_id, month);

alter table public.checkin_makeups enable row level security;

drop policy if exists checkin_makeups_select_own on public.checkin_makeups;
create policy checkin_makeups_select_own on public.checkin_makeups
  for select using (auth.uid() = user_id);

revoke all on public.checkin_makeups from anon, authenticated;
grant select on public.checkin_makeups to authenticated;
grant select, insert, update, delete on public.checkin_makeups to service_role;

revoke insert, update, delete on public.day_checkins from anon, authenticated;

alter table public.explore_lotteries
  add column if not exists refreshes_used integer not null default 0
  check (refreshes_used between 0 and 5);

create or replace function public.backfill_day_checkin(
  p_day date,
  p_type text,
  p_label text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Shanghai')::date;
  v_month text;
  v_profile public.profiles%rowtype;
  v_used integer := 0;
  v_energy integer := 0;
  v_label text := nullif(btrim(coalesce(p_label, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_uid is null then
    raise exception '请先登录' using errcode = '28000';
  end if;
  if p_day is null then
    raise exception '补签日期不对' using errcode = '22023';
  end if;
  v_month := to_char(v_today, 'YYYY-MM');

  if p_day >= v_today then
    raise exception '只能补签今天之前的日子' using errcode = '22023';
  end if;
  if to_char(p_day, 'YYYY-MM') <> v_month then
    raise exception '只能补签本月的日子' using errcode = '22023';
  end if;
  if p_type not in ('study', 'relax', 'move', 'shop', 'custom') then
    raise exception '打卡类型不对' using errcode = '22023';
  end if;
  if p_type = 'custom' and (v_label is null or char_length(v_label) > 8) then
    raise exception '自定义类型需要 1～8 个字的名称' using errcode = '22023';
  end if;
  if p_type <> 'custom' then
    v_label := null;
  end if;
  if v_note is not null and char_length(v_note) > 50 then
    raise exception '备注最多 50 个字' using errcode = '22023';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception '找不到个人信息' using errcode = 'P0002';
  end if;
  if v_profile.membership_tier is distinct from 'guardian' then
    raise exception '补签是元气守护者专属权益';
  end if;

  if exists (
    select 1 from public.day_checkins where user_id = v_uid and day = p_day
  ) then
    raise exception '这天已经打过卡了';
  end if;

  select count(*) into v_used
  from public.checkin_makeups
  where user_id = v_uid and month = v_month;
  if v_used >= 5 then
    raise exception '本月补签次数已用完';
  end if;

  insert into public.checkin_makeups (user_id, month, day)
  values (v_uid, v_month, p_day);

  insert into public.day_checkins (user_id, day, type, label, note, energy_awarded)
  values (v_uid, p_day, p_type, v_label, v_note, 1);

  v_energy := coalesce(v_profile.energy, 0) + 1;
  update public.profiles set energy = v_energy where id = v_uid;

  insert into public.energy_ledger (user_id, delta, reason, note)
  values (v_uid, 1, 'checkin', '补签打卡');

  return jsonb_build_object(
    'created', true,
    'base_gained', 1,
    'energy', v_energy,
    'used', v_used + 1,
    'remaining', 5 - (v_used + 1)
  );
end;
$$;

revoke all on function public.backfill_day_checkin(date, text, text, text) from public, anon;
grant execute on function public.backfill_day_checkin(date, text, text, text) to authenticated;

create or replace function public.refresh_lottery_task(
  p_lottery_id uuid,
  p_task_id text,
  p_new_task jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_row public.explore_lotteries%rowtype;
  v_updated public.explore_lotteries%rowtype;
  v_tasks jsonb;
  v_task jsonb;
  v_found boolean := false;
  v_new_id text;
  v_new_domain text;
  v_new_text text;
  v_new_task jsonb;
  v_cost integer := 0;
  v_energy integer := 0;
  v_used integer := 0;
begin
  if v_uid is null then
    raise exception '请先登录' using errcode = '28000';
  end if;

  v_new_id := nullif(btrim(coalesce(p_new_task->>'id', '')), '');
  v_new_domain := nullif(btrim(coalesce(p_new_task->>'domain', '')), '');
  v_new_text := nullif(btrim(coalesce(p_new_task->>'text', '')), '');
  if p_new_task is null
     or jsonb_typeof(p_new_task) <> 'object'
     or v_new_id is null
     or v_new_domain is null
     or v_new_text is null
     or char_length(v_new_text) > 60 then
    raise exception '新任务内容不对' using errcode = '22023';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception '找不到个人信息' using errcode = 'P0002';
  end if;

  select * into v_row
  from public.explore_lotteries
  where id = p_lottery_id and user_id = v_uid
  for update;
  if not found then
    raise exception '找不到这张彩票';
  end if;
  if v_row.status <> 'active' or v_row.scratched then
    raise exception '这张彩票已经结束了';
  end if;

  v_used := coalesce(v_row.refreshes_used, 0);
  if v_used >= 5 then
    raise exception '今日刷新次数已用完';
  end if;

  for v_task in select * from jsonb_array_elements(v_row.tasks) loop
    if v_task->>'id' = p_task_id then
      v_found := true;
      if coalesce(v_task->>'done', 'false') = 'true' then
        raise exception '已完成的任务不能刷新';
      end if;
      if coalesce(v_task->>'domain', '') <> v_new_domain then
        raise exception '新任务内容不对' using errcode = '22023';
      end if;
    elsif v_task->>'id' = v_new_id or v_task->>'text' = v_new_text then
      raise exception '新任务和已有任务重复啦' using errcode = '22023';
    end if;
  end loop;
  if not v_found then
    raise exception '找不到这个任务';
  end if;

  v_new_task := jsonb_build_object(
    'id', v_new_id,
    'domain', v_new_domain,
    'text', v_new_text,
    'done', false
  );
  select jsonb_agg(
    case when elem->>'id' = p_task_id then v_new_task else elem end
    order by ord
  )
  into v_tasks
  from jsonb_array_elements(v_row.tasks) with ordinality as t(elem, ord);

  v_cost := case when v_profile.membership_tier = 'guardian' then 0 else 5 end;
  v_energy := coalesce(v_profile.energy, 0);
  if v_cost > 0 then
    if v_energy < v_cost then
      raise exception '元气不足，还差 % 元气', (v_cost - v_energy);
    end if;
    v_energy := v_energy - v_cost;
    update public.profiles set energy = v_energy where id = v_uid;
    insert into public.energy_ledger (user_id, delta, reason, note)
    values (v_uid, -v_cost, 'adjust', '刷新彩票任务');
  end if;

  update public.explore_lotteries
  set tasks = v_tasks, refreshes_used = v_used + 1
  where id = v_row.id
  returning * into v_updated;

  return jsonb_build_object(
    'lottery', to_jsonb(v_updated),
    'energy', v_energy,
    'cost', v_cost,
    'remaining', 5 - (v_used + 1)
  );
end;
$$;

revoke all on function public.refresh_lottery_task(uuid, text, jsonb) from public, anon;
grant execute on function public.refresh_lottery_task(uuid, text, jsonb) to authenticated;

-- ---------------------------------------------------------------
-- 旧库手动清理（可选，默认注释不执行；执行前请先备份数据）
-- 新库不会再创建下列旧表/旧列；已有库如需彻底清理，可自行取消注释后执行：
-- drop table if exists public.task_steps;
-- drop table if exists public.checkins;
-- drop table if exists public.tasks;
-- drop table if exists public.goals;
-- drop table if exists public.member_benefits;
-- alter table public.profiles drop column if exists rare_tickets;
-- alter table public.profiles drop column if exists last_ticket_week;
-- ---------------------------------------------------------------
