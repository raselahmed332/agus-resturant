import { useEffect, useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * Menu/food image with error fallback. Supports responsive variants via
 * srcSet/sizes (e.g. "dish-400.webp 400w, dish-800.webp 800w" +
 * "(max-width: 640px) 50vw, 400px") and explicit width/height to reserve
 * layout space. Eager/high-priority only when the caller asks (hero).
 */
export function FoodImage({
  src,
  srcSet,
  sizes,
  alt,
  className,
  iconClassName,
  width,
  height,
  loading = 'lazy',
  fetchPriority,
}) {
  const [failed, setFailed] = useState(false)
  // Auto responsive variants generated alongside seed images:
  // menu dishes have -400, hero/chef have -768/-1200.
  const autoSrcSet = (() => {
    if (srcSet || !src || !src.endsWith('.webp') || src.startsWith('data:')) return srcSet
    const base = src.slice(0, -5)
    if (src.includes('/images/menu/')) return `${base}-400.webp 400w, ${src} 800w`
    if (/\/images\/(hero-|chef)/.test(src)) return `${base}-768.webp 768w, ${base}-1200.webp 1200w, ${src} 1600w`
    return srcSet
  })()

  useEffect(() => {
    setFailed(false)
  }, [src, srcSet])

  if ((src || srcSet) && !failed) {
    return (
      <img
        src={src}
        srcSet={autoSrcSet}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        onError={() => setFailed(true)}
        className={className}
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={alt ? `${alt} — image not available` : 'Image not available'}
      className={cn(
        'flex items-center justify-center bg-gradient-to-br from-primary/10 via-surface to-primary/5',
        className,
      )}
    >
      <UtensilsCrossed className={cn('h-8 w-8 text-primary/35', iconClassName)} />
    </div>
  )
}
