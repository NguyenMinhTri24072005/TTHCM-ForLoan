import { useSyncExternalStore } from 'react'

/**
 * Toàn bộ trạng thái học tập nằm trong localStorage (không backend).
 * state = {
 *   version, theme: 'system'|'light'|'dark', tab,
 *   quiz / numbers / review: { chapter, shuffle, session }   // session = { order, idx, results }
 *   stats:  { [key]: { right, wrong } }
 *   wrong:  { [key]: { source, count, streak, lastWrongAt } }   // kho câu hay sai
 *   exam:   { active: session|null, history: [...] }
 * }
 */
export const STORAGE_KEY = 'tthcm-ontap-v1'
export const REMOVE_STREAK = 2 // đúng liên tiếp bao nhiêu lần thì được gỡ khỏi kho sai
const HISTORY_LIMIT = 30

const defaults = () => ({
  version: 1,
  theme: 'system',
  tab: 'quiz',
  quiz: { chapter: 'all', shuffle: true, session: null },
  numbers: { chapter: 'all', shuffle: true, session: null },
  review: { session: null },
  stats: {},
  wrong: {},
  exam: { active: null, history: [] },
})

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** Trộn dữ liệu đọc từ localStorage với giá trị mặc định; bỏ qua phần hỏng. */
function sanitize(raw) {
  const base = defaults()
  if (!isObj(raw)) return base
  const out = { ...base }
  if (['system', 'light', 'dark'].includes(raw.theme)) out.theme = raw.theme
  if (['quiz', 'numbers', 'exam', 'wrong'].includes(raw.tab)) out.tab = raw.tab
  for (const k of ['quiz', 'numbers']) {
    if (isObj(raw[k])) out[k] = { ...base[k], ...raw[k] }
  }
  if (isObj(raw.review)) out.review = { ...base.review, ...raw.review }
  if (isObj(raw.stats)) out.stats = raw.stats
  if (isObj(raw.wrong)) out.wrong = raw.wrong
  if (isObj(raw.exam)) {
    out.exam = {
      active: isObj(raw.exam.active) ? raw.exam.active : null,
      history: Array.isArray(raw.exam.history) ? raw.exam.history.slice(0, HISTORY_LIMIT) : [],
    }
  }
  return out
}

function load() {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    return text ? sanitize(JSON.parse(text)) : defaults()
  } catch {
    return defaults()
  }
}

let state = load()
const listeners = new Set()

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* hết dung lượng hoặc bị chặn: bỏ qua, ứng dụng vẫn chạy trong bộ nhớ */
  }
}

export function getState() {
  return state
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Cập nhật bất biến: update((s) => ({ ...s, ... })). */
export function update(fn) {
  state = fn(state)
  persist()
  listeners.forEach((l) => l())
}

export function useAppState() {
  return useSyncExternalStore(subscribe, getState)
}

// ----------------------------------------------------------------------------- hành động

export function setTheme(theme) {
  update((s) => ({ ...s, theme }))
}

export function setTab(tab) {
  update((s) => ({ ...s, tab }))
}

export function patchMode(mode, patch) {
  update((s) => ({ ...s, [mode]: { ...s[mode], ...patch } }))
}

/** Ghi nhận một lần trả lời: cập nhật thống kê + kho câu sai. */
function applyAnswer(s, key, source, isCorrect, now) {
  const prev = s.stats[key] ?? { right: 0, wrong: 0 }
  const stats = {
    ...s.stats,
    [key]: { right: prev.right + (isCorrect ? 1 : 0), wrong: prev.wrong + (isCorrect ? 0 : 1) },
  }
  const wrong = { ...s.wrong }
  if (!isCorrect) {
    const w = wrong[key]
    wrong[key] = { source, count: (w?.count ?? 0) + 1, streak: 0, lastWrongAt: now }
  } else if (wrong[key]) {
    wrong[key] = { ...wrong[key], streak: wrong[key].streak + 1 }
  }
  return { ...s, stats, wrong }
}

export function recordAnswer(key, source, isCorrect) {
  update((s) => applyAnswer(s, key, source, isCorrect, Date.now()))
}

/** Gỡ khỏi kho sai; chỉ được khi đã đúng đủ REMOVE_STREAK lần liên tiếp. */
export function removeWrong(key) {
  update((s) => {
    const w = s.wrong[key]
    if (!w || w.streak < REMOVE_STREAK) return s
    const wrong = { ...s.wrong }
    delete wrong[key]
    return { ...s, wrong }
  })
}

export function setSession(mode, session) {
  update((s) => ({ ...s, [mode]: { ...s[mode], session } }))
}

// ----------------------------------------------------------------------------- thi thử

export function startExam(session) {
  update((s) => ({ ...s, exam: { ...s.exam, active: session } }))
}

export function patchExam(patch) {
  update((s) => (s.exam.active ? { ...s, exam: { ...s.exam, active: { ...s.exam.active, ...patch } } } : s))
}

export function clearExam() {
  update((s) => ({ ...s, exam: { ...s.exam, active: null } }))
}

/** Chấm bài (thuần): trả về số câu đúng/sai/chưa làm và điểm thang 10. */
export function gradeExam(session) {
  let correct = 0
  let wrong = 0
  let blank = 0
  session.items.forEach((it, i) => {
    const a = session.answers[i]
    if (a === undefined || a === null) blank += 1
    else if (a === it.correctIndex) correct += 1
    else wrong += 1
  })
  const total = session.items.length
  return { correct, wrong, blank, total, score: total ? (correct / total) * 10 : 0 }
}

/** Nộp bài: khóa bài thi, lưu lịch sử, ghi nhận từng câu đã làm vào kho sai/thống kê. */
export function submitExam(now = Date.now()) {
  update((s) => {
    const active = s.exam.active
    if (!active || active.submittedAt) return s
    const g = gradeExam(active)
    let next = s
    active.items.forEach((it, i) => {
      const a = active.answers[i]
      if (a === undefined || a === null) return // câu bỏ trống không vào kho sai
      const source = it.key.startsWith('p-') ? 'past' : 'bank'
      next = applyAnswer(next, it.key, source, a === it.correctIndex, now)
    })
    const usedSec = Math.min(active.durationSec, Math.max(0, Math.round((now - active.startedAt) / 1000)))
    const entry = {
      at: now,
      kind: active.kind,
      score: g.score,
      correct: g.correct,
      total: g.total,
      usedSec,
    }
    return {
      ...next,
      exam: {
        active: { ...active, submittedAt: now, usedSec },
        history: [entry, ...next.exam.history].slice(0, HISTORY_LIMIT),
      },
    }
  })
}

// ----------------------------------------------------------------------------- xuất / nhập tiến độ

export function exportProgress() {
  const s = state
  return {
    app: 'tthcm-ontap',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      theme: s.theme,
      stats: s.stats,
      wrong: s.wrong,
      history: s.exam.history,
      settings: {
        quiz: { chapter: s.quiz.chapter, shuffle: s.quiz.shuffle },
        numbers: { chapter: s.numbers.chapter, shuffle: s.numbers.shuffle },
      },
    },
  }
}

/** Kiểm tra cấu trúc file nhập; trả về chuỗi lỗi hoặc null nếu hợp lệ. */
export function validateImport(obj) {
  if (!isObj(obj) || obj.app !== 'tthcm-ontap') return 'Không phải file tiến độ của ứng dụng này.'
  if (obj.version !== 1) return 'Phiên bản file không được hỗ trợ.'
  const d = obj.data
  if (!isObj(d) || !isObj(d.stats) || !isObj(d.wrong) || !Array.isArray(d.history)) return 'File thiếu dữ liệu tiến độ.'
  for (const [k, v] of Object.entries(d.wrong)) {
    if (!isObj(v) || typeof v.count !== 'number' || typeof v.streak !== 'number') return `Mục kho sai "${k}" không hợp lệ.`
  }
  for (const [k, v] of Object.entries(d.stats)) {
    if (!isObj(v) || typeof v.right !== 'number' || typeof v.wrong !== 'number') return `Thống kê "${k}" không hợp lệ.`
  }
  return null
}

/** mode: 'merge' (giữ số lớn hơn) hoặc 'replace' (ghi đè toàn bộ tiến độ). */
export function importProgress(obj, mode, isKnownKey = () => true) {
  const d = obj.data
  update((s) => {
    const base = mode === 'replace' ? { ...defaults(), tab: s.tab, exam: { active: s.exam.active, history: [] } } : s
    const stats = { ...base.stats }
    for (const [k, v] of Object.entries(d.stats)) {
      if (!isKnownKey(k)) continue
      const cur = stats[k]
      stats[k] = cur && mode === 'merge' ? { right: Math.max(cur.right, v.right), wrong: Math.max(cur.wrong, v.wrong) } : v
    }
    const wrong = { ...base.wrong }
    for (const [k, v] of Object.entries(d.wrong)) {
      if (!isKnownKey(k)) continue // bỏ câu không còn trong ngân hàng
      const cur = wrong[k]
      wrong[k] =
        cur && mode === 'merge'
          ? {
              source: v.source ?? cur.source,
              count: Math.max(cur.count, v.count),
              streak: cur.lastWrongAt >= (v.lastWrongAt ?? 0) ? cur.streak : v.streak,
              lastWrongAt: Math.max(cur.lastWrongAt ?? 0, v.lastWrongAt ?? 0),
            }
          : v
    }
    const seen = new Set()
    const history = [...d.history, ...(mode === 'merge' ? base.exam.history : [])]
      .filter((h) => isObj(h) && typeof h.at === 'number' && !seen.has(h.at) && seen.add(h.at))
      .sort((a, b) => b.at - a.at)
      .slice(0, HISTORY_LIMIT)
    const settings = isObj(d.settings) ? d.settings : {}
    return {
      ...base,
      theme: ['system', 'light', 'dark'].includes(d.theme) ? d.theme : base.theme,
      quiz: { ...base.quiz, ...pickSettings(settings.quiz) },
      numbers: { ...base.numbers, ...pickSettings(settings.numbers) },
      stats,
      wrong,
      exam: { ...base.exam, history },
    }
  })
}

function pickSettings(v) {
  if (!isObj(v)) return {}
  const out = {}
  if (v.chapter === 'all' || (Number.isInteger(v.chapter) && v.chapter >= 1 && v.chapter <= 6)) out.chapter = v.chapter
  if (typeof v.shuffle === 'boolean') out.shuffle = v.shuffle
  return out
}

export function resetAll() {
  update(() => defaults())
}
