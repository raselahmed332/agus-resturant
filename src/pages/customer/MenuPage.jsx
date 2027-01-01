import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react'
import { usePublicContent } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { FoodCard } from '../../components/customer/FoodCard'
import { EmptyState } from '../../components/ui/empty-state'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/utils'
import { activeCategories, groupMenuFoods } from '../../lib/menuFilter'
import { normalizeMenuSections, packagesForSection } from '../../lib/packages'
import { PackageCard } from '../../components/customer/PackageCard'
import { PromotionHighlights } from '../../components/customer/PromotionHighlights'

export function MenuPage() {
  const content = usePublicContent()
  const [query, setQuery] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  usePageMeta(
    'Digital Menu — AGUS Restaurant',
    'Browse the AGUS digital menu: appetizers, soup and salad, rice plates, hoso maki, special maki, sushi, noodles, wok, robata, kids meals, promotions, desserts and beverages, in English and Arabic.',
  )

  const menuTopRef = useRef(null)
  const categoryStripRef = useRef(null)
  const [stripEdges, setStripEdges] = useState({ left: false, right: false })
  const categories = useMemo(() => activeCategories(content.categories), [content.categories])
  // Shareable ?category=<id>; unknown/inactive ids fall back to All Dishes.
  const categoryParam = searchParams.get('category')
  const activeCategory = categories.some((category) => category.id === categoryParam)
    ? categoryParam
    : 'all'
  const groups = useMemo(
    () =>
      groupMenuFoods({
        categories: content.categories,
        foods: content.foods,
        query,
        activeCategory,
      }),
    [content.categories, content.foods, query, activeCategory],
  )
  const foods = useMemo(() => groups.flatMap((group) => group.foods), [groups])
  const foodsById = useMemo(
    () => Object.fromEntries((content.foods || []).map((food) => [food.id, food])),
    [content.foods],
  )
  const menuSections = useMemo(
    () =>
      normalizeMenuSections(content.menuSections)
        .filter((section) => section.active)
        .sort((a, b) => a.order - b.order),
    [content.menuSections],
  )

  const activeCategoryName = categories.find((category) => category.id === activeCategory)?.nameEn

  const updateStripEdges = useCallback(() => {
    const strip = categoryStripRef.current
    if (!strip) return
    const maxScroll = strip.scrollWidth - strip.clientWidth
    setStripEdges({
      left: strip.scrollLeft > 4,
      right: maxScroll > 4 && strip.scrollLeft < maxScroll - 4,
    })
  }, [])

  useEffect(() => {
    updateStripEdges()
    window.addEventListener('resize', updateStripEdges)
    return () => window.removeEventListener('resize', updateStripEdges)
  }, [updateStripEdges, categories.length])

  const scrollStrip = (direction) => {
    categoryStripRef.current?.scrollBy({ left: direction * 240, behavior: 'smooth' })
  }

  const selectCategory = (categoryId) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (categoryId === 'all') next.delete('category')
        else next.set('category', categoryId)
        return next
      },
      { preventScrollReset: true },
    )
    // Reset to the beginning of the menu; never keep the old scroll position.
    requestAnimationFrame(() => {
      const top = menuTopRef.current
      if (top) {
        const y = top.getBoundingClientRect().top + window.scrollY - 150
        window.scrollTo({ top: Math.max(0, y), behavior: 'auto' })
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
    })
  }

  const resetFilters = () => {
    setQuery('')
    selectCategory('all')
  }

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-10 md:py-14">
          <p className="eyebrow">Digital Menu</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
                Our Menu
              </h1>
              <p className="arabic mt-1 text-right text-2xl font-semibold text-foreground/70 sm:text-3xl">
                قائمتنا
              </p>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted">
              English and Arabic, side by side. Add dishes to prepare your order, then show it to your waiter.
            </p>
          </div>
        </div>
      </section>

      <div className="site-container pt-8 md:pt-10">
        <PromotionHighlights packages={content.packages} foodsById={foodsById} place="menu" />
      </div>

      <div ref={menuTopRef} className="sticky top-[72px] z-30 mt-8 scroll-mt-24 border-b border-border bg-background/95 backdrop-blur-xl lg:top-20 lg:scroll-mt-28">
        <div className="site-container py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search food... / ابحث عن طبق"
                aria-label="Search the menu"
                className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <div className="relative -mx-4 min-w-0 lg:mx-0 lg:flex-1">
              <div
                ref={categoryStripRef}
                onScroll={updateStripEdges}
                className="scrollbar-hide flex gap-1 overflow-x-auto px-4 lg:px-0"
              >
              <CategoryButton
                active={activeCategory === 'all'}
                onClick={() => selectCategory('all')}
                label="All Dishes"
                labelAr="كل الأطباق"
              />
              {categories.map((category) => (
                <CategoryButton
                  key={category.id}
                  active={activeCategory === category.id}
                  onClick={() => selectCategory(category.id)}
                  label={category.nameEn}
                  labelAr={category.nameAr}
                />
              ))}
              </div>
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-background to-transparent transition-opacity',
                  stripEdges.left ? 'opacity-100' : 'opacity-0',
                )}
              />
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent transition-opacity',
                  stripEdges.right ? 'opacity-100' : 'opacity-0',
                )}
              />
              {stripEdges.left ? (
                <button
                  type="button"
                  aria-label="Scroll categories left"
                  onClick={() => scrollStrip(-1)}
                  className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-soft transition hover:border-primary/40 hover:text-primary focus-ring"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : null}
              {stripEdges.right ? (
                <button
                  type="button"
                  aria-label="Scroll categories right"
                  onClick={() => scrollStrip(1)}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-soft transition hover:border-primary/40 hover:text-primary focus-ring"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <section className="site-container py-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {foods.length} {foods.length === 1 ? 'dish' : 'dishes'}
              {activeCategory !== 'all' ? ` in ${activeCategoryName}` : ''}
              {query ? ` matching “${query}”` : ''}
            </span>
          </div>
          {(query || activeCategory !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {activeCategory === 'all' && !query ? menuSections.map((section) => {
          const sectionPackages = packagesForSection(content.packages, section.id)
          if (!sectionPackages.length) return null
          return (
            <div key={section.id} id={`menu-section-${section.id}`} className="mt-10 scroll-mt-44 first:mt-6 lg:scroll-mt-40">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-primary/20 pb-3">
                <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">{section.nameEn}</h2>
                <span className="arabic text-xl font-semibold text-foreground/70" dir="rtl">{section.nameAr}</span>
              </div>
              {section.descEn ? <p className="mt-2 text-sm text-muted">{section.descEn}</p> : null}
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {sectionPackages.map((pkg) => (
                  <PackageCard key={pkg.id} pkg={pkg} foodsById={foodsById} />
                ))}
              </div>
            </div>
          )
        }) : null}

        {groups.length ? (
          groups.map((group) => (
            <div key={group.category.id} id={`menu-category-${group.category.id}`} className="mt-10 scroll-mt-44 lg:scroll-mt-40">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-primary/20 pb-3">
                <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
                  {group.category.nameEn}
                </h2>
                <span className="arabic text-xl font-semibold text-foreground/70" dir="rtl">
                  {group.category.nameAr}
                </span>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {group.foods.map((food) => (
                  <FoodCard key={food.id} food={food} />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="mt-6">
            <EmptyState
              icon={UtensilsCrossed}
              title={query ? 'No dishes found' : 'No dishes in this category'}
              description={
                query
                  ? `We could not find a dish matching “${query}”. Try a different English or Arabic name.`
                  : 'This category does not have any published dishes yet. Please check another category.'
              }
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  View all dishes
                </Button>
              }
            />
          </div>
        )}
      </section>
    </div>
  )
}

function CategoryButton({ active, onClick, label, labelAr }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-xl border px-3.5 py-2 text-left shadow-sm transition focus-ring active:translate-y-px',
        active
          ? 'border-primary bg-primary text-white shadow-md hover:bg-primary-hover'
          : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary-soft hover:text-primary active:bg-primary-soft dark:bg-surface',
      )}
    >
      <span className="block text-xs font-semibold leading-4">{label}</span>
      <span
        className={cn(
          'arabic block text-[10px] leading-4',
          active ? 'text-white/85' : 'text-muted',
        )}
      >
        {labelAr}
      </span>
    </button>
  )
}
