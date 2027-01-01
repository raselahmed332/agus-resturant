import test from 'node:test'
import assert from 'node:assert/strict'
import {
  groupMenuFoods,
  packageMatchesQuery,
  searchPackages,
} from '../src/lib/menuFilter.js'

const packages = [
  {
    id: 'pkg_gathering',
    nameEn: 'Gathering Box',
    nameAr: 'صندوق الجمعات',
    descEn: 'Made for sharing',
    descAr: 'مصمم للمشاركة',
    active: true,
    order: 2,
    promo: { badgeEn: 'Buy 2', badgeAr: 'اشترِ 2', messageEn: 'Free salad', messageAr: 'سلطة مجانية' },
    selectionGroups: [{ id: 'g1', nameEn: 'Choose your starter', nameAr: 'اختر المقبلات' }],
  },
  {
    id: 'pkg_lunch',
    nameEn: 'Lunch Offer',
    nameAr: 'عرض الغداء',
    descEn: 'Weekday lunch',
    descAr: '',
    active: true,
    order: 1,
    promo: {},
    selectionGroups: [],
  },
  {
    id: 'pkg_paused',
    nameEn: 'Gathering Paused',
    nameAr: 'صندوق متوقف',
    active: true,
    paused: true,
    order: 0,
    promo: {},
    selectionGroups: [],
  },
  {
    id: 'pkg_inactive',
    nameEn: 'Gathering Inactive',
    nameAr: 'صندوق غير نشط',
    active: false,
    order: 0,
    promo: {},
    selectionGroups: [],
  },
]

test('package search matches English name, promo and group names', () => {
  assert.equal(packageMatchesQuery(packages[0], 'gathering'), true)
  assert.equal(packageMatchesQuery(packages[0], 'free salad'), true)
  assert.equal(packageMatchesQuery(packages[0], 'starter'), true)
  assert.equal(packageMatchesQuery(packages[0], 'pizza'), false)
})

test('package search matches Arabic name/description/badge', () => {
  assert.equal(packageMatchesQuery(packages[0], 'الجمعات'), true)
  assert.equal(packageMatchesQuery(packages[0], 'للمشاركة'), true)
  assert.equal(packageMatchesQuery(packages[0], 'المقبلات'), true)
})

test('searchPackages excludes paused/inactive and sorts by order', () => {
  const found = searchPackages(packages, 'gathering')
  assert.deepEqual(found.map((pkg) => pkg.id), ['pkg_gathering'])
  const offers = searchPackages(
    [...packages, { ...packages[1], id: 'pkg_offer2', nameEn: 'Dinner Offer', order: 0 }],
    'offer',
  )
  assert.deepEqual(offers.map((pkg) => pkg.id), ['pkg_offer2', 'pkg_lunch'])
})

test('searchPackages returns nothing for an empty query', () => {
  assert.deepEqual(searchPackages(packages, ''), [])
  assert.deepEqual(searchPackages(packages, '   '), [])
  assert.deepEqual(searchPackages(null, 'box'), [])
})

test('groupMenuFoods still filters dishes by query and category', () => {
  const groups = groupMenuFoods({
    categories: [
      { id: 'c1', nameEn: 'Maki', nameAr: 'ماكي', active: true, order: 1 },
      { id: 'c2', nameEn: 'Soup', nameAr: 'حساء', active: true, order: 2 },
    ],
    foods: [
      { id: 'f1', categoryId: 'c1', nameEn: 'Salmon Maki', nameAr: 'ماكي سلمون', active: true, order: 1 },
      { id: 'f2', categoryId: 'c2', nameEn: 'Miso Soup', nameAr: 'حساء ميسو', active: true, order: 1 },
    ],
    query: 'salmon',
    activeCategory: 'all',
  })
  assert.equal(groups.length, 1)
  assert.equal(groups[0].foods[0].id, 'f1')
})
