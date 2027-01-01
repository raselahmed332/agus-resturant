import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CircleUserRound,
  KeyRound,
  LogOut,
  Save,
  ShieldAlert,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader } from '../../components/admin/common'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Field, Input } from '../../components/ui/input'
import { Badge } from '../../components/ui/badge'
import { useToast } from '../../components/ui/toast'
import { formatDateTime } from '../../lib/utils'

export function ProfilePage() {
  const { profile, session, updateProfile, logout } = useStore()
  const { toast } = useToast()
  const navigate = useNavigate()
  usePageMeta('Admin Profile — AGUS Restaurant')

  const [info, setInfo] = useState({
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
  })
  const [infoErrors, setInfoErrors] = useState({})
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [passwordErrors, setPasswordErrors] = useState({})

  const saveInfo = (event) => {
    event.preventDefault()
    const errors = {}
    if (!info.name.trim()) errors.name = 'Name is required.'
    if (!info.email.trim()) errors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info.email.trim()))
      errors.email = 'Enter a valid email address.'
    setInfoErrors(errors)
    if (Object.keys(errors).length) return
    updateProfile({
      name: info.name.trim(),
      email: info.email.trim(),
      phone: info.phone.trim(),
    })
    toast({
      type: 'success',
      title: 'Profile updated',
      description: 'Use the new email and password the next time you sign in.',
    })
  }

  const savePassword = (event) => {
    event.preventDefault()
    const errors = {}
    if (!passwords.current) errors.current = 'Enter your current password.'
    else if (passwords.current !== profile.password) errors.current = 'The current password is incorrect.'
    if (!passwords.next) errors.next = 'Enter a new password.'
    else if (passwords.next.length < 6) errors.next = 'Use at least 6 characters.'
    if (!passwords.confirm) errors.confirm = 'Confirm your new password.'
    else if (passwords.next !== passwords.confirm) errors.confirm = 'Passwords do not match.'
    setPasswordErrors(errors)
    if (Object.keys(errors).length) return
    updateProfile({ password: passwords.next })
    setPasswords({ current: '', next: '', confirm: '' })
    toast({ type: 'success', title: 'Password updated', description: 'The demo password has been changed.' })
  }

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  const loginAt = session?.loginAt ? formatDateTime(session.loginAt) : null

  return (
    <div>
      <AdminPageHeader
        eyebrow="Configuration"
        title="Admin Profile"
        description="Manage the demo administrator's details and local sign-in password."
        actions={
          <Badge variant="primary">
            <CircleUserRound className="h-3 w-3" />
            {session?.role || profile.role || 'Administrator'}
          </Badge>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CircleUserRound className="h-4 w-4 text-primary" />
                Profile information
              </CardTitle>
              <CardDescription>Shown in the admin sidebar and profile menu.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveInfo} className="space-y-4" noValidate>
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-semibold text-white">
                    {(info.name || 'A')
                      .split(' ')
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{info.name || 'Administrator'}</p>
                    <p className="text-xs text-muted">{profile.role}</p>
                  </div>
                </div>

                <Field label="Full name" error={infoErrors.name} required htmlFor="profile-name">
                  <Input id="profile-name"
                    value={info.name}
                    onChange={(event) => setInfo((prev) => ({ ...prev, name: event.target.value }))}
                    autoComplete="name"
                  />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Email address" error={infoErrors.email} required htmlFor="profile-email">
                    <Input id="profile-email"
                      type="email"
                      value={info.email}
                      onChange={(event) => setInfo((prev) => ({ ...prev, email: event.target.value }))}
                      autoComplete="username"
                      dir="ltr"
                    />
                  </Field>
                  <Field label="Phone" htmlFor="profile-phone">
                    <Input id="profile-phone"
                      value={info.phone}
                      onChange={(event) => setInfo((prev) => ({ ...prev, phone: event.target.value }))}
                      autoComplete="tel"
                      dir="ltr"
                    />
                  </Field>
                </div>

                <Field label="Role" hint="Role labels are displayed only; this demo does not implement permissions.">
                  <Input value={profile.role || 'Administrator'} readOnly disabled />
                </Field>

                <div className="flex justify-end">
                  <Button type="submit">
                    <Save className="h-4 w-4" />
                    Save profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="h-4 w-4 text-primary" />
                Change password
              </CardTitle>
              <CardDescription>Stored locally in this browser for the demo login.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={savePassword} className="space-y-4" noValidate>
                <Field label="Current password" error={passwordErrors.current} required htmlFor="profile-current-password">
                  <Input id="profile-current-password"
                    type="password"
                    value={passwords.current}
                    onChange={(event) => setPasswords((prev) => ({ ...prev, current: event.target.value }))}
                    autoComplete="current-password"
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="New password" error={passwordErrors.next} required htmlFor="profile-new-password" hint="At least 6 characters.">
                    <Input id="profile-new-password"
                      type="password"
                      value={passwords.next}
                      onChange={(event) => setPasswords((prev) => ({ ...prev, next: event.target.value }))}
                      autoComplete="new-password"
                    />
                  </Field>
                  <Field label="Confirm new password" error={passwordErrors.confirm} required htmlFor="profile-confirm-password">
                    <Input id="profile-confirm-password"
                      type="password"
                      value={passwords.confirm}
                      onChange={(event) => setPasswords((prev) => ({ ...prev, confirm: event.target.value }))}
                      autoComplete="new-password"
                    />
                  </Field>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="secondary">
                    <KeyRound className="h-4 w-4" />
                    Update password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Current session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Signed in as</span>
                <span className="max-w-[180px] truncate font-medium">{session?.email || profile.email}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Role</span>
                <Badge variant="default">{session?.role || profile.role}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Session started</span>
                <span className="text-right font-medium">
                  {loginAt ? `${loginAt.date} · ${loginAt.time}` : 'This session'}
                </span>
              </div>
              <div className="border-t border-border pt-3">
                <Button variant="destructive-outline" className="w-full" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldAlert className="h-4 w-4 text-primary" />
                Demo authentication
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-6 text-muted">
              <p>
                These credentials and the session are stored in Local Storage. This is a frontend demonstration
                and is <span className="font-semibold text-foreground">not production-secure authentication</span>.
              </p>
              <p>
                A real deployment must replace this with server-side authentication, password hashing, session
                expiry and role-based permissions.
              </p>
              <AdminNote tone="warning">
                Changing the email or password here affects only this browser. Do not reuse real credentials in
                this demo.
              </AdminNote>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
