import { Link } from 'react-router-dom'
import { ArrowRight, Gift, Sparkles } from 'lucide-react'
import { FoodImage } from '../ui/food-image'
import { Badge } from '../ui/badge'
import { cn, formatSAR } from '../../lib/utils'
import {
  highlightedPackages,
  normalizePackage,
  packageVisibility,
  scheduleSummary,
} from '../../lib/packages'

// Promotion Highlights (Fixing List #4 Part F): a presentation area separate
// from Package Cards and menu sections, fed by the same package data.
// place: 'home' | 'menu' — visibility is controlled independently per place.
export function PromotionHighlights({ packages, foodsById = {}, place = 'home', className }) {
  const highlights = highlightedPackages(packages, place)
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
          <p className="arabic mt-1 text-right text-xl font-semibold text-foreground/70" dir="rtl">
            أبرز العروض
          </p>
        </div>
      </div>

      <div
        className={cn(
          layout === 'grid'
            ? 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3'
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
          const visibility = packageVisibility(pkg)
          const freeNames = (pkg.freeItems || [])
            .map((item) => foodsById[item.foodId]?.nameEn)
            .filter(Boolean)
          const offerText = (pkg.quantityOffers || [])
            .map((offer) => offer.messageEn)
            .filter(Boolean)
            .join(' · ')

          return (
            <article
              key={pkg.id}
              className={cn(
                'relative overflow-hidden rounded-3xl border border-primary/25 bg-card shadow-soft',
                layout === 'slider' && 'w-[86%] shrink-0 snap-start sm:w-[480px]',
              )}
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-surface">
                <FoodImage src={image} alt={titleEn} className="h-full w-full object-cover" iconClassName="h-10 w-10" />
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
                    <p className="arabic text-right text-base font-semibold text-foreground/70" dir="rtl">
                      {titleAr}
                    </p>
                  </div>
                  <span className="price shrink-0 text-xl font-bold text-primary">{formatSAR(pkg.price)}</span>
                </div>
                {descEn ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{descEn}</p> : null}
                {messageEn ? (
                  <p className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-xs font-medium leading-5 text-foreground">
                    {messageEn}
                  </p>
                ) : null}
                {freeNames.length || offerText ? (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-5 text-muted">
                    <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{[freeNames.length ? `Free: ${freeNames.join(', ')}` : '', offerText].filter(Boolean).join(' · ')}</span>
                  </p>
                ) : null}
                {scheduleSummary(pkg) ? (
                  <p className="mt-1.5 text-[11px] text-muted">{scheduleSummary(pkg)}</p>
                ) : null}
                <Link
                  to={`/package/${pkg.id}`}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover focus-ring"
                >
                  View Package &amp; Select Items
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
