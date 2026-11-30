import { useMemo } from 'react'
import { Play, Shuffle } from 'lucide-react'
import QuizRunner from './QuizRunner.jsx'
import { Button, Card, Chip } from './ui.jsx'
import { CHAPTERS, CHAPTER_TITLES, chapterCounts, filterKeys, makeSession } from '../lib/questions.js'
import { patchMode, setSession, useAppState } from '../lib/store.js'

/**
 * Chế độ luyện tập theo bộ lọc chương.
 * modeKey 'quiz' = Lật thẻ Trắc nghiệm (mọi loại câu); 'numbers' = Ôn tủ Con số & Mốc năm.
 */
export default function QuizMode({ modeKey, title, intro, predicate }) {
  const state = useAppState()
  const mode = state[modeKey]
  const counts = useMemo(() => chapterCounts(predicate), [predicate])
  const keys = useMemo(() => filterKeys(mode.chapter, predicate), [mode.chapter, predicate])

  const mastered = keys.filter((k) => (state.stats[k]?.right ?? 0) > 0).length

  if (mode.session) {
    return (
      <QuizRunner
        session={mode.session}
        onChange={(s) => setSession(modeKey, s)}
        onExit={() => setSession(modeKey, null)}
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">{title}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{intro}</p>
      </div>

      <Card className="space-y-4">
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">Chọn chương</div>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <Chip active={mode.chapter === 'all'} onClick={() => patchMode(modeKey, { chapter: 'all' })}>
              Tất cả · {counts.all}
            </Chip>
            {CHAPTERS.map((c) => (
              <Chip
                key={c}
                active={mode.chapter === c}
                onClick={() => counts[c] > 0 && patchMode(modeKey, { chapter: c })}
                className={counts[c] === 0 ? 'opacity-40' : ''}
              >
                Chương {c} · {counts[c]}
              </Chip>
            ))}
          </div>
          {mode.chapter !== 'all' && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{CHAPTER_TITLES[mode.chapter]}</p>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-100 px-3.5 py-3 dark:bg-slate-900/50">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <Shuffle size={16} aria-hidden /> Trộn thứ tự câu hỏi
          </span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-teal-600"
            checked={mode.shuffle}
            onChange={(e) => patchMode(modeKey, { shuffle: e.target.checked })}
          />
        </label>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Đã làm đúng ít nhất 1 lần: <b className="text-slate-700 dark:text-slate-300">{mastered}</b>/{keys.length} câu.
          Vị trí đáp án A–D luôn được xáo trộn mỗi lần mở câu.
        </p>

        <Button
          className="w-full"
          disabled={keys.length === 0}
          onClick={() => setSession(modeKey, makeSession(keys, mode.shuffle))}
        >
          <Play size={16} /> Bắt đầu ({keys.length} câu)
        </Button>
      </Card>
    </div>
  )
}
