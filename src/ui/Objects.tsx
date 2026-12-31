export { Bird, Obj } from '#look'
const I: Record<string, string> = {
  play: 'M8 5v14l11-7z', friends: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14c2.200.9 3.500 3 3.500 6',
  pool: 'M4 6h16M4 12h16M4 18h10M18 15v6M15 18h6', you: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7',
  close: 'M5 5l14 14M19 5L5 19', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M4 12.500l5 5L20 6.500', flag: 'M6 21V4h12l-3 4 3 4H6', look: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20M10.500 7.500v6M7.500 10.500h6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', drag: 'M5 9h14M5 15h14',
}
export const Icon = ({ n, size = 24 }: { n: string; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>
