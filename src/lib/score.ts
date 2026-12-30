import type { Question } from './types'

const R = Math.PI / 180
export function distanceKm(a: [number, number], b: [number, number]) {
  const s = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(s))
}
const REVEAL = [1, .9, .8, .7, .6], CLUES = [1, .8, .6, .4]

/** Knight moves from a square such as "d4". */
export function knightMoves(sq: string) {
  const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1
  return [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].map(([x, y]) => [f + x, r + y]).filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8).map(([x, y]) => String.fromCharCode(97 + x) + (y + 1))
}
export function tapTargets(a: string): string[] {
  const [scene, x, sq] = a.split(':')
  return scene === 'chess' && x === 'N' ? knightMoves(sq) : [x]
}

/**
 * Turns a response into a score from 0 to 1.
 * Response by type: mc/odd {i, stage}, tf boolean, ord string[], pair Record<left,right>, sl number,
 * pin [lat,lng], country cc, sort Record<item,group>, clue {i, used}, multi boolean[], tap region.
 * null means the player ran out of time or gave up.
 */
export function score(q: Question, r: any): number {
  if (r === null || r === undefined) return 0
  switch (q.t) {
    case 'mc': case 'odd': return r.i === 0 ? REVEAL[Math.min(r.stage ?? 0, 4)] : 0
    case 'clue': return r.i === 0 ? CLUES[Math.min(r.used - 1, 3)] : 0
    case 'tf': case 'country': return r === q.a ? 1 : 0
    case 'tap': return tapTargets(q.a).includes(r) ? 1 : 0
    case 'ord': {
      const right = q.o!, n = right.length; let ok = 0, all = 0
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { all++; if (r.indexOf(right[i]) < r.indexOf(right[j])) ok++ }
      return ok === all ? 1 : Math.max(0, 2 * ok / all - 1) * .85
    }
    case 'pair': { const ok = q.a.filter(([l, x]: string[]) => r[l] === x).length; return ok / q.a.length }
    case 'sort': { let ok = 0, all = 0; for (const [g, items] of q.a) for (const i of items) { all++; if (r[i] === g) ok++ } return ok === all ? 1 : Math.max(0, 2 * ok / all - 1) }
    case 'multi': { const wrong = q.a.filter((x: boolean, i: number) => x !== !!r[i]).length; return Math.max(0, 1 - wrong * .34) }
    case 'sl': { const [lo, hi, st] = q.r!, err = Math.abs(r - q.a); return err <= Math.max(st, (hi - lo) * .01) + 1e-9 ? 1 : Math.max(0, 1 - err / (hi - lo) / .2) }
    case 'pin': { const km = distanceKm(r, q.a); return km <= 75 ? 1 : km > 4000 ? 0 : Math.exp(-(km - 75) / 900) }
  }
}
export const isRight = (q: Question, s: number) => q.t === 'clue' || q.v?.startsWith('reveal:') ? s > 0 : s >= .6
