import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { AppLink } from './common'
import { cn } from '../../lib/utils'

export function HeroSlider({ slides }) {
  const activeSlides = useMemo(
    () => [...(slides || [])].filter((slide) => slide.active).sort((a, b) => a.order - b.order),
    [slides],
  )
  const [index, setIndex] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [focusPaused, setFocusPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touchStart = useRef(null)
  const paused = userPaused || hoverPaused || focusPaused || reducedMotion

  useEffect(() => {
    setIndex(0)
  }, [activeSlides.length])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReducedMotion(event.matches)
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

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
          Welcome to AGUS Restaurant — explore our menu and prepare your order for your waiter.
        </p>
      </div>
    )
  }

  const slide = activeSlides[Math.min(index, activeSlides.length - 1)]

  const go = (direction) => {
    setIndex((prev) => (prev + direction + activeSlides.length) % activeSlides.length)
  }

  const handleTouchStart = (event) => {
    const touch = event.changedTouches[0]
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null
  }

  const handleTouchEnd = (event) => {
    if (!touchStart.current) return
    const touch = event.changedTouches[0]
    const deltaX = (touch?.clientX ?? touchStart.current.x) - touchStart.current.x
    const deltaY = (touch?.clientY ?? touchStart.current.y) - touchStart.current.y
    // Only treat clearly-horizontal swipes as slide changes; vertical scroll wins.
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      go(deltaX < 0 ? 1 : -1)
    }
    touchStart.current = null
  }

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      className="relative flex min-h-[max(540px,78svh)] w-full flex-col overflow-hidden bg-[#171313]"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setFocusPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusPaused(false)
      }}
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
            srcSet={item.image?.endsWith('.webp') ? `${item.image.slice(0, -5)}-768.webp 768w, ${item.image.slice(0, -5)}-1200.webp 1200w, ${item.image} 1600w` : undefined}
            alt={item.headingEn}
            loading={itemIndex === 0 ? 'eager' : 'lazy'}
            sizes="100vw"
            fetchPriority={itemIndex === 0 ? 'high' : undefined}
            className={cn(
              'h-full w-full object-cover transition-transform duration-[8000ms] ease-out',
              itemIndex === index && !reducedMotion ? 'scale-105' : 'scale-100',
            )}
          />
        </div>
      ))}

      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />

      <div className="site-container relative flex w-full flex-1 flex-col justify-end pb-24 pt-24 sm:justify-center sm:pb-20">
        <div key={slide.id} className="max-w-2xl animate-slide-up">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.22em] text-white/80 sm:text-[11px] sm:tracking-[0.4em]">
            <span className="h-px w-8 shrink-0 bg-[#E52B48]" />
            <span className="min-w-0">AGUS Restaurant · Japanese Dining</span>
          </p>
          <h1 className="mt-5 text-balance font-display text-[34px] font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
            {slide.headingEn}
          </h1>
          <p lang="ar" dir="rtl" className="arabic mt-3 text-right text-lg font-semibold leading-relaxed text-white/85 sm:text-2xl">
            {slide.headingAr}
          </p>
          <p className="mt-5 max-w-xl text-pretty text-sm leading-7 text-white/70 sm:text-[15px]">
            {slide.descriptionEn}
          </p>
          <p lang="ar" dir="rtl" className="arabic mt-1.5 max-w-xl text-right text-[13px] leading-6 text-white/55 sm:text-sm">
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
              <AppLink
                href={slide.link || '/menu'}
                lang="ar"
                dir="rtl"
                className="arabic inline-flex h-12 items-center justify-center rounded-xl border border-white/30 px-5 text-sm font-semibold text-white/90 backdrop-blur transition hover:border-white/60 hover:bg-white/10 focus-ring"
              >
                <span lang="ar" dir="rtl">{slide.ctaTextAr}</span>
              </AppLink>
            ) : null}
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-2 z-10 pb-safe sm:bottom-4">
        <div className="site-container flex items-center justify-between gap-4">
          <div className="flex items-center gap-0.5" aria-label="Choose slide">
            {activeSlides.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                aria-current={itemIndex === index || undefined}
                aria-label={`Go to slide ${itemIndex + 1}`}
                onClick={() => setIndex(itemIndex)}
                className="flex h-11 min-w-11 items-center justify-center rounded-full focus-ring"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    itemIndex === index ? 'w-8 bg-white' : 'w-3 bg-white/40 hover:bg-white/70',
                  )}
                />
              </button>
            ))}
            <span className="ml-3 text-[11px] font-medium tabular-nums text-white/60">
              {String(index + 1).padStart(2, '0')} / {String(activeSlides.length).padStart(2, '0')}
            </span>
          </div>
          {activeSlides.length > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={userPaused || reducedMotion ? 'Play slideshow' : 'Pause slideshow'}
                aria-pressed={userPaused}
                onClick={() => {
                  // Explicit play overrides reduced-motion for this visit;
                  // otherwise toggle the user's own pause.
                  if (reducedMotion && !userPaused) setReducedMotion(false)
                  else setUserPaused((prev) => !prev)
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-[#171313] focus-ring"
              >
                {userPaused || reducedMotion ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              </button>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => go(-1)}
                className="hidden h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-[#171313] focus-ring sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => go(1)}
                className="hidden h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-[#171313] focus-ring sm:flex"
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
