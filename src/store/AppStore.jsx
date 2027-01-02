import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLocation } from 'react-router-dom'
import {
  KEYS,
  SEED_VERSION,
  clearLastStorageFailure,
  getLastStorageFailure,
  onStorageWriteFailure,
  readStorage,
  removeStorage,
  isStorageAvailable,
  revalidateCart,
  sanitizeTableNumber,
  writeStorage,
} from '../lib/storage'
import { createSeedContent, createSeedMeta, DEMO_ADMIN, DEFAULT_LOGO } from '../data/seed'
import { uid } from '../lib/utils'
import { branchSnapshotForOrder, uniqueOrderCode } from '../lib/orderPresentation'
import {
  ADMIN_PAGES,
  composeWorking,
  extractSlice,
  pageHasPending,
  pageStatus,
  publishPage as publishPageSlice,
  routeEditToDrafts,
  slicesEqual,
} from '../lib/pageDrafts'
import {
  normalizeMenuSections,
  normalizePackages,
  packageSelectionsKey,
  promotionStatus,
  recalculatePackageLine,
  selectionsFromSnapshot,
  unitPriceFor,
} from '../lib/packages'

const StoreContext = createContext(null)

function readStoredSeedVersion() {
  try {
    const raw = window.localStorage.getItem(KEYS.version)
    if (raw === null) return 0
    return Number(JSON.parse(raw)) || 0
  } catch {
    return 0
  }
}

// Captured once at module load so published content and an existing draft are
// migrated against the same prior version during the initial render.
const seedVersionAtLoad = typeof window === 'undefined' ? SEED_VERSION : readStoredSeedVersion()

function migrateMenuContent(stored) {
  if (!stored || typeof stored !== 'object') return stored
  if (seedVersionAtLoad >= SEED_VERSION) return stored
  const seed = createSeedContent()
  return {
    ...stored,
    categories: seed.categories,
    foods: seed.foods,
    signature: {
      ...(stored.signature || {}),
      foodIds: seed.signature.foodIds,
    },
  }
}

function normalizeContent(stored) {
  const seed = createSeedContent()
  if (!stored || typeof stored !== 'object') return seed
  return {
    ...seed,
    ...stored,
    settings: {
      ...seed.settings,
      ...(stored.settings || {}),
      contact: { ...seed.settings.contact, ...(stored.settings?.contact || {}) },
    },
    header: { ...seed.header, ...(stored.header || {}) },
    hero: { ...seed.hero, ...(stored.hero || {}), slides: Array.isArray(stored.hero?.slides) ? stored.hero.slides : seed.hero.slides },
    signature: { ...seed.signature, ...(stored.signature || {}) },
    about: { ...seed.about, ...(stored.about || {}) },
    branches: { ...seed.branches, ...(stored.branches || {}) },
    footer: { ...seed.footer, ...(stored.footer || {}) },
    homepageSections: Array.isArray(stored.homepageSections) ? stored.homepageSections : seed.homepageSections,
    categories: Array.isArray(stored.categories) ? stored.categories : seed.categories,
    foods: Array.isArray(stored.foods) ? stored.foods : seed.foods,
    branchesList: Array.isArray(stored.branchesList) ? stored.branchesList : seed.branchesList,
    packages: normalizePackages(Array.isArray(stored.packages) ? stored.packages : seed.packages),
    menuSections: normalizeMenuSections(Array.isArray(stored.menuSections) ? stored.menuSections : seed.menuSections),
  }
}

function getInitialContent() {
  const stored = readStorage(KEYS.content, null)
  if (stored) {
    const migrated = migrateMenuContent(stored)
    if (migrated !== stored) writeStorage(KEYS.content, migrated)
    return normalizeContent(migrated)
  }
  const seed = createSeedContent()
  writeStorage(KEYS.content, seed)
  return seed
}

// Page-wise drafts (Fixing List #1). Migrates the old single global draft
// into per-page drafts, keeping only pages that actually differ.
function getInitialPageDrafts(published) {
  const stored = readStorage(KEYS.pageDrafts, null)
  if (stored && typeof stored === 'object') {
    const drafts = {}
    ADMIN_PAGES.forEach((page) => {
      if (stored[page.id] && !slicesEqual(stored[page.id], extractSlice(published, page.id))) {
        drafts[page.id] = stored[page.id]
      }
    })
    return drafts
  }
  const legacy = readStorage(KEYS.draft, null)
  if (!legacy) return {}
  const legacyContent = normalizeContent(migrateMenuContent(legacy))
  const drafts = {}
  ADMIN_PAGES.forEach((page) => {
    const slice = extractSlice(legacyContent, page.id)
    if (!slicesEqual(slice, extractSlice(published, page.id))) drafts[page.id] = slice
  })
  writeStorage(KEYS.pageDrafts, drafts)
  removeStorage(KEYS.draft)
  return drafts
}

function getInitialPageMeta() {
  const stored = readStorage(KEYS.pageMeta, null)
  return stored && typeof stored === 'object' ? stored : {}
}

function getInitialPublishHistory() {
  const stored = readStorage(KEYS.publishHistory, [])
  return Array.isArray(stored) ? stored : []
}

function getInitialCart() {
  const stored = readStorage(KEYS.cart, [])
  if (!Array.isArray(stored)) return []
  return stored.filter(
    (item) =>
      item &&
      typeof item.foodId === 'string' &&
      Number(item.price) >= 0 &&
      Number(item.qty) > 0 &&
      typeof item.nameEn === 'string',
  ) // package snapshot lines (kind: 'package') pass the same shape check
}

function getInitialOrders() {
  const stored = readStorage(KEYS.orders, [])
  if (!Array.isArray(stored)) return []
  return stored.filter((order) => order && order.id && Array.isArray(order.items))
}

function getInitialTheme() {
  const stored = readStorage(KEYS.theme, null)
  if (['light', 'dark', 'system'].includes(stored)) return stored
  const content = readStorage(KEYS.content, null)
  const preferred = content?.settings?.defaultTheme
  return ['light', 'dark', 'system'].includes(preferred) ? preferred : 'system'
}

function getInitialProfile() {
  const stored = readStorage(KEYS.profile, null)
  if (stored && stored.email) return { ...DEMO_ADMIN, ...stored }
  writeStorage(KEYS.profile, DEMO_ADMIN)
  return DEMO_ADMIN
}

function getInitialSession() {
  const stored = readStorage(KEYS.session, null)
  if (stored && stored.email) return stored
  return null
}

function getInitialTableNumber() {
  return sanitizeTableNumber(readStorage(KEYS.tableNumber, ''))
}

// Persist only on change: the initial value already came from (or was just
// written to) localStorage by its initializer, so re-writing every key on
// mount — including the full content blob — is pure waste and can itself
// trigger quota failures. Explicit saves still write immediately, and
// writeStorage dedupes the effect write that follows them.
function usePersist(key, value) {
  const seenRef = useRef(value)
  useEffect(() => {
    if (seenRef.current === value) return
    seenRef.current = value
    if (value === null || value === undefined) removeStorage(key)
    else writeStorage(key, value)
  }, [key, value])
}

export function AppProvider({ children }) {
  const location = useLocation()
  const [published, setPublished] = useState(getInitialContent)
  const [pageDrafts, setPageDrafts] = useState(() => getInitialPageDrafts(published))
  const [pageMeta, setPageMeta] = useState(getInitialPageMeta)
  const [publishHistory, setPublishHistory] = useState(getInitialPublishHistory)
  const [cart, setCart] = useState(getInitialCart)
  const [orders, setOrders] = useState(getInitialOrders)
  const [theme, setThemeState] = useState(getInitialTheme)
  const [session, setSession] = useState(getInitialSession)
  const [profile, setProfileState] = useState(getInitialProfile)
  const [meta, setMeta] = useState(() => {
    const stored = readStorage(KEYS.meta, null)
    return stored && Array.isArray(stored.activity) ? stored : createSeedMeta()
  })
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  )
  const [cartOpen, setCartOpen] = useState(false)
  const [tableNumber, setTableNumberState] = useState(getInitialTableNumber)
  const [orderNote, setOrderNoteState] = useState(() => String(readStorage(KEYS.orderNote, '') || '').slice(0, 240))
  const [cartNotice, setCartNotice] = useState(null)
  const [storageProbeOk] = useState(isStorageAvailable)
  const [storageWarning, setStorageWarning] = useState(getLastStorageFailure)

  const publishedRef = useRef(published)
  const pageDraftsRef = useRef(pageDrafts)
  const pageMetaRef = useRef(pageMeta)
  const historyRef = useRef(publishHistory)
  const cartRef = useRef(cart)
  const ordersRef = useRef(orders)
  const tableNumberRef = useRef(tableNumber)
  const orderNoteRef = useRef(orderNote)
  const confirmLock = useRef(false)
  useEffect(() => {
    publishedRef.current = published
  }, [published])
  useEffect(() => {
    pageDraftsRef.current = pageDrafts
  }, [pageDrafts])
  useEffect(() => {
    pageMetaRef.current = pageMeta
  }, [pageMeta])
  useEffect(() => {
    historyRef.current = publishHistory
  }, [publishHistory])
  useEffect(() => {
    cartRef.current = cart
  }, [cart])
  useEffect(() => {
    ordersRef.current = orders
  }, [orders])
  useEffect(() => {
    tableNumberRef.current = tableNumber
  }, [tableNumber])

  // Surface writeStorage failures (quota / private mode) instead of
  // pretending the save worked; see the banner rendered by this provider.
  useEffect(() => onStorageWriteFailure(setStorageWarning), [])
  const dismissStorageWarning = useCallback(() => {
    clearLastStorageFailure()
    setStorageWarning(null)
  }, [])

  useEffect(() => {
    if (!window.matchMedia) return undefined
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (event) => setSystemDark(event.matches)
    setSystemDark(media.matches)
    media.addEventListener?.('change', handler)
    return () => media.removeEventListener?.('change', handler)
  }, [])

  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  usePersist(KEYS.theme, theme)
  usePersist(KEYS.content, published)
  usePersist(KEYS.pageDrafts, pageDrafts)
  usePersist(KEYS.pageMeta, pageMeta)
  usePersist(KEYS.publishHistory, publishHistory)
  usePersist(KEYS.cart, cart)
  usePersist(KEYS.orders, orders)
  usePersist(KEYS.tableNumber, tableNumber)
  usePersist(KEYS.meta, meta)
  usePersist(KEYS.profile, profile)
  usePersist(KEYS.session, session)
  useEffect(() => {
    if (readStoredSeedVersion() !== SEED_VERSION) writeStorage(KEYS.version, SEED_VERSION)
  }, [])

  const recordActivity = useCallback((type, label, action = 'updated') => {
    setMeta((prev) => {
      const now = Date.now()
      const [last] = prev.activity
      let activity
      if (
        last &&
        last.type === type &&
        last.label === label &&
        last.action === action &&
        now - last.at < 60 * 1000
      ) {
        activity = [{ ...last, at: now }, ...prev.activity.slice(1)]
      } else {
        activity = [
          { id: uid('act'), type, action, label, at: now },
          ...prev.activity,
        ].slice(0, 30)
      }
      return { ...prev, lastSaved: now, activity }
    })
  }, [])

  // Edits are routed into the owning page's draft only (by changed keys),
  // so one page's draft can never contain another page's pending changes.
  const updateDraft = useCallback(
    (recipe, activity) => {
      const previousWorking = composeWorking(publishedRef.current, pageDraftsRef.current)
      const base = structuredClone(previousWorking)
      const result = recipe(base)
      const nextWorking = normalizeContent(result || base)
      const { pageDrafts: nextDrafts, touched } = routeEditToDrafts(
        { published: publishedRef.current, pageDrafts: pageDraftsRef.current },
        previousWorking,
        nextWorking,
      )
      if (touched.length) {
        pageDraftsRef.current = nextDrafts
        setPageDrafts(nextDrafts)
        writeStorage(KEYS.pageDrafts, nextDrafts)
        const now = Date.now()
        const nextMeta = { ...pageMetaRef.current }
        touched.forEach((pageId) => {
          nextMeta[pageId] = { ...(nextMeta[pageId] || {}), lastSaved: now }
        })
        pageMetaRef.current = nextMeta
        setPageMeta(nextMeta)
      }
      if (activity) recordActivity(activity.type, activity.label, activity.action)
      return touched
    },
    [recordActivity],
  )

  const saveDraft = useCallback((pageId) => {
    writeStorage(KEYS.pageDrafts, pageDraftsRef.current)
    const now = Date.now()
    const nextMeta = { ...pageMetaRef.current }
    const ids = pageId ? [pageId] : Object.keys(pageDraftsRef.current)
    ids.forEach((id) => {
      nextMeta[id] = { ...(nextMeta[id] || {}), lastSaved: now }
    })
    pageMetaRef.current = nextMeta
    setPageMeta(nextMeta)
    setMeta((prev) => ({ ...prev, lastSaved: now }))
  }, [])

  // Publishes ONLY the given page. There is deliberately no Publish All.
  const publish = useCallback((pageId) => {
    if (!pageId) return null
    const result = publishPageSlice(
      {
        published: publishedRef.current,
        pageDrafts: pageDraftsRef.current,
        pageMeta: pageMetaRef.current,
        history: historyRef.current,
      },
      pageId,
    )
    if (!result) return null
    publishedRef.current = result.published
    pageDraftsRef.current = result.pageDrafts
    pageMetaRef.current = result.pageMeta
    historyRef.current = result.history
    setPublished(result.published)
    setPageDrafts(result.pageDrafts)
    setPageMeta(result.pageMeta)
    setPublishHistory(result.history)
    writeStorage(KEYS.content, result.published)
    writeStorage(KEYS.pageDrafts, result.pageDrafts)
    writeStorage(KEYS.pageMeta, result.pageMeta)
    writeStorage(KEYS.publishHistory, result.history)
    setMeta((prev) => ({
      ...prev,
      lastSaved: Date.now(),
      lastPublished: Date.now(),
      activity: [
        {
          id: uid('act'),
          type: pageId,
          action: 'published',
          label: `Published ${result.entry.pageName}`,
          at: Date.now(),
        },
        ...prev.activity,
      ].slice(0, 30),
    }))
    return result.entry
  }, [])

  const discardDraft = useCallback((pageId) => {
    const next = { ...pageDraftsRef.current }
    if (pageId) delete next[pageId]
    else Object.keys(next).forEach((key) => delete next[key])
    pageDraftsRef.current = next
    setPageDrafts(next)
    writeStorage(KEYS.pageDrafts, next)
  }, [])

  const restoreDraft = useCallback((pageId, slice) => {
    if (!pageId || !slice) return
    const next = { ...pageDraftsRef.current, [pageId]: structuredClone(slice) }
    pageDraftsRef.current = next
    setPageDrafts(next)
    writeStorage(KEYS.pageDrafts, next)
  }, [])

  const exportData = useCallback(() => ({
    app: 'agus-restaurant',
    exportedAt: new Date().toISOString(),
    published: publishedRef.current,
    pageDrafts: pageDraftsRef.current,
    pageMeta: pageMetaRef.current,
    publishHistory: historyRef.current,
    orders: readStorage(KEYS.orders, []),
    cart: cartRef.current,
  }), [])

  const importData = useCallback((data) => {
    if (!data || data.app !== 'agus-restaurant' || !data.published) return false
    const nextPublished = normalizeContent(data.published)
    const nextDrafts = data.pageDrafts && typeof data.pageDrafts === 'object' ? data.pageDrafts : {}
    const nextMeta = data.pageMeta && typeof data.pageMeta === 'object' ? data.pageMeta : {}
    const nextHistory = Array.isArray(data.publishHistory) ? data.publishHistory : []
    publishedRef.current = nextPublished
    pageDraftsRef.current = nextDrafts
    pageMetaRef.current = nextMeta
    historyRef.current = nextHistory
    setPublished(nextPublished)
    setPageDrafts(nextDrafts)
    setPageMeta(nextMeta)
    setPublishHistory(nextHistory)
    writeStorage(KEYS.content, nextPublished)
    writeStorage(KEYS.pageDrafts, nextDrafts)
    writeStorage(KEYS.pageMeta, nextMeta)
    writeStorage(KEYS.publishHistory, nextHistory)
    if (Array.isArray(data.orders)) { setOrders(data.orders); writeStorage(KEYS.orders, data.orders) }
    return true
  }, [])

  const resetDemoData = useCallback(() => {
    const seed = createSeedContent()
    publishedRef.current = seed
    pageDraftsRef.current = {}
    pageMetaRef.current = {}
    historyRef.current = []
    setPublished(seed)
    setPageDrafts({})
    setPageMeta({})
    setPublishHistory([])
    writeStorage(KEYS.content, seed)
    writeStorage(KEYS.version, SEED_VERSION)
    writeStorage(KEYS.pageDrafts, {})
    writeStorage(KEYS.pageMeta, {})
    writeStorage(KEYS.publishHistory, [])
    removeStorage(KEYS.draft)
    setMeta(createSeedMeta())
  }, [])

  const addToCart = useCallback((food) => {
    if (!food || food.available === false) return false
    setCart((prev) => {
      const existing = prev.find((item) => item.foodId === food.id)
      if (existing) {
        return prev.map((item) => (item.foodId === food.id ? { ...item, qty: Math.min(99, item.qty + 1) } : item))
      }
      return [
        ...prev,
        {
          foodId: food.id,
          nameEn: food.nameEn,
          nameAr: food.nameAr,
          image: food.image,
          price: Number(food.price) || 0,
          calories: food.calories ?? null,
          qty: 1,
        },
      ]
    })
    return true
  }, [])

  const recalcLine = useCallback((line, qty) => {
    if (line?.kind !== 'package') return { ...line, qty }
    const published = publishedRef.current
    const pkg = (published.packages || []).find(
      (item) => item.id === (line.packageId || line.packageSnapshot?.packageId),
    )
    if (!pkg) return { ...line, qty }
    const foodsById = Object.fromEntries((published.foods || []).map((food) => [food.id, food]))
    return recalculatePackageLine(line, pkg, qty, foodsById)
  }, [])

  const addPackageToCart = useCallback((snapshotLine) => {
    if (!snapshotLine || snapshotLine.kind !== 'package') return false
    // Identical configurations combine into one line so quantity offers
    // qualify on the combined quantity.
    const key = packageSelectionsKey(
      snapshotLine.packageId || snapshotLine.packageSnapshot?.packageId,
      selectionsFromSnapshot(snapshotLine.packageSnapshot),
    )
    const existing = cartRef.current.find(
      (item) => item.kind === 'package' &&
        packageSelectionsKey(
          item.packageId || item.packageSnapshot?.packageId,
          selectionsFromSnapshot(item.packageSnapshot),
        ) === key,
    )
    if (existing) {
      const combined = Math.min(99, existing.qty + snapshotLine.qty)
      const next = cartRef.current.map((item) =>
        item.foodId === existing.foodId ? recalcLine(existing, combined) : item)
      cartRef.current = next
      setCart(next)
      writeStorage(KEYS.cart, next)
      return true
    }
    const next = [...cartRef.current, snapshotLine]
    cartRef.current = next
    setCart(next)
    writeStorage(KEYS.cart, next)
    return true
  }, [recalcLine])

  const setCartQty = useCallback((foodId, qty) => {
    const nextQty = Math.min(99, Math.max(0, Math.floor(Number(qty) || 0)))
    // Package lines recalculate offers/free items/tier price at the new
    // quantity instead of keeping a stale snapshot.
    const next = nextQty === 0
      ? cartRef.current.filter((item) => item.foodId !== foodId)
      : cartRef.current.map((item) => (item.foodId === foodId ? recalcLine(item, nextQty) : item))
    cartRef.current = next
    setCart(next)
    writeStorage(KEYS.cart, next)
  }, [recalcLine])

  const removeFromCart = useCallback((foodId) => {
    setCart((prev) => prev.filter((item) => item.foodId !== foodId))
  }, [])

  const clearCart = useCallback(() => {
    cartRef.current = []
    setCart([])
    setCartNotice(null)
  }, [])

  const setCartItems = useCallback((items) => {
    const next = (Array.isArray(items) ? items : []).map((item) => ({ ...item, qty: Math.min(99, Math.max(1, Number(item.qty) || 1)) }))
    cartRef.current = next
    setCart(next)
    writeStorage(KEYS.cart, next)
  }, [])
  const replaceCartLine = useCallback((lineId, nextLine) => {
    const existing = cartRef.current.find((item) => (item.lineId || item.foodId) === lineId)
    if (!existing) return false
    if ((existing.packageId || existing.packageSnapshot?.packageId) !==
        (nextLine.packageId || nextLine.packageSnapshot?.packageId)) return false
    const next = cartRef.current.map((item) =>
      (item.lineId || item.foodId) === lineId
        ? { ...nextLine, foodId: item.foodId, lineId: item.lineId || nextLine.lineId }
        : item)
    cartRef.current = next
    setCart(next)
    writeStorage(KEYS.cart, next)
    return true
  }, [])
  const setOrderNote = useCallback((value) => {
    const next = String(value ?? '').slice(0, 240)
    orderNoteRef.current = next
    setOrderNoteState(next)
    writeStorage(KEYS.orderNote, next)
  }, [])

  const setTableNumber = useCallback((value) => {
    const next = String(value ?? '').slice(0, 12)
    tableNumberRef.current = next
    setTableNumberState(next)
  }, [])
  const dismissCartNotice = useCallback(() => setCartNotice(null), [])

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart])
  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * (Number(item.price) || 0), 0),
    [cart],
  )

  // Revalidate against published content first: unavailable lines are
  // removed and price changes are applied to the cart, then confirmation
  // stops (returns null) with a cartNotice so the guest reviews the updated
  // cart/total and confirms again — never a silent price/availability swap
  // on the waiter screen. A clean cart confirms as before.
  const confirmOrder = useCallback((options) => {
    if (confirmLock.current) return null
    if (!cartRef.current.length) return null
    const result = revalidateCart(cartRef.current, publishedRef.current, {
      packageUnitPrice: unitPriceFor,
      packageAvailable: (pkg) => promotionStatus(pkg).available,
    })
    if (result.changed) {
      cartRef.current = result.items
      setCart(result.items)
      writeStorage(KEYS.cart, result.items)
      setCartNotice({
        removed: result.removed,
        priceChanges: result.priceChanges,
        at: Date.now(),
      })
      return null
    }
    confirmLock.current = true
    const items = result.items.map((item) => ({
      foodId: item.foodId,
      kind: item.kind || 'food',
      packageId: item.packageId || null,
      packageSnapshot: item.packageSnapshot || null,
      nameEn: item.nameEn,
      nameAr: item.nameAr,
      image: item.image,
      price: Number(item.price) || 0,
      calories: item.calories ?? null,
      qty: item.qty,
      subtotal: (Number(item.price) || 0) * item.qty,
    }))
    const total = items.reduce((sum, item) => sum + item.subtotal, 0)
    const table =
      options && typeof options === 'object' && 'tableNumber' in options
        ? sanitizeTableNumber(options.tableNumber)
        : sanitizeTableNumber(tableNumberRef.current)
    const branch = branchSnapshotForOrder(
      publishedRef.current.branchesList,
      options && typeof options === 'object' ? options.branchId : null,
    )
    const order = {
      id: uid('ord'),
      code: uniqueOrderCode(ordersRef.current),
      createdAt: new Date().toISOString(),
      branchId: branch?.id || null,
      branch,
      staffSeenAt: null,
      tableNumber: table || null,
      note: (options && typeof options === 'object' && 'note' in options ? String(options.note || '') : orderNoteRef.current).slice(0, 240) || null,
      items,
      total,
    }
    ordersRef.current = [order, ...ordersRef.current]
    setOrders(ordersRef.current)
    writeStorage(KEYS.orders, ordersRef.current)
    cartRef.current = []
    setCart([])
    writeStorage(KEYS.cart, [])
    setCartNotice(null)
    tableNumberRef.current = ''
    setTableNumberState('')
    orderNoteRef.current = ''
    setOrderNoteState('')
    writeStorage(KEYS.orderNote, '')
    window.setTimeout(() => {
      confirmLock.current = false
    }, 900)
    return order
  }, [])

  // Guest taps "Done — staff has seen this" on the show-to-staff screen.
  // Persisted on the order so reopening it shows the seen state.
  const markOrderStaffSeen = useCallback((orderId) => {
    const existing = ordersRef.current.find((item) => item.id === orderId)
    if (!existing) return false
    if (existing.staffSeenAt) return true
    const next = ordersRef.current.map((item) =>
      item.id === orderId ? { ...item, staffSeenAt: new Date().toISOString() } : item)
    ordersRef.current = next
    setOrders(next)
    writeStorage(KEYS.orders, next)
    return true
  }, [])

  const login = useCallback(
    (email, password) => {
      const cleanEmail = String(email || '').trim().toLowerCase()
      const cleanPassword = String(password || '')
      if (!cleanEmail || !cleanPassword) {
        return { ok: false, error: 'Please enter your email and password.' }
      }
      if (cleanEmail !== profile.email.toLowerCase() || cleanPassword !== profile.password) {
        return { ok: false, error: 'The email or password is incorrect.' }
      }
      const nextSession = {
        name: profile.name,
        email: profile.email,
        role: profile.role,
        loginAt: new Date().toISOString(),
      }
      setSession(nextSession)
      writeStorage(KEYS.session, nextSession)
      return { ok: true }
    },
    [profile],
  )

  const logout = useCallback(() => {
    setSession(null)
    setCartOpen(false)
    removeStorage(KEYS.session)
  }, [])

  const updateProfile = useCallback((next) => {
    setProfileState((prev) => ({ ...prev, ...next }))
    setSession((prev) =>
      prev
        ? { ...prev, name: next.name ?? prev.name, email: next.email ?? prev.email, role: next.role ?? prev.role }
        : prev,
    )
  }, [])

  const setTheme = useCallback((next) => {
    if (['light', 'dark', 'system'].includes(next)) setThemeState(next)
  }, [])

  const openCart = useCallback(() => setCartOpen(true), [])
  const closeCart = useCallback(() => setCartOpen(false), [])

  const working = useMemo(() => composeWorking(published, pageDrafts), [published, pageDrafts])
  const draft = Object.keys(pageDrafts).length ? working : null
  const previewParam = new URLSearchParams(location.search).get('preview')
  const previewDraft = Boolean(session) && Boolean(previewParam)
  const publicContent = useMemo(() => {
    if (!previewDraft) return published
    if (previewParam === 'draft') return working
    // ?preview=<pageId> previews only that page's draft over published.
    return pageDrafts[previewParam]
      ? composeWorking(published, { [previewParam]: pageDrafts[previewParam] })
      : published
  }, [previewDraft, previewParam, published, working, pageDrafts])
  const pageStatuses = useMemo(
    () => ADMIN_PAGES.map((page) => pageStatus(published, pageDrafts, pageMeta, page.id)),
    [published, pageDrafts, pageMeta],
  )
  const hasPageDraft = useCallback(
    (pageId) => pageHasPending(published, pageDrafts, pageId),
    [published, pageDrafts],
  )

  const isSectionActive = useCallback(
    (type, content = publicContent) =>
      Boolean(content.homepageSections?.find((section) => section.type === type && section.active)),
    [publicContent],
  )

  const value = useMemo(
    () => ({
      storageOk: storageProbeOk && !storageWarning,
      storageWarning,
      dismissStorageWarning,
      published,
      draft,
      pageDrafts,
      pageMeta,
      publishHistory,
      pageStatuses,
      hasPageDraft,
      working,
      publicContent,
      previewDraft,
      previewPage: previewParam && previewParam !== 'draft' ? previewParam : null,
      hasDraft: pageStatuses.some((status) => status.pending),
      resolvedTheme,
      theme,
      setTheme,
      updateDraft,
      saveDraft,
      publish,
      discardDraft,
      restoreDraft,
      exportData,
      importData,
      resetDemoData,
      recordActivity,
      meta,
      cart,
      cartCount,
      cartTotal,
      cartNotice,
      dismissCartNotice,
      tableNumber,
      setTableNumber,
      orderNote,
      setOrderNote,
      addToCart,
      addPackageToCart,
      setCartQty,
      removeFromCart,
      clearCart,
      setCartItems,
      replaceCartLine,
      confirmOrder,
      markOrderStaffSeen,
      cartOpen,
      openCart,
      closeCart,
      orders,
      session,
      profile,
      login,
      logout,
      updateProfile,
      isSectionActive,
      defaultLogo: DEFAULT_LOGO,
    }),
    [
      storageProbeOk,
      storageWarning,
      dismissStorageWarning,
      published,
      draft,
      pageDrafts,
      pageMeta,
      publishHistory,
      pageStatuses,
      hasPageDraft,
      working,
      publicContent,
      previewDraft,
      previewParam,
      resolvedTheme,
      theme,
      setTheme,
      updateDraft,
      saveDraft,
      publish,
      discardDraft,
      restoreDraft,
      exportData,
      importData,
      resetDemoData,
      recordActivity,
      meta,
      cart,
      cartCount,
      cartTotal,
      cartNotice,
      dismissCartNotice,
      tableNumber,
      setTableNumber,
      orderNote,
      setOrderNote,
      addToCart,
      addPackageToCart,
      setCartQty,
      removeFromCart,
      clearCart,
      setCartItems,
      replaceCartLine,
      confirmOrder,
      markOrderStaffSeen,
      cartOpen,
      openCart,
      closeCart,
      orders,
      session,
      profile,
      login,
      logout,
      updateProfile,
      isSectionActive,
    ],
  )

  return (
    <StoreContext.Provider value={value}>
      {children}
      {storageWarning ? (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-[1300] mx-auto flex max-w-md items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 shadow-lift dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
          <div className="min-w-0 flex-1 text-xs leading-5">
            <p className="font-semibold">Could not save on this device</p>
            <p>
              {storageWarning.message} Your latest changes may be lost when you leave this page.
            </p>
            <p className="arabic text-right">تعذّر الحفظ على هذا الجهاز. قد تُفقد أحدث التغييرات.</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss storage warning"
            onClick={dismissStorageWarning}
            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold transition hover:bg-amber-100 dark:hover:bg-amber-900 focus-ring"
          >
            OK
          </button>
        </div>
      ) : null}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within AppProvider')
  return ctx
}

export function usePublicContent() {
  const { publicContent } = useStore()
  return publicContent
}
