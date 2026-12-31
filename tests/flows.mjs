import { open, sheet, enter } from './lib.mjs'
const small = process.argv[2] === 'se', t = await open('dist-test', 4803, small ? { width: 375, height: 667 } : undefined), p = await t.page(), S = n => p.screenshot({ path: `shots/${n}.png` }); await enter(p)
/** Answers whatever is on screen by driving the real controls. */
export async function answer(p) {
  await p.waitForSelector('.question'); const cls = await p.getAttribute('.question', 'class'), k = cls.match(/t-(\w+)/)[1]
  if (['mc', 'odd', 'tf', 'clue'].includes(k)) await p.locator('.question .cell').first().click()
  else if (k === 'ord') { const n = await p.locator('.cell').count(); for (let i = 0; i < n; i++) await p.locator('.cell').nth(i).click(); await p.click('.check') }
  else if (k === 'pair') { for (let i = 0; i < 4; i++) await p.locator('.pairs .tray').nth(1).locator('.cell').nth(i).click(); await p.click('.check') }
  else if (k === 'multi') { await p.locator('.cell').first().click(); await p.click('.check') }
  else if (k === 'sort') for (let i = 0; i < 6; i++) { await p.locator('.sorter .cell').first().click(); await p.waitForTimeout(40) }
  else if (k === 'sl') { await p.click('.ends button >> nth=1'); await p.click('.check') }
  else if (k === 'pin' || k === 'country') { const b = await p.locator('.map canvas').boundingBox(); for (const [x, y] of [[.5, .5], [.6, .4], [.4, .4], [.55, .7]]) { await p.mouse.click(b.x + b.width * x, b.y + b.height * y); if (await p.locator('.check:not([disabled])').count()) break } await p.click('.check') }
  else if (k === 'tap') { await p.locator('[data-r]').first().dispatchEvent('click'); await p.click('.check') }
  return k
}
await p.click('.mixed'); const kinds = []; await p.waitForSelector('.question'); await p.waitForTimeout(200); await S('f1')
for (let i = 0; i < 10; i++) { kinds.push(await answer(p)); await p.waitForSelector('.feedback'); if (i === 1) { await p.waitForTimeout(300); await S('f2') } await p.click('.btn.next') }
await p.waitForSelector('.results'); await p.click('.results li button'); await p.waitForTimeout(200); await S('f3'); await p.click('.dock .ghost')
await p.waitForTimeout(200); await S('f4'); await p.click('.daily, .sun'); for (let i = 0; i < 10; i++) { kinds.push(await answer(p)); await p.waitForSelector('.feedback'); await p.click('.btn.next') }
await p.waitForSelector('.results'); await S('f5'); await p.click('text=Compare'); await p.waitForTimeout(300); await S('f6')
await p.click('.make'); await p.waitForSelector('.setup'); await p.click('.setup .seg >> nth=0 >> button >> nth=0'); await p.waitForTimeout(300); await S('g1'); await p.click('.dock .btn')
for (let i = 0; i < 5; i++) { await p.waitForSelector('.timer', { timeout: 15000 }); await p.waitForFunction(i => document.querySelector('.question') && !document.querySelector('.feedback'), i, { timeout: 15000 }); kinds.push(await answer(p)); if (i === 0) { await p.waitForTimeout(400); await S('g2') } await p.waitForSelector('.feedback', { timeout: 30000 }); if (i === 0) { await p.waitForTimeout(400); await S('g3') } await p.waitForSelector('.feedback', { state: 'detached', timeout: 15000 }) }
await p.waitForSelector('.podium', { timeout: 15000 }); await S('g4'); await p.click('.dock .ghost')
await p.click('.tabs button >> nth=2'); await p.click('.add'); await p.waitForTimeout(150); await S('h1'); await p.click('.kinds .cell >> nth=0'); await p.click('.avatars button >> nth=2')
await p.fill('textarea >> nth=0', 'Which planet did Galle find in 1846?'); const L = p.locator('form label:not(.file) input'); for (const [i, v] of ['Neptune', 'Uranus', 'Pluto', 'Saturn'].entries()) await L.nth(i).fill(v); await p.fill('textarea >> nth=1', 'He found it where maths said it would be.'); await S('h2')
await p.click('text=Try it out'); await p.click('.cell >> nth=0'); await p.waitForTimeout(300); await S('h3'); await p.click('text=Add to the pool'); await p.waitForTimeout(300); await S('h4')
await p.click('.tabs button >> nth=0'); await p.waitForTimeout(200); await S('h5')
const w = small ? 375 : 390, h = small ? 667 : 844; await sheet(['f1', 'f2', 'f3', 'f4', 'f5', 'f6'], 'flow1', w, h); await sheet(['g1', 'g2', 'g3', 'g4'], 'flow2', w, h); await sheet(['h1', 'h2', 'h3', 'h4', 'h5'], 'flow3', w, h)
const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log(kinds.join(' '), 'overflow', over, 'errors', t.errs); await t.close()
