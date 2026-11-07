import { Clock3, MapPin, Navigation, Phone } from 'lucide-react'
import { Badge } from '../ui/badge'
import { cn } from '../../lib/utils'

function safeUrl(value, fallback) {
  if (typeof value === 'string' && /^https:\/\//i.test(value)) return value
  return fallback
}

export function BranchCard({ branch, className }) {
  const coordinates = `${branch.lat},${branch.lng}`
  const mapSrc = safeUrl(
    branch.mapEmbed,
    `https://maps.google.com/maps?q=${coordinates}&z=15&output=embed`,
  )
  const directions = safeUrl(
    branch.directionsUrl,
    `https://www.google.com/maps/dir/?api=1&destination=${coordinates}`,
  )
  const tel = String(branch.phone || '').replace(/[^\d+]/g, '')

  return (
    <article
      className={cn(
        'group overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:border-primary/25 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative h-[210px] w-full bg-surface">
        <iframe
          title={`Map for ${branch.nameEn}`}
          src={mapSrc}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full grayscale-[15%] transition duration-500 group-hover:grayscale-0"
        />
        <div className="pointer-events-none absolute left-3 top-3">
          <Badge variant="dark" className="backdrop-blur">
            <MapPin className="h-3 w-3" />
            {branch.nameEn.split('—')[1]?.trim() || 'Branch'}
          </Badge>
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-2 gap-3">
          <h3 className="text-pretty text-base font-semibold leading-snug text-foreground">{branch.nameEn}</h3>
          <h3 className="arabic text-right text-base font-semibold leading-snug text-foreground" dir="rtl">
            {branch.nameAr}
          </h3>
        </div>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">{branch.addressEn}</p>

        <div className="mt-4 space-y-2.5 border-t border-border/70 pt-4 text-sm">
          <p className="flex items-start gap-2.5 text-muted">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{branch.hoursEn}</span>
          </p>
          <a
            href={`tel:${tel}`}
            className="flex items-start gap-2.5 text-muted transition hover:text-primary"
          >
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span dir="ltr">{branch.phone}</span>
          </a>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white transition hover:bg-primary-hover"
          >
            <Navigation className="h-3.5 w-3.5" />
            Get Directions
          </a>
          <a
            href={`tel:${tel}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border px-4 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </a>
        </div>
        <p className="mt-3 text-[10px] leading-4 text-muted/70">
          Demo branch data · map location is a sample coordinate, not a verified address.
        </p>
      </div>
    </article>
  )
}
