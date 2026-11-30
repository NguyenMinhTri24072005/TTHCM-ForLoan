import { useEffect, useRef } from 'react'
import { ChevronDown, LayoutGrid } from 'lucide-react'

const STATUS_STYLE = {
  correct: 'bg-emerald-500 text-white dark:bg-emerald-500/90 dark:text-slate-950',
  wrong: 'bg-rose-500 text-white dark:bg-rose-500/90 dark:text-slate-950',
  answered: 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950',
  blank: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
}
const STATUS_LABEL = { correct: 'đúng', wrong: 'sai', answered: 'đã làm', blank: 'chưa làm' }

/**
 * Ma trận câu hỏi đóng/mở được: xem đang ở câu nào, câu nào đã làm, và bấm số để nhảy tới câu bất kỳ.
 * cells = [{ status: 'correct' | 'wrong' | 'answered' | 'blank', flagged?: boolean }]
 * legend = [{ label, className }] ; summary = chuỗi tóm tắt hiện cạnh tiêu đề.
 */
export default function QuestionMatrix({ cells, current, onJump, open, onToggle, summary, legend = [] }) {
  const currentRef = useRef(null)

  useEffect(() => {
    if (open) currentRef.current?.scrollIntoView({ block: 'nearest' })
  }, [open, current])

  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-700/70 dark:bg-slate-800/80">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2.5 text-slate-800 dark:text-slate-200">
          <LayoutGrid size={18} className="shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
          <span className="min-w-0 leading-tight">
            <span className="block whitespace-nowrap text-sm font-semibold">Ma trận câu hỏi</span>
            {summary && <span className="block truncate text-xs font-medium text-slate-500 dark:text-slate-400">{summary}</span>}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {open ? 'Đóng' : 'Mở'}
          <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-slate-200 px-3.5 py-3 dark:border-slate-700">
          <div className="grid max-h-60 grid-cols-8 gap-1.5 overflow-y-auto p-1" role="list">
            {cells.map((c, i) => {
              const isCurrent = i === current
              return (
                <button
                  key={i}
                  ref={isCurrent ? currentRef : undefined}
                  type="button"
                  role="listitem"
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Câu ${i + 1}, ${STATUS_LABEL[c.status]}${c.flagged ? ', đã đánh dấu' : ''}${isCurrent ? ', đang làm' : ''}`}
                  onClick={() => onJump(i)}
                  className={`relative h-9 rounded-lg text-sm font-semibold transition-colors ${STATUS_STYLE[c.status]} ${
                    isCurrent ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-800' : ''
                  }`}
                >
                  {i + 1}
                  {c.flagged && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400" />}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            {legend.map((l) => (
              <span key={l.label} className="flex items-center gap-1.5">
                <span className={`inline-block h-3 w-3 rounded ${l.className}`} />
                {l.label}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded ring-2 ring-indigo-500" />
              đang làm
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
