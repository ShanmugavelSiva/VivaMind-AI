import { useState } from 'react'
import { CalendarDays, Check, LockKeyhole, Save, UserRound } from 'lucide-react'
import { Button, PageTitle, Panel, Toast } from '../components/ui'
import { initials, formatDate } from '../utils/formatters'
import { useAuth } from '../context/useAuth'
import { updatePassword, updateProfile } from '../services/authService'
import { getErrorMessage } from '../services/api'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [details, setDetails] = useState({ name: user?.name || user?.full_name || '', email: user?.email || '' })
  const [password, setPassword] = useState({ current_password: '', new_password: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const created = user?.created_at || user?.createdAt
  const saveDetails = async (event) => {
    event.preventDefault(); setSaving(true); setNotice(null)
    try { const next = await updateProfile(details); updateUser({ ...user, ...next }); setNotice({ type: 'success', message: 'Profile updated.' }) } catch (error) { setNotice({ type: 'error', message: getErrorMessage(error, 'Unable to update your profile.') }) } finally { setSaving(false) }
  }
  const savePassword = async (event) => {
    event.preventDefault(); setNotice(null)
    if (password.new_password.length < 8) return setNotice({ type: 'error', message: 'New password must be at least 8 characters.' })
    if (password.new_password !== password.confirm) return setNotice({ type: 'error', message: 'New passwords do not match.' })
    setSaving(true)
    try { await updatePassword({ current_password: password.current_password, new_password: password.new_password }); setPassword({ current_password: '', new_password: '', confirm: '' }); setNotice({ type: 'success', message: 'Password updated.' }) } catch (error) { setNotice({ type: 'error', message: getErrorMessage(error, 'Unable to update your password.') }) } finally { setSaving(false) }
  }
  return <div className="page-stack profile-page"><PageTitle eyebrow="ACCOUNT" title="Profile & settings" description="Manage your account details and sign-in security." />{notice && <Toast {...notice} onClose={() => setNotice(null)} />}<Panel className="profile-identity"><span className="profile-avatar">{initials(details.name || details.email)}</span><div><b>{details.name || 'Your profile'}</b><span>{details.email}</span></div><span className="joined-date"><CalendarDays size={15} /> Joined {formatDate(created)}</span></Panel><div className="profile-grid"><Panel className="profile-form-panel"><div className="panel-heading"><span className="review-icon"><UserRound size={17} /></span><h3>Personal details</h3></div><form onSubmit={saveDetails} className="settings-form"><label className="form-field"><span>Full name</span><input className="text-input" value={details.name} required onChange={(event) => setDetails({ ...details, name: event.target.value })} /></label><label className="form-field"><span>Email address</span><input className="text-input" type="email" value={details.email} required onChange={(event) => setDetails({ ...details, email: event.target.value })} /></label><Button type="submit" disabled={saving} icon={saving ? undefined : Save}>{saving ? 'Saving...' : 'Save changes'}</Button></form></Panel><Panel className="profile-form-panel"><div className="panel-heading"><span className="review-icon"><LockKeyhole size={17} /></span><h3>Change password</h3></div><form onSubmit={savePassword} className="settings-form"><label className="form-field"><span>Current password</span><input className="text-input" type="password" autoComplete="current-password" value={password.current_password} required onChange={(event) => setPassword({ ...password, current_password: event.target.value })} /></label><label className="form-field"><span>New password</span><input className="text-input" type="password" autoComplete="new-password" value={password.new_password} required onChange={(event) => setPassword({ ...password, new_password: event.target.value })} /></label><label className="form-field"><span>Confirm new password</span><input className="text-input" type="password" autoComplete="new-password" value={password.confirm} required onChange={(event) => setPassword({ ...password, confirm: event.target.value })} /></label><Button type="submit" variant="secondary" disabled={saving} icon={saving ? undefined : Check}>{saving ? 'Updating...' : 'Update password'}</Button></form></Panel></div><p className="profile-api-note">Profile changes are saved by your connected account service.</p></div>
}
