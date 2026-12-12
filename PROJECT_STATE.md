# 攒攒元气 · 项目状态

最后更新：2026-12-12

> 新对话接手请先读本文件末尾的「八、接手须知」，再继续。

---

## 一、当前阶段

**代码全部完成（第 1～5 步）；第 6 步部署受阻，正在换平台**

- 功能：注册登录、目标与事件、双轨制（轻/中攒元气、重事件即开盒）、20 张卡与保底、图鉴、统计、元气小屋、稀有券。
- 代码已推送到 GitHub：`https://github.com/redaiyuhaifeng/zanzanyuanqi`（Private，5 次提交）。
- **部署未完成**：Cloudflare 控制台能打开，但上传构建文件持续卡住（跨境上传被限速），换手机热点仍然卡死，已放弃该路线。
- 使用者已决定改用 **腾讯云 EdgeOne Pages（直接上传）**，属于修改宪法中的部署条款，**尚未得到「修改宪法」的明确指令，所以 `CONSTITUTION.md` 暂未改动**。
- 待办只有两件：① Supabase 补列 SQL；② EdgeOne 上传并验证网址。

---

## 二、已完成

| # | 事项 | 状态 |
| --- | --- | --- |
| 1 | 工程骨架、Tailwind 主题、7 页路由 | ✅ |
| 2 | 数据库 6 表 + RLS + 触发器 + 表权限 | ✅ |
| 3 | 注册 / 登录 / 登出 / 会话恢复 / 受保护路由 | ✅ |
| 4 | 跨账号隔离实测（A 的数据 B 看不到、改不动） | ✅ |
| 5 | 目标创建、事件拆解（轻/中/重 + 元气值）、删除 | ✅ |
| 6 | 今日页：元气进度、待办/已完成、今日节奏 | ✅ |
| 7 | 20 张卡 + 抽卡引擎（70/25/5、每 10 次保底、未获得优先） | ✅ |
| 8 | 打卡：轻/中加元气留流水，重事件即开盒 | ✅ |
| 9 | 开盒动画弹窗 + 今日页「最近获得」 | ✅ |
| 10 | 盲盒页：元气开盒、稀有券开盒、保底进度、记录 | ✅ |
| 11 | 图鉴页：两系列分组、点亮/置灰、收集进度 | ✅ |
| 12 | 统计页：本周完成、累计元气、连续打卡、已收集 + 柱状图 | ✅ |
| 13 | 元气小屋：收集墙 + 空状态引导 | ✅ |
| 14 | 稀有券：里程碑领取 + 用券开盒 | ✅ 代码完成，待补列 |
| 15 | Git 仓库 + GitHub 推送（77 文件） | ✅ |
| 16 | 构建产物与上传包 `.tmp/zanzan-dist.zip`（153KB，index.html 在根目录） | ✅ |

依赖：`@supabase/supabase-js` 2.120.0、`react-router-dom` 7.18.7。无动画库 / UI 库 / ORM。

### 环境记录

- Git：`C:\Program Files\Git`（2.56.1）。GitHub 凭据已通过 Git Credential Manager 登录过一次，本机可推送。
- Supabase 项目：`ugqnsealesntpdlxbpts`；`.env.local` 已配 URL + publishable key（不入库）。
- 测试账号：`smoke.a.*@example.com`、`smoke.b2.*@example.com` 等，可在 Authentication → Users 删除。

---

## 三、下一步（按顺序推进，一次一步）

| 顺序 | 步骤 | 可验证结果 | 状态 |
| --- | --- | --- | --- |
| 1～4 | 骨架 / 数据库 / 目标事件 / 双轨开盒 | 见上表 | ✅ |
| 5 | 图鉴 / 统计 / 小屋 / 稀有券 | 图鉴点亮、数字正确、券可领可用 | ✅ 代码完成，待补列 |
| 6 | 部署（平台由 Cloudflare 改为 EdgeOne Pages） | 手机流量能打开线上网址 | 🔄 进行中 |

---

## 四、待办清单（照做即可）

### A. 补列 SQL（30 秒）

Supabase → **SQL Editor** → **New query** → 粘贴 → **Run**：

```sql
alter table public.profiles add column if not exists last_ticket_week text;
```

看到 `Success. No rows returned` 即完成。不跑的话，「领取本周稀有券」按钮永远是灰的。

### B. EdgeOne Pages 部署（约 5 分钟）

1. 打开 `console.cloud.tencent.com/edgeone/pages`，微信扫码登录。
2. 完成实名认证（个人：姓名 + 身份证 + 人脸），腾讯云强制要求，免费。
3. 点 **创建项目** → 选 **直接上传**（不要选“导入 Git 仓库”）。
4. 项目名称填 `zanzanyuanqi`。
5. 加速区域选 **全球可用区（含中国大陆）**。
6. 把 `d:\元气\.tmp\zanzan-dist.zip` 拖进上传框（或拖 `d:\元气\dist` 文件夹）。
7. 点 **开始部署**，等 30～60 秒。
8. 得到形如 `https://zanzanyuanqi-xxxx.edgeone.app` 的地址。
9. **手机关 WiFi、用流量**打开验证；能登录、能开盒即成功。
10. 若地址要求带 `?eo_token=` 或提示“3 小时预览”，说明免费子域是临时的 → 改回本地演示。

### C. 本地演示保底（随时可用）

```
cd /d/元气
npm run preview
```

打开终端提示的 `http://localhost:4173` 即可，数据来自 Supabase，功能与线上一致。

### D. 其他

- [ ] 可选：删除 `smoke.*` 测试账号；删除 `d:\元气\.tmp\git-setup.exe`。
- [ ] 需要时再补 Cloudflare 自动部署（需要 `wrangler.toml`，已评估：云端 Git 构建入口已改为 Workers，需额外配置）。

> 安全提醒：`service_role` / `sb_secret_` key 不能写进前端、不能发到聊天、不能提交仓库。前端只用 publishable key。

---

## 五、已锁定的决策

| 层面 | 决策 |
| --- | --- |
| 路由 | `react-router-dom` |
| 动画 | 纯 CSS / Tailwind keyframes（摇盒、弹出），不引动画库 |
| 卡面 | CSS 渐变 + emoji 占位，`cards.js` 预留 `imageUrl` |
| 中事件 | 轻 1~3 / 中 3~5 元气，重 0 元气但立即开盒 |
| 保底 | 每第 10 次开盒强制稀有及以上（`gacha.js`） |
| 重复卡 | 优先未获得；整档收齐后才允许重复 |
| 稀有券 | 连续 7 天或本周 5 件，每周最多 1 张，`last_ticket_week` 去重 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |
| 部署 | **待定**：宪法写 Cloudflare Pages；实际改走腾讯云 EdgeOne Pages（待「修改宪法」确认） |
| 演示脚本 | 不做，由本人现场口头介绍 |

---

## 六、已知风险

- **跨境上传不可用**：Cloudflare 控制台能打开，但上传构建文件长期卡住，换热点无效；今后不要再建议往 Cloudflare 传包。
- **EdgeOne 默认域名时效待验证**：部分免费子域只提供临时预览（需 `eo_token`）。若遇到，退回本地演示，不做备案。
- 中文路径 `d:\元气`：目前正常。
- 构建产物约 510KB（supabase-js 体积），演示无影响。
- 客户端多表写入非原子：集中式 `api.js` 顺序写入 + 失败提示兜底。
- 无自动化 UI 测试，页面验证依赖手动清单。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md  PROJECT_STATE.md  README.md
├─ .env.example  .env.local（不入库）  .gitignore
├─ index.html  vite.config.js  package.json
├─ public/_redirects
├─ supabase/schema.sql
├─ .tmp/  git-setup.exe、zanzan-dist.zip、自检脚本（均不入库）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/ NavBar  EnergyMeter  TaskCard  CardFace  GachaModal  Toast
   ├─ context/AuthContext.jsx
   ├─ data/cards.js
   ├─ lib/ supabase.js  api.js  constants.js  gacha.js  stats.js
   └─ pages/ Login  Today  Goals  Gacha  Collection  Hut  Stats
```

---

## 八、接手须知（新对话按此执行）

1. 先读 `CONSTITUTION.md` 与本文；不要重新规划项目，也不要重做已完成的功能。
2. 当前只剩两件事：**补列 SQL** 与 **EdgeOne 部署**（见第四节）。
3. 使用者不懂编程：用白话、编号步骤，写清点哪里、填什么。
4. 已确认事实：Supabase 项目 `ugqnsealesntpdlxbpts` 可用；GitHub 仓库可推送；Cloudflare 上传不可行（勿再尝试）。
5. 若要按新平台改宪法，需使用者明确说「修改宪法」。
6. 提交习惯：每步完成后更新本文件，并 `git add -A && git commit`（Git 需用全路径 `"C:\Program Files\Git\cmd\git.exe"` 或先把它加进 PATH）。
