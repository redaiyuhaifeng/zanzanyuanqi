# 攒攒元气 · 项目状态

最后更新：2026-12-12

---

## 一、当前阶段

**阶段 2 完成并验证：注册登录打通，数据隔离已实测成立**

- Supabase 项目已建（`ugqnsealesntpdlxbpts`），`.env.local` 已写入 URL + publishable key。
- 已实测：注册即返回会话（邮箱确认确实处于关闭状态）、触发器自动建 profile、登录用户可读自己的数据。
- 已实测 RLS：账号 B 查询 A 的目标返回 0 条；B 试图修改 A 的目标时返回空结果，A 的标题未被改动。
- 前端已确认能读到两条环境变量（dev 模式下模块内可见）。

---

## 二、已完成

| # | 事项 | 状态 |
| --- | --- | --- |
| 1 | 项目宪法 `CONSTITUTION.md` | ✅ |
| 2 | 工程初始化 + Tailwind 主题（奶油 / 元气橙） | ✅ |
| 3 | 路由与导航：今日 / 目标 / 盲盒 / 图鉴 / 小屋 / 我的 / 登录 | ✅ |
| 4 | `.gitignore`（排除 `.env.local`、`.tmp`）、`public/_redirects` | ✅ |
| 5 | 数据库：6 表 + 全表 RLS + 注册触发器 + 表权限 GRANT | ✅ 已执行 |
| 6 | Supabase 客户端 + AuthContext（会话恢复、登出、兜底建 profile） | ✅ |
| 7 | 登录/注册页 + 受保护路由 | ✅ |
| 8 | 真实请求验证：注册 / 登录 / 读自己数据 / 跨账号隔离 | ✅ |
| 9 | `npm run build` 通过 | ✅ |

依赖：`@supabase/supabase-js` 2.120.0。未引入动画库、UI 库、ORM。

### 验证时创建的测试账号（可直接删除）

- `smoke.a.1797054462@example.com`
- `smoke.b2.1797054527@example.com`
- 另有 1～2 个 `smoke.b.*@example.com`（时间戳不同）

删除方式：Supabase 后台 → Authentication → Users → 勾选 → Delete。测试数据已清空，删除账号不会影响项目。

---

## 三、下一步（按顺序推进，一次一步）

| 顺序 | 步骤 | 可验证结果 | 状态 |
| --- | --- | --- | --- |
| 1 | 工程骨架 + 路由 | `npm run dev` 可跑、7 页可跳转 | ✅ 完成 |
| 2 | Supabase 建表 + RLS + 注册登录 | 两个账号互相看不到数据 | ✅ 完成（已实测） |
| 3 | 创建目标 + 拆解事件 + 今日页 | 目标与事件持久化并展示 | ⬅ 下一步 |
| 4 | **重事件完成即开盒**（高光）+ 轻事件加元气 | 点重事件立刻弹开盒并存卡 | ⬜ 待开始 |
| 5 | 图鉴 / 统计 / 元气小屋 / 保底与稀有券 | 图鉴点亮、数字正确、第 10 次必出稀有 | ⬜ 待开始 |
| 6 | Cloudflare Pages 部署 + 演示脚本 | 线上可完整走通闭环 | ⬜ 待开始 |

---

## 四、待你确认 / 需要你操作

- [ ] **安装 Git**：本机 `git` 命令仍不存在。安装包在 `d:\元气\.tmp\git-setup.exe`，双击安装即可（你之前未执行，或未装成功）。
- [ ] 可选：删掉上面列出的 `smoke.*` 测试账号。
- [ ] GitHub 仓库待第 6 步创建。

> 安全提醒：`service_role` / `sb_secret_` key 不能写进前端、不能发到聊天、不能提交仓库。前端只使用 publishable key。

---

## 五、已锁定的决策

| 层面 | 决策 |
| --- | --- |
| 路由 | 允许新增 `react-router-dom` |
| 动画 | 纯 CSS / Tailwind keyframes，不引动画库 |
| 卡面 | CSS 色块 + 稀有度光效占位，`cards.js` 预留 `imageUrl` |
| 部署 | GitHub + Cloudflare Pages 自动构建（需先装 Git） |
| 中事件 | 轻 1~3 / 中 3~5 元气，重 0 元气但立即开盒 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |

---

## 六、已知风险

- 中文路径 `d:\元气`：开发与构建目前均正常；若后续工具报路径错误，再迁到 `d:\yuanqi`（会先征求同意）。
- 本机安全策略会拦截"执行下载来的安装程序"，因此 Git 必须由用户手动双击安装。
- 客户端多表写入非原子：第 4 步用集中式 `api.js` 顺序写入 + 失败提示兜底。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md          # 项目宪法（最高约束）
├─ PROJECT_STATE.md         # 本文件
├─ README.md  .env.example  .env.local（不入库）  .gitignore
├─ index.html  vite.config.js  package.json
├─ public/_redirects
├─ supabase/schema.sql      # 建表 + RLS + 触发器 + 表权限
├─ .tmp/git-setup.exe       # Git 安装包（待双击安装，已加入 .gitignore）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/NavBar.jsx
   ├─ context/AuthContext.jsx
   ├─ lib/supabase.js  api.js
   └─ pages/ Login  Today  Goals  Gacha  Collection  Hut  Stats
```
