import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { cn } from '../../lib/utils'

export function AppLink({ href = '#', className, children, onClick, ...props }) {
  const isInternal = typeof href === 'string' && href.startsWith('/')
  if (isInternal) {
    return (
      <Link to={href} className={className} onClick={onClick} {...props}>
        {children}
      </Link>
    )
  }
  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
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
        <p className="arabic mt-2 text-xl font-semibold text-foreground/80 sm:text-2xl">{titleAr}</p>
      ) : null}
      {descriptionEn ? (
        <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-7 text-muted sm:text-[15px]">
          {descriptionEn}
        </p>
      ) : null}
      {descriptionAr ? (
        <p className="arabic mx-auto mt-2 max-w-xl text-right text-sm leading-7 text-muted/90 sm:text-[15px]">
          {descriptionAr}
        </p>
      ) : null}
      {kickerAr ? <p className="arabic mt-3 text-xs font-medium text-primary">{kickerAr}</p> : null}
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
