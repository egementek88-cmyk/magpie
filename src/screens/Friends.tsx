import { useState } from 'react'
import { api, app, back, explain, go, toast } from '../app'
import { cat, CATS } from '../lib/cats'
import { plural, t } from '../lib/i18n'
import { catTotals } from '../lib/pool'
import type { BoardRow, LobbySettings } from '../lib/types'
import { Cabinet } from '../ui/Cabinet'
import { Bar, Face, Seg, useLoad } from '../ui/parts'
import { Icon } from '../ui/Objects'
import { faceColor } from '#look/colors'

export const START: LobbySettings = { cats: [], kinds: [], count: 10, seconds: 20 }
let lastBoard: BoardRow[] | null = null
type B = 'week' | 'rating' | 'daily'
export function Friends({ start }: { start?: B }) {
  const me = app.use(s => s.me)!, [b, setB] = useState<B>(start ?? 'week'), { data, error, reload } = useLoad(async () => lastBoard = await api.leaderboard()), rows0 = data ?? lastBoard, [code, setCode] = useState(''), [busy, setBusy] = useState(false)
  const val = (r: BoardRow) => b === 'week' ? r.week : b === 'rating' ? r.rating : r.daily?.score ?? -1, rows = rows0 && [...rows0].sort((x, y) => val(y) - val(x)), top = Math.max(1, ...(rows ?? []).map(val))
  const open = async (bots: boolean) => { setBusy(true); try { const l = await lobbyOf(bots), c = await l.create(START); go({ n: 'lobby', code: c, bots }) } catch (e) { toast(explain(e)) } finally { setBusy(false) } }
  const join = async () => { setBusy(true); try { await api.lobby.join(code); go({ n: 'lobby', code, bots: false }) } catch (e) { toast(explain(e)) } finally { setBusy(false) } }
  const cloud = api.mode === 'cloud'
  return <main className="friends"><h1 className="title">{t('Friends')}</h1>
    <section className="together"><button className="make" disabled={busy} onClick={() => open(!cloud)}><h2>{cloud ? t('Open a lobby') : t('Play against bots')}</h2><p>{cloud ? t('Get a code and play live together') : t('Online lobbies start once the shared server is set up')}</p></button>
      {cloud && <><form className="join" onSubmit={e => { e.preventDefault(); void join() }}><label>{t('Join with a code')}<input value={code} maxLength={4} autoCapitalize="characters" autoComplete="off" autoCorrect="off" onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></label><button className="btn" disabled={busy || code.length !== 4}>{t('Join')}</button></form><button className="bots" onClick={() => open(true)}>{t('Practise against bots')}</button></>}</section>
    <section><div className="boardhead"><h2>{t('Leaderboard')}</h2></div><Seg label={t('Leaderboard type')} all={[['week', t('This week')], ['rating', t('Rating')], ['daily', t('Daily ten')]]} v={b} set={setB} />
      <p className="note">{b === 'week' ? t('Points from first answers and recovered mistakes since Monday.') : b === 'rating' ? t('How often your first answer is right, weighted by difficulty. It takes about 30 questions to settle.') : t('Today\'s ten questions, out of 1000.')}</p>
      {!rows ? error ? <p className="msg">{explain(error)} <button className="link" onClick={reload}>{t('Try again')}</button></p> : <p className="loading">{t('Loading')}</p> :
        <ol className="board">{rows.map((r, i) => { const v = val(r); return <li key={r.id} className={r.id === me.id ? 'me' : ''}><button onClick={() => go({ n: 'person', id: r.id })}><i style={{ width: Math.max(0, v) / top * 100 + '%', background: faceColor(r.avatar) }} /><b>{v < 0 ? '' : i + 1}</b><Face a={r.avatar} size={40} /><span>{r.name}<small>{b === 'daily' && r.daily ? <em className="dots">{r.daily.marks.map((m, j) => <i key={j} className={m >= .6 ? 'ok' : m > 0 ? 'half' : 'no'} />)}</em> : b === 'daily' ? t('Not played yet') : r.streak > 1 ? t('{n} days in a row', { n: r.streak }) : plural(r.answered, '{n} question seen', '{n} questions seen')}</small></span><strong>{v < 0 ? '' : v}</strong></button></li> })}</ol>}
      {rows?.some(r => r.sample) && <p className="note">{t('Deniz, Lena and Máté are sample players, shown only in this preview.')}</p>}</section></main>
}
import { botLobby } from '../backend/bots'
const bots = botLobby(() => app.get().me!)
export const lobbyOf = (b: boolean) => b ? bots : api.lobby

export function Person({ id }: { id: string }) {
  const me = app.use(s => s.me)!, { data } = useLoad(async () => lastBoard = await api.leaderboard()), rows = data ?? lastBoard, r = rows?.find(x => x.id === id), mine = rows?.find(x => x.id === me.id)
  if (!r) return <main><Bar /><p className="loading">{t('Loading')}</p></main>
  const tot = catTotals(), levels = Object.fromEntries(CATS.map(c => [c.id, tot[c.id] ? Math.min(1, (r.cats[c.id]?.credit ?? 0) / tot[c.id]) : 0]))
  const best = Object.entries(r.cats).filter(([, c]) => c.n >= 5).sort((a, b) => b[1].sum - a[1].sum), self = r.id === me.id
  const vs = !self && mine ? CATS.map(c => ({ c, a: mine.cats[c.id], b: r.cats[c.id] })).filter(x => x.a?.n >= 3 && x.b?.n >= 3) : []
  return <main className="person"><div className="phead" style={{ background: faceColor(r.avatar) }}><Bar onBack={back} /><Face a={r.avatar} size={92} /><h1>{r.name}</h1></div>
    <dl className="stats"><div><dt>{t('Rating')}</dt><dd>{r.rating}</dd></div><div><dt>{t('This week')}</dt><dd>{r.week}</dd></div><div><dt>{t('Known')}</dt><dd>{r.mastered}</dd></div><div><dt>{t('Streak')}</dt><dd>{r.streak}</dd></div></dl>
    {best.length > 1 && <p className="lead">{t('Strongest in {a}. Weakest in {b}.', { a: t(cat(best[0][0]).name), b: t(cat(best.at(-1)![0]).name) })}</p>}
    {vs.length > 0 && <section><h2 className="sect">{t('You and {n}', { n: r.name })}<small>{t('First answers right')}</small></h2><ul className="versus">{vs.map(({ c, a, b }) => <li key={c.id}><span>{t(c.name)}</span><div><b style={{ width: a!.sum * 100 + '%' }} className="mine" /><em>{Math.round(a!.sum * 100)}%</em></div><div><b style={{ width: b!.sum * 100 + '%', background: faceColor(r.avatar) }} /><em>{Math.round(b!.sum * 100)}%</em></div></li>)}</ul></section>}
    <h2 className="sect">{self ? t('Your cabinet') : t('{n}\'s cabinet', { n: r.name })}</h2><Cabinet levels={levels} /></main>
}
export { Icon }
