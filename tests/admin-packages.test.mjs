import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePackage } from '../src/lib/packages.js'

const valid = {
  id: 'pkg1',
  nameEn: 'Gathering Box',
  nameAr: 'صندوق التجمع',
  descEn: 'For sharing',
  descAr: 'للمشاركة',
  price: 99,
  sectionId: 's1',
  fixedItemsEnabled: true,
  fixedItems: [{ id: 'f1', foodId: 'a', qty: 1 }],
  selectionGroups: [
    { id: 'g1', nameEn: 'Choose 2', min: 1, max: 2, exact: null, allowRepeat: false, items: [{ id: 'i1', foodId: 'a' }, { id: 'i2', foodId: 'b' }] },
  ],
  schedule: {
    weekdays: { enabled: true, days: ['Friday'] },
    dateRange: { enabled: true, start: '2027-01-01', end: '2027-01-31' },
    dailyTime: { enabled: false },
  },
}
const fields = (issues) => issues.map((issue) => issue.field)

test('validatePackage: a complete package passes with no warnings', () => {
  const result = validatePackage(valid, { sections: [{ id: 's1', active: true }] })
  assert.equal(result.ok, true)
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.warnings, [])
})

test('validatePackage: min greater than max is an error on the group', () => {
  const result = validatePackage({
    ...valid,
    selectionGroups: [{ id: 'g1', nameEn: 'Pick', min: 3, max: 1, exact: null, items: [{ id: 'i1', foodId: 'a' }] }],
  })
  assert.equal(result.ok, false)
  assert.ok(fields(result.errors).includes('selectionGroups.g1.min'))
})

test('validatePackage: price 0, no section and empty Arabic are warnings, not errors', () => {
  const result = validatePackage({ ...valid, price: 0, sectionId: '', nameAr: '' })
  assert.equal(result.ok, true)
  assert.ok(fields(result.warnings).includes('price'))
  assert.ok(fields(result.warnings).includes('sectionId'))
  assert.ok(fields(result.warnings).includes('nameAr'))
})

test('validatePackage: negative price and empty English name are errors', () => {
  const result = validatePackage({ ...valid, price: -5, nameEn: '  ' })
  assert.equal(result.ok, false)
  assert.ok(fields(result.errors).includes('price'))
  assert.ok(fields(result.errors).includes('nameEn'))
})

test('validatePackage: end before start and weekdays enabled with no days are errors', () => {
  const result = validatePackage({
    ...valid,
    schedule: {
      weekdays: { enabled: true, days: [] },
      dateRange: { enabled: true, start: '2027-02-01', end: '2027-01-01' },
      dailyTime: { enabled: true, start: '', end: '17:00' },
    },
  })
  assert.equal(result.ok, false)
  assert.ok(fields(result.errors).includes('schedule.weekdays'))
  assert.ok(fields(result.errors).includes('schedule.dateRange.end'))
  assert.ok(fields(result.errors).includes('schedule.dailyTime'))
})

test('validatePackage: disabled schedule rules never error', () => {
  const result = validatePackage({
    ...valid,
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '2027-02-01', end: '2027-01-01' },
      dailyTime: { enabled: false, start: '', end: '' },
    },
  })
  assert.equal(result.ok, true)
})

test('validatePackage: group requiring choices but with no items, and missing food rows', () => {
  const result = validatePackage({
    ...valid,
    fixedItems: [{ id: 'f1', foodId: '', qty: 1 }],
    selectionGroups: [{ id: 'g9', nameEn: 'Choose', min: 2, max: 2, exact: null, items: [] }],
    quantityOffers: [{ id: 'q1', minQty: 0, freeItems: [] }],
  })
  assert.equal(result.ok, false)
  assert.ok(fields(result.errors).includes('selectionGroups.g9.items'))
  assert.ok(fields(result.errors).includes('fixedItems.f1.foodId'))
  assert.ok(fields(result.errors).includes('quantityOffers.q1.minQty'))
  assert.ok(fields(result.warnings).includes('quantityOffers.q1.freeItems'))
})

test('validatePackage: unknown or hidden section warns when sections are given', () => {
  assert.ok(fields(validatePackage(valid, { sections: [] }).warnings).includes('sectionId'))
  assert.ok(
    fields(validatePackage(valid, { sections: [{ id: 's1', active: false }] }).warnings).includes('sectionId'),
  )
})
