import { AlertTriangle, BookOpen, Lightbulb, Zap } from 'lucide-react'
import { chapterNote } from '../lib/questions.js'

const VERIFY_LABELS = {
  'textbook-key': 'Theo Giáo trình 2021, khác tài liệu giảng viên (5)',
  partial: 'Nguồn độc lập mới xác nhận một phần',
  unverified: 'Chưa có nguồn độc lập để đối chiếu',
}

/**
 * Khối "Giải thích" + "Mẹo nhớ" + chú thích chương, dùng chung cho Ôn tập, màn xem lại Thi thử và Câu sai.
 * Câu của đề tham khảo có thêm nhãn khi đáp án chưa được xác nhận đầy đủ (q.verification).
 */
export default function ExplanationPanel({ q, className = '' }) {
  const warn = VERIFY_LABELS[q.verification]
  const note = chapterNote(q)
  return (
    <div className={`space-y-3 ${className}`}>
      {q.explanation && (
        <div className="flex gap-2.5 text-sm leading-relaxed">
          <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">Giải thích</div>
            <p className="text-slate-700 dark:text-slate-300">{q.explanation}</p>
          </div>
        </div>
      )}
      {warn && (
        <div
          className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:bg-rose-500/10 dark:text-rose-300"
          role="note"
        >
          <AlertTriangle size={14} className="shrink-0" aria-hidden />
          {warn}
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
      {note && (
        <p className="flex items-start gap-2 border-t border-slate-200 pt-2.5 text-xs font-medium text-teal-700 dark:border-slate-700 dark:text-teal-300">
          <BookOpen size={14} className="mt-px shrink-0" aria-hidden />
          <span>{note}</span>
        </p>
      )}
    </div>
  )
}
