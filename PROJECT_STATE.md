# 攒攒元气 · 项目状态

最后更新：2026-12-12

---

## 一、当前阶段

**阶段 3 完成：创建目标 → 拆解事件 → 今日页展示 已跑通**

- 第 1～3 步代码全部完成，`npm run build` 通过，本地 dev 各模块编译无报错。
- 数据库层已用真实请求验证：目标、事件可写入；删除目标会级联删除其下事件。
- 页面上的打卡圆圈暂时不可点（第 4 步接入打卡与开盒）。

---

## 二、已完成

| # | 事项 | 状态 |
| --- | --- | --- |
| 1 | 项目宪法 + 进度文件 | ✅ |
| 2 | 工程骨架、Tailwind 主题、7 页路由 | ✅ |
| 3 | 数据库 6 表 + RLS + 触发器 + 表权限 | ✅ |
| 4 | 注册 / 登录 / 登出 / 会话恢复 / 受保护路由 | ✅ |
| 5 | 真实请求验证跨账号隔离（A 的数据 B 看不到、改不动） | ✅ |
| 6 | 目标页：新建目标（轻/中/重）、删除目标 | ✅ |
| 7 | 目标下拆解事件：名称 + 类型 + 元气值，删除事件 | ✅ |
| 8 | 今日页：元气进度条、今日待办、已完成分组、今日节奏统计 | ✅ |
| 9 | Git 仓库初始化，首次提交 `02d272e`（25 文件，`.env.local` 已排除） | ✅ |

依赖：`@supabase/supabase-js` 2.120.0、`react-router-dom` 7.18.7。无动画库 / UI 库 / ORM。

### 环境记录

- 本机 Git：`C:\Program Files\Git`，版本 2.56.1.windows.2（已装好；若终端里 `git` 认不到，重开终端即可）。
- Supabase 项目：`ugqnsealesntpdlxbpts`，key 写在 `.env.local`（不入库）。

### 验证时创建的测试账号（可直接删除）

- `smoke.a.1797054462@example.com`、`smoke.b2.1797054527@example.com`，另有 1～2 个 `smoke.b.*`。
- 删除：Supabase 后台 → Authentication → Users → 勾选 → Delete。测试数据均已清空。

---

## 三、下一步（按顺序推进，一次一步）

| 顺序 | 步骤 | 可验证结果 | 状态 |
| --- | --- | --- | --- |
| 1 | 工程骨架 + 路由 | 可跑、7 页可跳转 | ✅ |
| 2 | Supabase 建表 + RLS + 注册登录 | 两账号互相看不到 | ✅ |
| 3 | 创建目标 + 拆解事件 + 今日页 | 目标与事件持久化并展示 | ✅ |
| 4 | **重事件完成即开盒**（高光）+ 轻事件加元气 | 点重事件立刻弹开盒并存卡 | ⬅ 下一步 |
| 5 | 图鉴 / 统计 / 元气小屋 / 保底与稀有券 | 图鉴点亮、数字正确、第 10 次必出稀有 | ⬜ |
| 6 | Cloudflare Pages 部署 + 演示脚本 | 线上可完整走通闭环 | ⬜ |

---

## 四、待你确认 / 需要你操作

- [ ] 手动验证第 3 步（清单见对话回复）：建目标 → 加事件 → 刷新仍在。
- [ ] 可选：删除 `smoke.*` 测试账号；删除 `d:\元气\.tmp\git-setup.exe`（已无用，约 72MB）。
- [ ] GitHub 空仓库待第 6 步创建。

> 安全提醒：`service_role` / `sb_secret_` key 不能写进前端、不能发到聊天、不能提交仓库。前端只用 publishable key。

---

## 五、已锁定的决策

| 层面 | 决策 |
| --- | --- |
| 路由 | `react-router-dom` |
| 动画 | 纯 CSS / Tailwind keyframes，不引动画库 |
| 卡面 | CSS 色块 + 稀有度光效，`cards.js` 预留 `imageUrl` |
| 部署 | GitHub + Cloudflare Pages 自动构建 |
| 中事件 | 轻 1~3 / 中 3~5 元气，重 0 元气但立即开盒 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |

---

## 六、已知风险

- 中文路径 `d:\元气`：目前正常；若后续工具报错再迁到 `d:\yuanqi`（会先征求同意）。
- 构建产物 505KB（supabase-js 体积），课程演示无影响；如需优化可后续按路由懒加载。
- 客户端多表写入非原子：第 4 步用集中式 `api.js` 顺序写入 + 失败提示兜底。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md  PROJECT_STATE.md  README.md
├─ .env.example  .env.local（不入库）  .gitignore
├─ index.html  vite.config.js  package.json
├─ public/_redirects
├─ supabase/schema.sql
├─ .tmp/git-setup.exe（可删）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/ NavBar  EnergyMeter  TaskCard
   ├─ context/AuthContext.jsx
   ├─ lib/ supabase.js  api.js  constants.js
   └─ pages/ Login  Today  Goals  Gacha  Collection  Hut  Stats
```
