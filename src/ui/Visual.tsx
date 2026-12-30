import { useEffect, useRef, useState } from 'react'
import flags from '../data/flags.json'
import photos from '../data/photos.json'
import cons from '../data/constellations.json'
import { WorldMap, Silhouette } from './WorldMap'
import { playClip, stopAudio } from '../lib/sound'
import { Icon } from './Objects'
import { t } from '../lib/i18n'

const urls: Record<string, string> = {}
export function flagUrl(cc: string) {
  const f = (flags as Record<string, string>)[cc]; if (!f) return ''
  return f.startsWith('data:') ? f : (urls[cc] ??= URL.createObjectURL(new Blob([f], { type: 'image/svg+xml' })))
}
export const photoUrl = (file: string, w = 960) => file.startsWith('data:') ? file : (photos as Record<string, string>)[file] ? './photos/' + (photos as Record<string, string>)[file] : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`
/** Loads a photo ahead of time; resolves false if it cannot be shown. */
export const preload = (v?: string) => new Promise<boolean>(ok => { const f = v?.split('photo:')[1]; if (!f) return ok(true); const i = new Image(), to = setTimeout(() => ok(false), 9000); i.onload = () => { clearTimeout(to); ok(true) }; i.onerror = () => { clearTimeout(to); ok(false) }; i.src = photoUrl(f) })

export const STAGE_MS = 2400
/** Which reveal step a picture is at after this many milliseconds. */
export const stageAt = (ms: number) => Math.min(4, Math.floor(ms / STAGE_MS))

export function Visual({ v, shown }: { v: string; shown: boolean }) {
  const reveal = v.startsWith('reveal:'), [kind, ...rest] = v.replace('reveal:', '').split(':'), arg = rest.join(':')
  const [stage, setStage] = useState(0)
  useEffect(() => { if (!reveal) return; const i = setInterval(() => setStage(s => Math.min(4, s + 1)), STAGE_MS); return () => clearInterval(i) }, [v])
  const st = reveal && !shown ? stage : 4
  if (kind === 'flag') return <div className="vis flagbox"><img src={flagUrl(arg)} alt={t('A flag')} style={{ filter: st < 4 ? `blur(${[26, 17, 10, 5][st]}px)` : 'none' }} />{reveal && !shown && <Steps st={st} />}</div>
  if (kind === 'photo') return <div className="vis photobox"><img src={photoUrl(arg)} alt={t('Photo for this question')} style={{ transform: st < 4 ? `scale(${[5.5, 3.8, 2.6, 1.7][st]})` : 'none' }} />{reveal && !shown && <Steps st={st} />}</div>
  if (kind === 'shape') return <div className="vis"><Silhouette cc={arg} /></div>
  if (kind === 'hl') return <WorldMap label={t('Map with highlighted countries')} hl={arg.split('+')} names={shown || arg.includes('+')} />
  if (kind === 'route') return <WorldMap label={t('Map with a route from the white dot to the red dot')} route={arg} names />
  if (kind === 'const') { const L = (cons as any)[arg] as number[][][], dots = [...new Map(L.flat().map(p => [p.join(), p])).values()]
    return <div className="vis"><svg viewBox="0 0 100 100" className="constellation" role="img" aria-label={t('Star pattern')}>{L.map((l, i) => <polyline key={i} points={l.map(p => p.join(',')).join(' ')} />)}{dots.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={1.3 + (i * 7 % 5) * .22} />)}</svg></div> }
  if (kind === 'elem') { const [sym, n] = arg.split(':'); return <div className="vis"><div className="element"><small>{n}</small><b>{sym}</b></div></div> }
  if (kind === 'audio') return <AudioClip clip={arg} />
  return null
}
const Steps = ({ st }: { st: number }) => <div className="steps" aria-label={t('The picture gets clearer. Answer early for more points.')}>{[0, 1, 2, 3, 4].map(i => <i key={i} className={i <= st ? 'on' : ''} />)}</div>

function AudioClip({ clip }: { clip: string }) {
  const [on, setOn] = useState(false), to = useRef(0)
  useEffect(() => () => { stopAudio(); clearTimeout(to.current) }, [])
  const play = () => { if (on) { stopAudio(); setOn(false); return } const s = playClip(clip); setOn(true); clearTimeout(to.current); to.current = window.setTimeout(() => setOn(false), s * 1000) }
  return <div className="vis audio"><button className={'disc' + (on ? ' spin' : '')} onClick={play} aria-label={on ? t('Stop') : t('Play the sound')}><span>{on ? <Icon n="close" size={34} /> : <Icon n="play" size={40} />}</span></button><p>{on ? t('Listen') : t('Tap to listen')}</p></div>
}
