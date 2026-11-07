import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AppLink } from './common'
import { cn } from '../../lib/utils'

export function HeroSlider({ slides }) {
  const activeSlides = useMemo(
    () => [...(slides || [])].filter((slide) => slide.active).sort((a, b) => a.order - b.order),
    [slides],
  )
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStart = useRef(null)

  useEffect(() => {
    setIndex(0)
  }, [activeSlides.length])

  useEffect(() => {
    if (activeSlides.length <= 1 || paused) return undefined
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length)
    }, 5500)
    return () => window.clearInterval(timer)
  }, [activeSlides.length, paused])

  if (!activeSlides.length) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-surface px-6 text-center">
        <p className="max-w-md text-sm text-muted">
          No hero slides are currently published. Add and publish a slide from the Admin Panel.
        </p>
      </div>
    )
  }

  const slide = activeSlides[Math.min(index, activeSlides.length - 1)]

  const go = (direction) => {
    setIndex((prev) => (prev + direction + activeSlides.length) % activeSlides.length)
  }

  const handleTouchStart = (event) => {
    touchStart.current = event.changedTouches[0]?.clientX ?? null
  }

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return
    const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current
    if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1)
    touchStart.current = null
  }

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      className="relative h-[78svh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-[#171313]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {activeSlides.map((item, itemIndex) => (
        <div
          key={item.id}
          aria-hidden={itemIndex !== index}
          className={cn(
            'absolute inset-0 transition-opacity duration-[1200ms] ease-out',
            itemIndex === index ? 'opacity-100' : 'opacity-0',
          )}
        >
          <img
            src={item.image}
            alt={item.headingEn}
            loading={itemIndex === 0 ? 'eager' : 'lazy'}
            className={cn(
              'h-full w-full object-cover transition-transform duration-[8000ms] ease-out',
              itemIndex === index ? 'scale-105' : 'scale-100',
            )}
          />
        </div>
      ))}

      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent" />

      <div className="site-container relative flex h-full flex-col justify-end pb-24 pt-24 sm:justify-center sm:pb-20">
        <div key={slide.id} className="max-w-2xl animate-slide-up">
          <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.4em] text-white/70 sm:text-[11px]">
            <span className="h-px w-8 bg-[#E52B48]" />
            AGUS Restaurant · Japanese Dining
          </p>
          <h1 className="mt-5 text-balance font-display text-[34px] font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
            {slide.headingEn}
          </h1>
          <p className="arabic mt-3 text-right text-lg font-semibold leading-relaxed text-white/85 sm:text-2xl" dir="rtl">
            {slide.headingAr}
          </p>
          <p className="mt-5 max-w-xl text-pretty text-sm leading-7 text-white/70 sm:text-[15px]">
            {slide.descriptionEn}
          </p>
          <p className="arabic mt-1.5 max-w-xl text-right text-xs leading-6 text-white/55 sm:text-sm" dir="rtl">
            {slide.descriptionAr}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <AppLink
              href={slide.link || '/menu'}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-7 text-sm font-semibold text-white shadow-lg transition hover:bg-primary-hover"
            >
              {slide.ctaTextEn || 'Explore Menu'}
            </AppLink>
            {slide.ctaTextAr ? (
              <span className="arabic rounded-lg border border-white/20 px-4 py-2 text-sm text-white/80" dir="rtl">
                {slide.ctaTextAr}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 z-10">
        <div className="site-container flex items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
            {activeSlides.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={`Go to slide ${itemIndex + 1}`}
                onClick={() => setIndex(itemIndex)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  itemIndex === index ? 'w-8 bg-white' : 'w-3 bg-white/40 hover:bg-white/70',
                )}
              />
            ))}
            <span className="ml-3 text-[11px] font-medium tabular-nums text-white/60">
              {String(index + 1).padStart(2, '0')} / {String(activeSlides.length).padStart(2, '0')}
            </span>
          </div>
          {activeSlides.length > 1 ? (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => go(-1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-[#171313]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => go(1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-[#171313]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
