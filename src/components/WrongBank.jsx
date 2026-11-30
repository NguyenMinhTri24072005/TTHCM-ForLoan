import { useMemo, useRef, useState } from 'react'
import { ChevronDown, Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import QuizRunner from './QuizRunner.jsx'
import { Badge, Button, Card, Chip, Modal } from './ui.jsx'
import { CHAPTER_TITLES, TYPE_LABELS, getQuestion, makeSession } from '../lib/questions.js'
import {
  REMOVE_STREAK,
  exportProgress,
  importProgress,
  removeWrong,
  resetAll,
  setSession,
  useAppState,
  validateImport,
} from '../lib/store.js'

export default function WrongBank() {
  const state = useAppState()
  const [source, setSource] = useState('all')
  const [open, setOpen] = useState(null)
  const [pending, setPending] = useState(null) // dữ liệu nhập đang chờ chọn gộp/ghi đè
  const [message, setMessage] = useState(null) // { tone, text }
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef(null)

  const entries = useMemo(
    () =>
      Object.entries(state.wrong)
        .map(([key, w]) => ({ key, w, q: getQuestion(key) }))
        .filter((e) => e.q)
        .sort((a, b) => b.w.count - a.w.count || b.w.lastWrongAt - a.w.lastWrongAt),
    [state.wrong],
  )
  const shown = entries.filter((e) => source === 'all' || e.w.source === source)
  const totalWrong = entries.reduce((n, e) => n + e.w.count, 0)
  const review = state.review.session

  if (review) {
    return (
      <QuizRunner
        session={review}
        onChange={(s) => setSession('review', s)}
        onExit={() => setSession('review', null)}
        exitLabel="Về kho câu sai"
      />
    )
  }

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportProgress(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tien-do-on-tap-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setMessage({ tone: 'ok', text: 'Đã xuất file tiến độ học.' })
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const obj = JSON.parse(await file.text())
      const err = validateImport(obj)
      if (err) setMessage({ tone: 'err', text: err })
      else setPending(obj)
    } catch {
      setMessage({ tone: 'err', text: 'Không đọc được file: đây không phải JSON hợp lệ.' })
    }
  }

  const applyImport = (mode) => {
    importProgress(pending, mode, (k) => !!getQuestion(k))
    setPending(null)
    setMessage({ tone: 'ok', text: mode === 'merge' ? 'Đã gộp tiến độ từ file.' : 'Đã ghi đè tiến độ bằng file.' })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Kho câu hay sai</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Mọi câu trả lời sai (luyện tập và thi thử) được lưu tại đây. Trả lời đúng {REMOVE_STREAK} lần liên tiếp để được gỡ khỏi kho.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="text-center">
          <div className="text-3xl font-extrabold text-rose-600 dark:text-rose-400">{entries.length}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">câu trong kho</div>
        </Card>
        <Card className="text-center">
          <div className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{totalWrong}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">tổng lượt sai</div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={entries.length === 0}
          onClick={() =>
            setSession(
              'review',
              makeSession(
                shown.map((e) => e.key),
                true,
              ),
            )
          }
          className="flex-1"
        >
          <RotateCcw size={16} /> Ôn lại {shown.length > 0 ? `${shown.length} câu` : 'kho sai'}
        </Button>
      </div>

      <div className="flex gap-2">
        <Chip active={source === 'all'} onClick={() => setSource('all')}>
          Tất cả
        </Chip>
        <Chip active={source === 'bank'} onClick={() => setSource('bank')}>
          Ngân hàng câu hỏi
        </Chip>
        <Chip active={source === 'past'} onClick={() => setSource('past')}>
          Đề tham khảo
        </Chip>
      </div>

      {shown.length === 0 ? (
        <Card className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {entries.length === 0 ? 'Chưa có câu sai nào. Hãy luyện tập hoặc thi thử để kho này tự động cập nhật.' : 'Không có câu nào ở nguồn này.'}
        </Card>
      ) : (
        <ul className="space-y-2.5">
          {shown.map(({ key, w, q }) => {
            const expanded = open === key
            const canRemove = w.streak >= REMOVE_STREAK
            return (
              <li key={key}>
                <Card className="space-y-2 !p-3.5">
                  <button
                    type="button"
                    className="flex w-full items-start gap-3 text-left"
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : key)}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="rose">Sai {w.count} lần</Badge>
                        {q.chapter ? <Badge tone="teal">Chương {q.chapter}</Badge> : <Badge tone="indigo">Đề tham khảo</Badge>}
                        <Badge>{TYPE_LABELS[q.type]}</Badge>
                      </div>
                      <p className="text-[15px] font-medium leading-snug text-slate-900 dark:text-slate-100">{q.question}</p>
                    </div>
                    <ChevronDown
                      size={18}
                      className={`mt-1 shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                      aria-hidden
                    />
                  </button>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title="Số lần đúng liên tiếp gần nhất">
                      Đúng liên tiếp:
                      {Array.from({ length: REMOVE_STREAK }, (_, i) => (
                        <span
                          key={i}
                          className={`inline-block h-2.5 w-2.5 rounded-full ${i < w.streak ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                        />
                      ))}
                      <b className="text-slate-700 dark:text-slate-300">
                        {Math.min(w.streak, REMOVE_STREAK)}/{REMOVE_STREAK}
                      </b>
                    </span>
                    <Button
                      variant={canRemove ? 'primary' : 'ghost'}
                      className="!min-h-9 !px-3 !text-xs"
                      disabled={!canRemove}
                      onClick={() => removeWrong(key)}
                    >
                      <Trash2 size={14} /> {canRemove ? 'Gỡ khỏi kho' : 'Chưa đủ để gỡ'}
                    </Button>
                  </div>

                  {expanded && (
                    <div className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm leading-relaxed dark:bg-slate-900/50">
                      <div>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">Đáp án đúng: </span>
                        {q.correct}
                      </div>
                      {q.explanation && <p className="text-slate-600 dark:text-slate-400">{q.explanation}</p>}
                      {q.tip && (
                        <p className="text-amber-800 dark:text-amber-300">
                          <b>Mẹo nhớ:</b> {q.tip}
                        </p>
                      )}
                      {q.chapter && <p className="text-xs text-slate-500">Chương {q.chapter}: {CHAPTER_TITLES[q.chapter]}</p>}
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <Card className="space-y-3">
        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">Sao lưu tiến độ học</div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tiến độ nằm trong trình duyệt này. Xuất file JSON để chuyển sang thiết bị khác hoặc phòng khi xóa dữ liệu trình duyệt.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={doExport}>
            <Download size={16} /> Export JSON
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import JSON
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Chọn file tiến độ để nhập" />
          <Button variant="ghost" className="text-rose-600 dark:text-rose-400" onClick={() => setConfirmReset(true)}>
            Xóa toàn bộ tiến độ
          </Button>
        </div>
        {message && (
          <p role="status" className={`text-sm font-medium ${message.tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {message.text}
          </p>
        )}
      </Card>

      {pending && (
        <Modal
          title="Nhập tiến độ từ file"
          onClose={() => setPending(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPending(null)}>
                Hủy
              </Button>
              <Button variant="secondary" onClick={() => applyImport('replace')}>
                Ghi đè
              </Button>
              <Button onClick={() => applyImport('merge')}>Gộp</Button>
            </>
          }
        >
          <p>
            File xuất ngày <b>{new Date(pending.exportedAt).toLocaleString('vi-VN')}</b> có {Object.keys(pending.data.wrong).length} câu trong kho sai và{' '}
            {pending.data.history.length} lần thi thử.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <b>Gộp</b>: giữ số lần sai/đúng lớn hơn giữa file và máy này (an toàn).
            </li>
            <li>
              <b>Ghi đè</b>: thay toàn bộ tiến độ hiện tại bằng nội dung file.
            </li>
          </ul>
        </Modal>
      )}

      {confirmReset && (
        <Modal
          title="Xóa toàn bộ tiến độ?"
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                Hủy
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  resetAll()
                  setConfirmReset(false)
                  setMessage({ tone: 'ok', text: 'Đã xóa toàn bộ tiến độ.' })
                }}
              >
                Xóa
              </Button>
            </>
          }
        >
          Kho câu sai, thống kê, lịch sử thi thử và bài thi đang làm dở sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác (hãy Export trước nếu cần).
        </Modal>
      )}
    </div>
  )
}
