import { useState } from 'react'
import { api, app, explain, go, leave, toast } from '../app'
import { t } from '../lib/i18n'
import { setSound, soundOn, fx } from '../lib/sound'
import { Dialog, Face, useLoad } from '../ui/parts'
import { AvatarPicker } from './Auth'
import { faceColor } from '#look/colors'

export function You() {
  const me = app.use(s => s.me)!, invite = app.use(s => s.invite), b = useLoad(() => api.leaderboard()), r = b.data?.find(x => x.id === me.id), [edit, setEdit] = useState(false), [name, setName] = useState(me.name), [av, setAv] = useState(me.avatar), [snd, setSnd] = useState(soundOn), [out, setOut] = useState(false)
  const save = async () => { if (name.trim().length < 2) return toast(t('Use at least 2 characters for your name.')); try { await api.updateProfile(name.trim(), av); app.set({ me: { ...me, name: name.trim(), avatar: av } }); setEdit(false) } catch (e) { toast(explain(e)) } }
  return <main className="you"><div className="phead" style={{ background: faceColor(me.avatar) }}><Face a={me.avatar} size={92} /><h1>{me.name}</h1><button className="btn small" onClick={() => setEdit(true)}>{t('Edit profile')}</button></div>
    <dl className="stats"><div><dt>{t('Rating')}</dt><dd>{r?.rating ?? 0}</dd></div><div><dt>{t('This week')}</dt><dd>{r?.week ?? 0}</dd></div><div><dt>{t('Known')}</dt><dd>{r?.mastered ?? 0}</dd></div><div><dt>{t('Streak')}</dt><dd>{r?.streak ?? 0}</dd></div></dl>
    <ul className="settings"><li><button onClick={() => go({ n: 'person', id: me.id })}><span>{t('See your profile as friends do')}</span></button></li>
      <li><button role="switch" aria-checked={snd} onClick={() => { setSound(!snd); setSnd(!snd); if (!snd) fx('right') }}><span>{t('Sound effects')}</span><i className="switch" /></button></li>
      {invite && <li><div><span>{t('Invite code for friends')}</span><b className="inv">{invite}</b>{me.admin && <button className="link" onClick={async () => { try { app.set({ invite: await api.newInvite() }) } catch (e) { toast(explain(e)) } }}>{t('Change it')}</button>}</div></li>}
      <li><button onClick={() => setOut(true)}><span>{api.mode === 'cloud' ? t('Sign out') : t('Erase this preview profile')}</span></button></li></ul>
    <p className="note credits">{t('Maps by Natural Earth. Flags by flag-icons. City data by GeoNames. Star patterns by d3-celestial. Photos from Wikimedia Commons, credited on each question.')}</p>
    {edit && <Dialog title={t('Edit profile')} onClose={() => setEdit(false)}><label>{t('Your name')}<input value={name} maxLength={18} onChange={e => setName(e.target.value)} /></label><AvatarPicker v={av} set={setAv} /><div className="two-btn"><button className="btn ghost" onClick={() => setEdit(false)}>{t('Cancel')}</button><button className="btn" onClick={save}>{t('Save')}</button></div></Dialog>}
    {out && <Dialog title={api.mode === 'cloud' ? t('Sign out?') : t('Erase this profile?')} onClose={() => setOut(false)}><p>{api.mode === 'cloud' ? t('Your progress is kept and comes back when you sign in.') : t('Your progress in this preview will be deleted from this device.')}</p><div className="two-btn"><button className="btn ghost" onClick={() => setOut(false)}>{t('Cancel')}</button><button className="btn" onClick={() => void leave()}>{api.mode === 'cloud' ? t('Sign out') : t('Erase')}</button></div></Dialog>}</main>
}
