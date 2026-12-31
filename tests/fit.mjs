// Shows every question on the smallest iPhone and reports text that is cut off or runs off the screen.
import { open, enter } from './lib.mjs'
const t = await open('dist-test', 4870, { width: 375, height: 667 }), p = await t.page(); await p.waitForTimeout(500); await enter(p)
const n = await p.evaluate(() => { window.ids = window.magpie.allQ().filter(q => !q.v?.includes('photo:')).map(q => q.id); { const q = window.magpie.allQ().find(q => q.t === 'mc' && !q.v); window.ids.push('fault'); window.fault = { ...q, id: 'fault', q: 'FAULT (must be reported)', o: ['Donaudampfschifffahrtsgesellschaftskapitänsmützenband'.repeat(2), 'b', 'c', 'd'] } } return window.ids.length })
const bad = []; for (let i = 0; i < n; i += 40) bad.push(...await p.evaluate(async i => {
  const { app, allQ, go } = window.magpie, by = window.by ??= Object.fromEntries(allQ().map(q => [q.id, q])), out = []
  for (const id of window.ids.slice(i, i + 40)) { const q = by[id] ?? window.fault; app.set({ stack: [{ n: 'home' }] }); go({ n: 'quiz', qs: [q], mode: 'practice', title: 'x', color: '#4CC2AC' })
    for (let k = 0; k < 30 && !document.querySelector('.question'); k++) await new Promise(r => setTimeout(r, 8)); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 12)))
    const el = document.querySelector('.question'); if (!el) { out.push([q.c, q.q, 'not shown']); continue }
    const w = document.documentElement.clientWidth, why = []
    if (document.documentElement.scrollWidth > w + 1) why.push('wide page')
    for (const b of el.querySelectorAll('h1, .cell, button, li, output')) { const r = b.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) { why.push('off screen: ' + b.textContent.slice(0, 40)); break } if (b.matches('.cell, li') && (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6)) { why.push('cut: ' + b.textContent.slice(0, 60)); break } }
    // a word split over two lines without a hyphen
    for (const b of el.querySelectorAll('h1, .cell, button, .hint, .clue, .clues li, .card')) { const w = document.createTreeWalker(b, 4); let broke; while (w.nextNode() && !broke) { const T = w.currentNode.data; for (const m of T.matchAll(/[^\s\-–—/\u00AD]+/g)) { const r = document.createRange(); r.setStart(w.currentNode, m.index); r.setEnd(w.currentNode, m.index + m[0].length); const R = [...r.getClientRects()].filter(x => x.width > 0); if (R.length > 1 && R.at(-1).top - R[0].top > 8) { broke = m[0]; break } } } if (broke) { why.push('broken word: ' + broke); break } }
    const last = [...el.querySelectorAll('button')].at(-1)?.getBoundingClientRect(), H = document.documentElement.scrollHeight; if (last && last.bottom + scrollY > Math.max(H, innerHeight) + 2) why.push('below the page')
    if (H > innerHeight + 4) why.push('scrolls ' + (H - innerHeight))
    if (why.length) out.push([q.c, q.t, q.q.slice(0, 70), why.join('; ')]) }
  return out }, i))
console.log(n, 'shown,', bad.length, 'with problems'); for (const b of bad) console.log(b.join(' | ')); await t.close()
