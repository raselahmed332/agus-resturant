import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Clock3, Menu, X } from 'lucide-react'
import { BrandLogo } from '../brand/BrandLogo'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { ThemeToggle } from '../ui/theme-toggle'
import { cn } from '../../lib/utils'
import { usePublicContent } from '../../store/AppStore'

export function SiteHeader() {
  const content = usePublicContent()
  const header = content.header
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)')
    const onChange = (event) => {
      if (event.matches) setMobileOpen(false)
    }
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  const nav = (header.nav || []).filter((item) => item.active)

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="site-container">
        <div className="flex h-[72px] items-center justify-between gap-4 lg:h-20">
          <Link to="/" className="flex shrink-0 items-center focus-ring" aria-label="AGUS Restaurant home">
            <BrandLogo src={content.settings.logo || header.logo} className="h-9 md:h-10 lg:h-11" />
          </Link>

          <nav aria-label="Main navigation" className="scrollbar-hide hidden min-w-0 flex-1 items-center justify-center gap-4 overflow-x-auto px-2 md:flex lg:gap-7 lg:overflow-visible lg:px-0">
            {nav.map((item) => {
              const isHash = item.href.includes('#')
              const isHome = item.href === '/'
              const isMenu = item.href.startsWith('/menu')
              if (isHash) {
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className="group relative whitespace-nowrap py-2 text-xs font-medium tracking-wide text-foreground/75 lg:text-[13px] transition hover:text-primary"
                  >
                    {item.label}
                    <span className="absolute inset-x-0 -bottom-0.5 h-px scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
                  </Link>
                )
              }
              return (
                <NavLink
                  key={item.id}
                  to={item.href}
                  end={isHome}
                  className={({ isActive }) =>
                    cn(
                      'group relative inline-flex items-center gap-1.5 whitespace-nowrap py-2 text-xs font-medium tracking-wide transition lg:text-[13px]',
                      isActive || (isMenu && location.pathname.startsWith('/menu'))
                        ? 'text-primary'
                        : 'text-foreground/75 hover:text-primary',
                    )
                  }
                >
                  {isMenu ? <PlateCutleryIcon className="h-4 w-4" /> : null}
                  {item.label}
                  <span className="absolute inset-x-0 -bottom-0.5 h-px scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
                </NavLink>
              )
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {header.showHistory ? (
              <Link
                to="/history"
                aria-label="Order history"
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/70 text-foreground transition hover:border-primary/40 hover:text-primary focus-ring',
                  location.pathname.startsWith('/history') && 'border-primary/40 text-primary',
                )}
              >
                <Clock3 className="h-[18px] w-[18px]" />
              </Link>
            ) : null}
            {header.showThemeToggle ? <ThemeToggle /> : null}
            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/70 text-foreground transition hover:border-primary/40 hover:text-primary focus-ring md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-border bg-card md:hidden animate-fade-in">
          <nav aria-label="Mobile navigation" className="site-container flex flex-col py-3">
            {nav.map((item) => (
              <Link
                key={item.id}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between border-b border-border/60 py-3.5 text-[15px] font-medium text-foreground transition last:border-0 hover:text-primary"
              >
                <span className="inline-flex items-center gap-2">
                  {item.href.startsWith('/menu') ? (
                    <PlateCutleryIcon className="h-4 w-4 text-primary" />
                  ) : null}
                  {item.label}
                </span>
                <span className="text-muted">↗</span>
              </Link>
            ))}
            <Link
              to="/menu"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <PlateCutleryIcon className="h-4 w-4" />
              View Digital Menu
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
