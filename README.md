# 攒攒元气

面向大学生的个人目标激励 Web 应用：每天打卡、养日常事务、拆解并推进项目，完成后攒元气；元气可在收藏页「店铺」兑换盲卡 / 盲袋 / 盲盒，项目结算与月度签到也会送盲盒，拆开后收进自己的「收藏」展室。另有探索手账本、买断制「元气守护者」会员与自由生活画布。

课程期末考核作品，预算 0 元。

## 技术栈

- 前端：React 19 + Vite 8 + Tailwind CSS 4（`@tailwindcss/vite`，无额外配置文件）
- 路由：react-router-dom 7
- 后端：Supabase 免费版（Auth + Postgres + RLS + Edge Functions）
- 部署：GitHub Pages（https://redaiyuhaifeng.github.io/zanzanyuanqi/）
- 仓库：GitHub

## 本地运行

```bash
npm install
npm run dev
```

打开 http://localhost:5173 。生产构建：`npm run build`，产物在 `dist/`。部署到 GitHub Pages 用 `npm run build:pages`（base 自动切到 `/zanzanyuanqi/` 并生成 `404.html` 兜底深链接）；一条命令构建并发布用 `npm run deploy:pages`。

## 环境变量

复制 `.env.example` 为 `.env.local`，填入 Supabase 项目的 URL 与 anon public key：

```
VITE_SUPABASE_URL=你的项目地址
VITE_SUPABASE_ANON_KEY=你的 anon public key
```

> `service_role` key 绝不能出现在前端代码或仓库中。云函数密钥（如 `DEEPSEEK_API_KEY`）放在 Supabase Edge Functions 的 Secrets 里。

## 美术资源

所有图片放在 `public/美术/` 下，**文件名用中文**，放进去就生效，不用改代码。

```
public/美术/
├─ 卡面/<系列>/<卡名>.webp      盲盒卡面，系列名见 cards.js 的 SERIES.folder
├─ 徽章/<系列>/<徽章名>.webp    收藏徽章，系列名见 collection.js 的 BADGE_SERIES.folder
├─ 手办/<系列>/<手办名>/spin-00.webp … spin-47.webp   手办 48 帧转台（同一画布、同一脚底基线）
├─ 背景/                        今日.jpg 为封面背景；内页.jpg 为其余页面共用背景
└─ 图标/                        界面图标
```

- 支持 `.webp` / `.png` / `.jpg` / `.jpeg`（**扩展名用小写**），按这个顺序自动尝试，命中即用。
- 卡面图缺失时展示卡名文字，不会报错、不会白块。
- 卡面统一压成 900×1200 的 3:4 画布、徽章压成 720×720，保持比例与透明底（原图备份在 `.tmp/源图/`，不入库）。

### 现在的卡牌与徽章

卡面三系列共 22 张：

- 好运占卜：`世界`、`魔术师`、`太阳`、`星星`、`月亮`
- 小元新世纪：`万象交界`、`崩坏降临`、`弑神之矛`、`真理矩阵`、`破晓之剑`
- 星座指南：`白羊座`、`金牛座`、`双子座`、`巨蟹座`、`狮子座`、`处女座`、`天秤座`、`天蝎座`、`射手座`、`魔羯座`、`水瓶座`、`双鱼座`

徽章「学习进行中」5 枚：`刷题达人`、`早八挣扎`、`期末必胜`、`考神附体`、`阅读时光`

手办「元气假日系列」4 款：`夏日海滩`、`森林野营`、`元气音乐节`、`周末影院`，每款 48 帧转台图。点开后可左右拖动 360° 旋转。

> 文件名要和卡名/徽章名/手办名一字不差（含标点），再加上小写扩展名。

### 放完图怎么上线

```bash
npm run deploy:pages
```

会自动打包并推送到 `gh-pages`，约 1 分钟后刷新线上网址即可看到。

## 目录

```
src/
├─ pages/      今日 / 打卡 / 待办 / 收藏 / 探索 / 画布 / 我的 / 登录 / 管理后台
├─ components/ NavBar 与各模块组件
├─ lib/        Supabase 客户端、常量、数据访问、缓存与预加载、抽卡与统计、会员规则、预览快照辅助
├─ data/       卡牌、徽章、手办与探索规则配置（静态资源，不入库）
├─ canvas/     自由生活画布引擎（独立模块，数据存画布自己的四张表）
└─ context/    登录状态、只读预览状态
supabase/
├─ schema.sql           主站建表、RLS 与函数脚本（在 Supabase SQL Editor 执行）
├─ canvas.sql           画布四表与会员读写策略
└─ functions/           Edge Functions：wbs-suggest、admin-users
```

> 登录页「先看看页面」跳转到独立的只读预览快照 `public/preview/`：浏览页面与演示数据，所有写操作被拦截并提示注册，不读写 Supabase 业务数据。
> 预览固定为 2026-12-18 版本的静态快照，不随主站后续版本更新；日常 `npm run build` / `deploy:pages` 只原样复制，不会重建。只有明确要更新预览时才手动运行 `npm run build:preview-snapshot`。

## 进度

见 `PROJECT_STATE.md`。
