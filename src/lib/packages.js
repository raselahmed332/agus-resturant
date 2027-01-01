// Universal Package Builder + Promotion scheduling logic (Fixing Lists #4/#5).
// Pure functions shared by Package Cards, Package Details, Highlights and
// the cart snapshot, so pricing/scheduling rules exist exactly once.

export const RESTAURANT_TIMEZONE = 'Asia/Riyadh'
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const money = (value) => Math.round((Number(value) || 0) * 100) / 100

export function emptySchedule() {
  return {
    weekdays: { enabled: false, days: [] },
    dateRange: { enabled: false, start: '', end: '' },
    dailyTime: { enabled: false, start: '11:00', end: '17:00' },
  }
}

export function normalizePackage(pkg) {
  if (!pkg || typeof pkg !== 'object') return null
  const schedule = pkg.schedule || {}
  return {
    id: pkg.id,
    nameEn: pkg.nameEn || '',
    nameAr: pkg.nameAr || '',
    descEn: pkg.descEn || '',
    descAr: pkg.descAr || '',
    image: pkg.image || '',
    price: Number(pkg.price) || 0,
    pricingMode: pkg.pricingMode === 'quantity' ? 'quantity' : 'fixed',
    quantityTiers: Array.isArray(pkg.quantityTiers) ? pkg.quantityTiers : [],
    active: pkg.active !== false,
    paused: Boolean(pkg.paused),
    order: Number(pkg.order) || 0,
    sectionId: pkg.sectionId || '',
    fixedItemsEnabled: pkg.fixedItemsEnabled !== false,
    fixedItems: Array.isArray(pkg.fixedItems) ? pkg.fixedItems : [],
    selectionGroups: Array.isArray(pkg.selectionGroups) ? pkg.selectionGroups : [],
    optionalItems: Array.isArray(pkg.optionalItems) ? pkg.optionalItems : [],
    freeItems: Array.isArray(pkg.freeItems) ? pkg.freeItems : [],
    quantityOffers: Array.isArray(pkg.quantityOffers) ? pkg.quantityOffers : [],
    offerRule: pkg.offerRule === 'tier' ? 'tier' : 'stack',
    promo: {
      titleEn: '', titleAr: '', badgeEn: '', badgeAr: '',
      messageEn: '', messageAr: '', showOnCard: true, showOnDetails: true,
      ...(pkg.promo || {}),
    },
    cardDisplay: {
      image: true, description: true, price: true, badge: true, message: true,
      included: true, selection: true, freeItems: true, quantityOffers: true, validity: true,
      ...(pkg.cardDisplay || {}),
    },
    highlight: {
      home: false, menu: false, order: 1, layout: 'slider',
      image: '', titleEn: '', titleAr: '', descEn: '', descAr: '',
      messageEn: '', messageAr: '',
      homeContent: {}, menuContent: {},
      ...(pkg.highlight || {}),
    },
    schedule: {
      weekdays: { ...emptySchedule().weekdays, ...(schedule.weekdays || {}) },
      dateRange: { ...emptySchedule().dateRange, ...(schedule.dateRange || {}) },
      dailyTime: { ...emptySchedule().dailyTime, ...(schedule.dailyTime || {}) },
    },
    expiredBehavior: pkg.expiredBehavior === 'show' ? 'show' : 'hide',
  }
}

export function normalizePackages(list) {
  return (Array.isArray(list) ? list : []).map(normalizePackage).filter((pkg) => pkg && pkg.id)
}

export function normalizeMenuSections(list) {
  return (Array.isArray(list) ? list : [])
    .filter((section) => section && section.id)
    .map((section) => ({
      id: section.id,
      nameEn: section.nameEn || '',
      nameAr: section.nameAr || '',
      descEn: section.descEn || '',
      descAr: section.descAr || '',
      active: section.active !== false,
      order: Number(section.order) || 0,
    }))
}

// --- Asia/Riyadh schedule evaluation -------------------------------------

export function riyadhParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: RESTAURANT_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value || ''
  const hour = Number(get('hour')) % 24
  const minute = Number(get('minute'))
  return {
    weekday: get('weekday'),
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: hour * 60 + minute,
    time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

function timeToMinutes(value) {
  const [h, m] = String(value || '').split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  return (h % 24) * 60 + m
}

function previousWeekday(weekday) {
  const index = WEEKDAYS.indexOf(weekday)
  return WEEKDAYS[(index + 6) % 7]
}

// Returns { status, available, expired, reason }
// status: 'inactive' | 'paused' | 'expired' | 'unavailable' | 'available'
// Manual inactive/paused override every schedule rule. Enabled schedule
// rules combine with AND; disabled rules never restrict.
export function promotionStatus(rawPkg, now = new Date()) {
  const pkg = normalizePackage(rawPkg)
  if (!pkg || !pkg.active) return { status: 'inactive', available: false, expired: false, reason: 'Inactive' }
  if (pkg.paused) return { status: 'paused', available: false, expired: false, reason: 'Paused' }

  const parts = riyadhParts(now)
  const { weekdays, dateRange, dailyTime } = pkg.schedule

  if (dateRange.enabled && dateRange.end && parts.date > dateRange.end) {
    return { status: 'expired', available: false, expired: true, reason: 'Expired' }
  }
  if (dateRange.enabled && dateRange.start && parts.date < dateRange.start) {
    return { status: 'unavailable', available: false, expired: false, reason: 'Not started yet' }
  }

  let overnightCarry = false
  if (dailyTime.enabled) {
    const start = timeToMinutes(dailyTime.start)
    const end = timeToMinutes(dailyTime.end)
    if (start !== null && end !== null && start !== end) {
      if (start < end) {
        if (parts.minutes < start || parts.minutes >= end) {
          return { status: 'unavailable', available: false, expired: false, reason: 'Outside offer hours' }
        }
      } else {
        // Crosses midnight, e.g. 22:00-02:00. After midnight belongs to the
        // previous day's window (for weekday/date checks).
        if (parts.minutes >= start) {
          overnightCarry = false
        } else if (parts.minutes < end) {
          overnightCarry = true
        } else {
          return { status: 'unavailable', available: false, expired: false, reason: 'Outside offer hours' }
        }
      }
    }
  }

  if (weekdays.enabled && Array.isArray(weekdays.days) && weekdays.days.length) {
    const effectiveDay = overnightCarry ? previousWeekday(parts.weekday) : parts.weekday
    if (!weekdays.days.includes(effectiveDay)) {
      return { status: 'unavailable', available: false, expired: false, reason: 'Not available today' }
    }
  }

  return { status: 'available', available: true, expired: false, reason: 'Available now' }
}

export function isPromotionAvailable(pkg, now = new Date()) {
  return promotionStatus(pkg, now).available
}

// Customer visibility in menu sections / cards.
// Inactive and paused never show. Expired follows the admin setting.
// Schedule-unavailable (wrong day/time, not started) shows as not available
// in its section so customers can see the offer and its conditions, but it
// can never be ordered and never appears as an active highlight.
export function packageVisibility(rawPkg, now = new Date()) {
  const pkg = normalizePackage(rawPkg)
  const state = promotionStatus(pkg, now)
  if (state.status === 'inactive' || state.status === 'paused') {
    return { visible: false, orderable: false, ...state }
  }
  if (state.expired && pkg.expiredBehavior === 'hide') {
    return { visible: false, orderable: false, ...state }
  }
  return { visible: true, orderable: state.available, ...state }
}

// Highlights follow real availability. Expired highlights follow the same
// hide/show setting; paused/inactive/schedule-unavailable never highlight.
export function highlightVisible(rawPkg, place, now = new Date()) {
  const pkg = normalizePackage(rawPkg)
  if (!pkg) return false
  if (place === 'home' && !pkg.highlight.home) return false
  if (place === 'menu' && !pkg.highlight.menu) return false
  const state = promotionStatus(pkg, now)
  if (state.available) return true
  if (state.expired && pkg.expiredBehavior === 'show') return true
  return false
}

export function scheduleSummary(rawPkg) {
  const pkg = normalizePackage(rawPkg)
  if (!pkg) return ''
  const parts = []
  const { weekdays, dateRange, dailyTime } = pkg.schedule
  if (weekdays.enabled && weekdays.days?.length) {
    parts.push(weekdays.days.length === 7 ? 'Every day' : weekdays.days.join(', '))
  }
  if (dateRange.enabled && (dateRange.start || dateRange.end)) {
    parts.push(`${dateRange.start || '…'} to ${dateRange.end || '…'}`)
  }
  if (dailyTime.enabled) parts.push(`${dailyTime.start}–${dailyTime.end} (Asia/Riyadh)`)
  return parts.join(' · ')
}

// --- Selection, pricing, offers -------------------------------------------
// selections shape: { groups: { [groupId]: { [foodId]: qty } },
//                     optional: { [foodId]: qty } }

export function groupLimits(group) {
  const exact = group.exact === null || group.exact === undefined || group.exact === ''
    ? null
    : Number(group.exact)
  if (exact !== null && Number.isFinite(exact)) return { min: exact, max: exact, exact }
  return {
    min: Math.max(0, Number(group.min) || 0),
    max: group.max === null || group.max === undefined || group.max === ''
      ? Infinity
      : Math.max(0, Number(group.max) || 0),
    exact: null,
  }
}

export function validateSelections(rawPkg, selections = {}) {
  const pkg = normalizePackage(rawPkg)
  const errors = []
  if (!pkg) return { ok: false, errors: ['Package not found'] }
  pkg.selectionGroups.forEach((group) => {
    const chosen = selections.groups?.[group.id] || {}
    const entries = Object.entries(chosen).filter(([, qty]) => Number(qty) > 0)
    const total = entries.reduce((sum, [, qty]) => sum + Number(qty), 0)
    const { min, max, exact } = groupLimits(group)
    const name = group.nameEn || 'Selection'
    if (exact !== null && total !== exact) {
      errors.push(`${name}: choose exactly ${exact} (currently ${total})`)
    } else {
      if (total < min) errors.push(`${name}: choose at least ${min} (currently ${total})`)
      if (total > max) errors.push(`${name}: choose at most ${max} (currently ${total})`)
    }
    const allowed = new Set((group.items || []).map((item) => item.foodId))
    entries.forEach(([foodId, qty]) => {
      if (!allowed.has(foodId)) errors.push(`${name}: an item is not part of this group`)
      const repeatLimit = group.allowRepeat
        ? (group.repeatLimit ? Number(group.repeatLimit) : Infinity)
        : 1
      if (Number(qty) > repeatLimit) {
        errors.push(
          group.allowRepeat
            ? `${name}: the same item can be selected at most ${repeatLimit} times`
            : `${name}: the same item cannot be selected more than once`,
        )
      }
    })
  })
  ;(pkg.optionalItems || []).forEach((item) => {
    const qty = Number(selections.optional?.[item.foodId] || 0)
    const maxQty = item.maxQty ? Number(item.maxQty) : Infinity
    if (qty > maxQty) errors.push(`Optional item quantity cannot exceed ${maxQty}`)
  })
  return { ok: errors.length === 0, errors }
}

export function unitPriceFor(rawPkg, quantity = 1) {
  const pkg = normalizePackage(rawPkg)
  if (!pkg) return 0
  if (pkg.pricingMode === 'quantity' && pkg.quantityTiers.length) {
    const tiers = [...pkg.quantityTiers]
      .filter((tier) => Number(tier.minQty) > 0)
      .sort((a, b) => Number(a.minQty) - Number(b.minQty))
    let price = pkg.price
    tiers.forEach((tier) => {
      if (quantity >= Number(tier.minQty)) price = Number(tier.unitPrice) || 0
    })
    return money(price)
  }
  return money(pkg.price)
}

function foodLine(foodsById, foodId, qty, extraCharge = 0) {
  const food = foodsById?.[foodId] || {}
  return {
    foodId,
    nameEn: food.nameEn || foodId,
    nameAr: food.nameAr || '',
    image: food.image || '',
    qty: Number(qty) || 0,
    extraCharge: money(extraCharge),
  }
}

export function calculatePackage(rawPkg, selections = {}, quantity = 1, foodsById = {}) {
  const pkg = normalizePackage(rawPkg)
  const qty = Math.max(1, Math.floor(Number(quantity) || 1))
  if (!pkg) return null

  const selectedLines = []
  let extraPerPackage = 0
  pkg.selectionGroups.forEach((group) => {
    const chosen = selections.groups?.[group.id] || {}
    ;(group.items || []).forEach((item) => {
      const count = Number(chosen[item.foodId] || 0)
      if (count > 0) {
        const charge = money(item.extraCharge)
        extraPerPackage += charge * count
        selectedLines.push({ ...foodLine(foodsById, item.foodId, count, charge), groupId: group.id, groupNameEn: group.nameEn || '' })
      }
    })
  })

  const optionalLines = []
  ;(pkg.optionalItems || []).forEach((item) => {
    const count = Number(selections.optional?.[item.foodId] || 0)
    if (count > 0) {
      const charge = money(item.extraCharge)
      extraPerPackage += charge * count
      optionalLines.push(foodLine(foodsById, item.foodId, count, charge))
    }
  })

  const baseUnitPrice = unitPriceFor(pkg, qty)
  const unitPrice = money(baseUnitPrice + extraPerPackage)
  const total = money(unitPrice * qty)

  const fixedLines = pkg.fixedItemsEnabled
    ? (pkg.fixedItems || []).map((item) => foodLine(foodsById, item.foodId, Number(item.qty) || 1))
    : []

  // Free items configured on the package apply per package ordered.
  const freeLines = (pkg.freeItems || []).map((item) => ({
    ...foodLine(foodsById, item.foodId, (Number(item.qty) || 1) * qty),
    source: 'package',
    conditionEn: item.conditionEn || '',
    conditionAr: item.conditionAr || '',
  }))

  // Quantity offers: 'stack' applies every qualifying offer once;
  // 'tier' applies only the highest qualifying tier.
  const qualifying = (pkg.quantityOffers || [])
    .filter((offer) => qty >= (Number(offer.minQty) || Infinity))
    .sort((a, b) => Number(a.minQty) - Number(b.minQty))
  const appliedOffers = pkg.offerRule === 'tier' ? qualifying.slice(-1) : qualifying
  const offerFreeLines = []
  appliedOffers.forEach((offer) => {
    ;(offer.freeItems || []).forEach((item) => {
      offerFreeLines.push({
        ...foodLine(foodsById, item.foodId, Number(item.qty) || 1),
        source: 'quantity-offer',
        offerId: offer.id,
        messageEn: offer.messageEn || '',
        messageAr: offer.messageAr || '',
      })
    })
  })

  return {
    quantity: qty,
    baseUnitPrice,
    extraPerPackage: money(extraPerPackage),
    unitPrice,
    total,
    fixedLines,
    selectedLines,
    optionalLines,
    freeLines: [...freeLines, ...offerFreeLines],
    appliedOffers: appliedOffers.map((offer) => ({
      id: offer.id,
      minQty: Number(offer.minQty) || 0,
      messageEn: offer.messageEn || '',
      messageAr: offer.messageAr || '',
    })),
  }
}

// Immutable cart snapshot: later admin edits never change a cart/order line.
export function buildPackageSnapshot(rawPkg, selections, quantity, foodsById) {
  const pkg = normalizePackage(rawPkg)
  const calc = calculatePackage(pkg, selections, quantity, foodsById)
  if (!pkg || !calc) return null
  return {
    kind: 'package',
    packageId: pkg.id,
    foodId: `pkg_${pkg.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    nameEn: pkg.nameEn,
    nameAr: pkg.nameAr,
    image: pkg.image,
    price: calc.unitPrice,
    qty: calc.quantity,
    calories: null,
    packageSnapshot: {
      packageId: pkg.id,
      nameEn: pkg.nameEn,
      nameAr: pkg.nameAr,
      image: pkg.image,
      baseUnitPrice: calc.baseUnitPrice,
      extraPerPackage: calc.extraPerPackage,
      unitPrice: calc.unitPrice,
      quantity: calc.quantity,
      total: calc.total,
      fixedItems: calc.fixedLines,
      selectedItems: calc.selectedLines,
      optionalItems: calc.optionalLines,
      freeItems: calc.freeLines,
      appliedOffers: calc.appliedOffers,
      promoMessageEn: pkg.promo.messageEn || '',
      promoMessageAr: pkg.promo.messageAr || '',
      scheduleSummary: scheduleSummary(pkg),
    },
  }
}

export function packagesForSection(packages, sectionId) {
  return normalizePackages(packages)
    .filter((pkg) => pkg.sectionId === sectionId)
    .sort((a, b) => a.order - b.order || a.nameEn.localeCompare(b.nameEn))
}

export function highlightedPackages(packages, place, now = new Date()) {
  return normalizePackages(packages)
    .filter((pkg) => highlightVisible(pkg, place, now))
    .sort((a, b) => (a.highlight.order || 0) - (b.highlight.order || 0) || a.order - b.order)
}
