// Digital menu filtering (Fixing List #2). Search is independent of the
// category filter and works in English and Arabic.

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

export function foodMatchesQuery(food, query) {
  const needle = normalizeSearchText(query)
  if (!needle) return true
  return [food.nameEn, food.nameAr, food.descEn, food.descAr]
    .filter(Boolean)
    .some((value) => normalizeSearchText(value).includes(needle))
}

export function activeCategories(categories) {
  return [...(categories || [])]
    .filter((category) => category.active)
    .sort((a, b) => (a.order || 0) - (b.order || 0))
}

// Returns [{ category, foods }] in admin category order. With a specific
// category selected only that group is returned; with "all" every category
// that has matching active dishes is returned, each with its heading data.
export function groupMenuFoods({ categories, foods, query = '', activeCategory = 'all' }) {
  const cats = activeCategories(categories)
  const visibleCats = activeCategory === 'all' ? cats : cats.filter((cat) => cat.id === activeCategory)
  return visibleCats
    .map((category) => ({
      category,
      foods: (foods || [])
        .filter((food) => food.active && food.categoryId === category.id)
        .filter((food) => foodMatchesQuery(food, query))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    }))
    .filter((group) => group.foods.length > 0)
}

// Packages are searchable too (name/description/promo/group names, EN+AR),
// so a guest searching "gathering" or its Arabic name finds the package,
// not just dishes. Visibility (active/paused/expired) is still decided by
// packageVisibility in the card; here we only drop clearly inactive ones.
export function packageMatchesQuery(pkg, query) {
  const needle = normalizeSearchText(query)
  if (!needle) return true
  if (!pkg) return false
  const fields = [
    pkg.nameEn, pkg.nameAr, pkg.descEn, pkg.descAr,
    pkg.promo?.titleEn, pkg.promo?.titleAr,
    pkg.promo?.badgeEn, pkg.promo?.badgeAr,
    pkg.promo?.messageEn, pkg.promo?.messageAr,
    pkg.highlight?.titleEn, pkg.highlight?.titleAr,
    ...(pkg.selectionGroups || []).flatMap((group) => [group.nameEn, group.nameAr]),
  ]
  return fields.filter(Boolean).some((value) => normalizeSearchText(value).includes(needle))
}

export function searchPackages(packages, query) {
  const needle = normalizeSearchText(query)
  if (!needle) return []
  return [...(packages || [])]
    .filter((pkg) => pkg && pkg.active !== false && !pkg.paused)
    .filter((pkg) => packageMatchesQuery(pkg, needle))
    .sort((a, b) => (a.order || 0) - (b.order || 0))
}
