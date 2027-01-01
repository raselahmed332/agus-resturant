import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPackageSnapshot,
  calculatePackage,
  highlightVisible,
  packageVisibility,
  promotionStatus,
  validateSelections,
} from '../src/lib/packages.js'
import {
  pageHasPending,
  publishPage,
  routeEditToDrafts,
} from '../src/lib/pageDrafts.js'
import { groupMenuFoods } from '../src/lib/menuFilter.js'

const foodsById = {
  a: { id: 'a', nameEn: 'A', nameAr: 'أ', image: '/a.jpg', price: 10 },
  b: { id: 'b', nameEn: 'B', nameAr: 'ب', image: '/b.jpg', price: 20 },
  c: { id: 'c', nameEn: 'C', nameAr: 'ج', image: '/c.jpg', price: 5 },
  free: { id: 'free', nameEn: 'Free Drink', nameAr: 'مشروب', image: '', price: 8 },
}

function basePkg(overrides = {}) {
  return {
    id: 'pkg1',
    nameEn: 'Box',
    nameAr: 'صندوق',
    price: 100,
    active: true,
    paused: false,
    sectionId: 's1',
    fixedItemsEnabled: true,
    fixedItems: [{ id: 'f1', foodId: 'c', qty: 1 }],
    selectionGroups: [
      {
        id: 'g1', nameEn: 'Choose 2', min: 2, max: 2, exact: 2,
        allowRepeat: true, repeatLimit: 2,
        items: [
          { id: 'i1', foodId: 'a', extraCharge: 0 },
          { id: 'i2', foodId: 'b', extraCharge: 15 },
        ],
      },
    ],
    optionalItems: [{ id: 'o1', foodId: 'c', extraCharge: 7, maxQty: 2 }],
    freeItems: [{ id: 'fr1', foodId: 'free', qty: 1 }],
    quantityOffers: [
      { id: 'q2', minQty: 2, freeItems: [{ id: 'qf1', foodId: 'free', qty: 1 }], messageEn: 'Buy 2 free drink' },
      { id: 'q3', minQty: 3, freeItems: [{ id: 'qf2', foodId: 'c', qty: 2 }], messageEn: 'Buy 3 free C' },
    ],
    offerRule: 'stack',
    highlight: { home: true, menu: false, order: 1 },
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: false, start: '11:00', end: '17:00' },
    },
    expiredBehavior: 'hide',
    ...overrides,
  }
}

// Riyadh is UTC+3 year-round. 2027-01-03 is a Sunday.
const sundayNoonRiyadh = new Date('2027-01-03T09:00:00Z') // 12:00 Riyadh Sun
const mondayEveningRiyadh = new Date('2027-01-04T15:00:00Z') // 18:00 Riyadh Mon
const tuesdayNoonRiyadh = new Date('2027-01-05T09:00:00Z')

test('schedule: disabled rules never restrict', () => {
  assert.equal(promotionStatus(basePkg(), tuesdayNoonRiyadh).available, true)
})

test('schedule: weekday only (Sun & Mon)', () => {
  const pkg = basePkg({ schedule: { weekdays: { enabled: true, days: ['Sunday', 'Monday'] }, dateRange: { enabled: false }, dailyTime: { enabled: false } } })
  assert.equal(promotionStatus(pkg, sundayNoonRiyadh).available, true)
  assert.equal(promotionStatus(pkg, mondayEveningRiyadh).available, true)
  assert.equal(promotionStatus(pkg, tuesdayNoonRiyadh).available, false)
})

test('schedule: daily time only, Asia/Riyadh', () => {
  const pkg = basePkg({ schedule: { weekdays: { enabled: false }, dateRange: { enabled: false }, dailyTime: { enabled: true, start: '11:00', end: '17:00' } } })
  assert.equal(promotionStatus(pkg, sundayNoonRiyadh).available, true)
  assert.equal(promotionStatus(pkg, mondayEveningRiyadh).available, false)
})

test('schedule: combined days + time uses AND', () => {
  const pkg = basePkg({ schedule: { weekdays: { enabled: true, days: ['Sunday', 'Monday'] }, dateRange: { enabled: false }, dailyTime: { enabled: true, start: '11:00', end: '17:00' } } })
  assert.equal(promotionStatus(pkg, sundayNoonRiyadh).available, true)
  assert.equal(promotionStatus(pkg, mondayEveningRiyadh).available, false) // right day, wrong time
  assert.equal(promotionStatus(pkg, tuesdayNoonRiyadh).available, false) // right time, wrong day
})

test('schedule: date range expiry and not-started', () => {
  const pkg = basePkg({ schedule: { weekdays: { enabled: false }, dateRange: { enabled: true, start: '2027-01-01', end: '2027-01-15' }, dailyTime: { enabled: false } } })
  assert.equal(promotionStatus(pkg, sundayNoonRiyadh).available, true)
  const after = promotionStatus(pkg, new Date('2027-01-20T09:00:00Z'))
  assert.equal(after.status, 'expired')
  assert.equal(after.expired, true)
  assert.equal(promotionStatus(pkg, new Date('2026-12-20T09:00:00Z')).available, false)
})

test('schedule: overnight window crosses midnight with previous-day weekday', () => {
  const pkg = basePkg({ schedule: { weekdays: { enabled: true, days: ['Sunday'] }, dateRange: { enabled: false }, dailyTime: { enabled: true, start: '22:00', end: '02:00' } } })
  // Monday 01:00 Riyadh = Sunday night window
  assert.equal(promotionStatus(pkg, new Date('2027-01-03T22:00:00Z')).available, true)
  // Sunday 23:00 Riyadh
  assert.equal(promotionStatus(pkg, new Date('2027-01-03T20:00:00Z')).available, true)
  // Monday 23:00 Riyadh is not a Sunday window
  assert.equal(promotionStatus(pkg, new Date('2027-01-04T20:00:00Z')).available, false)
  // Sunday noon outside hours
  assert.equal(promotionStatus(pkg, sundayNoonRiyadh).available, false)
})

test('schedule: paused and inactive override schedule', () => {
  assert.equal(promotionStatus(basePkg({ paused: true }), sundayNoonRiyadh).status, 'paused')
  assert.equal(promotionStatus(basePkg({ active: false }), sundayNoonRiyadh).status, 'inactive')
  assert.equal(packageVisibility(basePkg({ paused: true }), sundayNoonRiyadh).visible, false)
})

test('expired display: hide vs show', () => {
  const schedule = { weekdays: { enabled: false }, dateRange: { enabled: true, start: '2026-12-01', end: '2026-12-15' }, dailyTime: { enabled: false } }
  const hidden = basePkg({ schedule, expiredBehavior: 'hide' })
  const shown = basePkg({ schedule, expiredBehavior: 'show' })
  assert.equal(packageVisibility(hidden, sundayNoonRiyadh).visible, false)
  const shownState = packageVisibility(shown, sundayNoonRiyadh)
  assert.equal(shownState.visible, true)
  assert.equal(shownState.orderable, false)
  assert.equal(shownState.expired, true)
})

test('highlights: independent home/menu visibility and schedule', () => {
  const pkg = basePkg()
  assert.equal(highlightVisible(pkg, 'home', sundayNoonRiyadh), true)
  assert.equal(highlightVisible(pkg, 'menu', sundayNoonRiyadh), false)
  assert.equal(highlightVisible(basePkg({ paused: true }), 'home', sundayNoonRiyadh), false)
})

test('selection validation: exact, repeat limit, no-repeat, min/max', () => {
  const pkg = basePkg()
  assert.equal(validateSelections(pkg, { groups: { g1: { a: 1, b: 1 } } }).ok, true)
  assert.equal(validateSelections(pkg, { groups: { g1: { a: 2 } } }).ok, true) // repeat allowed x2
  assert.equal(validateSelections(pkg, { groups: { g1: { a: 1 } } }).ok, false) // exact 2
  assert.equal(validateSelections(pkg, { groups: { g1: { a: 3 } } }).ok, false) // exact + repeat

  const noRepeat = basePkg({
    selectionGroups: [{ id: 'g1', nameEn: 'Pick', min: 1, max: 3, exact: null, allowRepeat: false, items: [{ foodId: 'a' }, { foodId: 'b' }] }],
  })
  assert.equal(validateSelections(noRepeat, { groups: { g1: { a: 2 } } }).ok, false)
  assert.equal(validateSelections(noRepeat, { groups: { g1: { a: 1, b: 1 } } }).ok, true)
  assert.equal(validateSelections(noRepeat, { groups: { g1: {} } }).ok, false) // min 1
})

test('pricing: extra charges, optional, free items, stacking offers', () => {
  const pkg = basePkg()
  const calc = calculatePackage(pkg, { groups: { g1: { a: 1, b: 1 } }, optional: { c: 2 } }, 3, foodsById)
  assert.equal(calc.baseUnitPrice, 100)
  assert.equal(calc.extraPerPackage, 15 + 14)
  assert.equal(calc.unitPrice, 129)
  assert.equal(calc.total, 387)
  // free drink per package (3) + buy2 offer (1) + buy3 offer C x2, stacked
  assert.equal(calc.appliedOffers.length, 2)
  assert.equal(calc.freeLines.find((l) => l.source === 'package').qty, 3)
  assert.equal(calc.freeLines.filter((l) => l.source === 'quantity-offer').length, 2)
})

test('pricing: tier rule applies only highest offer; quantity pricing tiers', () => {
  const pkg = basePkg({
    offerRule: 'tier',
    pricingMode: 'quantity',
    quantityTiers: [
      { id: 't2', minQty: 2, unitPrice: 90 },
      { id: 't5', minQty: 5, unitPrice: 80 },
    ],
  })
  const calc = calculatePackage(pkg, { groups: { g1: { a: 2 } } }, 5, foodsById)
  assert.equal(calc.baseUnitPrice, 80)
  assert.equal(calc.appliedOffers.length, 1)
  assert.equal(calc.appliedOffers[0].id, 'q3')
})

test('cart snapshot preserves selections, free items and charges', () => {
  const line = buildPackageSnapshot(basePkg(), { groups: { g1: { b: 2 } }, optional: { c: 1 } }, 2, foodsById)
  assert.equal(line.kind, 'package')
  assert.equal(line.qty, 2)
  assert.equal(line.price, 100 + 30 + 7)
  assert.equal(line.packageSnapshot.selectedItems[0].nameEn, 'B')
  assert.equal(line.packageSnapshot.selectedItems[0].qty, 2)
  assert.ok(line.packageSnapshot.freeItems.length >= 2)
  assert.equal(line.packageSnapshot.total, line.price * 2)
})

test('draft isolation: publishing one page never publishes another', () => {
  const published = {
    homepageSections: [], header: { logo: 'a' }, signature: {},
    hero: { slides: [] }, categories: [{ id: 'c1', nameEn: 'Old' }], foods: [],
    packages: [], menuSections: [], branches: {}, branchesList: [],
    about: { headingEn: 'Old about' }, footer: {}, settings: {},
  }
  const working = structuredClone(published)
  working.categories = [{ id: 'c1', nameEn: 'New' }]
  working.about = { headingEn: 'New about' }
  const { pageDrafts, touched } = routeEditToDrafts({ published, pageDrafts: {} }, published, working)
  assert.deepEqual(touched.sort(), ['about', 'menu'])
  assert.equal(pageHasPending(published, pageDrafts, 'menu'), true)
  assert.equal(pageHasPending(published, pageDrafts, 'about'), true)

  const result = publishPage({ published, pageDrafts, pageMeta: {}, history: [] }, 'menu', 1000)
  assert.equal(result.published.categories[0].nameEn, 'New')
  assert.equal(result.published.about.headingEn, 'Old about') // about NOT published
  assert.equal(result.pageDrafts.menu, undefined)
  assert.ok(result.pageDrafts.about) // about draft intact
  assert.equal(result.history[0].pageId, 'menu')
  assert.equal(result.history[0].version, 1)
  assert.ok(result.history[0].changes.length)
})

test('menu grouping: all dishes grouped by category order, AR search', () => {
  const categories = [
    { id: 'c2', nameEn: 'Mains', nameAr: 'الرئيسية', order: 2, active: true },
    { id: 'c1', nameEn: 'Starters', nameAr: 'المقبلات', order: 1, active: true },
    { id: 'c3', nameEn: 'Hidden', nameAr: '', order: 3, active: false },
  ]
  const foods = [
    { id: 'f1', categoryId: 'c2', nameEn: 'Salmon', nameAr: 'سالمون', active: true, order: 1 },
    { id: 'f2', categoryId: 'c1', nameEn: 'Edamame', nameAr: 'إدامامي', active: true, order: 1 },
    { id: 'f3', categoryId: 'c3', nameEn: 'Secret', nameAr: '', active: true, order: 1 },
    { id: 'f4', categoryId: 'c1', nameEn: 'Off', nameAr: '', active: false, order: 2 },
  ]
  const all = groupMenuFoods({ categories, foods })
  assert.deepEqual(all.map((g) => g.category.id), ['c1', 'c2'])
  // Category selection scrolls to a section; it never filters the list,
  // so every category group is always present to scroll to.
  assert.deepEqual(all.flatMap((g) => g.foods.map((f) => f.id)), ['f2', 'f1'])
  const arabic = groupMenuFoods({ categories, foods, query: 'ادامامي' })
  assert.deepEqual(arabic.flatMap((g) => g.foods.map((f) => f.id)), ['f2'])
  const english = groupMenuFoods({ categories, foods, query: 'salm' })
  assert.deepEqual(english.flatMap((g) => g.foods.map((f) => f.id)), ['f1'])
})
