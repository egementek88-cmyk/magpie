import assert from 'node:assert/strict'
import fs from 'node:fs'
// @ts-ignore
import { database } from './server.mjs'
import { next, points } from '../src/lib/srs.ts'
const { db, call, user } = await database(), pool = JSON.parse(fs.readFileSync('src/data/pool.json', 'utf8')), fails = (p: Promise<unknown>, m: RegExp) => assert.rejects(p, m)
const a = await user('a@x'), b = await user('b@x'), c = await user('c@x'), av = { icon: 'space', color: '#fff' }
// accounts
assert.equal(await call(a, 'my_state'), null); await fails(call(a, 'leaderboard'), /NO_PROFILE/)
const sa = await call(a, 'create_profile', { p_name: 'Ada', p_avatar: av, p_invite: '' }); assert.equal(sa.profile.admin, true)
await fails(call(b, 'create_profile', { p_name: 'Bo', p_avatar: av, p_invite: 'nope' }), /BAD_INVITE/); await fails(call(b, 'create_profile', { p_name: 'ada', p_avatar: av, p_invite: sa.invite }), /NAME_TAKEN/)
assert.equal((await call(b, 'create_profile', { p_name: 'Bo', p_avatar: av, p_invite: sa.invite.toLowerCase() })).profile.admin, false); await call(c, 'create_profile', { p_name: 'Cy', p_avatar: av, p_invite: sa.invite })
// nobody reaches tables or internal functions directly
for (const t of ['profiles', 'questions', 'attempts', 'config']) assert.equal((await db.transaction(async (tx: any) => { await tx.query(`select set_config('request.sub', $1, true)`, [b]); await tx.exec('set local role authenticated'); return (await tx.query(`select * from ${t}`)).rows })).length, 0, t)
await fails(call(null, 'leaderboard'), /permission denied/); await fails(call(b, 'lobby_view', { p_code: 'X' }), /permission denied/); await fails(call(b, 'pool_import', { p_items: [] }), /ADMIN_ONLY/); await fails(call(b, 'new_invite'), /ADMIN_ONLY/)
// pool
for (let i = 0; i < pool.length; i += 150) await call(a, 'pool_import', { p_items: pool.slice(i, i + 150) }); await call(a, 'pool_imported', { p_ids: pool.map((q: any) => q.id), p_version: 5 })
// A question that leaves the pack and later returns from the reserve is live again.
await call(a, 'pool_imported', { p_ids: pool.slice(1).map((q: any) => q.id), p_version: 5 }); await call(a, 'pool_import', { p_items: [pool[0]] })
assert.equal((await db.query('select status, note from questions where id = $1', [pool[0].id])).rows[0].status, 'approved', 'back from the reserve')
assert.equal(Number((await db.query('select count(*) n from questions')).rows[0].n), pool.length)
const { kindOf } = await import('../src/lib/pool.ts').catch(() => ({ kindOf: null as any })); if (kindOf) for (const r of (await db.query<any>('select kind, data from questions')).rows) assert.equal(r.kind, kindOf(r.data), r.data.q)
await call(a, 'pool_imported', { p_ids: pool.slice(1).map((q: any) => q.id), p_version: 6 }); assert.equal((await call(b, 'pool_since', { p_at: '1970-01-01' })).rows.length, 1); await db.query("update questions set status = 'approved', note = null, updated_at = created_at")
// database and phone agree on points and scheduling
const DAY = 864e5, now = Date.now(); let p: any, t = now - 60 * DAY; const q = pool[3]; let sum = 0
for (const [d, s] of [[0, 0], [.5, 1], [2, 1], [1, 1], [5, 0], [1.5, .7], [4, 1], [12, 1]] as const) { t += d * DAY; const pts = points(q, p, s, s >= .6, b, t); p = next(p, s, s >= .6, t); sum += pts; assert.equal(await call(b, 'submit_attempts', { p_items: [{ cid: crypto.randomUUID(), qid: q.id, s, right: s >= .6, mode: 'practice', at: t }] }), pts, 'points at ' + d); const r = (await call(b, 'my_state')).progress[q.id]; assert.equal(r[0], p.box); assert.ok(Math.abs(r[1] - p.due) < 5, 'due') }
const cid = crypto.randomUUID(), one = { cid, qid: pool[9].id, s: 1, right: true, mode: 'practice', at: now }; assert.equal(await call(b, 'submit_attempts', { p_items: [one, one] }), 10 * pool[9].d); assert.equal(await call(b, 'submit_attempts', { p_items: [one] }), 0, 'sent twice counts once')
const lb = await call(c, 'leaderboard'), bo = lb.find((x: any) => x.name === 'Bo'); assert.equal(bo.total, sum + 10 * pool[9].d); assert.equal(bo.week, 10 * pool[9].d); assert.equal(bo.streak, 1); assert.equal(lb.find((x: any) => x.name === 'Cy').rating, 300)
// daily
const d1 = await call(a, 'daily_get'), d2 = await call(b, 'daily_get'); assert.equal(d1.ids.length, 10); assert.deepEqual(d1.ids, d2.ids); const cats = new Set(d1.ids.map((i: string) => pool.find((q: any) => q.id === i).c)); assert.equal(cats.size, 10)
await call(b, 'daily_submit', { p_day: d1.day, p_marks: [1, 1, 1, 0, 0, .5, 1, 1, 1, 1] }); await call(b, 'daily_submit', { p_day: d1.day, p_marks: Array(10).fill(1) }); assert.equal((await call(b, 'daily_get')).mine.score, 750, 'one try a day')
// questions from friends
const draft = { id: 'draft', c: 'space', s: 'From friends', t: 'tf', d: 2, q: 'Is this a test?', a: true, ex: 'It is.' }; assert.equal(await call(b, 'question_create', { p_data: draft }), 'pending'); assert.equal((await call(a, 'questions_queue')).pending.length, 1); await fails(call(b, 'questions_queue'), /ADMIN/)
const id = (await call(b, 'questions_mine'))[0].id; assert.equal((await call(c, 'pool_since', { p_at: '1970-01-01' })).rows.length, 0); await call(a, 'question_moderate', { p_id: id, p_status: 'approved', p_note: null }); const got = (await call(c, 'pool_since', { p_at: '1970-01-01' })).rows[0]; assert.equal(got.data.byName, 'Bo')
assert.equal(await call(b, 'submit_attempts', { p_items: [{ cid: crypto.randomUUID(), qid: id, s: 1, right: true, mode: 'practice', at: now }] }), 0, 'no points on your own question'); await call(c, 'report_question', { p_qid: id, p_note: 'hm' }); assert.equal((await call(a, 'questions_queue')).reports.length, 1); await call(a, 'question_moderate', { p_id: id, p_status: 'rejected', p_note: null }); assert.equal((await call(a, 'questions_queue')).reports.length, 0)
// lobby
const code = await call(a, 'lobby_create', { p_settings: { cats: ['maths', 'space'], kinds: [], count: 3, seconds: 8 } }); await fails(call(b, 'lobby_join', { p_code: 'ZZZZ' }), /NO_LOBBY/); await call(b, 'lobby_join', { p_code: code.toLowerCase() }); await fails(call(b, 'lobby_start', { p_code: code }), /NOT_HOST/); await call(a, 'lobby_start', { p_code: code })
let s = await call(a, 'lobby_state', { p_code: code }); assert.equal(s.phase, 'question'); assert.equal(s.total, 3); assert.ok(['maths', 'space'].includes(pool.find((q: any) => q.id === s.qid).c)); await call(b, 'lobby_state', { p_code: code })
await call(a, 'lobby_answer', { p_code: code, p_idx: 0, p_s: 1 }); await call(a, 'lobby_answer', { p_code: code, p_idx: 0, p_s: 1 }); s = await call(b, 'lobby_state', { p_code: code }); assert.equal(s.phase, 'question'); assert.equal(s.players[0].answered, true); assert.equal(s.players[0].last, null, 'others\' results stay hidden')
await call(b, 'lobby_answer', { p_code: code, p_idx: 0, p_s: .5 }); s = await call(b, 'lobby_state', { p_code: code }); assert.equal(s.phase, 'reveal'); assert.ok(s.players[0].points > 950 && s.players[0].points <= 1000); assert.ok(s.players[1].points > 470)
await call(a, 'lobby_leave', { p_code: code }); s = await call(b, 'lobby_state', { p_code: code }); assert.equal(s.host, b, 'host moves on'); await call(b, 'lobby_leave', { p_code: code }); await fails(call(b, 'lobby_state', { p_code: code }), /NO_LOBBY/)
await db.query('delete from auth.users where id = $1', [c]); assert.equal((await call(a, 'leaderboard')).length, 2)
console.log('database: all checks passed')
