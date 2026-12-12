# 攒攒元气 · 项目状态

最后更新：2026-12-12

> 新对话接手请先读本文件末尾的「八、接手须知」，再继续。

---

## 一、当前阶段

**代码全部完成（第 1～5 步）；第 6 步部署已完成：GitHub Pages 已上线（2026-12-12 实测 200）**

- 功能：注册登录、目标与事件、双轨制（轻/中攒元气、重事件即开盒）、20 张卡与保底、图鉴、统计、元气小屋、稀有券。
- 代码已推送到 GitHub：`https://github.com/redaiyuhaifeng/zanzanyuanqi`（当前仍为 Private，**必须改 Public 才能用免费 Pages**）。
- Cloudflare Pages：上传构建文件长期卡住（跨境限速），已放弃。
- 腾讯云 EdgeOne Pages：2026-12-12 部署成功，但默认域名实测 401（免费版默认域名仅 3 小时带 token 预览），已放弃。
- 现方案 **GitHub Pages**：线上地址 `https://redaiyuhaifeng.github.io/zanzanyuanqi/`，仓库已改 Public、Pages 已从 `gh-pages` 分支发布。2026-12-12 实测：首页 200、JS/CSS 200、深链接回退 404.html 生效。这属于修改宪法中的部署条款，**尚未得到「修改宪法」的明确指令，所以 `CONSTITUTION.md` 暂未改动**。
- 待办只剩：改 Supabase 回调地址（第四节 C）+ 手机流量实测。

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
| 14 | 稀有券：里程碑领取 + 用券开盒 | ✅ 补列已完成 |
| 15 | Git 仓库 + GitHub 推送（77 文件） | ✅ |
| 16 | 构建产物与上传包 `.tmp/zanzan.zip`（153.63KB，index.html 在根目录，包内路径为正斜杠） | ✅ |
| 17 | GitHub Pages 上线（`gh-pages` 分支发布，仓库转 Public） | ✅ 线上 200 |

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
| 5 | 图鉴 / 统计 / 小屋 / 稀有券 | 图鉴点亮、数字正确、券可领可用 | ✅ |
| 6 | 部署（最终平台 GitHub Pages） | 手机流量能打开 `redaiyuhaifeng.github.io/zanzanyuanqi/` | ✅ 线上 200，待 Supabase 回调 + 手机实测 |

---

## 四、待办清单（照做即可）

### A. 补列 SQL（30 秒）

Supabase → **SQL Editor** → **New query** → 粘贴 → **Run**：

```sql
alter table public.profiles add column if not exists last_ticket_week text;
```

看到 `Success. No rows returned` 即完成。不跑的话，「领取本周稀有券」按钮永远是灰的。

### B. GitHub Pages 部署（当前方案，2026-12-12 切换）

线上地址：`https://redaiyuhaifeng.github.io/zanzanyuanqi/`

代码侧已完成：`vite.config.js` 支持 `--mode pages`（base 变 `/zanzanyuanqi/`，并自动生成 `404.html` 兜底深链接）；`src/main.jsx` 的 `BrowserRouter` 跟随 `BASE_URL`；`package.json` 增加 `npm run build:pages`。构建产物已推送到 `gh-pages` 分支。

**还需要所有者做两件事（各点几下）**

1. **把仓库改成公开**（GitHub Pages 免费版不支持私有仓库）
   - 打开 `https://github.com/redaiyuhaifeng/zanzanyuanqi/settings`
   - 拉到页面最底部「Danger Zone」→ 点「Change visibility」→ 选「Change to public」→ 按提示输入仓库名确认。
   - 已确认仓库内无密钥：只有 `.env.example` 占位符；`anon` key 本身是公开密钥，靠 RLS 保护，被打包进前端属正常。
2. **开启 Pages**
   - 同一页面左侧点「Pages」。
   - 「Source」选「Deploy from a branch」。
   - 「Branch」选 `gh-pages`，右侧目录保持 `/ (root)`，点「Save」。
   - 等 1～3 分钟，顶部出现「Your site is live at https://redaiyuhaifeng.github.io/zanzanyuanqi/」。

**以后更新线上**：`npm run build:pages` 后把 `dist` 内容推到 `gh-pages` 覆盖即可。

**已废弃：EdgeOne Pages**

- 2026-12-12 部署成功（构建 16 秒），但默认域名 `zanzanyuanqi-2w5dsebj.edgeone.run` 实测返回 `401 UNAUTHORIZED`。
- 官方规则：加速区域选「含中国大陆」时，默认域名只允许用「预览」生成的 `?eo_token=` 链接，**3 小时过期**即 401；选「不含中国大陆」则国内 401。加速区域创建后不可修改。
- 结论：免费版拿不到长期可用的国内网址，除非自购域名（约 50～70 元/年）并完成 ICP 备案。**不要再往这个方向投入**；答辩若需要，可现场点「预览」拿 3 小时国内节点链接当保底。

### C. 部署成功后必做：改 Supabase 回调地址（2 分钟）

不做这步，线上新注册的账号点邮箱确认链接会跳到 localhost，手机打不开。

1. Supabase 控制台 →「Authentication」→「URL Configuration」。
2. 「Site URL」改成 `https://redaiyuhaifeng.github.io/zanzanyuanqi/`。
3. 「Redirect URLs」点「Add URL」，填 `https://redaiyuhaifeng.github.io/zanzanyuanqi/**`，点保存。
4. 回线上网址注册一个新账号，点邮件里的确认链接，能跳回网站即成功。

### D. 本地演示保底（随时可用）

```
cd /d/元气
npm run preview
```

打开终端提示的 `http://localhost:4173` 即可，数据来自 Supabase，功能与线上一致。

### E. 其他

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
| 部署 | **GitHub Pages**（宪法写 Cloudflare Pages；Cloudflare 上传不可用、EdgeOne 默认域名 401，最终改用 GitHub Pages，待「修改宪法」确认） |
| 演示脚本 | 不做，由本人现场口头介绍 |

---

## 六、已知风险

- **跨境上传不可用**：Cloudflare 控制台能打开，但上传构建文件长期卡住，换热点无效；今后不要再建议往 Cloudflare 传包。
- **EdgeOne 默认域名已实测 401**：免费版「含中国大陆」区域只给 3 小时 `eo_token` 预览链接，「不含中国大陆」则国内直接 401；加速区域创建后不可改。想长期可用只能自购域名 + ICP 备案。不要再往这条线投入。
- **GitHub Pages 必须公开仓库**：免费版不支持私有仓库；仓库已确认无密钥，公开后可访问线上网址。`gh-pages` 分支只放构建产物，源码仍在 `main`。
- **GitHub Pages 深链接**：靠构建时生成的 `404.html` 兜底，`npm run build:pages` 会自动做，勿手动删。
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
2. 当前只剩两步：**改 Supabase 回调地址**（第四节 C）与 **手机流量实测**；部署本身已完成。
3. 使用者不懂编程：用白话、编号步骤，写清点哪里、填什么。
4. 已确认事实：Supabase 项目 `ugqnsealesntpdlxbpts` 可用；GitHub 仓库可推送；Cloudflare 上传不可行、EdgeOne 默认域名 401（两者都勿再尝试）；GitHub Pages 产物已推 `gh-pages`。
5. 若要按新平台改宪法，需使用者明确说「修改宪法」。
6. 提交习惯：每步完成后更新本文件，并 `git add -A && git commit`（Git 需用全路径 `"C:\Program Files\Git\cmd\git.exe"` 或先把它加进 PATH）。
