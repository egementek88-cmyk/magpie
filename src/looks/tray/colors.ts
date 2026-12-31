import type { Cat } from '../../lib/cats'
import type { Avatar } from '../../lib/types'
/** Look A, the collector's tray: flat colours and thick ink lines. */
export const paint = (c: Cat): Cat => c
/** Background of a whole screen that belongs to a category. */
export const screen = (c: { color: string }) => c.color
export const faceColor = (a: Avatar) => a.color
export const FONT = '"Atkinson Hyperlegible Next Variable", sans-serif'
export const MAP = { off: '#17307E', sea: '#2A4BB8', land: '#D5EBE4', edge: '#17307E', ok: '#2FB37C', no: '#E0403A', pick: '#FFC83D', ink: '#0F2350', halo: '#ffffffc0' }
export const PAIRS = ['#FFC83D', '#8DB4FF', '#F7A8C4', '#86CC5E']
export const THEME = '#CFE6E0'
