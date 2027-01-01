import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { cn } from '../../lib/utils'

const options = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

export function ThemeToggle({ className, align = 'right' }) {
  const { theme, setTheme, resolvedTheme } = useStore()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const CurrentIcon = resolvedTheme === 'dark' ? Moon : Sun

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={`Theme: ${theme}. Change theme`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-border-strong/60 bg-card/70 text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
      >
        <CurrentIcon className="h-[18px] w-[18px]" />
      </button>
      {open ? (
        <div
          role="menu"
          className={cn(
            'absolute top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-lift animate-scale-in',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Appearance</p>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={theme === option.value}
              onClick={() => {
                setTheme(option.value)
                setOpen(false)
              }}
              className={cn(
                'flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition',
                theme === option.value ? 'bg-primary-soft text-primary' : 'text-foreground hover:bg-surface',
              )}
            >
              <option.icon className="h-4 w-4" />
              <span className="flex-1">{option.label}</span>
              {theme === option.value ? <Check className="h-4 w-4" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
