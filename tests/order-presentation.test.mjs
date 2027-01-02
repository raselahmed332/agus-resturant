import test from 'node:test'
import assert from 'node:assert/strict'
import {
  branchForOrder,
  branchSnapshotForOrder,
  lineSubtotal,
  orderItemCount,
  packageSnapshotDisplayLines,
  recomputeOrderTotal,
  uniqueOrderCode,
} from '../src/lib/orderPresentation.js'
import { formatDateTime } from '../src/lib/utils.js'

const gatheringLine = {
  foodId: 'pkg_gathering',
  kind: 'package',
  nameEn: 'Gathering Box',
  price: 206,
  qty: 2,
  subtotal: 412,
  packageSnapshot: {
    quantity: 2,
    fixedItems: [{ foodId: 'dynamite', nameEn: 'Dynamite Shrimp', nameAr: 'روبيان ديناميت', qty: 1 }],
    selectedItems: [
      { foodId: 'tempura', nameEn: 'Tempura Maki', nameAr: 'تمبورا ماكي', qty: 2, groupNameEn: 'Sushi' },
    ],
    optionalItems: [
      { foodId: 'drink', nameEn: 'Soft Drink', nameAr: 'مشروب غازي', qty: 2, extraCharge: 8 },
    ],
    // Free items are already totalled in the snapshot (buy-2 offer).
    freeItems: [
      { foodId: 'kani', nameEn: 'Kani Salad', nameAr: 'سلطة كاني', qty: 1 },
      { foodId: 'laksa', nameEn: 'Laksa', nameAr: 'لاكسا', qty: 1 },
    ],
  },
}

test('package display lines total per-package quantities, free items not doubled', () => {
  const lines = packageSnapshotDisplayLines(gatheringLine)
  const byId = Object.fromEntries(lines.map((line) => [line.foodId, line]))
  assert.equal(byId.dynamite.totalQty, 2)
  assert.equal(byId.tempura.totalQty, 4)
  assert.equal(byId.drink.totalQty, 4)
  assert.equal(byId.drink.extraCharge, 8)
  assert.equal(byId.kani.totalQty, 1)
  assert.equal(byId.laksa.totalQty, 1)
  assert.equal(byId.tempura.label, 'Sushi')
})

test('package display lines at qty 1 are unchanged', () => {
  const lines = packageSnapshotDisplayLines({
    ...gatheringLine,
    qty: 1,
    packageSnapshot: { ...gatheringLine.packageSnapshot, quantity: 1, freeItems: [] },
  })
  assert.deepEqual(lines.map((line) => line.totalQty), [1, 2, 2])
})

test('recomputeOrderTotal ignores a wrong stored total', () => {
  const order = {
    total: 9999,
    items: [gatheringLine, { foodId: 'a', price: 47, qty: 1, subtotal: 1 }],
  }
  assert.equal(recomputeOrderTotal(order), 459)
  assert.equal(lineSubtotal(gatheringLine), 412)
  assert.equal(orderItemCount(order), 3)
})

test('uniqueOrderCode never collides with existing orders', () => {
  const existing = [{ code: 'AG-AAAAAA' }, { code: 'AG-BBBBBB' }]
  // Random source that first produces the taken AAAAAA, then CCCCCC.
  const values = [...Array(6).fill(0), ...Array(6).fill(0.1)]
  let i = 0
  const code = uniqueOrderCode(existing, () => values[Math.min(i++, values.length - 1)])
  assert.match(code, /^AG-[A-Z2-9]{6}$/)
  assert.ok(!existing.some((order) => order.code === code))
  const many = new Set()
  for (let n = 0; n < 200; n += 1) many.add(uniqueOrderCode([...many].map((c) => ({ code: c }))))
  assert.equal(many.size, 200)
})

test('branch is snapshotted on the order and preferred over later changes', () => {
  const branches = [
    { id: 'b1', nameEn: 'Riyadh', nameAr: 'الرياض', active: true },
    { id: 'b2', nameEn: 'Jeddah', nameAr: 'جدة', active: true },
  ]
  assert.deepEqual(branchSnapshotForOrder(branches), { id: 'b1', nameEn: 'Riyadh', nameAr: 'الرياض' })
  assert.equal(branchSnapshotForOrder(branches, 'b2').id, 'b2')
  const order = { branchId: 'b2', branch: { id: 'b2', nameEn: 'Jeddah', nameAr: 'جدة' } }
  // Even if Jeddah is later deactivated/reordered, the stored branch wins.
  assert.equal(branchForOrder(order, [branches[0]]).nameEn, 'Jeddah')
  // Legacy orders without a stored branch fall back to first active.
  assert.equal(branchForOrder({}, branches).id, 'b1')
})

test('formatDateTime uses Asia/Riyadh regardless of device timezone', () => {
  // 21:30 UTC = 00:30 next day in Riyadh (UTC+3).
  const result = formatDateTime('2027-01-01T21:30:00.000Z')
  assert.equal(result.date, '02 Jan 2027')
  assert.match(result.time, /12:30/)
})
