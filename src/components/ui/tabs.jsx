import { useId, useRef } from 'react'
import { cn } from '../../lib/utils'

/**
 * Tab list with the full ARIA pattern available:
 *  - roving tabindex + ArrowLeft/Right/Home/End keyboard navigation
 *  - each tab gets id `${idPrefix}-tab-${value}` and, when idPrefix is
 *    supplied, aria-controls `${idPrefix}-panel-${value}` — pair it with
 *    <TabPanel idPrefix value> around the panel content.
 * Without idPrefix no dangling aria-controls is emitted (existing callers
 * render their panels separately); ids are still generated for labelling.
 */
export function Tabs({ items, value, onChange, className, idPrefix, ariaLabel = 'Tabs' }) {
  const autoPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const prefix = idPrefix || autoPrefix
  const listRef = useRef(null)

  const onKeyDown = (event) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const enabled = items.filter((item) => !item.disabled)
    if (!enabled.length) return
    const currentIndex = Math.max(
      0,
      enabled.findIndex((item) => item.value === value),
    )
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % enabled.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + enabled.length) % enabled.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = enabled.length - 1
    event.preventDefault()
    const next = enabled[nextIndex]
    onChange(next.value)
    listRef.current
      ?.querySelector(`[data-tab-value="${CSS.escape(String(next.value))}"]`)
      ?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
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
            id={`${prefix}-tab-${item.value}`}
            aria-controls={idPrefix ? `${prefix}-panel-${item.value}` : undefined}
            aria-selected={active}
            data-tab-value={item.value}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition focus-ring disabled:cursor-not-allowed disabled:opacity-50',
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
                  'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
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

/** Panel half of the tab pattern; ids must match the Tabs idPrefix. */
export function TabPanel({ idPrefix, value, activeValue, className, children }) {
  if (activeValue !== undefined && activeValue !== value) return null
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${value}`}
      aria-labelledby={`${idPrefix}-tab-${value}`}
      tabIndex={0}
      className={cn('focus-ring', className)}
    >
      {children}
    </div>
  )
}
