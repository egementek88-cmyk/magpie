import { useSyncExternalStore } from 'react'
export const mem: Record<string, string> = {}
/** localStorage that keeps working when the browser refuses it. */
export const disk = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('magpie.' + k) ?? mem[k]; return v ? JSON.parse(v) : d } catch { return mem[k] ? JSON.parse(mem[k]) : d } },
  set(k: string, v: unknown) { const s = JSON.stringify(v); mem[k] = s; try { localStorage.setItem('magpie.' + k, s) } catch { } },
  del(k: string) { delete mem[k]; try { localStorage.removeItem('magpie.' + k) } catch { } },
}
export function createStore<T extends object>(init: T) {
  let s = init; const subs = new Set<() => void>()
  return {
    get: () => s,
    set(p: Partial<T> | ((s: T) => Partial<T>)) { s = { ...s, ...(typeof p === 'function' ? p(s) : p) }; subs.forEach(f => f()) },
    use<U>(sel: (s: T) => U): U { return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => sel(s)) },
  }
}
