import { Link } from 'react-router-dom'
import { ArrowRight, Gift, Sparkles } from 'lucide-react'
import { FoodImage } from '../ui/food-image'
import { Badge } from '../ui/badge'
import { cn, formatSAR } from '../../lib/utils'
import {
  highlightedPackages,
  normalizePackage,
  packageDisplayPrice,
  packageVisibility,
  scheduleSummary,
} from '../../lib/packages'
import { usePromotionClock } from '../../lib/usePromotionClock'

// Promotion Highlights (Fixing List #4 Part F): a presentation area separate
// from Package Cards and menu sections, fed by the same package data.
// place: 'home' | 'menu' — visibility is controlled independently per place.
export function PromotionHighlights({ packages, foodsById = {}, place = 'home', className }) {
  const now = usePromotionClock(packages)
  const highlights = highlightedPackages(packages, place, now)
  if (!highlights.length) return null
  const layout = highlights[0]?.highlight.layout === 'grid' ? 'grid' : 'slider'

  return (
    <section aria-label="Promotion highlights" className={className}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Special Offers</p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
            Promotion Highlights
          </h2>
          <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-xl font-semibold text-foreground/70">
            أبرز العروض
          </p>
        </div>
      </div>

      <div
        className={cn(
          layout === 'grid'
            ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
            : 'scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0',
        )}
      >
        {highlights.map((rawPkg) => {
          const pkg = normalizePackage(rawPkg)
          const custom = place === 'home' ? pkg.highlight.homeContent : pkg.highlight.menuContent
          const titleEn = custom?.titleEn || pkg.highlight.titleEn || pkg.promo.titleEn || pkg.nameEn
          const titleAr = custom?.titleAr || pkg.highlight.titleAr || pkg.promo.titleAr || pkg.nameAr
          const descEn = custom?.descEn || pkg.highlight.descEn || pkg.descEn
          const messageEn = custom?.messageEn || pkg.highlight.messageEn || pkg.promo.messageEn
          const image = custom?.image || pkg.highlight.image || pkg.image
          const visibility = packageVisibility(pkg, now)
          const freeNames = (pkg.freeItems || [])
            .map((item) => {
              const name = foodsById[item.foodId]?.nameEn
              return name ? `${item.qty || 1}× ${name}${item.minQty > 1 ? ` (order ${item.minQty}+)` : ''}` : null
            })
            .filter(Boolean)
          const offerText = (pkg.quantityOffers || [])
            .map((offer) => {
              const free = (offer.freeItems || [])
                .map((item) => foodsById[item.foodId]?.nameEn ? `${item.qty || 1}× ${foodsById[item.foodId].nameEn}` : null)
                .filter(Boolean).join(', ')
              return offer.messageEn || `Buy ${offer.minQty}${free ? `, free ${free}` : ''}${offer.repeatMode === 'once' ? ' (once per order)' : ` (every ${offer.minQty})`}`
            })
            .filter(Boolean)
            .join(' · ')
          const displayPrice = packageDisplayPrice(pkg)

          return (
            <article
              key={pkg.id}
              className={cn(
                'relative overflow-hidden rounded-3xl border border-primary/25 bg-card shadow-soft',
                layout === 'slider' && 'w-[86%] shrink-0 snap-start sm:w-[480px]',
              )}
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-surface">
                <FoodImage src={image} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" alt={titleEn} className="h-full w-full object-cover" iconClassName="h-10 w-10" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                {pkg.promo.badgeEn ? (
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    <Sparkles className="h-3 w-3" />
                    {pkg.promo.badgeEn}
                  </span>
                ) : null}
                {visibility.expired ? (
                  <span className="absolute bottom-4 left-4">
                    <Badge variant="dark">Expired / Not Available</Badge>
                  </span>
                ) : null}
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-semibold leading-snug text-foreground">{titleEn}</h3>
                    <p lang="ar" dir="rtl" className="arabic text-right text-base font-semibold text-foreground/70">
                      {titleAr}
                    </p>
                  </div>
                  <span className="price shrink-0 text-xl font-bold text-primary">
                    {displayPrice.from ? <span className="mr-1 text-[11px] font-semibold text-muted">from</span> : null}
                    {formatSAR(displayPrice.price)}
                    {displayPrice.tierMinQty ? <span className="ml-1 text-[11px] font-medium text-muted">buy {displayPrice.tierMinQty}+</span> : null}
                  </span>
                </div>
                {descEn ? <p className="mt-2 line-clamp-2 text-sm leading-6 font-normal text-[#383838] dark:text-[#d9d9d9]">{descEn}</p> : null}
                {(custom?.descAr || pkg.highlight.descAr || pkg.descAr) ? (
                  <p lang="ar" dir="rtl" className="arabic mt-1 line-clamp-2 text-right text-sm leading-6 font-normal text-[#383838] dark:text-[#d9d9d9]">
                    {custom?.descAr || pkg.highlight.descAr || pkg.descAr}
                  </p>
                ) : null}
                {messageEn ? (
                  <p className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-xs font-medium leading-5 text-foreground">
                    {messageEn}
                    {(custom?.messageAr || pkg.highlight.messageAr || pkg.promo.messageAr) ? (
                      <span lang="ar" dir="rtl" className="arabic block text-right">
                        {custom?.messageAr || pkg.highlight.messageAr || pkg.promo.messageAr}
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {freeNames.length || offerText ? (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-5 font-medium text-[#333333] dark:text-[#e2e2e2]">
                    <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{[freeNames.length ? `Free: ${freeNames.join(', ')}` : '', offerText].filter(Boolean).join(' · ')}</span>
                  </p>
                ) : null}
                {scheduleSummary(pkg) ? (
                  <p className="mt-1.5 text-[11px] font-medium text-[#333333] dark:text-[#e2e2e2]">{scheduleSummary(pkg)}</p>
                ) : null}
                <Link
                  to={`/package/${pkg.id}`}
                  className={cn(
                    'mt-4 inline-flex h-11 min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition focus-ring',
                    visibility.orderable
                      ? 'bg-primary text-white hover:bg-primary-hover'
                      : 'border border-border bg-surface text-muted hover:border-primary/30 hover:text-foreground',
                  )}
                >
                  {visibility.orderable ? 'View Package' : visibility.expired ? 'View (Expired)' : 'View Package'}
                  <span lang="ar" dir="rtl" className="arabic text-xs opacity-80">
                    عرض الباقة
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
