import { useState, type FormEvent } from 'react'
import { api, app, explain, leave, start } from '../app'
import { CATS } from '../lib/cats'
import { t } from '../lib/i18n'
import type { Avatar } from '../lib/types'
import { Bird, Obj } from '../ui/Objects'

export function AvatarPicker({ v, set }: { v: Avatar; set: (a: Avatar) => void }) {
  return <div className="avatars" role="group" aria-label={t('Pick your object')}>{CATS.map(c => <button type="button" key={c.id} aria-pressed={v.icon === c.id} aria-label={t(c.name)} style={{ background: c.color }} onClick={() => set({ icon: c.id, color: c.color })}><Obj id={c.id} /></button>)}</div>
}
export function Auth() {
  const status = app.use(s => s.status), cloud = api.mode === 'cloud', [m, setM] = useState<'in' | 'up' | 'forgot'>(cloud ? 'in' : 'up')
  const [email, setE] = useState(''), [pw, setP] = useState(''), [name, setN] = useState(''), [inv, setI] = useState(''), [av, setA] = useState<Avatar>({ icon: 'space', color: '#233A94' }), [msg, setMsg] = useState(''), [busy, setB] = useState(false)
  const profile = status === 'new' || !cloud
  const run = async (e: FormEvent) => {
    e.preventDefault(); setMsg(''); setB(true)
    try {
      if (status === 'recover') { await api.setPassword(pw); await start() }
      else if (profile) { if (name.trim().length < 2) { setMsg(t('Use at least 2 characters for your name.')); return } await api.createProfile(name.trim(), av, inv); await start() }
      else if (m === 'forgot') { await api.forgot(email.trim()); setMsg(t('If that email has an account, a reset link is on its way.')) }
      else { await (m === 'up' ? api.signUp : api.signIn)({ email: email.trim(), password: pw }); await start() }
    } catch (x) { setMsg(explain(x)) } finally { setB(false) }
  }
  return <main className="auth"><div className="hero"><Bird /><h1>Magpie</h1><p>{t('Collect knowledge about everything, and see what your friends collect.')}</p></div>
    <form onSubmit={run}>
      {status === 'recover' ? <><h2>{t('Choose a new password')}</h2><label>{t('New password')}<input type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={e => setP(e.target.value)} /></label></>
        : profile ? <><h2>{t('Who are you?')}</h2><label>{t('Your name')}<input value={name} maxLength={18} required autoComplete="nickname" onChange={e => setN(e.target.value)} /></label>{cloud && <label>{t('Invite code')}<input value={inv} autoCapitalize="characters" autoComplete="off" onChange={e => setI(e.target.value.toUpperCase())} /><small>{t('The very first player can leave this empty and becomes the admin.')}</small></label>}<p className="lab">{t('Pick your object')}</p><AvatarPicker v={av} set={setA} /></>
          : <><h2>{m === 'in' ? t('Sign in') : m === 'up' ? t('Create an account') : t('Reset your password')}</h2><label>{t('Email')}<input type="email" autoComplete="email" required value={email} onChange={e => setE(e.target.value)} /></label>{m !== 'forgot' && <label>{t('Password')}<input type="password" autoComplete={m === 'in' ? 'current-password' : 'new-password'} minLength={8} required value={pw} onChange={e => setP(e.target.value)} /></label>}</>}
      {msg && <p className="msg" role="alert">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? t('One moment') : status === 'recover' ? t('Save password') : profile ? t('Start playing') : m === 'in' ? t('Sign in') : m === 'up' ? t('Create account') : t('Send reset link')}</button>
      {cloud && !profile && status !== 'recover' && <div className="alt">{m !== 'in' && <button type="button" onClick={() => setM('in')}>{t('I have an account')}</button>}{m === 'in' && <><button type="button" onClick={() => setM('up')}>{t('Create an account')}</button><button type="button" onClick={() => setM('forgot')}>{t('Forgot password')}</button></>}</div>}
      {status === 'new' && <div className="alt"><button type="button" onClick={() => void leave()}>{t('Use another account')}</button></div>}
    </form></main>
}
