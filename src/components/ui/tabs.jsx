import { cn } from '../../lib/utils'

export function Tabs({ items, value, onChange, className }) {
  return (
    <div
      role="tablist"
      aria-label="Tabs"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition focus-ring',
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted hover:text-foreground',
            )}
          >
            {item.icon ? <item.icon className="h-4 w-4" /> : null}
            {item.label}
            {item.count !== undefined ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                  active ? 'bg-primary-soft text-primary' : 'bg-border/60 text-muted',
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
