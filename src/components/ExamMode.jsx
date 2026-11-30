import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  ListChecks,
  Lightbulb,
  Send,
  Shuffle,
  XCircle,
  Zap,
} from 'lucide-react'
import { Badge, Button, Card, Chip, Modal } from './ui.jsx'
import { EXAM_MINUTES, EXAM_SIZE, buildExamItems, formatScore, getQuestion } from '../lib/questions.js'
import { clearExam, gradeExam, patchExam, startExam, submitExam, useAppState } from '../lib/store.js'

const LETTERS = ['A', 'B', 'C', 'D']

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function fmtDate(ts) {
  return new Date(ts).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function useNow(active) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

export default function ExamMode() {
  const { exam } = useAppState()
  const active = exam.active
  if (active && !active.submittedAt) return <ExamRun session={active} />
  if (active && active.submittedAt) return <ExamResult session={active} />
  return <ExamStart history={exam.history} />
}

// ----------------------------------------------------------------------------- màn hình bắt đầu
function ExamStart({ history }) {
  const begin = (kind) => {
    const now = Date.now()
    startExam({
      id: String(now),
      kind,
      items: buildExamItems(kind),
      answers: {},
      flags: {},
      current: 0,
      startedAt: now,
      durationSec: EXAM_MINUTES * 60,
      endsAt: now + EXAM_MINUTES * 60 * 1000,
    })
  }
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Thi thử đề chuẩn</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {EXAM_SIZE} câu · {EXAM_MINUTES} phút · chấm thang 10. Trạng thái bài thi được lưu, tải lại trang không mất bài.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
            <ListChecks size={20} aria-hidden /> <span className="font-bold">Đề tham khảo</span>
          </div>
          <p className="flex-1 text-sm text-slate-600 dark:text-slate-400">
            Đúng đề thi kết thúc học kỳ 3 (2022–2023) của Bộ môn: 40 câu, thứ tự và đáp án A–D như đề giấy.
          </p>
          <Button onClick={() => begin('past')}>Làm đề tham khảo</Button>
        </Card>
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Shuffle size={20} aria-hidden /> <span className="font-bold">Đề ngẫu nhiên</span>
          </div>
          <p className="flex-1 text-sm text-slate-600 dark:text-slate-400">
            40 câu bốc ngẫu nhiên từ ngân hàng 126 câu, vị trí đáp án được xáo trộn.
          </p>
          <Button variant="secondary" onClick={() => begin('random')}>
            Tạo đề ngẫu nhiên
          </Button>
        </Card>
      </div>

      {history.length > 0 && (
        <Card>
          <div className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-200">Lịch sử thi thử</div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {history.slice(0, 8).map((h) => (
              <li key={h.at} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-slate-600 dark:text-slate-400">
                  {fmtDate(h.at)} · {h.kind === 'past' ? 'Đề tham khảo' : 'Ngẫu nhiên'}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {h.correct}/{h.total} · {fmtClock(h.usedSec)}
                  </span>
                  <Badge tone={h.score >= 5 ? 'emerald' : 'rose'}>{formatScore(h.score)} điểm</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

// ----------------------------------------------------------------------------- đang làm bài
function ExamRun({ session }) {
  const [gridOpen, setGridOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const now = useNow(true)
  const remaining = Math.max(0, Math.round((session.endsAt - now) / 1000))
  const { items, answers, flags, current } = session
  const it = items[current]
  const q = getQuestion(it.key)
  const answeredCount = Object.keys(answers).length

  // hết giờ -> tự nộp bài
  useEffect(() => {
    if (now >= session.endsAt) submitExam()
  }, [now, session.endsAt])

  const select = (i) => {
    const next = { ...answers }
    if (next[current] === i) delete next[current]
    else next[current] = i
    patchExam({ answers: next })
  }
  const go = (n) => patchExam({ current: Math.min(items.length - 1, Math.max(0, n)) })
  const toggleFlag = () => {
    const next = { ...flags }
    if (next[current]) delete next[current]
    else next[current] = true
    patchExam({ flags: next })
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target
      if (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]')) return
      if (['1', '2', '3', '4'].includes(e.key)) {
        const next = { ...session.answers }
        const i = Number(e.key) - 1
        if (next[session.current] === i) delete next[session.current]
        else next[session.current] = i
        patchExam({ answers: next })
      } else if (e.key === 'ArrowRight') {
        patchExam({ current: Math.min(session.items.length - 1, session.current + 1) })
      } else if (e.key === 'ArrowLeft') {
        patchExam({ current: Math.max(0, session.current - 1) })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session])

  const unanswered = items.length - answeredCount
  const flagged = Object.keys(flags).length

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/95 px-4 py-2.5 backdrop-blur dark:border-slate-700/70 dark:bg-slate-900/95">
        <div
          className={`flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums ${
            remaining <= 300 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
          }`}
          role="timer"
          aria-label="Thời gian còn lại"
        >
          <Clock size={18} aria-hidden /> {fmtClock(remaining)}
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Đã làm {answeredCount}/{items.length}
        </span>
        <div className="flex gap-2">
          <Button variant="secondary" className="!min-h-10 !px-3" onClick={() => setGridOpen(true)} aria-label="Mở bảng lưới câu hỏi">
            <LayoutGrid size={16} />
          </Button>
          <Button className="!min-h-10 !px-3" onClick={() => setConfirmOpen(true)}>
            <Send size={15} /> Nộp bài
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Câu {current + 1}/{items.length}
            </span>
            {q.chapter && <Badge tone="teal">Chương {q.chapter}</Badge>}
          </div>
          <button
            type="button"
            onClick={toggleFlag}
            aria-pressed={!!flags[current]}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              flags[current]
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : 'text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-700/60'
            }`}
          >
            <Flag size={14} /> {flags[current] ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
          </button>
        </div>
        <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-slate-50">{q.question}</h2>
        <div className="space-y-2.5" role="group" aria-label="Các đáp án">
          {it.options.map((text, i) => {
            const on = answers[current] === i
            return (
              <button
                key={i}
                type="button"
                onClick={() => select(i)}
                aria-pressed={on}
                className={`flex min-h-14 w-full items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-left text-[15px] leading-snug transition-colors ${
                  on
                    ? 'border-teal-500 bg-teal-50 text-teal-950 dark:border-teal-400/80 dark:bg-teal-500/15 dark:text-teal-50'
                    : 'border-slate-300 bg-white hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-teal-400/70'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                    on ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className="flex-1">{text}</span>
              </button>
            )
          })}
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <Button variant="secondary" onClick={() => go(current - 1)} disabled={current === 0}>
            <ArrowLeft size={16} /> Trước
          </Button>
          <span className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">Phím 1–4 chọn · ← → chuyển câu</span>
          <Button variant="secondary" onClick={() => go(current + 1)} disabled={current === items.length - 1}>
            Sau <ArrowRight size={16} />
          </Button>
        </div>
      </div>

      {gridOpen && (
        <Modal title="Bảng câu hỏi" onClose={() => setGridOpen(false)}>
          <div className="grid grid-cols-8 gap-1.5" role="list">
            {items.map((_, i) => {
              const answered = answers[i] !== undefined
              return (
                <button
                  key={i}
                  type="button"
                  role="listitem"
                  aria-label={`Câu ${i + 1}${answered ? ', đã làm' : ', chưa làm'}${flags[i] ? ', đã đánh dấu' : ''}`}
                  onClick={() => {
                    go(i)
                    setGridOpen(false)
                  }}
                  className={`relative h-9 rounded-lg text-sm font-semibold ${
                    answered
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  } ${i === current ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-800' : ''}`}
                >
                  {i + 1}
                  {flags[i] && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400" />}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>■ đã làm</span>
            <span>□ chưa làm</span>
            <span>● đánh dấu</span>
          </div>
        </Modal>
      )}

      {confirmOpen && (
        <Modal
          title="Nộp bài?"
          onClose={() => setConfirmOpen(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                Làm tiếp
              </Button>
              <Button
                onClick={() => {
                  setConfirmOpen(false)
                  submitExam()
                }}
              >
                Nộp bài
              </Button>
            </>
          }
        >
          <p>
            Bạn đã làm <b>{answeredCount}</b>/{items.length} câu.
            {unanswered > 0 && <> Còn <b className="text-rose-600 dark:text-rose-400">{unanswered}</b> câu chưa làm (tính là sai).</>}
            {flagged > 0 && <> Có {flagged} câu đang đánh dấu.</>} Nộp bài sẽ không sửa được nữa.
          </p>
        </Modal>
      )}
    </div>
  )
}

// ----------------------------------------------------------------------------- kết quả + xem lại
function ExamResult({ session }) {
  const [filter, setFilter] = useState('wrong')
  const g = gradeExam(session)
  const passed = g.score >= 5

  const rows = session.items
    .map((it, i) => ({ it, i, a: session.answers[i] }))
    .filter(({ it, a }) => {
      const state = a === undefined ? 'blank' : a === it.correctIndex ? 'right' : 'wrong'
      if (filter === 'wrong') return state !== 'right'
      if (filter === 'right') return state === 'right'
      return true
    })

  return (
    <div className="space-y-4">
      <Card className="space-y-2 text-center">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          {session.kind === 'past' ? 'Đề tham khảo' : 'Đề ngẫu nhiên'} · thời gian {fmtClock(session.usedSec ?? 0)}
        </div>
        <div className={`text-5xl font-extrabold ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {formatScore(g.score)}
          <span className="text-xl font-bold text-slate-400">/10</span>
        </div>
        <div className="flex justify-center gap-4 text-sm font-medium">
          <span className="text-emerald-600 dark:text-emerald-400">Đúng {g.correct}</span>
          <span className="text-rose-600 dark:text-rose-400">Sai {g.wrong}</span>
          <span className="text-slate-500">Bỏ trống {g.blank}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">Các câu làm sai đã được thêm vào Kho câu hay sai.</p>
      </Card>

      <div className="flex gap-2">
        <Chip active={filter === 'wrong'} onClick={() => setFilter('wrong')}>
          Câu sai / bỏ trống · {g.wrong + g.blank}
        </Chip>
        <Chip active={filter === 'right'} onClick={() => setFilter('right')}>
          Câu đúng · {g.correct}
        </Chip>
        <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
          Tất cả
        </Chip>
      </div>

      <div className="space-y-3">
        {rows.length === 0 && (
          <Card className="text-center text-sm text-slate-500 dark:text-slate-400">
            {filter === 'wrong' ? 'Không có câu sai nào. Tuyệt vời!' : 'Không có câu nào.'}
          </Card>
        )}
        {rows.map(({ it, i, a }) => (
          <ReviewItem key={i} n={i + 1} it={it} picked={a} />
        ))}
      </div>

      <Button className="w-full" onClick={clearExam}>
        Làm đề khác
      </Button>
    </div>
  )
}

function ReviewItem({ n, it, picked }) {
  const q = getQuestion(it.key)
  const blank = picked === undefined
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
      {q.explanation && (
        <div className="flex gap-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
          <p>{q.explanation}</p>
        </div>
      )}
      {q.tip && (
        <div className="flex gap-2 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
          <Zap size={16} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
          <p>
            <b>Mẹo nhớ:</b> {q.tip}
          </p>
        </div>
      )}
    </Card>
  )
}
