import type { Cat } from '../../lib/cats'
import type { Avatar } from '../../lib/types'
/** Look B, the illustrated world. Each category has its own sky: top, middle, horizon, and one flat colour for small areas. */
export const SKY: Record<string, [string, string, string, string]> = {
  geography: ['#123A7A', '#1F7FC0', '#6FE0C0', '#2E9BD6'], history: ['#4A1A4E', '#A63A5A', '#FFA45C', '#D0603F'], science: ['#10245E', '#1D6FB8', '#4FE3D0', '#1FA6B8'],
  space: ['#0A0428', '#2A1470', '#8A3CC8', '#5A34C8'], nature: ['#0B4A4A', '#179068', '#B8E86A', '#23A36B'], body: ['#4A0F3E', '#B8285E', '#FF8A7A', '#E0476E'],
  tech: ['#1B1464', '#4B3FD0', '#5FC8FF', '#5B57E8'], maths: ['#2A1060', '#7A2EC0', '#FFB45C', '#9A45DC'], art: ['#5A1440', '#D0405A', '#FFC06A', '#EE6A4A'],
  language: ['#12386E', '#2C7CB8', '#FFD9A0', '#3B8ED0'], english: ['#0F2C6E', '#2F5FD8', '#A8D4FF', '#3D6FE8'], turkish: ['#4E0F34', '#C02846', '#FFA070', '#D23A4E'],
  philosophy: ['#2C1260', '#7E3CB8', '#FF9CC8', '#A45BD8'], religion: ['#123060', '#3C78C8', '#FFE0A0', '#D99A2E'], politics: ['#3A1250', '#B03C88', '#FFB0A8', '#C8509A'],
  economics: ['#0B4048', '#14886E', '#FFE07A', '#1E9E74'], film: ['#30104E', '#8E2468', '#FF7A5C', '#C8385E'], music: ['#1E0F5A', '#6A2CC4', '#FF7AC0', '#7C3FE0'],
  sports: ['#0E3F5E', '#1E8AA0', '#FFCF5C', '#F08A2C'], games: ['#1A1B6E', '#2F78D8', '#7CF0E0', '#2F86E0'], food: ['#521828', '#D85A30', '#FFD070', '#F07A32'],
  everyday: ['#0F3F5A', '#2A8A8C', '#D8F08A', '#4FA63C'], current: ['#17245E', '#4A5FB0', '#FFB8A0', '#6378C8'],
}
export const paint = (c: Cat): Cat => ({ ...c, color: SKY[c.id][3], dark: true })
export const screen = (c: { id?: string; color: string }) => { const s = SKY[c.id ?? '']; return s ? `linear-gradient(${s[0]}, ${s[1]} 48%, ${s[2]})` : c.color }
export const faceColor = (a: Avatar) => SKY[a.icon]?.[3] ?? a.color
export const FONT = '"Jost Variable", sans-serif'
export const MAP = { off: '#0E0A4A', sea: '#2438B0', land: '#9FE8C6', edge: '#1C2C94', ok: '#17A673', no: '#F0466A', pick: '#FFC94A', ink: '#120640', halo: '#ffffffb8' }
export const PAIRS = ['#C98A00', '#3F6FE0', '#C43C86', '#178A62']
export const THEME = '#0A0428'
