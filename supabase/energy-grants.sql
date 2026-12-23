-- 管理员发放元气 + 用户首次打开到账弹窗（只弹一次）
-- 用法：Supabase → SQL Editor → New query → 本文件全文粘贴 → Run
-- 可重复执行，不会清空或修改已有数据。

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

-- 普通用户只能读自己的发放记录；写入与标记已读只能走安全函数 / service_role
revoke all on public.energy_grants from anon, authenticated;
grant select on public.energy_grants to authenticated;
grant select, insert, update, delete on public.energy_grants to service_role;

-- 审计表允许记录「发放元气」
alter table public.membership_audit drop constraint if exists membership_audit_action_check;
alter table public.membership_audit add constraint membership_audit_action_check
  check (action in ('open', 'revoke', 'note', 'grant_energy'));

-- 原子发放：加余额 + 写元气流水 + 写通知记录 + 写审计，任一步失败全部回滚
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

-- 用户点击「收下啦」后，把本人所有未读发放记录标记为已通知（之后不再弹窗）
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
