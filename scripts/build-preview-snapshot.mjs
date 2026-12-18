// 将当前版本的预览页面构建成固定静态快照，写入 public/preview/。
// 只在本轮冻结预览版本时手动执行：npm run build:preview-snapshot
// 之后的日常 build / deploy 只复制 public/preview/，不会随主站更新而重建。
import { cpSync, existsSync, mkdirSync, readdirSync, rmdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tmp = resolve(root, '.tmp/preview-snapshot-dist')
const out = resolve(root, 'public/preview')

console.log('1/3 构建冻结预览快照…')
await build({ configFile: resolve(root, 'vite.snapshot.config.js') })

// 逐个文件清理（与 deploy-pages 一致），避免整目录删除在部分环境被拦截
function clearDir(dir) {
  for (const name of readdirSync(dir)) {
    const target = join(dir, name)
    if (statSync(target).isDirectory()) {
      clearDir(target)
      try {
        rmdirSync(target)
      } catch {
        // 目录删不掉留空目录即可
      }
    } else {
      rmSync(target, { force: true })
    }
  }
}

console.log('2/3 写入 public/preview…')
if (existsSync(out)) clearDir(out)
mkdirSync(resolve(out, 'assets'), { recursive: true })
cpSync(resolve(tmp, 'assets'), resolve(out, 'assets'), { recursive: true })
cpSync(resolve(tmp, 'preview-snapshot.html'), resolve(out, 'index.html'))

// 快照自带当前版本用到的美术资源，不依赖主站后续是否更换/删除图片
const artSrc = resolve(root, 'public/美术')
const artDest = resolve(out, '美术')
const artFiles = [
  '背景/今日.jpg',
  '背景/打卡.jpg',
  '背景/待办.jpg',
  '背景/收藏.jpg',
  '背景/我的.jpg',
  '卡面/好运占卜/世界.webp',
  '卡面/好运占卜/太阳.webp',
  '徽章/学习进行中/刷题达人.webp',
  '图标/盲卡.png',
  '图标/盲袋.png',
  '图标/盲盒.png',
]
for (const file of artFiles) {
  const target = resolve(artDest, file)
  mkdirSync(dirname(target), { recursive: true })
  cpSync(resolve(artSrc, file), target)
}
cpSync(
  resolve(artSrc, '手办/元气假日系列/夏日海滩'),
  resolve(artDest, '手办/元气假日系列/夏日海滩'),
  { recursive: true },
)

console.log('3/3 完成：public/preview/ 已固定为当前版本预览，后续主站更新不会改动它。')
