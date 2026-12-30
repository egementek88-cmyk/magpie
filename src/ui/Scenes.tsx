import { createContext, useContext, type ReactNode } from 'react'
import EL from '../data/elements.json'
import { tapTargets } from '../lib/score'
import { t } from '../lib/i18n'

/** Pictures with tappable parts. Each region is a <g data-r> so that hits, colours and focus work the same everywhere. */
interface P { target: string; picked: string | null; revealed: boolean; onPick: (r: string) => void }
const Ctx = createContext<{ right: string[]; picked: string | null; revealed: boolean; onPick: (r: string) => void }>(null as any)
function R({ id, name, children }: { id: string; name?: string; children: ReactNode }) {
  const { right, picked, revealed, onPick } = useContext(Ctx)
  const state = revealed && right.includes(id) ? ' ok' : revealed && picked === id ? ' no' : picked === id ? ' on' : ''
  return <g data-r={id} className={'region' + state} role="button" tabIndex={revealed ? -1 : 0} aria-label={name ?? t('Part of the picture')} onClick={() => !revealed && onPick(id)} onKeyDown={e => { if (!revealed && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(id) } }}>{children}</g>
}
export function Scene({ target, picked, revealed, onPick }: P) {
  const scene = target.split(':')[0], right = tapTargets(target)
  const S = (w: number, h: number, c: ReactNode) => <Ctx.Provider value={{ right, picked, revealed, onPick }}><svg viewBox={`0 0 ${w} ${h}`} className={'scene s-' + scene} aria-label={t('Tap the right part of the picture')}>{c}</svg></Ctx.Provider>

  if (scene === 'spectrum') { const b = [['radio', '#F2C14E', 60], ['micro', '#F0A04B', 38], ['infrared', '#E46A4E', 24], ['visible', '', 14], ['uv', '#8C6BD8', 9], ['xray', '#5C7BE0', 6], ['gamma', '#3E9BC7', 3.5]] as const
    return S(350, 230, <><defs><linearGradient id="vis"><stop offset="0" stopColor="#E0403A" /><stop offset=".3" stopColor="#FFC83D" /><stop offset=".55" stopColor="#2FB37C" /><stop offset=".8" stopColor="#2546C8" /><stop offset="1" stopColor="#7A3FC8" /></linearGradient></defs>
      {b.map(([id, col, wl], i) => { let d = `M${i * 50 + 25} 12`; for (let y = 12, s = 1; y < 206; y += wl / 2, s = -s) d += `q${s * 15} ${wl / 4} 0 ${wl / 2}`; return <R key={id} id={id}><rect x={i * 50 + 2} y="4" width="46" height="196" fill={id === 'visible' ? 'url(#vis)' : col} /><clipPath id={'c' + id}><rect x={i * 50 + 2} y="4" width="46" height="196" /></clipPath><path d={d} clipPath={`url(#c${id})`} className="ln" /></R> })}
      <text x="4" y="222">{t('Long waves')}</text><text x="346" y="222" textAnchor="end">{t('Short waves')}</text></>) }

  if (scene === 'ptable') {
    const pos = (n: number): [number, number] => n === 1 ? [0, 0] : n === 2 ? [17, 0] : n <= 4 ? [n - 3, 1] : n <= 10 ? [n + 7, 1] : n <= 12 ? [n - 11, 2] : n <= 18 ? [n - 1, 2] : n <= 36 ? [n - 19, 3] : n <= 54 ? [n - 37, 4] : n <= 56 ? [n - 55, 5] : n <= 71 ? [n - 57 + 3, 7.5] : n <= 86 ? [n - 69, 5] : n <= 88 ? [n - 87, 6] : n <= 103 ? [n - 89 + 3, 8.5] : [n - 101, 6]
    const hint = ['3', '6', '8', '11', '20', '29', '50', '82', '92']
    return S(360, 196, <>{EL.map((_, i) => { const n = i + 1, [x, y] = pos(n), id = String(n), show = (revealed && right.includes(id)) || (revealed && picked === id) || (hint.includes(id) && !right.includes(id)); return <R key={n} id={id} name={t('Element {n}', { n })}><rect x={x * 20 + .7} y={y * 20 + .7} width="18.6" height="18.6" rx="1.500" fill={x < 2 && n > 2 ? '#F7A8C4' : n >= 57 && n <= 71 || n >= 89 && n <= 103 ? '#D6A8EC' : x === 17 ? '#8DB4FF' : x > 11 ? '#FFE3A1' : n === 1 ? '#FFE3A1' : '#9FD9C9'} />{show && <text x={x * 20 + 10} y={y * 20 + 14} textAnchor="middle" className="sm">{EL[i][0]}</text>}</R> })}</>) }

  if (scene === 'earth') return S(320, 172, <g transform="translate(0 -76)"><R id="crust"><path d="M10 240a150 150 0 0 1 300 0z" fill="#6B4A3A" /></R><R id="mantle"><path d="M17 240a143 143 0 0 1 286 0z" fill="#E46A4E" /></R><R id="outercore"><path d="M79 240a81 81 0 0 1 162 0z" fill="#FFB02E" /></R><R id="innercore"><path d="M130 240a30 30 0 0 1 60 0z" fill="#FFF0B8" /></R></g>)

  if (scene === 'solar') { const pl = [['mercury', 4.5, '#B9AFA6'], ['venus', 9, '#F0CF8A'], ['earth', 9.5, '#5AA9E6'], ['mars', 7, '#E0633F'], ['jupiter', 26, '#E2B48A'], ['saturn', 19, '#EBD08F'], ['uranus', 12.5, '#9ADBE8'], ['neptune', 12, '#4A6FE3']] as const; let x = 27
    return S(360, 170, <><rect width="360" height="170" fill="#0F2350" /><circle cx="-34" cy="85" r="58" fill="#FFC83D" />{pl.map(([id, r, col]) => { x += r + (id === 'saturn' ? 12 : 5.5); const cx = x; x += r + (id === 'saturn' ? 12 : 5.5); return <R key={id} id={id}><rect x={cx - Math.max(r, 10) - 2} y="20" width={Math.max(r, 10) * 2 + 4} height="130" fill="transparent" stroke="none" /><circle cx={cx} cy="85" r={r} fill={col} />{id === 'saturn' && <ellipse cx={cx} cy="85" rx="30" ry="7" fill="none" className="ln" transform={`rotate(-14 ${cx} 85)`} />}{id === 'jupiter' && <path d={`M${cx - 25} 77h50M${cx - 26} 91h52`} className="ln thin" />}</R> })}</>) }

  if (scene === 'piano') { const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], bl = [['C#', 0], ['D#', 1], ['F#', 3], ['G#', 4], ['A#', 5]] as const
    return S(364, 170, <>{[0, 1].flatMap(o => w.map((n, i) => <R key={n + o} id={n}><rect x={(o * 7 + i) * 26 + 1} y="2" width="24.500" height="164" rx="2" fill="#fff" /></R>))}{[0, 1].flatMap(o => bl.map(([n, i]) => <R key={n + o} id={n}><rect x={(o * 7 + i) * 26 + 18} y="2" width="17" height="102" rx="2" fill="#0F2350" /></R>))}</>) }

  if (scene === 'pitch') return S(360, 236, <><R id="grass" name={t('Rest of the pitch')}><rect width="360" height="236" fill="#4FA85F" /></R><g className="lines"><rect x="10" y="10" width="340" height="216" /><path d="M180 10v216" /><circle cx="180" cy="118" r="30" /><rect x="10" y="48" width="54" height="140" /><rect x="10" y="85" width="18" height="66" /><rect x="296" y="48" width="54" height="140" /><rect x="332" y="85" width="18" height="66" /><path d="M64 95a30 30 0 0 1 0 46M296 95a30 30 0 0 0 0 46" /></g>
    {[['penspot', 46, 118], ['centre', 180, 118], ['penspotR', 314, 118], ['corner', 14, 14], ['corner2', 14, 222]].map(([id, x, y]) => <R key={id} id={id as string}><circle cx={x} cy={y} r="13" fill="transparent" stroke="none" className="hit" /><circle cx={x} cy={y} r="4.500" fill="#fff" /></R>)}</>)

  if (scene === 'chess') { const [, x, from] = target.split(':'); return S(320, 320, <>{Array.from({ length: 64 }, (_, i) => { const f = i % 8, r = 7 - (i >> 3), id = String.fromCharCode(97 + f) + (r + 1); return <R key={id} id={id} name={id}><rect x={f * 40} y={(7 - r) * 40} width="40" height="40" fill={(f + r) % 2 ? '#FFF4D6' : '#6FA9C9'} /></R> })}
    {from && <g pointerEvents="none"><circle cx={(from.charCodeAt(0) - 97) * 40 + 20} cy={(8 - +from[1]) * 40 + 20} r="15" fill="#0F2350" /><text x={(from.charCodeAt(0) - 97) * 40 + 20} y={(8 - +from[1]) * 40 + 26} textAnchor="middle" fill="#fff" style={{ fontSize: 17, fill: '#fff' }}>N</text></g>}
    <g pointerEvents="none">{'abcdefgh'.split('').map((c, i) => x !== 'e4' && <text key={c} x={i * 40 + 37} y="317" textAnchor="end" className="sm">{c}</text>)}{x !== 'e4' && [1, 2, 3, 4, 5, 6, 7, 8].map(n => <text key={n} x="3" y={(8 - n) * 40 + 12} className="sm">{n}</text>)}</g></>) }

  if (scene === 'cell') return S(320, 240, <><R id="wall"><rect x="6" y="6" width="308" height="228" rx="22" fill="#7CB35A" /></R><R id="cytoplasm"><rect x="16" y="16" width="288" height="208" rx="15" fill="#DDF0BE" /></R><R id="vacuole"><path d="M110 62c40-18 118-14 142 14s20 86-14 104-104 14-128-8-34-94 0-110z" fill="#A9DCEF" /></R><R id="nucleus"><circle cx="62" cy="70" r="33" fill="#C99BE8" /><circle cx="69" cy="65" r="10" fill="#7E4BB8" /></R>
    {[[70, 178, 20], [272, 48, -24], [150, 206, 4], [284, 172, 78]].map(([x, y, a], i) => <R key={i} id="chloroplast"><g transform={`rotate(${a} ${x} ${y})`}><ellipse cx={x} cy={y} rx="23" ry="11.500" fill="#3E9A4B" /><path d={`M${x - 13} ${y - 5}v10M${x - 4} ${y - 7}v14M${x + 5} ${y - 7}v14M${x + 13} ${y - 5}v10`} className="ln thin" /></g></R>)}
    {[[40, 130, 60], [188, 32, -8], [226, 210, 12]].map(([x, y, a], i) => <R key={i} id="mitochondrion"><g transform={`rotate(${a} ${x} ${y})`}><ellipse cx={x} cy={y} rx="17" ry="8.500" fill="#F2875E" /><path d={`M${x - 11} ${y}l4-4 4 8 4-8 4 8 4-8 3 4`} className="ln thin" fill="none" /></g></R>)}</>)

  // body: organs seen from the front, so the body's right side is on the left
  return S(300, 340, <><path d="M150 8c26 0 38 18 36 42-1 14-6 24-12 30v12c26 6 62 10 74 34 10 22 14 70 16 118l-26 4-14-76c-2 30-4 60 2 90v78H74v-78c6-30 4-60 2-90l-14 76-26-4c2-48 6-96 16-118 12-24 48-28 74-34V80c-6-6-11-16-12-30-2-24 10-42 36-42z" fill="#FFD9C2" className="ln" />
    <R id="brain"><path d="M150 14c18 0 29 11 29 27-8 7-18 6-24 3-8 6-18 6-24 2-5 1-9-1-10-5 0-16 11-27 29-27z" fill="#F2A3B5" /></R>
    <R id="lung"><path d="M136 116c-20-12-40 14-44 50-2 20 2 28 14 24 16-4 30-8 32-22z" fill="#8FC4E8" /></R><R id="lung"><path d="M164 116c20-12 40 14 44 50 2 20-2 28-14 24-10-3-18-6-24-10l-4-22z" fill="#8FC4E8" /></R>
    <R id="heart"><path d="M146 142c8-8 18-4 20 4 10-4 18 6 14 16-4 12-14 20-24 24-10-6-18-14-20-24-1-10 4-17 10-20z" fill="#E0403A" /></R>
    <R id="kidney"><path d="M112 246c-12-4-20 6-18 18s12 18 18 10c4-6-2-10 0-16s4-10 0-12z" fill="#8E3B46" /></R><R id="kidney"><path d="M188 242c12-4 20 6 18 18s-12 18-18 10c-4-6 2-10 0-16s-4-10 0-12z" fill="#8E3B46" /></R>
    <R id="intestine"><path d="M122 254c10-8 46-8 56 0 8 10 8 40 2 52-8 12-52 12-60 0-6-12-6-42 2-52z" fill="#F3B27A" /><path d="M126 266h44c6 0 6 10 0 10h-40c-6 0-6 10 0 10h40c6 0 6 10 0 10h-40" className="ln thin" fill="none" /></R>
    <R id="stomach"><path d="M166 194c4 8 14 4 24 6 12 4 14 20 6 30-10 12-28 14-40 10-6-2-4-10 2-12 10-2 12-8 8-16-2-6-4-12 0-18z" fill="#F7C64B" /></R>
    <R id="liver"><path d="M94 200c20-8 56-8 68-2 2 8-6 14-14 18-14 8-28 16-46 22-10 0-14-28-8-38z" fill="#A4532F" /></R></>)
}
