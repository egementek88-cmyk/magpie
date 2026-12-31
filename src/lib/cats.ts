import { paint } from '#look/colors'
export interface Cat { id: string; name: string; color: string; dark?: boolean }
/** Cabinet order. Colours are arranged so that neighbours in the three-column tray differ. */
const BASE: Cat[] = [
  { id: 'geography', name: 'Geography', color: '#4CC2AC' }, { id: 'history', name: 'History', color: '#F39A4A' }, { id: 'science', name: 'Science', color: '#8DB4FF' },
  { id: 'space', name: 'Space', color: '#233A94', dark: true }, { id: 'nature', name: 'Nature', color: '#86CC5E' }, { id: 'body', name: 'Human body', color: '#FF98A5' },
  { id: 'tech', name: 'Technology', color: '#B5A2F2' }, { id: 'maths', name: 'Maths and logic', color: '#FFD23F' }, { id: 'art', name: 'Art and architecture', color: '#F27A5E' },
  { id: 'language', name: 'Literature and language', color: '#FFE3A1' }, { id: 'english', name: 'English vocabulary', color: '#3C6FE0', dark: true }, { id: 'turkish', name: 'Turkish vocabulary', color: '#C62F3B', dark: true },
  { id: 'philosophy', name: 'Philosophy and mind', color: '#D6A8EC' }, { id: 'religion', name: 'Religion and myth', color: '#6FC6E8' },
  { id: 'politics', name: 'Politics and law', color: '#F7A8C4' }, { id: 'economics', name: 'Economics', color: '#5FCB93' }, { id: 'film', name: 'Film and TV', color: '#E8554E', dark: true },
  { id: 'music', name: 'Music', color: '#5B49C9', dark: true }, { id: 'sports', name: 'Sports', color: '#FFB02E' }, { id: 'games', name: 'Games', color: '#9FD9F2' },
  { id: 'food', name: 'Food and drink', color: '#FF8A3D' }, { id: 'everyday', name: 'Everyday knowledge', color: '#C5DC6B' }, { id: 'current', name: 'Current affairs', color: '#FFFFFF' },
]
export const CATS = BASE.map(paint)
export const cat = (id: string) => CATS.find(c => c.id === id) ?? CATS[0]
