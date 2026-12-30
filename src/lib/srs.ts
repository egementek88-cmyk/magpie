import type { Progress, Question } from './types'
const DAY = 864e5
/** Days until a question returns, by box. A miss goes to box 0 and comes back tomorrow. */
export const GAPS = [1, 3, 10, 30, 90]
export const MASTERED = 3

export function next(p: Progress | undefined, s: number, right: boolean, now = Date.now()): Progress {
  if (!p) { const box = right ? 3 : 0; return { box, due: now + GAPS[box] * DAY, seen: 1, first: s, last: s } }
  // Answering early never pushes a question further away, but a miss always counts.
  const box = !right ? 0 : now >= p.due ? Math.min(4, p.box + 1) : p.box
  return { box, due: right && now < p.due ? p.due : now + GAPS[box] * DAY, seen: p.seen + 1, first: p.first, last: s }
}
/** Points: the first try counts most, and recovering a missed question when it is due earns a little. */
export function points(q: Question, p: Progress | undefined, s: number, right: boolean, me: string, now = Date.now()) {
  if (q.by && q.by === me) return 0
  if (!p) return Math.round(10 * q.d * s)
  return right && p.box === 0 && now >= p.due ? 3 * q.d : 0
}
export const credit = (box: number) => [0, .25, .5, 1, 1][box]
/** Accuracy on first tries, weighted by difficulty, pulled towards 300 until there is enough evidence. */
export const rating = (sum: number, weight: number) => Math.round(1000 * (sum + 30 * .3) / (weight + 30))
