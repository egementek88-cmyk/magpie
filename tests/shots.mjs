import { chromium } from 'playwright-core'
import http from 'node:http'; import fs from 'node:fs'
const dir = process.argv[2] ?? 'dist'
const srv = http.createServer((q, r) => { const f = dir + (q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.svg') ? 'image/svg+xml' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(fs.readFileSync(f)) }).listen(4801)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()))
const shot = n => p.screenshot({ path: `shots/${n}.png` })
await p.goto('http://localhost:4801/'); await p.waitForSelector('.auth'); await shot('auth')
await p.fill('input[autocomplete=nickname]', 'Ege'); await p.click('text=Start playing'); await p.waitForSelector('.home'); 
await p.waitForTimeout(400); await shot('home')
await p.click('.cabinet button:nth-child(4)'); await p.waitForTimeout(200); await shot('category'); await p.click('.bar button')
await p.click('.tabs button:nth-child(2)'); await p.waitForTimeout(300); await shot('friends')
await p.click('.board button >> nth=1'); await p.waitForTimeout(300); await shot('person'); await p.click('.bar button')
await p.click('.tabs button:nth-child(3)'); await p.waitForTimeout(300); await shot('pool')
await p.click('.tabs button:nth-child(4)'); await p.waitForTimeout(300); await shot('you')
console.log('errors', errs); await b.close(); srv.close()
