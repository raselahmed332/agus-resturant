import { cn } from '../../lib/utils'
import { DEFAULT_LOGO, DEFAULT_LOGO_DARK } from '../../data/seed'
import { useStore } from '../../store/AppStore'

export function BrandLogo({ src, className, alt = 'AGUS Restaurant', forceDark = false, ...props }) {
  const { resolvedTheme } = useStore()
  const source = src || DEFAULT_LOGO
  const finalSrc =
    (forceDark || resolvedTheme === 'dark') && source === DEFAULT_LOGO ? DEFAULT_LOGO_DARK : source
  return (
    <img
      src={finalSrc}
      alt={alt}
      draggable={false}
      className={cn('w-auto select-none object-contain', className)}
      {...props}
    />
  )
}
