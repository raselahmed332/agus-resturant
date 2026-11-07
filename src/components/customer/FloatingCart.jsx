import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../store/AppStore'
import { PlateCutleryIcon } from '../ui/plate-cutlery-icon'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { cn } from '../../lib/utils'

export function FloatingCart() {
  const { cartCount, openCart } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  if (location.pathname === '/cart' || location.pathname.startsWith('/order/')) return null

  const handleClick = () => {
    if (isDesktop) openCart()
    else navigate('/cart')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Open cart${cartCount ? `, ${cartCount} items` : ''}`}
      className={cn(
        'fixed bottom-5 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lift transition-all duration-300 hover:scale-105 hover:bg-primary-hover focus-ring sm:bottom-6 sm:right-6',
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
  )
}
