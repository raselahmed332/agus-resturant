import { useId } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { Button } from '../ui/button'
import { EmptyState } from '../ui/empty-state'
import { useConfirm } from '../ui/confirm'
import { useStore } from '../../store/AppStore'
import { CartLine } from './CartLine'
import { formatSAR } from '../../lib/utils'

// Shown when confirm-time revalidation removed unavailable lines and/or
// repriced lines to the published price; the guest reviews, then confirms
// again. Rendered in both the empty and non-empty cart states.
function CartNotice({ notice, onDismiss }) {
  if (!notice) return null
  return (
    <div
      role="alert"
      className="mx-5 mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100 sm:mx-6"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">Your cart was updated before confirming</p>
        <button
          type="button"
          aria-label="Dismiss cart update notice"
          onClick={onDismiss}
          className="shrink-0 rounded-md p-1 transition hover:bg-amber-100 dark:hover:bg-amber-900 focus-ring"
        >
          <X className="h-3.5 w-3.5" />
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
      <p className="arabic mt-1 text-right">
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
    cartNotice,
    dismissCartNotice,
    tableNumber,
    setTableNumber,
  } = useStore()
  const confirm = useConfirm()
  const tableInputId = useId()

  const handleClear = async () => {
    const ok = await confirm({
      title: 'Clear your cart?',
      description: 'All dishes will be removed from your current order. This does not affect confirmed order history.',
      confirmLabel: 'Clear cart',
    })
    if (ok) clearCart()
  }

  if (!cart.length) {
    return (
      <div className="pb-8">
        <CartNotice notice={cartNotice} onDismiss={dismissCartNotice} />
        <div className="px-5 pt-8">
          <EmptyState
            icon={PlateCutleryIcon}
            title="Your order is empty"
            description="Explore the digital menu and add your favourite dishes to prepare an order for your waiter."
            action={
              <Button onClick={onBrowse}>
                Browse Menu
              </Button>
            }
          />
          <div className="mt-4 text-center">
            <Link to="/menu" onClick={onBrowse} className="text-xs font-medium text-primary hover:underline">
              Open the digital menu
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      <CartNotice notice={cartNotice} onDismiss={dismissCartNotice} />
      <div className={dense ? 'flex-1 px-5' : 'flex-1 px-5 sm:px-6'}>
        <div className="divide-y divide-border">
          {cart.map((item) => (
            <CartLine key={item.foodId} item={item} />
          ))}
        </div>
        <div className="flex justify-end pb-4">
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-medium text-muted transition hover:text-primary hover:underline"
          >
            Clear cart
          </button>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-border bg-card/95 px-5 py-4 backdrop-blur sm:px-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor={tableInputId} className="text-xs font-medium text-muted">
            Table number <span className="text-muted/70">(optional)</span>
            <span className="arabic block text-right text-[11px] text-muted/70">
              رقم الطاولة (اختياري)
            </span>
          </label>
          <input
            id={tableInputId}
            type="text"
            value={tableNumber}
            onChange={(event) => setTableNumber(event.target.value)}
            placeholder="e.g. 12"
            maxLength={12}
            autoComplete="off"
            className="h-10 w-28 rounded-xl border border-border bg-background px-3 text-center text-sm font-semibold text-foreground outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:border-primary/50 focus-ring"
          />
        </div>
        <div className="mb-1 flex items-center justify-between text-xs text-muted">
          <span>{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
          <span>Totals</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-semibold">Total</span>
          <span className="price text-2xl font-semibold text-primary">{formatSAR(cartTotal)}</span>
        </div>
        <Button size="lg" className="mt-4 w-full" onClick={onConfirm}>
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
