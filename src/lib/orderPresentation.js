// Pure helpers for the show-to-staff (waiter) order screen and order
// confirmation. Kept separate from React so the maths is unit-testable.

const money = (value) => Math.round((Number(value) || 0) * 100) / 100
const qtyOf = (value) => Math.max(0, Math.floor(Number(value) || 0))

// Total number of items the kitchen must prepare (sum of line quantities).
export function orderItemCount(order) {
  return (order?.items || []).reduce((sum, item) => sum + qtyOf(item?.qty), 0)
}

// The stored order.total is never trusted for display: recompute it from
// the line prices/quantities actually shown to staff. Falls back to a
// line's stored subtotal only when its unit price is missing/invalid.
export function recomputeOrderTotal(order) {
  return money(
    (order?.items || []).reduce((sum, item) => {
      const qty = qtyOf(item?.qty)
      const price = Number(item?.price)
      if (Number.isFinite(price) && price >= 0) return sum + price * qty
      return sum + (Number(item?.subtotal) || 0)
    }, 0),
  )
}

export function lineSubtotal(item) {
  const price = Number(item?.price)
  if (Number.isFinite(price) && price >= 0) return money(price * qtyOf(item?.qty))
  return money(item?.subtotal)
}

// Package snapshot lines are stored per package (fixed/selected/optional),
// except free items which are already totalled for the snapshot quantity
// (see calculatePackage). For staff, every line must show the TOTAL the
// kitchen prepares: per-package lines multiply by the ordered quantity,
// free lines scale only if the ordered qty differs from the snapshot qty.
export function packageSnapshotDisplayLines(item) {
  const snapshot = item?.packageSnapshot
  if (!snapshot) return []
  const packages = Math.max(1, qtyOf(item?.qty) || qtyOf(snapshot.quantity) || 1)
  const snapshotQty = Math.max(1, qtyOf(snapshot.quantity) || packages)
  const freeScale = packages / snapshotQty
  const line = (entry, label, totalQty) => ({
    ...entry,
    label,
    perPackageQty: qtyOf(entry.qty),
    totalQty: Math.max(0, Math.round(totalQty)),
  })
  return [
    ...(snapshot.fixedItems || []).map((entry) =>
      line(entry, 'Included', qtyOf(entry.qty) * packages)),
    ...(snapshot.selectedItems || []).map((entry) =>
      line(entry, entry.groupNameEn || 'Selected', qtyOf(entry.qty) * packages)),
    ...(snapshot.optionalItems || []).map((entry) =>
      line(entry, 'Optional', qtyOf(entry.qty) * packages)),
    ...(snapshot.freeItems || []).map((entry) =>
      line(entry, 'Free', qtyOf(entry.qty) * freeScale)),
  ]
}

// Unique short order code (AG-XXXXXX) checked against existing orders.
// `random` is injectable for tests; after repeated collisions a time-based
// suffix guarantees termination with a still-unique code.
export function uniqueOrderCode(existingOrders = [], random = Math.random) {
  const taken = new Set(
    (existingOrders || []).map((order) => String(order?.code || '').toUpperCase()).filter(Boolean),
  )
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let suffix = ''
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.min(alphabet.length - 1, Math.floor(random() * alphabet.length))]
    }
    const code = `AG-${suffix}`
    if (!taken.has(code)) return code
  }
  let counter = 0
  let code
  do {
    code = `AG-${Date.now().toString(36).toUpperCase().slice(-5)}${counter || ''}`
    counter += 1
  } while (taken.has(code))
  return code
}

// Branch frozen onto the order at confirmation time. `branchId` may be
// passed explicitly (future branch picker); otherwise the first active
// branch is snapshotted so later admin reordering/deactivation cannot
// change what an already-confirmed order shows.
export function branchSnapshotForOrder(branchesList = [], branchId = null) {
  const branches = Array.isArray(branchesList) ? branchesList : []
  const branch =
    (branchId && branches.find((item) => item.id === branchId)) ||
    branches.find((item) => item.active !== false) ||
    branches[0] ||
    null
  if (!branch) return null
  return {
    id: branch.id || null,
    nameEn: branch.nameEn || 'AGUS Restaurant',
    nameAr: branch.nameAr || '',
  }
}

// Resolve the branch to display for an order: stored snapshot first, then
// a stored branchId lookup, then (legacy orders only) first active branch.
export function branchForOrder(order, branchesList = []) {
  if (order?.branch?.nameEn || order?.branch?.nameAr) return order.branch
  const branches = Array.isArray(branchesList) ? branchesList : []
  if (order?.branchId) {
    const match = branches.find((item) => item.id === order.branchId)
    if (match) return match
  }
  return branches.find((item) => item.active !== false) || branches[0] || null
}
