import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react'
import { usePublicContent } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { FoodCard } from '../../components/customer/FoodCard'
import { EmptyState } from '../../components/ui/empty-state'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/utils'

export function MenuPage() {
  const content = usePublicContent()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  usePageMeta(
    'Digital Menu — AGUS Restaurant',
    'Browse the AGUS digital menu: appetizers, soup and salad, rice plates, hoso maki, special maki, sushi, noodles, wok, robata, kids meals, promotions, desserts and beverages, in English and Arabic.',
  )

  const categories = useMemo(
    () => [...content.categories].filter((category) => category.active).sort((a, b) => a.order - b.order),
    [content.categories],
  )

  const categoryOrder = useMemo(() => {
    const map = new Map()
    categories.forEach((category, index) => map.set(category.id, index))
    return map
  }, [categories])

  const foods = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return content.foods
      .filter((food) => food.active)
      .filter((food) => categoryOrder.has(food.categoryId))
      .filter((food) => (activeCategory === 'all' ? true : food.categoryId === activeCategory))
      .filter((food) => {
        if (!needle) return true
        return [food.nameEn, food.nameAr, food.descEn, food.descAr]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle))
      })
      .sort((a, b) => {
        const categoryDiff =
          (categoryOrder.get(a.categoryId) ?? 99) - (categoryOrder.get(b.categoryId) ?? 99)
        return categoryDiff || (a.order || 0) - (b.order || 0)
      })
  }, [content.foods, activeCategory, query, categoryOrder])

  const activeCategoryName = categories.find((category) => category.id === activeCategory)?.nameEn

  const resetFilters = () => {
    setQuery('')
    setActiveCategory('all')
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

      <div className="sticky top-[72px] z-30 border-b border-border bg-background/95 backdrop-blur-xl lg:top-20">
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

            <div className="scrollbar-hide -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-1 lg:px-0">
              <CategoryButton
                active={activeCategory === 'all'}
                onClick={() => setActiveCategory('all')}
                label="All Dishes"
                labelAr="كل الأطباق"
              />
              {categories.map((category) => (
                <CategoryButton
                  key={category.id}
                  active={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                  label={category.nameEn}
                  labelAr={category.nameAr}
                />
              ))}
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

        {foods.length ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {foods.map((food) => (
              <FoodCard
                key={food.id}
                food={food}
                showCategory={activeCategory === 'all'}
                categoryName={content.categories.find((category) => category.id === food.categoryId)?.nameEn}
              />
            ))}
          </div>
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
        'shrink-0 rounded-xl border px-3.5 py-2 text-left transition focus-ring',
        active
          ? 'border-primary bg-primary text-white shadow-sm'
          : 'border-transparent bg-transparent text-muted hover:border-border hover:bg-card hover:text-foreground',
      )}
    >
      <span className="block text-xs font-semibold leading-4">{label}</span>
      <span
        className={cn(
          'arabic block text-[10px] leading-4',
          active ? 'text-white/75' : 'text-muted/80',
        )}
      >
        {labelAr}
      </span>
    </button>
  )
}
