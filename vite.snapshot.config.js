import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const root = fileURLToPath(new URL('.', import.meta.url))

// 只读预览快照的独立构建配置：只在需要人为冻结新预览版本时手动运行
// npm run build:preview-snapshot；日常 build / deploy 不会重建它。
export default defineConfig({
  base: './',
  publicDir: false,
  define: { __PREVIEW_SNAPSHOT__: 'true' },
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '.tmp/preview-snapshot-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(root, 'preview-snapshot.html'),
    },
  },
})
