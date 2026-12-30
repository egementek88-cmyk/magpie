// Copies the Wikimedia photos used by the pool into public/photos, so the live app does not depend on Wikimedia being reachable.
// Runs in the deploy workflow. Already copied photos are skipped; a photo that fails is left to load from Wikimedia.
import fs from 'node:fs'; import crypto from 'node:crypto'; import sharp from 'sharp'
const pool = JSON.parse(fs.readFileSync('src/data/pool.json')), dir = 'public/photos', wait = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(dir, { recursive: true })
const files = [...new Set(pool.map(q => q.v?.split('photo:')[1]).filter(Boolean))], have = []
for (const f of files) {
  const name = crypto.createHash('sha1').update(f).digest('hex').slice(0, 12) + '.webp', out = `${dir}/${name}`
  for (let n = 0; n < 4 && !fs.existsSync(out); n++) try {
    const r = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=960`, { headers: { 'user-agent': 'MagpieTrivia/1.0 (private trivia app; build step)' } })
    if (r.status === 429) { await wait(8000 * (n + 1)); continue } if (!r.ok) { console.warn(r.status, f); break }
    await sharp(Buffer.from(await r.arrayBuffer())).resize(900, 900, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(out); await wait(400)
  } catch (e) { console.warn(e.message, f); await wait(2000) }
  if (fs.existsSync(out)) have.push([f, name])
}
fs.writeFileSync('src/data/photos.json', JSON.stringify(Object.fromEntries(have))); console.log(`${have.length} of ${files.length} photos ready`)
