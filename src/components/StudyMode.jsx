import { useMemo } from 'react'
import { FileText, Hash, Play, RotateCcw, Shuffle } from 'lucide-react'
import QuizRunner from './QuizRunner.jsx'
import { Button, Card, Chip } from './ui.jsx'
import { CHAPTERS, CHAPTER_TITLES, EXAM_SIZE, makeSession, studyCounts, studyPool } from '../lib/questions.js'
import { endStudy, patchStudy, pauseStudy, resumeStudy, startStudy, updateStudySession, useAppState } from '../lib/store.js'

function Toggle({ icon: Icon, title, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-100 px-3.5 py-3 dark:bg-slate-900/50">
      <Icon size={18} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
      <span className="flex-1">
        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</span>
        <span className="block text-xs leading-snug text-slate-500 dark:text-slate-400">{hint}</span>
      </span>
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

/**
 * Tab Ôn tập: chọn phạm vi (tất cả / từng chương), có trộn ngẫu nhiên không, có gồm câu của đề thi tham khảo không,
 * hoặc chỉ các câu về con số và mốc thời gian. Mỗi câu trả lời xong cho biết đúng/sai kèm giải thích và chú thích chương.
 */
export default function StudyMode() {
  const { study } = useAppState()
  const { chapter, shuffle, includePast, drillOnly, session, running } = study
  const counts = useMemo(() => studyCounts({ includePast, drillOnly }), [includePast, drillOnly])
  const keys = useMemo(() => studyPool({ chapter, includePast, drillOnly }).map((q) => q.key), [chapter, includePast, drillOnly])

  if (running && session) {
    return <QuizRunner session={session} onChange={updateStudySession} onExit={pauseStudy} onFinish={endStudy} />
  }

  const unfinished = session && session.idx < session.order.length ? session : null

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">Ôn tập</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Làm từng câu, trả lời xong biết ngay đúng hay sai, kèm giải thích và chú thích chương. Kết quả ôn tập không bị lưu vào mục Câu sai.
        </p>
      </div>

      {unfinished && (
        <Card className="space-y-3 border-teal-300 bg-teal-50/60 dark:border-teal-500/40 dark:bg-teal-500/10">
          <div className="text-sm font-bold text-teal-900 dark:text-teal-200">
            Phiên đang làm dở: câu {unfinished.idx + 1}/{unfinished.order.length}
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={resumeStudy}>
              <Play size={16} /> Tiếp tục
            </Button>
            <Button variant="secondary" onClick={endStudy}>
              <RotateCcw size={16} /> Bỏ phiên
            </Button>
          </div>
        </Card>
      )}

      <Card className="space-y-4">
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">1. Chọn phạm vi</div>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <Chip active={chapter === 'all'} onClick={() => patchStudy({ chapter: 'all' })}>
              Tất cả · {counts.all}
            </Chip>
            {CHAPTERS.map((c) => (
              <Chip
                key={c}
                active={chapter === c}
                onClick={() => counts[c] > 0 && patchStudy({ chapter: c })}
                className={counts[c] === 0 ? 'opacity-40' : ''}
              >
                Chương {c} · {counts[c]}
              </Chip>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {chapter === 'all' ? 'Ôn lần lượt toàn bộ các chương.' : `Chương ${chapter}: ${CHAPTER_TITLES[chapter]}`}
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">2. Tùy chọn</div>
          <Toggle
            icon={Shuffle}
            title="Trộn ngẫu nhiên thứ tự câu hỏi"
            hint="Tắt để học theo thứ tự chương. Vị trí đáp án A–D luôn được xáo trộn mỗi lần mở câu."
            checked={shuffle}
            onChange={(v) => patchStudy({ shuffle: v })}
          />
          <Toggle
            icon={FileText}
            title={`Gồm cả câu của đề thi tham khảo (+${EXAM_SIZE} câu)`}
            hint="Thêm 40 câu của đề thi học kỳ 3 (2022–2023), đã xếp vào chương tương ứng."
            checked={includePast}
            onChange={(v) => patchStudy({ includePast: v })}
          />
          <Toggle
            icon={Hash}
            title="Chỉ câu về con số và mốc thời gian"
            hint="Lọc các câu hỏi về số lượng, năm, tháng, ngày: những chỗ dễ nhầm nhất."
            checked={drillOnly}
            onChange={(v) => patchStudy({ drillOnly: v })}
          />
        </div>

        <Button className="w-full" disabled={keys.length === 0} onClick={() => startStudy(makeSession(keys, shuffle))}>
          <Play size={16} /> Bắt đầu ôn ({keys.length} câu)
        </Button>
      </Card>
    </div>
  )
}
