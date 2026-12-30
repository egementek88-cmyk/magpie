import { useState } from 'react'
import { api, app, explain, go, tab, toast } from '../app'
import { CATS, cat } from '../lib/cats'
import { allQ, dueNow, getQ, kindOf, KINDS, pickRound, usable } from '../lib/pool'
import { plural, t } from '../lib/i18n'
import type { Question } from '../lib/types'
import { Bar, Chips, Face, Seg, useLoad } from '../ui/parts'
import { Cabinet, fillOf, pct, useLevels } from '../ui/Cabinet'
import { Bird, Icon, Obj } from '../ui/Objects'
import { credit } from '../lib/srs'

export function playRound(o: { cats?: string[]; subs?: string[]; kinds?: string[]; n: number; title: string; color: string }) {
  const make = () => pickRound(o.n, app.get().progress, o, app.get().me!.id), qs = make()
  if (!qs.length) return toast(t('No questions match. Try another style.'))
  go({ n: 'quiz', qs, mode: 'practice', title: o.title, color: o.color, again: make })
}
export function Home() {
  const me = app.use(s => s.me)!, prog = app.use(s => s.progress), online = app.use(s => s.online), levels = useLevels(prog), due = dueNow(prog).length, d = useLoad(() => api.daily())
  const daily = async () => { try { const x = await api.daily(); if (!x) return toast(t('The daily round needs at least ten questions in the pool.')); if (x.mine) return tab({ n: 'friends', board: 'daily' }); const qs = x.ids.map(getQ).filter(Boolean) as Question[]; if (qs.length < 10) return toast(t('Update the app to play today\'s round.')); go({ n: 'quiz', qs, mode: 'daily', title: t('Daily ten'), color: '#FFC83D', day: x.day }) } catch (e) { toast(explain(e)) } }
  const mine = d.data?.mine
  return <main className="home">
    <header className="top"><Bird className="logo" /><h1>Magpie</h1><button onClick={() => tab({ n: 'you' })} aria-label={t('Your profile')}><Face a={me.avatar} /></button></header>
    {!online && <p className="offline">{t('Offline. Your answers are saved and will sync later.')}</p>}
    <section className="plays">
      <button className="daily" onClick={daily}><h2>{t('Daily ten')}</h2><p>{mine ? t('You scored {n} of 1000 today. See how your friends did.', { n: mine.score }) : t('The same ten questions for everyone, once a day.')}</p>
        <span className="dots" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={!mine ? '' : mine.marks[i] >= .6 ? 'ok' : mine.marks[i] > 0 ? 'half' : 'no'} />)}</span></button>
      <button className="mixed" onClick={() => playRound({ n: 10, title: t('Mixed round'), color: '#4CC2AC' })}><h2>{t('Mixed round')}</h2><p>{t('Ten questions from everywhere')}</p></button>
      <button className="due" disabled={!due} onClick={() => go({ n: 'quiz', qs: dueNow(prog).slice(0, 12), mode: 'review', title: t('Review'), color: '#D6A8EC' })}><h2>{t('Review')}</h2><p>{due ? plural(due, '{n} question is due', '{n} questions are due') : t('Nothing due. Missed questions return tomorrow.')}</p></button>
    </section>
    <h2 className="sect">{t('Your cabinet')}<small>{t('Objects fill in as you learn')}</small></h2>
    <Cabinet levels={levels} onPick={id => go({ n: 'cat', id })} onSurprise={() => { const c = CATS[Math.floor(Math.random() * CATS.length)]; playRound({ cats: [c.id], n: 10, title: t(c.name), color: c.color }) }} />
  </main>
}

export function Category({ id }: { id: string }) {
  const c = cat(id), prog = app.use(s => s.progress), lv = useLevels(prog)[id], [kinds, setK] = useState<string[]>([]), [subs, setS] = useState<string[]>([]), [n, setN] = useState(10)
  const qs = allQ().filter(q => q.c === id && usable(q)), have = new Set(qs.map(kindOf)), seen = qs.filter(q => prog[q.id]).length
  const groups = [...new Set(qs.map(q => q.s))].map(s => { const l = qs.filter(q => q.s === s); return { s, n: l.length, seen: l.filter(q => prog[q.id]).length, lv: l.reduce((a, q) => a + (prog[q.id] ? credit(prog[q.id].box) : 0), 0) / l.length } })
  return <main className={'category' + (c.dark ? ' dark' : '')} style={{ background: c.color }}><Bar />
    <div className="cathead"><Obj id={id} level={fillOf(lv)} /><div><h1>{t(c.name)}</h1><p>{t('{a} of {b} questions seen, {p}% learned', { a: seen, b: qs.length, p: pct(lv) })}</p></div></div>
    <section className="panel"><h2>{t('Topics')}</h2><p className="note">{t('Pick some, or leave them all in.')}</p>
      <ul className="topics">{groups.map(g => <li key={g.s}><button aria-pressed={subs.includes(g.s)} onClick={() => setS(subs.includes(g.s) ? subs.filter(x => x !== g.s) : [...subs, g.s])}><span className="tick">{subs.includes(g.s) && <Icon n="check" size={16} />}</span><span>{g.s}</span><small>{g.seen}/{g.n}</small><i><b style={{ width: g.lv * 100 + '%', background: c.color === '#FFFFFF' ? 'var(--wing)' : c.color }} /></i></button></li>)}</ul>
      {have.size > 1 && <><h2>{t('Question style')}</h2><Chips none={t('All')} all={KINDS.filter(k => have.has(k[0]))} on={kinds} set={setK} /></>}
      <h2>{t('Length')}</h2><Seg label={t('Number of questions')} all={[[5, '5'], [10, '10'], [20, '20']]} v={n} set={setN} />
    </section>
    <div className="dock"><button className="btn" onClick={() => playRound({ cats: [id], subs, kinds, n, title: t(c.name), color: c.color })}>{t('Play')}</button></div></main>
}
export { CATS }
