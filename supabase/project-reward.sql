-- 项目结算改发元气（防刷）+ 必交交付物 + 阶段/里程碑字段 + 私有文件存储桶
-- 用法：Supabase → SQL Editor → New query → 本文件全文粘贴 → Run
-- 可重复执行，不会清空或删除已有数据。无需重新部署任何 Edge Function。

-- ---------------------------------------------------------------
-- 1. projects 新字段（completed_at 表上已有，幂等兜底；box_type 保留兼容旧数据但不再发盲盒）
-- ---------------------------------------------------------------
alter table public.projects add column if not exists template_key text;
alter table public.projects add column if not exists current_phase text;
alter table public.projects add column if not exists reward_claimed boolean not null default false;
alter table public.projects add column if not exists deliverable_required boolean not null default true;
alter table public.projects add column if not exists deliverable_hint text;
alter table public.projects add column if not exists completed_at timestamptz;

-- 以前已经结算（status = done，当年拿的是盲盒）的老项目：标记为已领取，防止再结一次领元气
update public.projects
set reward_claimed = true
where status = 'done' and reward_claimed = false;

-- project_steps 增加阶段标识与阶段里程碑
alter table public.project_steps add column if not exists phase text;
alter table public.project_steps add column if not exists milestone text;

-- ---------------------------------------------------------------
-- 2. energy_ledger 增加 source / ref_id，reason 允许 project_complete，项目奖励严格一次
-- ---------------------------------------------------------------
alter table public.energy_ledger add column if not exists source text;
alter table public.energy_ledger add column if not exists ref_id uuid;

alter table public.energy_ledger drop constraint if exists energy_ledger_reason_check;
alter table public.energy_ledger add constraint energy_ledger_reason_check
  check (reason in ('checkin', 'gacha', 'reward', 'adjust', 'project_complete'));

-- 同一个 project_id 终身最多一条 source = project_complete 的发放流水（数据库层防重最后防线）
create unique index if not exists energy_ledger_project_complete_once_idx
  on public.energy_ledger (ref_id)
  where source = 'project_complete';

-- ---------------------------------------------------------------
-- 3. project_deliverables：交付物记录（只能读本人的；写入只允许结算函数）
-- ---------------------------------------------------------------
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

-- 撤销普通用户直接写交付物表的权限，杜绝绕过结算函数伪造交付物
revoke all on public.project_deliverables from anon, authenticated;
grant select on public.project_deliverables to authenticated;
grant select, insert, update, delete on public.project_deliverables to service_role;

-- ---------------------------------------------------------------
-- 4. 私有存储桶 project-deliverables（单文件 ≤5MB，按用户 ID 分目录隔离）
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 5. 原子结算函数：任何一步失败全部回滚，不发元气也不写交付物
--    校验：本人 + 未领取 + 创建满 1 小时 + 完成率 100%（有可勾任务）
--          + 交付物非空（文字满 20 字或文件已存在）+ 当日北京时间项目结算元气不超过 50
-- ---------------------------------------------------------------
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

  -- 文字若填写则必须满 20 字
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

  -- 锁住项目行（防同一项目并发重复结算）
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

  -- 锁住本人资料行：串行化同一用户的并发结算，保证每日 50 上限绝不被并发突破
  select energy into v_balance from public.profiles where id = v_uid for update;

  if v_project.duration = 'month' then
    v_reward := 25;
  elsif v_project.duration = 'long' then
    v_reward := 50;
  else
    v_reward := 15;
  end if;

  -- 当日（北京时间）已发放的项目结算元气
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

  -- 可勾任务 = depth = 2 的叶子任务行（模板阶段任务与老项目子任务统一口径）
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

  -- 写交付物（文字一行、文件一行）
  if v_text is not null then
    insert into public.project_deliverables (project_id, user_id, type, content)
    values (p_project_id, v_uid, 'text', v_text);
  end if;
  if v_file_path is not null then
    insert into public.project_deliverables (project_id, user_id, type, content, file_path)
    values (p_project_id, v_uid, 'file', v_file_name, v_file_path);
  end if;

  -- 写元气流水（source / ref_id 按规格，reason 同步 project_complete）
  insert into public.energy_ledger (user_id, delta, reason, note, source, ref_id)
  values (
    v_uid,
    v_reward,
    'project_complete',
    '项目完成结算：' || left(v_project.name, 60),
    'project_complete',
    v_project.id
  );

  -- 更新项目状态与奖励标记
  update public.projects
  set status = 'done',
      reward_claimed = true,
      completed_at = now(),
      proof_note = coalesce(v_text, proof_note)
  where id = p_project_id and user_id = v_uid;

  -- 加本人余额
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

-- ---------------------------------------------------------------
-- 6. projects 直接更新权限收紧：普通用户只能改 current_phase，
--    status / reward_claimed / completed_at 只能由上面的结算函数改
-- ---------------------------------------------------------------
revoke update on public.projects from anon, authenticated;
grant update (current_phase) on public.projects to authenticated;
