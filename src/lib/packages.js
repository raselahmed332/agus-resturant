// Universal Package Builder + Promotion scheduling logic (Fixing Lists #4/#5).
// Pure functions shared by Package Cards, Package Details, Highlights and
// the cart snapshot, so pricing/scheduling rules exist exactly once.

export const RESTAURANT_TIMEZONE = 'Asia/Riyadh'
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const money = (value) => Math.round((Number(value) || 0) * 100) / 100

// Consistent active semantics: only an explicit `false` hides a record;
// legacy data missing the flag is active (same rule as the menu/cart).
export function isFoodSelectable(food) {
  return Boolean(food) && food.active !== false && food.available !== false
}

// Duplicate food rows in one list (admin error / stored data) must never
// double-charge or double-count: keep the first row per foodId.
export function uniqueFoodRows(rows) {
  const seen = new Set()
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (!row || !row.foodId || seen.has(row.foodId)) return false
    seen.add(row.foodId)
    return true
  })
}

const intQty = (value) => {
  const qty = Number(value)
  return Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0
}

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
    fixedItems: uniqueFoodRows(pkg.fixedItems),
    selectionGroups: (Array.isArray(pkg.selectionGroups) ? pkg.selectionGroups : []).map(
      (group) => ({ ...group, items: uniqueFoodRows(group?.items) }),
    ),
    optionalItems: uniqueFoodRows(pkg.optionalItems),
    freeItems: uniqueFoodRows(pkg.freeItems),
    quantityOffers: (Array.isArray(pkg.quantityOffers) ? pkg.quantityOffers : []).map(
      (offer) => ({ ...offer, freeItems: uniqueFoodRows(offer?.freeItems) }),
    ),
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
  if (exact !== null && Number.isFinite(exact)) {
    const value = Math.max(0, Math.floor(exact))
    return { min: value, max: value, exact: value }
  }
  return {
    min: Math.max(0, Math.floor(Number(group.min) || 0)),
    max: group.max === null || group.max === undefined || group.max === ''
      ? Infinity
      : Math.max(0, Math.floor(Number(group.max) || 0)),
    exact: null,
  }
}

// Per-item repeat cap. An explicit 0 means the item cannot be selected;
// only a missing/blank limit means unlimited.
export function repeatLimitFor(group) {
  if (!group?.allowRepeat) return 1
  if (group.repeatLimit === null || group.repeatLimit === undefined || group.repeatLimit === '') {
    return Infinity
  }
  const limit = Number(group.repeatLimit)
  return Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : Infinity
}

export function optionalMaxQty(item) {
  if (item?.maxQty === null || item?.maxQty === undefined || item?.maxQty === '') return Infinity
  const max = Number(item.maxQty)
  return Number.isFinite(max) ? Math.max(0, Math.floor(max)) : Infinity
}

// How many selections a group can actually supply. With a food catalogue,
// deleted / inactive / unavailable items do not count toward capacity.
export function groupCapacity(group, foodsById = null) {
  const items = uniqueFoodRows(group?.items)
  const usable = foodsById
    ? items.filter((item) => isFoodSelectable(foodsById[item.foodId]))
    : items
  const repeatLimit = repeatLimitFor(group)
  if (repeatLimit === Infinity) return usable.length ? Infinity : 0
  return usable.length * repeatLimit
}

// Apply one stepper change. Increasing is capped by the group maximum and
// repeat limit; decreasing is always allowed, even when the current total
// is already over the maximum (e.g. editing a cart package after the admin
// lowered the max) so the customer can step back down instead of being stuck.
export function applyGroupQty(group, currentSelections, foodId, nextQty) {
  const current = { ...(currentSelections || {}) }
  const previousQty = intQty(current[foodId])
  const requested = Number(nextQty)
  if (!Number.isFinite(requested)) return current
  let next = Math.max(0, Math.floor(requested))
  if (next > previousQty) {
    const { max } = groupLimits(group)
    const total = Object.values(current).reduce((sum, qty) => sum + intQty(qty), 0)
    next = Math.min(next, repeatLimitFor(group), previousQty + Math.max(0, max - total))
    if (next <= previousQty) return current
  }
  if (next === 0) delete current[foodId]
  else current[foodId] = next
  return current
}

export function validateSelections(rawPkg, selections = {}, foodsById = null) {
  const pkg = normalizePackage(rawPkg)
  const errors = []
  if (!pkg) return { ok: false, errors: ['Package not found'] }
  const checkQty = (label, qty) => {
    const value = Number(qty)
    if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) {
      errors.push(`${label}: quantity must be a whole number of 0 or more`)
      return 0
    }
    return value
  }
  const checkFood = (label, foodId) => {
    if (!foodsById) return
    const food = foodsById[foodId]
    if (!food) errors.push(`${label}: a selected item is no longer on the menu`)
    else if (!isFoodSelectable(food)) {
      errors.push(`${label}: ${food.nameEn || 'a selected item'} is currently unavailable`)
    }
  }
  pkg.selectionGroups.forEach((group) => {
    const chosen = selections.groups?.[group.id] || {}
    const name = group.nameEn || 'Selection'
    const allowed = new Set((group.items || []).map((item) => item.foodId))
    let total = 0
    Object.entries(chosen).forEach(([foodId, qty]) => {
      const value = checkQty(name, qty)
      if (value === 0) return
      total += value
      if (!allowed.has(foodId)) errors.push(`${name}: an item is not part of this group`)
      else checkFood(name, foodId)
      const repeatLimit = repeatLimitFor(group)
      if (value > repeatLimit) {
        errors.push(
          group.allowRepeat
            ? `${name}: the same item can be selected at most ${repeatLimit} times`
            : `${name}: the same item cannot be selected more than once`,
        )
      }
    })
    const { min, max, exact } = groupLimits(group)
    if (exact !== null && total !== exact) {
      errors.push(`${name}: choose exactly ${exact} (currently ${total})`)
    } else {
      if (total < min) errors.push(`${name}: choose at least ${min} (currently ${total})`)
      if (total > max) errors.push(`${name}: choose at most ${max} (currently ${total})`)
    }
  })
  const optionalIds = new Set((pkg.optionalItems || []).map((item) => item.foodId))
  Object.entries(selections.optional || {}).forEach(([foodId, qty]) => {
    const value = checkQty('Optional items', qty)
    if (value === 0) return
    if (!optionalIds.has(foodId)) {
      errors.push('Optional items: an item is not part of this package')
      return
    }
    checkFood('Optional items', foodId)
  })
  ;(pkg.optionalItems || []).forEach((item) => {
    const qty = intQty(selections.optional?.[item.foodId])
    const maxQty = optionalMaxQty(item)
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
      const count = intQty(chosen[item.foodId])
      if (count > 0) {
        const charge = money(item.extraCharge)
        extraPerPackage += charge * count
        selectedLines.push({ ...foodLine(foodsById, item.foodId, count, charge), groupId: group.id, groupNameEn: group.nameEn || '' })
      }
    })
  })

  const optionalLines = []
  ;(pkg.optionalItems || []).forEach((item) => {
    const count = intQty(selections.optional?.[item.foodId])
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
    ? (pkg.fixedItems || []).map((item) => foodLine(foodsById, item.foodId, intQty(item.qty) || 1))
    : []

  // Free items configured on the package apply per package ordered.
  const freeLines = (pkg.freeItems || []).map((item) => ({
    ...foodLine(foodsById, item.foodId, (intQty(item.qty) || 1) * qty),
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
        ...foodLine(foodsById, item.foodId, intQty(item.qty) || 1),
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

// Only customer-visible packages: a section whose packages are all
// inactive/paused/expired-hidden returns [] so the menu never renders an
// empty section heading.
export function packagesForSection(packages, sectionId, now = new Date()) {
  return normalizePackages(packages)
    .filter((pkg) => pkg.sectionId === sectionId)
    .filter((pkg) => packageVisibility(pkg, now).visible)
    .sort((a, b) => a.order - b.order || a.nameEn.localeCompare(b.nameEn))
}

export function highlightedPackages(packages, place, now = new Date()) {
  return normalizePackages(packages)
    .filter((pkg) => highlightVisible(pkg, place, now))
    .sort((a, b) => (a.highlight.order || 0) - (b.highlight.order || 0) || a.order - b.order)
}

// --- Admin package validation ----------------------------------------------
// Pure check used by the package editor (inline errors) and the publish
// gate. Errors block saving/publishing; warnings (price 0, no menu section,
// missing Arabic) are shown but the owner may still proceed.
// Each issue is { field, message }; `field` is a stable path the editor
// uses to scroll to / highlight the offending control.
export function validatePackage(rawPkg, { sections = null, foods = null } = {}) {
  const pkg = normalizePackage(rawPkg)
  const errors = []
  const warnings = []
  const err = (field, message) => errors.push({ field, message })
  const warn = (field, message) => warnings.push({ field, message })
  if (!pkg) {
    return { ok: false, errors: [{ field: 'nameEn', message: 'Package not found.' }], warnings }
  }

  const foodsById = Array.isArray(foods)
    ? Object.fromEntries(foods.filter(Boolean).map((food) => [food.id, food]))
    : null

  if (!pkg.nameEn.trim()) err('nameEn', 'English name is required.')
  if (!pkg.nameAr.trim()) warn('nameAr', 'Arabic name is empty — Arabic customers will see the English name.')
  if (!pkg.descAr.trim() && pkg.descEn.trim()) warn('descAr', 'Arabic description is empty.')

  const price = Number(rawPkg?.price)
  if (!Number.isFinite(price) || price < 0) err('price', 'Price must be 0 or more.')
  else if (price === 0) warn('price', 'Price is 0 SAR — customers can order this package for free. Set a price if that is not intended.')
  if (pkg.pricingMode === 'quantity') {
    if (!pkg.quantityTiers.length) warn('quantityTiers', 'Quantity pricing is on but there are no price tiers, so the package price is used for every quantity.')
    pkg.quantityTiers.forEach((tier, index) => {
      if (!(Number(tier.minQty) >= 1)) err(`quantityTiers.${tier.id || index}.minQty`, 'Price tier quantity must be at least 1.')
      if (!(Number(tier.unitPrice) >= 0)) err(`quantityTiers.${tier.id || index}.unitPrice`, 'Price tier unit price must be 0 or more.')
    })
  }

  if (!pkg.sectionId) {
    warn('sectionId', 'No menu section chosen — this package will not appear in any menu section.')
  } else if (Array.isArray(sections)) {
    const section = sections.find((item) => item.id === pkg.sectionId)
    if (!section) warn('sectionId', 'The chosen menu section no longer exists — pick another section.')
    else if (section.active === false) warn('sectionId', 'The chosen menu section is hidden, so this package will not show there.')
  }

  const checkFoodRows = (rows, key, label, rawRows = rows) => {
    const seen = new Set()
    ;(rawRows || []).forEach((row, index) => {
      const at = `${key}.${row?.id || index}`
      if (!row?.foodId) {
        err(`${at}.foodId`, `${label}: choose a food item.`)
        return
      }
      if (seen.has(row.foodId)) {
        err(`${at}.foodId`, `${label}: the same item is listed more than once — remove the duplicate row.`)
      }
      seen.add(row.foodId)
      if (foodsById && !foodsById[row.foodId]) {
        err(`${at}.foodId`, `${label}: this item is no longer on the menu — remove it or choose another item.`)
      } else if (foodsById && !isFoodSelectable(foodsById[row.foodId])) {
        warn(`${at}.foodId`, `${label}: ${foodsById[row.foodId].nameEn || 'this item'} is currently unavailable, so customers cannot select it.`)
      }
      if (row?.extraCharge !== undefined && !(Number(row.extraCharge) >= 0)) {
        err(`${at}.extraCharge`, `${label}: extra charge must be 0 or more.`)
      }
      if (row?.qty !== undefined && !(Number.isInteger(Number(row.qty)) && Number(row.qty) >= 1)) {
        err(`${at}.qty`, `${label}: quantity must be a whole number of at least 1.`)
      }
      if (
        row?.maxQty !== undefined && row?.maxQty !== null && row?.maxQty !== '' &&
        !(Number.isInteger(Number(row.maxQty)) && Number(row.maxQty) >= 0)
      ) {
        err(`${at}.maxQty`, `${label}: maximum quantity must be a whole number of 0 or more.`)
      }
    })
  }
  if (pkg.fixedItemsEnabled) checkFoodRows(pkg.fixedItems, 'fixedItems', 'Included items', rawPkg?.fixedItems)
  checkFoodRows(pkg.optionalItems, 'optionalItems', 'Optional items', rawPkg?.optionalItems)
  checkFoodRows(pkg.freeItems, 'freeItems', 'Free items', rawPkg?.freeItems)

  pkg.selectionGroups.forEach((group, index) => {
    const at = `selectionGroups.${group.id || index}`
    const name = group.nameEn?.trim() || `Selection group ${index + 1}`
    const min = Number(group.min) || 0
    const max = group.max === null || group.max === undefined || group.max === '' ? null : Number(group.max)
    const exact = group.exact === null || group.exact === undefined || group.exact === '' ? null : Number(group.exact)
    ;[['min', min], ['max', max], ['exact', exact]].forEach(([field, value]) => {
      if (value === null) return
      if (value < 0) err(`${at}.${field}`, `${name}: ${field === 'min' ? 'minimum' : field === 'max' ? 'maximum' : 'exact number'} cannot be below 0.`)
      else if (!Number.isInteger(value)) err(`${at}.${field}`, `${name}: selection numbers must be whole numbers.`)
    })
    if (
      group.allowRepeat && group.repeatLimit !== null && group.repeatLimit !== undefined && group.repeatLimit !== '' &&
      !(Number.isInteger(Number(group.repeatLimit)) && Number(group.repeatLimit) >= 0)
    ) {
      err(`${at}.repeatLimit`, `${name}: repeat limit must be a whole number of 0 or more.`)
    }
    if (exact === null && max !== null && min > max) {
      err(`${at}.min`, `${name}: minimum (${min}) is more than maximum (${max}). Lower the minimum or raise the maximum.`)
    }
    const needed = exact !== null ? exact : min
    const capacity = groupCapacity(group, foodsById)
    if (needed > 0 && !(group.items || []).length) {
      err(`${at}.items`, `${name}: customers must choose ${needed}, but the group has no items to choose from.`)
    } else if (needed > capacity) {
      err(
        `${at}.items`,
        `${name}: customers must choose ${needed}, but only ${capacity} selection${capacity === 1 ? '' : 's'} can be made from the available items${group.allowRepeat ? ' with the repeat limit' : ' without repeats'}. Add items, allow repeats, or lower the required number.`,
      )
    }
    if (max !== null && capacity !== Infinity && max > capacity && (group.items || []).length) {
      warn(`${at}.max`, `${name}: maximum is ${max} but only ${capacity} selection${capacity === 1 ? '' : 's'} can be made from the available items.`)
    }
    checkFoodRows(group.items, `${at}.items`, name, rawPkg?.selectionGroups?.[index]?.items)
  })

  pkg.quantityOffers.forEach((offer, index) => {
    const at = `quantityOffers.${offer.id || index}`
    if (!(Number(offer.minQty) >= 1)) err(`${at}.minQty`, 'Quantity offer: buy quantity must be at least 1.')
    if (!(offer.freeItems || []).length) warn(`${at}.freeItems`, 'Quantity offer has no free items, so it gives the customer nothing.')
    checkFoodRows(offer.freeItems, `${at}.freeItems`, 'Quantity offer free items', rawPkg?.quantityOffers?.[index]?.freeItems)
  })

  const { weekdays, dateRange, dailyTime } = pkg.schedule
  if (weekdays.enabled && !(weekdays.days || []).length) {
    err('schedule.weekdays', 'Weekly days rule is on but no day is selected — the package would never be available. Pick at least one day or turn the rule off.')
  }
  if (dateRange.enabled) {
    if (!dateRange.start && !dateRange.end) warn('schedule.dateRange', 'Date validity rule is on but no dates are set.')
    if (dateRange.start && dateRange.end && dateRange.end < dateRange.start) {
      err('schedule.dateRange.end', 'End date is before the start date.')
    }
  }
  if (dailyTime.enabled && (!dailyTime.start || !dailyTime.end)) {
    err('schedule.dailyTime', 'Daily time rule is on — set both a start and an end time.')
  }

  return { ok: errors.length === 0, errors, warnings }
}
