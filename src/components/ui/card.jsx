import { cn } from '../../lib/utils'

export function Card({ className, children, ...props }) {
  return (
    <div className={cn('rounded-card border border-border bg-card shadow-soft', className)} {...props}>
      {children}
    </div>
  )
}

export function CardHeader({ className, children }) {
  return <div className={cn('border-b border-border px-5 py-4 md:px-6', className)}>{children}</div>
}

export function CardTitle({ className, children }) {
  return <h3 className={cn('font-display text-xl font-semibold', className)}>{children}</h3>
}

export function CardDescription({ className, children }) {
  return <p className={cn('mt-1 text-sm text-muted', className)}>{children}</p>
}

export function CardContent({ className, children }) {
  return <div className={cn('px-5 py-5 md:px-6', className)}>{children}</div>
}

export function CardFooter({ className, children }) {
  return <div className={cn('flex items-center gap-3 border-t border-border px-5 py-4 md:px-6', className)}>{children}</div>
}
