# 攒攒元气 · 项目状态

最后更新：2026-12-13

> 新对话接手请先读本文件末尾的「八、接手须知」，再继续。

---

## 一、当前阶段

**功能与部署全部完成；当前处于「界面视觉打磨」阶段（2026-12-12 起）**

- 功能：注册登录、目标与事件、双轨制（轻/中攒元气、重事件即开盒）、20 张卡与保底、图鉴、统计、元气小屋、稀有券、封面页（背景图 + 打字机招呼语 + 实时时钟）、待办栏目、用户名编辑、美术资源通道。
- 代码仓库：`https://github.com/redaiyuhaifeng/zanzanyuanqi`（已 Public）。
- 上线地址：`https://redaiyuhaifeng.github.io/zanzanyuanqi/`（GitHub Pages，`gh-pages` 分支）。
- 发布方式：`npm run deploy:pages`（自动打包 + 推送，约 1 分钟生效）。
- 已废弃路线：Cloudflare Pages（跨境上传卡死）、EdgeOne Pages（免费默认域名 401 / 仅 3 小时预览）。**两者都不要再尝试**。
- 宪法已于 2026-12-12 由所有者同意修改：部署条款 Cloudflare → GitHub Pages（见宪法第九节修订记录）。
- 测试账号：已于 2026-12-12 全部清理，当前用户列表为 0。
- 登录事实（2026-12-12 实测）：`mailer_autoconfirm=true`，**注册不发送任何邮件**，邮箱只要格式合法即可（不存在的域名也能注册成功）；格式非法 400 `invalid format`；重复邮箱 422。默认用户名 = 邮箱 @ 前那段，可在「我的」里改。

### 交接给新对话时，最该知道的 6 件事

1. 先读 `CONSTITUTION.md` 和本文件，不要重做已完成功能。
2. 所有者不懂编程：给步骤要具体到「点哪个按钮、填什么、路径是什么」。
3. 改完视觉/功能后：`npm run deploy:pages` 才会上线；验证时用 Ctrl+F5 强刷。
4. 美术资源放 `public/美术/{卡面,背景,图标,小屋}/`，**中文文件名**，卡面名 = `data/cards.js` 里的 `name`，放进去自动生效。
5. 页面结构：`/` 是纯封面（背景图 + 招呼语 + 时间），`/todo` 是待办（元气进度、今日待办、最近获得、今日节奏）。
6. 未完成项见第四节「F. 当前待办」。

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
| 18 | 整体验收（线上 200 / 深链接回退 / 注册即登录 / 触发器建 profile / 补列生效 / anon 无表权限） | ✅ 2026-12-12 |
| 19 | 清理 6 个测试账号，密钥文件用后即销毁 | ✅ 2026-12-12 |
| 20 | 美术资源通道：`public/美术/`（卡面/背景/图标/小屋）+ 中文文件名自动识别 + `npm run deploy:pages` 一键发布 | ✅ 2026-12-12 |
| 21 | 界面改版：今日页改为纯封面（背景图 + 放大招呼语 + 实时时间），原内容迁至新栏目「待办」`/todo`，导航栏新增入口 | ✅ 2026-12-12 |
| 22 | 修复：进入封面页时整屏抖动（去掉封面入场位移动画、路由切换滚动归零、导航底色切换加过渡） | ✅ 2026-12-12 |
| 23 | 导航栏去掉底边线与常驻底色：改为「滚动才淡入」的独立背景层，切换栏目不再闪白 | ✅ 2026-12-12 |
| 24 | 「我的」新增用户名编辑：默认取登录账号前缀，保存后全站称呼同步（封面招呼语、导航、小屋） | ✅ 2026-12-12 |
| 25 | 封面招呼语改为匀速打字机（130ms/字），每次进入今日页重播；预留整行宽度防跳动，日期/时间等不受影响 | ✅ 2026-12-12 |
| 26 | 封面背景加载优化：HTML 里 preload 抢跑 + `fetchpriority=high`，失败自动重试 3 轮（每 2.5s），渐变作为常驻底图避免白闪 | ✅ 2026-12-12 |
| 27 | 封面图压缩：`今日.png`（1.3MB）转 `今日.jpg`（202KB，质量 92，1280×720 不变）；preload 后缀与运行时候选后缀同步改 jpg，原 PNG 移出 public 存于 `.tmp/源图/` | ✅ 2026-12-12 已上线 |
| 28 | `/todo` 改版为「打卡」手账日历（基础版）：元气条去卡片框（`EnergyMeter` 新增 `flat`）、月度格轻倾斜 + 纸张投影 + 胶带、类型贴纸、今天虚线呼吸、不可补签、点今天弹出居中打卡弹窗（5 类型 + 自定义命名 + 50 字备注）、确认后贴纸上格并本地 +2 | ✅ 2026-12-12 已上线（数据仍为前端假数据） |
| 29 | 打卡页背景：`打卡.png`（1.32MB）转 `打卡.jpg`（204KB，质量 92，1280×720 不变），作为 `/todo` 整屏 fixed 背景 + 一层 `bg-cream/70` 米色薄纱；背景层放在 `animate-rise` 容器外，避免 transform 让 fixed 失去视口参照 | ✅ 2026-12-12 已上线 |
| 30 | 打卡弹窗优化：去掉灰幕（底层不变灰）、打开时补滚动条等宽内边距消除横向抖动、`translate-y + scale` 260ms 缓入；新增「已连续打卡 N 天」（从今天往前数，今天未打卡则从昨天起数） | ✅ 2026-12-12 已上线 |
| 31 | 打卡页改为左右布局：右日历（约 2/3 宽，主视觉）+ 左当天面板（320px，默认今天/待办/最近获得/节奏/连续天数）；点过去任意一天切换为那天的只读记录，切换只用 260ms 透明度淡入；删掉日历胶带装饰 | ✅ 2026-12-12 已上线 |
| 32 | 修复打卡背景整页看不见：根因是 `App.jsx` 外层 `bg-cream` 在绘制顺序上盖住 `-z-10` 背景层，已移除该背景色（body 已是米色）；薄纱改为上下渐变 | ✅ 2026-12-12 已上线 |
| 33 | 打卡数据跟随账号：新增 `public.day_checkins`（主键 `(user_id, day)`，RLS 同名 4 条策略，只授权 `authenticated`）；`api.js` 增 `listDayCheckins` / `saveDayCheckin`；首次打卡 +2 元气 + `energy_ledger` 流水，重复编辑同日不重复加；`Todo.jsx` 去掉全部假数据与本地加数，改为读库 | ✅ 2026-12-12 已上线（待所有者跑 SQL 建表） |
| 34 | 打卡元气粒子：确认后按 `getBoundingClientRect` 实测格子与元气条坐标，渲染一枚 fixed「+2」沿弧线飞入（0.86s），落地时元气条 `animate-land` 扩散暖光；`prefers-reduced-motion` 时跳过 | ✅ 2026-12-12 已上线 |
| 35 | 修复打开打卡弹窗时背景「抽动」：锁滚动后滚动条消失、视口从 1265 变 1280，fixed 背景层被拉宽导致 `cover` 重新缩放。改为锁滚动时写入 `--lock-gutter`，背景层 `right: var(--lock-gutter, 0px)`，实测打开前后背景宽度恒定 1265px。导航栏是 sticky 在文档流内，不受此影响；Toast / 开盒弹窗均为 fixed 且不加锁，已确认不引起位移 | ✅ 2026-12-12 已上线 |
| 36 | 打卡页顶部改为「累计获得 + 月度打卡进度」：日签 **+1** 元气；进度条满值 = 当月天数，7/14/21/28 天与满勤为奖励节点（🎴 随机盲卡 ×4、🎁 随机盲袋），达成节点加亮放大、未达成淡化；累计获得取 `energy_ledger` 所有正向 delta 之和（从第一天到现在） | ✅ 2026-12-13 已上线（节点仅视觉标识，盲卡/盲袋发放留后续迭代） |
| 37 | 进度条精简：节点改为直接显示天数（7/14/21/28/满勤），悬停出深色提示「连续签到 N 天 · 随机盲卡」；删掉条下方两行说明、累计获得下的解释、可兑换文案，去掉未使用的 `balance` 入参 | ✅ 2026-12-13 已上线 |
| 38 | 待办模块重构第 1 步（前端原型）：`/goals` 改为「待办」看板，导航「目标」同步改「待办」；背景沿用 `今日.jpg` + 米色薄纱；左侧看板 + 右侧 300px 概览栏（今日待办 / 进行中 / 今日完成 + 跳打卡日历 / 盲盒）；便利贴卡片（按 id 固定微倾、顶部胶带、分类 emoji、紧急程度虚线标签、重事件 🎁、子任务进度条）；「新建待办」右侧抽屉（名称 / 轻重 / 分类 + 折叠高级设置：紧急程度 / 备注 / 关联人 / 交付物 / 子任务 WBS 逐行添加）；现有目标与事件读库，新建待办暂存浏览器 `localStorage` | ✅ 2026-12-13 已上线（未接库） |
| 39 | 待办模块第 2 步：三栏看板（待办 / 进行中 / 已完成）；点卡片开纸张详情弹窗（备注 / 关联人 / 交付物 / 子任务逐条勾选 / 状态三档）；卡片左侧圆形勾选完成；重事件子任务没勾完时点完成只提示剩余数量，全勾完才弹「大项目搞定啦！准备开启你的专属盲盒！」，仍需确认才开盒；编辑复用抽屉（编辑时自动展开高级设置，保留已勾子任务），删除走纸张二次确认；本地新建待办可撤回完成，数据库事件不可撤回 | ✅ 2026-12-13 已上线（补充字段仍存 localStorage） |
| 40 | 待办模块第 3 步：任务指派日期 —— 抽屉高级设置与详情弹窗都能选日期（今天 / 清除），卡片显示「📅 今天 / 明天 / X 月 X 日」，过期标红；`CheckinCalendar` 新增 `taskDays` 入参，被指派的当天格子显示玫红小圆点；`/todo` 读取本地待办 + 补充字段算出标记日 | ✅ 2026-12-13 已上线 |
| 41 | 待办模块第 4 步（接库）：`tasks` 增加 `category / urgency / note / assignee / deliverable / due_date / status`，`goal_id` 允许为空；新建 `task_steps`（子任务，RLS 4 条、只授权 authenticated）；新建 / 编辑 / 状态切换 / 指派日期 / 子任务勾选全部读写数据库；`/todo` 日历小圆点改由 `tasks.due_date` 计算；页面加载时自动把浏览器里暂存的待办与补充字段搬进库（搬一条删一条，失败可重试） | ✅ 2026-12-13 已上线（接库 SQL 已由所有者执行） |
| 42 | 待办模块第 5 步（布局重构）：废除三列看板与右侧概览栏，改为「左 150px 极简筛选（全部 / 今天 / 重事件 / 已完成 + 计数，附跳打卡日历）+ 右单列任务流」；右上角一行小字概览「今日任务 N · 重事件 N · 今日完成 N」；卡片改为行式（左侧大圆勾、轻重徽章、紧急虚线标签、🎁、📅 日期、子任务进度条），点行或点进度条行内展开（子任务勾选 / 备注 / 关联人 / 交付物 / 日期 / 编辑 / 删除），不再跳详情弹窗；已完成整块折叠收纳；新增组件 `TaskRow.jsx`，`Goals.jsx` 重写 | ✅ 2026-12-13 已上线 |
| 43 | 页面背景统一：`打卡.jpg` 复制成 `待办 / 盲盒 / 图鉴 / 小屋 / 我的 .jpg` 五张；待办、盲盒、图鉴、小屋、我的五页改用打卡背景 + 米色薄纱（背景层在 `animate-rise` 外，`right: var(--lock-gutter)`）；今日页保持原封面不动，每个页面独立文件方便以后单页换图 | ✅ 2026-12-13 已上线 |
| 44 | 待办页彻底重构为「日常 + 项目」两套体系：页内左侧竖向三模块（今日待办 / 日常事务 / 我的项目，带计数，下方保留打卡日历入口），右侧内容区；日常为紧凑单列、左侧大圆勾一键完成、新建/编辑改为居中弹窗（含「设为习惯日常」开关）、上限 10 个、每天前 5 个 +1 元气；项目为长条票根卡片（时长标签 / 截止日期 / 剩余天数 / 子任务进度 / 掉落类型）、上限 5 个、WBS 在详情弹窗内逐条添加勾选（每勾一个 +1 元气）、全部勾完自动弹「结算手账」（成果说明必填 + 可选成果图，前端压缩后存库），提交后才完成并按 `box_type` 开盒；新增 `routines` / `routine_logs` / `projects` / `project_steps` 四张表与 `image.js` / `dates.js`，整体字号放大到 14～30px | ✅ 2026-12-13 已上线（建表 SQL 待所有者执行） |
| 45 | 新建项目面板改造：奖励掉落预告卡（按天数档展示发光 🎴/🎁/📦 + 完成并提交成果，带走它！）、时长分类改成手账书签（选中项顶部加一条斜贴胶带）、名称/描述/日期改为下划线输入 + 微弱纸张纹理底、按钮改为「取消 / 立下目标契约」；新增 WBS 前置拆解：一句话描述 + 「小元帮我拆」生成三层（阶段 → 动作 → 验收）并可一键同步，清单可手删手加，至少留一步才能提交；`project_steps` 增加 `depth`，详情弹窗按层级缩进显示；新增 `src/lib/wbs.js` 本地拆解引擎（关键词模板，不联网） | ✅ 2026-12-13 已上线（`depth` 列待所有者执行一行 SQL） |
| 46 | AI 拆 WBS：新增 Supabase Edge Function `wbs-suggest`（只接受已登录用户、只做项目拆解、限定输入长度与 `max_tokens: 700`、`deepseek-chat` + JSON 输出）；前端「小元帮我拆」改为调云端，15 秒超时与失败自动回退本地引擎并注明原因；AI 结果先存 React 状态预览，可逐条 ✕ 删，点「一键同步」只做前端数据流转、不再次请求 AI；同步后的清单可直接改字、删、加 | ✅ 2026-12-13 已上线（云函数待所有者部署） |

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
| 6 | 部署（最终平台 GitHub Pages） | 手机流量能打开 `redaiyuhaifeng.github.io/zanzanyuanqi/` | ✅ 线上验收通过 |
| 7 | 视觉打磨（封面 / 导航 / 打字机 / 加载优化） | 见第二节 20～26 行 | ✅ 已上线，细节仍可微调 |
| 8 | 美术资源填充 | 封面图已压缩上线（2026-12-12）；卡面 20 张待所有者出图（见第四节 F） | 🔄 进行中 |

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

### C. Supabase 回调地址（已配置；找回密码时才会用到）

本项目当前 `mailer_autoconfirm = true`（邮箱免确认），**注册即登录，不依赖邮件链接**，所以这条不是演示的前置条件；只有将来启用「邮箱确认」或做「找回密码」时才必须。配置值已确认填写：

- Site URL：`https://redaiyuhaifeng.github.io/zanzanyuanqi/`
- Redirect URLs：`https://redaiyuhaifeng.github.io/zanzanyuanqi/**`

### D. 本地演示保底（随时可用）

```
cd /d/元气
npm run preview
```

打开终端提示的 `http://localhost:4173` 即可，数据来自 Supabase，功能与线上一致。

### E. 其他

- [x] 测试账号已清理（2026-12-12，所有者一次性授权）。做法：`service_role` 密钥由所有者存入本地 `.tmp/admin.key.txt`（未进聊天、未进仓库），通过 Auth 管理接口 `DELETE /auth/v1/admin/users/{id}` 删除 6 个账号，业务数据由 `on delete cascade` 一并清除；删除后复查用户列表为 0，旧账号登录返回 `invalid_credentials`；**密钥文件已立即销毁**。
  - 建议：该密钥曾在本地磁盘短暂存在，可在 Supabase「Project Settings → API Keys」轮换一次 secret key（不影响线上 `anon` 登录）。
- [ ] 删除 `d:\元气\.tmp\git-setup.exe`（75MB，已无用）。
- [ ] 需要时再补 Cloudflare 自动部署（需要 `wrangler.toml`，已评估：云端 Git 构建入口已改为 Workers，需额外配置）。

> 安全提醒：`service_role` / `sb_secret_` key 不能写进前端、不能发到聊天、不能提交仓库。前端只用 publishable key。

### F. 当前待办（视觉打磨阶段，2026-12-12 交接）

| 优先级 | 事项 | 现状 / 下一步 |
| --- | --- | --- |
| 高 | ~~**打卡：元气粒子动效**~~ | ✅ 2026-12-12 完成：首次打卡后从今天的格子飞出橘色「+2」（`animate-fly`，CSS 变量传 dx/dy，带弧线），落地时元气条扩散一圈暖光（`animate-land`）；改同一天不加分、不飞。尊重 `prefers-reduced-motion` |
| ✅ | ~~打卡：接真实后端~~ | 2026-12-12 完成：新增 `public.day_checkins`（主键 user_id+day，RLS 只读写自己的），`api.js` 增 `listDayCheckins` / `saveDayCheckin`；首次打卡 +2 元气并记 `energy_ledger`，改同一天不再加。**代码已上线，但所有者必须在 Supabase 重跑一次 `supabase/schema.sql` 建表，否则页面顶部会提示「打卡还差一张表」** |
| 中 | 打卡：小元半身治愈插图 | 统计句左侧现用 🌱 圆形占位，需要一张透明背景半身 PNG（放 `public/美术/图标/`） |
| 中 | 打卡：悬停便利贴自测 | 已实现（悬停已打卡格子出便签 + 尖角，靠右两列左对齐、末两行向上翻）。所有者需鼠标实测小屏是否被裁 |
| 高 | ~~**封面图压缩**~~ | ✅ 2026-12-12 完成：`public/美术/背景/今日.jpg`（202KB，质量 92）。原 `今日.png` 已移出 public 存于 `.tmp/源图/`，`vite.config.js` preload 与 `Today.jsx` 候选后缀均已改为 jpg |
| 高 | **20 张卡面图** | `public/美术/卡面/` 仍为空，全部是渐变 + emoji 占位。文件名 = `src/data/cards.js` 的 `name`（如 `第七排靠窗.png`），扩展名小写 |
| 中 | 封面文字位置/浓度微调 | 已做到绝对居中 + 暖褐文字 + 白色径向晕染 + 22s 呼吸动画；所有者可能还想调字号、光晕浓度、呼吸幅度 |
| 低 | 滚动条常驻方案 | 从滚动页切到封面页时滚动条消失，宽度会有约 15px 变化；若要彻底消除，需接受封面右侧常驻细滚动条，**所有者尚未决定** |
| 低 | 删除 `.tmp/git-setup.exe` | 75MB 无用文件，未删 |
| 低 | 小元单独动效 | 需要一张透明背景的人物 PNG 才能单独做呼吸/微动，当前只有整张背景图 |
| ✅ | ~~待办接库 SQL~~ | 2026-12-13 所有者已在 Supabase 执行：tasks 加 7 列、goal_id 允许为空、task_steps 建表 + RLS 4 条；`supabase/schema.sql` 已同步，重建库时直接跑整份即可 |
| ✅ | ~~待办新表 SQL~~ | 2026-12-13 所有者已执行：`routines / routine_logs / projects / project_steps` 四张表 + RLS + 授权 + `gacha_records.source` 增加 `project` + `project_steps.depth`，并按决定清空旧 `tasks / task_steps` |
| 高 | **AI 云函数部署** | 所有者已有 DeepSeek 密钥。需在 Supabase Dashboard → Edge Functions 新建 `wbs-suggest`，粘贴 `supabase/functions/wbs-suggest/index.ts` 全文并 Deploy，再在 Secrets 添加 `DEEPSEEK_API_KEY`。未部署时「小元帮我拆」会自动回退本地模板，并在预览上方注明原因 |
| 中 | 打卡日历与日常联动 | 现在 `/todo` 的日历标记仍读旧 `tasks.due_date`（已清空）；后续可改为「当天完成过日常 → 格子提示完成 N 件」，待所有者确认 |

---

## 五、已锁定的决策

| 层面 | 决策 |
| --- | --- |
| 路由 | `react-router-dom` |
| 动画 | 纯 CSS / Tailwind keyframes（摇盒、弹出），不引动画库 |
| 卡面 | 渐变 + emoji 占位；图片放 `public/美术/卡面/<卡名>.<ext>` 自动识别（中文文件名，2026-12-12 已在 Pages 实测可访问），取不到图自动回退 |
| 中事件 | 轻 1~3 / 中 3~5 元气，重 0 元气但立即开盒 |
| 保底 | 每第 10 次开盒强制稀有及以上（`gacha.js`） |
| 重复卡 | 优先未获得；整档收齐后才允许重复 |
| 稀有券 | 连续 7 天或本周 5 件，每周最多 1 张，`last_ticket_week` 去重 |
| 数据库授权 | 只给 `authenticated` 表权限，`anon` 无表权限 |
| 部署 | **GitHub Pages**（2026-12-12 已由所有者确认修改宪法，见宪法第九节修订记录） |
| 演示脚本 | 不做，由本人现场口头介绍 |
| 打卡补签 | 不允许，只有当天那一格可点；历史格子只读，未来格子不可点 |
| 打卡类型 | 学习 / 放松 / 锻炼 / 购物 / 自定义（emoji 贴纸），每次打卡 +2 元气；「自定义」必须自己命名（≤8 字），命名后贴纸仍用 ✨，名称显示在悬停便签与无障碍标签里 |
| 打卡交互 | 居中弹窗（不是右侧抽屉），「确认打卡」固定在弹窗底部，始终可见；未选类型 / 自定义未命名时按钮置灰；**不加灰幕**，底层保持原样，锁滚动时补滚动条等宽 padding 防抖动 |
| 打卡背景 | `public/美术/背景/打卡.jpg` 整屏 fixed 铺满 + `bg-cream/70` 薄纱；背景层必须留在 `animate-rise` 容器外（transform 会成为 fixed 的包含块） |
| 连续打卡 | 从今天往前逐日数，断一天即停；今天还没打卡时从昨天起数（不显示成 0） |
| 打卡布局 | 桌面端左右分栏：右侧日历占约 2/3（主视觉，先看到），左侧 320px 当天面板（sticky）；移动端日历在前、面板在后 |
| 点过去日期 | 只能查看当天记录（类型/备注），不能补签；面板上有「回到今天」，选中的格子给浅橙描边，今天仍是虚线呼吸 |
| 页面背景层 | 用 `fixed inset-y-0 left-0` + `right: var(--lock-gutter, 0px)`，**祖先不能有 `bg-cream`**（会盖住负 z-index 背景），也不能放在有 transform 的动画容器内 |
| 各页背景 | 打卡 / 待办 / 盲盒 / 图鉴 / 小屋 / 我的 都用 `public/美术/背景/` 下的同名图（目前都是 `打卡.jpg` 的副本）+ 米色薄纱；今日页是唯一的封面图（`今日.jpg`），不套薄纱；每个页面一个文件，以后可单页替换 |
| 锁滚动防抖动 | 弹窗打开时给 body 补滚动条等宽内边距，并把宽度写进 `--lock-gutter` 供 fixed 背景层使用；否则滚动条消失会让背景重新缩放，看起来像抽动 |
| 每日打卡存储 | 表 `public.day_checkins`：`user_id + day` 复合主键，`type/label/note/energy_awarded`；一次打卡 +1 元气，只有首次插入给，同一天改内容不加分；打卡数据跨设备跟随账号 |
| 打卡进度条 | 满值 = 当月总天数；节点上直接显示天数 7/14/21/28 与满勤天数，**悬停才显示奖励说明**（连续签到 N 天 → 随机盲卡；满勤 → 随机盲袋），条下不放文字。节点判定用当月累计打卡天数；只做视觉标识，暂不发放。2 月 28 天时只留满勤节点 |
| 累计元气 | 「累计获得」= `energy_ledger` 里所有正向 `delta` 之和（完成事件 + 每日打卡），与可花费的 `profiles.energy` 余额区分开 |
| 打卡落位 | 打卡板块放 `/todo` 顶部，原「今日待办 / 最近获得 / 今日节奏」保留在日历下方，导航文案「待办」→「打卡」 |
| 待办页位置 | 取代原 `/goals`（路由不变），导航「目标」→「待办」；旧的目标/事件创建页不再保留，统一由待办页承接 |
| 待办结构 | 页内左侧竖向导航三个模块：今日待办 / 日常事务 / 我的项目（滚动吸顶，移动端转横向滑动）；顶部导航栏仍只有一个「待办」入口，不新增模块 |
| 日常奖励 | 最多同时养 10 个日常（已完成的一次性日常不占名额）；每天前 5 个完成各 +1 元气（`routine_logs.energy_awarded` 记 1），第 6 个起只打勾，气泡提示「今日元气已满，但习惯还在发光哦～」 |
| 习惯日常 | `routines.is_habit` 开关，新建与编辑都能改；勾选状态不存布尔值，靠「当天有没有 `routine_logs` 记录」判断，所以次日自动变回未完成，不需要定时任务；非习惯日常完成后归档到「已完成的一次性日常」 |
| 项目奖励 | 最多同时进行 5 个项目；每勾一个子任务立刻 +1 元气；项目本身不额外加元气，完成只掉落 |
| 项目掉落 | 创建时按「截止日期 − 当天」天数定档并存进 `projects.box_type`：≤7 盲卡（普通概率）、≤60 盲袋（必出稀有及以上）、>60 盲盒（必出稀有及以上）；时长分类（周/月/长期）只做标签与默认截止日期（+7 / +30 / +90 天） |
| 项目完成 | 必须先把全部子任务勾完，再弹「结算手账」：成果说明必填、成果图可选；提交后项目才转 `done` 并开盒。子任务勾完但未提交前，项目仍算进行中 |
| 项目附件 | 成果图由前端压到最长边 1000px 的 JPEG（质量 0.72）后以 data URL 存 `projects.proof_image`，跟着账号走、跨设备可见，不建 Storage；列表查询不取该列，只有打开详情才读 |
| WBS 前置 | 新建项目必须至少拆出一步才能提交；「小元帮我拆」目前是本地关键词模板（`src/lib/wbs.js`），三层写进 `project_steps.depth`（0 阶段 / 1 动作 / 2 验收），详情按层级缩进；接入大模型后此引擎留作离线兜底 |
| 新建面板视觉 | 奖励掉落预告卡（发光图标 + 完成并提交成果，带走它！）、书签式时长标签（选中顶部贴一条斜胶带）、名称/描述/日期用下划线输入、卡片底微弱纸张纹理；底部按钮「取消 / 立下目标契约」 |
| AI 拆解边界 | 只用于「新建项目时的 WBS 拆解」：一次 POST 拿 JSON，前端暂存预览，点「一键同步」不再请求；云函数校验登录 + 限长 + `max_tokens: 700`，单次约 0.001 元；密钥只存 Supabase Secrets（`DEEPSEEK_API_KEY`），不进前端；失败/超时 15 秒自动回退本地引擎 |
| 日常数据 | 新表 `routines`（名称 + 习惯开关）与 `routine_logs`（`routine_id + day` 唯一，带 `energy_awarded`）；旧的 `tasks` / `task_steps` 数据已按所有者决定清空，代码不再读写旧看板数据 |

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
├─ public/美术/  卡面/ 背景（今日.jpg 封面；打卡/待办/盲盒/图鉴/小屋/我的.jpg 各页背景，目前均为打卡图副本）/ 图标/ 小屋/（图片用中文文件名，放进去自动生效）
├─ scripts/deploy-pages.mjs  一键发布（npm run deploy:pages）
├─ supabase/schema.sql   全库结构与 RLS（可重复执行；待办接库后需重跑一次，含 task_steps）
├─ supabase/functions/wbs-suggest/index.ts   AI 拆 WBS 云函数（Dashboard 里粘贴部署）
├─ .tmp/  git-setup.exe、zanzan.zip、pages-deploy（均不入库）
└─ src/
   ├─ main.jsx  App.jsx  index.css
   ├─ components/ NavBar  MonthlyMeter  RoutineModal  RoutineRow  ProjectModal  ProjectCard  ProjectDetail  SettlementModal  ConfirmDialog  CardFace  GachaModal  Toast  CheckinCalendar  CheckinModal（TaskCard / TaskRow / TaskDrawer / TaskNote / TaskDetail 已不再被引用，留着未删）
   ├─ context/AuthContext.jsx
   ├─ data/cards.js
   ├─ lib/ supabase.js  api.js  assets.js  constants.js  gacha.js  stats.js  checkin.js  dates.js  image.js  wbs.js  board.js（board.js 仅旧待办遗留）
   └─ pages/ Login  Today（封面）  Todo（打卡 + 旧待办列表）  Goals（待办：今日待办 / 日常事务 / 我的项目）  Gacha  Collection  Hut  Stats
```

---

## 八、接手须知（新对话按此执行）

1. 先读 `CONSTITUTION.md` 与本文；不要重新规划项目，也不要重做已完成的功能。
2. 项目已完成并验收通过（见第九节），不要重新规划或重做；有新需求再按第六节「一次一步」推进。
3. 使用者不懂编程：用白话、编号步骤，写清点哪里、填什么。
4. 已确认事实：Supabase 项目 `ugqnsealesntpdlxbpts` 可用；GitHub 仓库可推送；Cloudflare 上传不可行、EdgeOne 默认域名 401（两者都勿再尝试）；GitHub Pages 产物已推 `gh-pages`。
5. 若要按新平台改宪法，需使用者明确说「修改宪法」。宪法已于 2026-12-12 改为 GitHub Pages（见宪法第九节修订记录）。
6. 提交习惯：每步完成后更新本文件，并 `git add -A && git commit`（Git 需用全路径 `"C:\Program Files\Git\cmd\git.exe"` 或先把它加进 PATH）。

---

## 九、验收记录（2026-12-12）

线上地址：`https://redaiyuhaifeng.github.io/zanzanyuanqi/`

| # | 验收项 | 方法 | 结果 |
| --- | --- | --- | --- |
| 1 | 首页可访问 | 外部请求 | 200，标题「攒攒元气」 |
| 2 | 静态资源 | 请求 JS/CSS | 均 200（527KB / 30KB） |
| 3 | 深链接刷新不白屏 | 请求 `/collection` | 404 状态 + 响应体等同 `404.html`（含 `#root`，资源路径带 `/zanzanyuanqi/`） |
| 4 | 注册即登录 | `POST /auth/v1/signup` | 直接返回 session（`mailer_autoconfirm=true`） |
| 5 | 触发器建 profile | 读 `profiles` | 自动新建行，`id` 与 auth 用户一致 |
| 6 | 补列生效 | 读 `profiles.last_ticket_week` | 字段存在，值为 null |
| 7 | 业务表可读 | 读 `goals` | 200，返回自己的空集（RLS 正常） |
| 8 | anon 无表权限 | 匿名读 `profiles` | 401 拒绝，符合宪法红线 |
| 9 | 仓库无密钥 | 全历史 `git log -p` 扫描 | 0 处真实密钥（仅文档里的 `service_role` 字样） |
| 10 | 构建回归 | `npm run build` / `build:pages` | 均通过；默认构建走根路径、Pages 构建走子路径 |

未覆盖：浏览器内的交互（开盒动画、图鉴点亮）属人工演示项，接口与数据层已通过上述检查。
