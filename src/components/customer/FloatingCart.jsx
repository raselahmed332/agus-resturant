import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { cn, formatSAR } from '../../lib/utils'

export function FloatingCart() {
  const { cartCount, cartTotal, openCart } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isTabletUp = useMediaQuery('(min-width: 768px)')

  if (location.pathname === '/cart' || location.pathname.startsWith('/order/')) return null

  const handleClick = () => {
    if (isTabletUp) openCart()
    else navigate('/cart')
  }

  // Mobile/tablet with items: full-width sticky bar (thumb-reachable, shows total).
  // Desktop and empty-cart keep the original round floating button.
  if (!isDesktop && cartCount > 0) {
    return (
      <>
      {/* In-flow spacer so the sticky bar never covers footer content. */}
      <div aria-hidden="true" className="h-[calc(5rem+env(safe-area-inset-bottom))] lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 lg:hidden">
        <button
          type="button"
          onClick={handleClick}
          aria-label={`View cart, ${cartCount} items, total ${formatSAR(cartTotal)}`}
          className="flex h-14 w-full items-center gap-3 rounded-2xl bg-primary px-4 text-white shadow-lift transition hover:bg-primary-hover focus-ring"
        >
          <span className="relative flex shrink-0">
            <PlateCutleryIcon className="h-6 w-6" />
            <span
              key={cartCount}
              className="absolute -right-2.5 -top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-primary bg-[#171313] px-1 text-[10px] font-bold text-white animate-scale-in"
            >
              {cartCount}
            </span>
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block text-sm font-semibold leading-tight">View order</span>
            <span lang="ar" dir="rtl" className="arabic block text-[11px] leading-tight text-white/80">
              عرض الطلب
            </span>
          </span>
          <span className="price shrink-0 text-base font-bold">{formatSAR(cartTotal)}</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
      </>
    )
  }

  // Empty cart on phone/tablet: no floating button at all, so it never
  // covers footer links/content. Desktop keeps the round button.
  if (!isDesktop && cartCount === 0) return null

  return (
    <>
      {/* Spacer so the desktop round button never covers footer content. */}
      <div aria-hidden="true" className="hidden h-20 bg-[#171313] lg:block" />
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Open cart${cartCount ? `, ${cartCount} items` : ''}`}
      className={cn(
        'fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lift transition-all duration-300 hover:scale-105 hover:bg-primary-hover focus-ring sm:right-6 lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]',
        cartCount === 0 && 'opacity-90',
      )}
    >
      <PlateCutleryIcon className="h-6 w-6" />
      {cartCount > 0 ? (
        <span
          key={cartCount}
          className="absolute -right-0.5 -top-0.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-background bg-[#171313] px-1.5 text-[11px] font-bold text-white animate-scale-in"
        >
          {cartCount}
        </span>
      ) : null}
    </button>
    </>
  )
}
