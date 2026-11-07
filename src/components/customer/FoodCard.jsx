import { useState } from 'react'
import { Flame, Plus, ZoomIn } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { useToast } from '../ui/toast'
import { Badge } from '../ui/badge'
import { FoodImage } from '../ui/food-image'
import { ImageZoomDialog } from '../ui/image-zoom'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { cn, formatSAR } from '../../lib/utils'

export function FoodCard({ food, className, showCategory = false, categoryName }) {
  const { addToCart } = useStore()
  const { toast } = useToast()
  const [justAdded, setJustAdded] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)

  const handleAdd = () => {
    if (!food.available) return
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
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
            <ZoomIn className="h-3 w-3" />
            Zoom
          </span>
        ) : null}
        {!food.available ? (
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
            <h3 className="text-pretty text-[15px] font-semibold leading-snug text-foreground">
              {food.nameEn}
            </h3>
          </div>
          <div className="min-w-0 text-right" dir="rtl">
            <h3 className="arabic text-pretty text-[15px] font-semibold leading-snug text-foreground">
              {food.nameAr}
            </h3>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3">
          <p className="line-clamp-3 text-[11.5px] leading-5 text-muted">{food.descEn}</p>
          <p className="arabic line-clamp-3 text-right text-[11.5px] leading-5 text-muted" dir="rtl">
            {food.descAr}
          </p>
        </div>

        {food.calories ? (
          <div className="mt-3 flex items-center justify-between gap-3 text-[10px] font-medium text-muted">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-primary/70" />
              {food.calories} Cal
            </span>
            <span className="arabic" dir="rtl">
              {food.calories} سعرة حرارية
            </span>
          </div>
        ) : null}

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-border/70 pt-4">
          <span className="font-display text-xl font-semibold text-primary">{formatSAR(food.price)}</span>
          <button
            type="button"
            disabled={!food.available}
            onClick={handleAdd}
            className={cn(
              'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition focus-ring',
              food.available
                ? justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-primary text-white hover:bg-primary-hover'
                : 'cursor-not-allowed bg-surface text-muted',
            )}
          >
            {justAdded ? (
              'Added'
            ) : food.available ? (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Order
              </>
            ) : (
              'Unavailable'
            )}
          </button>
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
  const { addToCart } = useStore()
  const { toast } = useToast()
  if (!food.available) {
    return (
      <button
        type="button"
        disabled
        className={cn('inline-flex h-10 items-center rounded-xl bg-surface px-4 text-xs font-semibold text-muted', className)}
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
        'inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white transition hover:bg-primary-hover',
        className,
      )}
    >
      <Plus className="h-3.5 w-3.5" />
      Add to Order
    </button>
  )
}
