-- 攒攒元气 · 自由生活画布（独立模块）数据表
-- 使用方法：Supabase 控制台 → SQL Editor → New query → 整段粘贴 → Run
-- 可重复执行（幂等），不会删除已有数据。
-- 依赖：请先运行 supabase/schema.sql（提供 profiles.membership_tier 与 public.is_member）。
-- 边界：画布只存自己的节点 / 连线 / 自定义类型 / 视图，不写回任何主站业务表。
-- 权限：仅元气守护者（membership_tier = 'guardian'）可读写；免费用户历史数据保留不删。

-- ---------------------------------------------------------------
-- 1. canvas_nodes：画布节点（project / task / routine / goal / note / custom）
--    id 为前端生成的字符串（如 n_xxx），同一用户内唯一
-- ---------------------------------------------------------------
create table if not exists public.canvas_nodes (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('project', 'task', 'routine', 'goal', 'note', 'custom')),
  title text not null default '',
  note text,
  status text,
  progress integer check (progress is null or (progress >= 0 and progress <= 100)),
  progress_mode text,
  priority text,
  due_date text,
  freq_mode text,
  freq_count integer,
  freq_custom text,
  motivation text,
  time_range text,
  text text,
  color text,
  icon text,
  custom_name text,
  x double precision not null default 0,
  y double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------
-- 2. canvas_edges：画布连线（from -> to，relation 为关系语义 key，未设置为 null）
--    外键按 (user_id, id) 关联，删除节点时自动清掉其连线
-- ---------------------------------------------------------------
create table if not exists public.canvas_edges (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_node_id text not null,
  to_node_id text not null,
  relation text,
  created_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, from_node_id) references public.canvas_nodes (user_id, id) on delete cascade,
  foreign key (user_id, to_node_id) references public.canvas_nodes (user_id, id) on delete cascade
);

-- ---------------------------------------------------------------
-- 3. canvas_custom_types：画布自定义节点类型（最多 8 种，由前端限制）
-- ---------------------------------------------------------------
create table if not exists public.canvas_custom_types (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text,
  icon text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------
-- 4. user_canvas_view：画布视图（每个用户一条，记录平移与缩放）
-- ---------------------------------------------------------------
create table if not exists public.user_canvas_view (
  user_id uuid primary key references auth.users (id) on delete cascade,
  x double precision not null default 0,
  y double precision not null default 0,
  scale double precision not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists canvas_nodes_user_idx on public.canvas_nodes (user_id);
create index if not exists canvas_edges_user_idx on public.canvas_edges (user_id);
create index if not exists canvas_custom_types_user_idx on public.canvas_custom_types (user_id);

-- ---------------------------------------------------------------
-- 会员校验函数：与 schema.sql 保持一致，确保画布 RLS 能直接调用
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 行级安全：所有表开启 RLS，仅本人且为元气守护者可读写
-- 免费用户数据保留在库里，但读写请求会被 RLS 拒绝；重新开通后恢复。
-- ---------------------------------------------------------------
alter table public.canvas_nodes enable row level security;
alter table public.canvas_edges enable row level security;
alter table public.canvas_custom_types enable row level security;
alter table public.user_canvas_view enable row level security;

drop policy if exists canvas_nodes_select_own on public.canvas_nodes;
create policy canvas_nodes_select_own on public.canvas_nodes
  for select using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_nodes_insert_own on public.canvas_nodes;
create policy canvas_nodes_insert_own on public.canvas_nodes
  for insert with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_nodes_update_own on public.canvas_nodes;
create policy canvas_nodes_update_own on public.canvas_nodes
  for update using (auth.uid() = user_id and public.is_member(auth.uid()))
  with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_nodes_delete_own on public.canvas_nodes;
create policy canvas_nodes_delete_own on public.canvas_nodes
  for delete using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_edges_select_own on public.canvas_edges;
create policy canvas_edges_select_own on public.canvas_edges
  for select using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_edges_insert_own on public.canvas_edges;
create policy canvas_edges_insert_own on public.canvas_edges
  for insert with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_edges_update_own on public.canvas_edges;
create policy canvas_edges_update_own on public.canvas_edges
  for update using (auth.uid() = user_id and public.is_member(auth.uid()))
  with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_edges_delete_own on public.canvas_edges;
create policy canvas_edges_delete_own on public.canvas_edges
  for delete using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_custom_types_select_own on public.canvas_custom_types;
create policy canvas_custom_types_select_own on public.canvas_custom_types
  for select using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_custom_types_insert_own on public.canvas_custom_types;
create policy canvas_custom_types_insert_own on public.canvas_custom_types
  for insert with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_custom_types_update_own on public.canvas_custom_types;
create policy canvas_custom_types_update_own on public.canvas_custom_types
  for update using (auth.uid() = user_id and public.is_member(auth.uid()))
  with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists canvas_custom_types_delete_own on public.canvas_custom_types;
create policy canvas_custom_types_delete_own on public.canvas_custom_types
  for delete using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists user_canvas_view_select_own on public.user_canvas_view;
create policy user_canvas_view_select_own on public.user_canvas_view
  for select using (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists user_canvas_view_insert_own on public.user_canvas_view;
create policy user_canvas_view_insert_own on public.user_canvas_view
  for insert with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists user_canvas_view_update_own on public.user_canvas_view;
create policy user_canvas_view_update_own on public.user_canvas_view
  for update using (auth.uid() = user_id and public.is_member(auth.uid()))
  with check (auth.uid() = user_id and public.is_member(auth.uid()));

drop policy if exists user_canvas_view_delete_own on public.user_canvas_view;
create policy user_canvas_view_delete_own on public.user_canvas_view
  for delete using (auth.uid() = user_id and public.is_member(auth.uid()));

-- 只授权登录用户，匿名用户无表权限
revoke all on public.canvas_nodes from anon;
revoke all on public.canvas_edges from anon;
revoke all on public.canvas_custom_types from anon;
revoke all on public.user_canvas_view from anon;

grant select, insert, update, delete on
  public.canvas_nodes,
  public.canvas_edges,
  public.canvas_custom_types,
  public.user_canvas_view
to authenticated;
