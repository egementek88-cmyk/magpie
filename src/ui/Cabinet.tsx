import { useMemo } from 'react'
import { CATS } from '../lib/cats'
import { catTotals, getQ, poolVersion } from '../lib/pool'
import { credit } from '../lib/srs'
import type { ProgressMap } from '../lib/types'
import { Bird, Obj } from './Objects'
import { t } from '../lib/i18n'

export function useLevels(prog: ProgressMap) {
  return useMemo(() => { const tot = catTotals(), m: Record<string, number> = {}; for (const id in prog) { const q = getQ(id); if (q) m[q.c] = (m[q.c] ?? 0) + credit(prog[id].box) } return Object.fromEntries(CATS.map(c => [c.id, tot[c.id] ? Math.min(1, (m[c.id] ?? 0) / tot[c.id]) : 0])) }, [prog, poolVersion])
}
/** Percent shown to people: never 0 once something is learned. */
export const pct = (l: number) => l > 0 ? Math.max(1, Math.round(l * 100)) : 0
/** Early progress is made visible: the object fills faster at the start than the number does. */
export const fillOf = (l: number) => l <= 0 ? 0 : Math.min(1, .08 + .92 * Math.sqrt(l))
export function Cabinet({ levels, onPick, onSurprise }: { levels: Record<string, number>; onPick?: (id: string) => void; onSurprise?: () => void }) {
  return <div className="cabinet">{CATS.map(c => { const l = levels[c.id] ?? 0, inner = <><Obj id={c.id} level={fillOf(l)} /><span>{t(c.name)}</span><b aria-label={t('{n} percent learned', { n: pct(l) })}>{pct(l)}%</b></>
    return onPick ? <button key={c.id} className={c.dark ? 'dark' : ''} style={{ background: c.color, '--lv': l } as any} onClick={() => onPick(c.id)}>{inner}</button> : <div key={c.id} className={c.dark ? 'dark' : ''} style={{ background: c.color, '--lv': l } as any}>{inner}</div> })}
    {onSurprise ? <button className="surprise" onClick={onSurprise}><Bird /><span>{t('Surprise me')}</span></button> : <div className="surprise"><Bird /></div>}</div>
}
