import test from 'node:test'
import assert from 'node:assert/strict'
import {
  activeCategoryAtScroll,
  categoryAnchorId,
  groupMenuFoods,
  searchPackages,
} from '../src/lib/menuFilter.js'
import {
  applyGroupQty,
  calculatePackage,
  packagesForSection,
  validatePackage,
  validateSelections,
} from '../src/lib/packages.js'
import { revalidateCart } from '../src/lib/storage.js'

const categories = [
  { id: 'app', nameEn: 'Appetizers', nameAr: 'المقبلات', active: true, order: 1 },
  { id: 'des', nameEn: 'Dessert', nameAr: 'الحلويات', active: true, order: 2 },
]
const foods = [
  { id: 'dyn', categoryId: 'app', nameEn: 'Dynamite Shrimp', nameAr: 'روبيان ديناميت', active: true, available: true, order: 1, price: 45 },
  { id: 'cake', categoryId: 'des', nameEn: 'Cheesecake', nameAr: 'تشيز كيك', active: true, available: true, order: 1, price: 30 },
]

test('search covers every category; category selection never filters', () => {
  const groups = groupMenuFoods({ categories, foods, query: 'dynamite' })
  assert.deepEqual(groups.flatMap((g) => g.foods.map((f) => f.id)), ['dyn'])
  // Without a query every category section is present to scroll to.
  assert.deepEqual(
    groupMenuFoods({ categories, foods }).map((g) => g.category.id),
    ['app', 'des'],
  )
})

test('category anchor ids and scrollspy activation', () => {
  assert.equal(categoryAnchorId('app'), 'menu-category-app')
  const sections = [
    { id: 'app', top: 1000 },
    { id: 'des', top: 3000 },
  ]
  assert.equal(activeCategoryAtScroll(sections, 400), 'all') // above first
  assert.equal(activeCategoryAtScroll(sections, 1000), 'app') // at heading
  assert.equal(activeCategoryAtScroll(sections, 2999), 'app')
  assert.equal(activeCategoryAtScroll(sections, 3000), 'des')
  // Short last category: page bottom activates it before its top arrives.
  assert.equal(activeCategoryAtScroll(sections, 2500, true), 'des')
  assert.equal(activeCategoryAtScroll([], 5000, true), 'all')
})

test('tokenized search: reversed words, plural and category name match', () => {
  const ids = (query) =>
    groupMenuFoods({ categories, foods, query })
      .flatMap((g) => g.foods.map((f) => f.id))
  assert.deepEqual(ids('shrimp dynamite'), ['dyn'])
  assert.deepEqual(ids('shrimps'), ['dyn'])
  assert.deepEqual(ids('appetizers'), ['dyn'])
  assert.deepEqual(ids('المقبلات'), ['dyn'])
})

test('missing active flag means active for foods and categories', () => {
  const groups = groupMenuFoods({
    categories: [{ id: 'app', nameEn: 'Appetizers', order: 1 }],
    foods: [{ id: 'x', categoryId: 'app', nameEn: 'X', order: 1 }],
    query: '',
  })
  assert.equal(groups[0].foods.length, 1)
})

const expiredHide = {
  id: 'pkg_old', nameEn: 'Old Gathering Offer', active: true, order: 1, sectionId: 's1',
  expiredBehavior: 'hide',
  schedule: { dateRange: { enabled: true, start: '2026-01-01', end: '2026-01-31' } },
}
const expiredShow = { ...expiredHide, id: 'pkg_old_show', expiredBehavior: 'show' }
const live = { id: 'pkg_live', nameEn: 'Gathering Box', active: true, order: 2, sectionId: 's1' }
const now = new Date('2026-06-01T12:00:00Z')

test('expired-hide packages never appear in search or sections', () => {
  assert.deepEqual(
    searchPackages([expiredHide, live], 'gathering', now).map((p) => p.id),
    ['pkg_live'],
  )
  assert.deepEqual(searchPackages([expiredHide], 'old', now), [])
  assert.deepEqual(packagesForSection([expiredHide], 's1', now), [])
  // Expired-show stays visible, marked expired, as before.
  assert.deepEqual(
    searchPackages([expiredShow], 'old', now).map((p) => p.id),
    ['pkg_old_show'],
  )
})

const pkg = {
  id: 'pkg1', nameEn: 'Box', nameAr: 'صندوق', price: 100, active: true, sectionId: 's1',
  selectionGroups: [{
    id: 'g1', nameEn: 'Choose', min: 1, max: 2, allowRepeat: true, repeatLimit: 2,
    items: [
      { id: 'i1', foodId: 'dyn', extraCharge: 15 },
      { id: 'i2', foodId: 'dyn', extraCharge: 15 },
      { id: 'i3', foodId: 'cake', extraCharge: 0 },
    ],
  }],
  optionalItems: [{ id: 'o1', foodId: 'cake', extraCharge: 5, maxQty: 0 }],
}
const foodsById = Object.fromEntries(foods.map((food) => [food.id, food]))

test('duplicate food rows do not double-charge', () => {
  const calc = calculatePackage(pkg, { groups: { g1: { dyn: 1 } }, optional: {} }, 1, foodsById)
  assert.equal(calc.extraPerPackage, 15)
  assert.equal(calc.selectedLines.length, 1)
})

test('validatePackage flags duplicates and impossible capacity', () => {
  const dup = validatePackage(pkg, { sections: [{ id: 's1', active: true }], foods })
  assert.equal(dup.ok, false)
  assert.ok(dup.errors.some((e) => /more than once/.test(e.message)))

  const impossible = validatePackage({
    ...pkg,
    selectionGroups: [{
      id: 'g1', nameEn: 'Choose', exact: 5, allowRepeat: false,
      items: [{ id: 'i1', foodId: 'dyn' }, { id: 'i3', foodId: 'cake' }],
    }],
    optionalItems: [],
  }, { foods })
  assert.equal(impossible.ok, false)
  assert.ok(impossible.errors.some((e) => /only 2 selections/.test(e.message)))

  const deleted = validatePackage({
    ...pkg,
    selectionGroups: [{
      id: 'g1', nameEn: 'Choose', exact: 1, allowRepeat: false,
      items: [{ id: 'i9', foodId: 'gone' }],
    }],
    optionalItems: [],
  }, { foods })
  assert.equal(deleted.ok, false)
  assert.ok(deleted.errors.some((e) => /no longer on the menu/.test(e.message)))
})

test('validateSelections rejects fractional, negative, unavailable and deleted', () => {
  const clean = { ...pkg, selectionGroups: [{ ...pkg.selectionGroups[0], items: pkg.selectionGroups[0].items.slice(0, 1) }] }
  assert.equal(validateSelections(clean, { groups: { g1: { dyn: 0.5 } } }, foodsById).ok, false)
  assert.equal(validateSelections(clean, { groups: { g1: { dyn: -1 } } }, foodsById).ok, false)
  assert.equal(validateSelections(clean, { groups: { g1: { dyn: 1 } }, optional: { cake: 1 } }, foodsById).ok, false) // maxQty 0
  const soldOut = { ...foodsById, dyn: { ...foodsById.dyn, available: false } }
  const result = validateSelections(clean, { groups: { g1: { dyn: 1 } } }, soldOut)
  assert.equal(result.ok, false)
  assert.ok(result.errors.some((e) => /unavailable/.test(e)))
  const deletedResult = validateSelections(clean, { groups: { g1: { dyn: 1 } } }, {})
  assert.ok(deletedResult.errors.some((e) => /no longer on the menu/.test(e)))
})

test('over-max selections can decrease but not increase', () => {
  const group = { id: 'g1', min: 0, max: 2, allowRepeat: true, repeatLimit: 5, items: [] }
  const current = { dyn: 3 }
  assert.deepEqual(applyGroupQty(group, current, 'dyn', 2), { dyn: 2 })
  assert.deepEqual(applyGroupQty(group, current, 'dyn', 4), { dyn: 3 })
  assert.deepEqual(applyGroupQty(group, { dyn: 1 }, 'cake', 5), { dyn: 1, cake: 1 })
})

test('cart revalidation removes packages with sold-out selected items', () => {
  const published = {
    foods: [{ ...foods[0], available: false }, foods[1]],
    packages: [{
      id: 'pkg1', nameEn: 'Box', price: 100, active: true,
      selectionGroups: [{ id: 'g1', items: [{ foodId: 'dyn', extraCharge: 15 }] }],
      optionalItems: [],
    }],
  }
  const cart = [{
    kind: 'package', packageId: 'pkg1', foodId: 'line1', nameEn: 'Box', price: 115, qty: 1,
    packageSnapshot: {
      packageId: 'pkg1', baseUnitPrice: 100, extraPerPackage: 15,
      selectedItems: [{ foodId: 'dyn', qty: 1, extraCharge: 15 }], optionalItems: [],
    },
  }]
  const result = revalidateCart(cart, published)
  assert.equal(result.items.length, 0)
  assert.equal(result.removed.length, 1)
})

test('cart revalidation reprices changed extra charges', () => {
  const published = {
    foods,
    packages: [{
      id: 'pkg1', nameEn: 'Box', price: 100, active: true,
      selectionGroups: [{ id: 'g1', items: [{ foodId: 'dyn', extraCharge: 20 }] }],
      optionalItems: [{ foodId: 'cake', extraCharge: 8 }],
    }],
  }
  const cart = [{
    kind: 'package', packageId: 'pkg1', foodId: 'line1', nameEn: 'Box', price: 120, qty: 2,
    packageSnapshot: {
      packageId: 'pkg1', baseUnitPrice: 100, extraPerPackage: 20,
      selectedItems: [{ foodId: 'dyn', qty: 1, extraCharge: 15 }],
      optionalItems: [{ foodId: 'cake', qty: 1, extraCharge: 5 }],
    },
  }]
  const result = revalidateCart(cart, published)
  assert.equal(result.items[0].price, 128) // 100 + 20 + 8
  assert.equal(result.items[0].packageSnapshot.extraPerPackage, 28)
  assert.equal(result.items[0].packageSnapshot.total, 256)
  assert.equal(result.priceChanges.length, 1)
})
