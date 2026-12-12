# 攒攒元气 · 项目状态

最后更新：2026-12-12

---

## 一、当前阶段

**阶段 5 代码完成，等一条数据库补列 SQL 后即可全功能使用**

- 图鉴页、统计页、元气小屋已实现；稀有券的领取与使用已接好。
- 逻辑自检通过：连续打卡（含断一天/今天未打卡）、本周完成数、本周柱状、累计元气（只算正流水）均符合预期。
- 唯一阻塞：`profiles` 表还没有 `last_ticket_week` 列，所以「领取本周稀有券」会返回提示；在 Supabase SQL Editor 跑一行 SQL 即可。
- 尚未做：第 6 步部署与演示脚本。

---

## 二、已完成

| # | 事项 | 状态 |
| --- | --- | --- |
| 1 | 宪法、工程骨架、Tailwind 主题、7 页路由 | ✅ |
| 2 | 数据库 6 表 + RLS + 触发器 + 表权限 | ✅ |
| 3 | 注册 / 登录 / 登出 / 会话恢复 / 受保护路由 | ✅ |
| 4 | 跨账号隔离实测（A 的数据 B 看不到、改不动） | ✅ |
| 5 | 目标创建、事件拆解（轻/中/重 + 元气值）、删除 | ✅ |
| 6 | 今日页：元气进度、待办/已完成、今日节奏 | ✅ |
| 7 | 20 张卡配置 + 抽卡引擎（权重 / 保底 / 未获得优先） | ✅ |
| 8 | 打卡：轻/中加元气留流水，重事件即开盒 | ✅ |
| 9 | 开盒动画弹窗 + 今日页「最近获得」 | ✅ |
| 10 | 盲盒页：元气开盒、稀有券开盒、保底进度、开盒记录 | ✅ |
| 11 | 图鉴页：两个系列分组、已获得点亮 / 未获得置灰、收集进度 | ✅ |
| 12 | 统计页：本周完成、累计元气、连续打卡、已收集 + 本周柱状图 | ✅ |
| 13 | 元气小屋：已获得卡牌收集墙 + 空状态引导 | ✅ |
| 14 | 稀有券：里程碑领取（连续 7 天或本周 5 件，每周 1 张）+ 用券开盒 | ✅ 代码完成，待补列 |

依赖：`@supabase/supabase-js` 2.120.0、`react-router-dom` 7.18.7。无动画库 / UI 库 / ORM。

### 环境记录

- Git：`C:\Program Files\Git`（2.56.1），仓库 `d:\元气\.git`。
- Supabase 项目：`ugqnsealesntpdlxbpts`，key 在 `.env.local`（不入库）。
- 测试账号：`smoke.a.*@example.com`、`smoke.b2.*@example.com` 等，可在 Authentication → Users 删除。

---

## 三、下一步（按顺序推进，一次一步）

| 顺序 | 步骤 | 可验证结果 | 状态 |
| --- | --- | --- | --- |
| 1 | 工程骨架 + 路由 | 可跑、7 页可跳转 | ✅ |
| 2 | Supabase 建表 + RLS + 注册登录 | 两账号互相看不到 | ✅ |
| 3 | 创建目标 + 拆解事件 + 今日页 | 目标与事件持久化并展示 | ✅ |
| 4 | 重事件即开盒 + 轻事件加元气 | 点重事件弹开盒并存卡 | ✅ |
| 5 | 图鉴 / 统计 / 元气小屋 / 稀有券 | 图鉴点亮、数字正确、券可领可用 | 🔄 待补列 |
| 6 | Cloudflare Pages 部署 + 演示脚本 | 线上可完整走通闭环 | ⬅ 下一步 |

---

## 四、待你确认 / 需要你操作

- [ ] 在 Supabase → SQL Editor 运行下面这一行（补列）：
      `alter table public.profiles add column if not exists last_ticket_week text;`
- [ ] 手动验证第 5 步：图鉴点亮状态、统计数字、小屋收集墙、领券按钮。
- [ ] 可选：删除 `smoke.*` 测试账号；删除 `d:\元气\.tmp\git-setup.exe`。
- [ ] GitHub 空仓库待第 6 步创建。

> 安全提醒：`service_role` / `sb_secret_` key 不能写进前端、不能发到聊天、不能提交仓库。前端只用 publishable key。

---

## 五、已锁定的决策

| 层面 | 决策 |
| --- | --- |
| 路由 | `react-router-dom` |
| 动画 | 纯 CSS / Tailwind keyframes（摇盒、弹出），不引动画库 |
| 卡面 | CSS 渐变 + emoji 占位，`cards.js` 预留 `imageUrl` |
| 部署 | GitHub + Cloudflare Pages 自动构建 |
| 中事件 | 轻 1~3 / 中 3~5 元气，重 0 元气但立即开盒 |
| 保底 | 每第 10 次开盒强制稀有及以上（`gacha.js`） |
| 重复卡 | 优先未获得；整档收齐后才允许重复 |
| 稀有券 | 连续 7 天或本周 5 件，每周最多 1 张，`last_ticket_week` 去重 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |

---

## 六、已知风险

- 中文路径 `d:\元气`：目前正常；若后续工具报错再迁到 `d:\yuanqi`（会先征求同意）。
- 构建产物约 510KB（supabase-js 体积），课程演示无影响。
- 客户端多表写入非原子：集中式 `api.js` 顺序写入 + 失败提示兜底；重复打卡由 `is_done=false` 条件拦住。
- 浏览器没有自动化 UI 测试：页面验证依赖手动检查清单。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md  PROJECT_STATE.md  README.md
├─ .env.example  .env.local（不入库）  .gitignore
├─ index.html  vite.config.js  package.json
├─ public/_redirects
├─ supabase/schema.sql
├─ .tmp/（安装包与自检脚本，均不入库）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/ NavBar  EnergyMeter  TaskCard  CardFace  GachaModal  Toast
   ├─ context/AuthContext.jsx
   ├─ data/cards.js
   ├─ lib/ supabase.js  api.js  constants.js  gacha.js  stats.js
   └─ pages/ Login  Today  Goals  Gacha  Collection  Hut  Stats
```
