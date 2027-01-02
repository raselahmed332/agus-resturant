import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPackageSnapshot,
  highlightVisible,
  highlightedPackages,
  nextPromotionBoundary,
  packageVisibility,
  promotionStatus,
} from '../src/lib/packages.js'
import { publishPage } from '../src/lib/pageDrafts.js'
import { revalidateCart } from '../src/lib/storage.js'

// Rasel's five approved Fixing List #4 decisions (2027-01-02):
// 1 highlight admin order only, 2 expires in cart = remove + warn,
// 3 expires on details page = live disable + "Offer ended",
// 4 highlight publishes together with its package,
// 5 midnight-crossing offer belongs to the starting day.
// Riyadh is UTC+3: 17:00 Riyadh = 14:00Z.

const foods = [{ id: 'a', nameEn: 'A', price: 10 }]
const foodsById = Object.fromEntries(foods.map((f) => [f.id, f]))

function pkg(overrides = {}) {
  return {
    id: 'pkg1', nameEn: 'Lunch', nameAr: 'غداء', price: 57, active: true, sectionId: 's1',
    order: 1,
    fixedItemsEnabled: false, fixedItems: [], selectionGroups: [],
    optionalItems: [], freeItems: [], quantityOffers: [],
    highlight: { home: true, menu: true, order: 1 },
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: true, start: '11:00', end: '17:00' },
    },
    ...overrides,
  }
}

test('decision 3: next boundary is the daily end; status flips exactly there', () => {
  const before = new Date('2027-01-02T13:59:30Z') // 16:59:30 Riyadh
  assert.equal(promotionStatus(pkg(), before).available, true)
  const boundary = nextPromotionBoundary([pkg()], before)
  assert.equal(new Date(boundary).toISOString(), '2027-01-02T14:00:00.000Z') // 17:00 Riyadh
  const atBoundary = new Date(boundary)
  assert.equal(promotionStatus(pkg(), atBoundary).available, false)
  assert.equal(packageVisibility(pkg(), atBoundary).orderable, false)
  // Highlights auto-hide at the same boundary.
  assert.equal(highlightVisible(pkg(), 'home', before), true)
  assert.equal(highlightVisible(pkg(), 'home', atBoundary), false)
  assert.equal(highlightedPackages([pkg()], 'menu', atBoundary).length, 0)
})

test('decision 3: date-range expiry boundary is Riyadh midnight after the end date', () => {
  const dated = pkg({
    expiredBehavior: 'hide',
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: true, start: '2027-01-01', end: '2027-01-02' },
      dailyTime: { enabled: false, start: '11:00', end: '17:00' },
    },
  })
  const before = new Date('2027-01-02T20:30:00Z') // 23:30 Riyadh, Jan 2
  assert.equal(promotionStatus(dated, before).available, true)
  const boundary = nextPromotionBoundary([dated], before)
  assert.equal(new Date(boundary).toISOString(), '2027-01-02T21:00:00.000Z') // Jan 3 00:00 Riyadh
  const after = new Date(boundary)
  assert.equal(promotionStatus(dated, after).expired, true)
  assert.equal(packageVisibility(dated, after).visible, false)
  assert.equal(highlightVisible(dated, 'home', after), false)
})

test('decision 3: no enabled schedule rule means no timer boundary', () => {
  const always = pkg({
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: false, start: '11:00', end: '17:00' },
    },
  })
  assert.equal(nextPromotionBoundary([always], new Date('2027-01-02T10:00:00Z')), null)
  assert.equal(nextPromotionBoundary([{ ...pkg(), paused: true }], new Date('2027-01-02T10:00:00Z')), null)
})

test('decision 5: overnight offer belongs to the starting day, ends at daily end', () => {
  // Friday 2027-01-01 only, 22:00-02:00. Saturday 01:00 Riyadh still Friday's offer.
  const night = pkg({
    schedule: {
      weekdays: { enabled: true, days: ['Friday'] },
      dateRange: { enabled: true, start: '2027-01-01', end: '2027-01-01' },
      dailyTime: { enabled: true, start: '22:00', end: '02:00' },
    },
  })
  const sat1am = new Date('2027-01-01T22:00:00Z') // Sat 01:00 Riyadh
  assert.equal(promotionStatus(night, sat1am).available, true)
  const boundary = nextPromotionBoundary([night], sat1am)
  assert.equal(new Date(boundary).toISOString(), '2027-01-01T23:00:00.000Z') // Sat 02:00 Riyadh
  assert.equal(promotionStatus(night, new Date(boundary)).available, false)
})

test('decision 1: highlight order is admin order only; no priority system', () => {
  const first = pkg({ id: 'first', order: 2, highlight: { home: true, menu: true, order: 1, priority: 999 } })
  const second = pkg({ id: 'second', order: 1, highlight: { home: true, menu: true, order: 2, priority: 1 } })
  const now = new Date('2027-01-02T10:00:00Z') // 13:00 Riyadh, inside lunch window
  assert.deepEqual(
    highlightedPackages([second, first], 'home', now).map((p) => p.id),
    ['first', 'second'],
  )
})

test('decision 2: promotion expiring in cart is removed at confirm with a notice', () => {
  const lunch = pkg()
  const line = buildPackageSnapshot(lunch, { groups: {}, optional: {} }, 1, foodsById)
  const published = { foods, packages: [lunch] }
  // Confirm after 17:00 Riyadh: packageAvailable mirrors AppStore wiring.
  const after = new Date('2027-01-02T14:30:00Z')
  const result = revalidateCart([line], published, {
    packageAvailable: (p) => promotionStatus(p, after).available,
  })
  assert.equal(result.items.length, 0)
  assert.equal(result.removed.length, 1)
  assert.equal(result.removed[0].nameEn, 'Lunch')
  assert.equal(result.changed, true) // stops confirm, guest reviews the warning
})

test('decision 4: highlight content publishes together with its package', () => {
  const published = {
    packages: [pkg({ highlight: { home: false, menu: false, order: 1, titleEn: 'Old' } })],
    menuSections: [],
    foods,
  }
  const draftPackages = [pkg({ highlight: { home: true, menu: true, order: 1, titleEn: 'New highlight' } })]
  const result = publishPage(
    { published, pageDrafts: { packages: { packages: draftPackages, menuSections: [] } } },
    'packages',
  )
  assert.equal(result.published.packages[0].highlight.home, true)
  assert.equal(result.published.packages[0].highlight.titleEn, 'New highlight')
  assert.equal(result.pageDrafts.packages, undefined)
})
