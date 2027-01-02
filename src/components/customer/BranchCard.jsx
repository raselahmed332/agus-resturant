import { useState } from 'react'
import { Clock3, MapPin, Navigation, Phone } from 'lucide-react'
import { Badge } from '../ui/badge'
import { cn } from '../../lib/utils'

function safeUrl(value, fallback) {
  if (typeof value === 'string' && /^https:\/\//i.test(value)) return value
  return fallback
}

export function BranchCard({ branch, className }) {
  const [mapLoaded, setMapLoaded] = useState(false)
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
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:border-primary/25 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative h-[210px] w-full shrink-0 bg-surface">
        {mapLoaded ? (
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
        ) : (
          <button
            type="button"
            onClick={() => setMapLoaded(true)}
            aria-label={`Load map for ${branch.nameEn}`}
            className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/10 via-surface to-primary/5 px-6 text-center transition hover:from-primary/15 focus-ring"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-soft">
              <MapPin className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-foreground">Tap to load map</span>
            <span lang="ar" dir="rtl" className="arabic text-[11px] text-muted">اضغط لتحميل الخريطة</span>
          </button>
        )}
        <div className="pointer-events-none absolute left-3 top-3">
          <Badge variant="dark" className="backdrop-blur">
            <MapPin className="h-3 w-3" />
            {branch.nameEn.split('—')[1]?.trim() || 'Branch'}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="grid grid-cols-2 gap-3">
          <h3 className="text-pretty text-base font-semibold leading-snug text-foreground">{branch.nameEn}</h3>
          <h3 lang="ar" dir="rtl" className="arabic text-right text-base font-semibold leading-snug text-foreground">
            {branch.nameAr}
          </h3>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-5 font-normal text-[#383838] dark:text-[#d9d9d9]">{branch.addressEn}</p>
        {branch.addressAr ? (
          <p lang="ar" dir="rtl" className="arabic mt-1 line-clamp-2 text-right text-[13px] leading-6 font-normal text-[#383838] dark:text-[#d9d9d9]">
            {branch.addressAr}
          </p>
        ) : null}

        <div className="mt-4 space-y-2.5 border-t border-border/70 pt-4 text-sm">
          <p className="flex items-start gap-2.5 text-muted">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              {branch.hoursEn}
              {branch.hoursAr ? (
                <span lang="ar" dir="rtl" className="arabic block text-right text-[13px] leading-6">
                  {branch.hoursAr}
                </span>
              ) : null}
            </span>
          </p>
          <a
            href={`tel:${tel}`}
            className="flex min-h-11 items-center gap-2.5 text-muted transition hover:text-primary focus-ring"
          >
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span dir="ltr">{branch.phone}</span>
          </a>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-white transition hover:bg-primary-hover focus-ring"
          >
            <Navigation className="h-3.5 w-3.5" />
            Get Directions
            <span lang="ar" dir="rtl" className="arabic text-xs opacity-80">الاتجاهات</span>
          </a>
          <a
            href={`tel:${tel}`}
            className="inline-flex h-11 min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border px-4 text-[13px] font-semibold text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
          >
            <Phone className="h-3.5 w-3.5" />
            Call
            <span lang="ar" dir="rtl" className="arabic text-xs text-muted">اتصال</span>
          </a>
        </div>
        <p className="mt-3 text-[10px] leading-4 text-muted/70">
          Map location is approximate — please call the branch to confirm.
        </p>
      </div>
    </article>
  )
}
