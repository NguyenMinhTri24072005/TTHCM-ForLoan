import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Lightbulb, Zap } from 'lucide-react'
import { Badge, Button } from './ui.jsx'
import { CHAPTER_TITLES, TYPE_LABELS, shuffledOptions } from '../lib/questions.js'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * Một câu hỏi trắc nghiệm kiểu thẻ lật.
 * - Mỗi lần mở (component được mount với key mới) 4 đáp án được xáo trộn bằng Fisher–Yates.
 * - Chọn đáp án -> tô xanh/đỏ ngay + tự mở phần giải thích & mẹo nhớ.
 * - Phím 1–4 chọn đáp án; Enter/Space sang câu tiếp.
 * `previous`: nếu câu này đã được ghi nhận trước khi tải lại trang, hiện luôn đáp án đúng (không ghi nhận lần nữa).
 */
export default function QuestionCard({ q, previous, onAnswer, onNext, nextLabel = 'Câu tiếp', footerHint }) {
  const [opts] = useState(() => shuffledOptions(q))
  const [picked, setPicked] = useState(previous === undefined ? null : -1)
  const nextRef = useRef(null)
  const revealRef = useRef(null)
  const answered = picked !== null

  const choose = useCallback(
    (i) => {
      if (picked !== null) return
      setPicked(i)
      onAnswer(opts[i].correct)
    },
    [picked, opts, onAnswer],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target
      if (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]')) return
      if (!answered && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        choose(Number(e.key) - 1)
      } else if (answered && (e.key === 'Enter' || e.key === ' ')) {
        if (t instanceof Element && t.closest('button, a')) return // để nút đang focus tự xử lý
        e.preventDefault()
        onNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, choose, onNext])

  useEffect(() => {
    if (!answered) return
    nextRef.current?.focus({ preventScroll: true })
    revealRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [answered])

  const wasCorrect = picked !== null && picked >= 0 ? opts[picked].correct : previous

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {q.chapter && <Badge tone="teal">Chương {q.chapter}</Badge>}
        <Badge tone={q.type === 'number' || q.type === 'timeline' ? 'amber' : q.type === 'past' ? 'indigo' : 'slate'}>
          {TYPE_LABELS[q.type]}
        </Badge>
        {q.chapter && <span className="hidden truncate text-xs text-slate-500 sm:inline dark:text-slate-400">{CHAPTER_TITLES[q.chapter]}</span>}
      </div>

      <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-slate-50">{q.question}</h2>

      <div className="space-y-2.5" role="group" aria-label="Các đáp án">
        {opts.map((o, i) => {
          const isPicked = picked === i
          let style =
            'border-slate-300 bg-white hover:border-teal-500 hover:bg-teal-50/60 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-teal-400 dark:hover:bg-slate-700/70'
          if (answered) {
            if (o.correct)
              style =
                'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/15 dark:text-emerald-100'
            else if (isPicked)
              style = 'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/15 dark:text-rose-100'
            else style = 'border-slate-200 bg-white opacity-60 dark:border-slate-700/60 dark:bg-slate-800/50'
          }
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => choose(i)}
              aria-label={`Đáp án ${LETTERS[i]}: ${o.text}`}
              className={`flex min-h-14 w-full items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-left text-[15px] leading-snug transition-colors disabled:cursor-default ${style}`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  answered && o.correct
                    ? 'bg-emerald-500 text-white'
                    : answered && isPicked
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {LETTERS[i]}
              </span>
              <span className="flex-1">{o.text}</span>
              {!answered && <kbd className="mt-0.5 hidden rounded border border-slate-300 px-1.5 text-xs text-slate-400 sm:block dark:border-slate-600">{i + 1}</kbd>}
            </button>
          )
        })}
      </div>

      {answered && (
        <div
          ref={revealRef}
          className="animate-reveal space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/80"
          style={{ transformOrigin: 'top center' }}
        >
          <p className={`text-sm font-bold ${wasCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {picked === -1 ? (wasCorrect ? 'Bạn đã trả lời đúng câu này.' : 'Bạn đã trả lời sai câu này.') : wasCorrect ? 'Chính xác!' : 'Chưa đúng'}
          </p>
          {q.explanation && (
            <div className="flex gap-2.5 text-sm leading-relaxed">
              <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">Giải thích</div>
                <p className="text-slate-700 dark:text-slate-300">{q.explanation}</p>
              </div>
            </div>
          )}
          {q.tip && (
            <div className="flex gap-2.5 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed dark:bg-amber-500/10">
              <Zap size={18} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
              <div>
                <div className="font-semibold text-amber-900 dark:text-amber-300">Mẹo nhớ</div>
                <p className="text-amber-950 dark:text-amber-100/90">{q.tip}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
          {answered ? 'Enter / Space: câu tiếp' : footerHint ?? 'Phím 1–4: chọn đáp án'}
        </span>
        <Button ref={nextRef} onClick={onNext} disabled={!answered} className="ml-auto w-full sm:w-auto">
          {nextLabel} <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  )
}
