import { Badge } from '../../components/ui/badge'

export function BranchBadge() {
  return (
    <Badge variant="primary" className="gap-1">
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      AGUS Restaurant
    </Badge>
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
        </p>
      ))}
      {(snapshot.appliedOffers || []).map((offer) => (
        <p key={offer.id} className="font-medium text-emerald-600 dark:text-emerald-400">
          Offer applied: {offer.messageEn || `Buy ${offer.minQty}`}
        </p>
      ))}
      {snapshot.promoMessageEn ? <p>{snapshot.promoMessageEn}</p> : null}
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
      <span className="arabic text-sm font-semibold text-primary/80">طاولة</span>
    </div>
  )
}
