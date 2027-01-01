import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, X } from 'lucide-react'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { Button } from '../ui/button'
import { EmptyState } from '../ui/empty-state'
import { useConfirm } from '../ui/confirm'
import { useToast } from '../ui/toast'
import { useStore } from '../../store/AppStore'
import { CartLine } from './CartLine'
import { showUndoToast } from './common'
import { formatSAR } from '../../lib/utils'

// Shown when confirm-time revalidation removed unavailable lines and/or
// repriced lines to the published price; the guest reviews, then confirms
// again. Rendered in both the empty and non-empty cart states. The notice
// is focusable and scrolled into view when it appears (see CartBody), and
// a short version also sits right above the confirm button, so a long cart
// never makes Confirm look like it did nothing.
function CartNotice({ notice, onDismiss, noticeRef }) {
  if (!notice) return null
  return (
    <div
      ref={noticeRef}
      tabIndex={-1}
      role="alert"
      className="mx-5 mt-4 scroll-mt-24 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] leading-5 text-amber-900 outline-none dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100 sm:mx-6"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Your cart was updated before confirming
        </p>
        <button
          type="button"
          aria-label="Dismiss cart update notice"
          onClick={onDismiss}
          className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition hover:bg-amber-100 dark:hover:bg-amber-900 focus-ring"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {notice.removed?.length ? (
        <p className="mt-1">
          No longer available, removed:{' '}
          {notice.removed.map((item) => item.nameEn).filter(Boolean).join(', ')}.
        </p>
      ) : null}
      {notice.priceChanges?.length ? (
        <ul className="mt-1 space-y-0.5">
          {notice.priceChanges.map((change) => (
            <li key={change.foodId}>
              {change.nameEn}: {formatSAR(change.oldPrice)} → {formatSAR(change.newPrice)}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-1">Please review your order and total, then confirm again.</p>
      <p lang="ar" dir="rtl" className="arabic mt-1 text-right">
        تم تحديث سلتك قبل التأكيد. يرجى مراجعة طلبك والمبلغ الإجمالي ثم التأكيد مرة أخرى.
      </p>
    </div>
  )
}

export function CartBody({ onBrowse, onConfirm, dense = false }) {
  const {
    cart,
    cartTotal,
    cartCount,
    clearCart,
    setCartItems,
    cartNotice,
    dismissCartNotice,
    tableNumber,
    setTableNumber,
    orderNote,
    setOrderNote,
  } = useStore()
  const confirm = useConfirm()
  const { toast } = useToast()
  const tableInputId = useId()
  const noteInputId = useId()
  const noticeRef = useRef(null)
  const seenNoticeAt = useRef(cartNotice?.at || null)

  // When revalidation updates the cart, bring the explanation to the guest:
  // scroll + focus the notice and show a toast, wherever they tapped from.
  useEffect(() => {
    if (!cartNotice?.at || cartNotice.at === seenNoticeAt.current) return
    seenNoticeAt.current = cartNotice.at
    toast({
      type: 'warning',
      title: 'Your cart was updated',
      description: 'Some items or prices changed. Please review, then confirm again.',
      duration: 5000,
    })
    requestAnimationFrame(() => {
      const el = noticeRef.current
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.focus({ preventScroll: true })
    })
  }, [cartNotice, toast])

  const handleClear = async () => {
    const ok = await confirm({
      title: 'Clear your cart?',
      description: 'All dishes will be removed from your current order. This does not affect confirmed order history.',
      confirmLabel: 'Clear cart',
    })
    if (!ok) return
    const snapshot = cart
    clearCart()
    showUndoToast('Cart cleared', () => setCartItems(snapshot))
  }

  if (!cart.length) {
    return (
      <div className="pb-8">
        <CartNotice notice={cartNotice} onDismiss={dismissCartNotice} noticeRef={noticeRef} />
        <div className="px-5 pt-8">
          <EmptyState
            icon={PlateCutleryIcon}
            title="Your order is empty"
            description="Explore the digital menu and add your favourite dishes to prepare an order for your waiter."
            action={<Button onClick={onBrowse}>Browse Menu</Button>}
          />
          <div className="mt-2 text-center">
            <Link
              to="/menu"
              onClick={onBrowse}
              className="inline-flex min-h-11 items-center text-[13px] font-medium text-primary hover:underline"
            >
              Open the digital menu
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      <CartNotice notice={cartNotice} onDismiss={dismissCartNotice} noticeRef={noticeRef} />
      <div className={dense ? 'flex-1 px-5' : 'flex-1 px-5 sm:px-6'}>
        <div className="divide-y divide-border">
          {cart.map((item) => (
            <CartLine key={item.lineId || item.foodId} item={item} />
          ))}
        </div>
        <div className="flex justify-end pb-2">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-muted transition hover:text-primary hover:underline focus-ring"
          >
            Clear cart
          </button>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-border bg-card/95 px-5 py-4 backdrop-blur sm:px-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor={tableInputId} className="text-[13px] font-medium text-muted">
            Table number <span className="text-muted/70">(optional)</span>
            <span lang="ar" dir="rtl" className="arabic block text-right text-xs text-muted/70">
              رقم الطاولة (اختياري)
            </span>
          </label>
          <input
            id={tableInputId}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            enterKeyHint="done"
            value={tableNumber}
            onChange={(event) => setTableNumber(event.target.value.replace(/[^\d]/g, '').slice(0, 12))}
            placeholder="e.g. 12"
            maxLength={12}
            autoComplete="off"
            className="h-11 w-28 rounded-xl border border-border bg-background px-3 text-center text-base font-semibold text-foreground outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:border-primary/50 focus-ring"
          />
        </div>
        <div className="mb-3">
          <label htmlFor={noteInputId} className="text-[13px] font-medium text-muted">
            Note for the waiter <span className="text-muted/70">(optional)</span>{' '}
            <span lang="ar" dir="rtl" className="arabic text-xs text-muted/70">
              ملاحظة للنادل (اختياري)
            </span>
          </label>
          <textarea
            id={noteInputId}
            value={orderNote || ''}
            onChange={(event) => setOrderNote(event.target.value.slice(0, 240))}
            placeholder="e.g. Less spicy, allergy to nuts…"
            maxLength={240}
            rows={2}
            className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground outline-none transition placeholder:text-muted/60 focus:border-primary/50 focus-ring"
          />
          <p className="mt-1 text-right text-[11px] tabular-nums text-muted/70">
            {(orderNote || '').length}/240
          </p>
        </div>
        <div className="mb-1 flex items-center justify-between text-xs text-muted">
          <span>
            {cartCount} {cartCount === 1 ? 'item' : 'items'}
          </span>
          <span>Totals</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-semibold">Total</span>
          <span className="price text-2xl font-semibold text-primary">{formatSAR(cartTotal)}</span>
        </div>
        {cartNotice ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-[13px] font-medium leading-5 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Your cart changed (items or prices). Please review the update above, then confirm again.{' '}
              <span lang="ar" dir="rtl" className="arabic">
                يرجى المراجعة ثم التأكيد مرة أخرى.
              </span>
            </span>
          </p>
        ) : null}
        <Button size="lg" className="mt-4 min-h-12 w-full" onClick={onConfirm}>
          <PlateCutleryIcon className="h-4 w-4" />
          Confirm Order &amp; Show to Waiter
        </Button>
        <p className="mt-2.5 text-center text-[11px] leading-5 text-muted">
          This prepares your order to show to the waiter. No payment is taken online.
        </p>
      </div>
    </div>
  )
}
