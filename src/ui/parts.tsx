import { useEffect, useState, type ReactNode } from 'react'
import type { Avatar } from '../lib/types'
import { back } from '../app'
import { Icon, Obj } from './Objects'
import { t } from '../lib/i18n'
import { faceColor } from '#look/colors'

export const Face = ({ a, size = 44 }: { a: Avatar; size?: number }) => <span className="face" style={{ width: size, height: size, background: faceColor(a) }}><Obj id={a.icon} /></span>
export const Bar = ({ title, right, onBack = back, close }: { title?: string; right?: ReactNode; onBack?: () => void; close?: boolean }) => <header className="bar"><button className="ico" onClick={onBack} aria-label={close ? t('Close') : t('Back')}><Icon n={close ? 'close' : 'back'} /></button><b>{title}</b><span>{right}</span></header>
export function useLoad<T>(f: () => Promise<T>, deps: unknown[] = []): { data: T | null; error: unknown; reload: () => void } {
  const [s, set] = useState<{ data: T | null; error: unknown }>({ data: null, error: null }), [n, bump] = useState(0)
  useEffect(() => { let on = true; f().then(data => on && set({ data, error: null })).catch(error => on && set(s => ({ ...s, error }))); return () => { on = false } }, [...deps, n])
  return { ...s, reload: () => bump(x => x + 1) }
}
export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return <div className="veil" onClick={e => e.target === e.currentTarget && onClose()}><div className="dialog" role="dialog" aria-modal="true" aria-label={title}><h2>{title}</h2>{children}</div></div>
}
export const Chips = ({ all, on, set, none }: { all: (readonly [string, string])[]; on: string[]; set: (v: string[]) => void; none: string }) => <div className="chips"><button aria-pressed={!on.length} onClick={() => set([])}>{none}</button>{all.map(([id, n]) => <button key={id} aria-pressed={on.includes(id)} onClick={() => set(on.includes(id) ? on.filter(x => x !== id) : [...on, id])}>{t(n)}</button>)}</div>
export const Seg = <T extends string | number,>({ all, v, set, label }: { all: (readonly [T, string])[]; v: T; set: (v: T) => void; label: string }) => <div className="seg" role="group" aria-label={label}>{all.map(([id, n]) => <button key={id} aria-pressed={v === id} onClick={() => set(id)}>{n}</button>)}</div>
