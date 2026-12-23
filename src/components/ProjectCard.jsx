import { durationOf, projectRewardOf } from '../lib/constants'
import { dueLabel } from '../lib/board'
import { daysUntil } from '../lib/dates'
import { projectProgressOf } from '../lib/wbs'

const ONE_HOUR_MS = 60 * 60 * 1000

export default function ProjectCard({ project, steps, rewardAmount = 0, onOpen }) {
  const progress = projectProgressOf(project, steps)
  const { total, doneCount, percent, allDone } = progress
  const duration = durationOf(project.duration)
  const reward = projectRewardOf(project.duration)
  const left = daysUntil(project.due_date)
  const finished = project.status === 'done'
  const overdue = left !== null && left < 0 && !finished
  const ageOk =
    !project.created_at ||
    Date.now() - new Date(project.created_at).getTime() >= ONE_HOUR_MS
  const phaseLabel = progress.currentPhase || project.current_phase || ''

  return (
    <button
      type="button"
      data-preview-allow
      onClick={() => onOpen?.(project)}
      className={`relative w-full overflow-hidden rounded-[20px] p-4 text-left ring-1 transition ${
        finished
          ? 'bg-[#f7efe2]/85 ring-[#eee0ce]'
          : 'bg-[#fffdf7] ring-[#f0e3d6] shadow-[0_18px_30px_-26px_rgba(122,106,96,0.8)] hover:ring-sun/50'
      }`}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-1.5 ${finished ? 'bg-mint/40' : 'bg-sun/35'}`}
      />

      <div className="flex items-start gap-3 pl-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`truncate text-[17px] font-semibold ${
                finished ? 'text-ink-soft' : 'text-ink'
              }`}
            >
              {project.name}
            </h3>
            {finished ? (
              <span className="inline-flex shrink-0 items-center rounded-full bg-mint/15 px-2.5 py-0.5 text-xs font-medium text-[#3f7d63]">
                已结算{rewardAmount > 0 ? ` · +${rewardAmount} 元气` : ''}
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center rounded-full bg-berry/8 px-2 py-0.5 text-xs text-berry">
                结算奖 +{reward} 元气
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span>{duration.label}</span>
            {phaseLabel && !finished && <span>当前阶段：{phaseLabel}</span>}
            <span>📅 {dueLabel(project.due_date)}</span>
            {!finished && (
              <span className={overdue ? 'text-berry' : ''}>
                {overdue ? `超期 ${Math.abs(left)} 天` : left === 0 ? '今天截止' : `还剩 ${left} 天`}
              </span>
            )}
          </div>
        </div>

        <span aria-hidden className="mt-1 shrink-0 text-lg text-ink-soft">
          ›
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 pl-2">
        <span className="shrink-0 text-sm text-ink-soft">
          {total ? `${doneCount}/${total} 项任务` : '还没拆任务'}
        </span>
        <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#efe1cf]">
          <span
            className={`block h-full rounded-full transition-[width] duration-300 ${
              finished ? 'bg-mint' : 'bg-sun'
            }`}
            style={{ width: `${percent}%` }}
          />
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-2 text-xs">
        {finished ? (
          <span className="text-ink-soft">交付物已归档，点进查看</span>
        ) : (
          <>
            <span className="rounded-full bg-cream px-2.5 py-1 text-ink-soft">
              交付物：待提交（20字总结或文件）
            </span>
            {allDone ? (
              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  ageOk
                    ? 'bg-sun-soft text-[#a3611c]'
                    : 'bg-[#efe1cf]/70 text-ink-soft'
                }`}
              >
                {ageOk ? `任务已 100% · 可结算领 +${reward}` : '任务已 100% · 创建满 1 小时可结算'}
              </span>
            ) : (
              <span className="text-ink-soft">全部勾完后可提交交付物结算</span>
            )}
          </>
        )}
      </div>

      {finished && project.proof_note && (
        <p className="mt-2.5 line-clamp-2 pl-2 text-sm leading-relaxed text-ink-soft">
          成果：{project.proof_note}
        </p>
      )}
    </button>
  )
}
