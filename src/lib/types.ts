export type QType = 'mc' | 'odd' | 'tf' | 'ord' | 'pair' | 'sl' | 'pin' | 'country' | 'sort' | 'clue' | 'multi' | 'tap'

/** One question. Keys are short because the whole pool travels to every phone. */
export interface Question {
  id: string
  c: string                 // category
  s: string                 // subcategory
  g?: string                // generator group, used to keep a round varied
  t: QType
  d: 1 | 2 | 3              // difficulty
  q: string                 // prompt
  o?: string[]              // options; for mc/odd/clue the first is the right one; for ord they are in order
  a?: any                   // answer, depends on type
  r?: [number, number, number] // slider min, max, step
  u?: string                // slider unit
  l?: [string, string]      // labels for the ends of an order
  k?: string[]              // clues
  label?: string            // name of a pinned place
  v?: string                // visual or audio, e.g. "flag:TR", "reveal:photo:x.jpg", "audio:morse:SOS"
  ex: string                // short explanation, shown at once
  m?: string                // longer explanation, behind "Look into it"
  chk?: string              // independent data this question was compared with, see CHECKS in pool.ts
  src?: string              // "w:Title" for Wikipedia or a URL
  x?: string                // expires on this date
  by?: string               // author id for questions made in the app
  byName?: string
}

export interface Progress { box: number; due: number; seen: number; first: number; last: number }
export type ProgressMap = Record<string, Progress>
export interface Avatar { icon: string; color: string }
export interface Profile { id: string; name: string; avatar: Avatar; admin?: boolean }

export interface Attempt { cid: string; qid: string; s: number; right: boolean; mode: Mode; at: number }
export type Mode = 'practice' | 'review' | 'daily' | 'lobby'

export interface CatStat { n: number; sum: number; credit: number }
export interface BoardRow {
  id: string; name: string; avatar: Avatar
  week: number; total: number; rating: number; answered: number; mastered: number; streak: number
  daily: { score: number; marks: number[] } | null
  cats: Record<string, CatStat>
  sample?: boolean
}
export interface Daily { day: string; ids: string[]; mine: { score: number; marks: number[] } | null }

export interface LobbySettings { cats: string[]; kinds: string[]; count: number; seconds: number }
export interface LobbyPlayer { id: string; name: string; avatar: Avatar; points: number; answered: boolean; last: number | null; lastPoints: number; gone?: boolean }
export interface LobbyState {
  code: string; host: string; settings: LobbySettings
  phase: 'waiting' | 'question' | 'reveal' | 'done'
  index: number; total: number; qid: string | null
  /** milliseconds left in this phase, measured by the server */
  left: number
  players: LobbyPlayer[]
}
export interface PoolRow { id: string; status: 'pending' | 'approved' | 'rejected'; data: Question; by: string | null; byName: string | null; note?: string }
export interface Report { id: number; qid: string; note: string; byName: string; at: string }
