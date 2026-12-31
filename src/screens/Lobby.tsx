import { useEffect, useRef, useState } from 'react'
import { app, back, explain, record, toast } from '../app'
import { cat, CATS } from '../lib/cats'
import { plural, t } from '../lib/i18n'
import { getQ, KINDS } from '../lib/pool'
import { isRight, score } from '../lib/score'
import { fx, stopAudio } from '../lib/sound'
import type { LobbyState, Question } from '../lib/types'
import { AppError } from '../backend/types'
import { QuestionView } from '../questions/QuestionView'
import { Chips, Dialog, Face, Seg } from '../ui/parts'
import { Bird, Icon, Obj } from '../ui/Objects'
import { preload } from '../ui/Visual'
import { lobbyOf } from './Friends'
import { Feedback, LookBack } from './Quiz'
import { Backdrop } from '#look'
import { screen } from '#look/colors'

export function Lobby({ code, bots }: { code: string; bots: boolean }) {
  const api = lobbyOf(bots), me = app.use(s => s.me)!, [s, setS] = useState<LobbyState | null>(null), [ans, setAns] = useState<{ i: number; r: any; s: number } | null>(null), [quit, setQuit] = useState(false), [lost, setLost] = useState(false), [left, setLeft] = useState(0)
  const end = useRef(0), gone = useRef(false), fails = useRef(0), prev = useRef(''), hist = useRef<{ q: Question; right: boolean }[]>([])
  const poll = async () => { try { const n = await api.state(code); if (gone.current) return; fails.current = 0; setLost(false); end.current = performance.now() + n.left; setS(n) } catch (e) { if (gone.current) return; if (e instanceof AppError && e.code === 'NO_LOBBY') { gone.current = true; toast(explain(e)); back() } else if (++fails.current > 2) setLost(true) } }
  useEffect(() => { let id = 0, stop = false; const loop = async () => { await poll(); if (!stop && !gone.current) id = window.setTimeout(loop, bots ? 250 : 900) }; void loop(); const v = () => { if (!document.hidden) void poll() }; document.addEventListener('visibilitychange', v); return () => { stop = true; clearTimeout(id); stopAudio(); document.removeEventListener('visibilitychange', v) } }, [])
  useEffect(() => { let id = 0; const f = () => { setLeft(Math.max(0, end.current - performance.now())); id = requestAnimationFrame(f) }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id) }, [])
  const q = s?.qid ? getQ(s.qid) : undefined
  useEffect(() => { // sounds and saving happen once per phase
    if (!s) return; const key = s.phase + s.index; if (key === prev.current) return; prev.current = key
    if (s.phase === 'question') { stopAudio(); if (!s.index) hist.current = []; setAns(a => a?.i === s.index ? a : null) }
    if (s.phase === 'reveal' && q) { const a = ans?.i === s.index ? ans : null, v = a?.s ?? 0; record(q, v, isRight(q, v), 'lobby'); hist.current.push({ q, right: isRight(q, v) }); fx(isRight(q, v) ? 'right' : 'wrong') }
    if (s.phase === 'done') fx('win')
  }, [s?.phase, s?.index])
  const run = async (f: () => Promise<unknown>) => { try { await f(); await poll() } catch (e) { toast(explain(e)) } }
  const exit = async () => { gone.current = true; back(); try { await api.leave(code) } catch { } }
  if (!s) return <main className="lobby wait"><p className="loading">{t('Opening the lobby')}</p></main>
  const host = s.host === me.id, sorted = [...s.players].sort((a, b) => b.points - a.points)
  const quitBox = quit && <Dialog title={t('Leave the lobby?')} onClose={() => setQuit(false)}><p>{t('You can rejoin with the same code while the game is running.')}</p><div className="two-btn"><button className="btn ghost" onClick={() => setQuit(false)}>{t('Stay')}</button><button className="btn" onClick={exit}>{t('Leave')}</button></div></Dialog>
  const line = lost && <p className="offline">{t('Connection lost. Trying to get back in.')}</p>

  if (s.phase === 'waiting') return <main className="lobby wait"><header className="qbar"><button className="ico" onClick={exit} aria-label={t('Leave the lobby')}><Icon n="close" /></button></header>{line}
    {bots ? <h1 className="big">{t('Practice match')}</h1> : <div className="code"><p>{t('Friends join with this code')}</p><h1 aria-label={code.split('').join(' ')}>{code.split('').map((c, i) => <span key={i}>{c}</span>)}</h1></div>}
    <ul className="crowd">{s.players.map(p => <li key={p.id}><Face a={p.avatar} size={56} /><span>{p.name}</span>{p.id === s.host && !bots && <small>{t('Host')}</small>}</li>)}</ul>
    {host ? <Setup s={s} set={x => run(() => api.settings(code, x))} /> : <p className="lead mid">{t('Waiting for the host to start')}</p>}
    {host && <div className="dock"><button className="btn" onClick={() => run(() => api.start(code))}>{s.players.length > 1 ? t('Start') : t('Start alone')}</button></div>}</main>

  if (s.phase === 'done') return <main className="lobby over"><Bird /><h1>{sorted[0].id === me.id ? t('You win') : t('{n} wins', { n: sorted[0].name })}</h1><ol className="podium">{sorted.map((p, i) => <li key={p.id} className={p.id === me.id ? 'me' : ''}><b>{i + 1}</b><Face a={p.avatar} /><span>{p.name}</span><strong>{p.points.toLocaleString('en')}</strong></li>)}</ol>
    {hist.current.length > 0 && <><h2 className="sect">{t('Look into the questions')}</h2><LookBack marks={hist.current} /></>}
    <div className="dock two-btn"><button className="btn ghost" onClick={exit}>{t('Leave')}</button>{host ? <button className="btn" onClick={() => run(() => api.again(code))}>{t('Play again')}</button> : <p>{t('The host can start another game')}</p>}</div></main>

  if (!q) return <main className="lobby wait"><p className="loading">{t('This question is newer than your app. The next one is coming.')}</p></main>
  const c = cat(q.c), mine = ans?.i === s.index ? ans : null, shown = s.phase === 'reveal', sec = s.settings.seconds * 1000, my = s.players.find(p => p.id === me.id)
  const answer = (r: any) => { if (mine) return; const v = score(q, r); setAns({ i: s.index, r, s: v }); api.answer(code, s.index, v).catch(() => api.answer(code, s.index, v).catch(e => toast(explain(e)))) }
  return <main className={'quiz live' + (c.dark ? ' dark' : '')} style={{ background: screen(c) }}><Backdrop id={q.c} />
    <header className="qbar"><button className="ico" aria-label={t('Leave the lobby')} onClick={() => setQuit(true)}><Icon n="close" /></button><div className={'timer' + (!shown && left < 5000 ? ' low' : '')}><i style={{ width: (shown ? 0 : Math.min(1, left / sec) * 100) + '%' }} /><span>{shown ? t('{a} of {b}', { a: s.index + 1, b: s.total }) : Math.ceil(left / 1000)}</span></div><span className="qcat"><Obj id={q.c} /></span></header>{line}
    <div className="qscroll"><QuestionView key={s.index + q.id} q={q} shown={shown} answered={!!mine} response={mine?.r ?? null} onAnswer={answer} /></div>
    {!shown && <ul className="faces" aria-label={t('Who has answered')}>{s.players.map(p => <li key={p.id} className={(p.answered || (p.id === me.id && mine) ? 'in' : '') + (p.gone ? ' gone' : '')}><Face a={p.avatar} size={34} /></li>)}</ul>}
    {shown && <Feedback brief key={'f' + s.index} q={q} s={mine?.s ?? 0} r={mine ? mine.r : null} pts={my?.lastPoints ? t('+{n} points', { n: my.lastPoints }) : undefined}><ol className="mini">{sorted.slice(0, 4).map((p, i) => <li key={p.id} className={p.id === me.id ? 'me' : ''}><b>{i + 1}</b><Face a={p.avatar} size={26} /><span>{p.name}</span><em>{p.lastPoints ? '+' + p.lastPoints : '0'}</em><strong>{p.points.toLocaleString('en')}</strong></li>)}</ol><div className="nextin"><i key={s.index} style={{ animationDuration: '8s' }} /><span>{s.index + 1 < s.total ? t('Next question in {n}', { n: Math.ceil(left / 1000) }) : t('Results in {n}', { n: Math.ceil(left / 1000) })}</span></div></Feedback>}{quitBox}</main>
}
function Setup({ s, set }: { s: LobbyState; set: (x: LobbyState['settings']) => void }) {
  const x = s.settings
  return <section className="panel setup"><h2>{t('Categories')}<small>{x.cats.length ? plural(x.cats.length, '{n} chosen', '{n} chosen') : t('All of them')}</small></h2><div className="avatars">{CATS.map(c => <button key={c.id} aria-pressed={x.cats.includes(c.id)} aria-label={t(c.name)} title={t(c.name)} style={{ background: c.color }} onClick={() => set({ ...x, cats: x.cats.includes(c.id) ? x.cats.filter(y => y !== c.id) : [...x.cats, c.id] })}><Obj id={c.id} /></button>)}</div>
    <h2>{t('Question style')}</h2><Chips none={t('All')} all={[...KINDS]} on={x.kinds} set={kinds => set({ ...x, kinds })} />
    <h2>{t('Questions')}</h2><Seg label={t('Number of questions')} all={[[5, '5'], [10, '10'], [15, '15'], [20, '20']]} v={x.count} set={count => set({ ...x, count })} />
    <h2>{t('Seconds for each')}</h2><Seg label={t('Seconds for each question')} all={[[12, '12'], [20, '20'], [30, '30'], [45, '45']]} v={x.seconds} set={seconds => set({ ...x, seconds })} /></section>
}
export { preload }
