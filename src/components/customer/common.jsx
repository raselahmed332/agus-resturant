import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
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
          dir="rtl"
        >
          {titleAr}
        </p>
      ) : null}
      {descriptionEn ? (
        <p className={cn('mt-4 max-w-xl text-pretty text-sm leading-7 text-muted sm:text-[15px]', align === 'center' && 'mx-auto')}>
          {descriptionEn}
        </p>
      ) : null}
      {descriptionAr ? (
        <p
          className={cn(
            'arabic mx-auto mt-2 max-w-xl text-sm leading-7 text-muted/90 sm:text-[15px]',
            align === 'center' ? 'text-center' : 'text-right',
          )}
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
        'inline-flex items-center gap-2 border-b border-primary/30 pb-1 text-sm font-semibold text-primary transition hover:border-primary',
        className,
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4" />
    </AppLink>
  )
}
