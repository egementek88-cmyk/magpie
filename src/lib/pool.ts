import type { Progress, ProgressMap, Question } from './types'
import { CATS } from './cats'
import bundled from '../data/pool.json'

const map = new Map<string, Question>()
export const bundledPool = bundled as unknown as Question[]
bundledPool.forEach(q => map.set(q.id, q))
export let poolVersion = 0
/** Adds or removes questions that came from the server. */
export function mergePool(rows: { id: string; status: string; data: Question }[]) { for (const r of rows) r.status === 'approved' ? map.set(r.id, { ...r.data, id: r.id }) : map.delete(r.id); poolVersion++ }
export const getQ = (id: string) => map.get(id)
const live = (q: Question) => !q.x || q.x >= new Date().toISOString().slice(0, 10)
export const allQ = () => [...map.values()].filter(live)

export const KINDS = [['quick', 'Quick'], ['pictures', 'Pictures'], ['map', 'Map'], ['puzzles', 'Puzzles'], ['sound', 'Sound']] as const
export function kindOf(q: Question): string {
  const v = (q.v ?? '').replace('reveal:', '')
  if (q.t === 'pin' || q.t === 'country' || /^(hl|route)/.test(v)) return 'map'
  if (v.startsWith('audio')) return 'sound'
  if (v || q.t === 'tap' || q.o?.[0]?.startsWith('flag:')) return 'pictures'
  return ['mc', 'odd', 'tf'].includes(q.t) ? 'quick' : 'puzzles'
}
/** Photos live on Wikimedia. When they cannot load (offline or blocked), rounds skip them. */
export let photosWork = true
export const setPhotos = (v: boolean) => { photosWork = v }
export const usable = (q: Question) => photosWork || !q.v?.includes('photo:')

const styleOf = (q: Question) => { const k = kindOf(q); return k === 'pictures' || k === 'sound' ? k + (q.g ?? q.t) : k === 'map' ? q.t + (q.g ?? '') : q.t }
export const shuffle = <T,>(a: T[]) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

/** Builds a round: new questions first, spread over categories, subcategories and styles. */
export function pickRound(n: number, prog: ProgressMap, f: { cats?: string[]; subs?: string[]; kinds?: string[] } = {}, me = ''): Question[] {
  const ok = allQ().filter(q => usable(q) && q.by !== me && (!f.cats?.length || f.cats.includes(q.c)) && (!f.subs?.length || f.subs.includes(q.s)) && (!f.kinds?.length || f.kinds.includes(kindOf(q))))
  const now = Date.now(), rank = (p?: Progress) => !p ? 0 : p.due <= now ? 1 : 2
  const out: Question[] = [], used = new Set<string>()
  for (let tier = 0; tier < 3 && out.length < n; tier++) {
    const groups = new Map<string, Map<string, Question[]>>()
    for (const q of shuffle(ok.filter(q => rank(prog[q.id]) === tier))) { const g = groups.get(q.c) ?? new Map(); groups.set(q.c, g); const k = styleOf(q) + '|' + q.s + (q.g ?? ''); g.set(k, [...(g.get(k) ?? []), q]) }
    let cats = shuffle([...groups.keys()])
    while (out.length < n && cats.length) {
      for (const c of cats) {
        if (out.length >= n) break; const g = groups.get(c)!; const keys = [...g.keys()]
        // Styles used lately in this round become unlikely, so a round mixes maps, pictures, puzzles and plain questions.
        const count = (st: string) => out.reduce((a, q) => a + (styleOf(q) === st ? 1 : 0), 0), per = (st: string) => keys.filter(x => x.startsWith(st + '|')).length
        const wt = keys.map(x => { const st = x.split('|')[0]; return .22 ** count(st) / per(st) * (out.length && styleOf(out.at(-1)!) + '|' + out.at(-1)!.s + (out.at(-1)!.g ?? '') === x ? .05 : 1) }); let r = Math.random() * wt.reduce((a, b) => a + b, 0), ki = 0; while (ki < keys.length - 1 && (r -= wt[ki]) > 0) ki++
        const k = keys[ki], list = g.get(k)!, q = list.pop()!; if (!list.length) g.delete(k); if (!g.size) groups.delete(c); if (!used.has(q.id)) { used.add(q.id); out.push(q) }
      }
      cats = shuffle([...groups.keys()])
    }
  }
  return out
}
export const dueNow = (prog: ProgressMap) => Object.entries(prog).filter(([id, p]) => p.due <= Date.now() && map.has(id) && usable(map.get(id)!)).sort((a, b) => a[1].box - b[1].box || a[1].due - b[1].due).map(([id]) => map.get(id)!)
export const catTotals = () => { const m: Record<string, number> = Object.fromEntries(CATS.map(c => [c.id, 0])); allQ().forEach(q => m[q.c]++); return m }

/** Independent data that some questions were compared with. The builder repeats the comparisons it can make. */
export const CHECKS: Record<string, [string, string]> = {
  cia: ['CIA World Factbook data', 'https://github.com/factbook/factbook.json'],
  nasa: ['NASA Planetary Fact Sheet', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  oscars: ['Academy Awards data', 'https://github.com/DLu/oscar_data'],
  worldcup: ['Fjelstul World Cup Database', 'https://github.com/jfjelstul/worldcup'],
  wordnet: ['Princeton WordNet', 'https://wordnet.princeton.edu/'],
  trwordnet: ['Turkish WordNet', 'https://github.com/StarlangSoftware/TurkishWordNet-Js'],
  elements: ['Periodic table data', 'https://github.com/sjf8203/periodic-table-data'],
  naturalearth: ['Natural Earth map data', 'https://www.naturalearthdata.com/'],
  flags: ['flag-icons', 'https://github.com/lipis/flag-icons'],
}
/** Reference works for reading more. These are searches, not proof that the question was checked there. */
const LOOKUP: Record<string, [string, string]> = {
  space: ['NASA', 'https://www.nasa.gov/?search='], body: ['MedlinePlus', 'https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&v%3Asources=medlineplus-bundle&query='],
  maths: ['Wolfram MathWorld', 'https://mathworld.wolfram.com/search/?query='], philosophy: ['Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/search/searcher.py?query='],
  english: ['Merriam-Webster', 'https://www.merriam-webster.com/dictionary/'], turkish: ['Türk Dil Kurumu', 'https://sozluk.gov.tr/kelime/'],
}
const isWiki = (s: string) => /^w:|wikipedia\.org|wikimedia\.org/.test(s), host = (s: string) => { try { return new URL(s).hostname.replace('www.', '') } catch { return s } }
export interface Ref { kind: 'checked' | 'given' | 'look'; name: string; url: string }
/** Where to read on: what the question was checked with first, then a reference work, then Wikipedia. */
export function refsOf(q: Question): Ref[] {
  const out: Ref[] = [], s = q.src ?? '', pack = !q.byName && q.id !== 'draft'
  if (q.chk && CHECKS[q.chk]) out.push({ kind: 'checked', name: CHECKS[q.chk][0], url: CHECKS[q.chk][1] })
  if (s && !isWiki(s)) out.push({ kind: pack ? 'checked' : 'given', name: host(s), url: s })
  if (!pack) return out
  const term = (s.startsWith('w:') ? s.slice(2).replace(/ \(.*\)$/, '') : q.g === 'photo' ? q.o![0] : '').trim(); if (!term) return out
  const [name, url] = LOOKUP[q.c] ?? ['Britannica', 'https://www.britannica.com/search?query=']; out.push({ kind: 'look', name, url: url + encodeURIComponent(term) })
  if (q.c !== 'english' && q.c !== 'turkish') out.push({ kind: 'look', name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?title=Special:Search&go=Go&search=' + encodeURIComponent(s.startsWith('w:') ? s.slice(2) : term) })
  return out
}
/** Photos need a visible credit. */
export const photoCredit = (q: Question) => q.v?.includes('photo:') && !q.v.includes('data:') ? q.src : undefined
