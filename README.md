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

## 目录

```
src/
├─ pages/      今日 / 目标 / 盲盒 / 图鉴 / 小屋 / 我的 / 登录
├─ components/ NavBar 等通用组件
├─ lib/        Supabase 客户端、常量、数据访问、抽卡与统计
├─ data/       卡牌配置（静态资源，不入库）
└─ context/    登录状态
supabase/      建表与 RLS 脚本（在 Supabase SQL Editor 执行）
```

## 进度

见 `PROJECT_STATE.md`。
