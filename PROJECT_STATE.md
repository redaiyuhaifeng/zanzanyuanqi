# 攒攒元气 · 项目状态

最后更新：2026-12-24

> 新对话接手请先读本文件末尾的「八、接手须知」，再继续。

---

## 一、当前阶段

**功能与部署全部完成；当前处于「界面视觉打磨」阶段（2026-12-12 起）**

- 功能：注册登录、目标与事件、双轨制（轻/中攒元气、重事件即开盒）、22 张卡与保底、收藏展室（卡牌/徽章/手办三室）、统计、稀有券、封面页（背景图 + 打字机招呼语 + 实时时钟）、待办栏目、用户名编辑、美术资源通道。
- 2026-12-14：盲盒页、图鉴页、元气小屋页三个模块已删除（路由 `/gacha` `/hut` 一并移除），`/collection` 改为「收藏」。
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
4. 美术资源放 `public/美术/{卡面/<系列>,徽章/<系列>,背景,图标}/`，**中文文件名**，卡面名 = `data/cards.js` 里的 `name`，徽章名 = `data/collection.js` 里 `BADGES` 的 `name`，放进去自动生效。
5. 页面结构：`/` 是纯封面（背景图 + 招呼语 + 时间），`/todo` 是打卡，`/goals` 是待办（日常 + 项目），`/collection` 是收藏（卡牌 / 徽章 / 手办三室），`/stats` 是「我的」。盲盒、图鉴、小屋三页已删除。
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
| 47 | WBS 结构重定义：三层改为「阶段 → 任务 → 子任务」，取消「验收」行（交付物按所有者决定暂不做，留到高级设置那一步）；只有第三层子任务能勾选（每勾 +1 元气），第二层、第一层全勾后由 `syncProjectParents` 自动打勾且不发元气；第二层没有子任务时提示「需要子任务」且不能提交/结算；详情支持在任意任务下加子任务、任意阶段下加任务（按位置插入并整组重排 `sort_order`），删除任务会连带删除其子任务；新建面板只保留「项目拆分」标题 + prompt 输入，AI 只收到用户写的 prompt，拆不了时弹「小元这次拆不动」；本地引擎同步改为生成阶段/任务/子任务结构 | ✅ 2026-12-13 已上线（云函数需重新粘贴部署） |
| 48 | 新建面板与详情精简：新建面板只能由 AI 拆（去掉手动加/改/删子任务与相关说明），未同步 AI 结果不能提交，同步后按钮变「已同步」置灰；截止日期按时长封顶（周 +7 / 月 +30 / 长期 +90 天，超出自回落到上限，日期框带 `max`），删掉奖励卡里「按今天算 N 天 · ≤7 天盲卡…」那行；详情把父级虚线框换成展开/收缩箭头（阶段、任务可各自开合），父级子任务全完成自动加删除线，删掉「只有最里层的子任务能勾…」等说明与结算引导文字 | ✅ 2026-12-13 已上线 |
| 49 | 打卡页左栏跟进新规划：删掉「最近获得」整块（含图鉴入口、卡片预览、`listGachaRecords` 读取）与「待完成 / 重事件 / 已完成」三格统计，页面顶部「待完成 N 件 · 今日已完成 N 件」也一并去掉；「今日待办」改为与待办页同口径（今天未勾的习惯日常 + 未做过的一次性日常 + 进行中项目），只读列名称、右侧标「日常 / 项目」，点任意一条去待办页；入口由「去拆解 →」改为「去完成 →」；空状态文案由「先去找目标里拆」改为去「待办」里安排 | ✅ 2026-12-13 已上线 |
| 50 | 三张盲盒图标落地：`public/美术/图标/盲卡.png / 盲袋.png / 盲盒.png` 原为 850×1100 左右实拍图（各 1.4MB），裁掉留白后缩到 320px 长边、PNG 调色板压缩，现为 39/45/52KB（原图备份在 `.tmp/源图/图标/`）；新增 `src/components/BoxIcon.jsx` 统一读 `iconUrl`，替换 `BOX_TYPES` 的 🎴/🎁/📦 在项目卡票根、项目详情、新建面板奖励卡（64px）、结算手账四处的显示，`BOX_TYPES` 里的 emoji 字段一并删除 | ✅ 2026-12-13 已上线 |
| 51 | 图标去白边：三张图原来是带浅灰摄影背景的长方形，放在奶油色框里会出现白边。改为透明抠图：每行两侧中位数估背景色 → 从四周填充「中性灰 + 接近背景色 + 无明显边缘 + 不比背景亮」的像素 → 腐蚀/膨胀切断误连、只保留与画面边缘相连的背景（商品内部同色的云朵等被补回） → 背景只留 1～2px 羽化边、投影全部去掉；输出 320px 透明 PNG（调色板），30/33/36KB，在奶油底与白色圆角框内实测无白边、无灰影 | ✅ 2026-12-13 已上线 |
| 52 | AI 拆解去模板化：根因是提示词写死「恰好 3 个阶段，按想清楚→第一版→交付推进」，另外模型名 `deepseek-chat` 已于 2026-07-24 下线、调用失败会静默回退本地模板（同样三段式）。改法：模型换成 `deepseek-flash`；提示词去掉固定弧线，按领域自有节点分 2~4 阶段、阶段名必须带领域词、禁用通用套话；阶段名出现两个以上通用词时由云函数自动纠正重试一次；前端把项目名一起发给 AI，超时放宽到 25 秒（给重试留时间），`max_tokens` 提到 1200 | ✅ 2026-12-13 前端已上线（云函数待所有者重新部署） |
| 53 | AI 报错可排查：实测点「小元帮我拆」提示「Edge Function returned a non-2xx status code · 已用本地拆解兜底」，说明根本没调到 AI（非 2xx 才回退）。不带 token 探活函数返回 401「请先登录」，证明函数能正常启动，问题出在登录校验之后的上游调用。查日志定位：上游返回 200，但 `deepseek_bad_json`（内容不是合法 JSON）——`deepseek-flash` 默认开思考模式（effort 默认 high），思维链占用 `max_tokens` 把 JSON 截断。改法：请求加 `thinking: {type:'disabled'}` 关掉思考模式、`max_tokens` 提到 1600、解析前先剥 markdown 代码块并截取首个 `{` 到末个 `}`，失败日志带内容长度；同时云函数把上游状态翻成人话（401 密钥无效 / 402 余额不足 / 429 限流 / 400 模型），`deepseek-flash` 报 400 提到 model 时自动换 `deepseek-v4-pro`；前端不再只显示 non-2xx。另 `SUPABASE_ANON_KEY` 缺失时回退 `SUPABASE_PUBLISHABLE_KEY` | ✅ 2026-12-13 前端已上线（云函数待重新部署） |
| 54 | 收藏模块第 1 步（三大展室骨架）：删除盲盒 / 图鉴 / 小屋三页与 `/gacha` `/hut` 路由，导航改为「今日 / 打卡 / 待办 / 收藏 / 我的」；`/collection` 重做为「收藏」页：顶部三个手账标签 Tab（卡牌 / 徽章 / 手办）、右上角收藏等级（展品总数每 5 件一级，名称统一「元气收藏家」）与进度条；背景用 `美术/背景/收藏.jpg`（打卡图副本）+ 米色薄纱再叠一层褐纱压暗，展室铺 CSS 织的绒布底（`.showcase-velvet`）；卡牌展室按「自习室 / 生活碎片」分组网格，未获得是灰卡背（印 ☀ 攒攒元气），已获得悬停跟鼠标做 rotateX/rotateY 伪 3D + 高光扫过；徽章展室 8 个占位格，未获得灰色线稿、已获得金属渐变 + 反光扫过；手办展室「元气假日系列」5 款放在木纹展示台上，未获得是完整盲盒 + 「？」，已获得是盒身截短 + 盒口暗影 + 虚线人形站在盒口，悬停整组左右摆；新增 `data/collection.js`、`Showroom.jsx`、`ShowroomCard.jsx`、`BadgeSlot.jsx`、`FigureStage.jsx` | ✅ 2026-12-14 已上线（徽章/手办数据与美术仍是占位） |
| 55 | 收藏美术落实：卡面换成所有者新出的三套 22 张（好运占卜 5 / 小元新世纪 5 / 星座指南 12），徽章换成「学习进行中」5 枚；图片统一压缩（卡面压到 900×1200 画布、徽章先压到 360×360（第 56 步又重导为 720），保留透明底，输出 webp），总量 83MB → 3.6MB，原图备份到 `.tmp/源图/`；`cards.js` 重建为三系列 22 张（稀有度暂统一按普通、抽取概率均等），`assets.js` 支持「系列文件夹 + 名字」取图并新增 `badgeArtCandidates`；`BadgeSlot` 改为直接显示徽章图（未获得只做灰度压暗）；按所有者要求加 `PREVIEW_ALL_OWNED` 临时开关，卡牌/徽章/手办先全部按已获得显示，右上角「预览已获得」按钮删除 | ✅ 2026-12-14 已上线（手办仍是虚线占位） |
| 56 | 收藏展品放大查看：点已获得的卡面或徽章弹出居中大图（新增 `components/ArtLightbox.jsx`），保留伪 3D 倾斜与高光——大图上倾斜幅度收到 9°/7°，高光用同一张图当 CSS 遮罩，只落在画面本身、不会在透明留白处露出方块；阴影改用 `drop-shadow` 跟着画面轮廓走；关闭方式：点 ×、点空白处、按 Esc，打开时按现有规则锁滚动并写 `--lock-gutter`；未获得的展品不可点。同时按所有者要求把徽章从 360px 重导为 **720×720**（每张约 90～112KB），避免放大后发虚；卡面维持 900×1200 | ✅ 2026-12-14 已上线 |
| 57 | 修放大弹窗的白色斑块：斜向反光条原来单独套 `mask-size: contain`，遮罩按它自己的超宽矩形计算，反光就飘到画面外侧——卡牌是一块白色虚化矩形、徽章被圆形遮罩裁成一个白色圆形，进出图时左右换位。改为把「跟鼠标走的光斑 + 斜向反光」一起装进一个与图片等大的遮罩容器（`mask-size: 100% 100%` + `overflow-hidden`），两层光一律只落在画面本身；倾斜与高光效果不变 | ✅ 2026-12-14 已上线 |
| 58 | 卡名「占卜师」改「魔术师」（所有者把画稿另存为 `魔术师.webp`），`cards.js` 名字同步，`id` 不变；徽章放大后的倾斜重做为「圆牌感」：幅度 7° → 16°、`translateZ(26px)` 抬到画面前方、投影按鼠标偏离量反向平移（新增 `--shift-x/--shift-y`）、圆盘里叠一层左上受光 + 边缘压暗、过渡 200ms → 100ms；卡面放大维持原样 | ✅ 2026-12-14 已上线 |
| 59 | 手办伪 3D（所有者按成本选方案 C）：用所有者给的三视图，抠掉白底+地面阴影，三张裁到**同一画布 293×537、同一脚底基线、上半身重心对齐**，输出 `public/美术/手办/元气假日系列/海岛/{正面,侧面,背面}.webp`（29/26/24KB）；新增 `components/FigureSpin.jsx`：拖动 ↔ 角度（1.1°/px），按 120° 一档在两张图之间交叉淡入（最后 30° 才渐隐），松手按速度惯性衰减后**吸附到最近的档位**，双击回正面，←/→ 每次一档；固定地面投影不跟转；手办缩略图换成正面图并可点开，其余 4 款仍是虚线占位 | ✅ 2026-12-14 已上线 |
| 60 | 自由生活画布作为独立模块接入主站：原型 `画布/index.html` 拆成 `src/canvas/` 引擎（`engine / storage / shell / state / data / render / events / drawer / menus / keyboard / bindings / linkage / constants / shared` + 作用域到 `#canvas-page` 的 `canvas.css`），新增受保护路由 `/canvas` 与导航「画布」；数据存 Supabase `canvas_nodes / canvas_edges / canvas_custom_types / user_canvas_view`（`supabase/canvas.sql`，4 表 RLS 按 `auth.uid() = user_id`，只授权 authenticated），400ms 防抖 + 卸载 flush；新账号空画布默认态并显示「双击空白或右键新建第一个节点」；旧 `yuanqi_canvas_v2` localStorage 不读不写；进入 `/canvas` 不触发 `warmUpApp()`，不影响主站模块 | ✅ 2026-12-18 已上线（远端四表已建，匿名访问返回 401 `42501`，RLS 正常） |
| 61 | 登录页「先看看页面」只读预览模式：登录页按钮进入预览态（`sessionStorage` 键 `zanzan_preview_mode`，每标签页独立、关闭失效），未登录也可进入全部主站页面（含画布），导航显示「预览访客 / 退出预览」；预览数据由 `src/lib/previewData.js` 按当天日期动态生成（个人信息 / 待办 / 打卡 / 探索 / 收藏 2 张普通卡 + 1 徽章 + 1 手办 / 画布 6 节点 3 连线 1 自定义类型），不读写真实库；`src/lib/preview.js` + `src/context/PreviewContext.jsx` 双重拦截：数据层 `api.js` / `explore.js` 读写接口在预览态改走演示数据或直接 `blockPreviewAction()`，UI 层捕获阶段拦截所有按钮/输入/表单，仅 `[data-preview-allow]` 标记的只读浏览操作（导航、Tab、日期格、大图、详情、指南、退出预览等）放行；被拦截时弹「注册后可以体验完整功能哦」，可「去注册」（跳 `/login?mode=signup` 并退出预览）或「继续看看」；画布不创建 Supabase store，用 noop store + 演示数据挂载并盖只读覆盖层；进入/退出预览均清空主站内存缓存 | ✅ 2026-12-18 已上线（本地实测各页浏览与拦截、刷新保态、退出清态、零 Supabase 业务请求） |
| 62 | 预览收藏页减负（测试反馈）：预览不提供全部藏品查看；`previewCollectionRecords` 从生成全部 22 卡 / 5 徽章 / 4 手办改为只生成 2 张普通品质卡牌（世界、太阳，同属好运占卜系列）+ 1 枚徽章（刷题达人）+ 1 个手办（夏日海滩），收藏展室计数、等级与统计随记录自动变为 2/22、1/5、1/4 与 Lv.1（82/100），减少渲染量、避免预览卡顿 | ✅ 2026-12-18 已上线 |
| 63 | 预览冻结为固定快照（设计调整，减少后续工作量）：预览不再随主站版本更新同步，固定为 2026-12-18 当前版本的一套内容；`npm run build:preview-snapshot` 把当时预览独立构建为静态文件写入 `public/preview/`（`index.html` + `assets/preview-snapshot-*.js/css`，HashRouter 子路由 `#/goals` 等，`publicDir:false` 不复制美术），主站登录页「先看看页面」整页跳到 `${BASE_URL}preview/index.html`，不再在主站内进入实时预览；主站 `main.jsx` 启动时清掉旧预览标记；快照内 `AuthContext` 不初始化/不请求 Supabase、自带本版所需美术资源（`public/preview/美术/`，不依赖主站后续图片）；快照导航「退出预览」与弹窗「去注册 / 已有账号？去登录」清存储后整页回主站 `/login`；日常 `build` / `deploy:pages` 只原样复制 `public/preview/`，**后续主站任何更新都不会改变预览**，只有所有者明确要求更新预览快照时才手动重跑 `npm run build:preview-snapshot` | ✅ 2026-12-18 已上线（本地实测入口、快照内页面/拦截/去注册/退出预览/刷新保持、零 Supabase 请求） |
| 64 | 修复「本月连续签到奖励不发放」：新增 `syncMonthCheckinRewards`，按当月累计打卡天数到达 7 / 14 / 21 / 28 天各自动发一张盲卡、满当月天数发一个盲袋，直接写入 `shop_items`（我的 · 待拆）；新增 `checkin_month_rewards` 表（主键 `user_id + month + milestone`，RLS 仅本人）做去重，重复调用不会重复发；打卡保存成功后与打开打卡页时都会自动检查补发（老进度也会补到待拆），发完同步写待拆缓存并提示。改动：`src/lib/api.js`、`src/pages/Todo.jsx`、`supabase/schema.sql`（第 12 节）、`MonthlyMeter.jsx` 注释 | ✅ 2026-12-18 已上线（**所有者需在 Supabase 跑一次第四节 A2 的建表 SQL**，否则打卡页会提示奖励还差一张表） |
| 65 | 交互全面提速（界面先响应、后台落库，失败回退并提示；同时把串行数据库请求改为并行、去掉操作后的整页强制刷新）：店铺购买点击即扣元气/提示/写入待拆缓存；打卡保存点击即关弹窗/填格子/飞元气并校准服务器元气；日常与项目子任务打勾即时勾上并本地联动父级、+1 元气即时显示；九宫格刮开即显示内容（不再等清膜动画与整页重载）、打勾即时切换、九格完成即时提示奖励；彩票任务打勾即时变化，刮奖结算本地先展示、后台等任务落库后再结算；待拆拆开数据查询/写入并行（约 8 轮→2 轮）、拆开动画 860/200ms→540/150ms、拆完不再等整页刷新。新增 `AuthContext.patchProfile` 本地更新资料；打卡/待办/探索/我的均加了「本地刚改过则忽略旧刷新结果」保护。改动：`AuthContext.jsx`、`api.js`、`explore.js`、`Todo.jsx`、`Goals.jsx`、`Explore.jsx`、`ExploreGridPanel.jsx`、`ExploreLotteryPanel.jsx`、`ScratchSurface.jsx`、`ShopModal.jsx`、`UnopenedPanel.jsx`、`UnboxAnimation.jsx`、`Stats.jsx`、`index.css` | ✅ 2026-12-18 已上线（本地构建通过、静态检查无报错） |
| 66 | 修复项目结算奖励流程不统一：原来 `settleProject` 结项后直接调用旧的 `openGacha` 抽卡并立刻进收藏（页面弹旧的开盒动画 `GachaModal`），跳过「我的 · 待拆」。现在改为结项后只往 `shop_items` 写入一条 `kind = 项目 box_type`（card/bag/box）、`status = unopened` 的待拆物品，不再直接抽取；`Goals` 去掉结算后的开盒弹窗，改为提示「结算完成！盲卡/盲袋/盲盒已放入我的 · 待拆」并追加待拆缓存；同步改文案：结算弹窗「结算后盲卡放入「我的 · 待拆」」、新建项目奖励预告「完成并提交结算手账，放进「我的 · 待拆」」、项目页说明「子任务全部勾完后，要交一份结算手账才能结算，奖励会放进「我的 · 待拆」」。改动：`src/lib/api.js`、`src/pages/Goals.jsx`、`src/components/SettlementModal.jsx`、`src/components/ProjectModal.jsx` | ✅ 2026-12-18 已上线（本地构建通过，无诊断；gh-pages dd39489） |
| 67 | 按所有者确认清理旧流程残留：①使用指南「我的项目」规则改为「……提交结算手账即结项，对应的盲卡/盲袋/盲盒放入「我的 · 待拆」」；②稀有券整套下线（删除 `api.js` 的 `claimMilestoneTicket`、`useRareTicket` 及相关导入）；③清理旧重事件开盒代码：删除 `api.js` 的 `openGacha`、`spendEnergyForGacha`，`completeTask` 去掉重事件分支/`needsGacha`，删除 `constants.js` 的 `ENERGY_THRESHOLD`、`PITY_EVERY`、`RARITY_WEIGHTS`、`TASK_TYPES`/`TYPE_MAP`/`getType`，`gacha.js` 只保留拆盲卡/盲袋/盲盒的 `drawShopItem`（删除 `pickRarity`/`drawCard`/`drawsUntilPity`）；④删除 `components/GachaModal.jsx`；⑤删除 `components/TaskCard.jsx`、`TaskRow.jsx`、`TaskDrawer.jsx`、`TaskNote.jsx`、`TaskDetail.jsx`；⑥打卡页日历去掉了旧 tasks/本地看板的查询，小圆点改为按「日常完成记录（routine_logs）」标日期，`preload.js` 不再预热 tasks，`board.js` 只保留 `dueLabel`/`isOverdue`；⑦只读预览（`public/preview/`、`previewData.js`）按所有者要求维持现状不改 | 🔄 2026-12-18 本地已改完（构建通过，无诊断；`deploy:pages` 推送 GitHub 两次遇到网络 schannel 中断，尚未上线，需再跑一次 `npm run deploy:pages`） |
| 68 | 买断制会员体系 + 管理员用户后台（两者字段/权限统一）：①`schema.sql` 第十三节新增 profiles 的 `role / membership_tier / membership_type / membership_activated_at / membership_source / membership_note`，新增 `membership_audit / daily_bonus_claims / ai_usage / member_benefits`（全部 RLS，普通用户仅可读自己的记录，写入只允许后端函数 / service_role；profiles 改成列级授权，前端不可直接改 `role / membership_*`）；新增 `public.is_member()`、`public.save_day_checkin()`（校验登录 + 会员 + 每日首次 +5 + 写 `daily_bonus_claims` 去重 + 原子加元气，失败回滚不计）、`public.consume_ai_usage()`（成功才扣次数、超限拒绝）；②`canvas.sql` 四张画布表的 RLS 全部增加 `public.is_member(auth.uid())`，免费用户导航锁定画布、`/canvas` 路由守卫展示 403「画布为守护者权益」，历史数据保留不删；③更新 `wbs-suggest`：按会员校验免费 1 次/天、守护者 5 次/天，输入长度 500、短间隔防连点、失败不扣次数，成功后用 `consume_ai_usage` 原子计数并返回剩余额度；新增 `admin-users` Edge Function：仅 `profiles.role === 'admin'` 可调用（401/403），支持用户搜索分页列表、最小详情、开通/取消/备注与审计记录（不读取待办/便签/画布内容，开通/取消/备注失败回滚 profile 且都写 `membership_audit`）；④前端新增 `/admin`（非 admin 显示 403 且不渲染/不请求用户数据，NavBar 仅 admin 显示入口）、我的页「会员中心」、收藏页与我的页「守护者专属」分区、打卡页基础/守护者加成 +5 分开显示、ProjectModal 显示今日剩余次数并处理额度用完提示；⑤兑换码按任务说明本期不做；专属福利暂只建表与展示，暂无发放目录 | 🔄 2026-12-19 本地已改完（构建通过、无诊断；**待所有者在 Supabase 依次重跑 `schema.sql`、`canvas.sql`，重新部署 `wbs-suggest` 并新部署 `admin-users`，再在后台把自己的 `profiles.role` 设为 `admin`**；尚未部署上线） |
| 69 | 四项调整：①手办盲盒 98→128 元气（含使用指南同步）；②会员中心精简（去掉大段副标题、灰字权益解释与重复身份字段，只保留开通日期/长期有效、权益名称+实时状态，未开通仅一行短提示）；③管理员后台用户详情新增「发放元气」（1～99999 正整数+选填备注）与当前元气显示：新建 `energy_grants` 表与 `admin_grant_energy` 原子 RPC（同时加余额、写 `energy_ledger` reason='adjust'、写未读通知、写 `membership_audit` action='grant_energy'，失败全回滚，仅 service_role 可调）与 `mark_energy_grants_notified` RPC；`admin-users` Edge Function 新增 `grant_energy` 并返回 `energy`；用户登录进网站任意页若有未读发放合并弹一次「+X 元气」到账弹窗，点「收下啦」标记已读后不再弹（SQL 见 `supabase/energy-grants.sql`，已同步进 `schema.sql` 第 14 节）；④「我的」标题右侧加「元气购买」小按钮与精美价位表弹窗（1/6/18/48/60 元对应到手 10/68/198/528/688 元气，大字总数+基础赠明细，6 元「热门」、60 元「超值」角标，纯展示无线上支付与多余文字）；宪法第五条经所有者选项确认补充线下价位表展示说明并记修订记录；默认「今日」首页与测试号 9999 规则均未动 | 🔄 2026-12-23 本地已改完（`npm run build` 通过、本地 Edge + Playwright 拦截模拟 7 项交互检查全过）；**需所有者先在 Supabase 执行 `supabase/energy-grants.sql` 并在后台重新部署 `admin-users` 云函数** |
| 70 | 项目重构第一步「数据字段与结算校验」（本地已完成，未上线）：新增 `supabase/project-reward.sql`（并同步 `schema.sql` 第 15 节，含 `project_deliverables` 表、私有桶 `project-deliverables`、原子 RPC `settle_project_complete`、`projects` 写权限收紧与 `phase`/`milestone` 列）；子任务勾选取消 +1，改为结算按体量发 15/25/50（每日上限 50，满 1 小时 + 100% 完成 + 交付物，每项目一次）；前端已改 `constants.js`/`wbs.js`/`api.js`/`SettlementModal.jsx`/`ProjectCard.jsx`/`ProjectDetail.jsx`/`Goals.jsx`/`GuideModal.jsx`，`npm run build` 与 lint 通过。注意：SQL 含 `revoke update on projects`，必须在部署新前端同一窗口执行，不可提前单独跑。模板（cet/kaoyan）待所有者审核清单后再落地。 | ✅ 已上线（见第 71 行） |
| 71 | 项目重构第二步（模板 + 三入口新建流程）与全套自测（本地完成，未上线）：所有者一字不改审核通过 `cet`/`kaoyan` 模板并确认体量允许改（模板仅给默认值），已落地 `src/data/projectTemplates.json`；重写 `ProjectModal.jsx`（从模板创建 / AI 帮我拆保留三层与次数 / 空白项目 0 任务可建，奖励预览改 +15/+25/+50 元气不再显示盲盒），`Goals.jsx` 支持模板勾选阶段/任务/习惯日常一次性创建（日常超剩余名额跳过不影响建项目）；`CONSTITUTION.md` 第二、五条及修订记录已改（项目结算不再发盲盒、取消子任务 +1、结算发元气规则）；指南同步更新。Playwright（Edge）全量模拟自测 11 大项全过（7 条验收 + 未满 1 小时/每日 50 上限/私有桶上传与签名 URL 打开/老盲盒项目不伪造元气/免费 vs 守护者奖励一致/打卡 +5、AI 次数、画布门禁、店铺 128、日常 +1、元气购买表无回归），手机端排版检查通过，`npm run build` 通过。上线顺序：所有者已跑完 `project-reward.sql` 并确认上一轮 `energy-grants.sql` 与 `admin-users` Edge Function 重新部署均已完成。已于 2026-12-23 提交 `a7ff697`、`npm run deploy:pages` 强推 gh-pages、`git push origin main`；线上主包 `assets/index-B4k_IzAW.js` 已生效，RPC `settle_project_complete` 与表 `project_deliverables` 线上存在且对 anon 拒绝（42501，符合预期）。 | ✅ 已上线（commit a7ff697，主包 index-B4k_IzAW.js） |
| 72 | 按所有者审核通过的方案精简新建项目弹窗文字（仅改 `src/components/ProjectModal.jsx`，不动功能与其他页面）：橙色奖励卡只留「结算奖励 / +X 元气」并删去「直接加进余额」「不再发盲盒…」等备注；顶部副标题去掉「完成结算领元气」；三入口卡删灰色小字描述并居中；「体量分类」去括号说明与「模板默认值，可改」；配套日常说明压成一句「勾选后建为习惯日常 · 剩余名额 X 个」；删掉底部结算规则提醒框。本地 build/lint 通过后发布上线。 | ✅ 已发布 |
| 73 | 会员权益扩充 + 探索规则调整（所有者审核方案与文案后按「最简说明」落地，宪法第五、二条及修订记录已获所有者明确同意修改）：①会员每月 5 次补签（仅本月已过去且未打卡的日子，不结转次月，+1 元气，计入连续打卡与当月打卡天数，可触发月度盲盒节点；补签不显示标记；打卡页选中空白过去日出现「补签 · 本月剩 X/5 次」按钮复用打卡弹窗，非会员无入口）；②九宫格每天 1 次，会员 2 次（`gridDailyLimitOf`，探索页与面板胶囊动态显示 X/1 或 X/2）；③彩票每张最多刷新 5 次（5 条共用），非会员每次 5 元气（确认弹窗，不足提示差额），会员免费直接刷新；仅未完成任务可刷新，同领域换一条且不与当前 5 条重复，进度行显示「剩余刷新 X/5」、刷新按钮固定宽防跳动、已完成留同宽占位；④会员中心新增「每月 5 次补签 / 九宫格 2 次/天 / 彩票刷新免费」及实时状态，使用指南同步更新。新增 `supabase/membership-perks.sql`（同步 `schema.sql` 第 16 节）：`checkin_makeups` 表、`explore_lotteries.refreshes_used` 列、`backfill_day_checkin` / `refresh_lottery_task` 两个服务端函数、收紧 `day_checkins` 直写权限。本地 `npm run build`、ReadLints 0 错，Playwright（Edge）拦截模拟覆盖守护者/非会员/上限场景全过。**无需改云函数**；所有者需在 Supabase SQL Editor 执行 `supabase/membership-perks.sql`。 | ✅ 2026-12-24 已上线（commit df179b4，主包 index-C5WniLTH.js）；**所有者执行 `supabase/membership-perks.sql` 后补签/刷新功能才可用** |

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
| 9 | 收藏模块 | ①三大展室 Tab + 网格 + 手办两种状态（✅ 2026-12-14）→ ②里程碑宝箱 → ③展品手账浮层 → ④新展品入场动画 → ⑤徽章/手办接真实数据与美术 | 🔄 进行中 |

---

## 四、待办清单（照做即可）

### A. 补列 SQL（30 秒）

Supabase → **SQL Editor** → **New query** → 粘贴 → **Run**：

```sql
alter table public.profiles add column if not exists last_ticket_week text;
```

看到 `Success. No rows returned` 即完成。不跑的话，「领取本周稀有券」按钮永远是灰的。

### A2. 月度签到奖励表 SQL（2026-12-18 新增，必须跑一次）

Supabase → **SQL Editor** → **New query** → 粘贴 → **Run**：

```sql
create table if not exists public.checkin_month_rewards (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null,
  milestone text not null,
  kind text not null check (kind in ('card', 'bag')),
  created_at timestamptz not null default now(),
  primary key (user_id, month, milestone)
);

alter table public.checkin_month_rewards enable row level security;

drop policy if exists checkin_month_rewards_select_own on public.checkin_month_rewards;
create policy checkin_month_rewards_select_own on public.checkin_month_rewards
  for select using (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_insert_own on public.checkin_month_rewards;
create policy checkin_month_rewards_insert_own on public.checkin_month_rewards
  for insert with check (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_update_own on public.checkin_month_rewards;
create policy checkin_month_rewards_update_own on public.checkin_month_rewards
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists checkin_month_rewards_delete_own on public.checkin_month_rewards;
create policy checkin_month_rewards_delete_own on public.checkin_month_rewards
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.checkin_month_rewards to authenticated;
```

看到 `Success. No rows returned` 即完成（或直接重跑整份 `supabase/schema.sql`，可重复执行）。不跑的话，打卡页会提示「月度签到奖励还差一张表」，签到奖励不会进待拆。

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
| ✅ | ~~**画布建表 SQL**~~ | 2026-12-18 完成：所有者已在 Supabase 执行 `supabase/canvas.sql`，远端 `canvas_nodes / canvas_edges / canvas_custom_types / user_canvas_view` 四表与 RLS 正常（匿名访问 401 `42501`），画布随本轮预览模式一起上线 |
| 高 | **收藏：里程碑宝箱** | 本步未做。在每个展室底部加「集齐 N 款解锁…」宝箱，未达成灰色、达成后发光可领；奖励内容（限定徽章 / 专属小屋背景）需所有者先定清单 |
| 高 | **收藏：徽章与手办的真实数据** | 目前徽章 8 个、手办 5 款都是 `src/data/collection.js` 里的占位，靠页面右上角「预览已获得」临时开关看已获得效果；需要所有者定「怎么获得徽章/手办」后建表或映射到 `gacha_records`，接好后删掉这个开关 |
| 中 | **收藏：展品手账浮层** | 本步未做。点展品弹出「获得时间 / 来自哪个项目奖励 / 专属文案」，需要先有数据来源（卡牌可从 `gacha_records.created_at` 与 `source` 取） |
| 中 | **收藏：新展品入场动画** | 本步未做。获得新展品时从盒子里弹出并落位 |
| 中 | **收藏：手办美术** | 手办仍是虚线人形占位，需要 5 张「元气假日」透明底手办图（建议站姿统一、最长边 600px 左右），放 `public/美术/` 下按手办名建目录后再接 |
| 中 | **盲盒.png 自带的阴影** | 这张图里带一块大面积浅色阴影，放大到展柜尺寸（约 150px）会变成盒子周围一圈灰白雾，同时盒盖是浅色、容易被误读成空隙；要修需重新抠一次这张图（去掉阴影、只留盒子），抠好后现在的版式不用改 |
| 低 | **收藏：卡牌稀有度分档** | 22 张现在统一按「普通」，抽取概率均等；等所有者指定普通/稀有/限定后再改 `cards.js` 与 `gacha.js` |
| 低 | **开盒入口暂时消失** | 按所有者决定，盲盒页删除后「元气开盒 / 稀有券开盒」按钮暂时没有入口，元气与稀有券目前花不出去；稀有券领取按钮原本在图鉴页，也一并消失，等后续再安排 |
| 低 | 已不再使用的背景图 | `背景/图鉴.jpg`、`背景/小屋.jpg`、`背景/盲盒.jpg` 现在没有页面引用（各 200KB），要不要删等所有者决定 |
| ✅ | ~~**打卡：元气粒子动效**~~ | ✅ 2026-12-12 完成：首次打卡后从今天的格子飞出橘色「+2」（`animate-fly`，CSS 变量传 dx/dy，带弧线），落地时元气条扩散一圈暖光（`animate-land`）；改同一天不加分、不飞。尊重 `prefers-reduced-motion` |
| ✅ | ~~打卡：接真实后端~~ | 2026-12-12 完成：新增 `public.day_checkins`（主键 user_id+day，RLS 只读写自己的），`api.js` 增 `listDayCheckins` / `saveDayCheckin`；首次打卡 +2 元气并记 `energy_ledger`，改同一天不再加。**代码已上线，但所有者必须在 Supabase 重跑一次 `supabase/schema.sql` 建表，否则页面顶部会提示「打卡还差一张表」** |
| 中 | 打卡：小元半身治愈插图 | 统计句左侧现用 🌱 圆形占位，需要一张透明背景半身 PNG（放 `public/美术/图标/`） |
| 中 | 打卡：悬停便利贴自测 | 已实现（悬停已打卡格子出便签 + 尖角，靠右两列左对齐、末两行向上翻）。所有者需鼠标实测小屏是否被裁 |
| 高 | ~~**封面图压缩**~~ | ✅ 2026-12-12 完成：`public/美术/背景/今日.jpg`（202KB，质量 92）。原 `今日.png` 已移出 public 存于 `.tmp/源图/`，`vite.config.js` preload 与 `Today.jsx` 候选后缀均已改为 jpg |
| 高 | ~~**20 张卡面图**~~ | ✅ 2026-12-14 完成：换成三系列 22 张（好运占卜 / 小元新世纪 / 星座指南），压到 900×1200 画布 webp，按 `美术/卡面/<系列>/<卡名>.webp` 取图 |
| 中 | 封面文字位置/浓度微调 | 已做到绝对居中 + 暖褐文字 + 白色径向晕染 + 22s 呼吸动画；所有者可能还想调字号、光晕浓度、呼吸幅度 |
| 低 | 滚动条常驻方案 | 从滚动页切到封面页时滚动条消失，宽度会有约 15px 变化；若要彻底消除，需接受封面右侧常驻细滚动条，**所有者尚未决定** |
| 低 | 删除 `.tmp/git-setup.exe` | 75MB 无用文件，未删 |
| 低 | 小元单独动效 | 需要一张透明背景的人物 PNG 才能单独做呼吸/微动，当前只有整张背景图 |
| ✅ | ~~待办接库 SQL~~ | 2026-12-13 所有者已在 Supabase 执行：tasks 加 7 列、goal_id 允许为空、task_steps 建表 + RLS 4 条；`supabase/schema.sql` 已同步，重建库时直接跑整份即可 |
| ✅ | ~~待办新表 SQL~~ | 2026-12-13 所有者已执行：`routines / routine_logs / projects / project_steps` 四张表 + RLS + 授权 + `gacha_records.source` 增加 `project` + `project_steps.depth`，并按决定清空旧 `tasks / task_steps` |
| 高 | **AI 云函数更新（去模板化版）** | 需要所有者重新打开 Edge Functions → `wbs-suggest` → 全选替换为 `supabase/functions/wbs-suggest/index.ts` 全文 → Deploy（密钥 `DEEPSEEK_API_KEY` 不用重填）。这一版把模型改成 `deepseek-flash`、不再写死三段式，并会在阶段名太模板化时自动重试一次。部署后请用「毕业设计」和「六级」各测一次，两套阶段名应明显不同；若按钮下方出现「已用本地拆解兜底」，说明云端仍在报错（多为旧模型名或函数没部署成功） |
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
| 打卡进度条 | 满值 = 当月总天数；节点上直接显示天数 7/14/21/28 与满勤天数，**悬停才显示奖励说明**（连续签到 N 天 → 随机盲卡；满勤 → 随机盲袋），条下不放文字。节点判定用当月累计打卡天数；达到节点自动发放随机盲卡 / 满勤盲袋到「我的 · 待拆」（2026-12-18 起，`checkin_month_rewards` 去重）。2 月 28 天时只留满勤节点 |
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
| WBS 结构 | 三层固定为 阶段（`depth 0`）→ 任务（`1`）→ 子任务（`2`）；只有子任务可勾选、每勾一个 +1 元气；任务与阶段由子任务自动打勾（不发元气）；不生成「验收/交付物」行（交付物留到后续高级设置）；第二层没有子任务时显示「需要子任务」，不能提交或结算；详情可在任意阶段加任务、任意任务加子任务，删除任务会连带删除其子任务 |
| WBS 拆解 | 「小元帮我拆」把**项目名 + 描述**一起发给 AI；AI 返回 JSON 后只做一次前端状态预览，点「一键同步」不再请求；AI 判断拆不了时弹「小元这次拆不动」并让用户改 prompt 重试；网络/超时/格式错误才回退本地模板（界面会注明「已用本地拆解兜底」） |
| 新建面板视觉 | 奖励掉落预告卡（发光图标 + 完成并提交成果，带走它！）、书签式时长标签（选中顶部贴一条斜胶带）、名称/描述/日期用下划线输入、卡片底微弱纸张纹理；底部按钮「取消 / 立下目标契约」 |
| AI 拆解边界 | 只用于「新建项目时的 WBS 拆解」：项目名 + prompt 进、JSON 出，前端暂存预览，点「一键同步」不再请求；云函数校验登录 + prompt 限 500 字 + `max_tokens: 1600`，**必须带 `thinking: { type: 'disabled' }`**（deepseek-flash 默认开思考模式，思维链会挤占输出额度导致 JSON 截断），模型首选 `deepseek-flash`（旧的 `deepseek-chat` 已于 2026-07-24 下线，**不要再写回去**），若上游报 400 且提到 model 则自动换 `deepseek-v4-pro` 重试一次；提示词不规定固定三阶段弧线，按领域自有节点分 2~4 个阶段，阶段名出现两个以上通用词（收集资料/出第一版/修改交付等）会自动纠正重试一次；单次约 1 分钱、重试翻倍；密钥只存 Supabase Secrets（`DEEPSEEK_API_KEY`），不进前端；网络失败/超时 25 秒才回退本地引擎，AI 明确说拆不了则以弹窗告知；上游失败时把状态码（401 密钥无效 / 402 余额不足 / 429 限流 / 400 模型）原样带回前端提示 |
| 新建面板边界 | 只负责 AI 拆解，不提供手动加/改/删子任务（要改去项目详情，或回去改 prompt 重新拆）；必须先同步一次 AI 结果才能立契约；同步后按钮变「已同步」并置灰，重拆会清空已同步清单 |
| 截止日期上限 | 按所选时长封顶：周 +7 天、月 +30 天、长期 +90 天；切换时长自动把日期设为该上限，手选超限自动回落到上限，日期框带 `max`；奖励档位仍按「截止日期 − 当天」实际天数计算 |
| 项目详情层级 | 父级不用勾选框、也不用虚线框，改用展开/收缩箭头（阶段、任务各自独立开合，默认全展开）；父级下子任务全完成后名称自动加删除线（显示判定同时兼容库里的 `done` 标记）；详情不写打勾规则、结算流程等说明文字 |
| 打卡页左栏 | 只保留日期头、打卡按钮、当天记录、「今日待办」与连续打卡小结；「今日待办」与待办页同口径（未完成的习惯/一次性日常 + 进行中的项目），只读列出、点击去待办页完成；不放「最近获得」和任何件数统计 |
| 盲盒图标 | 三种掉落图标统一用 `public/美术/图标/` 下的实拍图（盲卡/盲袋/盲盒各一张），由 `BoxIcon` 组件按类型渲染、`object-contain` 保比例，尺寸由调用处传 `size`（列表 16px、结算 18px、新建奖励卡 64px）；图片必须是**透明背景**（摄影灰底已抠掉、投影也去掉，只留 1～2px 羽化边），否则奶油色框里会看到白边；成品为 320px 调色板 PNG，原图存 `.tmp/源图/图标/` |
| 日常数据 | 新表 `routines`（名称 + 习惯开关）与 `routine_logs`（`routine_id + day` 唯一，带 `energy_awarded`）；旧的 `tasks` / `task_steps` 数据已按所有者决定清空，代码不再读写旧看板数据 |
| 收藏页位置 | 取代原 `/collection`（图鉴），导航「收藏」放在「待办」与「我的」之间；盲盒、图鉴、小屋三页及 `/gacha` `/hut` 路由已删除，不保留跳转 |
| 收藏展室 | 三个 Tab：卡牌展室 / 徽章展室 / 手办展室；右上角显示收藏等级 + 该等级进度条；每个展室顶部显示该系列收集进度（如「元气假日系列 2/5」） |
| 收藏等级 | 展品总数（卡牌去重 + 徽章 + 手办）每满 5 件升一级，Lv.1 起步，等级名统一「元气收藏家」；进度条显示本级进度，并写「已收 N 件 · 再收 M 件升到 Lv.N+1」 |
| 卡牌清单 | 三系列共 22 张：好运占卜 5（世界 / 魔术师 / 太阳 / 星星 / 月亮）、小元新世纪 5（万象交界 / 崩坏降临 / 弑神之矛 / 真理矩阵 / 破晓之剑）、星座指南 12（白羊 ~ 双鱼）；图片在 `public/美术/卡面/<系列>/<卡名>.webp`，`cards.js` 的 `SERIES.folder` 必须与文件夹同名；第二张原名「占卜师」，所有者把画稿另存为 `魔术师.webp` 后卡名同步改为「魔术师」（`id` 仍是 `fortune-02`，不影响已有记录） |
| 稀有度（暂定） | 22 张先统一按「普通」处理、抽取概率均等；分档等所有者定好再改 `cards.js`；`gacha.js` 加了「稀有档为空就回退全部卡」的保护，避免抽到空池报错 |
| 收藏占位数据 | 徽章 5 枚「学习进行中」（刷题达人 / 早八挣扎 / 期末必胜 / 考神附体 / 阅读时光，图在 `public/美术/徽章/学习进行中/`）；手办 5 款仍无美术图，是虚线人形占位；徽章与手办都还没有获得记录，靠 `src/data/collection.js` 里的 `PREVIEW_ALL_OWNED` 临时全部显示为已获得，接真实数据时把这个开关改 false |
| 美术压缩 | 卡面压到 900×1200 画布、徽章 **720×720**（保持比例、透明补边），输出 webp；原图备份在 `.tmp/源图/卡面`、`.tmp/源图/徽章`（不入库），总量 83MB → 约 4MB |
| 展品放大 | 点已获得的卡面 / 徽章弹出居中大图，保留倾斜与高光；高光两层（跟鼠标走的光斑 + 斜向扫过的反光）都装在**与图片等大的遮罩容器**里（`mask-size: 100% 100%`），光只落在画面本身，不会在图外露出白色方块 / 白色圆形；**徽章按「圆牌」调**：倾斜幅度 16°（卡面仍是 9°）、`translateZ(26px)` 抬到画面前方、投影按鼠标偏离中心量反向平移（`--shift-x/y`）、圆盘内再叠一层左上受光 + 边缘压暗，过渡 100ms；点 ×、点空白、Esc 都能关；打开时锁滚动并写 `--lock-gutter`；未获得的展品不可点；手办接美术后要不要一起支持放大，等所有者定 |
| 手办放大（伪 3D） | 手办没有真 3D 模型，用**三帧伪 3D**：`美术/手办/<系列>/<手办名>/{正面,侧面,背面}.webp`，三张必须同画布尺寸（现为 293×537）、脚底同一基线、上半身重心对齐，抠图要去掉白底与地面阴影；交互 = 左右拖动转 360°（1.1°/px）→ 每 120° 一份，最后 30° 交叉淡入 → 松手惯性 → 吸附到最近档位；双击回正面，←/→ 每次一档；地面投影固定在台上不跟着转；除了这三张，不要再往这个目录塞别的角度（多一张就换不回来了） |
| 收藏展室视觉 | 展室底是 CSS 织的绒布（`.showcase-velvet`）、展示台是木纹圆盘（`.showcase-desk`），不占美术资源；卡牌未获得为灰卡背（☀ + 攒攒元气），已获得悬停做 rotateX/rotateY 伪 3D 与高光扫过；徽章未获得为灰色线稿，已获得为金属渐变 + 反光扫过；手办未获得是完整盲盒 + 「？」，已获得是盒身截短 + 盒口暗影 + 手办站在盒口，悬停整组左右摆 |
| 开盒入口 | 盲盒页删除后暂时没有入口（元气与稀有券暂时花不出去），等所有者后续安排，不自行加按钮 |

---

## 六、已知风险

- **跨境上传不可用**：Cloudflare 控制台能打开，但上传构建文件长期卡住，换热点无效；今后不要再建议往 Cloudflare 传包。
- **EdgeOne 默认域名已实测 401**：免费版「含中国大陆」区域只给 3 小时 `eo_token` 预览链接，「不含中国大陆」则国内直接 401；加速区域创建后不可改。想长期可用只能自购域名 + ICP 备案。不要再往这条线投入。
- **GitHub Pages 必须公开仓库**：免费版不支持私有仓库；仓库已确认无密钥，公开后可访问线上网址。`gh-pages` 分支只放构建产物，源码仍在 `main`。
- **GitHub Pages 深链接**：靠构建时生成的 `404.html` 兜底，`npm run build:pages` 会自动做，勿手动删。
- 中文路径 `d:\元气`：目前正常。
- 构建产物约 510KB（supabase-js 体积），演示无影响。
- 客户端多表写入非原子：集中式 `api.js` 并行写入 + 失败提示兜底；界面改为乐观更新，失败会回退并提示。
- 无自动化 UI 测试，页面验证依赖手动清单。

---

## 七、文件清单

```
元气/
├─ CONSTITUTION.md  PROJECT_STATE.md  README.md
├─ .env.example  .env.local（不入库）  .gitignore
├─ index.html  preview-snapshot.html（快照入口页）  vite.config.js  vite.snapshot.config.js（快照独立构建配置）  package.json
├─ public/_redirects
├─ public/preview/  冻结的只读预览静态快照（index.html + assets/，不随主站更新，只有手动 build:preview-snapshot 才重写）
├─ public/美术/  卡面/<系列>/<卡名>.webp、徽章/<系列>/<徽章名>.webp、背景/（今日.jpg 是封面，打卡/待办/收藏/我的.jpg 是各页背景）、图标/（图片用中文文件名，放进去自动生效）
├─ scripts/deploy-pages.mjs  一键发布（npm run deploy:pages）
├─ scripts/build-preview-snapshot.mjs  手动冻结/重建预览快照（npm run build:preview-snapshot，日常部署不会自动调用）
├─ supabase/schema.sql   全库结构与 RLS（可重复执行；2026-12-18 新增 checkin_month_rewards 月度签到奖励表，需重跑一次）
├─ supabase/membership-perks.sql   会员补签 + 彩票刷新 + day_checkins 权限收紧增量脚本（2026-12-24，需执行一次，已同步进 schema.sql 第 16 节）
├─ supabase/canvas.sql   画布四张表 + RLS + 授权（独立执行，可重复执行）
├─ supabase/functions/wbs-suggest/index.ts   AI 拆 WBS 云函数（Dashboard 里粘贴部署）
├─ .tmp/  git-setup.exe、zanzan.zip、pages-deploy（均不入库）
└─ src/
   ├─ main.jsx  previewSnapshot.jsx（快照独立入口，HashRouter）  App.jsx  index.css
   ├─ components/ NavBar  MonthlyMeter  RoutineModal  RoutineRow  ProjectModal  ProjectCard  ProjectDetail  SettlementModal  ConfirmDialog  CardFace  BoxIcon  Toast  CheckinCalendar  CheckinModal  ShowroomCard  BadgeSlot  FigureStage（GachaModal / TaskCard / TaskRow / TaskDrawer / TaskNote / TaskDetail 已于 2026-12-18 删除）
   ├─ context/AuthContext.jsx  PreviewContext.jsx（只读预览拦截与注册提示弹窗）
   ├─ data/cards.js  data/collection.js（收藏展室占位清单）
   ├─ lib/ supabase.js  api.js  assets.js  constants.js  gacha.js  stats.js  checkin.js  dates.js  image.js  wbs.js  board.js（仅剩 dueLabel / isOverdue 日期展示工具）  preview.js（预览态存储与 gate）  previewData.js（只读演示数据）
   ├─ canvas/ shared constants state linkage render data drawer events menus keyboard bindings engine storage shell（画布引擎，仅访问画布自己的表）+ canvas.css
   └─ pages/ Login  Today（封面）  Todo（打卡 + 旧待办列表）  Goals（待办）  Showroom（收藏）  Explore（探索）  Canvas（画布）  Stats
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
