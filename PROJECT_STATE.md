# 攒攒元气 · 项目状态

最后更新：2026-12-12

---

## 一、当前阶段

**阶段 4 完成：双轨制核心跑通——轻事件攒元气，重事件即开盒**

- 演示高光路径已可走通：建目标 → 加重事件 → 点完成 → 摇盒动画 → 翻出卡牌 → 写入图鉴记录。
- 抽卡逻辑已跑 4000 次自检：普通 71.1% / 稀有 23.4% / 限定 5.5%；第 10、20、30 次强制稀有；只差一张未获得时必抽到它。
- 数据库层实测：轻事件完成会写打卡流水 + 元气流水 + 更新元气；重事件完成写打卡 + 开盒记录。
- 尚未做：图鉴页/统计页/元气小屋（第 5 步），稀有券发放（第 5 步），部署（第 6 步）。

---

## 二、已完成

| # | 事项 | 状态 |
| --- | --- | --- |
| 1 | 宪法、状态文件、工程骨架、Tailwind 主题、7 页路由 | ✅ |
| 2 | 数据库 6 表 + RLS + 触发器 + 表权限 | ✅ |
| 3 | 注册 / 登录 / 登出 / 会话恢复 / 受保护路由 | ✅ |
| 4 | 跨账号隔离实测（A 的数据 B 看不到、改不动） | ✅ |
| 5 | 目标创建、事件拆解（轻/中/重 + 元气值）、删除 | ✅ |
| 6 | 今日页：元气进度、待办/已完成分组、今日节奏 | ✅ |
| 7 | 20 张卡配置（自习室 10 + 生活碎片 10，含 emoji/文案/imageUrl 占位） | ✅ |
| 8 | 抽卡引擎：权重、保底（每 10 次）、未获得优先 | ✅ |
| 9 | 打卡：轻/中加元气并留流水，重事件立即开盒 | ✅ |
| 10 | 开盒动画弹窗（摇盒 1.2s → 翻卡 + 稀有度光效 + 鼓励文案） | ✅ |
| 11 | 盲盒页：元气兑换开盒、稀有券开盒、保底进度、开盒记录 | ✅ |
| 12 | 今日页「最近获得」显示真实卡面 | ✅ |

依赖：`@supabase/supabase-js` 2.120.0、`react-router-dom` 7.18.7。无动画库 / UI 库 / ORM。

### 环境记录

- 本机 Git：`C:\Program Files\Git`（2.56.1）。仓库 `d:\元气\.git`，提交：`02d272e` → `f0d0960` → 本步。
- Supabase 项目：`ugqnsealesntpdlxbpts`，key 在 `.env.local`（不入库）。
- 测试账号：`smoke.a.*@example.com`、`smoke.b2.*@example.com` 等，可在 Supabase → Authentication → Users 删除。

---

## 三、下一步（按顺序推进，一次一步）

| 顺序 | 步骤 | 可验证结果 | 状态 |
| --- | --- | --- | --- |
| 1 | 工程骨架 + 路由 | 可跑、7 页可跳转 | ✅ |
| 2 | Supabase 建表 + RLS + 注册登录 | 两账号互相看不到 | ✅ |
| 3 | 创建目标 + 拆解事件 + 今日页 | 目标与事件持久化并展示 | ✅ |
| 4 | **重事件即开盒** + 轻事件加元气 | 点重事件弹开盒并存卡 | ✅ |
| 5 | 图鉴 / 统计 / 元气小屋 / 稀有券发放 | 图鉴点亮、数字正确、券可领可用 | ⬅ 下一步 |
| 6 | Cloudflare Pages 部署 + 演示脚本 | 线上可完整走通闭环 | ⬜ |

---

## 四、待你确认 / 需要你操作

- [ ] 手动验证第 4 步（清单见对话回复）：重事件完成弹出开盒动画、卡片进入「最近获得」。
- [ ] 可选：删除 `smoke.*` 测试账号；删除 `d:\元气\.tmp\git-setup.exe`（约 72MB，已无用）。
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
| 保底 | 每第 10 次开盒强制稀有及以上（`gacha.js` 集中实现） |
| 重复卡 | 优先未获得；整档收齐后才允许重复 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |

---

## 六、已知风险

- 中文路径 `d:\元气`：目前正常；若后续工具报错再迁到 `d:\yuanqi`（会先征求同意）。
- 构建产物约 510KB（supabase-js 体积），课程演示无影响。
- 客户端多表写入非原子：已用集中式 `api.js` 顺序写入 + 失败提示兜底；重复点击由 `is_done=false` 条件拦住。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md  PROJECT_STATE.md  README.md
├─ .env.example  .env.local（不入库）  .gitignore
├─ index.html  vite.config.js  package.json
├─ public/_redirects
├─ supabase/schema.sql
├─ .tmp/（git-setup.exe、自检脚本，均不入库）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/ NavBar  EnergyMeter  TaskCard  CardFace  GachaModal  Toast
   ├─ context/AuthContext.jsx
   ├─ data/cards.js
   ├─ lib/ supabase.js  api.js  constants.js  gacha.js
   └─ pages/ Login  Today  Goals  Gacha  Collection  Hut  Stats
```
