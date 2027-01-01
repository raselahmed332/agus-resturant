import { Badge } from '../../components/ui/badge'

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

export function OrderNote({ order }) {
  if (!order?.note) return null
  return (
    <div className="mt-4 rounded-2xl border border-border bg-surface px-4 py-3 text-left">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
        Note for the waiter{' '}
        <span lang="ar" dir="rtl" className="arabic normal-case tracking-normal">
          ملاحظة للنادل
        </span>
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground">{order.note}</p>
    </div>
  )
}

export function PackageSnapshotDetails({ item }) {
  const snapshot = item?.packageSnapshot
  if (!snapshot) return null
  const lines = [
    ...(snapshot.fixedItems || []).map((line) => ({ ...line, label: 'Included' })),
    ...(snapshot.selectedItems || []).map((line) => ({ ...line, label: line.groupNameEn || 'Selected' })),
    ...(snapshot.optionalItems || []).map((line) => ({ ...line, label: 'Optional' })),
    ...(snapshot.freeItems || []).map((line) => ({ ...line, label: 'Free' })),
  ]
  return (
    <div className="mt-2 rounded-xl bg-surface px-3 py-2.5 text-[11px] leading-5 text-muted">
      <p className="font-semibold text-foreground">Package selection</p>
      {lines.map((line, index) => (
        <p key={`${line.foodId}-${index}`}>
          {line.label}: {line.nameEn} × {line.qty}
          {line.extraCharge ? ` (+SAR ${line.extraCharge})` : ''}
          {line.nameAr ? (
            <span lang="ar" dir="rtl" className="arabic float-right">
              {line.nameAr}
            </span>
          ) : null}
        </p>
      ))}
      {(snapshot.appliedOffers || []).map((offer) => (
        <p key={offer.id} className="font-medium text-emerald-600 dark:text-emerald-400">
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
export function OrderTableNumber({ order }) {
  const tableNumber = String(order?.tableNumber || '').trim()
  if (!tableNumber) return null
  return (
    <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl bg-primary-soft px-4 py-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
        Table
      </span>
      <span className="font-display text-3xl font-bold leading-none text-primary">
        {tableNumber}
      </span>
      <span lang="ar" dir="rtl" className="arabic text-sm font-semibold text-primary/80">طاولة</span>
    </div>
  )
}
