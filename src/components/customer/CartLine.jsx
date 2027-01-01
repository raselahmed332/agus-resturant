import { Minus, Plus, Trash2 } from 'lucide-react'
import { formatSAR } from '../../lib/utils'
import { useStore } from '../../store/AppStore'
import { FoodImage } from '../ui/food-image'
import { PackageSnapshotDetails } from '../../pages/customer/OrderBits'

export function QuantityControl({ item, size = 'default' }) {
  const { setCartQty } = useStore()
  return (
    <div
      className={
        size === 'sm'
          ? 'inline-flex items-center rounded-lg border border-border bg-card'
          : 'inline-flex items-center rounded-xl border border-border bg-card'
      }
    >
      <button
        type="button"
        aria-label={`Decrease quantity of ${item.nameEn}`}
        onClick={() => setCartQty(item.foodId, item.qty - 1)}
        className={
          size === 'sm'
            ? 'flex h-8 w-8 items-center justify-center text-muted transition hover:text-primary focus-ring'
            : 'flex h-10 w-10 items-center justify-center text-muted transition hover:text-primary focus-ring'
        }
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        aria-live="polite"
        className={
          size === 'sm'
            ? 'min-w-6 text-center text-xs font-semibold tabular-nums'
            : 'min-w-8 text-center text-sm font-semibold tabular-nums'
        }
      >
        {item.qty}
      </span>
      <button
        type="button"
        aria-label={`Increase quantity of ${item.nameEn}`}
        onClick={() => setCartQty(item.foodId, item.qty + 1)}
        className={
          size === 'sm'
            ? 'flex h-8 w-8 items-center justify-center text-muted transition hover:text-primary focus-ring'
            : 'flex h-10 w-10 items-center justify-center text-muted transition hover:text-primary focus-ring'
        }
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function CartLine({ item }) {
  const { removeFromCart } = useStore()
  const subtotal = item.price * item.qty

  return (
    <div className="flex gap-3.5 py-4">
      <FoodImage
        src={item.image}
        alt={item.nameEn}
        className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
        iconClassName="h-7 w-7"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{item.nameEn}</p>
            <p className="arabic truncate text-right text-sm text-muted" dir="rtl">
              {item.nameAr}
            </p>
            <p className="price mt-1 text-xs font-medium text-muted">{formatSAR(item.price)} each</p>
          <PackageSnapshotDetails item={item} />
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.nameEn} from order`}
            onClick={() => removeFromCart(item.foodId)}
            className="shrink-0 rounded-lg p-1.5 text-muted/70 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <QuantityControl item={item} />
          <p className="price text-base font-bold text-foreground">{formatSAR(subtotal)}</p>
        </div>
      </div>
    </div>
  )
}
