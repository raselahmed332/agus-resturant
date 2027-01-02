import { Badge } from '../../components/ui/badge'
import { packageSnapshotDisplayLines } from '../../lib/orderPresentation'

export function BranchBadge({ branch }) {
  return (
    <Badge variant="primary" className="gap-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      {branch?.nameEn || 'AGUS Restaurant'}
      {branch?.nameAr ? (
        <span lang="ar" dir="rtl" className="arabic">
          {branch.nameAr}
        </span>
      ) : null}
    </Badge>
  )
}

export function OrderCode({ order }) {
  if (!order?.code) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold tracking-wide text-primary">
      Order {order.code}
      <span lang="ar" dir="rtl" className="arabic font-semibold">
        رقم الطلب
      </span>
    </span>
  )
}

export function OrderNote({ order, compact = false }) {
  if (!order?.note) return null
  return (
    <div className={`${compact ? 'mt-2 px-3 py-2' : 'mt-4 px-4 py-3'} rounded-2xl border border-border bg-surface text-left`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#383838] dark:text-[#d9d9d9]">
        Note for the waiter{' '}
        <span lang="ar" dir="rtl" className="arabic normal-case tracking-normal">
          ملاحظة للنادل
        </span>
      </p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm leading-6 text-foreground">{order.note}</p>
    </div>
  )
}

export function PackageSnapshotDetails({ item }) {
  const snapshot = item?.packageSnapshot
  if (!snapshot) return null
  // Quantities are totals for the whole line (per-package selections are
  // multiplied by the ordered quantity) so the kitchen never has to
  // multiply mentally; free items were already totalled in the snapshot.
  const lines = packageSnapshotDisplayLines(item)
  const packages = Math.max(1, Math.floor(Number(item?.qty) || 1))
  return (
    <div className="mt-2 rounded-xl bg-surface px-3 py-2.5 text-[13px] leading-6 text-[#383838] dark:text-[#d9d9d9] sm:text-sm">
      <p className="font-semibold text-foreground">
        Package selection
        {packages > 1 ? (
          <span className="font-medium text-[#383838] dark:text-[#d9d9d9]">
            {' '}· totals for {packages} packages
          </span>
        ) : null}
      </p>
      {lines.map((line, index) => (
        <div
          key={`${line.foodId}-${index}`}
          className="flex items-baseline justify-between gap-3"
        >
          <span className="min-w-0">
            <span className="font-medium text-foreground">{line.label}:</span>{' '}
            {line.nameEn} <span className="font-semibold text-foreground">× {line.totalQty}</span>
            {line.extraCharge ? (
              <span className="whitespace-nowrap"> (+SAR {line.extraCharge} each)</span>
            ) : null}
          </span>
          {line.nameAr ? (
            <span lang="ar" dir="rtl" className="arabic shrink-0 text-right">
              {line.nameAr}
            </span>
          ) : null}
        </div>
      ))}
      {(snapshot.appliedOffers || []).map((offer) => (
        <p key={offer.id} className="font-medium text-emerald-700 dark:text-emerald-400">
          Offer applied: {offer.messageEn || `Buy ${offer.minQty}`}
        </p>
      ))}
      {snapshot.promoMessageEn ? <p>{snapshot.promoMessageEn}</p> : null}
      {snapshot.promoMessageAr ? (
        <p lang="ar" dir="rtl" className="arabic text-right">
          {snapshot.promoMessageAr}
        </p>
      ) : null}
    </div>
  )
}

// Prominent table number for the waiter screen; renders nothing for orders
// confirmed without one (including orders stored before this field existed).
export function OrderTableNumber({ order, compact = false }) {
  const tableNumber = String(order?.tableNumber || '').trim()
  if (!tableNumber) return null
  return (
    <div className={`${compact ? 'mt-2 px-3 py-1.5' : 'mt-4 px-4 py-3'} flex items-center justify-center gap-3 rounded-2xl bg-primary-soft`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
        Table
      </span>
      <span className={`font-display ${compact ? 'text-2xl' : 'text-3xl'} font-bold leading-none text-primary`}>
        {tableNumber}
      </span>
      <span lang="ar" dir="rtl" className="arabic text-sm font-semibold text-primary/80">طاولة</span>
    </div>
  )
}
