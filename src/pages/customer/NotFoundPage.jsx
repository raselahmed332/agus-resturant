import { Link } from 'react-router-dom'
import { UtensilsCrossed } from 'lucide-react'
import { usePageMeta } from '../../lib/usePageMeta'

export function NotFoundPage() {
  usePageMeta('Page Not Found — AGUS Restaurant')
  return (
    <div className="site-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold">This page is not on the menu</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted">
        The page you are looking for could not be found. Return to the restaurant homepage or explore the menu.
      </p>
      <p lang="ar" dir="rtl" className="arabic mt-2 max-w-md text-sm leading-7 text-muted">
        لم يتم العثور على الصفحة المطلوبة. عد إلى الصفحة الرئيسية أو استكشف القائمة.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white focus-ring"
        >
          Back Home
        </Link>
        <Link
          to="/menu"
          className="inline-flex h-11 min-h-11 items-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold focus-ring"
        >
          <UtensilsCrossed className="h-4 w-4" />
          View Menu
        </Link>
      </div>
    </div>
  )
}
