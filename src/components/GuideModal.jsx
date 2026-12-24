import { useEffect } from 'react'

const SECTIONS = [
  {
    title: '页面导览',
    items: [
      '今日：封面页，显示日期、问候与当前时间。',
      '打卡：以月历记录每日手账。仅当日可打卡，首次打卡得 1 点元气；当日可修改记录，不重复奖励；会员每月可补签 5 次（不结转次月，补签 +1 元气并计入连续打卡）。当月累计打卡到 7 / 14 / 21 / 28 天各得一张随机盲卡，满当月天数得随机盲袋，自动放入「我的 · 待拆」。',
      '待办：含「今日待办」「日常事务」「我的项目」。日常最多同时保留 10 条，分习惯类与一次性两类；项目最多同时进行 5 个，可从内置模板（四六级、考研，可勾选阶段任务与配套习惯日常）、AI 或空白三种方式创建；模板与空白为「阶段 → 任务」两层，AI 拆解为三层结构。',
      '探索：手账本里可玩九宫格与幸运 7 彩票。九宫格每天 1 次（会员 2 次）；彩票每天 1 张，每张最多刷新 5 次任务，每次 5 元气，会员免费；完成 5 个小任务后刮开奖励区。',
      '收藏：展示已获得的卡牌、徽章与手办，并显示收藏等级及级内进度；点击进度条可查看当前级内积分。右上角「店铺」可用元气购买盲卡、盲袋、盲盒。',
      '画布：元气守护者专属的自由生活画布，可整理节点、连线与自定义类型；未开通期间已保存的数据会一直保留。',
      '我的：可修改用户名，查看累计数据、待拆物品、会员中心与元气旅程；页面右下角「指南」可随时打开本说明。',
    ],
  },
  {
    title: '元气规则',
    items: [
      '每日打卡：当日首次完成手账打卡，+1 元气；元气守护者当天首次打卡额外 +5 元气。',
      '日常事务：每天前 5 个完成的日常各 +1 元气；第 6 个起仅记录完成，不再增加元气。',
      '我的项目：勾选任务不再单独加元气；任务 100% 完成、项目创建满 1 小时并提交交付物（20 字以上总结或一份 5MB 内文件，至少一项）后结算，按体量发元气：周项目 +15、月项目 +25、长期项目 +50。每日项目结算最多 50 元气，每个项目只能结算一次，项目结算不再发盲盒。',
      '探索九宫格：全部打勾完成后 +15 元气，每天 1 次，会员 2 次。',
      '幸运 7 彩票：完成 5 个小任务后刮开奖励区，基础奖励 10 元气，开出的数字里每出现一个 7 或 17，奖励翻一倍。每张彩票最多刷新 5 次任务，每次 5 元气，会员免费。',
      '元气用途：可在收藏页「店铺」购买盲卡（18 点）、盲袋（58 点）、盲盒（128 点），购买后进入「我的 · 待拆」。',
      '统计口径：累计元气仅累计正向获得的元气，不因消费而减少；当前元气为可用余额。',
    ],
  },
  {
    title: '元气守护者',
    items: [
      '买断制会员：一次开通长期有效，不自动过期、不自动续费，也不自动降级。',
      '开通方式：当前由管理员线下手动开通，开通后刷新页面即可生效。',
      '专属权益：解锁自由生活画布；每日首次打卡额外 +5 元气；「小元帮我拆」每天可用 5 次（元气旅人每天 1 次）；每月 5 次补签；九宫格每天 2 次；彩票刷新免费。',
    ],
  },
  {
    title: '收藏积分与等级',
    items: [
      '首次获得：普通卡牌 +10、元气卡牌 +20；普通徽章 +12、元气徽章 +28；手办 +50。',
      '重复获得：同一藏品重复获得时，积分减半（向下取整）。',
      '等级晋升：总积分每满 100 分升 1 级，自 Lv.1 起；每次升级奖励 66 点元气。',
      '待拆物品：在「我的 · 待拆」选择种类与数量拆开，每件独立抽取，结果即时计入收藏与积分。',
    ],
  },
  {
    title: '抽取规则',
    items: [
      '范围：盲卡仅出卡牌，盲袋仅出徽章，盲盒仅出手办。',
      '品质：卡牌与徽章先判定品质，元气品质概率为 1%，普通品质概率为 99%；再于对应品质池中优先抽取尚未拥有的藏品，池内集齐后方可出现重复。',
      '手办：不区分品质，共 4 款，优先抽取尚未拥有的款式，集齐后方可出现重复。',
    ],
  },
]

export default function GuideModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // 锁滚动，并把滚动条宽度写进 --lock-gutter，页面背景层不会跟着缩放
  useEffect(() => {
    if (!open) return undefined

    const gap = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const previousGutter = document.documentElement.style.getPropertyValue('--lock-gutter')

    document.body.style.overflow = 'hidden'
    if (gap > 0) {
      document.body.style.paddingRight = `${gap}px`
      document.documentElement.style.setProperty('--lock-gutter', `${gap}px`)
    }

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      document.documentElement.style.setProperty('--lock-gutter', previousGutter)
    }
  }, [open])

  if (!open) return null

  return (
    <div data-preview-allow className="fixed inset-0 z-[70] grid place-items-center overflow-hidden p-3 sm:p-4">
      <div
        onClick={onClose}
        aria-hidden
        className="absolute inset-0 bg-[#3a2e28]/50 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="使用指南"
        className="relative flex max-h-[88vh] w-[min(94vw,560px)] animate-pop flex-col overflow-hidden rounded-[28px] border border-white/70 bg-[#fffdf7] shadow-[0_30px_60px_-32px_rgba(58,46,40,0.65),0_2px_0_#f0e3d6]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line/80 bg-gradient-to-r from-[#fff4e4] via-[#fffaf3] to-[#fffdf7] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sun-soft text-sun">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[19px] w-[19px]"
                aria-hidden
              >
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
                <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" />
                <path d="M8.5 7.5h7M8.5 11h5" />
              </svg>
            </span>
            <div>
              <h2 className="text-[19px] font-medium leading-tight">使用指南</h2>
              <p className="mt-0.5 text-[11px] text-ink-soft">攒攒元气 · 使用方式与激励规则</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/80 text-lg leading-none text-ink-soft transition-colors hover:bg-[#f6e9da] hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4 sm:px-6">
          {SECTIONS.map((section, sectionIndex) => (
            <section key={section.title}>
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-sun-soft text-[11px] font-semibold tabular-nums text-[#a3611c]">
                  {sectionIndex + 1}
                </span>
                <h3 className="text-sm font-semibold tracking-tight text-ink">{section.title}</h3>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-ink-soft">
                    <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-sun/75" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="border-t border-line/80 bg-white/60 px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-sun py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03]"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  )
}
