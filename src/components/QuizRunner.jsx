import { useCallback, useState } from 'react'
import { ArrowLeft, CheckCircle2, Home, RotateCcw, Trophy, XCircle } from 'lucide-react'
import QuestionCard from './QuestionCard.jsx'
import QuestionMatrix from './QuestionMatrix.jsx'
import { Button, Card, ProgressBar } from './ui.jsx'
import { getQuestion, makeSession } from '../lib/questions.js'

/**
 * Chạy một phiên ôn tập: từng thẻ câu hỏi rồi màn hình tổng kết.
 * onExit: thoát về trang Ôn tập nhưng GIỮ phiên (tiếp tục được); onFinish: kết thúc hẳn, về trang Ôn tập.
 * Luyện tập không ghi vào "Câu sai": chỉ các lần thi thử mới được lưu.
 */
export default function QuizRunner({ session, onChange, onExit, onFinish }) {
  const { order, idx, results } = session
  const key = order[idx]
  const q = key ? getQuestion(key) : null

  const [matrixOpen, setMatrixOpen] = useState(false)

  const handleAnswer = useCallback(
    (isCorrect, pick) =>
      onChange({
        ...session,
        results: { ...session.results, [key]: isCorrect },
        picks: { ...(session.picks ?? {}), [key]: pick },
      }),
    [key, session, onChange],
  )
  const handleNext = useCallback(() => onChange({ ...session, idx: session.idx + 1 }), [session, onChange])
  const handlePrev = useCallback(() => onChange({ ...session, idx: Math.max(0, session.idx - 1) }), [session, onChange])

  const rightCount = Object.values(results).filter(Boolean).length
  const wrongKeys = Object.entries(results)
    .filter(([, ok]) => !ok)
    .map(([k]) => k)

  if (!q) {
    const total = order.length
    return (
      <div className="space-y-4">
        <Card className="space-y-3 text-center">
          <Trophy className="mx-auto text-amber-500" size={36} aria-hidden />
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">Hoàn thành phiên ôn tập</h2>
          <p className="text-3xl font-extrabold text-teal-600 dark:text-teal-400">
            {rightCount}/{total}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {total ? `Đúng ${Math.round((rightCount / total) * 100)}% · sai ${wrongKeys.length} câu` : 'Không có câu hỏi trong phạm vi này.'}
          </p>
        </Card>
        <div className="grid gap-2">
          {wrongKeys.length > 0 && (
            <Button onClick={() => onChange(makeSession(wrongKeys, true))}>
              <RotateCcw size={16} /> Ôn lại {wrongKeys.length} câu vừa sai
            </Button>
          )}
          <Button variant="secondary" onClick={() => onChange(makeSession(order, true))}>
            <RotateCcw size={16} /> Làm lại cả phiên (trộn)
          </Button>
          <Button variant="secondary" onClick={onFinish}>
            <Home size={16} /> Về trang Ôn tập
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" className="!min-h-9 !px-3 !text-xs" onClick={onExit} aria-label="Thoát về trang Ôn tập (giữ tiến độ phiên)">
            <ArrowLeft size={15} /> Thoát
          </Button>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Câu {idx + 1}/{order.length}
          </span>
          <span className="flex items-center gap-3 text-xs font-medium">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={14} aria-hidden /> {rightCount}
            </span>
            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <XCircle size={14} aria-hidden /> {Object.keys(results).length - rightCount}
            </span>
          </span>
        </div>
        <ProgressBar value={idx} max={order.length} />
      </div>
      <QuestionMatrix
        cells={order.map((k) => ({ status: results[k] === undefined ? 'blank' : results[k] ? 'correct' : 'wrong' }))}
        current={idx}
        open={matrixOpen}
        onToggle={() => setMatrixOpen((v) => !v)}
        onJump={(i) => {
          onChange({ ...session, idx: i })
          setMatrixOpen(false)
        }}
        summary={`Đã làm ${Object.keys(results).length}/${order.length}`}
        legend={[
          { label: 'đúng', className: 'bg-emerald-500' },
          { label: 'sai', className: 'bg-rose-500' },
          { label: 'chưa làm', className: 'bg-slate-300 dark:bg-slate-600' },
        ]}
      />
      <QuestionCard
        key={`${key}-${idx}`}
        q={q}
        previous={results[key]}
        previousPick={session.picks?.[key]}
        onAnswer={handleAnswer}
        onNext={handleNext}
        onPrev={idx > 0 ? handlePrev : undefined}
        nextLabel={idx + 1 >= order.length ? 'Xem kết quả' : 'Câu tiếp'}
      />
    </div>
  )
}
