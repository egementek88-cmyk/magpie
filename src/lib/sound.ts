import { disk } from './store'
let ctx: AudioContext | null = null, nodes: AudioScheduledSourceNode[] = []
export let soundOn = disk.get('sound', true)
export const setSound = (v: boolean) => { soundOn = v; disk.set('sound', v) }
function ac() {
  if (!ctx) { try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'playback') } catch { } ctx = new (window.AudioContext || (window as any).webkitAudioContext)() }
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
function tone(f: number, at: number, len: number, vol = .22, type: OscillatorType = 'triangle') {
  const c = ac(), g = c.createGain(), t = c.currentTime + at; g.connect(c.destination)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(vol * .35, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len)
  for (const [m, v] of type === 'triangle' ? [[1, 1], [2, .25]] : [[1, 1]]) { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f * m; og.gain.value = v; o.connect(og).connect(g); o.start(t); o.stop(t + len + .02); nodes.push(o) }
}
export function stopAudio() { nodes.forEach(n => { try { n.stop() } catch { } }); nodes = [] }

/** note/beats pairs; note 0 is a rest */
const MEL: Record<string, [number, [number, number][]]> = {
  ode: [.42, [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2]]],
  elise: [.44, [[76, .5], [75, .5], [76, .5], [75, .5], [76, .5], [71, .5], [74, .5], [72, .5], [69, 1.5], [60, .5], [64, .5], [69, .5], [71, 1.5], [64, .5], [68, .5], [71, .5], [72, 1.5]]],
  fifth: [.36, [[0, .5], [67, .5], [67, .5], [67, .5], [63, 3], [0, .5], [65, .5], [65, .5], [65, .5], [62, 3.5]]],
  nacht: [.4, [[67, 1], [0, .5], [62, .5], [67, 1], [0, .5], [62, .5], [67, .5], [62, .5], [67, .5], [71, .5], [74, 1.5], [0, .5], [72, 1], [0, .5], [69, .5], [72, 1], [0, .5], [69, .5], [72, .5], [69, .5], [66, .5], [69, .5], [62, 1.5]]],
  king: [.4, [[47, .5], [49, .5], [50, .5], [52, .5], [54, .5], [50, .5], [54, 1], [53, .5], [49, .5], [53, 1], [52, .5], [48, .5], [52, 1], [47, .5], [49, .5], [50, .5], [52, .5], [54, .5], [50, .5], [54, .5], [59, .5], [57, .5], [54, .5], [50, .5], [54, .5], [57, 2]]],
}
const MORSE: Record<string, string> = { S: '...', O: '---' }
/** Plays "mel:ode", "chord:60,64,67", "seq:60,67", "beat:3" or "morse:SOS". Returns seconds. */
export function playClip(clip: string): number {
  stopAudio(); const [kind, arg] = clip.split(':'); let t = .06
  if (kind === 'mel') { const [b, n] = MEL[arg]; for (const [p, l] of n) { if (p) tone(hz(p + (p < 58 ? 12 : 0)), t, l * b * 1.05, .28); t += l * b } }
  else if (kind === 'chord') { const n = arg.split(',').map(Number); n.forEach((p, i) => tone(hz(p), t + i * .35, .5, .2)); t += n.length * .35 + .25; n.forEach(p => tone(hz(p), t, 1.8, .15)); t += 1.8 }
  else if (kind === 'seq') for (const p of arg.split(',')) { tone(hz(+p), t, .55, .26); t += .5 }
  else if (kind === 'beat') { for (let bar = 0; bar < 4; bar++) for (let i = 0; i < +arg; i++) { tone(i ? 620 : 1050, t, .09, i ? .16 : .34, 'sine'); t += .42 } }
  else if (kind === 'morse') for (const ch of arg) { for (const m of MORSE[ch]) { const l = m === '.' ? .1 : .3; tone(660, t, l, .25, 'sine'); t += l + .1 } t += .22 }
  return t
}
export function fx(k: 'tap' | 'right' | 'wrong' | 'part' | 'win' | 'tick') {
  if (!soundOn) return
  try {
    if (k === 'tap') tone(520, 0, .05, .05, 'sine')
    if (k === 'tick') tone(880, 0, .05, .08, 'sine')
    if (k === 'right') { tone(hz(72), 0, .14, .12); tone(hz(79), .09, .26, .13) }
    if (k === 'part') tone(hz(72), 0, .22, .1)
    if (k === 'wrong') { tone(hz(55), 0, .16, .13); tone(hz(51), .11, .28, .12) }
    if (k === 'win') [67, 72, 76, 79].forEach((n, i) => tone(hz(n), i * .1, .3, .12))
  } catch { }
}
