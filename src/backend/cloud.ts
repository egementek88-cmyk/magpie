import { createClient } from '@supabase/supabase-js'
import type { BoardRow, Daily, LobbyState, PoolRow, ProgressMap, Report } from '../lib/types'
import { disk } from '../lib/store'
import { bundledPool, mergePool } from '../lib/pool'
import meta from '../data/meta.json'
import { AppError, type Backend, type MyState } from './types'

export function cloudBackend(url: string, key: string): Backend {
  const sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'magpie.auth' } })
  const rpc = async <T,>(fn: string, args: Record<string, unknown> = {}): Promise<T> => {
    const { data, error } = await sb.rpc(fn, args)
    if (error) throw new AppError(/^[A-Z_]+$/.test(error.message) ? error.message : /fetch|network|load failed/i.test(error.message) ? 'OFFLINE' : 'SERVER', error.message)
    return data as T
  }
  const auth = (e: { message: string; code?: string; name?: string } | null) => { if (e) throw new AppError(/fetch|network|load failed/i.test(e.message) ? 'OFFLINE' : (e.code ?? '').toUpperCase() || 'AUTH', e.message) }
  type Raw = { profile: MyState['profile']; invite: string; pack: number; progress: Record<string, number[]> }
  /** The first admin device to run a newer version of the app copies its question packs into the database. */
  const syncPack = async (s: Raw) => { if (!s.profile.admin || meta.v <= s.pack) return; for (let i = 0; i < bundledPool.length; i += 150) await rpc('pool_import', { p_items: bundledPool.slice(i, i + 150) }); await rpc('pool_imported', { p_ids: bundledPool.map(q => q.id), p_version: meta.v }) }
  const syncPool = async () => { const c = disk.get<{ at: string; rows: PoolRow[] }>('pool', { at: '1970-01-01', rows: [] }), n = await rpc<{ at: string; rows: PoolRow[] }>('pool_since', { p_at: c.at }), m = new Map(c.rows.map(r => [r.id, r])); n.rows.forEach(r => m.set(r.id, r)); mergePool([...m.values()]); disk.set('pool', { at: n.at, rows: [...m.values()] }) }
  mergePool(disk.get<{ rows: PoolRow[] }>('pool', { rows: [] }).rows)
  return {
    mode: 'cloud',
    async load() {
      const { data } = await sb.auth.getSession(); if (!data.session) return null
      const s = await rpc<Raw | null>('my_state'); if (!s) return 'new'
      await syncPack(s); await syncPool()
      const progress: ProgressMap = {}; for (const id in s.progress) { const [box, due, seen, first, last] = s.progress[id]; progress[id] = { box, due, seen, first, last } }
      return { profile: s.profile, invite: s.invite, progress }
    },
    async signUp(p) { const { data, error } = await sb.auth.signUp(p); auth(error); if (!data.session) throw new AppError('CONFIRM_EMAIL') },
    async signIn(p) { auth((await sb.auth.signInWithPassword(p)).error) },
    async signOut() { await sb.auth.signOut({ scope: 'local' }); disk.del('pool') },
    async createProfile(name, avatar, invite) { await rpc('create_profile', { p_name: name, p_avatar: avatar, p_invite: invite }) },
    async updateProfile(name, avatar) { await rpc('update_profile', { p_name: name, p_avatar: avatar }) },
    async forgot(email) { auth((await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })).error) },
    async setPassword(password) { auth((await sb.auth.updateUser({ password })).error) },
    onRecovery(f) { sb.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') f() }) },
    async submit(a) { if (a.length) await rpc('submit_attempts', { p_items: a }) },
    leaderboard: () => rpc<BoardRow[]>('leaderboard'), daily: () => rpc<Daily | null>('daily_get'), submitDaily: (day, marks) => rpc('daily_submit', { p_day: day, p_marks: marks }),
    async createQuestion(q) { const s = await rpc<'approved' | 'pending'>('question_create', { p_data: q }); await syncPool(); return s },
    myQuestions: () => rpc<PoolRow[]>('questions_mine'), queue: () => rpc<{ pending: PoolRow[]; reports: Report[] }>('questions_queue'),
    async moderate(id, status, note) { await rpc('question_moderate', { p_id: id, p_status: status, p_note: note ?? null }); await syncPool() },
    report: (qid, note) => rpc('report_question', { p_qid: qid, p_note: note }), closeReport: id => rpc('report_close', { p_id: id }), authors: () => rpc('pool_authors'), newInvite: () => rpc('new_invite'),
    lobby: {
      create: s => rpc('lobby_create', { p_settings: s }), async join(c) { await rpc('lobby_join', { p_code: c }) }, state: c => rpc<LobbyState>('lobby_state', { p_code: c }), settings: (c, s) => rpc('lobby_settings', { p_code: c, p_settings: s }),
      start: c => rpc('lobby_start', { p_code: c }), answer: (c, i, s) => rpc('lobby_answer', { p_code: c, p_idx: i, p_s: s }), leave: c => rpc('lobby_leave', { p_code: c }), again: c => rpc('lobby_again', { p_code: c }),
    },
  }
}
