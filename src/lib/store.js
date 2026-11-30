import { useSyncExternalStore } from 'react'

/**
 * Toàn bộ trạng thái học tập nằm trong localStorage (không backend).
 * state = {
 *   version, theme: 'system'|'light'|'dark', tab: 'study'|'exam'|'wrong',
 *   study: { chapter, shuffle, includePast, drillOnly, session, running }   // tab Ôn tập
 *          session = { order, idx, results } (chỉ để tiếp tục phiên đang dở, KHÔNG ghi vào lịch sử)
 *   exam:  { active: bài thi đang làm / vừa nộp | null,
 *            history: [lần thi: { at, kind, score, correct, wrong, blank, total, usedSec, items }] }
 * }
 * Chỉ kết quả các lần thi thử được lưu lâu dài (tab Câu sai); luyện tập không lưu câu sai.
 */
export const STORAGE_KEY = 'tthcm-ontap-v1'
const HISTORY_LIMIT = 50

const defaults = () => ({
  version: 1,
  theme: 'system',
  tab: 'study',
  study: { chapter: 'all', shuffle: true, includePast: false, drillOnly: false, session: null, running: false },
  exam: { active: null, history: [] },
})

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function validChapter(c) {
  return c === 'all' || (Number.isInteger(c) && c >= 1 && c <= 6)
}

function validSession(s) {
  return isObj(s) && Array.isArray(s.order) && Number.isInteger(s.idx) && isObj(s.results)
}

/** Trộn dữ liệu đọc từ localStorage với mặc định; chấp nhận cả dữ liệu phiên bản cũ (tab quiz/numbers). */
function sanitize(raw) {
  const base = defaults()
  if (!isObj(raw)) return base
  const out = { ...base }
  if (['system', 'light', 'dark'].includes(raw.theme)) out.theme = raw.theme
  if (['study', 'exam', 'wrong'].includes(raw.tab)) out.tab = raw.tab
  else if (['quiz', 'numbers'].includes(raw.tab)) out.tab = 'study'
  const oldStudy = isObj(raw.study) ? raw.study : isObj(raw.quiz) ? raw.quiz : null
  if (oldStudy) {
    out.study = {
      ...base.study,
      chapter: validChapter(oldStudy.chapter) ? oldStudy.chapter : 'all',
      shuffle: typeof oldStudy.shuffle === 'boolean' ? oldStudy.shuffle : true,
      includePast: oldStudy.includePast === true,
      drillOnly: oldStudy.drillOnly === true,
      session: isObj(raw.study) && validSession(oldStudy.session) ? oldStudy.session : null,
      running: isObj(raw.study) && validSession(oldStudy.session) && oldStudy.running === true,
    }
  }
  if (isObj(raw.exam)) {
    out.exam = {
      active: isObj(raw.exam.active) ? raw.exam.active : null,
      history: Array.isArray(raw.exam.history)
        ? raw.exam.history.filter((h) => isObj(h) && typeof h.at === 'number').slice(0, HISTORY_LIMIT)
        : [],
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

// ----------------------------------------------------------------------------- chung

export function setTheme(theme) {
  update((s) => ({ ...s, theme }))
}

export function setTab(tab) {
  update((s) => ({ ...s, tab }))
}

// ----------------------------------------------------------------------------- ôn tập

export function patchStudy(patch) {
  update((s) => ({ ...s, study: { ...s.study, ...patch } }))
}

/** Bắt đầu một phiên ôn tập mới và mở màn hình làm bài. */
export function startStudy(session) {
  update((s) => ({ ...s, study: { ...s.study, session, running: true } }))
}

/** Cập nhật tiến độ của phiên đang chạy (không đổi màn hình). */
export function updateStudySession(session) {
  update((s) => ({ ...s, study: { ...s.study, session } }))
}

/** Thoát về trang Ôn tập nhưng giữ phiên để tiếp tục sau. */
export function pauseStudy() {
  update((s) => ({ ...s, study: { ...s.study, running: false } }))
}

/** Tiếp tục phiên đã tạm dừng. */
export function resumeStudy() {
  update((s) => (s.study.session ? { ...s, study: { ...s.study, running: true } } : s))
}

/** Kết thúc hẳn phiên: bỏ tiến độ và về trang Ôn tập. */
export function endStudy() {
  update((s) => ({ ...s, study: { ...s.study, session: null, running: false } }))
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

/** Nộp bài: khóa bài thi và lưu một lần thi vào lịch sử (kèm các câu sai/bỏ trống để xem lại). */
export function submitExam(now = Date.now()) {
  update((s) => {
    const active = s.exam.active
    if (!active || active.submittedAt) return s
    const g = gradeExam(active)
    const usedSec = Math.min(active.durationSec, Math.max(0, Math.round((now - active.startedAt) / 1000)))
    const items = []
    active.items.forEach((it, i) => {
      const a = active.answers[i]
      if (a === it.correctIndex) return
      items.push({ n: i + 1, key: it.key, options: it.options, correctIndex: it.correctIndex, picked: a ?? null })
    })
    const entry = {
      at: now,
      kind: active.kind,
      score: g.score,
      correct: g.correct,
      wrong: g.wrong,
      blank: g.blank,
      total: g.total,
      usedSec,
      items,
    }
    return {
      ...s,
      exam: {
        active: { ...active, submittedAt: now, usedSec },
        history: [entry, ...s.exam.history].slice(0, HISTORY_LIMIT),
      },
    }
  })
}

/** Xóa một lần thi khỏi lịch sử. */
export function deleteAttempt(at) {
  update((s) => ({ ...s, exam: { ...s.exam, history: s.exam.history.filter((h) => h.at !== at) } }))
}

/** Xóa toàn bộ lịch sử thi thử. */
export function clearHistory() {
  update((s) => ({ ...s, exam: { ...s.exam, history: [] } }))
}

// ----------------------------------------------------------------------------- xuất / nhập

export function exportProgress() {
  const s = state
  return {
    app: 'tthcm-ontap',
    version: 2,
    exportedAt: new Date().toISOString(),
    data: {
      theme: s.theme,
      history: s.exam.history,
      settings: {
        study: { chapter: s.study.chapter, shuffle: s.study.shuffle, includePast: s.study.includePast, drillOnly: s.study.drillOnly },
      },
    },
  }
}

/** Kiểm tra cấu trúc file nhập; trả về chuỗi lỗi hoặc null nếu hợp lệ (nhận cả file phiên bản 1). */
export function validateImport(obj) {
  if (!isObj(obj) || obj.app !== 'tthcm-ontap') return 'Không phải file tiến độ của ứng dụng này.'
  if (obj.version !== 1 && obj.version !== 2) return 'Phiên bản file không được hỗ trợ.'
  const d = obj.data
  if (!isObj(d) || !Array.isArray(d.history)) return 'File thiếu lịch sử thi thử.'
  for (const h of d.history) {
    if (!isObj(h) || typeof h.at !== 'number' || typeof h.score !== 'number') return 'Có lần thi trong file không hợp lệ.'
  }
  return null
}

/** mode: 'merge' (gộp các lần thi, bỏ trùng) hoặc 'replace' (thay toàn bộ lịch sử bằng file). */
export function importProgress(obj, mode) {
  const d = obj.data
  update((s) => {
    const seen = new Set()
    const history = [...d.history, ...(mode === 'merge' ? s.exam.history : [])]
      .filter((h) => isObj(h) && typeof h.at === 'number' && !seen.has(h.at) && seen.add(h.at))
      .sort((a, b) => b.at - a.at)
      .slice(0, HISTORY_LIMIT)
    const st = isObj(d.settings?.study) ? d.settings.study : {}
    return {
      ...s,
      theme: ['system', 'light', 'dark'].includes(d.theme) ? d.theme : s.theme,
      study: {
        ...s.study,
        chapter: validChapter(st.chapter) ? st.chapter : s.study.chapter,
        shuffle: typeof st.shuffle === 'boolean' ? st.shuffle : s.study.shuffle,
        includePast: typeof st.includePast === 'boolean' ? st.includePast : s.study.includePast,
        drillOnly: typeof st.drillOnly === 'boolean' ? st.drillOnly : s.study.drillOnly,
      },
      exam: { ...s.exam, history },
    }
  })
}

export function resetAll() {
  update(() => defaults())
}
