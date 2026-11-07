import { Link } from 'react-router-dom'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { Button } from '../ui/button'
import { EmptyState } from '../ui/empty-state'
import { useConfirm } from '../ui/confirm'
import { useStore } from '../../store/AppStore'
import { CartLine } from './CartLine'
import { formatSAR } from '../../lib/utils'

export function CartBody({ onBrowse, onConfirm, dense = false }) {
  const { cart, cartTotal, cartCount, clearCart } = useStore()
  const confirm = useConfirm()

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
      <div className="px-5 py-8">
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
    )
  }

  return (
    <div className="flex min-h-full flex-col">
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
        <div className="mb-1 flex items-center justify-between text-xs text-muted">
          <span>{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
          <span>Totals</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-semibold">Total</span>
          <span className="font-display text-2xl font-semibold text-primary">{formatSAR(cartTotal)}</span>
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
