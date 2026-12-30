import type { Attempt, Mode, Profile, ProgressMap, Question } from './lib/types'
import type { Backend, MyState } from './backend/types'
import { AppError } from './backend/types'
import { localBackend } from './backend/local'
import { cloudBackend } from './backend/cloud'
import { createStore, disk } from './lib/store'
import { next, points } from './lib/srs'
import { t } from './lib/i18n'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const api: Backend = url && key ? cloudBackend(url, key) : localBackend()

export type View =
  | { n: 'home' } | { n: 'friends'; board?: 'daily' } | { n: 'pool' } | { n: 'you' }
  | { n: 'cat'; id: string } | { n: 'person'; id: string } | { n: 'create' }
  | { n: 'quiz'; qs: Question[]; mode: Mode; title: string; color: string; day?: string; again?: () => Question[] }
  | { n: 'lobby'; code: string; bots: boolean }
interface S { status: 'loading' | 'auth' | 'new' | 'recover' | 'offline' | 'ready'; me: Profile | null; progress: ProgressMap; invite: string; stack: View[]; toast: string; online: boolean }
export const app = createStore<S>({ status: 'loading', me: null, progress: {}, invite: '', stack: [{ n: 'home' }], toast: '', online: true })

export const go = (v: View) => { app.set(s => ({ stack: [...s.stack, v] })); scrollTo(0, 0) }
export const back = () => app.set(s => ({ stack: s.stack.length > 1 ? s.stack.slice(0, -1) : s.stack }))
export const tab = (v: View) => app.set({ stack: [v] })
export const swap = (v: View) => app.set(s => ({ stack: [...s.stack.slice(0, -1), v] }))
let tt = 0
export const toast = (m: string) => { app.set({ toast: m }); clearTimeout(tt); tt = window.setTimeout(() => app.set({ toast: '' }), 3200) }

export function explain(e: unknown): string {
  const c = e instanceof AppError ? e.code : ''
  const m: Record<string, string> = {
    OFFLINE: 'You are offline. Check your connection and try again.', BAD_INVITE: 'That invite code is not right. Ask the person who invited you for the current one.', NAME_TAKEN: 'Someone already uses that name. Pick another.',
    INVALID_CREDENTIALS: 'That email and password do not match an account.', USER_ALREADY_EXISTS: 'This email already has an account. Sign in instead.', WEAK_PASSWORD: 'Use at least 8 characters for the password.', CONFIRM_EMAIL: 'Check your email and tap the link to finish, then sign in.',
    OVER_EMAIL_SEND_RATE_LIMIT: 'Too many emails were sent. Wait an hour and try again.', NO_LOBBY: 'There is no lobby with that code. It may have closed.', LOBBY_FULL: 'That lobby is full.', NO_QUESTIONS: 'No questions match those settings. Pick more categories or styles.', NOT_HOST: 'Only the host can do that.',
  }
  return t(m[c] ?? 'Something went wrong. Try again in a moment.')
}

/* Answers are saved on the phone first and sent when there is a connection. */
const boxKey = () => 'outbox.' + (app.get().me?.id ?? '')
let sending = false
export async function flush() {
  if (sending || !app.get().me) return; sending = true; const k = boxKey()
  try { while (true) { const all = disk.get<Attempt[]>(k, []); if (!all.length) break; const part = all.slice(0, 50); await api.submit(part); const ids = new Set(part.map(a => a.cid)); disk.set(k, disk.get<Attempt[]>(k, []).filter(a => !ids.has(a.cid))) } app.set({ online: true }) } catch { app.set({ online: false }) } finally { sending = false }
}
const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16))
export function record(q: Question, s: number, right: boolean, mode: Mode): number {
  const { me, progress } = app.get(); if (!me) return 0
  const now = Date.now(), p = progress[q.id], pts = points(q, p, s, right, me.id, now)
  app.set({ progress: { ...progress, [q.id]: next(p, s, right, now) } })
  disk.set(boxKey(), [...disk.get<Attempt[]>(boxKey(), []), { cid: uuid(), qid: q.id, s, right, mode, at: now }]); void flush(); cache(); return pts
}
const cache = () => { const { me, progress, invite } = app.get(); if (api.mode === 'cloud' && me) disk.set('state', { profile: me, progress, invite }) }

export async function start() {
  try {
    const pending = disk.get<MyState | null>('state', null); if (pending) { app.set({ me: pending.profile }); await flush() }
    const s = await api.load()
    if (s === 'new') return app.set({ status: 'new', me: null })
    if (!s) return app.set({ status: 'auth', me: null })
    app.set({ status: 'ready', me: s.profile, progress: s.progress, invite: s.invite ?? '', online: true }); cache(); void flush()
  } catch (e) {
    const c = disk.get<MyState | null>('state', null)
    if (c) { app.set({ status: 'ready', me: c.profile, progress: c.progress, invite: c.invite ?? '', online: false }) } else app.set({ status: 'offline' })
  }
}
export async function leave() { await flush(); await api.signOut(); disk.del('state'); app.set({ status: 'auth', me: null, progress: {}, stack: [{ n: 'home' }] }) }
api.onRecovery(() => app.set({ status: 'recover' }))
addEventListener('online', () => void flush())
document.addEventListener('visibilitychange', () => { if (!document.hidden) void flush() })
