import type { LobbyPlayer, LobbySettings, LobbyState, Profile } from '../lib/types'
import { pickRound } from '../lib/pool'
import { AppError, type LobbyApi } from './types'

/** A lobby that runs on this device against computer players. Same interface and timing as an online one. */
const BOTS = [{ id: 'b1', name: 'Bot Ada', icon: 'maths', color: '#FFD23F', skill: .5 }, { id: 'b2', name: 'Bot Clio', icon: 'history', color: '#F39A4A', skill: .62 }, { id: 'b3', name: 'Bot Otto', icon: 'tech', color: '#B5A2F2', skill: .74 }]
interface L { s: LobbyState; ids: string[]; at: number; ans: Record<string, { s: number; p: number }>; plan: Record<string, number> }
export function botLobby(me: () => Profile): LobbyApi {
  let l: L | null = null
  const get = () => { if (!l) throw new AppError('NO_LOBBY'); return l }
  const begin = (i: number) => { const x = get(); x.s.index = i; x.s.qid = x.ids[i]; x.s.phase = 'question'; x.at = performance.now(); x.ans = {}; x.plan = Object.fromEntries(BOTS.map(b => [b.id, (.18 + Math.random() * .6) * x.s.settings.seconds * 1000])) }
  const put = (id: string, s: number, t: number) => { const x = get(); if (x.ans[id]) return; x.ans[id] = { s, p: Math.round(s * (700 + 300 * Math.max(0, 1 - t / (x.s.settings.seconds * 1000)))) } }
  const tick = () => {
    const x = get(), t = performance.now() - x.at, S = x.s
    if (S.phase === 'question') {
      for (const b of BOTS) if (t >= x.plan[b.id]) put(b.id, Math.random() < b.skill ? 1 : 0, x.plan[b.id])
      if (S.players.every(p => x.ans[p.id]) || t > S.settings.seconds * 1000 + 800) { S.phase = 'reveal'; x.at = performance.now(); S.players.forEach(p => { const a = x.ans[p.id]; p.last = a?.s ?? null; p.lastPoints = a?.p ?? 0; p.points += p.lastPoints }) }
    } else if (S.phase === 'reveal' && t > 8000) { if (S.index + 1 >= x.ids.length) S.phase = 'done'; else begin(S.index + 1) }
    S.left = Math.max(0, (S.phase === 'question' ? S.settings.seconds * 1000 : 8000) - (performance.now() - x.at))
    S.players = S.players.map(p => ({ ...p, answered: !!x.ans[p.id] }))
    return { ...S }
  }
  return {
    async create(settings: LobbySettings) {
      const p = me(), mk = (id: string, name: string, icon: string, color: string): LobbyPlayer => ({ id, name, avatar: { icon, color }, points: 0, answered: false, last: null, lastPoints: 0 })
      l = { ids: [], at: 0, ans: {}, plan: {}, s: { code: 'BOTS', host: p.id, settings, phase: 'waiting', index: 0, total: 0, qid: null, left: 0, players: [mk(p.id, p.name, p.avatar.icon, p.avatar.color), ...BOTS.map(b => mk(b.id, b.name, b.icon, b.color))] } }
      return 'BOTS'
    },
    async join() { throw new AppError('NO_LOBBY') }, async state() { return tick() }, async settings(_c, s) { get().s.settings = s },
    async start() { const x = get(); x.ids = pickRound(x.s.settings.count, {}, x.s.settings).map(q => q.id); if (!x.ids.length) throw new AppError('NO_QUESTIONS'); x.s.total = x.ids.length; x.s.players.forEach(p => { p.points = 0 }); begin(0) },
    async answer(_c, i, s) { const x = get(); if (x.s.phase === 'question' && x.s.index === i) put(me().id, s, performance.now() - x.at) },
    async leave() { l = null }, async again() { const x = get(); x.s.phase = 'waiting'; x.s.players.forEach(p => { p.points = 0; p.last = null; p.lastPoints = 0 }) },
  }
}
