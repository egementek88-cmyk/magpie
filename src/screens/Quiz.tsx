import { useEffect, useMemo, useRef, useState } from 'react'
import { api, app, back, explain, record, swap, toast, type View } from '../app'
import { cat } from '../lib/cats'
import { plural, t } from '../lib/i18n'
import { getQ, photoCredit, photosWork, pickRound, refsOf, setPhotos } from '../lib/pool'
import { isRight, score } from '../lib/score'
import { fx, stopAudio } from '../lib/sound'
import type { Question } from '../lib/types'
import { answerText, pinDistance, QuestionView } from '../questions/QuestionView'
import { Bar, Dialog } from '../ui/parts'
import { Icon, Obj } from '../ui/Objects'
import { preload } from '../ui/Visual'

export function verdict(q: Question, s: number, r: any) {
  if (r === null || r === undefined) return t('Out of time')
  if (q.t === 'pin') { const km = pinDistance(q, r)!; return s === 1 ? t('Spot on') : t('{n} km away', { n: km.toLocaleString('en') }) }
  if (s >= .99) return t('Correct'); if (isRight(q, s)) return q.t === 'mc' || q.t === 'clue' ? t('Correct') : t('Close'); return s > 0 ? t('Partly right') : t('Not this time')
}
const REF = { checked: 'Checked with', given: 'Source', look: 'Read more at' }
/** The short explanation, with the longer one and its sources behind a button. */
export function Explain({ q, brief, children }: { q: Question; brief?: boolean; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), refs = refsOf(q), credit = photoCredit(q)
  useEffect(() => { if (open) box.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }, [open])
  return <><p>{q.ex}</p>
    {!brief && (q.m || refs.length > 0) && <button className="dig" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="look" size={20} /><span>{t('Look into it')}</span><Icon n={open ? 'up' : 'down'} size={18} /></button>}
    {open && <div className="deep" ref={box}>{q.m && <p>{q.m}</p>}{(['checked', 'given', 'look'] as const).map(k => { const l = refs.filter(x => x.kind === k); return l.length > 0 && <p className="refs" key={k}>{t(REF[k])} {l.map((x, i) => <span key={x.url}>{i > 0 && ', '}<a href={x.url} target="_blank" rel="noreferrer">{x.name}</a></span>)}</p> })}</div>}
    {(credit || children) && <p className="srcs">{credit && <a href={credit} target="_blank" rel="noreferrer">{t('Photo credit and licence')}</a>}{children}</p>}</>
}
export function Feedback({ q, s, r, pts, brief, children }: { q: Question; s: number; r: any; pts?: string; brief?: boolean; children?: React.ReactNode }) {
  const [rep, setRep] = useState(false), [note, setNote] = useState(''), ans = answerText(q), ok = isRight(q, s)
  const send = async (n: string) => { try { await api.report(q.id, n); toast(t('Thanks. The report was sent.')); setRep(false) } catch (e) { toast(explain(e)) } }
  return <section className={'feedback ' + (ok ? 'ok' : 'no')} aria-live="polite"><header><b>{verdict(q, s, r)}</b>{pts && <span>{pts}</span>}</header>
    <div className="fbody">{ans && !['ord', 'pair', 'sort'].includes(q.t) && (!ok || q.t === 'pin' || q.t === 'sl') && <p className="ans">{ans}</p>}
      <Explain q={q} brief={brief}>{q.byName && <span>{t('Added by {n}', { n: q.byName })}</span>}{q.id !== 'draft' && <button onClick={() => setRep(true)}>{t('Report a mistake')}</button>}</Explain></div>
    {children}
    {rep && <Dialog title={t('What is wrong?')} onClose={() => setRep(false)}><div className="tray one">{['The answer is wrong', 'More than one answer is right', 'It is unclear', 'The picture is wrong'].map(x => <button className="cell" key={x} onClick={() => send(x)}><span>{t(x)}</span></button>)}</div><label>{t('Something else')}<input value={note} onChange={e => setNote(e.target.value)} /></label><button className="btn" disabled={!note.trim()} onClick={() => send(note)}>{t('Send report')}</button></Dialog>}
  </section>
}
type V = Extract<View, { n: 'quiz' }>
interface Mark { q: Question; s: number; right: boolean; pts: number }
export function Quiz({ v }: { v: V }) {
  const [qs, setQs] = useState(v.qs), [i, setI] = useState(0), [r, setR] = useState<any>(undefined), [marks, setMarks] = useState<Mark[]>([]), [end, setEnd] = useState(false), [quit, setQuit] = useState(false), [ready, setReady] = useState(false), lock = useRef(false)
  const q = qs[i], shown = r !== undefined, cur = marks[i]
  // Pictures load before their question shows. One that cannot load is swapped for another question.
  useEffect(() => {
    let on = true; setReady(false); const cur = qs[i]
    preload(cur.v).then(ok => {
      if (!on) return; if (ok) return setReady(true)
      if (!navigator.onLine || !photosWork) setPhotos(false)
      if (v.mode === 'daily') return setReady(true)
      const sub = pickRound(6, app.get().progress, { cats: [cur.c] }).find(x => !x.v?.includes('photo:') && !qs.includes(x)); setQs(l => sub ? l.map((x, j) => j === i ? sub : x) : l.filter((_, j) => j !== i)); if (!sub) setReady(true)
    }); void preload(qs[i + 1]?.v); return () => { on = false; stopAudio() }
  }, [i, qs])
  const answer = (x: any) => {
    if (lock.current) return; lock.current = true
    const s = score(q, x), right = isRight(q, s), pts = record(q, s, right, v.mode); fx(right ? 'right' : s > 0 ? 'part' : 'wrong'); setR(x); setMarks(m => [...m, { q, s, right, pts }])
  }
  const next = async () => {
    stopAudio(); lock.current = false
    if (i + 1 < qs.length) { setR(undefined); setI(i + 1); return }
    fx('win'); setEnd(true); if (v.mode === 'daily') try { await api.submitDaily(v.day!, marks.map(m => +m.s.toFixed(3))) } catch (e) { toast(explain(e)) }
  }
  const fbRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (shown) requestAnimationFrame(() => fbRef.current?.querySelector<HTMLButtonElement>('.btn.next')?.focus({ preventScroll: true })) }, [shown])
  if (!q) return null
  if (end) return <Results v={v} marks={marks} />
  const c = v.mode === 'practice' && v.color !== '#4CC2AC' ? { color: v.color, dark: cat(q.c).dark && cat(q.c).color === v.color } : cat(q.c)
  return <main className={'quiz' + (c.dark ? ' dark' : '')} style={{ background: c.color }}>
    <header className="qbar"><button className="ico" aria-label={t('Leave this round')} onClick={() => marks.length || v.mode === 'daily' ? setQuit(true) : back()}><Icon n="close" /></button><div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={i + 1}>{qs.map((_, j) => <i key={j} className={marks[j] ? marks[j].right ? 'ok' : 'no' : j === i ? 'cur' : ''} />)}</div><span className="qcat" title={t(cat(q.c).name)}><Obj id={q.c} /></span></header>
    <div className="qscroll">{ready ? <QuestionView key={q.id} q={q} shown={shown} answered={shown} response={r} onAnswer={answer} /> : <p className="loading">{t('Loading the picture')}</p>}</div>
    {shown && cur && <div ref={fbRef}><Feedback q={q} s={cur.s} r={r} pts={cur.pts ? plural(cur.pts, '+{n} point', '+{n} points') : undefined}><button className="btn next" onClick={next}>{i + 1 < qs.length ? t('Next') : t('See results')}</button></Feedback></div>}
    {quit && <Dialog title={v.mode === 'daily' ? t('Leave the daily ten?') : t('Leave this round?')} onClose={() => setQuit(false)}><p>{v.mode === 'daily' ? t('You get one try a day. If you leave now, the rest counts as unanswered.') : t('Answers you already gave are saved.')}</p><div className="two-btn"><button className="btn ghost" onClick={() => setQuit(false)}>{t('Keep playing')}</button><button className="btn" onClick={async () => { if (v.mode === 'daily') { try { await api.submitDaily(v.day!, qs.map((_, j) => +(marks[j]?.s ?? 0).toFixed(3))) } catch { } } back() }}>{t('Leave')}</button></div></Dialog>}
  </main>
}
/** The questions of a finished round, each one opening to its answer and explanation. */
export function LookBack({ marks }: { marks: { q: Question; right: boolean }[] }) {
  const [open, setOpen] = useState<number | null>(null)
  return <ol className="lookback">{marks.map((m, i) => <li key={i} className={m.right ? 'ok' : 'no'}><button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}><Icon n={m.right ? 'check' : 'close'} size={20} /><span>{m.q.q}</span><Icon n={open === i ? 'up' : 'down'} size={18} /></button>{open === i && <div><b>{answerText(m.q)}</b><Explain q={m.q} /></div>}</li>)}</ol>
}
function Results({ v, marks }: { v: V; marks: Mark[] }) {
  const right = marks.filter(m => m.right).length, pts = marks.reduce((a, m) => a + m.pts, 0), total = Math.round(marks.reduce((a, m) => a + m.s, 0) * 100), missed = marks.length - right
  const groups = useMemo(() => [...new Set(marks.map(m => m.q.c))], [marks])
  return <main className="results"><header><div className="finds">{groups.slice(0, 7).map(g => <span key={g} style={{ background: cat(g).color }}><Obj id={g} /></span>)}</div><h1>{v.mode === 'daily' ? total : `${right} of ${marks.length}`}</h1><p>{v.mode === 'daily' ? t('out of 1000 in the daily ten') : pts ? t('correct, for {n} points', { n: pts }) : t('correct')}</p>{missed > 0 && <p className="note">{t('Missed questions come back tomorrow in Review.')}</p>}</header>
    <LookBack marks={marks} />
    <div className="dock two-btn"><button className="btn ghost" onClick={back}>{t('Done')}</button>{v.again ? <button className="btn" onClick={() => { const qs = v.again!(); if (qs.length) swap({ ...v, qs }) }}>{t('Another round')}</button> : v.mode === 'daily' && <button className="btn" onClick={() => app.set({ stack: [{ n: 'friends', board: 'daily' }] })}>{t('Compare')}</button>}</div></main>
}
export { getQ }
