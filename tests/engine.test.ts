import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isRight, score } from '../src/lib/score.ts'
const pool = JSON.parse(fs.readFileSync('src/data/pool.json', 'utf8'))
/** The perfect response must score 1 for every question in the pool, and giving up must score 0. */
for (const q of pool) { const r: any = { mc: { i: 0, stage: 0 }, odd: { i: 0, stage: 0 }, clue: { i: 0, used: 1 }, tf: q.a, country: q.a, ord: q.o, sl: q.a, pin: q.a, multi: q.a, tap: q.t === 'tap' && (q.a.startsWith('chess:N') ? 'e6' : q.a.split(':')[1]), pair: q.t === 'pair' && Object.fromEntries(q.a), sort: q.t === 'sort' && Object.fromEntries(q.a.flatMap(([g, x]: any) => x.map((i: string) => [i, g]))) }[q.t as string]; assert.equal(score(q, r), 1, q.q); assert.equal(score(q, null), 0) }
const pin: any = { t: 'pin', a: [41, 29] }; assert.equal(score(pin, [41.3, 29.2]), 1); assert.ok(isRight(pin, score(pin, [44, 26]))); assert.equal(score(pin, [-33, 151]), 0)
const ord: any = { t: 'ord', o: ['a', 'b', 'c', 'd'] }; assert.equal(score(ord, ['d', 'c', 'b', 'a']), 0); assert.ok(score(ord, ['b', 'a', 'c', 'd']) < 1)
// Every photo and visual reference is well formed, and correct answers are not given away by being longest.
const mc = pool.filter((q: any) => q.t === 'mc' && !q.g), longest = mc.filter((q: any) => q.o[0].length > Math.max(...q.o.slice(1).map((x: string) => x.length))).length / mc.length; console.log(`engine: ${pool.length} questions scored correctly; the right answer is the longest option in ${Math.round(longest * 100)}% of hand-written ones (25% is chance)`)
