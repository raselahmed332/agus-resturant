import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  ChevronRight,
  CircleUserRound,
  ExternalLink,
  GalleryHorizontal,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MapPin,
  Menu,
  PanelBottom,
  Settings,
  Store,
  UtensilsCrossed,
} from 'lucide-react'
import { BrandLogo } from '../brand/BrandLogo'
import { ThemeToggle } from '../ui/theme-toggle'
import { Sheet } from '../ui/sheet'
import { useStore } from '../../store/AppStore'
import { cn, timeAgo } from '../../lib/utils'

const navGroups = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Website content',
    items: [
      { label: 'Homepage', href: '/admin/homepage', icon: LayoutTemplate },
      { label: 'Hero Slider', href: '/admin/hero', icon: GalleryHorizontal },
      { label: 'Digital Menu', href: '/admin/menu', icon: UtensilsCrossed },
      { label: 'Packages & Promotions', href: '/admin/packages', icon: UtensilsCrossed },
      { label: 'Branches', href: '/admin/branches', icon: MapPin },
      { label: 'About AGUS', href: '/admin/about', icon: BookOpen },
      { label: 'Footer', href: '/admin/footer', icon: PanelBottom },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { label: 'Website Settings', href: '/admin/settings', icon: Settings },
      { label: 'Admin Profile', href: '/admin/profile', icon: CircleUserRound },
    ],
  },
]

const titles = [
  ['/admin/homepage', 'Homepage Management'],
  ['/admin/hero', 'Hero Slider'],
  ['/admin/menu', 'Digital Menu'],
  ['/admin/packages', 'Packages & Promotions'],
  ['/admin/branches', 'Branch Management'],
  ['/admin/about', 'About AGUS'],
  ['/admin/footer', 'Footer Management'],
  ['/admin/settings', 'Website Settings'],
  ['/admin/profile', 'Admin Profile'],
  ['/admin', 'Dashboard'],
]

function usePageTitle() {
  const location = useLocation()
  const found = titles.find(([path]) => location.pathname.startsWith(path))
  return found?.[1] || 'Admin'
}

function SidebarContent({ onNavigate, showHeader = true }) {
  const { profile, session, logout, working, pageStatuses } = useStore()
  const pendingByHref = new Map(pageStatuses.filter((item) => item.pending).map((item) => [item.href, item]))
  // Header/Signature content lives in its homepage section editor — that is
  // its one canonical home, linked directly from the sidebar.
  const sectionHref = (type) => {
    const section = working.homepageSections?.find((item) => item.type === type)
    return section ? `/admin/homepage/${section.id}` : '/admin/homepage'
  }
  const groups = navGroups.map((group) =>
    group.label !== 'Website content'
      ? group
      : {
          ...group,
          items: [
            group.items[0],
            { label: 'Header & Navigation', href: sectionHref('header'), icon: Menu },
            { label: 'Signature Dishes', href: sectionHref('signature'), icon: UtensilsCrossed },
            ...group.items.slice(1),
          ],
        },
  )
  const navigate = useNavigate()

  return (
    <div className="flex h-full flex-col bg-card">
      {showHeader ? (
        <div className="flex h-20 items-center border-b border-border px-6">
          <Link to="/admin" onClick={onNavigate} className="flex items-center gap-3" aria-label="AGUS Admin home">
            <BrandLogo className="h-9" />
          </Link>
        </div>
      ) : null}

      <div className="px-4 pt-5">
        <div className="rounded-xl border border-border bg-surface px-3.5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
              {(profile.name || 'A')
                .split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{profile.name}</p>
              <p className="truncate text-[11px] text-muted">{session?.role || profile.role}</p>
            </div>
          </div>
        </div>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/70">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition',
                      isActive
                        ? 'bg-primary-soft text-primary'
                        : 'text-muted hover:bg-surface hover:text-foreground',
                    )
                  }
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {pendingByHref.has(item.href) ? (
                    <span
                      aria-label="Unpublished draft"
                      title="Unpublished draft"
                      className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
                    />
                  ) : null}
                  <ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" />
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted transition hover:bg-surface hover:text-foreground"
        >
          <Store className="h-4 w-4" />
          View website
          <ExternalLink className="ml-auto h-3 w-3" />
        </Link>
        <button
          type="button"
          onClick={() => {
            logout()
            onNavigate?.()
            navigate('/admin/login', { replace: true })
          }}
          className="mt-0.5 flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  )
}

function ProfileMenu() {
  const { profile, session, logout } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open admin profile menu"
        aria-expanded={open}
        className="flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-1.5 py-1.5 transition hover:border-primary/40 focus-ring sm:pr-3"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
          {(profile.name || 'A')
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('')}
        </span>
        <span className="hidden max-w-[120px] truncate text-xs font-medium text-foreground sm:block">
          {session?.name || profile.name}
        </span>
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-lift animate-scale-in">
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{profile.name}</p>
            <p className="truncate text-[11px] text-muted">{profile.email}</p>
            <p className="mt-1 text-[10px] uppercase tracking-wider text-primary">{session?.role || profile.role}</p>
          </div>
          <Link
            to="/admin/profile"
            onClick={() => setOpen(false)}
            className="mt-1 flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition hover:bg-surface"
          >
            <CircleUserRound className="h-4 w-4" />
            Admin Profile
          </Link>
          <Link
            to="/"
            target="_blank"
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition hover:bg-surface"
          >
            <ExternalLink className="h-4 w-4" />
            View website
          </Link>
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/admin/login', { replace: true })
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { hasDraft, meta, pageStatuses } = useStore()
  const pendingCount = pageStatuses.filter((item) => item.pending).length
  const location = useLocation()
  const title = usePageTitle()

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[280px] border-r border-border lg:block">
        <SidebarContent />
      </aside>

      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        label="Admin Menu"
        className="max-w-[300px]"
      >
        <SidebarContent showHeader={false} onNavigate={() => setMobileOpen(false)} />
      </Sheet>

      <div className="lg:pl-[280px]">
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open admin navigation"
                onClick={() => setMobileOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-semibold leading-tight sm:text-xl">{title}</h1>
                <p className="truncate text-[11px] text-muted">
                  {hasDraft
                    ? `${pendingCount} page draft${pendingCount === 1 ? '' : 's'} unpublished · saved ${timeAgo(meta.lastSaved || Date.now())}`
                    : `Published ${meta.lastPublished ? timeAgo(meta.lastPublished) : 'recently'}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
                  hasDraft
                    ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-400'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400',
                )}
              >
                <span aria-hidden="true" className={cn('h-2 w-2 shrink-0 rounded-full', hasDraft ? 'bg-amber-500' : 'bg-emerald-500')} />
                {hasDraft ? `${pendingCount} unpublished` : 'Published'}
              </span>
              {hasDraft ? (
                <Link
                  to="/admin"
                  className="hidden min-h-10 items-center rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground transition hover:border-primary/40 sm:inline-flex"
                >
                  Review drafts
                </Link>
              ) : null}
              <ThemeToggle />
              <ProfileMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 md:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
