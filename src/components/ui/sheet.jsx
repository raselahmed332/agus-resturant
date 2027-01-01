import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useModalOverlay } from './dialog'

export function Sheet({ open, onOpenChange, side = 'right', children, className, label }) {
  const titleId = useId()
  const panelRef = useRef(null)

  // Focus trap + restore, Escape, and nested-overlay scroll lock.
  useModalOverlay({
    active: open,
    panelRef,
    onClose: () => onOpenChange?.(false),
    initialFocus: '[data-autofocus], button:not([data-close]), a[href], input, textarea, select',
  })

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[950]">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        aria-label="Close panel"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-fade-in"
        onClick={() => onOpenChange?.(false)}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={label ? titleId : undefined}
        aria-label={label ? undefined : 'Panel'}
        className={cn(
          'absolute top-0 flex h-full w-full max-w-[460px] flex-col border-border bg-card shadow-drawer outline-none',
          side === 'right'
            ? 'right-0 border-l animate-slide-in-right'
            : 'left-0 border-r animate-slide-in-left',
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 id={titleId} className="font-display text-xl font-semibold">{label}</h2>
          <button
            type="button"
            data-close
            aria-label="Close"
            onClick={() => onOpenChange?.(false)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-foreground focus-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>,
    document.body,
  )
}
