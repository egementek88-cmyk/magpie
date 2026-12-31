import '@fontsource-variable/jost/index.css'
import '../../styles.css'
import './world.css'
import { useEffect, useRef, useState } from 'react'
import type { HomeProps } from '../../screens/Home'
import { cat } from '../../lib/cats'
import { t } from '../../lib/i18n'
import { Face } from '../../ui/parts'
import { Icon } from '../../ui/Objects'
import { pct } from '../../ui/Cabinet'
import { Bird, Obj } from './art'
import { BelowLand, CityLand, H, LandLand, SeaLand, SkyLand, SpaceLand, Stars } from './land'
export { Bird, Obj } from './art'
export { Backdrop } from './land'

/** The magpie looks over the edge of the answer panel. */
export const Cheer = ({ ok }: { ok: boolean }) => <Bird className={'cheer ' + (ok ? 'glad' : 'oops')} mood={ok ? 'glad' : 'oops'} />

/* Where everything stands: [category, centre x in percent, centre y in drawing units, width in units]. */
type Spot = [string, number, number, number]
const ZONES: { id: keyof typeof H; name: string; Land: React.ComponentType; bird: ['space' | 'bare' | 'dive' | 'mine', number, number]; at: Spot[] }[] = [
  { id: 'space', name: 'Space', Land: SpaceLand, bird: ['space', 47, 300], at: [['space', 24, 100, 128], ['tech', 76, 200, 122], ['maths', 24, 370, 118]] },
  { id: 'sky', name: 'Sky', Land: SkyLand, bird: ['bare', 82, 268], at: [['current', 70, 92, 136], ['philosophy', 25, 226, 116], ['music', 70, 380, 122]] },
  { id: 'land', name: 'Land', Land: LandLand, bird: ['bare', 50, 560], at: [['geography', 24, 200, 118], ['religion', 75, 292, 124], ['nature', 22, 452, 128], ['sports', 78, 500, 116]] },
  { id: 'city', name: 'City', Land: CityLand, bird: ['bare', 51, 800], at: [['art', 24, 128, 118], ['politics', 76, 134, 112], ['economics', 24, 336, 118], ['film', 76, 340, 118], ['games', 24, 548, 114], ['food', 76, 540, 114], ['english', 25, 744, 116], ['everyday', 77, 744, 104]] },
  { id: 'sea', name: 'Sea', Land: SeaLand, bird: ['dive', 56, 262], at: [['turkish', 74, 96, 120], ['language', 27, 160, 144]] },
  { id: 'below', name: 'Below', Land: BelowLand, bird: ['mine', 60, 330], at: [['history', 76, 116, 112], ['science', 26, 280, 114], ['body', 50, 640, 150]] },
]
export function HomeView(p: HomeProps) {
  const [zone, setZone] = useState(''), bar = useRef<HTMLElement>(null)
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('near', e.isIntersecting) }), { rootMargin: '60px' }), els = [...document.querySelectorAll<HTMLElement>('.world .zone, .world .orbit')]; els.forEach(e => io.observe(e))
    const f = () => { const y = innerHeight * .45, z = els.filter(e => e.dataset.z && e.getBoundingClientRect().top < y).at(-1); setZone(z?.dataset.z ?? '') }; f(); addEventListener('scroll', f, { passive: true }); return () => { io.disconnect(); removeEventListener('scroll', f) }
  }, [])
  useEffect(() => { const b = bar.current, a = b?.querySelector<HTMLElement>('[aria-current]'); if (b && a) b.scrollTo({ left: a.offsetLeft - b.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }) }, [zone])
  const jump = (id: string) => { const e = document.getElementById('z-' + id); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - 70, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }
  return <main className="home world">
    <section className="orbit near"><svg className="starfield" viewBox="0 0 390 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Stars h={560} n={90} seed={3} /></svg>
      <header className="top"><Bird className="logo" /><h1>Magpie</h1><button onClick={p.you} aria-label={t('Your profile')}><Face a={p.me.avatar} /></button></header>
      {!p.online && <p className="offline">{t('Offline. Your answers are saved and will sync later.')}</p>}
      <button className="sun" onClick={p.daily}><i className="halo" /><i className="halo two" />
        <svg className="tenstars" viewBox="-100 -100 200 200" aria-hidden="true">{p.dots.map((d, i) => { const a = (i * 36 - 90) * Math.PI / 180, x = Math.cos(a) * 88, y = Math.sin(a) * 88; return <g key={i} className={'st ' + d}><circle cx={x} cy={y} r="8.500" /><path d={`M${x} ${y - 5.500}l1.700 3.600 4 .5-2.900 2.700.8 3.900-3.600-1.900-3.600 1.900.8-3.900-2.900-2.700 4-.5z`} /></g> })}</svg>
        <span className="disk"><b>{t('Daily ten')}</b><small>{p.dailyText}</small></span></button>
      <div className="pods"><button className="mixed" onClick={p.mixed}><b>{t('Mixed round')}</b><small>{t('Ten questions from everywhere')}</small></button><button className="due" disabled={!p.due} onClick={p.review}><b>{t('Review')}</b><small>{p.dueText}</small></button></div>
    </section>
    <nav className="altitude" ref={bar} aria-label={t('Jump to a part of the world')}>{ZONES.map(z => <button key={z.id} aria-current={zone === z.id ? 'true' : undefined} onClick={() => jump(z.id)}>{t(z.name)}</button>)}<button className="lucky" onClick={p.surprise}>{t('Surprise me')}</button></nav>
    {ZONES.map(z => <section key={z.id} id={'z-' + z.id} data-z={z.id} className={'zone zone-' + z.id} style={{ aspectRatio: `390 / ${H[z.id]}` }} aria-label={t(z.name)}><z.Land />
      <span className="stray" style={{ left: z.bird[1] + '%', top: z.bird[2] / H[z.id] * 100 + '%' }}><Bird as={z.bird[0]} /></span>
      {z.at.map(([id, x, y, w], i) => { const l = p.levels[id] ?? 0; return <button key={id} className="place" style={{ left: x + '%', top: y / H[z.id] * 100 + '%', width: w / 3.9 + '%', '--i': i } as any} onClick={() => p.pick(id)}><Obj id={id} /><span>{t(cat(id).name)}<i><b style={{ width: Math.max(l > 0 ? 6 : 0, l * 100) + '%' }} /></i></span><em className="vh">{t('{n} percent learned', { n: pct(l) })}</em></button> })}</section>)}
  </main>
}
export { Icon }
