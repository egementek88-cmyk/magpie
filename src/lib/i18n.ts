/** English text is the key. To add a language, fill a dictionary here and content translations in src/data/i18n. */
type Dict = Record<string, string>
const dicts: Record<string, Dict> = { en: {} }
export const LANGS: Record<string, string> = { en: 'English' }
let lang = 'en'
export const setLang = (l: string) => { lang = dicts[l] ? l : 'en' }
export function t(s: string, vars?: Record<string, string | number>) {
  let r = dicts[lang][s] ?? s
  if (vars) for (const k in vars) r = r.replaceAll(`{${k}}`, String(vars[k]))
  return r
}
export const plural = (n: number, one: string, many: string) => t(n === 1 ? one : many, { n })
