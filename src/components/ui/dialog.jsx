import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableIn(panel) {
  if (!panel) return []
  return [...panel.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0 && !el.hasAttribute('hidden'),
  )
}

// Shared modal-overlay behaviour for Dialog / Sheet / ImageZoomDialog:
//  - focus trap: Tab/Shift+Tab cycle inside the panel, and focus that lands
//    outside (e.g. on a backdrop button) is pulled back in;
//  - focus restore: the element focused before opening regains focus on
//    close (when it is still in the document);
//  - nested overlays: a module stack means only the topmost overlay answers
//    Escape/Tab, and body scroll stays locked until the last overlay closes
//    (closing an inner dialog never unlocks scroll under an outer sheet).
const overlayStack = []
let scrollLockCount = 0
let savedBodyOverflow = ''

function lockScroll() {
  if (scrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  scrollLockCount += 1
}

function unlockScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1)
  if (scrollLockCount === 0) document.body.style.overflow = savedBodyOverflow
}

export function useModalOverlay({ active, panelRef, onClose, initialFocus, onKeyDown }) {
  const onCloseRef = useRef(onClose)
  const onKeyDownRef = useRef(onKeyDown)
  onCloseRef.current = onClose
  onKeyDownRef.current = onKeyDown

  useEffect(() => {
    if (!active) return undefined
    const entry = {}
    overlayStack.push(entry)
    lockScroll()
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const frame = window.requestAnimationFrame(() => {
      if (overlayStack[overlayStack.length - 1] !== entry) return
      const panel = panelRef.current
      if (!panel || panel.contains(document.activeElement)) return
      const preferred = initialFocus ? panel.querySelector(initialFocus) : null
      const target = preferred || focusableIn(panel)[0] || panel
      target.focus?.()
    })

    const handleKeyDown = (event) => {
      if (overlayStack[overlayStack.length - 1] !== entry) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current?.()
        return
      }
      if (event.key === 'Tab') {
        const panel = panelRef.current
        if (!panel) return
        const focusable = focusableIn(panel)
        if (!focusable.length) {
          event.preventDefault()
          panel.focus?.()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const inside = panel.contains(document.activeElement)
        if (!inside) {
          event.preventDefault()
          ;(event.shiftKey ? last : first).focus()
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
        return
      }
      onKeyDownRef.current?.(event)
    }
    // Capture phase so a nested overlay's handler (and only the topmost,
    // per the stack check) wins over page-level key handlers.
    document.addEventListener('keydown', handleKeyDown, true)

    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', handleKeyDown, true)
      const index = overlayStack.indexOf(entry)
      if (index !== -1) overlayStack.splice(index, 1)
      unlockScroll()
      if (previouslyFocused?.isConnected) previouslyFocused.focus?.()
    }
    // initialFocus is a static selector per overlay; panelRef is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  size = 'md',
  showClose = true,
}) {
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef(null)

  useModalOverlay({
    active: open,
    panelRef,
    onClose: () => onOpenChange?.(false),
    initialFocus: 'input, textarea, select, [data-autofocus], button:not([data-close])',
  })

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        aria-label="Close dialog"
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-fade-in"
        onClick={() => onOpenChange?.(false)}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card shadow-lift animate-scale-in outline-none sm:rounded-2xl',
          sizes[size],
          className,
        )}
      >
        {(title || showClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
            <div>
              {title ? (
                <h2 id={titleId} className="font-display text-xl font-semibold text-foreground">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p id={descriptionId} className="mt-1 text-sm text-muted">
                  {description}
                </p>
              ) : null}
            </div>
            {showClose ? (
              <button
                type="button"
                data-close
                aria-label="Close"
                onClick={() => onOpenChange?.(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-foreground focus-ring"
              >
                <X className="h-5 w-5" />
              </button>
            ) : null}
          </div>
        )}
        <div className="px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="flex flex-col-reverse gap-3 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
