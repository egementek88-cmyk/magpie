import type { ReactNode } from 'react'
/** The cabinet's objects. Class a, b and c are fills that appear as a category is learned; strokes always show. */
const O: Record<string, ReactNode> = {
  geography: <><circle className="a" cx="32" cy="28" r="19" /><path className="b" d="M20 14c6-1 10 2 9 6s-7 4-8 8-5 2-7-1c0-5 2-10 6-13zM36 24c5-3 11-1 14 3-1 8-5 13-10 16-4-2-3-7-6-9s-2-8 2-10z" /><path d="M12 12a27 27 0 0 0 38 37M32 52v6M21 58h22" fill="none" /></>,
  history: <><path className="a" d="M24 8h16v5l-3 4c9 4 13 11 13 18 0 10-7 17-11 21H25c-4-4-11-11-11-21 0-7 4-14 13-18l-3-4z" /><path className="b" d="M14.500 31h35c.7 3 .6 6 0 9h-35c-.7-3-.7-6 0-9z" /><path d="M19 36l4-3 4 5 5-5 5 5 5-5 4 3M26 17c-9-3-14 3-11 10M38 17c9-3 14 3 11 10" fill="none" /></>,
  science: <><path className="a" d="M26 8h12v15l13 25c2 4 0 8-5 8H18c-5 0-7-4-5-8l13-25z" /><path className="b" d="M20 36h25l6 12c2 4 0 8-5 8H18c-5 0-7-4-5-8z" /><path d="M23 8h18" /><circle className="c" cx="28" cy="46" r="3" /><circle className="c" cx="38" cy="42" r="2" /></>,
  space: <><circle className="a" cx="32" cy="32" r="16" /><path className="b" d="M17 27c9 3 21 3 30 0 1.500 4 1.500 7 .5 10-10 3-21 3-31 0-1-3-1-7 .5-10z" /><path className="c" d="M18 25C6 30 1 36 3 40c3 5 19 3 34-4s26-16 24-21c-2-3-9-2-17 1 4 1 6 1 6 3 0 3-9 9-20 14S10 40 9 37c0-2 3-6 9-12z" /></>,
  nature: <><path className="a" d="M32 18c11 0 17 9 17 20S41 57 32 57s-17-8-17-19 6-20 17-20z" /><path className="b" d="M22 18c0-7 4-11 10-11s10 4 10 11c-3 3-17 3-20 0z" /><path d="M32 20v37M26 7l-5-4M38 7l5-4M16 32H6M15 42l-9 4M48 32h10M49 42l9 4" /><circle className="c" cx="24" cy="32" r="3.500" /><circle className="c" cx="40" cy="32" r="3.500" /><circle className="c" cx="25" cy="45" r="3" /><circle className="c" cx="39" cy="45" r="3" /></>,
  body: <><path className="a" d="M32 56C14 44 8 34 9 25c1-8 7-13 13-13 5 0 8 3 10 6 2-3 5-6 10-6 6 0 12 5 13 13 1 9-5 19-23 31z" /><path className="b" d="M9 27h11l4-7 7 16 5-12 3 6h16c-1 8-7 16-23 26C16 44 9 35 9 27z" /></>,
  tech: <><rect className="a" x="14" y="14" width="36" height="36" rx="3" /><rect className="b" x="23" y="23" width="18" height="18" rx="2" /><path d="M22 14V6M32 14V6M42 14V6M22 58v-8M32 58v-8M42 58v-8M14 22H6M14 32H6M14 42H6M58 22h-8M58 32h-8M58 42h-8" /></>,
  maths: <><path className="a" d="M8 54V10l46 44z" /><path className="b" d="M18 44V32l13 12z" /><path d="M8 20h5M8 29h5M8 38h5M8 47h5" /><circle className="c" cx="46" cy="18" r="9" /><path d="M46 18l5-4M46 18v-5" /></>,
  art: <><path className="a" d="M32 9c15 0 25 9 25 20 0 9-8 11-14 10s-9 2-6 7-1 10-8 9C15 54 6 45 6 32 6 18 17 9 32 9z" /><circle className="b" cx="19" cy="28" r="4" /><circle className="c" cx="29" cy="19" r="4" /><circle className="b" cx="42" cy="20" r="4" /><circle className="c" cx="19" cy="41" r="4" /></>,
  language: <><path className="a" d="M32 16c-6-5-15-6-25-5v38c10-1 19 0 25 5 6-5 15-6 25-5V11c-10-1-19 0-25 5z" /><path className="b" d="M32 16c6-5 15-6 25-5v38c-10-1-19 0-25 5z" /><path d="M13 21c5 0 9 1 13 3M13 30c5 0 9 1 13 3M13 39c5 0 9 1 13 3M51 21c-5 0-9 1-13 3M51 30c-5 0-9 1-13 3" fill="none" /></>,
  english: <><path className="b" d="M16 31C8 32 9 24 3 21l6-3c7 2 6 9 11 9z" /><path d="M47 27c13-5 15 16-1 18" fill="none" /><path className="a" d="M19 24h26c7 8 7 23-3 31H22c-10-8-10-23-3-31z" /><path className="b" d="M20 24c1-10 23-10 24 0z" /><circle className="c" cx="32" cy="13" r="3.500" /><path className="c" d="M15.500 36h33c.5 3 .3 5-.3 8H15.800c-.6-3-.8-5-.3-8z" /></>,
  turkish: <><ellipse className="c" cx="32" cy="53" rx="23" ry="6" /><path className="a" d="M21 9h22c2 9-5 12-5 19s7 10 6 19c-1 7-23 7-24 0-1-9 6-12 6-19s-7-10-5-19z" /><path className="b" d="M22.500 18h19c-2 4-3.500 6-3.500 10 0 7 7 10 6 19-1 7-23 7-24 0-1-9 6-12 6-19 0-4-1.500-6-3.500-10z" /></>,
  philosophy: <><path className="a" d="M44 57H20V47c-7-4-10-10-10-17C10 17 20 8 32 8s21 8 21 20l5 9c1 2 0 3-2 3h-3v6c0 3-2 5-5 5h-4z" /><path className="b" d="M22 28c0-6 4-10 10-10s10 4 10 9c0 6-6 6-7 12h-6c0-9 7-9 7-13 0-2-2-3-4-3s-4 2-4 5z" /><circle className="c" cx="32" cy="44" r="2.800" /></>,
  religion: <><path className="a" d="M32 6l25 14v5H7v-5z" /><path className="b" d="M11 25h8v24h-8zM28 25h8v24h-8zM45 25h8v24h-8z" /><path className="a" d="M7 49h50v7H7z" /><circle className="c" cx="32" cy="17" r="3" /></>,
  politics: <><path className="a" d="M8 30h48v26H8z" /><path className="b" d="M20 30l4-23h20l-4 23z" /><path d="M20 30h24M25 17l5 5 8-9" fill="none" /><path className="c" d="M8 30h48v6H8z" /></>,
  economics: <><ellipse className="b" cx="26" cy="49" rx="18" ry="7" /><path className="b" d="M8 41v8c0 4 8 7 18 7s18-3 18-7v-8" /><ellipse className="b" cx="26" cy="41" rx="18" ry="7" /><path className="a" d="M8 32v9c0 4 8 7 18 7s18-3 18-7v-9" /><ellipse className="a" cx="26" cy="32" rx="18" ry="7" /><circle className="a" cx="45" cy="18" r="12" /><path d="M45 11v14M49 14c-6-3-9 3-4 4s2 7-4 4" fill="none" /></>,
  film: <><path className="b" d="M8 26h48v30H8z" /><path className="a" d="M7 17l46-10 2 9L9 26z" /><path d="M17 15l6 8M28 12.500l6 8M39 10l6 8" /><path className="c" d="M27 34l12 7-12 7z" /></>,
  music: <><circle className="a" cx="32" cy="32" r="25" /><circle cx="32" cy="32" r="18" fill="none" /><circle cx="32" cy="32" r="13.500" fill="none" /><circle className="b" cx="32" cy="32" r="8.500" /><circle className="c" cx="32" cy="32" r="2" /></>,
  sports: <><circle className="a" cx="32" cy="32" r="25" /><path className="b" d="M32 21l10.500 7.600-4 12.400h-13l-4-12.400z" /><path d="M32 21V8M42.500 28.600L55 24M38.500 41l8 11M25.500 41l-8 11M21.500 28.600L9 24" /></>,
  games: <><circle className="a" cx="32" cy="17" r="10" /><path className="b" d="M24 28h16l-3 4c1 8 3 12 7 16H20c4-4 6-8 7-16z" /><path className="a" d="M15 48h34v9H15z" /></>,
  food: <><path className="b" d="M7 30h50c0 13-8 22-17 24H24C15 52 7 43 7 30z" /><path className="a" d="M12 30c1-8 8-11 12-9 2-5 11-6 14-1 6-2 13 3 14 10z" /><path d="M22 57h20M24 10c-3 3 3 4 0 8M33 7c-3 3 3 4 0 8M42 10c-3 3 3 4 0 8" fill="none" /></>,
  everyday: <><path className="a" d="M32 9C17 9 7 19 6 33c4-4 9-4 13 0 4-4 9-4 13 0 4-4 9-4 13 0 4-4 9-4 13 0C57 19 47 9 32 9z" /><path className="b" d="M32 9c-7 5-12 14-13 24 4-4 9-4 13 0 4-4 9-4 13 0C44 23 39 14 32 9z" /><path d="M32 9V5M32 33v18c0 7 10 7 10 0" fill="none" /></>,
  current: <><path className="a" d="M7 11h41v41c0 3 2 5 4.500 5H13c-4 0-6-2-6-6z" /><path className="b" d="M48 22h9v30c0 7-9 7-9 0z" /><path className="c" d="M14 19h13v12H14z" /><path d="M33 20h9M33 26h9M14 38h28M14 44h28M14 50h20" /></>,
}
/** Draws an object, solid up to `level` (0 to 1) from the bottom. */
export function Obj({ id, level = 1, className = '' }: { id: string; level?: number; className?: string }) {
  const art = O[id] ?? O.geography
  return <svg viewBox="0 0 64 64" className={'obj ' + className} aria-hidden="true">
    {level < 1 && <g className="hollow">{art}</g>}
    {level > 0 && <g className="solid" style={level < 1 ? { clipPath: `inset(${(1 - level) * 100}% 0 0 0)` } : undefined}>{art}</g>}
  </svg>
}
export const OBJ_IDS = Object.keys(O)

export function Bird({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 120 96" className={className} aria-hidden="true">
    <path d="M44 48C30 60 14 74 4 91l9 1c13-10 28-20 42-26z" fill="var(--wing)" />
    <path d="M36 44c4-16 18-26 34-25 4-10 13-15 22-13 8 2 12 8 12 14l12 5-13 4c-1 24-16 41-38 41-20 0-33-10-29-26z" fill="var(--ink)" />
    <path d="M60 68c18 2 30-8 34-26-9-3-18 1-23 9-3 6-6 12-11 17z" fill="#fff" />
    <path d="M37 43c12-6 26-4 33 6-6 11-17 17-30 15-5-6-6-14-3-21z" fill="var(--wing)" />
    <path d="M42 46c9-3 17-2 22 3-4 6-11 9-19 9z" fill="#fff" />
    <circle cx="92" cy="17" r="3" fill="#fff" /><path d="M66 69l-2 18M74 68l1 19M59 88h9M71 88h9" stroke="var(--ink)" strokeWidth="3.500" strokeLinecap="round" />
    <circle cx="112" cy="36" r="6.500" fill="none" stroke="var(--sun)" strokeWidth="4" />
  </svg>
}
const I: Record<string, string> = {
  play: 'M8 5v14l11-7z', friends: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14c2.200.9 3.500 3 3.500 6',
  pool: 'M4 6h16M4 12h16M4 18h10M18 15v6M15 18h6', you: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7',
  close: 'M5 5l14 14M19 5L5 19', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M4 12.500l5 5L20 6.500', flag: 'M6 21V4h12l-3 4 3 4H6', look: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20M10.500 7.500v6M7.500 10.500h6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', drag: 'M5 9h14M5 15h14',
}
export const Icon = ({ n, size = 24 }: { n: string; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>
