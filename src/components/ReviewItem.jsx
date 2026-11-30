import { CheckCircle2, XCircle } from 'lucide-react'
import ExplanationPanel from './ExplanationPanel.jsx'
import { Badge, Card } from './ui.jsx'
import { getQuestion } from '../lib/questions.js'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * Một câu trong màn xem lại: hiện đủ 4 phương án, đáp án đúng, lựa chọn của bạn và phần giải thích.
 * it = { key, options: [4 chuỗi], correctIndex }, picked = chỉ số đã chọn (undefined/null nếu bỏ trống).
 */
export default function ReviewItem({ n, it, picked }) {
  const q = getQuestion(it.key)
  if (!q) return null
  const blank = picked === undefined || picked === null
  const ok = !blank && picked === it.correctIndex
  return (
    <Card className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          {ok ? (
            <CheckCircle2 size={16} className="text-emerald-500" aria-hidden />
          ) : (
            <XCircle size={16} className="text-rose-500" aria-hidden />
          )}
          Câu {n}
        </span>
        {blank ? <Badge>Bỏ trống</Badge> : ok ? <Badge tone="emerald">Đúng</Badge> : <Badge tone="rose">Sai</Badge>}
      </div>
      <p className="font-semibold leading-snug text-slate-900 dark:text-slate-50">{q.question}</p>
      <ul className="space-y-1.5">
        {it.options.map((text, i) => {
          const isCorrect = i === it.correctIndex
          const isPicked = i === picked
          const style = isCorrect
            ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/15 dark:text-emerald-100'
            : isPicked
              ? 'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/15 dark:text-rose-100'
              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
          return (
            <li key={i} className={`flex gap-2 rounded-lg border px-3 py-2 text-sm leading-snug ${style}`}>
              <b className="shrink-0">{LETTERS[i]}.</b>
              <span className="flex-1">{text}</span>
              {isPicked && <span className="shrink-0 text-xs font-semibold">Bạn chọn</span>}
              {isCorrect && !isPicked && <span className="shrink-0 text-xs font-semibold">Đáp án đúng</span>}
            </li>
          )
        })}
      </ul>
      <ExplanationPanel
        q={q}
        className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/40"
      />
    </Card>
  )
}
