import { useEffect, useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'
import { cn } from '../../lib/utils'

export function FoodImage({ src, alt, className, iconClassName }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (src && !failed) {
    return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} />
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
