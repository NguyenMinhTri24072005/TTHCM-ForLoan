import bankData from '../data/questions.json'
import pastData from '../data/pastExam.json'

export const CHAPTERS = [1, 2, 3, 4, 5, 6]

export const CHAPTER_TITLES = {
  1: 'Khái niệm, đối tượng, ý nghĩa học tập',
  2: 'Cơ sở, quá trình hình thành và phát triển',
  3: 'Độc lập dân tộc và chủ nghĩa xã hội',
  4: 'Đảng Cộng sản và Nhà nước của dân, do dân, vì dân',
  5: 'Đại đoàn kết dân tộc và đoàn kết quốc tế',
  6: 'Văn hóa, đạo đức, con người',
}

export const TYPE_LABELS = {
  concept: 'Khái niệm',
  timeline: 'Mốc năm',
  number: 'Con số',
  quote: 'Trích dẫn',
  past: 'Đề tham khảo',
}

export const EXAM_SIZE = 40
export const EXAM_MINUTES = 50

/** Câu hỏi trong ngân hàng (126 câu) đã chuẩn hóa về một dạng chung. */
export const BANK = bankData.map((q) => ({
  key: q.id,
  source: 'bank',
  chapter: q.chapter,
  type: q.type,
  question: q.question,
  correct: q.correct_answer,
  distractors: q.distractors,
  explanation: q.explanation,
  tip: q.tip,
}))

/** Đề tham khảo (40 câu), giữ thứ tự A–D như đề giấy. */
export const PAST = pastData.questions.map((q) => {
  const letters = ['A', 'B', 'C', 'D']
  const correct = q.options[q.answer]
  const parts = []
  parts.push(
    q.answerSource === 'circled'
      ? 'Đáp án được khoanh tay trên đề giấy.'
      : 'Đáp án suy ra từ tài liệu ôn tập (đề giấy không khoanh sẵn).',
  )
  if (q.note) parts.push(q.note)
  return {
    key: `p-${String(q.id).padStart(2, '0')}`,
    source: 'past',
    chapter: null,
    type: 'past',
    question: q.question,
    correct,
    distractors: letters.filter((l) => l !== q.answer).map((l) => q.options[l]),
    orderedOptions: letters.map((l) => q.options[l]),
    explanation: parts.join(' '),
    tip: null,
  }
})

export const BY_KEY = new Map([...BANK, ...PAST].map((q) => [q.key, q]))

export function getQuestion(key) {
  return BY_KEY.get(key) ?? null
}

/** Fisher–Yates: trả về bản sao đã xáo trộn, không đổi mảng gốc. */
export function shuffle(list) {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 4 đáp án (1 đúng + 3 nhiễu) với vị trí xáo trộn ngẫu nhiên. */
export function shuffledOptions(q) {
  return shuffle([
    { text: q.correct, correct: true },
    ...q.distractors.map((text) => ({ text, correct: false })),
  ])
}

export function isDrill(q) {
  return q.type === 'number' || q.type === 'timeline'
}

export function chapterCounts(predicate = () => true) {
  const counts = { all: 0 }
  for (const c of CHAPTERS) counts[c] = 0
  for (const q of BANK) {
    if (!predicate(q)) continue
    counts.all += 1
    counts[q.chapter] += 1
  }
  return counts
}

/** Danh sách key theo bộ lọc chương/loại. */
export function filterKeys(chapter, predicate = () => true) {
  return BANK.filter((q) => predicate(q) && (chapter === 'all' || q.chapter === chapter)).map((q) => q.key)
}

/** Đề thi thử: 'past' = đề tham khảo, 'random' = 40 câu ngẫu nhiên từ ngân hàng. */
export function buildExamItems(kind) {
  if (kind === 'past') {
    return PAST.map((q) => ({
      key: q.key,
      options: q.orderedOptions,
      correctIndex: q.orderedOptions.indexOf(q.correct),
    }))
  }
  return shuffle(BANK)
    .slice(0, EXAM_SIZE)
    .map((q) => {
      const opts = shuffledOptions(q)
      return { key: q.key, options: opts.map((o) => o.text), correctIndex: opts.findIndex((o) => o.correct) }
    })
}

export function formatScore(n) {
  return (Math.round(n * 100) / 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

/** Tạo phiên luyện tập từ danh sách key (bỏ key không còn tồn tại). */
export function makeSession(keys, shuffleOn) {
  const order = keys.filter((k) => getQuestion(k))
  return { order: shuffleOn ? shuffle(order) : order, idx: 0, results: {} }
}
