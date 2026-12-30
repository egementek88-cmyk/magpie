// Pictures of every kind of map, before and after the answer, and of the "Look into it" panel. Names must stay hidden while they are the question.
import { open, sheet, enter } from './lib.mjs'
const t = await open('dist-test', 4822), p = await t.page(); await enter(p)
const show = async f => { await p.evaluate(src => { const { app, allQ, go } = window.magpie, q = allQ().find(eval(src)); if (!q) throw new Error('none ' + src); app.set({ stack: [{ n: 'home' }] }); go({ n: 'quiz', qs: [q], mode: 'practice', title: 'x', color: '#4CC2AC' }) }, f); await p.waitForSelector('.question'); await p.waitForTimeout(400) }
const S = n => p.screenshot({ path: `shots/${n}.png` }), tap = async (x, y) => { const b = await p.locator('.map canvas').boundingBox(); await p.mouse.click(b.x + b.width * x, b.y + b.height * y) }, done = async () => { await p.waitForSelector('.feedback'); await p.waitForTimeout(900) }
await show("q=>q.t=='pin'&&q.c=='history'"); await S('m1'); await tap(.5, .4); await p.click('.check'); await done(); await S('m2'); await p.click('.dig'); await p.waitForTimeout(500); await S('m3')
await show("q=>q.t=='country'"); await S('m4'); await tap(.5, .4); if (await p.locator('.check:not([disabled])').count()) await p.click('.check'); await done(); await S('m5')
await show("q=>q.g=='hl'"); await S('m6'); await p.click('.cell >> nth=0'); await done(); await S('m7')
await show("q=>q.v=='route:silk'"); await S('m8'); await show("q=>q.g=='group'&&q.o[0].includes('Black Sea')"); await S('m9')
await show("q=>q.t=='pin'&&q.c=='history'"); for (let i = 0; i < 3; i++) await p.click('.mapzoom button >> nth=0'); await p.waitForTimeout(300); await S('m10')
await sheet(['m1', 'm2', 'm3', 'm4', 'm5'], 'maps1'); await sheet(['m6', 'm7', 'm8', 'm9', 'm10'], 'maps2'); console.log('errors', t.errs); await t.close()
