import { useRef, useState } from 'react'
import { ChevronDown, Download, Play, Trash2, Upload } from 'lucide-react'
import ReviewItem from './ReviewItem.jsx'
import { Badge, Button, Card, Modal } from './ui.jsx'
import { formatScore, makeSession } from '../lib/questions.js'
import {
  clearHistory,
  deleteAttempt,
  exportProgress,
  importProgress,
  resetAll,
  setTab,
  startStudy,
  useAppState,
  validateImport,
} from '../lib/store.js'

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec ?? 0))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function fmtDate(ts) {
  return new Date(ts).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/**
 * Tab Câu sai: chỉ lưu kết quả từng lần thi thử (kèm các câu sai/bỏ trống để xem lại).
 * Có thể xóa từng lần không ưng ý hoặc xóa tất cả; có sao lưu Export/Import.
 */
export default function HistoryTab() {
  const { exam } = useAppState()
  const history = exam.history
  const [open, setOpen] = useState(null)
  const [toDelete, setToDelete] = useState(null) // lần thi đang chờ xác nhận xóa
  const [confirmClear, setConfirmClear] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pending, setPending] = useState(null)
  const [message, setMessage] = useState(null)
  const fileRef = useRef(null)

  const studyWrong = (h) => {
    startStudy(makeSession(h.items.map((it) => it.key), true))
    setTab('study')
  }

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportProgress(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lich-su-thi-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setMessage({ tone: 'ok', text: 'Đã xuất file lịch sử thi thử.' })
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
    importProgress(pending, mode)
    setPending(null)
    setMessage({ tone: 'ok', text: mode === 'merge' ? 'Đã gộp các lần thi từ file.' : 'Đã thay lịch sử bằng nội dung file.' })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Câu sai</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Mỗi lần nộp bài thi thử được lưu lại cùng các câu làm sai hoặc bỏ trống. Xem lại để rút kinh nghiệm, lần nào không ưng có thể xóa.
        </p>
      </div>

      {history.length === 0 ? (
        <Card className="space-y-3 py-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có lần thi thử nào. Làm một đề thi thử, kết quả sẽ hiện ở đây.</p>
          <Button onClick={() => setTab('exam')} className="mx-auto">
            Đi tới Thi thử
          </Button>
        </Card>
      ) : (
        <ul className="space-y-3">
          {history.map((h) => {
            const expanded = open === h.at
            const items = Array.isArray(h.items) ? h.items : null
            const wrongTotal = items ? items.length : (h.total ?? 0) - (h.correct ?? 0)
            return (
              <li key={h.at}>
                <Card className="space-y-3 !p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{fmtDate(h.at)}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {h.kind === 'past' ? 'Đề tham khảo' : 'Đề ngẫu nhiên'} · {fmtClock(h.usedSec)}
                      </div>
                    </div>
                    <Badge tone={h.score >= 5 ? 'emerald' : 'rose'}>{formatScore(h.score)} / 10</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                    <span className="text-emerald-600 dark:text-emerald-400">Đúng {h.correct}</span>
                    <span className="text-rose-600 dark:text-rose-400">Sai {h.wrong ?? '–'}</span>
                    <span className="text-slate-500">Bỏ trống {h.blank ?? '–'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      className="!min-h-9 flex-1 !px-3 !text-xs"
                      onClick={() => setOpen(expanded ? null : h.at)}
                      aria-expanded={expanded}
                      disabled={wrongTotal <= 0 && !items}
                    >
                      <ChevronDown size={15} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      {expanded ? 'Ẩn câu sai' : `Xem ${wrongTotal} câu sai / bỏ trống`}
                    </Button>
                    {items && items.length > 0 && (
                      <Button className="!min-h-9 !px-3 !text-xs" onClick={() => studyWrong(h)}>
                        <Play size={14} /> Ôn lại
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="!min-h-9 !px-3 !text-xs text-rose-600 dark:text-rose-400"
                      onClick={() => setToDelete(h)}
                      aria-label={`Xóa lần thi ngày ${fmtDate(h.at)}`}
                    >
                      <Trash2 size={15} /> Xóa
                    </Button>
                  </div>
                  {expanded && (
                    <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                      {items && items.length > 0 ? (
                        items.map((it) => <ReviewItem key={it.key} n={it.n} it={it} picked={it.picked} />)
                      ) : (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {items ? 'Lần thi này không có câu sai nào. Tuyệt vời!' : 'Lần thi này được lưu bằng phiên bản cũ nên không có chi tiết từng câu.'}
                        </p>
                      )}
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {history.length > 0 && (
        <Button variant="ghost" className="w-full text-rose-600 dark:text-rose-400" onClick={() => setConfirmClear(true)}>
          <Trash2 size={15} /> Xóa tất cả lần thi
        </Button>
      )}

      <Card className="space-y-3">
        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">Sao lưu lịch sử</div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dữ liệu nằm trong trình duyệt này. Xuất file JSON để chuyển sang thiết bị khác hoặc phòng khi xóa dữ liệu trình duyệt.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={doExport} disabled={history.length === 0}>
            <Download size={16} /> Export JSON
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import JSON
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Chọn file lịch sử để nhập" />
          <Button variant="ghost" className="text-rose-600 dark:text-rose-400" onClick={() => setConfirmReset(true)}>
            Đặt lại toàn bộ ứng dụng
          </Button>
        </div>
        {message && (
          <p role="status" className={`text-sm font-medium ${message.tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {message.text}
          </p>
        )}
      </Card>

      {toDelete && (
        <Modal
          title="Xóa lần thi này?"
          onClose={() => setToDelete(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setToDelete(null)}>
                Hủy
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteAttempt(toDelete.at)
                  if (open === toDelete.at) setOpen(null)
                  setToDelete(null)
                }}
              >
                Xóa
              </Button>
            </>
          }
        >
          Lần thi ngày <b>{fmtDate(toDelete.at)}</b> ({formatScore(toDelete.score)}/10) sẽ bị xóa cùng danh sách câu sai. Không thể hoàn tác.
        </Modal>
      )}

      {confirmClear && (
        <Modal
          title="Xóa tất cả lần thi?"
          onClose={() => setConfirmClear(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                Hủy
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  clearHistory()
                  setOpen(null)
                  setConfirmClear(false)
                }}
              >
                Xóa tất cả
              </Button>
            </>
          }
        >
          Toàn bộ {history.length} lần thi thử và các câu sai đã lưu sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác (hãy Export trước nếu cần).
        </Modal>
      )}

      {pending && (
        <Modal
          title="Nhập lịch sử từ file"
          onClose={() => setPending(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPending(null)}>
                Hủy
              </Button>
              <Button variant="secondary" onClick={() => applyImport('replace')}>
                Thay thế
              </Button>
              <Button onClick={() => applyImport('merge')}>Gộp</Button>
            </>
          }
        >
          <p>
            File xuất ngày <b>{new Date(pending.exportedAt).toLocaleString('vi-VN')}</b> có {pending.data.history.length} lần thi thử.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <b>Gộp</b>: thêm các lần thi trong file vào lịch sử hiện tại (bỏ trùng).
            </li>
            <li>
              <b>Thay thế</b>: lịch sử hiện tại bị thay bằng nội dung file.
            </li>
          </ul>
        </Modal>
      )}

      {confirmReset && (
        <Modal
          title="Đặt lại toàn bộ ứng dụng?"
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
                }}
              >
                Đặt lại
              </Button>
            </>
          }
        >
          Lịch sử thi thử, phiên ôn tập đang dở, bài thi đang làm và cài đặt sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác.
        </Modal>
      )}
    </div>
  )
}
