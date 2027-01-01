import {
  buildPackageSnapshot,
  normalizePackage,
  packageSelectionsKey,
  selectionsFromSnapshot,
  validateSelections,
} from './packages.js'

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
      const rawPkg = packageById.get(item.packageId || item.packageSnapshot?.packageId)
      const pkg = rawPkg ? normalizePackage(rawPkg) : null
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
      const selections = selectionsFromSnapshot(snapshot, pkg)
      const foodsById = Object.fromEntries(foodById)
      // Full revalidation against current published rules: selection
      // limits, group membership, fixed/free/offer availability and
      // structured free-item quantity conditions.
      const validation = validateSelections(pkg, selections, foodsById, qty)
      if (!validation.ok) {
        removed.push({
          foodId: item.foodId,
          nameEn: item.nameEn || pkg.nameEn || '',
          reason: 'unavailable',
          errors: validation.errors,
        })
        return
      }
      const rebuilt = buildPackageSnapshot(pkg, selections, qty, foodsById)
      if (!rebuilt) {
        removed.push({ foodId: item.foodId, nameEn: item.nameEn || pkg.nameEn || '', reason: 'unavailable' })
        return
      }
      // Legacy snapshots with extras but no selection lines: keep the
      // snapshot extra amount on top of the current base price.
      const hasSelectionData = Boolean(snapshot.selections) ||
        (snapshot.selectedItems || []).length > 0 || (snapshot.optionalItems || []).length > 0
      if (!hasSelectionData && Number(snapshot.extraPerPackage) > 0) {
        rebuilt.packageSnapshot.extraPerPackage = money(snapshot.extraPerPackage)
        rebuilt.packageSnapshot.unitPrice = money(rebuilt.packageSnapshot.baseUnitPrice + rebuilt.packageSnapshot.extraPerPackage)
        rebuilt.packageSnapshot.total = money(rebuilt.packageSnapshot.unitPrice * qty)
        rebuilt.price = rebuilt.packageSnapshot.unitPrice
      }
      const oldPrice = money(item.price)
      const newPrice = money(rebuilt.price)
      const snapshotChanged =
        JSON.stringify(snapshot.freeItems || []) !== JSON.stringify(rebuilt.packageSnapshot.freeItems) ||
        JSON.stringify(snapshot.appliedOffers || []) !== JSON.stringify(rebuilt.packageSnapshot.appliedOffers) ||
        money(snapshot.total ?? oldPrice * qty) !== money(rebuilt.packageSnapshot.total) ||
        Number(snapshot.quantity || qty) !== qty
      if (newPrice !== oldPrice || snapshotChanged) {
        priceChanges.push({
          foodId: item.foodId,
          nameEn: item.nameEn || pkg.nameEn,
          oldPrice,
          newPrice,
          ...(snapshotChanged && newPrice === oldPrice ? { offerChanged: true } : {}),
        })
      }
      items.push({
        ...rebuilt,
        foodId: item.foodId,
        ...(item.lineId ? { lineId: item.lineId } : {}),
        qty,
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

  // Identical package configurations on separate lines combine so
  // quantity offers qualify on the whole order, not per line.
  const merged = []
  const packageIndex = new Map()
  let mergedLines = false
  items.forEach((item) => {
    if (item.kind !== 'package') { merged.push(item); return }
    const key = packageSelectionsKey(
      item.packageId || item.packageSnapshot?.packageId,
      selectionsFromSnapshot(item.packageSnapshot, packageById.get(item.packageId || item.packageSnapshot?.packageId)),
    )
    const existingIndex = packageIndex.get(key)
    if (existingIndex === undefined) {
      packageIndex.set(key, merged.length)
      merged.push(item)
      return
    }
    mergedLines = true
    const existing = merged[existingIndex]
    const combinedQty = Math.min(99, existing.qty + item.qty)
    const rawPkg = packageById.get(existing.packageId || existing.packageSnapshot?.packageId)
    const rebuilt = rawPkg
      ? buildPackageSnapshot(rawPkg, selectionsFromSnapshot(existing.packageSnapshot, rawPkg), combinedQty, Object.fromEntries(foodById))
      : null
    merged[existingIndex] = rebuilt
      ? { ...rebuilt, foodId: existing.foodId, ...(existing.lineId ? { lineId: existing.lineId } : {}), qty: combinedQty }
      : { ...existing, qty: combinedQty }
    priceChanges.push({
      foodId: existing.foodId,
      nameEn: existing.nameEn,
      oldPrice: money(existing.price),
      newPrice: money(merged[existingIndex].price),
      offerChanged: true,
    })
  })

  return {
    items: merged,
    removed,
    priceChanges,
    changed: removed.length > 0 || priceChanges.length > 0 || mergedLines,
  }
}
