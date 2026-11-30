import { useEffect } from 'react'
import { Hash, Layers, Monitor, Moon, Sun, Timer, ArchiveX } from 'lucide-react'
import QuizMode from './components/QuizMode.jsx'
import ExamMode from './components/ExamMode.jsx'
import WrongBank from './components/WrongBank.jsx'
import { getQuestion, isDrill } from './lib/questions.js'
import { setTab, setTheme, useAppState } from './lib/store.js'

const TABS = [
  { id: 'quiz', label: 'Lật thẻ', icon: Layers },
  { id: 'numbers', label: 'Số & Mốc', icon: Hash },
  { id: 'exam', label: 'Thi thử', icon: Timer },
  { id: 'wrong', label: 'Câu sai', icon: ArchiveX },
]

const THEME_CYCLE = { system: 'light', light: 'dark', dark: 'system' }
const THEME_ICON = { system: Monitor, light: Sun, dark: Moon }
const THEME_LABEL = { system: 'Theo hệ thống', light: 'Sáng', dark: 'Tối' }

function useApplyTheme(theme) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#f8fafc')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

export default function App() {
  const state = useAppState()
  useApplyTheme(state.theme)
  const ThemeIcon = THEME_ICON[state.theme]
  const wrongCount = Object.keys(state.wrong).filter((k) => getQuestion(k)).length
  const examRunning = !!state.exam.active && !state.exam.active.submittedAt

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="flex items-center justify-between py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-sm font-extrabold text-white dark:bg-teal-500 dark:text-slate-950" aria-hidden>
            HCM
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-50">Ôn thi Tư tưởng Hồ Chí Minh</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">126 câu · đề tham khảo 40 câu</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTheme(THEME_CYCLE[state.theme])}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
          aria-label={`Giao diện: ${THEME_LABEL[state.theme]}. Nhấn để đổi`}
          title={`Giao diện: ${THEME_LABEL[state.theme]}`}
        >
          <ThemeIcon size={19} />
        </button>
      </header>

      <main className="flex-1 pb-28 pt-2">
        {state.tab === 'quiz' && (
          <QuizMode
            modeKey="quiz"
            title="Lật thẻ Trắc nghiệm"
            intro="Chọn đáp án để biết ngay đúng/sai, kèm giải thích và mẹo nhớ. Dùng phím 1–4 để chọn, Enter hoặc Space để qua câu."
          />
        )}
        {state.tab === 'numbers' && (
          <QuizMode
            modeKey="numbers"
            predicate={isDrill}
            title="Ôn tủ Con số & Mốc năm"
            intro="Chỉ gồm các câu về số lượng và mốc thời gian: những chỗ dễ nhầm nhất khi đi thi."
          />
        )}
        {state.tab === 'exam' && <ExamMode />}
        {state.tab === 'wrong' && <WrongBank />}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-700/70 dark:bg-slate-900/95"
        aria-label="Chế độ ôn tập"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = state.tab === id
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex w-full flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${
                    active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="relative">
                    <Icon size={22} />
                    {id === 'wrong' && wrongCount > 0 && (
                      <span className="absolute -right-3 -top-1.5 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-4 text-white">
                        {wrongCount > 99 ? '99+' : wrongCount}
                      </span>
                    )}
                    {id === 'exam' && examRunning && <span className="absolute -right-1.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400" />}
                  </span>
                  {label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
