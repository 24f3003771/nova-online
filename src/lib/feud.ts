/** Reverse Feud: the audience sees an absurd solution and guesses the problems behind it. No points and no winner. */
export type Question = { solution: string; problems: string[] }

export const MAX_QUESTIONS = 40
export const MAX_PROBLEMS = 8

/** The questions as text: the solution on a line, each problem below it after a dash, an empty line between questions. */
export const writeQuestions = (questions: Question[]) =>
  questions.map((q) => [q.solution, ...q.problems.map((p) => `- ${p}`)].join('\n')).join('\n\n')

export function readQuestions(text: string): { questions: Question[] } | { error: string } {
  const questions: Question[] = []
  for (const line of String(text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const problem = /^[-•–]\s*(.*)$/.exec(line)
    if (!problem) questions.push({ solution: line, problems: [] })
    else if (!questions.length) return { error: 'Write the solution first, then its problems below it' }
    else if (problem[1]) questions[questions.length - 1].problems.push(problem[1])
  }
  if (!questions.length) return { error: 'There are no questions yet' }
  if (questions.length > MAX_QUESTIONS) return { error: `At most ${MAX_QUESTIONS} questions fit` }
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    if (q.solution.length > 300) return { error: `The solution of question ${i + 1} is longer than 300 characters` }
    if (!q.problems.length) return { error: `Question ${i + 1} has no problems. Start each problem with a dash (-)` }
    if (q.problems.length > MAX_PROBLEMS) return { error: `Question ${i + 1} has more than ${MAX_PROBLEMS} problems` }
    if (q.problems.some((p) => p.length > 120)) return { error: `A problem of question ${i + 1} is longer than 120 characters` }
  }
  return { questions }
}

/**
 * What the live screen shows. The desk writes it to the browser's storage and the live window, in the same browser, follows.
 * at: which question, -1 for the title, the number of questions for the goodbye. wrong: how often "Not on the board" was pressed.
 */
export type Show = { at: number; open: number[]; wrong: number; ends: number | null }
export const START: Show = { at: -1, open: [], wrong: 0, ends: null }
const KEY = 'nova-reverse-feud'

export function readShow(): Show {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '')
    if (Number.isInteger(kept?.at) && Array.isArray(kept.open)) return { ...START, ...kept }
  } catch { /* nothing kept yet */ }
  return START
}
export const keepShow = (show: Show) => { try { localStorage.setItem(KEY, JSON.stringify(show)) } catch { /* storage is off */ } }
/** Calls back when the other window changed something. */
export function followShow(changed: (show: Show) => void) {
  const on = (e: StorageEvent) => { if (e.key === KEY) changed(readShow()) }
  window.addEventListener('storage', on)
  return () => window.removeEventListener('storage', on)
}
