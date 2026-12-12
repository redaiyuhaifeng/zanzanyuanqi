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

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/zanzanyuanqi/' : '/',
  plugins: [react(), tailwindcss(), ...(mode === 'pages' ? [spaFallback()] : [])],
}))
