const PREFIX = 'agus.v1.'

export const KEYS = {
  content: `${PREFIX}content`,
  draft: `${PREFIX}draft`,
  pageDrafts: `${PREFIX}page-drafts`,
  pageMeta: `${PREFIX}page-meta`,
  publishHistory: `${PREFIX}publish-history`,
  cart: `${PREFIX}cart`,
  orders: `${PREFIX}orders`,
  tableNumber: `${PREFIX}table-number`,
  orderNote: `${PREFIX}order-note`,
  theme: `${PREFIX}theme`,
  session: `${PREFIX}session`,
  meta: `${PREFIX}meta`,
  profile: `${PREFIX}admin-profile`,
  version: `${PREFIX}seed-version`,
}

export const SEED_VERSION = 2

// --- Write-failure warning state/event --------------------------------------
// writeStorage used to fail silently (console only), so quota/private-mode
// failures looked like successful saves. Failures now update module state,
// notify subscribers, and dispatch a window event; AppStore surfaces them.
export const STORAGE_WRITE_FAILED_EVENT = 'agus:storage-write-failed'

let lastStorageFailure = null
const failureListeners = new Set()

export function getLastStorageFailure() {
  return lastStorageFailure
}

export function clearLastStorageFailure() {
  lastStorageFailure = null
}

export function onStorageWriteFailure(listener) {
  failureListeners.add(listener)
  return () => failureListeners.delete(listener)
}

function reportWriteFailure(key, error) {
  lastStorageFailure = {
    key,
    at: Date.now(),
    errorName: error?.name || 'Error',
    message: 'Changes could not be saved on this device. Storage may be full or blocked.',
  }
  failureListeners.forEach((listener) => {
    try {
      listener(lastStorageFailure)
    } catch {
      // A broken listener must never break the write path.
    }
  })
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      const EventCtor = typeof CustomEvent !== 'undefined' ? CustomEvent : null
      if (EventCtor) {
        window.dispatchEvent(
          new EventCtor(STORAGE_WRITE_FAILED_EVENT, { detail: { ...lastStorageFailure } }),
        )
      }
    }
  } catch {
    // Event dispatch is best-effort; state/subscribers above already fired.
  }
}

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch (error) {
    console.warn(`[AGUS] Could not read ${key}`, error)
    return fallback
  }
}

// Serialized value last successfully written per key in this session.
// Lets immediate duplicate writes (explicit save + persistence effect,
// publish writing several keys then effects re-writing them) skip the
// setItem. The short window means a later identical write still lands,
// e.g. after another tab changed the stored value.
const lastWritten = new Map()
const DEDUPE_WINDOW_MS = 2000

export function writeStorage(key, value) {
  let serialized
  try {
    serialized = JSON.stringify(value)
  } catch (error) {
    console.error(`[AGUS] Could not save ${key}`, error)
    reportWriteFailure(key, error)
    return false
  }
  const previous = lastWritten.get(key)
  if (previous?.serialized === serialized && Date.now() - previous.at < DEDUPE_WINDOW_MS) {
    return true
  }
  try {
    window.localStorage.setItem(key, serialized)
    lastWritten.set(key, { serialized, at: Date.now() })
    return true
  } catch (error) {
    console.error(`[AGUS] Could not save ${key}`, error)
    lastWritten.delete(key)
    reportWriteFailure(key, error)
    return false
  }
}

export function removeStorage(key) {
  lastWritten.delete(key)
  try {
    window.localStorage.removeItem(key)
  } catch (error) {
    console.warn(`[AGUS] Could not remove ${key}`, error)
  }
}

export function isStorageAvailable() {
  try {
    const probe = `${PREFIX}probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

// --- Pure helpers (exported for tests; no DOM access) ------------------------

const money = (value) => Math.round((Number(value) || 0) * 100) / 100

// Only https URLs may be rendered as external links (directions, socials).
// javascript:/data:/protocol-relative/admin-typed junk returns the fallback.
export function safeHttpsUrl(value, fallback = null) {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!/^https:\/\/[^\s]+$/i.test(trimmed)) return fallback
  try {
    const url = new URL(trimmed)
    return url.protocol === 'https:' && url.hostname ? trimmed : fallback
  } catch {
    return fallback
  }
}

// Href safe for AppLink: internal path, in-page anchor, https, tel, mailto.
export function safeAppHref(value, fallback = '#') {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  if (trimmed.startsWith('#')) return trimmed
  if (/^https:\/\//i.test(trimmed)) return safeHttpsUrl(trimmed, fallback)
  if (/^tel:/i.test(trimmed)) return telHref(trimmed.slice(4)) || fallback
  if (/^mailto:/i.test(trimmed)) return mailtoHref(trimmed.slice(7)) || fallback
  return fallback
}

// tel: href from a display phone number, or null when it has no usable digits.
export function telHref(phone) {
  const raw = String(phone || '').trim()
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 5) return null
  return `tel:${raw.startsWith('+') ? '+' : ''}${digits}`
}

export function mailtoHref(email) {
  const trimmed = String(email || '').trim()
  if (!/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']+$/.test(trimmed)) {
    return null
  }
  return `mailto:${trimmed}`
}

// Optional table number: short label like "12" or "A-4", never markup.
export function sanitizeTableNumber(value) {
  return String(value ?? '')
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12)
    .trim()
}

// Revalidate a cart against *published* content at confirm time. The cart
// holds add-time snapshots, so a price change / sold-out / deleted item must
// not silently reach the waiter screen:
//  - missing, inactive or unavailable lines are removed (reported),
//  - price-changed lines are repriced to the published price (reported),
//  - names/images/calories refresh from published for kept food lines.
// Package lines: removed when the package is missing/inactive/paused, the
// caller's availability check fails, or a selected/optional item has sold
// out, been hidden/deleted or dropped from the package; repriced from the
// current base price plus current extra charges (options.packageUnitPrice
// supplies the current base unit price, e.g. quantity tiers).
// Returns { items, removed, priceChanges, changed } and never mutates input.
export function revalidateCart(cart, published, options = {}) {
  const foods = Array.isArray(published?.foods) ? published.foods : []
  const packages = Array.isArray(published?.packages) ? published.packages : []
  const foodById = new Map(foods.map((food) => [food.id, food]))
  const packageById = new Map(packages.map((pkg) => [pkg.id, pkg]))
  const items = []
  const removed = []
  const priceChanges = []

  ;(Array.isArray(cart) ? cart : []).forEach((item) => {
    if (!item) return
    const qty = Math.max(0, Math.floor(Number(item.qty) || 0))
    if (!qty) {
      removed.push({ foodId: item.foodId, nameEn: item.nameEn || '', reason: 'unavailable' })
      return
    }

    if (item.kind === 'package') {
      const pkg = packageById.get(item.packageId || item.packageSnapshot?.packageId)
      const unavailable =
        !pkg ||
        pkg.active === false ||
        pkg.paused ||
        (options.packageAvailable ? !options.packageAvailable(pkg) : false)
      if (unavailable) {
        removed.push({ foodId: item.foodId, nameEn: item.nameEn || pkg?.nameEn || '', reason: 'unavailable' })
        return
      }
      const snapshot = item.packageSnapshot || {}
      // Selected/optional items are revalidated too: a chosen dish that has
      // since sold out, been hidden or deleted (or dropped from the package)
      // removes the line with a notice, never confirms silently.
      const currentExtraByFood = new Map()
      ;(pkg.selectionGroups || []).forEach((group) => {
        ;(group.items || []).forEach((row) => {
          if (row?.foodId && !currentExtraByFood.has(row.foodId)) {
            currentExtraByFood.set(row.foodId, money(row.extraCharge))
          }
        })
      })
      const currentOptionalExtra = new Map()
      ;(pkg.optionalItems || []).forEach((row) => {
        if (row?.foodId && !currentOptionalExtra.has(row.foodId)) {
          currentOptionalExtra.set(row.foodId, money(row.extraCharge))
        }
      })
      const selectedLines = Array.isArray(snapshot.selectedItems) ? snapshot.selectedItems : []
      const optionalLines = Array.isArray(snapshot.optionalItems) ? snapshot.optionalItems : []
      const lineInvalid = (line, extraMap) => {
        const food = foodById.get(line?.foodId)
        return !food || food.active === false || food.available === false || !extraMap.has(line.foodId)
      }
      if (
        selectedLines.some((line) => lineInvalid(line, currentExtraByFood)) ||
        optionalLines.some((line) => lineInvalid(line, currentOptionalExtra))
      ) {
        removed.push({ foodId: item.foodId, nameEn: item.nameEn || pkg.nameEn || '', reason: 'unavailable' })
        return
      }
      // Extra charges are repriced from the published package, like the
      // base price, and reported through the same price-change notice.
      const refreshLines = (lines, extraMap) =>
        lines.map((line) => ({ ...line, extraCharge: extraMap.get(line.foodId) ?? money(line.extraCharge) }))
      const nextSelected = refreshLines(selectedLines, currentExtraByFood)
      const nextOptional = refreshLines(optionalLines, currentOptionalExtra)
      const hasSelectionSnapshot = selectedLines.length > 0 || optionalLines.length > 0
      const oldBase = money(snapshot.baseUnitPrice ?? item.price)
      const newBase = money(
        options.packageUnitPrice ? options.packageUnitPrice(pkg, qty) : pkg.price,
      )
      const oldPrice = money(item.price)
      const newExtra = hasSelectionSnapshot
        ? money(
            [...nextSelected, ...nextOptional].reduce(
              (sum, line) => sum + money(line.extraCharge) * (Math.floor(Number(line.qty)) || 0),
              0,
            ),
          )
        : money(snapshot.extraPerPackage ?? oldPrice - oldBase)
      const newPrice = money(newBase + newExtra)
      if (newPrice !== oldPrice) {
        priceChanges.push({ foodId: item.foodId, nameEn: item.nameEn || pkg.nameEn, oldPrice, newPrice })
      }
      items.push({
        ...item,
        qty,
        price: newPrice,
        packageSnapshot: {
          ...snapshot,
          baseUnitPrice: newBase,
          extraPerPackage: newExtra,
          unitPrice: newPrice,
          total: money(newPrice * qty),
          ...(hasSelectionSnapshot
            ? { selectedItems: nextSelected, optionalItems: nextOptional }
            : {}),
        },
      })
      return
    }

    const food = foodById.get(item.foodId)
    if (!food || food.active === false || food.available === false) {
      removed.push({ foodId: item.foodId, nameEn: item.nameEn || food?.nameEn || '', reason: 'unavailable' })
      return
    }
    const oldPrice = money(item.price)
    const newPrice = money(food.price)
    if (newPrice !== oldPrice) {
      priceChanges.push({ foodId: item.foodId, nameEn: food.nameEn || item.nameEn, oldPrice, newPrice })
    }
    items.push({
      ...item,
      qty,
      nameEn: food.nameEn ?? item.nameEn,
      nameAr: food.nameAr ?? item.nameAr,
      image: food.image ?? item.image,
      calories: food.calories ?? item.calories ?? null,
      price: newPrice,
    })
  })

  return {
    items,
    removed,
    priceChanges,
    changed: removed.length > 0 || priceChanges.length > 0,
  }
}
