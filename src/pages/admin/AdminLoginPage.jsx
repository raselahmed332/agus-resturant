import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldAlert } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { Button } from '../../components/ui/button'
import { Field, Input } from '../../components/ui/input'
import { ThemeToggle } from '../../components/ui/theme-toggle'
import { publicAsset } from '../../lib/utils'

export function AdminLoginPage() {
  const { session, login } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  usePageMeta('Admin Login — AGUS Restaurant', 'AGUS Restaurant administration demo login.')

  const from = location.state?.from || '/admin'

  useEffect(() => {
    if (session) navigate('/admin', { replace: true })
  }, [session, navigate])

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!email.trim()) nextErrors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Password is required.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    const result = login(email, password)
    setSubmitting(false)
    if (!result.ok) {
      setErrors({ form: result.error })
      return
    }
    navigate(from, { replace: true })
  }

  const fillDemo = () => {
    setEmail('admin@agus.com')
    setPassword('agus123')
    setErrors({})
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
        <div className="relative hidden overflow-hidden bg-[#171313] lg:block">
          <img
            src={publicAsset('/images/hero-interior.jpg')}
            alt="AGUS Restaurant dining room"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0a0a] via-[#171313]/70 to-transparent" />
          <div className="relative flex h-full flex-col justify-between p-12">
            <BrandLogo forceDark className="h-12" />
            <div className="max-w-md">
              <p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-[#E52B48]">Administration</p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-white">
                Quiet control over every detail of the guest experience.
              </h1>
              <p className="mt-4 text-sm leading-7 text-white/55">
                Manage the homepage, digital menu, branches and website content from one editorial workspace.
              </p>
              <p className="mt-6 text-[11px] leading-5 text-white/35">
                Frontend demonstration · All content is stored locally in this browser. No backend is connected.
              </p>
            </div>
            <p className="text-[11px] text-white/30">AGUS Restaurant · Admin Panel</p>
          </div>
        </div>

        <div className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <BrandLogo className="h-10" />
              <ThemeToggle />
            </div>
            <div className="mb-6 hidden justify-end lg:flex">
              <ThemeToggle />
            </div>
            <p className="eyebrow">Welcome back</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-foreground">Admin sign in</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Enter the demo credentials to manage the AGUS website content.
            </p>

            <div className="mt-6 rounded-xl border border-border bg-card p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-semibold text-foreground">Demo authentication</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    This is a frontend demonstration. Credentials are stored locally and are not secure
                    production authentication.
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-1 rounded-lg bg-surface px-3 py-2.5 font-mono text-[11px] text-foreground">
                <span>admin@agus.com</span>
                <span>agus123</span>
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="mt-2.5 text-[11px] font-semibold text-primary hover:underline"
              >
                Use demo credentials
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <Field label="Email address" htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@agus.com"
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
              <Field label="Password" htmlFor="password" error={errors.password}>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="pr-11"
                    aria-invalid={Boolean(errors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              {errors.form ? (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                  {errors.form}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                <LockKeyhole className="h-4 w-4" />
                {submitting ? 'Signing in…' : 'Sign in to Admin'}
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
            </form>

            <Link
              to="/"
              className="mt-6 inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted transition hover:text-primary"
            >
              <ArrowRight className="h-3.5 w-3.5 rotate-180" />
              Return to customer website
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
