import type { Attempt, Avatar, BoardRow, Daily, LobbySettings, LobbyState, PoolRow, Profile, ProgressMap, Question, Report } from '../lib/types'
export interface MyState { profile: Profile; progress: ProgressMap; invite?: string }
export interface LobbyApi {
  create(s: LobbySettings): Promise<string>; join(code: string): Promise<void>; state(code: string): Promise<LobbyState>
  settings(code: string, s: LobbySettings): Promise<void>; start(code: string): Promise<void>; answer(code: string, index: number, s: number): Promise<void>
  leave(code: string): Promise<void>; again(code: string): Promise<void>
}
export interface Backend {
  mode: 'local' | 'cloud'
  /** null: signed out. 'new': signed in but without a player profile yet. */
  load(): Promise<MyState | null | 'new'>
  signUp(p: { email: string; password: string }): Promise<void>
  signIn(p: { email: string; password: string }): Promise<void>
  signOut(): Promise<void>
  createProfile(name: string, avatar: Avatar, invite: string): Promise<void>
  updateProfile(name: string, avatar: Avatar): Promise<void>
  forgot(email: string): Promise<void>; setPassword(p: string): Promise<void>; onRecovery(f: () => void): void
  submit(a: Attempt[]): Promise<void>
  leaderboard(): Promise<BoardRow[]>
  daily(): Promise<Daily | null>; submitDaily(day: string, marks: number[]): Promise<void>
  createQuestion(q: Question): Promise<'approved' | 'pending'>; myQuestions(): Promise<PoolRow[]>
  queue(): Promise<{ pending: PoolRow[]; reports: Report[] }>; moderate(id: string, status: 'approved' | 'rejected', note?: string): Promise<void>
  report(qid: string, note: string): Promise<void>; closeReport(id: number): Promise<void>
  authors(): Promise<{ name: string; n: number }[]>; newInvite(): Promise<string>
  lobby: LobbyApi
}
/** Errors the screens know how to explain. */
export class AppError extends Error { constructor(public code: string, m?: string) { super(m ?? code) } }
