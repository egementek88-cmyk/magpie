import type { Attempt, BoardRow, Profile, ProgressMap, Question, PoolRow } from '../lib/types'
import { disk } from '../lib/store'
import { allQ, getQ, mergePool } from '../lib/pool'
import { credit, MASTERED, next, points, rating } from '../lib/srs'
import { CATS } from '../lib/cats'
import { AppError, type Backend } from './types'
import { botLobby } from './bots'

/** Everything on one device: used for the preview and until Supabase keys are set. */
interface Rec { profile: Profile; progress: ProgressMap; log: { at: number; p: number }[]; daily: Record<string, { score: number; marks: number[] }>; mine: PoolRow[] }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d }

function sample(name: string, icon: string, color: string, week: number, r: number, seed: number, streak: number, marks: number[]): BoardRow {
  const cats = Object.fromEntries(CATS.map((c, i) => { const v = ((i * 37 + seed * 53) % 100) / 100; return [c.id, { n: Math.round(6 + v * 30), sum: .3 + v * .6, credit: Math.round((4 + v * 24) * r / 700) }] }))
  return { id: 's' + seed, name, avatar: { icon, color }, week, total: week * 4, rating: r, answered: 260 + seed * 40, mastered: 150 + seed * 25, streak, daily: marks.length ? { score: marks.reduce((a, b) => a + b, 0) * 100, marks } : null, cats, sample: true }
}
const SAMPLES = [sample('Deniz', 'space', '#8DB4FF', 640, 688, 1, 9, [1, 1, 0, 1, 1, .5, 1, 0, 1, 1]), sample('Lena', 'music', '#F7A8C4', 415, 731, 2, 4, [1, 0, 1, 1, 1, 1, 0, 1, 1, 1]), sample('Máté', 'games', '#86CC5E', 280, 604, 3, 2, [])]

export function localBackend(): Backend {
  let r = disk.get<Rec | null>('local', null); if (r) mergePool(r.mine)
  const save = () => disk.set('local', r), need = () => { if (!r) throw new AppError('SIGNED_OUT'); return r }
  const row = (): BoardRow => {
    const x = need(), cats: BoardRow['cats'] = {}; let sum = 0, w = 0, m = 0
    for (const [id, p] of Object.entries(x.progress)) { const q = getQ(id); if (!q || q.by === x.profile.id) continue; const c = cats[q.c] ??= { n: 0, sum: 0, credit: 0 }; c.n++; c.sum += p.first; c.credit += credit(p.box); sum += q.d * p.first; w += q.d; if (p.box >= MASTERED) m++ }
    for (const c of Object.values(cats)) c.sum /= c.n
    const days = new Set(x.log.map(l => dayKey(new Date(l.at)))); let streak = 0; const d = new Date(); if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1) }
    return { id: x.profile.id, name: x.profile.name, avatar: x.profile.avatar, week: x.log.filter(l => l.at >= weekStart()).reduce((a, l) => a + l.p, 0), total: x.log.reduce((a, l) => a + l.p, 0), rating: rating(sum, w), answered: Object.keys(x.progress).length, mastered: m, streak, daily: x.daily[dayKey()] ?? null, cats }
  }
  return {
    mode: 'local',
    async load() { return r ? { profile: r.profile, progress: r.progress } : null },
    async signUp() { }, async signIn() { }, async signOut() { r = null; disk.del('local') },
    async createProfile(name, avatar) { r = { profile: { id: 'me', name, avatar, admin: true }, progress: {}, log: [], daily: {}, mine: [] }; save() },
    async updateProfile(name, avatar) { need().profile = { ...need().profile, name, avatar }; save() },
    async forgot() { }, async setPassword() { }, onRecovery() { },
    async submit(list: Attempt[]) { const x = need(); for (const a of list) { const q = getQ(a.qid); if (!q) continue; const p = x.progress[a.qid]; x.log.push({ at: a.at, p: points(q, p, a.s, a.right, x.profile.id, a.at) }); x.progress = { ...x.progress, [a.qid]: next(p, a.s, a.right, a.at) } } save() },
    async leaderboard() { return [row(), ...SAMPLES] },
    async daily() {
      const day = dayKey(); let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0
      const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32, by = CATS.map(c => allQ().filter(q => q.c === c.id && !q.v?.includes('photo:') && !q.by)), cats = by.map(l => [rnd(), l] as const).sort((a, b) => a[0] - b[0]).slice(0, 10)
      return { day, ids: cats.map(([, l], i) => { const alt = l.filter(q => q.t !== 'mc' || q.v), from = i % 3 && alt.length ? alt : l; return from[Math.floor(rnd() * from.length)].id }), mine: r?.daily[day] ?? null }
    },
    async submitDaily(day, marks) { need().daily[day] ??= { score: Math.round(marks.reduce((a, b) => a + b, 0) * 100), marks }; save() },
    async createQuestion(q: Question) { const x = need(), id = 'u' + Math.random().toString(36).slice(2, 12), row: PoolRow = { id, status: 'approved', by: 'me', byName: x.profile.name, data: { ...q, id, by: 'me', byName: x.profile.name } }; x.mine = [row, ...x.mine]; mergePool([row]); save(); return 'approved' },
    async myQuestions() { return need().mine }, async queue() { return { pending: [], reports: [] } }, async moderate(id, status) { need().mine = need().mine.map(q => q.id === id ? { ...q, status } : q); mergePool(need().mine); save() },
    async report() { }, async closeReport() { }, async authors() { const x = need(), n = x.mine.filter(q => q.status === 'approved').length; return n ? [{ name: x.profile.name, n }] : [] }, async newInvite() { return '' },
    lobby: botLobby(() => need().profile),
  }
}
