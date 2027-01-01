import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPackageSnapshot,
  calculatePackage,
  packageDisplayPrice,
  packageVisibility,
  promotionStatus,
  recalculatePackageLine,
  validatePackage,
  validateSelections,
} from '../src/lib/packages.js'
import { revalidateCart } from '../src/lib/storage.js'

const foods = [
  { id: 'a', nameEn: 'A', price: 10 },
  { id: 'b', nameEn: 'B', price: 20 },
  { id: 'free', nameEn: 'Free', price: 8 },
  { id: 'fixed', nameEn: 'Fixed', price: 5 },
]
const foodsById = Object.fromEntries(foods.map((f) => [f.id, f]))

function pkg(overrides = {}) {
  return {
    id: 'pkg1', nameEn: 'Box', nameAr: 'صندوق', price: 100, active: true, sectionId: 's1',
    fixedItemsEnabled: true,
    fixedItems: [{ id: 'f1', foodId: 'fixed', qty: 1 }],
    selectionGroups: [{
      id: 'g1', nameEn: 'Choose', min: 1, max: 5, exact: null, allowRepeat: true, repeatLimit: 5,
      items: [{ id: 'i1', foodId: 'a', extraCharge: 0 }, { id: 'i2', foodId: 'b', extraCharge: 15 }],
    }],
    optionalItems: [],
    freeItems: [],
    quantityOffers: [{
      id: 'q2', minQty: 2, freeItems: [{ id: 'qf', foodId: 'free', qty: 1 }],
      messageEn: 'Buy 2 free',
    }],
    offerRule: 'stack',
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: false, start: '11:00', end: '17:00' },
    },
    ...overrides,
  }
}
const sel = { groups: { g1: { a: 1 } }, optional: {} }

test('quantity offers repeat per multiple by default; once and cap respected', () => {
  const four = calculatePackage(pkg(), sel, 4, foodsById)
  assert.equal(four.freeLines.find((l) => l.foodId === 'free').qty, 2)
  assert.equal(four.appliedOffers[0].redemptions, 2)
  const once = pkg({ quantityOffers: [{ ...pkg().quantityOffers[0], repeatMode: 'once' }] })
  assert.equal(calculatePackage(once, sel, 4, foodsById).freeLines[0].qty, 1)
  const capped = pkg({ quantityOffers: [{ ...pkg().quantityOffers[0], maxRedemptions: 1 }] })
  assert.equal(calculatePackage(capped, sel, 6, foodsById).freeLines[0].qty, 1)
})

test('cart qty recalc: 1->2 gains free items, 2->1 loses them, tier price follows', () => {
  const line1 = buildPackageSnapshot(pkg(), sel, 1, foodsById)
  assert.equal(line1.packageSnapshot.freeItems.length, 0)
  const line2 = recalculatePackageLine(line1, pkg(), 2, foodsById)
  assert.equal(line2.foodId, line1.foodId)
  assert.equal(line2.packageSnapshot.quantity, 2)
  assert.equal(line2.packageSnapshot.freeItems[0].qty, 1)
  const back = recalculatePackageLine(line2, pkg(), 1, foodsById)
  assert.equal(back.packageSnapshot.freeItems.length, 0)
  assert.deepEqual(back.packageSnapshot.appliedOffers, [])

  const tierPkg = pkg({ pricingMode: 'quantity', quantityTiers: [{ id: 't', minQty: 2, unitPrice: 80 }] })
  const tierLine = recalculatePackageLine(buildPackageSnapshot(tierPkg, sel, 1, foodsById), tierPkg, 2, foodsById)
  assert.equal(tierLine.price, 80)
  assert.deepEqual(packageDisplayPrice(tierPkg), { price: 80, from: true, tierMinQty: 2 })
})

test('separate identical lines combine at revalidation and qualify for offers', () => {
  const a = buildPackageSnapshot(pkg(), sel, 1, foodsById)
  const b = buildPackageSnapshot(pkg(), sel, 1, foodsById)
  const result = revalidateCart([a, b], { foods, packages: [pkg()] })
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].qty, 2)
  assert.equal(result.items[0].packageSnapshot.freeItems[0].qty, 1)
  assert.equal(result.changed, true)
})

test('fixed/free/offer unavailable blocks selection; free minQty is structured', () => {
  const soldOut = { ...foodsById, fixed: { ...foodsById.fixed, available: false } }
  assert.equal(validateSelections(pkg(), sel, soldOut, 1).ok, false)

  const conditional = pkg({ freeItems: [{ id: 'fr', foodId: 'free', qty: 1, minQty: 5, conditionEn: 'Only if buys 5' }] })
  assert.equal(calculatePackage(conditional, sel, 1, foodsById).freeLines.filter((l) => l.source === 'package').length, 0)
  assert.equal(calculatePackage(conditional, sel, 5, foodsById).freeLines.find((l) => l.source === 'package').qty, 5)
  const freeOut = { ...foodsById, free: { ...foodsById.free, available: false } }
  assert.equal(validateSelections(pkg(), sel, freeOut, 2).ok, false) // offer free
  assert.equal(validateSelections(pkg(), sel, freeOut, 1).ok, true)
})

test('full cart revalidation: rule change removes, group-specific extras preserved', () => {
  const line = buildPackageSnapshot(pkg(), sel, 1, foodsById)
  const exactPkg = pkg({
    selectionGroups: [{ ...pkg().selectionGroups[0], min: 5, max: 5, exact: 5 }],
  })
  const removed = revalidateCart([line], { foods, packages: [exactPkg] })
  assert.equal(removed.items.length, 0)
  assert.equal(removed.removed.length, 1)

  const twoGroups = pkg({
    selectionGroups: [
      { id: 'g1', nameEn: 'One', min: 1, max: 1, exact: 1, allowRepeat: false, items: [{ id: 'i1', foodId: 'a', extraCharge: 5 }] },
      { id: 'g2', nameEn: 'Two', min: 1, max: 1, exact: 1, allowRepeat: false, items: [{ id: 'i2', foodId: 'a', extraCharge: 20 }] },
    ],
    quantityOffers: [],
  })
  const twoSel = { groups: { g1: { a: 1 }, g2: { a: 1 } }, optional: {} }
  const twoLine = buildPackageSnapshot(twoGroups, twoSel, 1, foodsById)
  assert.equal(twoLine.price, 125)
  const result = revalidateCart([twoLine], { foods, packages: [twoGroups] })
  assert.equal(result.items[0].price, 125)
  assert.equal(result.priceChanges.length, 0)
})

test('overnight schedule uses effective service date for date range', () => {
  const overnight = pkg({
    schedule: {
      weekdays: { enabled: true, days: ['Friday'] },
      dateRange: { enabled: true, start: '2027-01-01', end: '2027-01-01' },
      dailyTime: { enabled: true, start: '22:00', end: '02:00' },
    },
  })
  // 2027-01-01 is Friday; Sat 01:00 Riyadh = Fri 22:00 UTC.
  assert.equal(promotionStatus(overnight, new Date('2027-01-01T22:00:00Z')).available, true)
  // Sat 03:00 Riyadh is outside the window.
  assert.equal(promotionStatus(overnight, new Date('2027-01-02T00:00:00Z')).available, false)
})

test('hidden packages are not visible (direct URL uses same check)', () => {
  assert.equal(packageVisibility(pkg({ active: false })).visible, false)
  assert.equal(packageVisibility(pkg({ paused: true })).visible, false)
})

test('admin validation hardening', () => {
  const bad = pkg({
    price: 10.999,
    selectionGroups: [
      { id: 'g1', nameEn: '', min: 0, max: 1, exact: 5, allowRepeat: true, repeatLimit: 99, items: [{ id: 'i1', foodId: 'a', extraCharge: 0 }] },
      { id: 'g1', nameEn: 'Dup', min: 0, max: 1, exact: null, allowRepeat: false, items: [{ id: 'i2', foodId: 'b', extraCharge: 0 }] },
    ],
    quantityOffers: [
      { id: 'q', minQty: 2.5, freeItems: [{ id: 'x', foodId: 'free', qty: 1 }] },
      { id: 'q', minQty: 2, freeItems: [{ id: 'y', foodId: 'free', qty: 1 }] },
    ],
    quantityTiers: [{ id: 't', minQty: 2.5, unitPrice: 50 }],
    pricingMode: 'quantity',
    schedule: {
      weekdays: { enabled: true, days: ['Funday'] },
      dateRange: { enabled: true, start: '2027-99-99', end: '2027-01-01' },
      dailyTime: { enabled: true, start: '25:99', end: '25:99' },
    },
  })
  const result = validatePackage(bad, { sections: [{ id: 's1', active: true }], foods })
  assert.equal(result.ok, false)
  const fields = result.errors.map((e) => e.field)
  assert.ok(fields.includes('price'))
  assert.ok(fields.some((f) => f.endsWith('.id')))
  assert.ok(fields.some((f) => f.endsWith('.exact')))
  assert.ok(fields.some((f) => f.endsWith('.minQty')))
  assert.ok(fields.includes('schedule.weekdays'))
  assert.ok(fields.includes('schedule.dateRange.start'))
  assert.ok(fields.includes('schedule.dailyTime'))

  const equalTime = pkg({
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: true, start: '11:00', end: '11:00' },
    },
  })
  assert.equal(validatePackage(equalTime, { foods }).ok, false)
})

test('unknown groups rejected; negative extras clamped; qty capped', () => {
  assert.equal(validateSelections(pkg(), { groups: { nope: { a: 1 }, g1: { a: 1 } }, optional: {} }, foodsById).ok, false)
  const negative = pkg({
    price: 10,
    selectionGroups: [{ id: 'g1', nameEn: 'Choose', min: 1, max: 1, exact: 1, allowRepeat: false, items: [{ id: 'i1', foodId: 'a', extraCharge: -20 }] }],
    quantityOffers: [],
  })
  assert.equal(calculatePackage(negative, sel, 1, foodsById).total, 10)
  assert.equal(calculatePackage(pkg(), sel, 500, foodsById).quantity, 99)
})
