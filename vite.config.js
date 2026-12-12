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

// 封面背景是整页第一眼看到的东西：在 HTML 解析阶段就用 preload 抢跑，
// 不必等 JS 执行、React 挂载后才开始下载
function preloadCoverArt() {
  let base = '/'
  return {
    name: 'preload-cover-art',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    transformIndexHtml() {
      return [
        {
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'image',
            href: `${base}美术/背景/今日.jpg`,
            fetchpriority: 'high',
          },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/zanzanyuanqi/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    preloadCoverArt(),
    ...(mode === 'pages' ? [spaFallback()] : []),
  ],
}))
