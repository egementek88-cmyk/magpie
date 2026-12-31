import '@fontsource/caprasimo/latin-400.css'
import '@fontsource/caprasimo/latin-ext-400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/index.css'
import '../../styles.css'
import './tray.css'
import type { HomeProps } from '../../screens/Home'
import { Face } from '../../ui/parts'
import { Cabinet } from '../../ui/Cabinet'
import { t } from '../../lib/i18n'
import { Bird } from './art'
export { Bird, Obj } from './art'

/** Scenery behind a category's screens. This look has none. */
export const Backdrop = (_: { id: string }) => null
/** Decoration in the coloured strip that shows the result of an answer. */
export const Cheer = (_: { ok: boolean }) => null
export function HomeView(p: HomeProps) {
  return <main className="home">
    <header className="top"><Bird className="logo" /><h1>Magpie</h1><button onClick={p.you} aria-label={t('Your profile')}><Face a={p.me.avatar} /></button></header>
    {!p.online && <p className="offline">{t('Offline. Your answers are saved and will sync later.')}</p>}
    <section className="plays">
      <button className="daily" onClick={p.daily}><h2>{t('Daily ten')}</h2><p>{p.dailyText}</p><span className="dots" aria-hidden="true">{p.dots.map((d, i) => <i key={i} className={d} />)}</span></button>
      <button className="mixed" onClick={p.mixed}><h2>{t('Mixed round')}</h2><p>{t('Ten questions from everywhere')}</p></button>
      <button className="due" disabled={!p.due} onClick={p.review}><h2>{t('Review')}</h2><p>{p.dueText}</p></button>
    </section>
    <h2 className="sect">{t('Your cabinet')}<small>{t('Objects fill in as you learn')}</small></h2>
    <Cabinet levels={p.levels} onPick={p.pick} onSurprise={p.surprise} />
  </main>
}
