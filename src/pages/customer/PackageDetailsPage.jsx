import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarClock, Check, Gift, Minus, Plus } from 'lucide-react'
import { usePublicContent, useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { useToast } from '../../components/ui/toast'
import { Badge } from '../../components/ui/badge'
import { EmptyState } from '../../components/ui/empty-state'
import { FoodImage } from '../../components/ui/food-image'
import { cn, formatSAR } from '../../lib/utils'
import {
  buildPackageSnapshot,
  calculatePackage,
  groupLimits,
  normalizePackage,
  packageVisibility,
  scheduleSummary,
  validateSelections,
} from '../../lib/packages'

export function PackageDetailsPage() {
  const { id } = useParams()
  const content = usePublicContent()
  const { addPackageToCart, openCart } = useStore()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [selections, setSelections] = useState({ groups: {}, optional: {} })
  const [quantity, setQuantity] = useState(1)
  const [showErrors, setShowErrors] = useState(false)

  const pkg = useMemo(
    () => normalizePackage((content.packages || []).find((item) => item.id === id)),
    [content.packages, id],
  )
  const foodsById = useMemo(
    () => Object.fromEntries((content.foods || []).map((food) => [food.id, food])),
    [content.foods],
  )
  usePageMeta(
    pkg ? `${pkg.nameEn} — AGUS Restaurant` : 'Package — AGUS Restaurant',
    pkg?.descEn || 'AGUS package details and item selection.',
  )

  if (!pkg) {
    return (
      <div className="site-container py-16">
        <EmptyState
          title="Package not found"
          description="This package may have been removed or is not published yet."
          action={
            <Link to="/menu" className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">
              Back to menu
            </Link>
          }
        />
      </div>
    )
  }

  const visibility = packageVisibility(pkg)
  const validation = validateSelections(pkg, selections)
  const calc = calculatePackage(pkg, selections, quantity, foodsById)
  const validity = scheduleSummary(pkg)

  const setGroupQty = (group, foodId, nextQty) => {
    setSelections((prev) => {
      const groupSelections = { ...(prev.groups[group.id] || {}) }
      const repeatLimit = group.allowRepeat ? (group.repeatLimit || Infinity) : 1
      const clamped = Math.max(0, Math.min(Number(repeatLimit) || Infinity, nextQty))
      if (clamped === 0) delete groupSelections[foodId]
      else groupSelections[foodId] = clamped
      // Enforce the group maximum while selecting.
      const { max } = groupLimits(group)
      const total = Object.values(groupSelections).reduce((sum, qty) => sum + qty, 0)
      if (total > max) return prev
      return { ...prev, groups: { ...prev.groups, [group.id]: groupSelections } }
    })
  }

  const setOptionalQty = (item, nextQty) => {
    setSelections((prev) => {
      const optional = { ...prev.optional }
      const clamped = Math.max(0, Math.min(item.maxQty || Infinity, nextQty))
      if (clamped === 0) delete optional[item.foodId]
      else optional[item.foodId] = clamped
      return { ...prev, optional }
    })
  }

  const handleAdd = () => {
    if (!visibility.orderable) return
    if (!validation.ok) {
      setShowErrors(true)
      return
    }
    const line = buildPackageSnapshot(pkg, selections, quantity, foodsById)
    if (line && addPackageToCart(line)) {
      toast({
        type: 'success',
        title: 'Package added to your order',
        description: `${pkg.nameEn} × ${quantity} · ${formatSAR(line.packageSnapshot.total)}`,
      })
      openCart()
      navigate('/menu')
    }
  }

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-8 md:py-12">
          <Link to="/menu" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to menu
          </Link>
          <div className="mt-5 grid gap-8 lg:grid-cols-2">
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
              <FoodImage src={pkg.image} alt={pkg.nameEn} className="aspect-[4/3] h-full w-full object-cover" iconClassName="h-12 w-12" />
              {pkg.promo.badgeEn ? (
                <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {pkg.promo.badgeEn}
                </span>
              ) : null}
            </div>
            <div>
              <p className="eyebrow">Package</p>
              <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-foreground">{pkg.nameEn}</h1>
              <p className="arabic mt-1 text-right text-2xl font-semibold text-foreground/70" dir="rtl">{pkg.nameAr}</p>
              {pkg.descEn ? <p className="mt-4 text-sm leading-7 text-muted">{pkg.descEn}</p> : null}
              {pkg.descAr ? <p className="arabic mt-2 text-right text-sm leading-7 text-muted" dir="rtl">{pkg.descAr}</p> : null}
              <p className="price mt-5 text-3xl font-bold text-primary">{formatSAR(pkg.price)}</p>
              {pkg.pricingMode === 'quantity' && pkg.quantityTiers.length ? (
                <ul className="mt-2 space-y-1 text-xs text-muted">
                  {pkg.quantityTiers.map((tier) => (
                    <li key={tier.id}>Buy {tier.minQty}+ · {formatSAR(tier.unitPrice)} each</li>
                  ))}
                </ul>
              ) : null}
              {pkg.promo.showOnDetails && pkg.promo.messageEn ? (
                <p className="mt-4 rounded-xl bg-primary-soft px-4 py-3 text-sm font-medium leading-6 text-foreground">
                  {pkg.promo.messageEn}
                  {pkg.promo.messageAr ? <span className="arabic block text-right" dir="rtl">{pkg.promo.messageAr}</span> : null}
                </p>
              ) : null}
              {validity ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" /> {validity}
                </p>
              ) : null}
              {!visibility.orderable ? (
                <p className="mt-3">
                  <Badge variant="dark">{visibility.expired ? 'Expired / Not Available' : 'Not Available Now'}</Badge>
                  <span className="ml-2 text-xs text-muted">{visibility.reason}. You can review the package, but it cannot be ordered now.</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="site-container grid gap-8 py-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {pkg.fixedItemsEnabled && pkg.fixedItems.length ? (
            <div>
              <h2 className="font-display text-2xl font-semibold">Included Items</h2>
              <p className="arabic text-right text-base text-muted" dir="rtl">الأصناف المشمولة</p>
              <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {calc.fixedLines.map((line) => (
                  <li key={line.foodId} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-foreground">{line.nameEn}</span>
                    <span className="text-muted">× {line.qty}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {pkg.selectionGroups.map((group) => {
            const chosen = selections.groups[group.id] || {}
            const total = Object.values(chosen).reduce((sum, qty) => sum + qty, 0)
            const { min, max, exact } = groupLimits(group)
            return (
              <div key={group.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold">{group.nameEn}</h2>
                  <span className="text-xs font-semibold text-muted">
                    {exact !== null ? `Choose exactly ${exact}` : `Choose ${min}–${max === Infinity ? '∞' : max}`}
                    {group.allowRepeat ? ` · repeats allowed${group.repeatLimit ? ` (max ${group.repeatLimit} each)` : ''}` : ' · no repeats'}
                    {' · '}{total} selected
                  </span>
                </div>
                {group.nameAr ? <p className="arabic text-right text-base text-muted" dir="rtl">{group.nameAr}</p> : null}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(group.items || []).map((item) => {
                    const food = foodsById[item.foodId]
                    if (!food) return null
                    const count = chosen[item.foodId] || 0
                    return (
                      <div
                        key={item.id || item.foodId}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border bg-card p-3 transition',
                          count ? 'border-primary/50 shadow-soft' : 'border-border',
                        )}
                      >
                        <FoodImage src={food.image} alt={food.nameEn} className="h-14 w-14 shrink-0 rounded-xl object-cover" iconClassName="h-6 w-6" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">{food.nameEn}</p>
                          <p className="arabic truncate text-right text-xs text-muted" dir="rtl">{food.nameAr}</p>
                          {Number(item.extraCharge) > 0 ? (
                            <p className="price mt-0.5 text-xs font-semibold text-primary">+{formatSAR(item.extraCharge)}</p>
                          ) : (
                            <p className="mt-0.5 text-[11px] text-muted">Included</p>
                          )}
                        </div>
                        <QtyStepper
                          value={count}
                          label={food.nameEn}
                          onChange={(next) => setGroupQty(group, item.foodId, next)}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}

          {pkg.optionalItems.length ? (
            <div>
              <h2 className="font-display text-2xl font-semibold">Optional Items</h2>
              <p className="text-xs text-muted">Add extras, or skip them entirely.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {pkg.optionalItems.map((item) => {
                  const food = foodsById[item.foodId]
                  if (!food) return null
                  return (
                    <div key={item.id || item.foodId} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
                      <FoodImage src={food.image} alt={food.nameEn} className="h-14 w-14 shrink-0 rounded-xl object-cover" iconClassName="h-6 w-6" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{food.nameEn}</p>
                        <p className="price mt-0.5 text-xs font-semibold text-primary">+{formatSAR(item.extraCharge)}</p>
                      </div>
                      <QtyStepper
                        value={selections.optional[item.foodId] || 0}
                        label={food.nameEn}
                        onChange={(next) => setOptionalQty(item, next)}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          {pkg.freeItems.length ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
                <Gift className="h-5 w-5 text-emerald-600" /> Free Items
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {pkg.freeItems.map((item) => (
                  <li key={item.id || item.foodId}>
                    {foodsById[item.foodId]?.nameEn || item.foodId} × {item.qty}
                    {item.conditionEn ? ` — ${item.conditionEn}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {pkg.quantityOffers.length ? (
            <div className="rounded-2xl border border-primary/25 bg-primary-soft p-4">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
                <Gift className="h-5 w-5 text-primary" /> Quantity Offers
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm text-muted">
                {pkg.quantityOffers.map((offer) => {
                  const applied = calc.appliedOffers.some((item) => item.id === offer.id)
                  return (
                    <li key={offer.id} className="flex items-start gap-2">
                      {applied ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <span className="mt-0.5 h-4 w-4 shrink-0" />}
                      <span>
                        Buy {offer.minQty}: {offer.messageEn || 'free items included'}
                        {applied ? <span className="font-semibold text-emerald-600"> · Applied</span> : null}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-2 text-[11px] text-muted">
                {pkg.offerRule === 'tier'
                  ? 'Only the highest matching quantity offer applies.'
                  : 'Quantity offers stack together.'}
              </p>
            </div>
          ) : null}
        </div>

        <aside className="h-fit rounded-3xl border border-border bg-card p-5 shadow-soft lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-semibold">Your Package</h2>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm text-muted">Quantity</span>
            <QtyStepper value={quantity} label="package quantity" min={1} onChange={(next) => setQuantity(Math.max(1, next))} />
          </div>
          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Package price</dt><dd className="price font-semibold">{formatSAR(calc.baseUnitPrice)}</dd></div>
            {calc.extraPerPackage > 0 ? (
              <div className="flex justify-between"><dt className="text-muted">Extra charges</dt><dd className="price font-semibold">+{formatSAR(calc.extraPerPackage)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt className="text-muted">Per package</dt><dd className="price font-semibold">{formatSAR(calc.unitPrice)}</dd></div>
            <div className="flex justify-between border-t border-border pt-3 text-base">
              <dt className="font-semibold">Final price</dt>
              <dd className="price text-xl font-bold text-primary">{formatSAR(calc.total)}</dd>
            </div>
          </dl>

          {calc.freeLines.length ? (
            <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <p className="font-semibold">Free items applied</p>
              {calc.freeLines.map((line, index) => (
                <p key={`${line.foodId}-${index}`}>{line.nameEn} × {line.qty}</p>
              ))}
            </div>
          ) : null}

          {showErrors && !validation.ok ? (
            <ul className="mt-4 space-y-1 rounded-xl bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">
              {validation.errors.map((error) => <li key={error}>{error}</li>)}
            </ul>
          ) : null}

          <button
            type="button"
            disabled={!visibility.orderable}
            onClick={handleAdd}
            className={cn(
              'mt-5 flex h-12 w-full items-center justify-center rounded-xl text-sm font-semibold transition focus-ring',
              visibility.orderable
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'cursor-not-allowed bg-surface text-muted',
            )}
          >
            {visibility.orderable ? 'Add to Order' : visibility.expired ? 'Expired / Not Available' : 'Not Available Now'}
          </button>
          {!validation.ok && visibility.orderable ? (
            <p className="mt-2 text-center text-[11px] text-muted">Complete your selections to add this package.</p>
          ) : null}
        </aside>
      </section>
    </div>
  )
}

function QtyStepper({ value, onChange, label, min = 0 }) {
  return (
    <div className="inline-flex shrink-0 items-center rounded-xl border border-border bg-card">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="flex h-10 w-9 items-center justify-center text-muted transition hover:text-primary disabled:opacity-40 focus-ring"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(value + 1)}
        className="flex h-10 w-9 items-center justify-center text-muted transition hover:text-primary focus-ring"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
