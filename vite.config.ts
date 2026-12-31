import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve as resolvePath } from 'node:path'

/** Lists every built file in the service worker so that the app opens without a connection. */
const offline = () => ({ name: 'offline', apply: 'build' as const, closeBundle() {
  const walk = (d: string): string[] => readdirSync(d).flatMap(f => statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`])
  const files = walk('dist').map(f => './' + f.slice(5)).filter(f => !/sw\.js$|\.map$|icon-(512|1024)|\/photos\//.test(f)), v = createHash('sha1').update(files.map(f => f + readFileSync('dist/' + f.slice(2))).join('')).digest('hex').slice(0, 8)
  writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('__FILES__', JSON.stringify(files)).replace('__V__', v))
} })
// Two looks share the game. VITE_LOOK=world, or a mode ending in -b, builds the second one.
export default defineConfig(({ mode }) => { const world = process.env.VITE_LOOK === 'world' || mode.endsWith('-b'), resolve = { alias: world ? [{ find: /^#look$/, replacement: resolvePath('src/looks/world/index.tsx') }, { find: '#look/colors', replacement: resolvePath('src/looks/world/colors.ts') }] : [] }
  return mode.startsWith('preview')
  ? { resolve, base: './', plugins: [react(), viteSingleFile(), { name: 'bare', transformIndexHtml: (h: string) => h.replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '') }], build: { outDir: world ? 'preview-b' : 'preview', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000 }, publicDir: false }
  : { resolve, base: './', plugins: [react(), offline()], build: { chunkSizeWarningLimit: 3000, rollupOptions: { output: { manualChunks: (id: string) => /data\/(world|flags)/.test(id) ? 'atlas' : /data\/pool/.test(id) ? 'questions' : undefined } } } } })
