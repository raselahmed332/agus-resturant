import { Suspense, lazy, useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useStore } from './store/AppStore'
import { ToastProvider } from './components/ui/toast'
import { ConfirmProvider } from './components/ui/confirm'
import { CustomerLayout } from './pages/customer/CustomerLayout'
import { HomePage } from './pages/customer/HomePage'
import { useRouteMeta } from './lib/usePageMeta'

// Customer routes are code-split so the landing bundle only carries the
// layout + home page; menu/cart/history/etc. load on first navigation.
// Home stays eager — it is the LCP route and lazy-loading it would only
// add a chunk round-trip before first paint.
const MenuPage = lazy(() => import('./pages/customer/MenuPage').then((m) => ({ default: m.MenuPage })))
const PackageDetailsPage = lazy(() => import('./pages/customer/PackageDetailsPage').then((m) => ({ default: m.PackageDetailsPage })))
const CartPage = lazy(() => import('./pages/customer/CartPage').then((m) => ({ default: m.CartPage })))
const OrderPresentationPage = lazy(() => import('./pages/customer/OrderPresentationPage').then((m) => ({ default: m.OrderPresentationPage })))
const OrderHistoryPage = lazy(() => import('./pages/customer/OrderHistoryPage').then((m) => ({ default: m.OrderHistoryPage })))
const OrderDetailsPage = lazy(() => import('./pages/customer/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage })))
const NotFoundPage = lazy(() => import('./pages/customer/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

// Admin (incl. Recharts via the dashboard) is code-split out of the
// customer bundle and loaded only on /admin routes.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })))
const HomepageManagerPage = lazy(() => import('./pages/admin/HomepageManagerPage').then((m) => ({ default: m.HomepageManagerPage })))
const SectionEditorPage = lazy(() => import('./pages/admin/SectionEditorPage').then((m) => ({ default: m.SectionEditorPage })))
const HeroPage = lazy(() => import('./pages/admin/HeroPage').then((m) => ({ default: m.HeroPage })))
const MenuManagerPage = lazy(() => import('./pages/admin/MenuManagerPage').then((m) => ({ default: m.MenuManagerPage })))
const PackagesManagerPage = lazy(() => import('./pages/admin/PackagesManagerPage').then((m) => ({ default: m.PackagesManagerPage })))
const BranchManagerPage = lazy(() => import('./pages/admin/BranchManagerPage').then((m) => ({ default: m.BranchManagerPage })))
const AboutPage = lazy(() => import('./pages/admin/AboutPage').then((m) => ({ default: m.AboutPage })))
const FooterPage = lazy(() => import('./pages/admin/FooterPage').then((m) => ({ default: m.FooterPage })))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const ProfilePage = lazy(() => import('./pages/admin/ProfilePage').then((m) => ({ default: m.ProfilePage })))

function AdminFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading admin">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
    </div>
  )
}

function PageFallback() {
  return (
    <div
      className="site-container flex min-h-[50vh] items-center justify-center py-16"
      role="status"
      aria-label="Loading page"
      aria-busy="true"
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
    </div>
  )
}

function lazyElement(Page) {
  return (
    <Suspense fallback={<PageFallback />}>
      <Page />
    </Suspense>
  )
}

function adminElement(Page) {
  return (
    <Suspense fallback={<AdminFallback />}>
      <Page />
    </Suspense>
  )
}

function RequireAdmin({ children }) {
  const { session } = useStore()
  const location = useLocation()

  if (!session) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  return children
}

function ScrollManager() {
  const location = useLocation()
  const previousPathRef = useRef(null)

  useEffect(() => {
    const previousPath = previousPathRef.current
    previousPathRef.current = location.pathname

    // Category chips on /menu only change ?category= — jumping to the page
    // top fights the sticky menu bar, so search-only changes on the same
    // /menu path keep the current scroll position.
    if (location.pathname === '/menu' && previousPath === '/menu' && !location.hash) {
      return undefined
    }

    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1))
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let attempts = 0
      let timer

      const tryScroll = () => {
        const element = document.getElementById(id)
        if (element) {
          element.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
          return
        }
        attempts += 1
        if (attempts < 6) timer = window.setTimeout(tryScroll, 90)
      }

      timer = window.setTimeout(tryScroll, 60)
      return () => window.clearTimeout(timer)
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    return undefined
  }, [location.pathname, location.hash, location.search])

  return null
}

function RouteMeta() {
  const location = useLocation()
  useRouteMeta(location.pathname)
  return null
}

/**
 * Skip link for keyboard/screen-reader users. The layouts (customer/admin)
 * render a bare <main> without an id, so tag it here on each route change
 * and move focus to it on activation.
 */
function SkipLink() {
  const location = useLocation()

  useEffect(() => {
    const main = document.querySelector('main')
    if (main) {
      main.id = 'main-content'
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1')
    }
  }, [location.pathname])

  return (
    <a
      href="#main-content"
      className="skip-link"
      onClick={(event) => {
        const main = document.getElementById('main-content') || document.querySelector('main')
        if (main) {
          event.preventDefault()
          main.focus({ preventScroll: true })
          main.scrollIntoView({ block: 'start' })
        }
      }}
    >
      Skip to main content · <span lang="ar">تخطي إلى المحتوى الرئيسي</span>
    </a>
  )
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <ConfirmProvider>
          <SkipLink />
          <ScrollManager />
          <RouteMeta />
          <Routes>
            <Route path="/order/:id" element={lazyElement(OrderPresentationPage)} />

            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={lazyElement(MenuPage)} />
              <Route path="/package/:id" element={lazyElement(PackageDetailsPage)} />
              <Route path="/cart" element={lazyElement(CartPage)} />
              <Route path="/history" element={lazyElement(OrderHistoryPage)} />
              <Route path="/history/:id" element={lazyElement(OrderDetailsPage)} />
              <Route path="*" element={lazyElement(NotFoundPage)} />
            </Route>

            <Route path="/admin/login" element={adminElement(AdminLoginPage)} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <Suspense fallback={<AdminFallback />}>
                    <AdminLayout />
                  </Suspense>
                </RequireAdmin>
              }
            >
              <Route index element={adminElement(AdminDashboardPage)} />
              <Route path="homepage" element={adminElement(HomepageManagerPage)} />
              <Route path="homepage/:sectionId" element={adminElement(SectionEditorPage)} />
              <Route path="hero" element={adminElement(HeroPage)} />
              <Route path="menu" element={adminElement(MenuManagerPage)} />
              <Route path="packages" element={adminElement(PackagesManagerPage)} />
              <Route path="branches" element={adminElement(BranchManagerPage)} />
              <Route path="about" element={adminElement(AboutPage)} />
              <Route path="footer" element={adminElement(FooterPage)} />
              <Route path="settings" element={adminElement(SettingsPage)} />
              <Route path="profile" element={adminElement(ProfilePage)} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </ConfirmProvider>
      </ToastProvider>
    </AppProvider>
  )
}
