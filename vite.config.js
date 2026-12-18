import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages 项目站点挂在 /zanzanyuanqi/ 子路径下，其它平台仍用根路径。
// 打包：npm run build:pages（mode=pages）
function spaFallback() {
  let outDir = 'dist'
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    // GitHub Pages 没有服务端重写，深链接靠 404.html 兜底给前端路由
    closeBundle() {
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
    },
  }
}

// 封面与各页面背景都在 HTML 解析阶段就 preload 抢跑，
// 不必等 JS 执行、React 挂载后才开始下载；切页时直接命中缓存不再闪
function preloadPageArt() {
  let base = '/'
  const backgrounds = [
    { file: '今日.jpg', priority: 'high' },
    { file: '打卡.jpg', priority: 'low' },
    { file: '待办.jpg', priority: 'low' },
    { file: '收藏.jpg', priority: 'low' },
    { file: '我的.jpg', priority: 'low' },
  ]
  return {
    name: 'preload-page-art',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    transformIndexHtml() {
      const href = (segments) =>
        base + '美术/' + segments.map((segment) => encodeURIComponent(segment)).join('/')
      return backgrounds.map(({ file, priority }) => ({
        tag: 'link',
        attrs: {
          rel: 'preload',
          as: 'image',
          href: href(['背景', file]),
          fetchpriority: priority,
        },
        injectTo: 'head-prepend',
      }))
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/zanzanyuanqi/' : '/',
  define: { __PREVIEW_SNAPSHOT__: 'false' },
  plugins: [
    react(),
    tailwindcss(),
    preloadPageArt(),
    ...(mode === 'pages' ? [spaFallback()] : []),
  ],
}))
