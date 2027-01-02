import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarClock, Check, Gift, Minus, Plus } from 'lucide-react'
import { usePublicContent, useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { useToast } from '../../components/ui/toast'
import { Badge } from '../../components/ui/badge'
import { EmptyState } from '../../components/ui/empty-state'
import { FoodImage } from '../../components/ui/food-image'
import { cn, formatSAR } from '../../lib/utils'
import {
  applyGroupQty,
  buildPackageSnapshot,
  calculatePackage,
  groupLimits,
  isFoodSelectable,
  normalizePackage,
  optionalMaxQty,
  packageVisibility,
  repeatLimitFor,
  scheduleSummary,
  validateSelections,
} from '../../lib/packages'
import { usePromotionClock } from '../../lib/usePromotionClock'

export function PackageDetailsPage() {
  const { id } = useParams()
  const content = usePublicContent()
  const { addPackageToCart, cart, openCart, replaceCartLine } = useStore()
  const location = useLocation()
  const editState = location.state?.editLineId ? location.state : null
  const { toast } = useToast()
  const navigate = useNavigate()
  const [selections, setSelections] = useState(
    () => editState?.selections || { groups: {}, optional: {} },
  )
  const [quantity, setQuantity] = useState(() => Math.min(99, Math.max(1, editState?.quantity || 1)))
  const [showErrors, setShowErrors] = useState(false)
  const [highlightGroupId, setHighlightGroupId] = useState(null)
  const groupRefs = useRef({})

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

  const firstIncompleteGroup = pkg?.selectionGroups.find((group) => {
    const total = Object.values(selections.groups[group.id] || {}).reduce((sum, qty) => sum + qty, 0)
    const { min, exact } = groupLimits(group)
    return exact !== null ? total !== exact : total < min
  })

  useEffect(() => {
    if (highlightGroupId && firstIncompleteGroup?.id !== highlightGroupId) {
      setHighlightGroupId(null)
    }
  }, [highlightGroupId, firstIncompleteGroup])

  // Live clock: if the offer ends while this page is open, Add disables
  // immediately with an "Offer ended" warning (Rasel decision 2027-01-02),
  // instead of waiting for a refresh.
  const promotionNow = usePromotionClock(pkg ? [pkg] : [])
  const visibility = pkg ? packageVisibility(pkg, promotionNow) : null
  const wasOrderableRef = useRef(false)
  useEffect(() => {
    if (visibility?.orderable) wasOrderableRef.current = true
  }, [visibility?.orderable])
  // Derived synchronously so an expired-hide package never flashes
  // "Package not found" for a frame before the warning appears.
  const offerEnded = Boolean(wasOrderableRef.current && visibility && !visibility.orderable)
  // Hidden (inactive/paused/expired-hide) packages are not exposed by
  // direct URL either — same state as a missing package. Exception: a
  // package that was orderable when the guest opened it stays on screen
  // (disabled, with the Offer ended warning) when it expires mid-visit.
  if (!pkg || (!visibility.visible && !offerEnded)) {
    return (
      <div className="site-container py-16">
        <EmptyState
          title="Package not found"
          description="This package is not available right now. Please browse the menu for other offers."
          action={
            <Link to="/menu" className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">
              Back to menu
            </Link>
          }
        />
      </div>
    )
  }

  const editLine = editState
    ? cart.find((item) => (item.lineId || item.foodId) === editState.editLineId)
    : null
  const editValid = !editState || Boolean(
    editLine && (editLine.packageId || editLine.packageSnapshot?.packageId) === pkg.id,
  )
  const validation = validateSelections(pkg, selections, foodsById, quantity)
  const calc = calculatePackage(pkg, selections, quantity, foodsById)
  const validity = scheduleSummary(pkg)

  const setGroupQty = (group, foodId, nextQty) => {
    setSelections((prev) => {
      const current = prev.groups[group.id] || {}
      const { max } = groupLimits(group)
      const total = Object.values(current).reduce((sum, qty) => sum + qty, 0)
      let base = current
      // Exact/max groups: tapping + on another item swaps it in instead
      // of forcing the guest to deselect first.
      if (nextQty > (current[foodId] || 0) && total >= max && max > 0 && !current[foodId]) {
        const swapOut = Object.entries(current).find(([, qty]) => qty > 0)
        if (swapOut) {
          base = { ...current }
          if (swapOut[1] <= 1) delete base[swapOut[0]]
          else base[swapOut[0]] = swapOut[1] - 1
        }
      }
      return {
        ...prev,
        groups: { ...prev.groups, [group.id]: applyGroupQty(group, base, foodId, nextQty) },
      }
    })
  }

  const setOptionalQty = (item, nextQty) => {
    setSelections((prev) => {
      const optional = { ...prev.optional }
      const previous = Math.max(0, Math.floor(Number(optional[item.foodId]) || 0))
      const requested = Math.max(0, Math.floor(Number(nextQty) || 0))
      // Decreasing is always allowed, even if already over a lowered max.
      const clamped = requested > previous
        ? Math.min(optionalMaxQty(item), requested)
        : requested
      if (clamped === 0) delete optional[item.foodId]
      else optional[item.foodId] = clamped
      return { ...prev, optional }
    })
  }

  const handleAdd = () => {
    // Re-check at click time, not render time, so a tap in the same
    // second the offer ends can never add an expired package.
    if (!packageVisibility(pkg).orderable) return
    if (!validation.ok) {
      setShowErrors(true)
      if (firstIncompleteGroup) {
        setHighlightGroupId(firstIncompleteGroup.id)
        requestAnimationFrame(() => {
          const el = groupRefs.current[firstIncompleteGroup.id]
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          el?.querySelector('[data-group-heading]')?.focus({ preventScroll: true })
        })
      }
      return
    }
    const line = buildPackageSnapshot(pkg, selections, quantity, foodsById)
    if (!line) return
    if (editState) {
      if (!editValid || !replaceCartLine(editState.editLineId, line)) {
        toast({
          type: 'error',
          title: 'This cart line is no longer there',
          description: 'It may have been removed in another tab. Add the package again to continue.',
        })
        return
      }
      toast({
        type: 'success',
        title: 'Package updated',
        description: `${pkg.nameEn} × ${quantity} · ${formatSAR(line.packageSnapshot.total)}`,
      })
    } else if (addPackageToCart(line)) {
      toast({
        type: 'success',
        title: 'Package added to your order',
        description: `${pkg.nameEn} × ${quantity} · ${formatSAR(line.packageSnapshot.total)}`,
      })
    } else {
      return
    }
    // Same pattern as the floating cart: phones go to the cart page,
    // tablet/desktop open the drawer over the menu.
    if (window.matchMedia('(max-width: 767px)').matches) {
      navigate('/cart')
    } else {
      openCart()
      navigate('/menu')
    }
  }

  const addLabel = !visibility.orderable
    ? offerEnded
      ? 'Offer Ended'
      : visibility.expired
        ? 'Expired / Not Available'
        : 'Not Available Now'
    : editState
      ? 'Update Package'
      : 'Add to Order'

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-8 md:py-12">
          <Link to="/menu" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-primary focus-ring">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to menu
          </Link>
          <div className="mt-5 grid gap-8 lg:grid-cols-2">
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
              <FoodImage src={pkg.image} sizes="(max-width: 1023px) 100vw, 50vw" alt={pkg.nameEn} className="aspect-[4/3] h-full w-full object-cover" iconClassName="h-12 w-12" />
              {pkg.promo.badgeEn ? (
                <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {pkg.promo.badgeEn}
                  {pkg.promo.badgeAr ? (
                    <span lang="ar" dir="rtl" className="arabic ml-1.5 normal-case tracking-normal">
                      {pkg.promo.badgeAr}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </div>
            <div>
              <p className="eyebrow">Package</p>
              <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-foreground">{pkg.nameEn}</h1>
              <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-2xl font-semibold text-foreground/70">{pkg.nameAr}</p>
              {pkg.descEn ? <p className="mt-4 text-sm leading-7 font-normal text-[#383838] dark:text-[#d9d9d9]">{pkg.descEn}</p> : null}
              {pkg.descAr ? <p lang="ar" dir="rtl" className="arabic mt-2 text-right text-sm leading-7 font-normal text-[#383838] dark:text-[#d9d9d9]">{pkg.descAr}</p> : null}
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
                  {pkg.promo.messageAr ? <span lang="ar" dir="rtl" className="arabic block text-right">{pkg.promo.messageAr}</span> : null}
                </p>
              ) : null}
              {validity ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" /> {validity}
                </p>
              ) : null}
              {editState && !editValid ? (
                <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  This cart line is no longer in your cart, so it cannot be updated. Add the package again instead.
                </p>
              ) : null}
              {offerEnded && !visibility.orderable ? (
                <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  Offer ended — this promotion is no longer available, so it cannot be added to your order.
                  <span lang="ar" dir="rtl" className="arabic block text-right font-medium">
                    انتهى العرض — لم يعد هذا العرض متاحاً.
                  </span>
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
              <p lang="ar" dir="rtl" className="arabic text-right text-base text-muted">الأصناف المشمولة</p>
              <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {calc.fixedLines.map((line) => (
                  <li key={line.foodId} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-foreground">
                      {line.nameEn}
                      {!isFoodSelectable(foodsById[line.foodId]) ? (
                        <span className="ml-2 text-[11px] font-semibold text-muted">Currently unavailable</span>
                      ) : null}
                    </span>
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
            const incomplete = firstIncompleteGroup?.id === group.id
            return (
              <div
                key={group.id}
                ref={(el) => {
                  groupRefs.current[group.id] = el
                }}
                className={cn(
                  'scroll-mt-40 rounded-3xl transition',
                  showErrors && highlightGroupId === group.id &&
                    'outline outline-2 outline-offset-4 outline-red-400 dark:outline-red-500',
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 data-group-heading tabIndex={-1} className="font-display text-2xl font-semibold outline-none">
                    {group.nameEn}
                  </h2>
                  <span className="text-xs font-semibold text-muted">
                    {exact !== null ? `Choose exactly ${exact}` : `Choose ${min}–${max === Infinity ? '∞' : max}`}
                    {group.allowRepeat ? ` · repeats allowed${group.repeatLimit ? ` (max ${group.repeatLimit} each)` : ''}` : ' · no repeats'}
                    {' · '}{total} selected
                  </span>
                </div>
                {group.nameAr ? (
                  <p lang="ar" dir="rtl" className="arabic text-right text-base text-muted">
                    {group.nameAr}
                  </p>
                ) : null}
                {showErrors && incomplete ? (
                  <p role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    {exact !== null
                      ? `Please choose exactly ${exact} (${total} selected so far).`
                      : `Please choose at least ${min} (${total} selected so far).`}{' '}
                    <span lang="ar" dir="rtl" className="arabic">
                      يرجى إكمال الاختيار في هذا القسم.
                    </span>
                  </p>
                ) : null}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(group.items || []).map((item) => {
                    const food = foodsById[item.foodId]
                    const count = chosen[item.foodId] || 0
                    // Deleted items only show if already selected, so the
                    // guest can remove them; unavailable items show disabled.
                    if (!food && !count) return null
                    const selectable = isFoodSelectable(food)
                    const nameEn = food?.nameEn || 'Item no longer available'
                    return (
                      <div
                        key={item.id || item.foodId}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border bg-card p-3 transition',
                          count ? 'border-primary/50 shadow-soft' : 'border-border',
                          !selectable && 'opacity-70',
                        )}
                      >
                        <FoodImage src={food?.image} sizes="56px" alt={nameEn} className="h-14 w-14 shrink-0 rounded-xl object-cover" iconClassName="h-6 w-6" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">{nameEn}</p>
                          {food?.nameAr ? (
                            <p lang="ar" dir="rtl" className="arabic truncate text-right text-xs text-muted">{food.nameAr}</p>
                          ) : null}
                          {!selectable ? (
                            <p className="mt-0.5 text-[11px] font-semibold text-muted">
                              Currently unavailable{count ? ' — please remove it' : ''}
                            </p>
                          ) : Number(item.extraCharge) > 0 ? (
                            <p className="price mt-0.5 text-xs font-semibold text-primary">+{formatSAR(item.extraCharge)}</p>
                          ) : (
                            <p className="mt-0.5 text-[11px] text-muted">Included</p>
                          )}
                        </div>
                        <QtyStepper
                          value={count}
                          label={nameEn}
                          disabled={!visibility.orderable}
                          increaseDisabled={!selectable}
                          max={count === 0 && total >= max && max > 0
                            ? 1
                            : Math.min(repeatLimitFor(group), count + Math.max(0, max - total))}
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
                  const count = selections.optional[item.foodId] || 0
                  if (!food && !count) return null
                  const selectable = isFoodSelectable(food)
                  const nameEn = food?.nameEn || 'Item no longer available'
                  return (
                    <div key={item.id || item.foodId} className={cn('flex items-center gap-3 rounded-2xl border border-border bg-card p-3', !selectable && 'opacity-70')}>
                      <FoodImage src={food?.image} sizes="56px" alt={nameEn} className="h-14 w-14 shrink-0 rounded-xl object-cover" iconClassName="h-6 w-6" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{nameEn}</p>
                        {food?.nameAr ? (
                          <p lang="ar" dir="rtl" className="arabic truncate text-right text-xs text-muted">
                            {food.nameAr}
                          </p>
                        ) : null}
                        {!selectable ? (
                          <p className="mt-0.5 text-[11px] font-semibold text-muted">
                            Currently unavailable{count ? ' — please remove it' : ''}
                          </p>
                        ) : (
                          <p className="price mt-0.5 text-xs font-semibold text-primary">+{formatSAR(item.extraCharge)}</p>
                        )}
                      </div>
                      <QtyStepper
                        value={count}
                        label={nameEn}
                        disabled={!visibility.orderable}
                        increaseDisabled={!selectable}
                        max={Math.max(count, optionalMaxQty(item))}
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
                    {foodsById[item.foodId]?.nameEn || 'Item no longer available'} × {item.qty}
                    {!isFoodSelectable(foodsById[item.foodId]) ? ' (currently unavailable)' : ''}
                    {item.minQty > 1 ? ` — free when you order ${item.minQty}+ packages` : ''}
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
                        {offer.repeatMode === 'once' ? ' (once per order)' : ` (every ${offer.minQty} packages)`}
                        {offer.maxRedemptions ? ` · max ${offer.maxRedemptions} time${offer.maxRedemptions === 1 ? '' : 's'}` : ''}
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
            <QtyStepper value={quantity} label="package quantity" min={1} max={99} disabled={!visibility.orderable} onChange={(next) => setQuantity(Math.min(99, Math.max(1, next)))} />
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
              'mt-5 hidden h-12 w-full items-center justify-center rounded-xl text-sm font-semibold transition focus-ring lg:flex',
              visibility.orderable
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'cursor-not-allowed bg-surface text-muted',
            )}
          >
            {addLabel}
          </button>
          {!validation.ok && visibility.orderable ? (
            <p className="mt-2 text-center text-[11px] text-muted">Complete your selections to add this package.</p>
          ) : null}
        </aside>
      </section>

      {/* Mobile sticky price/Add bar: always in thumb reach, with the
          first problem shown right above it instead of off-screen. */}
      <div aria-hidden="true" className="h-[calc(6.5rem+env(safe-area-inset-bottom))] lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        {offerEnded && !visibility.orderable ? (
          <p role="alert" className="mb-2 text-[13px] font-semibold leading-5 text-red-700 dark:text-red-300">
            Offer ended — this promotion is no longer available.
          </p>
        ) : showErrors && !validation.ok ? (
          <p role="alert" className="mb-2 text-[13px] font-medium leading-5 text-red-700 dark:text-red-300">
            {validation.errors[0]}
          </p>
        ) : null}
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted">
              Total · {quantity} × package
            </p>
            <p className="price text-xl font-bold leading-tight text-primary">{formatSAR(calc.total)}</p>
          </div>
          <button
            type="button"
            disabled={!visibility.orderable}
            onClick={handleAdd}
            className={cn(
              'flex h-12 min-h-12 flex-1 items-center justify-center rounded-xl text-sm font-semibold transition focus-ring',
              visibility.orderable
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'cursor-not-allowed bg-surface text-muted',
            )}
          >
            {addLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

function QtyStepper({ value, onChange, label, min = 0, max = Infinity, disabled = false, increaseDisabled = false }) {
  const atMax = value >= max
  const btn =
    'flex h-11 w-11 items-center justify-center text-muted transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 focus-ring'
  return (
    <div className="shrink-0">
      <div className="inline-flex items-center rounded-xl border border-border bg-card">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= min}
          onClick={() => onChange(value - 1)}
          className={btn}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={disabled || increaseDisabled || atMax}
          title={atMax && Number.isFinite(max) ? 'Maximum reached' : undefined}
          onClick={() => onChange(value + 1)}
          className={btn}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {atMax && !increaseDisabled && Number.isFinite(max) && value > 0 ? (
        <p role="status" className="mt-1 text-center text-[11px] font-medium text-muted">
          Maximum reached
        </p>
      ) : null}
    </div>
  )
}
