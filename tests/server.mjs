// A stand-in for Supabase: the real schema in an in-memory Postgres, with sign-in and function calls over HTTP.
import { PGlite } from '@electric-sql/pglite'
import http from 'node:http'; import fs from 'node:fs'; import crypto from 'node:crypto'
export async function database() {
  const db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, pw text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.sub', true), '')::uuid $$; grant usage on schema auth, public to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
    alter default privileges in schema public grant all on tables to anon, authenticated;`)
  const sql = fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'); await db.exec(sql); await db.exec(sql) // twice: must be repeatable
  const types = {}; for (const r of (await db.query(`select proname, proargnames n, array(select format_type(t, null) from unnest(proargtypes) t) t from pg_proc where pronamespace = 'public'::regnamespace`)).rows) types[r.proname] = Object.fromEntries((r.n ?? []).map((n, i) => [n, r.t[i]]))
  const call = (uid, fn, args = {}) => db.transaction(async tx => {
    await tx.query(`select set_config('request.sub', $1, true)`, [uid ?? '']); await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`)
    const k = Object.keys(args), r = await tx.query(`select ${fn}(${k.map((a, i) => `${a} => $${i + 1}::${types[fn]?.[a]}`).join(', ')}) v`, k.map(a => types[fn]?.[a] === 'jsonb' && args[a] !== null ? JSON.stringify(args[a]) : args[a])); return r.rows[0]?.v ?? null
  })
  const user = async email => (await db.query('insert into auth.users (email, pw) values ($1, $2) returning id', [email, 'password1'])).rows[0].id
  return { db, call, user }
}
export async function serve(port, dir) {
  const d = await database(), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), tok = (id, email) => { const exp = Math.floor(Date.now() / 1000) + 36000, access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated', email })}.x`; return { access_token, token_type: 'bearer', expires_in: 36000, expires_at: exp, refresh_token: crypto.randomUUID(), user: { id, email, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } } }
  const st = { down: false, calls: 0 }
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' }, end = (c, b) => { r.writeHead(c, h); r.end(b === undefined ? '' : JSON.stringify(b)) }
    if (q.method === 'OPTIONS') return end(200, {})
    if (!/^\/(auth|rest)\//.test(u.pathname)) { const f = dir + (u.pathname === '/' ? '/index.html' : u.pathname); if (!fs.existsSync(f)) return end(404); r.writeHead(200, { 'content-type': { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html' }[f.split('.').pop()] ?? 'application/octet-stream' }); return r.end(fs.readFileSync(f)) }
    if (st.down) return q.socket.destroy(); st.calls++
    let b = ''; for await (const c of q) b += c; const body = b ? JSON.parse(b) : {}, a = (q.headers.authorization ?? '').split('.')[1], sub = a ? JSON.parse(Buffer.from(a, 'base64url')).sub : null
    try {
      if (u.pathname === '/auth/v1/signup') { try { return end(200, tok(await d.user(body.email), body.email)) } catch { return end(422, { code: 'user_already_exists', error_code: 'user_already_exists', msg: 'User already registered' }) } }
      if (u.pathname === '/auth/v1/token') { const x = (await d.db.query('select id, pw from auth.users where email = $1', [body.email])).rows[0]; return x && body.password === x.pw ? end(200, tok(x.id, body.email)) : end(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' }) }
      if (u.pathname.startsWith('/auth/v1/')) return end(200, {})
      const v = await d.call(sub, u.pathname.split('/').pop(), body); end(200, v)
    } catch (e) { end(400, { code: e.code ?? 'P0001', message: e.message, details: null, hint: null }) }
  }).listen(port)
  return { ...d, st, close: () => srv.close() }
}
