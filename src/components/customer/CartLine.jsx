import { Link } from 'react-router-dom'
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import { formatSAR } from '../../lib/utils'
import { useStore } from '../../store/AppStore'
import { FoodImage } from '../ui/food-image'
import { PackageSnapshotDetails } from '../../pages/customer/OrderBits'
import { showUndoToast } from './common'

const MAX_QTY = 99

// Rebuild the package-builder selections from a cart snapshot so Edit can
// reopen the package page exactly as the guest left it.
function selectionsFromSnapshot(snapshot) {
  const groups = {}
  for (const line of snapshot?.selectedItems || []) {
    if (!line.groupId) continue
    groups[line.groupId] = { ...(groups[line.groupId] || {}), [line.foodId]: line.qty }
  }
  const optional = {}
  for (const line of snapshot?.optionalItems || []) optional[line.foodId] = line.qty
  return { groups, optional }
}

export function QuantityControl({ item, size = 'default' }) {
  const { cart, setCartQty, setCartItems } = useStore()
  const atMax = item.qty >= MAX_QTY
  const btn =
    'flex h-11 w-11 items-center justify-center text-muted transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 focus-ring'

  const decrease = () => {
    if (item.qty <= 1) {
      const snapshot = cart
      setCartQty(item.foodId, 0)
      showUndoToast(`${item.nameEn} removed from your order`, () => setCartItems(snapshot))
      return
    }
    setCartQty(item.foodId, item.qty - 1)
  }

  return (
    <div
      className={
        size === 'sm'
          ? 'inline-flex items-center rounded-lg border border-border bg-card'
          : 'inline-flex items-center rounded-xl border border-border bg-card'
      }
    >
      <button type="button" aria-label={`Decrease quantity of ${item.nameEn}`} onClick={decrease} className={btn}>
        <Minus className="h-4 w-4" />
      </button>
      <span aria-live="polite" className="min-w-8 text-center text-sm font-semibold tabular-nums">
        {item.qty}
      </span>
      <button
        type="button"
        aria-label={`Increase quantity of ${item.nameEn}`}
        disabled={atMax}
        title={atMax ? `Maximum ${MAX_QTY} reached` : undefined}
        onClick={() => setCartQty(item.foodId, item.qty + 1)}
        className={btn}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  )
}

export function CartLine({ item }) {
  const { cart, removeFromCart, setCartItems, closeCart } = useStore()
  const subtotal = item.price * item.qty
  const isPackage = item.kind === 'package' && item.packageId

  const handleRemove = () => {
    const snapshot = cart
    removeFromCart(item.foodId)
    showUndoToast(`${item.nameEn} removed from your order`, () => setCartItems(snapshot))
  }

  return (
    <div className="flex gap-3.5 py-4">
      <FoodImage
        src={item.image}
        sizes="96px"
        alt={item.nameEn}
        className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
        iconClassName="h-7 w-7"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{item.nameEn}</p>
            {item.nameAr ? (
              <p lang="ar" dir="rtl" className="arabic truncate text-right text-base text-muted">
                {item.nameAr}
              </p>
            ) : null}
            <p className="price mt-1 text-xs font-medium text-muted">{formatSAR(item.price)} each</p>
            <PackageSnapshotDetails item={item} />
            {isPackage ? (
              <Link
                to={`/package/${item.packageId}`}
                state={{
                  editLineId: item.lineId || item.foodId,
                  selections: selectionsFromSnapshot(item.packageSnapshot),
                  quantity: item.qty,
                }}
                onClick={closeCart}
                className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border px-3.5 text-[13px] font-semibold text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit package
                <span lang="ar" dir="rtl" className="arabic text-muted">
                  تعديل
                </span>
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.nameEn} from order`}
            onClick={handleRemove}
            className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted/70 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 focus-ring"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <QuantityControl item={item} />
            {item.qty >= MAX_QTY ? (
              <p role="status" className="mt-1 text-[11px] font-medium text-muted">
                Maximum {MAX_QTY} reached ·{' '}
                <span lang="ar" dir="rtl" className="arabic">
                  تم الوصول إلى الحد الأقصى
                </span>
              </p>
            ) : null}
          </div>
          <p className="price text-base font-bold text-foreground">{formatSAR(subtotal)}</p>
        </div>
      </div>
    </div>
  )
}
