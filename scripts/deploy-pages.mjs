// 一条命令发布到 GitHub Pages：npm run deploy:pages
// 做的事情：打包（build:pages）→ 把 dist 内容推到 gh-pages 分支 → 平台自动更新线上
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, rmSync, statSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// .gitkeep 只用于让空目录进仓库，不该发布到线上
function stripGitkeep(dir) {
  for (const name of readdirSync(dir)) {
    const target = join(dir, name)
    if (statSync(target).isDirectory()) stripGitkeep(target)
    else if (name === '.gitkeep') unlinkSync(target)
  }
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const work = join(root, '.tmp', 'pages-deploy')
const REMOTE = 'https://github.com/redaiyuhaifeng/zanzanyuanqi.git'

const gitCandidates = ['git', 'C:\\Program Files\\Git\\cmd\\git.exe']
const git = gitCandidates.find((bin) => {
  try {
    execFileSync(bin, ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})

if (!git) {
  console.error('找不到 git。请确认已安装 Git，或把 git.exe 所在目录加入 PATH。')
  process.exit(1)
}

console.log('1/4 打包…')
execFileSync('npm', ['run', 'build:pages'], { cwd: root, stdio: 'inherit', shell: true })

console.log('2/4 准备发布目录…')
rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })
cpSync(join(root, 'dist'), work, { recursive: true })
stripGitkeep(work)

const run = (...args) => execFileSync(git, args, { cwd: work, stdio: 'inherit' })

console.log('3/4 提交…')
run('init', '-q', '-b', 'gh-pages')
run('add', '-A')
run(
  '-c', 'user.name=zanzan-yuanqi',
  '-c', 'user.email=zanzan-yuanqi@users.noreply.github.com',
  'commit', '-q', '-m', `deploy: ${new Date().toLocaleString('zh-CN')}`,
)
run('remote', 'add', 'origin', REMOTE)

console.log('4/4 推送…')
run('push', '-f', 'origin', 'gh-pages')

console.log('\n完成。约 1 分钟后刷新线上网址即可看到更新。')
