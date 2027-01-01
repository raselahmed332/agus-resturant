// Digital menu filtering (Fixing List #2). Search is independent of the
// category filter and works in English and Arabic.
import { packageVisibility } from './packages.js'

export function normalizeSearchText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics
    .replace(/ـ/g, '') // tatweel
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
}

// Consistent active semantics everywhere: only an explicit `false` hides a
// record. Legacy/admin data missing the flag is treated as active (the same
// rule packages, sections and cart revalidation already used).
export function isActiveRecord(record) {
  return Boolean(record) && record.active !== false
}

export function isFoodAvailable(food) {
  return Boolean(food) && food.available !== false
}

export function isFoodSelectable(food) {
  return isActiveRecord(food) && isFoodAvailable(food)
}

function searchTokens(query) {
  return normalizeSearchText(query).split(/\s+/).filter(Boolean)
}

// Light plural handling so "shrimps" finds "Shrimp" (and vice versa).
function tokenVariants(token) {
  const variants = [token]
  if (token.length > 3 && token.endsWith('es')) variants.push(token.slice(0, -2))
  if (token.length > 2 && token.endsWith('s')) variants.push(token.slice(0, -1))
  return variants
}

// Every query token must match somewhere in the fields, in any order, so
// "shrimp dynamite" finds "Dynamite Shrimp".
export function fieldsMatchQuery(fields, query) {
  const tokens = searchTokens(query)
  if (!tokens.length) return true
  const haystacks = (fields || []).filter(Boolean).map(normalizeSearchText)
  if (!haystacks.length) return false
  return tokens.every((token) =>
    tokenVariants(token).some((variant) => haystacks.some((text) => text.includes(variant))),
  )
}

export function foodMatchesQuery(food, query, category = null) {
  if (!food) return false
  return fieldsMatchQuery(
    [
      food.nameEn, food.nameAr, food.descEn, food.descAr,
      category?.nameEn, category?.nameAr,
    ],
    query,
  )
}

export function activeCategories(categories) {
  return [...(categories || [])]
    .filter((category) => isActiveRecord(category))
    .sort((a, b) => (a.order || 0) - (b.order || 0))
}

// Anchor id for a category section on the menu page. Category chips scroll
// to these ids instead of filtering, so every dish stays on one page.
export function categoryAnchorId(categoryId) {
  return `menu-category-${categoryId}`
}

// Scrollspy: given category sections in document order as
// [{ id, top }] (document coordinates), return the id of the section the
// reader is currently in, or 'all' while still above the first category
// (hero / highlights / package sections). A short final category can never
// reach the activation line, so reaching the page bottom activates it.
export function activeCategoryAtScroll(sections, activationY, atBottom = false) {
  if (!sections?.length) return 'all'
  if (atBottom) return sections[sections.length - 1].id
  let current = 'all'
  for (const section of sections) {
    if (section.top <= activationY) current = section.id
    else break
  }
  return current
}

// Returns [{ category, foods }] in admin category order: every category
// that has matching active dishes, each with its heading data. Category
// selection no longer filters this list — chips scroll to the category
// section (see categoryAnchorId) and scrollspy highlights the current
// one. Only the search query narrows the dishes, and it always searches
// every category (Fixing List #2).
export function groupMenuFoods({ categories, foods, query = '' }) {
  const cats = activeCategories(categories)
  return cats
    .map((category) => ({
      category,
      foods: (foods || [])
        .filter((food) => isActiveRecord(food) && food.categoryId === category.id)
        .filter((food) => foodMatchesQuery(food, query, category))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    }))
    .filter((group) => group.foods.length > 0)
}

// Packages are searchable too (name/description/promo/group names, EN+AR),
// so a guest searching "gathering" or its Arabic name finds the package,
// not just dishes.
export function packageMatchesQuery(pkg, query) {
  if (!pkg) return false
  const fields = [
    pkg.nameEn, pkg.nameAr, pkg.descEn, pkg.descAr,
    pkg.promo?.titleEn, pkg.promo?.titleAr,
    pkg.promo?.badgeEn, pkg.promo?.badgeAr,
    pkg.promo?.messageEn, pkg.promo?.messageAr,
    pkg.highlight?.titleEn, pkg.highlight?.titleAr,
    ...(pkg.selectionGroups || []).flatMap((group) => [group.nameEn, group.nameAr]),
  ]
  return fieldsMatchQuery(fields, query)
}

// Only packages a customer may actually see are returned: inactive, paused
// and expired-with-hide packages are filtered out here, before the menu
// counts them or renders a section heading, so search can never produce a
// blank "Packages & Offers" section. Expired-with-show and
// schedule-unavailable packages stay visible (marked not available),
// exactly as in menu sections.
export function searchPackages(packages, query, now = new Date()) {
  if (!searchTokens(query).length) return []
  return [...(packages || [])]
    .filter((pkg) => pkg && packageVisibility(pkg, now).visible)
    .filter((pkg) => packageMatchesQuery(pkg, query))
    .sort((a, b) => (a.order || 0) - (b.order || 0))
}
