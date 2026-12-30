import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caprasimo/latin-400.css'
import '@fontsource/caprasimo/latin-ext-400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/index.css'
import './styles.css'
import { api, app, go, start, tab, type View } from './app'
import { t } from './lib/i18n'
import { Bird, Icon } from './ui/Objects'
import { preload } from './ui/Visual'
import { allQ, pickRound, setPhotos } from './lib/pool'
import { Auth } from './screens/Auth'
import { Category, Home } from './screens/Home'
import { Quiz } from './screens/Quiz'
import { Friends, Person } from './screens/Friends'
import { Lobby } from './screens/Lobby'
import { Create, Pool } from './screens/Pool'
import { You } from './screens/You'

function Screen({ v, k }: { v: View; k: number }) {
  switch (v.n) {
    case 'home': return <Home />; case 'friends': return <Friends start={v.board} />; case 'pool': return <Pool />; case 'you': return <You />
    case 'cat': return <Category id={v.id} />; case 'person': return <Person id={v.id} />; case 'create': return <Create />
    case 'quiz': return <Quiz key={v.qs.map(q => q.id).join() + k} v={v} />; case 'lobby': return <Lobby code={v.code} bots={v.bots} />
  }
}
const TABS = [['home', 'Play', 'play'], ['friends', 'Friends', 'friends'], ['pool', 'Pool', 'pool'], ['you', 'You', 'you']] as const
function App() {
  const status = app.use(s => s.status), stack = app.use(s => s.stack), msg = app.use(s => s.toast), v = stack.at(-1)!
  useEffect(() => { window.scrollTo(0, 0) }, [v])
  const full = v.n === 'quiz' || v.n === 'lobby' || v.n === 'create' || v.n === 'cat'
  return <div className="app">
    {status === 'loading' ? <main className="splash"><Bird /></main> : status === 'offline' ? <main className="splash"><Bird /><p>{t('Magpie needs a connection the first time you open it.')}</p><button className="btn" onClick={() => { app.set({ status: 'loading' }); void start() }}>{t('Try again')}</button></main>
      : status !== 'ready' ? <Auth /> : <><Screen v={v} k={stack.length} />{!full && <nav className="tabs">{TABS.map(([id, n, i]) => <button key={id} aria-current={stack[0].n === id ? 'page' : undefined} onClick={() => tab({ n: id })}><Icon n={i} /><span>{t(n)}</span></button>)}</nav>}</>}
    {msg && <div className="toast" role="status">{msg}</div>}
  </div>
}
if (import.meta.env.MODE === 'test') (window as any).magpie = { app, go, allQ, api, pickRound }
void start()
// Find out once whether Wikimedia photos can load here.
void preload('photo:Taj_Mahal_(Edited).jpeg').then(ok => setPhotos(ok))
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => { })
