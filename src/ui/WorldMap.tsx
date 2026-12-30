import { useEffect, useMemo, useRef, useState } from 'react'
import { geoArea, geoCentroid, geoDistance, geoMercator, geoNaturalEarth1, geoPath, geoAzimuthalEqualArea } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Feature, MultiPolygon, Polygon } from 'geojson'
import world from '../data/world.json'
import names from '../data/names.json'
import { Icon } from './Objects'
import { ROUTES } from './routes'
import { t } from '../lib/i18n'

type F = Feature<Polygon | MultiPolygon>
const feats = (feature(world as any, (world as any).objects.countries) as any).features as F[]
const W = 1000, H = 520
const proj = geoNaturalEarth1().fitExtent([[2, 2], [W - 2, H - 2]], { type: 'Sphere' } as any)
const path = geoPath(proj)
let P: { id: string; p: Path2D; f: F }[] | null = null, sphere: Path2D
const paths = () => { if (!P) { P = feats.map(f => ({ id: String(f.id), p: new Path2D(path(f) ?? ''), f })); sphere = new Path2D(path({ type: 'Sphere' } as any)!) } return P }

/** The largest piece of a country, so that far-off islands do not skew the view. */
function mainland(f: F): Polygon {
  if (f.geometry.type === 'Polygon') return f.geometry
  const parts = f.geometry.coordinates.map(c => ({ type: 'Polygon', coordinates: c }) as Polygon)
  return parts.sort((a, b) => geoArea(b) - geoArea(a))[0]
}
const boundsOf = (ids: string[]) => {
  const b = ids.map(id => feats.find(f => f.id === id)).filter(Boolean).map(f => path.bounds(mainland(f!) as any))
  return [Math.min(...b.map(x => x[0][0])), Math.min(...b.map(x => x[0][1])), Math.max(...b.map(x => x[1][0])), Math.max(...b.map(x => x[1][1]))]
}

/** Where a country's name fits best: the middle of the widest stretch of its mainland, in map units. */
let spots: { name: string; x: number; y: number; w: number }[] | null = null
function labels() {
  if (spots) return spots
  spots = []
  for (const f of feats) {
    const name = (names as Record<string, string>)[String(f.id)]; if (!name) continue
    const m = mainland(f), raw = m.coordinates[0], over = raw.some((c, i) => i > 0 && Math.abs(c[0] - raw[i - 1][0]) > 300), ring = raw.map(c => proj([over && c[0] < 0 ? 180 : c[0], c[1]])!) /* Russia reaches past the edge of the map */, b = path.bounds(m as any), h = b[1][1] - b[0][1]; let best = { x: 0, y: 0, w: 0, v: -1 }
    for (let i = 1; i < 24; i++) {
      const y = b[0][1] + h * i / 24, xs: number[] = []
      for (let j = 0; j + 1 < ring.length; j++) { const [p, q] = [ring[j], ring[j + 1]]; if ((p[1] > y) !== (q[1] > y) && Math.abs(p[0] - q[0]) < 200) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])) }
      xs.sort((a, b) => a - b); for (let j = 0; j + 1 < xs.length; j += 2) { const w = xs[j + 1] - xs[j], v = w * (1 - Math.abs(i / 24 - .5)); if (v > best.v) best = { x: (xs[j] + xs[j + 1]) / 2, y, w, v } }
    }
    if (best.v > 0) spots.push({ name, x: best.x, y: best.y, w: best.w })
  }
  return spots.sort((a, b) => b.w - a.w)
}

export interface MapProps {
  mode?: 'view' | 'pin' | 'country'
  hl?: string[]; route?: string
  pin?: [number, number] | null; answer?: [number, number] | null; answerLabel?: string
  picked?: string | null; correct?: string | null
  onPin?: (p: [number, number]) => void; onCountry?: (cc: string) => void
  label: string
  /** Country names. Leave them off while the names themselves are the question. */
  names?: boolean
}
export function WorldMap(m: MapProps) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const st = useRef({ k: 1, x: 0, y: 0, w: 0, h: 0, min: .3 }), props = useRef(m); props.current = m
  const raf = useRef(0), anim = useRef(0), [, ping] = useState(0)

  const clamp = () => {
    const s = st.current; s.k = Math.max(s.min, Math.min(40, s.k)); const pad = 40
    s.x = W * s.k <= s.w ? (s.w - W * s.k) / 2 : Math.min(pad, Math.max(s.w - W * s.k - pad, s.x)); s.y = H * s.k <= s.h ? (s.h - H * s.k) / 2 : Math.min(pad, Math.max(s.h - H * s.k - pad, s.y))
  }
  const draw = () => {
    const c = cv.current; if (!c) return; const g = c.getContext('2d')!, s = st.current, p = props.current, dpr = Math.min(3, devicePixelRatio || 1)
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#17307E'; g.fillRect(0, 0, s.w, s.h)
    g.setTransform(dpr * s.k, 0, 0, dpr * s.k, dpr * s.x, dpr * s.y); const list = paths(); g.fillStyle = '#2A4BB8'; g.fill(sphere)
    g.lineWidth = .8 / s.k; g.strokeStyle = '#17307E'; g.lineJoin = 'round'
    for (const { id, p: d } of list) {
      g.fillStyle = id === p.correct ? '#2FB37C' : id === p.picked && p.correct ? '#E0403A' : id === p.picked ? '#FFC83D' : p.hl?.includes(id) ? '#FFC83D' : '#D5EBE4'
      g.fill(d); g.stroke(d)
    }
    if (p.names) { // widest countries first; a name is skipped when it would not fit or would touch another
      const r = 1 / s.k, room = 1.3 + Math.max(0, s.k - 2) * .16, put: number[][] = []
      for (const ll of [p.pin, p.answer]) if (ll) { const q = proj([ll[1], ll[0]])!, X = q[0] * s.k + s.x, Y = q[1] * s.k + s.y; put.push([X - 13, Y - 36, X + 13, Y + 2]); if (ll === p.answer && p.answerLabel) { g.font = `700 ${14 * r}px "Atkinson Hyperlegible Next Variable", sans-serif`; const w = g.measureText(p.answerLabel).width * s.k / 2 + 4, cx = Math.min(Math.max(X, 8 + w), s.w - 8 - w); put.push([cx - w, Y, cx + w, Y + 26]) } }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
      for (const c of labels()) {
        const X = c.x * s.k + s.x, Y = c.y * s.k + s.y; if (X < -60 || X > s.w + 60 || Y < -10 || Y > s.h + 10) continue
        const px = Math.max(10.5, Math.min(15, c.w * s.k / c.name.length * 1.5)); g.font = `650 ${px * r}px "Atkinson Hyperlegible Next Variable", sans-serif`; const w = g.measureText(c.name).width * s.k; if (w > c.w * s.k * room) continue
        const b = [X - w / 2 - 3, Y - px * .6, X + w / 2 + 3, Y + px * .6]; if (put.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue; put.push(b)
        g.lineWidth = 3 * r; g.strokeStyle = '#ffffffc0'; g.strokeText(c.name, c.x, c.y); g.fillStyle = '#0F2350'; g.fillText(c.name, c.x, c.y)
      }
      g.textBaseline = 'alphabetic'
    }
    const at = (ll: [number, number]) => proj([ll[1], ll[0]])!
    if (p.route) {
      const r = ROUTES[p.route], d = new Path2D(path({ type: 'LineString', coordinates: r.map(([a, b]) => [b, a]) } as any)!); g.lineCap = 'round'
      for (const [c, w] of [['#0F2350', 6], ['#FFC83D', 2.8]] as const) { g.strokeStyle = c; g.lineWidth = w / s.k; g.stroke(d) }
      const dot = (ll: number[], col: string) => { const q = at(ll as any); g.beginPath(); g.arc(q[0], q[1], 6 / s.k, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2 / s.k; g.strokeStyle = '#0F2350'; g.stroke() }; dot(r[0], '#fff'); dot(r.at(-1)!, '#E0403A')
    }
    const mark = (ll: [number, number], col: string) => { const [x, y] = at(ll), r = 1 / s.k; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 14 * r, y - 17 * r, x - 11 * r, y - 34 * r, x, y - 34 * r); g.bezierCurveTo(x + 11 * r, y - 34 * r, x + 14 * r, y - 17 * r, x, y); g.fillStyle = col; g.fill(); g.lineWidth = 2.4 * r; g.strokeStyle = '#0F2350'; g.stroke(); g.beginPath(); g.arc(x, y - 22 * r, 4 * r, 0, 7); g.fillStyle = '#0F2350'; g.fill() }
    if (p.answer && p.pin) { const a = at(p.pin), b = at(p.answer); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.setLineDash([5 / s.k, 5 / s.k]); g.lineWidth = 2.4 / s.k; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([]) }
    if (p.pin) mark(p.pin, '#FFC83D'); if (p.answer) mark(p.answer, '#2FB37C')
    if (p.answer && p.answerLabel) { const [x, y] = at(p.answer), r = 1 / s.k; g.font = `700 ${14 * r}px "Atkinson Hyperlegible Next Variable", sans-serif`; g.textAlign = 'center'; g.lineWidth = 4 * r; g.strokeStyle = '#0F2350'; g.lineJoin = 'round'; const tw = g.measureText(p.answerLabel).width / 2; const cx = Math.min(Math.max(x, (-s.x + 8) * r + tw), (s.w - s.x - 8) * r - tw); g.strokeText(p.answerLabel, cx, y + 18 * r); g.fillStyle = '#fff'; g.fillText(p.answerLabel, cx, y + 18 * r) }
  }
  const redraw = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(draw) }
  /** Move the view so that these map bounds fit, animated unless told otherwise. */
  const fit = (b: number[], pad: number, maxK = 12, jump = false) => {
    const s = st.current, w = Math.max(b[2] - b[0], 1), h = Math.max(b[3] - b[1], 1), k = Math.max(s.min, Math.min(maxK, Math.min((s.w - pad * 2) / w, (s.h - pad * 2) / h)))
    const to = { k, x: s.w / 2 - (b[0] + b[2]) / 2 * k, y: s.h / 2 - (b[1] + b[3]) / 2 * k }, from = { ...s }, t0 = performance.now(); cancelAnimationFrame(anim.current)
    const step = (now: number) => { const u = jump || matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : Math.min(1, (now - t0) / 600), e = 1 - (1 - u) ** 3; s.k = from.k + (to.k - from.k) * e; s.x = from.x + (to.x - from.x) * e; s.y = from.y + (to.y - from.y) * e; if (u === 1) clamp(); draw(); if (u < 1) anim.current = requestAnimationFrame(step) }
    step(jump ? t0 : performance.now())
  }
  const home = () => {
    const s = st.current, p = props.current; s.min = Math.min(s.w / W, s.h / H) * .98
    if (p.hl?.length) { const near = p.hl.filter(id => { const x = boundsOf([id]); return x[2] - x[0] < W * .4 }), b = boundsOf(near.length > 1 ? near : p.hl) // a giant such as Russia should not push everything else out of sight
      const w = b[2] - b[0], h = b[3] - b[1], g = p.hl.length > 1 ? .15 : .9; fit([b[0] - w * g, b[1] - h * g, b[2] + w * g, b[3] + h * g], 10, 7, true) }
    else if (p.route) { const b = path.bounds({ type: 'LineString', coordinates: ROUTES[p.route].map(([a, c]) => [c, a]) } as any); fit([b[0][0], b[0][1], b[1][0], b[1][1]], 34, 7, true) }
    else { s.k = Math.max(s.h / H, s.w / W); s.x = s.w / 2 - 520 * s.k; s.y = (s.h - H * s.k) / 2; clamp(); draw() }
  }
  useEffect(() => {
    const c = cv.current!, el = box.current!, s = st.current
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight, first = !s.w; if (!w || (w === s.w && h === s.h)) return; const dpr = Math.min(3, devicePixelRatio || 1); s.w = w; s.h = h; c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'; if (first) home(); else { clamp(); draw() } }); ro.observe(el)
    const pts = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0, down = 0, multi = false
    const pos = (e: PointerEvent | WheelEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const zoom = (f: number, x: number, y: number) => { const k0 = s.k; s.k = Math.max(s.min, Math.min(40, s.k * f)); const r = s.k / k0; s.x = x - (x - s.x) * r; s.y = y - (y - s.y) * r; clamp(); redraw() }
    ;(c as any).zoomBy = (f: number) => zoom(f, s.w / 2, s.h / 2)
    const dn = (e: PointerEvent) => { cancelAnimationFrame(anim.current); c.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); if (pts.size === 1) { moved = 0; multi = false; down = e.timeStamp } else { multi = true; const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) } }
    const mv = (e: PointerEvent) => {
      const o = pts.get(e.pointerId); if (!o) return; const n = pos(e)
      if (pts.size === 1) { moved += Math.hypot(n.x - o.x, n.y - o.y); if (moved > 8) { s.x += n.x - o.x; s.y += n.y - o.y; clamp(); redraw() } pts.set(e.pointerId, n) }
      else { const [a0, b0] = [...pts.values()], mx = (a0.x + b0.x) / 2, my = (a0.y + b0.y) / 2; pts.set(e.pointerId, n); const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); s.x += (a.x + b.x) / 2 - mx; s.y += (a.y + b.y) / 2 - my; zoom(d / (pinch || d), (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d }
    }
    const up = (e: PointerEvent) => {
      const o = pts.get(e.pointerId); pts.delete(e.pointerId); if (!o || pts.size || multi || moved > 8 || e.type !== 'pointerup' || e.timeStamp - down > 700) return
      const p = props.current, x = (o.x - s.x) / s.k, y = (o.y - s.y) / s.k
      if (p.mode === 'pin') { const ll = proj.invert!([x, y]); if (ll && Math.abs(ll[1]) <= 90 && Math.abs(ll[0]) <= 180) p.onPin?.([ll[1], ll[0]]) }
      if (p.mode === 'country') { const g = c.getContext('2d')!; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); let hit = ''; const list = paths(); outer: for (const r of [0, 5, 10, 16]) for (let a = 0; a < (r ? 8 : 1); a++) { const xx = x + Math.cos(a * Math.PI / 4) * r / s.k, yy = y + Math.sin(a * Math.PI / 4) * r / s.k; for (const q of list) if (g.isPointInPath(q.p, xx, yy)) { hit = q.id; break outer } } g.restore(); if (hit) p.onCountry?.(hit) }
    }
    const wh = (e: WheelEvent) => { e.preventDefault(); const p = pos(e); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), p.x, p.y) }
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', wh, { passive: false }); ping(1)
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); cancelAnimationFrame(anim.current) }
  }, [])
  useEffect(redraw)
  useEffect(() => { // show the answer
    if (!st.current.w) return
    if (m.answer) { const a = proj([m.answer[1], m.answer[0]])!, b = m.pin ? proj([m.pin[1], m.pin[0]])! : a, r = 28; fit([Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r], 26, 7) }
    else if (m.correct) { const b = boundsOf([m.correct, ...(m.picked ? [m.picked] : [])]), r = 24; fit([b[0] - r, b[1] - r, b[2] + r, b[3] + r], 16, 6) }
  }, [m.answer, m.correct])
  return <div className="map" ref={box}>
    <canvas ref={cv} role="img" aria-label={m.label} />
    <div className="mapzoom"><button aria-label={t('Zoom in')} onClick={() => (cv.current as any)?.zoomBy(1.7)}><Icon n="plus" size={20} /></button><button aria-label={t('Zoom out')} onClick={() => (cv.current as any)?.zoomBy(1 / 1.7)}><Icon n="minus" size={20} /></button></div>
  </div>
}
export const isLand = (cc: string) => feats.some(f => f.id === cc)

/** Outline of one country, without far-off territories. */
export function Silhouette({ cc }: { cc: string }) {
  const d = useMemo(() => {
    const f = feats.find(x => x.id === cc)!, polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(c => ({ type: 'Polygon', coordinates: c }) as Polygon), main = mainland(f), A = geoArea(main), c0 = geoCentroid(main as any)
    const lim = ({ NO: 11, US: 20, ES: 9, PT: 6, CL: 14, IN: 14, EC: 5 } as any)[cc] ?? 26
    const keep = polys.filter(p => geoArea(p) > A * .012 && geoDistance(geoCentroid(p as any), c0) * 57.3 < lim), g = { type: 'MultiPolygon', coordinates: keep.map(p => p.coordinates) } as any, c = geoCentroid(g)
    const pr = (cc === 'CL' ? geoMercator() : geoAzimuthalEqualArea()).rotate([-c[0], cc === 'CL' ? 0 : -c[1]]).fitExtent([[12, 12], [308, 228]], g); return geoPath(pr)(g)!
  }, [cc])
  return <svg viewBox="0 0 320 240" className="silhouette" role="img" aria-label={t('Outline of a country')}><path d={d} /></svg>
}
