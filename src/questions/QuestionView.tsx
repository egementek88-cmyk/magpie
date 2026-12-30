import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Question } from '../lib/types'
import { shuffle } from '../lib/pool'
import { fx } from '../lib/sound'
import { t } from '../lib/i18n'
import { flagUrl, stageAt, Visual } from '../ui/Visual'
import { Scene } from '../ui/Scenes'
import { WorldMap } from '../ui/WorldMap'
import { Icon, Obj } from '../ui/Objects'
import countries from '../data/countries.json'
import { distanceKm } from '../lib/score'

export const countryName = (cc: string) => (countries as Record<string, string>)[cc] ?? t('a disputed or dependent territory')

export function fmt(q: Question, n: number) {
  if (q.u === 'BC') return n + ' BC'
  const s = q.r![2] < 1 ? n.toFixed(String(q.r![2]).split('.')[1].length) : q.u ? n.toLocaleString('en') : String(n)
  return q.u ? `${s} ${q.u}` : s
}
/** The right answer in words, for the feedback panel. */
export function answerText(q: Question): string {
  switch (q.t) {
    case 'mc': case 'odd': case 'clue': return q.o![0].startsWith('flag:') ? '' : q.o![0]
    case 'tf': return q.a ? t('True') : t('False')
    case 'sl': return fmt(q, q.a)
    case 'pin': return q.label ?? ''
    case 'country': return countryName(q.a)
    case 'multi': return q.o!.filter((_, i) => q.a[i]).join(', ')
    case 'ord': return q.o!.join(', ')
    case 'pair': return q.a.map((x: string[]) => x.join(': ')).join(', ')
    case 'sort': return q.a.map((x: [string, string[]]) => `${x[0]}: ${x[1].join(', ')}`).join('. ')
    default: return ''
  }
}

interface Props { q: Question; shown: boolean; answered: boolean; response: any; onAnswer: (r: any) => void }
export function QuestionView(p: Props) {
  const { q, shown } = p, t0 = useRef(performance.now())
  const Body = { mc: Choice, odd: Choice, clue: Clues, tf: TrueFalse, ord: Order, pair: Pairs, sl: Slide, pin: Pin, country: Country, sort: Sort, multi: Multi, tap: Tap }[q.t]
  const long = q.q.length > 90
  return <div className={`question t-${q.t}`}>
    <h1 className={long ? 'long' : ''}>{q.t === 'tf' && <small>{t('True or false?')}</small>}{q.t === 'odd' && !/^Which one|^In which/.test(q.q) && <small>{t('Odd one out')}</small>}{q.q}</h1>
    {q.v && <Visual v={q.v} shown={shown || p.answered} />}
    {!q.v && ['mc', 'odd', 'tf', 'sl', 'multi', 'ord', 'pair', 'sort', 'clue'].includes(q.t) && <div className="emblem" aria-hidden="true"><Obj id={q.c} /></div>}
    <Body {...p} stage={() => q.v?.startsWith('reveal:') ? stageAt(performance.now() - t0.current) : 0} />
  </div>
}
type BP = Props & { stage: () => number }
const Check = ({ on, go, children }: { on: boolean; go: () => void; children?: ReactNode }) => <button className="btn check" disabled={!on} onClick={go}>{children ?? t('Check')}</button>

function Options({ o, order, pick, right, onPick, locked }: { o: string[]; order: number[]; pick: number | null; right: number | null; onPick: (i: number) => void; locked: boolean }) {
  const flag = o[0].startsWith('flag:'), grid = flag || o.every(x => x.length <= 24 && x.split(' ').every(w => w.length <= 13))
  return <div className={'tray ' + (grid ? 'two' : 'one') + (o.length === 2 ? ' pair' : '')}>
    {order.map(i => <button key={i} disabled={locked} aria-label={flag ? t('Flag option') : undefined} className={'cell' + (right === i ? ' ok' : right !== null && pick === i ? ' no' : pick === i ? ' on' : right !== null ? ' dim' : '')} onClick={() => { fx('tap'); onPick(i) }}>
      {flag ? <img src={flagUrl(o[i].slice(5))} alt="" /> : <span>{o[i]}</span>}{right === i && <Icon n="check" size={20} />}{right !== null && right !== i && pick === i && <Icon n="close" size={20} />}
    </button>)}
  </div>
}
function useOrder(q: Question) { return useMemo(() => shuffle(q.o!.map((_, i) => i)), [q.id]) }
function Choice({ q, shown, answered, response, onAnswer, stage }: BP) {
  return <Options o={q.o!} order={useOrder(q)} pick={response?.i ?? null} right={shown ? 0 : null} locked={answered || shown} onPick={i => onAnswer({ i, stage: stage() })} />
}
function TrueFalse({ q, shown, answered, response, onAnswer }: BP) {
  return <div className="tray two pair big">{[true, false].map(v => <button key={String(v)} disabled={answered || shown} className={'cell' + (shown ? q.a === v ? ' ok' : response === v ? ' no' : ' dim' : response === v ? ' on' : '')} onClick={() => { fx('tap'); onAnswer(v) }}><span>{v ? t('True') : t('False')}</span></button>)}</div>
}
function Clues({ q, shown, answered, response, onAnswer }: BP) {
  const [n, setN] = useState(1), order = useOrder(q), all = shown || answered
  return <><ol className="clues">{q.k!.map((c, i) => <li key={i} className={i < n || all ? 'open' : ''}>{i < n || all ? c : i === n ? <button onClick={() => { fx('tap'); setN(n + 1) }}>{t('Show clue {n}', { n: i + 1 })}</button> : null}</li>)}</ol>
    <Options o={q.o!} order={order} pick={response?.i ?? null} right={shown ? 0 : null} locked={all} onPick={i => onAnswer({ i, used: n })} /></>
}
function Order({ q, shown, answered, response, onAnswer }: BP) {
  const items = useMemo(() => { let s = shuffle(q.o!); if (s.every((x, i) => x === q.o![i])) s = [...s.slice(1), s[0]]; return s }, [q.id]), [sel, setSel] = useState<string[]>([])
  const locked = answered || shown, done = sel.length === items.length
  if (shown) return <ol className="ordered">{q.o!.map((x, i) => { const at = (response ?? []).indexOf(x); return <li key={x} className={at === i ? 'ok' : 'no'}><b>{i + 1}</b><span>{x}</span>{at !== i && at >= 0 && <small>{t('you: {n}', { n: at + 1 })}</small>}</li> })}</ol>
  return <><p className="hint">{t('Tap them in order')}<span><b>1</b> {q.l![0]}</span><span><b>{items.length}</b> {q.l![1]}</span></p>
    <div className="tray one">{items.map(x => { const i = sel.indexOf(x); return <button key={x} disabled={locked} className={'cell num' + (i >= 0 ? ' on' : '')} onClick={() => { fx('tap'); setSel(i >= 0 ? sel.filter(y => y !== x) : [...sel, x]) }}><b>{i >= 0 ? i + 1 : ''}</b><span>{x}</span></button> })}</div>
    {!locked && <Check on={done} go={() => onAnswer(sel)} />}</>
}
const PC = ['#FFC83D', '#8DB4FF', '#F7A8C4', '#86CC5E']
function Pairs({ q, shown, answered, response, onAnswer }: BP) {
  const L = q.a.map((x: string[]) => x[0]) as string[], R = useMemo(() => shuffle(q.a.map((x: string[]) => x[1]) as string[]), [q.id]), [m, setM] = useState<Record<string, string>>({}), [cur, setCur] = useState<string | null>(L[0]), locked = answered || shown
  const choose = (r: string) => { if (!cur) { const l = L.find(l => m[l] === r); if (l) { const n = { ...m }; delete n[l]; setM(n); setCur(l) } return } fx('tap'); const n = { ...m }; for (const l in n) if (n[l] === r) delete n[l]; n[cur] = r; setM(n); setCur(L.find(l => !n[l]) ?? null) }
  if (shown) return <ul className="matched">{q.a.map(([l, r]: string[]) => { const mine = response?.[l]; return <li key={l} className={mine === r ? 'ok' : 'no'}><span>{l}</span><b>{r}</b>{mine !== r && mine && <small>{t('you: {n}', { n: mine })}</small>}</li> })}</ul>
  return <><p className="hint">{cur ? t('Which one goes with {n}?', { n: cur }) : t('Tap a pair to change it')}</p>
    <div className="pairs"><div className="tray one">{L.map((l, i) => <button key={l} disabled={locked} className={'cell' + (cur === l ? ' cur' : '')} style={{ background: m[l] ? PC[i] : undefined }} onClick={() => setCur(l)}><span>{l}</span></button>)}</div>
      <div className="tray one">{R.map(r => { const i = L.findIndex(l => m[l] === r); return <button key={r} disabled={locked} className="cell" style={{ background: i >= 0 ? PC[i] : undefined }} onClick={() => choose(r)}><span>{r}</span></button> })}</div></div>
    {!locked && <Check on={Object.keys(m).length === L.length} go={() => onAnswer(m)} />}</>
}
function Slide({ q, shown, answered, response, onAnswer }: BP) {
  const [lo, hi, st] = q.r!, mid = +(Math.round((lo + (hi - lo) / 2) / st) * st).toFixed(4), [v, setV] = useState(mid), [moved, mv] = useState(false), locked = answered || shown, pc = (x: number) => (x - lo) / (hi - lo) * 100
  const nudge = (d: number) => { setV(x => +Math.min(hi, Math.max(lo, x + d * st)).toFixed(4)); mv(true) }, bc = q.u === 'BC'
  const guess = shown ? response : v
  return <div className="slide"><output className={shown ? 'done' : ''}>{shown ? fmt(q, q.a) : fmt(q, v)}</output>
    <div className={'track' + (bc ? ' flip' : '')}><input type="range" min={lo} max={hi} step={st} value={shown ? q.a : v} disabled={locked} aria-label={q.q} aria-valuetext={fmt(q, v)} onChange={e => { setV(+e.target.value); mv(true) }} />{shown && guess !== null && guess !== undefined && <i style={{ left: `calc(${pc(guess)}% + ${15 - pc(guess) * .3}px)` }}><small>{t('You: {n}', { n: fmt(q, guess) })}</small></i>}</div>
    <div className="ends"><span>{fmt(q, bc ? hi : lo)}</span>{!locked && <div><button onClick={() => nudge(bc ? 1 : -1)} aria-label={t('One step down')}><Icon n="minus" /></button><button onClick={() => nudge(bc ? -1 : 1)} aria-label={t('One step up')}><Icon n="plus" /></button></div>}<span>{fmt(q, bc ? lo : hi)}</span></div>
    {!locked && <Check on={moved} go={() => onAnswer(v)} />}</div>
}
function Pin({ q, shown, answered, response, onAnswer }: BP) {
  const [p, setP] = useState<[number, number] | null>(null), mine = answered ? response : p
  return <><WorldMap mode={answered || shown ? 'view' : 'pin'} label={t('World map. Tap to drop a pin.')} pin={mine} onPin={x => { fx('tap'); setP(x) }} answer={shown ? q.a : null} answerLabel={q.label} names />
    {!answered && !shown && <Check on={!!p} go={() => onAnswer(p)}>{p ? t('Check') : t('Tap the map to drop a pin')}</Check>}</>
}
export const pinDistance = (q: Question, r: any) => r ? Math.round(distanceKm(r, q.a)) : null
function Country({ q, shown, answered, response, onAnswer }: BP) {
  const [p, setP] = useState<string | null>(null)
  return <><WorldMap mode={answered || shown ? 'view' : 'country'} label={t('World map. Tap a country.')} picked={answered ? response : p} onCountry={x => { fx('tap'); setP(x) }} correct={shown ? q.a : null} names={shown} />
    {!answered && !shown && <Check on={!!p} go={() => onAnswer(p)}>{p ? t('Check') : t('Tap a country')}</Check>}</>
}
function Tap({ q, shown, answered, response, onAnswer }: BP) {
  const [p, setP] = useState<string | null>(null)
  return <><div className="vis scenebox"><Scene target={q.a} picked={answered ? response : p} revealed={shown} onPick={r => { if (answered) return; fx('tap'); setP(r) }} /></div>
    {!answered && !shown && <Check on={!!p} go={() => onAnswer(p)}>{p ? t('Check') : t('Tap the picture')}</Check>}</>
}
function Sort({ q, shown, answered, response, onAnswer }: BP) {
  const G = q.a as [string, string[]][], items = useMemo(() => shuffle(G.flatMap(g => g[1])), [q.id]), [m, setM] = useState<Record<string, string>>({}), n = Object.keys(m).length, cur = items[n], sent = useRef(false)
  useEffect(() => { if (n === items.length && !sent.current) { sent.current = true; onAnswer(m) } }, [n])
  if (shown) return <div className="sorted">{G.map(([g, xs]) => <div key={g}><h2>{g}</h2><ul>{xs.map(x => <li key={x} className={response?.[x] === g ? 'ok' : 'no'}>{x}</li>)}</ul></div>)}</div>
  return <div className="sorter"><div className="stack"><div className="card" key={cur ?? 'end'}>{cur ?? t('Done')}</div><p>{cur ? t('{n} of {m}', { n: n + 1, m: items.length }) : ''}</p></div>
    {!answered && <div className="tray two pair big">{G.map(([g]) => <button key={g} className="cell" disabled={!cur} onClick={() => { fx('tap'); setM({ ...m, [cur]: g }) }}><span>{g}</span></button>)}</div>}</div>
}
function Multi({ q, shown, answered, response, onAnswer }: BP) {
  const order = useOrder(q), [s, setS] = useState<boolean[]>(q.o!.map(() => false)), locked = answered || shown, val = answered ? response ?? [] : s
  return <><p className="hint">{t('Choose all that apply')}</p><div className="tray two">{order.map(i => <button key={i} aria-pressed={!!val[i]} disabled={locked} className={'cell' + (shown ? q.a[i] ? ' ok' : val[i] ? ' no' : ' dim' : val[i] ? ' on' : '')} onClick={() => { fx('tap'); setS(s.map((x, j) => j === i ? !x : x)) }}><span>{q.o![i]}</span>{val[i] && <Icon n="check" size={18} />}</button>)}</div>
    {!locked && <Check on={s.some(Boolean)} go={() => onAnswer(s)} />}</>
}
