import { Link } from 'react-router-dom'
import { CalendarClock, Gift, Layers, Sparkles } from 'lucide-react'
import { Badge } from '../ui/badge'
import { FoodImage } from '../ui/food-image'
import { cn, formatSAR } from '../../lib/utils'
import {
  normalizePackage,
  packageDisplayPrice,
  packageVisibility,
  scheduleSummary,
} from '../../lib/packages'
import { usePromotionClock } from '../../lib/usePromotionClock'

function foodNames(items, foodsById, { qty = false } = {}) {
  return (items || [])
    .map((item) => {
      const name = foodsById?.[item.foodId]?.nameEn
      if (!name) return null
      const count = qty ? `${item.qty || 1}× ` : ''
      const condition = item.minQty > 1 ? ` (order ${item.minQty}+)` : item.conditionEn ? ` (${item.conditionEn})` : ''
      return `${count}${name}${condition}`
    })
    .filter(Boolean)
}

// Dedicated Promotion / Package Card (Fixing List #4 Part D). Normal food
// cards are not reused: this card shows package conditions, free items and
// quantity offers, hiding every section the admin did not configure.
export function PackageCard({ pkg: rawPkg, foodsById = {}, className }) {
  const now = usePromotionClock(rawPkg ? [rawPkg] : [])
  const pkg = normalizePackage(rawPkg)
  if (!pkg) return null
  const visibility = packageVisibility(pkg, now)
  if (!visibility.visible) return null
  const display = pkg.cardDisplay
  const validity = scheduleSummary(pkg)
  const included = pkg.fixedItemsEnabled ? foodNames(pkg.fixedItems, foodsById, { qty: true }) : []
  const freeNames = foodNames(pkg.freeItems, foodsById, { qty: true })
  const displayPrice = packageDisplayPrice(pkg)

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift',
        className,
      )}
    >
      {display.image ? (
        <div className="relative aspect-[4/3] overflow-hidden bg-surface">
          <FoodImage
            src={pkg.image}
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            alt={pkg.nameEn}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            iconClassName="h-10 w-10"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          {display.badge && pkg.promo.badgeEn ? (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              <Sparkles className="h-3 w-3" />
              {pkg.promo.badgeEn}
              {pkg.promo.badgeAr ? (
                <span lang="ar" dir="rtl" className="arabic normal-case tracking-normal">
                  {pkg.promo.badgeAr}
                </span>
              ) : null}
            </span>
          ) : null}
          {!visibility.orderable ? (
            <span className="absolute bottom-3 left-3">
              <Badge variant="dark" className="backdrop-blur">
                {visibility.expired ? 'Expired / Not Available' : 'Not Available Now'}
              </Badge>
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3">
          <h3 className="text-pretty font-sans text-[18px] font-semibold leading-[1.3] text-foreground">{pkg.nameEn}</h3>
          <h3 lang="ar" dir="rtl" className="arabic text-pretty text-right text-[19px] font-semibold leading-[1.3] text-foreground">
            {pkg.nameAr}
          </h3>
        </div>

        {display.description && (pkg.descEn || pkg.descAr) ? (
          <div className="mt-2 grid grid-cols-2 gap-3">
            <p className="line-clamp-3 text-sm leading-[21px] font-normal text-[#383838] dark:text-[#d9d9d9]">{pkg.descEn}</p>
            <p lang="ar" dir="rtl" className="arabic line-clamp-3 text-right text-sm leading-[21px] font-normal text-[#383838] dark:text-[#d9d9d9]">
              {pkg.descAr}
            </p>
          </div>
        ) : null}

        {display.message && pkg.promo.showOnCard && pkg.promo.messageEn ? (
          <p className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-xs font-medium leading-5 text-foreground">
            {pkg.promo.messageEn}
            {pkg.promo.messageAr ? (
              <span lang="ar" dir="rtl" className="arabic block text-right">{pkg.promo.messageAr}</span>
            ) : null}
          </p>
        ) : null}

        <ul className="mb-4 mt-3 space-y-1.5 text-xs leading-5 font-medium text-[#333333] dark:text-[#e2e2e2]">
          {display.included && included.length ? (
            <li className="flex gap-1.5">
              <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Includes: {included.join(', ')}</span>
            </li>
          ) : null}
          {display.selection && pkg.selectionGroups.length ? (
            <li className="flex gap-1.5">
              <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                {pkg.selectionGroups
                  .map((group) => {
                    if (!group.nameEn) return null
                    const exact = group.exact !== null && group.exact !== undefined && group.exact !== '' ? Number(group.exact) : null
                    const limit = exact !== null ? `choose exactly ${exact}` : `choose ${group.min || 0}–${group.max ?? '∞'}`
                    return `${group.nameEn} (${limit})`
                  })
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ) : null}
          {display.freeItems && freeNames.length ? (
            <li className="flex gap-1.5">
              <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Free: {freeNames.join(', ')}</span>
            </li>
          ) : null}
          {display.quantityOffers && pkg.quantityOffers.length ? (
            <li className="flex gap-1.5">
              <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                {pkg.quantityOffers
                  .map((offer) => {
                    const free = foodNames(offer.freeItems, foodsById, { qty: true }).join(', ')
                    const base = offer.messageEn || `Buy ${offer.minQty}${free ? `, free ${free}` : ' for a free item'}`
                    return `${base}${offer.repeatMode === 'once' ? ' (once per order)' : ` (every ${offer.minQty})`}`
                  })
                  .join(' · ')}
              </span>
            </li>
          ) : null}
          {display.validity && validity ? (
            <li className="flex gap-1.5">
              <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{validity}</span>
            </li>
          ) : null}
        </ul>

        <div className="mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-border/70 pt-4">
          {display.price ? (
            <span className="price inline-flex min-h-11 items-center text-[22px] font-bold leading-none text-primary">
              {displayPrice.from ? <span className="mr-1 text-xs font-semibold text-muted">from</span> : null}
              {formatSAR(displayPrice.price)}
              {displayPrice.tierMinQty ? <span className="ml-1 text-[11px] font-medium text-muted">each · buy {displayPrice.tierMinQty}+</span> : null}
            </span>
          ) : (
            <span />
          )}
          <Link
            to={`/package/${pkg.id}`}
            className={cn(
              'inline-flex h-11 min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition focus-ring',
              visibility.orderable
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'border border-border bg-surface text-muted hover:border-primary/30 hover:text-foreground',
            )}
          >
            View Package
            <span lang="ar" dir="rtl" className="arabic text-xs opacity-80">عرض الباقة</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
