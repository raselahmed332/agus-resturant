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
import { KEYS, SEED_VERSION, readStorage, removeStorage, isStorageAvailable, writeStorage } from '../lib/storage'
import { createSeedContent, createSeedMeta, DEMO_ADMIN, DEFAULT_LOGO } from '../data/seed'
import { uid } from '../lib/utils'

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

function getInitialDraft() {
  const stored = readStorage(KEYS.draft, null)
  if (!stored) return null
  const migrated = migrateMenuContent(stored)
  if (migrated !== stored) writeStorage(KEYS.draft, migrated)
  return normalizeContent(migrated)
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
  )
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

export function AppProvider({ children }) {
  const location = useLocation()
  const [published, setPublished] = useState(getInitialContent)
  const [draft, setDraft] = useState(getInitialDraft)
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
  const [storageOk] = useState(isStorageAvailable)

  const publishedRef = useRef(published)
  const cartRef = useRef(cart)
  const confirmLock = useRef(false)
  useEffect(() => {
    publishedRef.current = published
  }, [published])
  useEffect(() => {
    cartRef.current = cart
  }, [cart])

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

  useEffect(() => {
    writeStorage(KEYS.theme, theme)
  }, [theme])
  useEffect(() => {
    writeStorage(KEYS.content, published)
  }, [published])
  useEffect(() => {
    if (draft) writeStorage(KEYS.draft, draft)
  }, [draft])
  useEffect(() => {
    writeStorage(KEYS.cart, cart)
  }, [cart])
  useEffect(() => {
    writeStorage(KEYS.orders, orders)
  }, [orders])
  useEffect(() => {
    writeStorage(KEYS.meta, meta)
  }, [meta])
  useEffect(() => {
    writeStorage(KEYS.profile, profile)
  }, [profile])
  useEffect(() => {
    writeStorage(KEYS.version, SEED_VERSION)
  }, [])
  useEffect(() => {
    if (session) writeStorage(KEYS.session, session)
    else removeStorage(KEYS.session)
  }, [session])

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

  const updateDraft = useCallback(
    (recipe, activity) => {
      setDraft((prev) => {
        const base = prev ? structuredClone(prev) : structuredClone(publishedRef.current)
        const result = recipe(base)
        const next = result || base
        writeStorage(KEYS.draft, next)
        return next
      })
      if (activity) recordActivity(activity.type, activity.label, activity.action)
    },
    [recordActivity],
  )

  const saveDraft = useCallback(() => {
    setDraft((prev) => {
      if (!prev) return prev
      writeStorage(KEYS.draft, prev)
      return prev
    })
    setMeta((prev) => ({ ...prev, lastSaved: Date.now() }))
  }, [])

  const publish = useCallback(() => {
    const source = draft || publishedRef.current
    const snapshot = structuredClone(source)
    setPublished(snapshot)
    setDraft(null)
    writeStorage(KEYS.content, snapshot)
    removeStorage(KEYS.draft)
    setMeta((prev) => ({
      ...prev,
      lastSaved: Date.now(),
      lastPublished: Date.now(),
      activity: [
        { id: uid('act'), type: 'homepage', action: 'published', label: 'Published website content', at: Date.now() },
        ...prev.activity,
      ].slice(0, 30),
    }))
  }, [draft])

  const discardDraft = useCallback(() => {
    setDraft(null)
    removeStorage(KEYS.draft)
  }, [])

  const resetDemoData = useCallback(() => {
    const seed = createSeedContent()
    setPublished(seed)
    setDraft(null)
    writeStorage(KEYS.content, seed)
    writeStorage(KEYS.version, SEED_VERSION)
    removeStorage(KEYS.draft)
    setMeta(createSeedMeta())
  }, [])

  const addToCart = useCallback((food) => {
    if (!food || food.available === false) return false
    setCart((prev) => {
      const existing = prev.find((item) => item.foodId === food.id)
      if (existing) {
        return prev.map((item) => (item.foodId === food.id ? { ...item, qty: item.qty + 1 } : item))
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

  const setCartQty = useCallback((foodId, qty) => {
    const nextQty = Math.max(0, Number(qty) || 0)
    setCart((prev) =>
      nextQty === 0
        ? prev.filter((item) => item.foodId !== foodId)
        : prev.map((item) => (item.foodId === foodId ? { ...item, qty: nextQty } : item)),
    )
  }, [])

  const removeFromCart = useCallback((foodId) => {
    setCart((prev) => prev.filter((item) => item.foodId !== foodId))
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart])
  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * (Number(item.price) || 0), 0),
    [cart],
  )

  const confirmOrder = useCallback(() => {
    if (confirmLock.current) return null
    if (!cartRef.current.length) return null
    confirmLock.current = true
    const items = cartRef.current.map((item) => ({
      foodId: item.foodId,
      nameEn: item.nameEn,
      nameAr: item.nameAr,
      image: item.image,
      price: Number(item.price) || 0,
      calories: item.calories ?? null,
      qty: item.qty,
      subtotal: (Number(item.price) || 0) * item.qty,
    }))
    const total = items.reduce((sum, item) => sum + item.subtotal, 0)
    const order = {
      id: uid('ord'),
      createdAt: new Date().toISOString(),
      items,
      total,
    }
    setOrders((prev) => [order, ...prev])
    setCart([])
    writeStorage(KEYS.cart, [])
    window.setTimeout(() => {
      confirmLock.current = false
    }, 900)
    return order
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

  const working = draft || published
  const previewDraft =
    Boolean(session) && new URLSearchParams(location.search).get('preview') === 'draft'
  const publicContent = previewDraft && draft ? draft : published

  const isSectionActive = useCallback(
    (type, content = publicContent) =>
      Boolean(content.homepageSections?.find((section) => section.type === type && section.active)),
    [publicContent],
  )

  const value = {
    storageOk,
    published,
    draft,
    working,
    publicContent,
    previewDraft,
    hasDraft: Boolean(draft),
    resolvedTheme,
    theme,
    setTheme,
    updateDraft,
    saveDraft,
    publish,
    discardDraft,
    resetDemoData,
    recordActivity,
    meta,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    setCartQty,
    removeFromCart,
    clearCart,
    confirmOrder,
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
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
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
