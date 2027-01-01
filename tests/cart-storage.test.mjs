import test from 'node:test'
import assert from 'node:assert/strict'
import {
  KEYS,
  STORAGE_WRITE_FAILED_EVENT,
  clearLastStorageFailure,
  getLastStorageFailure,
  mailtoHref,
  onStorageWriteFailure,
  readStorage,
  removeStorage,
  revalidateCart,
  safeAppHref,
  safeHttpsUrl,
  sanitizeTableNumber,
  telHref,
  writeStorage,
} from '../src/lib/storage.js'

const published = {
  foods: [
    { id: 'a', nameEn: 'A', nameAr: 'أ', image: '/a.jpg', price: 12, calories: 100, available: true, active: true },
    { id: 'b', nameEn: 'B', nameAr: 'ب', image: '/b.jpg', price: 20, available: false, active: true },
    { id: 'c', nameEn: 'C', nameAr: 'ج', image: '/c.jpg', price: 5, available: true, active: false },
  ],
  packages: [
    { id: 'pkg1', nameEn: 'Box', price: 110, active: true, paused: false },
    { id: 'pkg2', nameEn: 'Paused Box', price: 50, active: true, paused: true },
  ],
}

test('revalidateCart: clean cart passes unchanged in price', () => {
  const cart = [{ foodId: 'a', nameEn: 'A', price: 12, qty: 2 }]
  const result = revalidateCart(cart, published)
  assert.equal(result.changed, false)
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].price, 12)
})

test('revalidateCart: price change reprices to published and reports it', () => {
  const cart = [{ foodId: 'a', nameEn: 'Old A', price: 10, qty: 1 }]
  const result = revalidateCart(cart, published)
  assert.equal(result.changed, true)
  assert.equal(result.items[0].price, 12)
  assert.equal(result.items[0].nameEn, 'A')
  assert.deepEqual(result.priceChanges, [
    { foodId: 'a', nameEn: 'A', oldPrice: 10, newPrice: 12 },
  ])
  assert.equal(cart[0].price, 10) // input not mutated
})

test('revalidateCart: unavailable, inactive and deleted foods are removed', () => {
  const cart = [
    { foodId: 'b', nameEn: 'B', price: 20, qty: 1 },
    { foodId: 'c', nameEn: 'C', price: 5, qty: 1 },
    { foodId: 'gone', nameEn: 'Gone', price: 9, qty: 1 },
    { foodId: 'a', nameEn: 'A', price: 12, qty: 1 },
  ]
  const result = revalidateCart(cart, published)
  assert.deepEqual(result.items.map((item) => item.foodId), ['a'])
  assert.deepEqual(result.removed.map((item) => item.foodId), ['b', 'c', 'gone'])
  assert.equal(result.changed, true)
})

test('revalidateCart: package base-price delta preserves snapshot extras', () => {
  const cart = [
    {
      kind: 'package',
      packageId: 'pkg1',
      foodId: 'pkg_pkg1_x',
      nameEn: 'Box',
      price: 115, // base 100 + extras 15 at add time
      qty: 2,
      packageSnapshot: { packageId: 'pkg1', baseUnitPrice: 100, extraPerPackage: 15, unitPrice: 115, total: 230 },
    },
  ]
  const result = revalidateCart(cart, published, { packageUnitPrice: (pkg) => pkg.price })
  assert.equal(result.items[0].price, 125) // new base 110 + extras 15
  assert.equal(result.items[0].packageSnapshot.baseUnitPrice, 110)
  assert.equal(result.items[0].packageSnapshot.total, 250)
  assert.equal(result.priceChanges.length, 1)
})

test('revalidateCart: paused/missing/unavailable packages are removed', () => {
  const paused = {
    kind: 'package', packageId: 'pkg2', foodId: 'pkg_pkg2_x', nameEn: 'Paused Box', price: 50, qty: 1,
    packageSnapshot: { packageId: 'pkg2', baseUnitPrice: 50 },
  }
  const missing = {
    kind: 'package', packageId: 'nope', foodId: 'pkg_nope_x', nameEn: 'Nope', price: 50, qty: 1,
    packageSnapshot: { packageId: 'nope', baseUnitPrice: 50 },
  }
  const scheduledOut = {
    kind: 'package', packageId: 'pkg1', foodId: 'pkg_pkg1_y', nameEn: 'Box', price: 110, qty: 1,
    packageSnapshot: { packageId: 'pkg1', baseUnitPrice: 110 },
  }
  const result = revalidateCart([paused, missing, scheduledOut], published, {
    packageAvailable: () => false,
  })
  assert.equal(result.items.length, 0)
  assert.equal(result.removed.length, 3)
})

test('safeHttpsUrl / safeAppHref reject script and protocol-relative URLs', () => {
  assert.equal(safeHttpsUrl('https://maps.example.com/x'), 'https://maps.example.com/x')
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null)
  assert.equal(safeHttpsUrl('//evil.example.com', 'fb'), 'fb')
  assert.equal(safeHttpsUrl('http://example.com'), null)
  assert.equal(safeAppHref('/menu'), '/menu')
  assert.equal(safeAppHref('//evil.example.com'), '#')
  assert.equal(safeAppHref('javascript:alert(1)'), '#')
  assert.equal(safeAppHref('https://example.com'), 'https://example.com')
  assert.equal(safeAppHref('#contact'), '#contact')
})

test('telHref / mailtoHref clean display values and reject junk', () => {
  assert.equal(telHref('+966 55 123 4567'), 'tel:+966551234567')
  assert.equal(telHref('(011) 123-4567'), 'tel:0111234567')
  assert.equal(telHref('call us'), null)
  assert.equal(telHref(''), null)
  assert.equal(mailtoHref(' hello@agus.example.com '), 'mailto:hello@agus.example.com')
  assert.equal(mailtoHref('not-an-email'), null)
  assert.equal(mailtoHref('a@b.com?subject=x y'), null)
})

test('sanitizeTableNumber keeps short labels, strips markup', () => {
  assert.equal(sanitizeTableNumber(' 12 '), '12')
  assert.equal(sanitizeTableNumber('A-4'), 'A-4')
  assert.equal(sanitizeTableNumber('<script>'), 'script')
  assert.equal(sanitizeTableNumber(''), '')
  assert.equal(sanitizeTableNumber(null), '')
  assert.equal(sanitizeTableNumber('123456789012345').length, 12)
})

function installFakeWindow({ failWrites = false } = {}) {
  const store = new Map()
  const events = []
  let setCount = 0
  globalThis.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => {
        setCount += 1
        if (failWrites) {
          const error = new Error('quota')
          error.name = 'QuotaExceededError'
          throw error
        }
        store.set(key, String(value))
      },
      removeItem: (key) => store.delete(key),
    },
    dispatchEvent: (event) => {
      events.push(event)
      return true
    },
  }
  return { store, events, setCount: () => setCount }
}

test('writeStorage dedupes identical writes and removeStorage clears the cache', () => {
  const fake = installFakeWindow()
  assert.equal(writeStorage(KEYS.cart, [{ foodId: 'a' }]), true)
  assert.equal(writeStorage(KEYS.cart, [{ foodId: 'a' }]), true)
  assert.equal(fake.setCount(), 1) // second identical write skipped
  assert.deepEqual(readStorage(KEYS.cart, []), [{ foodId: 'a' }])
  removeStorage(KEYS.cart)
  assert.equal(writeStorage(KEYS.cart, [{ foodId: 'a' }]), true)
  assert.equal(fake.setCount(), 2) // written again after removal
  delete globalThis.window
})

test('writeStorage failure sets warning state, notifies subscribers and dispatches event', () => {
  const fake = installFakeWindow({ failWrites: true })
  clearLastStorageFailure()
  const seen = []
  const unsubscribe = onStorageWriteFailure((failure) => seen.push(failure))
  assert.equal(writeStorage(KEYS.orders, [{ id: 'o1' }]), false)
  unsubscribe()
  assert.equal(getLastStorageFailure()?.key, KEYS.orders)
  assert.equal(getLastStorageFailure()?.errorName, 'QuotaExceededError')
  assert.equal(seen.length, 1)
  assert.equal(fake.events.length, 1)
  assert.equal(fake.events[0].type, STORAGE_WRITE_FAILED_EVENT)
  assert.equal(fake.events[0].detail.key, KEYS.orders)
  clearLastStorageFailure()
  assert.equal(getLastStorageFailure(), null)
  delete globalThis.window
})
