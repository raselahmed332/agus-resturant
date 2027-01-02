import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react'
import { usePublicContent } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { FoodCard } from '../../components/customer/FoodCard'
import { EmptyState } from '../../components/ui/empty-state'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/utils'
import {
  activeCategoryAtScroll,
  categoryAnchorId,
  groupMenuFoods,
  searchPackages,
} from '../../lib/menuFilter'
import { normalizeMenuSections, packagesForSection } from '../../lib/packages'
import { PackageCard } from '../../components/customer/PackageCard'
import { PromotionHighlights } from '../../components/customer/PromotionHighlights'
import { usePromotionClock } from '../../lib/usePromotionClock'

export function MenuPage() {
  const content = usePublicContent()
  const promotionNow = usePromotionClock(content.packages)
  const [query, setQuery] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  usePageMeta(
    'Digital Menu — AGUS Restaurant',
    'Browse the AGUS digital menu: appetizers, soup and salad, rice plates, hoso maki, special maki, sushi, noodles, wok, robata, kids meals, promotions, desserts and beverages, in English and Arabic.',
  )

  const menuTopRef = useRef(null)
  const menuAnchorRef = useRef(null)
  const categoryStripRef = useRef(null)
  const [stripEdges, setStripEdges] = useState({ left: false, right: false })
  // Every dish stays on the page, grouped by category section. Category
  // chips scroll to a section (by its anchor id) instead of filtering;
  // only the search query narrows the list.
  const allGroups = useMemo(
    () => groupMenuFoods({ categories: content.categories, foods: content.foods }),
    [content.categories, content.foods],
  )
  // Chips only for categories that actually have dishes to scroll to.
  const chipCategories = useMemo(() => allGroups.map((group) => group.category), [allGroups])
  const searching = Boolean(query.trim())
  const groups = useMemo(
    () =>
      searching
        ? groupMenuFoods({ categories: content.categories, foods: content.foods, query })
        : allGroups,
    [content.categories, content.foods, query, searching, allGroups],
  )
  const foods = useMemo(() => groups.flatMap((group) => group.foods), [groups])
  // Search covers packages too; highlights/sections hide while searching.
  const matchedPackages = useMemo(
    () => (searching ? searchPackages(content.packages, query, promotionNow) : []),
    [content.packages, query, searching, promotionNow],
  )
  const isFiltering = searching
  // Shareable ?category=<id> scrolls to that section on load; unknown,
  // inactive or empty ids fall back to All Dishes. After that the active
  // chip is driven by scrollspy (and by chip taps), not by the URL.
  const categoryParam = searchParams.get('category')
  const paramCategory = chipCategories.some((category) => category.id === categoryParam)
    ? categoryParam
    : 'all'
  const [activeCategory, setActiveCategory] = useState(paramCategory)
  const foodsById = useMemo(
    () => Object.fromEntries((content.foods || []).map((food) => [food.id, food])),
    [content.foods],
  )
  const menuSections = useMemo(
    () =>
      normalizeMenuSections(content.menuSections)
        .filter((section) => section.active !== false)
        .sort((a, b) => a.order - b.order),
    [content.menuSections],
  )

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
  }, [updateStripEdges, chipCategories.length])

  const scrollStrip = (direction) => {
    categoryStripRef.current?.scrollBy({ left: direction * 240, behavior: 'smooth' })
  }

  // Sticky offset: site header (72px mobile / 80px desktop, matching the
  // sticky bar's top-[72px] lg:top-20) + the sticky search/category bar
  // itself + a small gap, so a scrolled-to heading is never hidden under
  // either bar. The bar is taller on mobile (search stacked above chips),
  // so its height is measured live instead of hard-coded.
  const stickyOffset = useCallback(() => {
    const headerOffset = window.innerWidth >= 1024 ? 80 : 72
    const barHeight = menuTopRef.current?.offsetHeight || 0
    return headerOffset + barHeight + 16
  }, [])

  const reducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // While a chip-tap smooth scroll is in flight, scrollspy must not flicker
  // through every category it passes: the tapped category stays active
  // until the scroll arrives (or a timeout / user gesture releases it).
  const scrollLockRef = useRef(null) // { id, targetY, until }
  const scrollToY = useCallback((y, id) => {
    const targetY = Math.max(0, y)
    scrollLockRef.current = { id, targetY, until: Date.now() + 1600 }
    window.scrollTo({ top: targetY, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [])

  const scrollToCategory = useCallback(
    (categoryId) => {
      if (categoryId === 'all') {
        // All Dishes: back to the top of the menu. The sentinel sits at
        // the sticky bar's natural position — the bar's own rect is its
        // stuck position once scrolled, which would scroll nowhere.
        const anchor = menuAnchorRef.current
        if (!anchor) return
        const headerOffset = window.innerWidth >= 1024 ? 80 : 72
        scrollToY(
          anchor.getBoundingClientRect().top + window.scrollY - headerOffset,
          'all',
        )
        return
      }
      const section = document.getElementById(categoryAnchorId(categoryId))
      if (!section) return
      scrollToY(
        section.getBoundingClientRect().top + window.scrollY - stickyOffset(),
        categoryId,
      )
    },
    [scrollToY, stickyOffset],
  )

  // Scrollspy: highlight the category section currently under the sticky
  // bars. Disabled while searching (the list is filtered then, and the
  // chip resets to All Dishes).
  useEffect(() => {
    if (searching || !chipCategories.length) return undefined
    let frame = 0
    const update = () => {
      frame = 0
      const lock = scrollLockRef.current
      if (lock) {
        const arrived = Math.abs(window.scrollY - lock.targetY) <= 4
        if (!arrived && Date.now() < lock.until) return
        scrollLockRef.current = null
      }
      const sections = chipCategories
        .map((category) => {
          const el = document.getElementById(categoryAnchorId(category.id))
          return el
            ? { id: category.id, top: el.getBoundingClientRect().top + window.scrollY }
            : null
        })
        .filter(Boolean)
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4
      const next = activeCategoryAtScroll(
        sections,
        window.scrollY + stickyOffset(),
        atBottom,
      )
      setActiveCategory((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const releaseLock = () => {
      scrollLockRef.current = null
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    // A manual gesture cancels a chip-tap scroll: hand control back to
    // scrollspy immediately instead of fighting the reader.
    window.addEventListener('wheel', releaseLock, { passive: true })
    window.addEventListener('touchmove', releaseLock, { passive: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('wheel', releaseLock)
      window.removeEventListener('touchmove', releaseLock)
    }
  }, [searching, chipCategories, stickyOffset])

  // Shareable ?category=<id>: on first load jump straight to that section
  // (no smooth scroll from the top). Delayed past the app-level scroll
  // manager, which scrolls to the page top on route entry, and retried
  // once for late layout (images/fonts) shifting section positions.
  const didInitialCategoryScroll = useRef(false)
  useEffect(() => {
    if (didInitialCategoryScroll.current || paramCategory === 'all') return undefined
    didInitialCategoryScroll.current = true
    const jump = () => {
      const section = document.getElementById(categoryAnchorId(paramCategory))
      if (!section) return
      const y =
        section.getBoundingClientRect().top + window.scrollY - stickyOffset()
      scrollLockRef.current = {
        id: paramCategory,
        targetY: Math.max(0, y),
        until: Date.now() + 1600,
      }
      window.scrollTo({ top: Math.max(0, y), behavior: 'auto' })
    }
    // Late layout (highlight/package images, fonts) can move the section
    // after the first jump, so re-aim a few times — but stop the moment
    // the reader takes over scrolling themselves.
    let cancelled = false
    const cancel = () => {
      cancelled = true
    }
    const guardedJump = () => {
      if (!cancelled) jump()
    }
    const timers = [60, 350, 900, 1600].map((ms) => window.setTimeout(guardedJump, ms))
    window.addEventListener('wheel', cancel, { passive: true })
    window.addEventListener('touchmove', cancel, { passive: true })
    window.addEventListener('keydown', cancel)
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchmove', cancel)
      window.removeEventListener('keydown', cancel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramCategory])

  // Keep the active chip visible inside the strip (scrollspy + shared
  // links) by scrolling the strip only, never the page, and only when the
  // chip is actually out of view.
  useEffect(() => {
    const strip = categoryStripRef.current
    const chip = strip?.querySelector('[data-active="true"]')
    if (!strip || !chip) return
    const chipLeft = chip.offsetLeft
    const chipRight = chipLeft + chip.clientWidth
    if (chipLeft >= strip.scrollLeft && chipRight <= strip.scrollLeft + strip.clientWidth) {
      return
    }
    const left = chipLeft - strip.clientWidth / 2 + chip.clientWidth / 2
    strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [activeCategory, chipCategories.length])

  const pendingScrollRef = useRef(null)
  const selectCategory = (categoryId) => {
    setActiveCategory(categoryId)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (categoryId === 'all') next.delete('category')
        else next.set('category', categoryId)
        return next
      },
      { preventScrollReset: true },
    )
    if (searching) {
      // Sections are filtered while searching; clear the search first and
      // scroll once the full list is back (effect below).
      pendingScrollRef.current = categoryId
      setQuery('')
      return
    }
    scrollToCategory(categoryId)
  }

  useEffect(() => {
    if (searching || !pendingScrollRef.current) return
    const categoryId = pendingScrollRef.current
    pendingScrollRef.current = null
    requestAnimationFrame(() => scrollToCategory(categoryId))
  }, [searching, scrollToCategory])

  const resetFilters = () => {
    setQuery('')
    selectCategory('all')
  }

  // Search is independent of the category chips: typing searches every
  // category, so the chip resets to All Dishes and the shareable
  // ?category= param is dropped instead of hiding matches elsewhere.
  const handleQueryChange = (value) => {
    setQuery(value)
    if (value.trim()) {
      setActiveCategory('all')
      if (categoryParam) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev)
            next.delete('category')
            return next
          },
          { preventScrollReset: true },
        )
      }
    }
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
              <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-2xl font-semibold text-foreground/70 sm:text-3xl">
                قائمتنا
              </p>
            </div>
            <p className="max-w-md text-sm leading-6 font-normal text-[#383838] dark:text-[#d9d9d9]">
              English and Arabic, side by side. Add dishes to prepare your order, then show it to your waiter.
            </p>
          </div>
        </div>
      </section>

      {!isFiltering ? (
        <div className="site-container pt-8 md:pt-10">
          <PromotionHighlights packages={content.packages} foodsById={foodsById} place="menu" />
        </div>
      ) : null}

      <div ref={menuAnchorRef} aria-hidden="true" className="mt-8" />
      <div ref={menuTopRef} className="sticky top-[72px] z-30 scroll-mt-24 border-b border-border bg-background/95 backdrop-blur-xl lg:top-20 lg:scroll-mt-28">
        <div className="site-container py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder="Search food... / ابحث عن طبق"
                aria-label="Search the menu"
                className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-12 text-base text-foreground placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-foreground focus-ring"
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
              {chipCategories.map((category) => (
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
                  className="absolute left-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-soft transition hover:border-primary/40 hover:text-primary focus-ring"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : null}
              {stripEdges.right ? (
                <button
                  type="button"
                  aria-label="Scroll categories right"
                  onClick={() => scrollStrip(1)}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-soft transition hover:border-primary/40 hover:text-primary focus-ring"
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
              {matchedPackages.length
                ? ` · ${matchedPackages.length} ${matchedPackages.length === 1 ? 'package' : 'packages'}`
                : ''}
              {query ? ` matching “${query}”` : ''}
            </span>
          </div>
          {query && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-primary hover:underline focus-ring"
            >
              Clear search
            </button>
          )}
        </div>

        {!query ? menuSections.map((section) => {
          const sectionPackages = packagesForSection(content.packages, section.id, promotionNow)
          if (!sectionPackages.length) return null
          return (
            <div key={section.id} id={`menu-section-${section.id}`} className="mt-10 scroll-mt-56 first:mt-6 lg:scroll-mt-44">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-primary/20 pb-3">
                <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">{section.nameEn}</h2>
                <span lang="ar" dir="rtl" className="arabic text-[22px] font-semibold leading-tight text-foreground">{section.nameAr}</span>
              </div>
              {section.descEn ? <p className="mt-2 text-sm font-normal text-[#383838] dark:text-[#d9d9d9]">{section.descEn}</p> : null}
              {section.descAr ? <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-sm font-normal text-[#383838] dark:text-[#d9d9d9]">{section.descAr}</p> : null}
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {sectionPackages.map((pkg) => (
                  <PackageCard key={pkg.id} pkg={pkg} foodsById={foodsById} />
                ))}
              </div>
            </div>
          )
        }) : null}

        {matchedPackages.length ? (
          <div className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-primary/20 pb-3">
              <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">Packages &amp; Offers</h2>
              <span lang="ar" dir="rtl" className="arabic text-[22px] font-semibold leading-tight text-foreground">
                الباقات والعروض
              </span>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {matchedPackages.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} foodsById={foodsById} />
              ))}
            </div>
          </div>
        ) : null}

        {groups.length ? (
          groups.map((group) => (
            <div key={group.category.id} id={categoryAnchorId(group.category.id)} data-category-id={group.category.id} className="mt-10 scroll-mt-56 lg:scroll-mt-44">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-primary/20 pb-3">
                <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
                  {group.category.nameEn}
                </h2>
                <span lang="ar" dir="rtl" className="arabic text-[22px] font-semibold leading-tight text-foreground">
                  {group.category.nameAr}
                </span>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.foods.map((food) => (
                  <FoodCard key={food.id} food={food} showCategory categoryName={group.category.nameEn} />
                ))}
              </div>
            </div>
          ))
        ) : matchedPackages.length ? null : (
          <div className="mt-6">
            <EmptyState
              icon={UtensilsCrossed}
              title={query ? 'Nothing found' : 'No dishes here yet'}
              description={
                query
                  ? `We could not find a dish or package matching “${query}”. Try a different English or Arabic name.`
                  : 'The menu is empty for now. Please check back soon.'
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
      aria-current={active ? 'true' : undefined}
      data-active={active || undefined}
      className={cn(
        'min-h-11 shrink-0 rounded-xl border px-3.5 py-2 text-left shadow-sm transition focus-ring active:translate-y-px',
        active
          ? 'border-primary bg-primary text-white shadow-md hover:bg-primary-hover'
          : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary-soft hover:text-primary active:bg-primary-soft dark:bg-surface',
      )}
    >
      <span className="block text-sm font-semibold leading-[18px]">{label}</span>
      <span
        lang="ar"
        dir="rtl"
        className={cn(
          'arabic block text-[13px] leading-[18px]',
          active ? 'text-white/85' : 'text-muted',
        )}
      >
        {labelAr}
      </span>
    </button>
  )
}
