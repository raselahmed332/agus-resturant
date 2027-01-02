import { useState } from 'react'
import { Flame, Minus, Plus, ZoomIn } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { useToast } from '../ui/toast'
import { Badge } from '../ui/badge'
import { FoodImage } from '../ui/food-image'
import { ImageZoomDialog } from '../ui/image-zoom'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { cn, formatSAR } from '../../lib/utils'
import { showUndoToast } from './common'

export function FoodCard({ food, className, showCategory = false, categoryName }) {
  const { addToCart, cart, setCartQty, setCartItems } = useStore()
  const cartQty = cart.find((item) => item.foodId === food.id && item.kind !== 'package')?.qty || 0
  const { toast } = useToast()
  const [justAdded, setJustAdded] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)

  const available = food.available !== false && food.active !== false
  const handleAdd = () => {
    if (!available) return
    const added = addToCart(food)
    if (!added) return
    toast({
      type: 'success',
      title: 'Added to your order',
      description: `${food.nameEn} · ${food.nameAr}`,
      duration: 2200,
    })
    setJustAdded(true)
    window.setTimeout(() => setJustAdded(false), 700)
  }

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        {food.image ? (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`Zoom in on ${food.nameEn} image`}
            className="block h-full w-full cursor-zoom-in focus-ring"
          >
            <FoodImage
              src={food.image}
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
              alt={food.nameEn}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              iconClassName="h-10 w-10"
            />
          </button>
        ) : (
          <FoodImage
            src={food.image}
            alt={food.nameEn}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            iconClassName="h-10 w-10"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-60" />
        {food.image ? (
          <span className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur transition-opacity duration-300 lg:inline-flex lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
            <ZoomIn className="h-3 w-3" />
            Zoom
          </span>
        ) : null}
        {!available ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45">
            <Badge variant="dark" className="backdrop-blur">
              Currently unavailable
            </Badge>
          </div>
        ) : null}
        {showCategory && categoryName ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#222] backdrop-blur">
            {categoryName}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <h3 className="text-pretty font-sans text-[18px] font-semibold leading-[1.3] text-foreground">
              {food.nameEn}
            </h3>
          </div>
          <div lang="ar" dir="rtl" className="min-w-0 text-right">
            <h3 lang="ar" dir="rtl" className="arabic text-pretty text-[19px] font-semibold leading-[1.3] text-foreground">
              {food.nameAr}
            </h3>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3">
          <p className="line-clamp-3 text-sm leading-[21px] font-normal text-[#383838] dark:text-[#d9d9d9]">{food.descEn}</p>
          <p lang="ar" dir="rtl" className="arabic line-clamp-3 text-right text-sm leading-[21px] font-normal text-[#383838] dark:text-[#d9d9d9]">
            {food.descAr}
          </p>
        </div>

        {food.calories ? (
          <div className="mt-3 flex items-center justify-between gap-3 text-xs font-medium font-medium text-[#333333] dark:text-[#e2e2e2]">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-primary/70" />
              {food.calories} Cal
            </span>
            <span lang="ar" dir="rtl" className="arabic">
              {food.calories} سعرة حرارية
            </span>
          </div>
        ) : null}

        <div aria-hidden="true" className="min-h-4 flex-1" />
        <div className="mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-border/70 pt-4">
          <span className="price inline-flex min-h-11 items-center text-[22px] font-bold leading-none text-primary">{formatSAR(food.price)}</span>
          {available && cartQty >= 99 ? (<span role="status" className="text-[11px] font-medium text-muted">Maximum 99 reached</span>) : null}
          {cartQty > 0 ? (
            <div className="inline-flex h-11 items-center rounded-xl bg-primary text-white" aria-label={`${food.nameEn} quantity in order`}>
              <button type="button" aria-label={`Decrease ${food.nameEn} quantity`} onClick={() => { if (cartQty <= 1) { const snapshot = cart; setCartQty(food.id, 0); showUndoToast(`${food.nameEn} removed from your order`, () => setCartItems(snapshot)) } else setCartQty(food.id, cartQty - 1) }} className="flex h-11 w-11 items-center justify-center rounded-l-xl transition hover:bg-primary-hover focus-ring">
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">{cartQty}</span>
              <button type="button" aria-label={`Increase ${food.nameEn} quantity`} disabled={!available || cartQty >= 99} title={!available ? 'Currently unavailable' : cartQty >= 99 ? 'Maximum 99 reached' : undefined} onClick={() => setCartQty(food.id, cartQty + 1)} className="flex h-11 w-11 items-center justify-center rounded-r-xl transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 focus-ring">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
          <button
            type="button"
            disabled={!available}
            onClick={handleAdd}
            className={cn(
              'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition focus-ring',
              available
                ? justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-primary text-white hover:bg-primary-hover'
                : 'cursor-not-allowed bg-surface text-muted',
            )}
          >
            {justAdded ? (
              'Added'
            ) : available ? (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Order
              </>
            ) : (
              'Unavailable'
            )}
          </button>
          )}
        </div>
      </div>
      <ImageZoomDialog open={zoomOpen} src={food.image} alt={food.nameEn} onClose={() => setZoomOpen(false)} />
    </article>
  )
}

export function FoodCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-[4/3] animate-pulse bg-surface" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
        <div className="h-3 w-full animate-pulse rounded bg-surface" />
        <div className="h-3 w-4/5 animate-pulse rounded bg-surface" />
        <div className="flex justify-between pt-2">
          <div className="h-5 w-20 animate-pulse rounded bg-surface" />
          <div className="h-9 w-28 animate-pulse rounded bg-surface" />
        </div>
      </div>
    </div>
  )
}

export function AddToOrderButton({ food, className }) {
  const { addToCart, cart, setCartQty, setCartItems } = useStore()
  const cartQty = cart.find((item) => item.foodId === food.id && item.kind !== 'package')?.qty || 0
  const { toast } = useToast()
  const available = food.available !== false && food.active !== false
  if (cartQty > 0) {
    return (
      <div className={cn('inline-flex h-11 items-center rounded-xl bg-primary text-white', className)} aria-label={`${food.nameEn} quantity in order`}>
        <button type="button" aria-label={`Decrease ${food.nameEn} quantity`} onClick={() => { if (cartQty <= 1) { const snapshot = cart; setCartQty(food.id, 0); showUndoToast(`${food.nameEn} removed from your order`, () => setCartItems(snapshot)) } else setCartQty(food.id, cartQty - 1) }} className="flex h-11 w-11 items-center justify-center rounded-l-xl transition hover:bg-primary-hover focus-ring">
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">{cartQty}</span>
        <button type="button" aria-label={`Increase ${food.nameEn} quantity`} disabled={!available || cartQty >= 99} title={!available ? 'Currently unavailable' : cartQty >= 99 ? 'Maximum 99 reached' : undefined} onClick={() => setCartQty(food.id, cartQty + 1)} className="flex h-11 w-11 items-center justify-center rounded-r-xl transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 focus-ring">
          <Plus className="h-4 w-4" />
        </button>
      </div>
    )
  }
  if (!available) {
    return (
      <button
        type="button"
        disabled
        className={cn('inline-flex h-11 items-center rounded-xl bg-surface px-4 text-sm font-semibold text-muted', className)}
      >
        <PlateCutleryIcon className="mr-1.5 h-3.5 w-3.5" />
        Unavailable
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        addToCart(food)
        toast({ type: 'success', title: 'Added to your order', description: food.nameEn })
      }}
      className={cn(
        'inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover',
        className,
      )}
    >
      <Plus className="h-3.5 w-3.5" />
      Add to Order
    </button>
  )
}
