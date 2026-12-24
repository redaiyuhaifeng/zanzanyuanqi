-- ===============================================================
-- 16. 会员权益扩充 + 探索规则调整（与 supabase/schema.sql 第 16 节内容一致）
--     1) 会员每月 5 次补签：checkin_makeups 按月计数，不结转次月；
--        补签计入连续打卡与当月打卡天数，+1 元气，可触发月度签到奖励。
--     2) 九宫格每天 1 次，会员每天 2 次（次数判断在前端按会员身份进行）。
--     3) 彩票刷新任务：每张彩票最多刷新 5 次（5 条任务共用），
--        非会员每次扣 5 元气，会员免费；仅可刷新未完成任务。
--     可重复执行，不清空已有数据。
-- ===============================================================

-- 补签记录：一人一天一条，month 为 YYYY-MM，用于按月统计次数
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

-- 打卡表收紧权限：普通用户只能读，写入统一走 save_day_checkin / backfill_day_checkin
revoke insert, update, delete on public.day_checkins from anon, authenticated;

-- 彩票新增刷新次数列
alter table public.explore_lotteries
  add column if not exists refreshes_used integer not null default 0
  check (refreshes_used between 0 and 5);

-- 会员补签：只能补本月内、今天之前、还未打卡的日子；每月最多 5 次；+1 元气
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

-- 彩票刷新任务：校验本人、未结算、目标任务未完成、剩余次数；
-- 非会员扣 5 元气（会员免费）并替换为新任务，一次性提交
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
