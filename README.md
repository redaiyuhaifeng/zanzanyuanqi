# 攒攒元气

面向大学生的个人目标激励 Web 应用：把大目标拆成小事件，完成轻事件攒元气、完成重事件立即开盲盒，用图鉴记录攒下的每个瞬间。

课程期末考核作品，预算 0 元。

## 技术栈

- 前端：React 19 + Vite 8 + Tailwind CSS 4（`@tailwindcss/vite`，无额外配置文件）
- 路由：react-router-dom 7
- 后端：Supabase 免费版（Auth + Postgres + RLS）
- 部署：GitHub Pages（https://redaiyuhaifeng.github.io/zanzanyuanqi/）
- 仓库：GitHub

## 本地运行

```bash
npm install
npm run dev
```

打开 http://localhost:5173 。生产构建：`npm run build`，产物在 `dist/`。部署到 GitHub Pages 用 `npm run build:pages`（base 自动切到 `/zanzanyuanqi/` 并生成 `404.html` 兜底深链接）。

## 环境变量

复制 `.env.example` 为 `.env.local`，填入 Supabase 项目的 URL 与 anon public key：

```
VITE_SUPABASE_URL=你的项目地址
VITE_SUPABASE_ANON_KEY=你的 anon public key
```

> `service_role` key 绝不能出现在前端代码或仓库中。

## 美术资源

所有图片放在 `public/美术/` 下，**文件名用中文**，放进去就生效，不用改代码。

```
public/美术/
├─ 卡面/    盲盒卡面，文件名 = cards.js 里的卡名，如「第七排靠窗.png」
├─ 背景/    页面背景，今日页封面用「今日.jpg」
├─ 图标/    界面图标
└─ 小屋/    元气小屋装饰
```

- 支持 `.png` / `.webp` / `.jpg` / `.jpeg`（**扩展名用小写**），按这个顺序自动尝试，命中即用。
- 卡面没有图时自动回退「渐变 + emoji」，不会报错、不会白块。
- 未获得的卡不显示原图，保持盲盒惊喜，只显示 ❔。
- 想用留白的图标式素材，在 `cards.js` 对应的卡里加 `artFit: 'contain'`（默认 `cover` 铺满整张卡）。

### 20 张卡对应的文件名

自习室：`第七排靠窗`、`续杯的咖啡`、`写满的便签`、`十一点的台灯`、`循环的白噪音`、`半冷的茶`、`突然读懂`、`整本笔记`、`通宵后的清晨`、`满绩的那天`

生活碎片：`阳台的风`、`食堂三楼`、`骑过操场`、`周五的电影`、`晒到的太阳`、`晾好的袜子`、`弹对的和弦`、`剥好的橘子`、`早睡的那一夜`、`被记住的瞬间`

> 文件名要和卡名一字不差（含标点），再加上小写扩展名。

### 放完图怎么上线

```bash
npm run deploy:pages
```

会自动打包并推送到 `gh-pages`，约 1 分钟后刷新线上网址即可看到。

## 目录

```
src/
├─ pages/      今日 / 待办 / 目标 / 盲盒 / 图鉴 / 小屋 / 我的 / 登录
├─ components/ NavBar 等通用组件
├─ lib/        Supabase 客户端、常量、数据访问、抽卡与统计
├─ data/       卡牌配置（静态资源，不入库）
└─ context/    登录状态
supabase/      建表与 RLS 脚本（在 Supabase SQL Editor 执行）
```

## 进度

见 `PROJECT_STATE.md`。
