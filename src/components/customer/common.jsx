import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, X } from 'lucide-react'
import { cn } from '../../lib/utils'

const ALLOWED_PROTOCOLS = ['https:', 'http:', 'mailto:', 'tel:']

export function AppLink({ href = '#', className, children, onClick, target, rel, ...props }) {
  const raw = typeof href === 'string' ? href.trim() : ''
  // Internal paths (but not protocol-relative //host) go through the router.
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return (
      <Link to={raw} className={className} onClick={onClick} {...props}>
        {children}
      </Link>
    )
  }
  if (raw.startsWith('#')) {
    return (
      <a href={raw} className={className} onClick={onClick} {...props}>
        {children}
      </a>
    )
  }
  let protocol = null
  try {
    protocol = new URL(raw).protocol
  } catch {
    // malformed URL: protocol stays null and renders inert below
  }
  if (!ALLOWED_PROTOCOLS.includes(protocol)) {
    // javascript:, data:, vbscript:, protocol-relative and malformed URLs are
    // rendered inert instead of becoming clickable links.
    return (
      <span className={className} aria-disabled="true" {...props}>
        {children}
      </span>
    )
  }
  const isWeb = protocol === 'https:' || protocol === 'http:'
  return (
    <a
      href={raw}
      className={className}
      onClick={onClick}
      target={isWeb ? '_blank' : target}
      rel={isWeb ? 'noopener noreferrer' : rel}
      {...props}
    >
      {children}
    </a>
  )
}

export function SectionHeading({
  kickerEn,
  kickerAr,
  titleEn,
  titleAr,
  descriptionEn,
  descriptionAr,
  align = 'center',
  className,
}) {
  return (
    <div
      className={cn(
        'mx-auto max-w-2xl',
        align === 'center' ? 'text-center' : 'text-left',
        className,
      )}
    >
      {kickerEn ? <p className="eyebrow">{kickerEn}</p> : null}
      <h2 className="mt-3 text-balance font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl md:text-[42px]">
        {titleEn}
      </h2>
      {titleAr ? (
        <p
          className={cn(
            'arabic mt-2 text-xl font-semibold text-foreground/80 sm:text-2xl',
            align === 'center' ? 'text-center' : 'text-right',
          )}
          lang="ar"
          dir="rtl"
        >
          {titleAr}
        </p>
      ) : null}
      {descriptionEn ? (
        <p className={cn('mt-4 max-w-xl text-pretty text-sm leading-7 font-normal text-[#383838] dark:text-[#d9d9d9] sm:text-[15px]', align === 'center' && 'mx-auto')}>
          {descriptionEn}
        </p>
      ) : null}
      {descriptionAr ? (
        <p
          className={cn(
            'arabic mx-auto mt-2 max-w-xl text-sm leading-7 font-normal text-[#383838] dark:text-[#d9d9d9] sm:text-[15px]',
            align === 'center' ? 'text-center' : 'text-right',
          )}
          lang="ar"
          dir="rtl"
        >
          {descriptionAr}
        </p>
      ) : null}
      {kickerAr ? (
        <p
          className={cn(
            'arabic mt-3 text-xs font-medium text-primary',
            align === 'center' ? 'text-center' : 'text-right',
          )}
          lang="ar"
          dir="rtl"
        >
          {kickerAr}
        </p>
      ) : null}
    </div>
  )
}

export function TextLink({ href, children, className }) {
  return (
    <AppLink
      href={href}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 border-b border-primary/30 pb-1 text-sm font-semibold text-primary transition hover:border-primary',
        className,
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4" />
    </AppLink>
  )
}

// Arabic text wrapper: correct language + direction for screen readers.
// Use for any Arabic string rendered outside an element that already
// carries lang="ar" dir="rtl".
export function Ar({ children, className, as: Tag = 'span' }) {
  if (!children) return null
  return (
    <Tag lang="ar" dir="rtl" className={cn('arabic', className)}>
      {children}
    </Tag>
  )
}

// Undo toast (remove-to-zero / trash / clear). The shared ui toast has no
// action button, so customer code dispatches an event and UndoToastHost
// (mounted once in CustomerLayout) renders it with a real Undo action.
const UNDO_EVENT = 'agus:undo-toast'

export function showUndoToast(message, onUndo) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(UNDO_EVENT, { detail: { message, onUndo } }))
}

export function UndoToastHost() {
  const [toastState, setToastState] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    const onShow = (event) => {
      window.clearTimeout(timerRef.current)
      setToastState({ ...event.detail, key: Date.now() })
      timerRef.current = window.setTimeout(() => setToastState(null), 6500)
    }
    window.addEventListener(UNDO_EVENT, onShow)
    return () => {
      window.removeEventListener(UNDO_EVENT, onShow)
      window.clearTimeout(timerRef.current)
    }
  }, [])

  if (!toastState) return null
  const dismiss = () => {
    window.clearTimeout(timerRef.current)
    setToastState(null)
  }
  return (
    <div
      key={toastState.key}
      role="status"
      className="fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[1100] flex items-center gap-2 rounded-2xl border border-border bg-[#171313] py-2 pl-4 pr-2 text-white shadow-lift animate-toast-in sm:left-auto sm:right-6 sm:w-[380px] lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]"
    >
      <p className="min-w-0 flex-1 text-sm font-medium leading-5">{toastState.message}</p>
      <button
        type="button"
        onClick={() => {
          toastState.onUndo?.()
          dismiss()
        }}
        className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover focus-ring"
      >
        Undo
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={dismiss}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white/70 transition hover:text-white focus-ring"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
