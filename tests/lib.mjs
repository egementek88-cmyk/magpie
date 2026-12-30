import { chromium } from 'playwright-core'
import http from 'node:http'; import fs from 'node:fs'; import { createRequire } from 'node:module'
const sharp = createRequire(import.meta.url)('sharp')
export async function open(dir, port = 4802, size = { width: 390, height: 844 }) {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = dir + (u === '/' ? '/index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html' }[f.split('.').pop()] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)) }).listen(port)
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = []
  const page = async () => { const c = await b.newContext({ viewport: size, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text())); await p.goto(`http://localhost:${port}/`); return p }
  return { page, errs, close: async () => { await b.close(); srv.close() } }
}
export const sheet = (names, out, w = 390, h = 844) => sharp({ create: { width: (w + 10) * names.length, height: h, channels: 3, background: '#888' } }).composite(names.map((x, i) => ({ input: `shots/${x}.png`, left: i * (w + 10), top: 0 }))).png().toFile(`shots/${out}.png`)
export async function enter(p, name = 'Ege') { await p.fill('input[autocomplete=nickname]', name); await p.click('text=Start playing'); await p.waitForSelector('.home') }
