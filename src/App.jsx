import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useStore } from './store/AppStore'
import { ToastProvider } from './components/ui/toast'
import { ConfirmProvider } from './components/ui/confirm'
import { CustomerLayout } from './pages/customer/CustomerLayout'
import { HomePage } from './pages/customer/HomePage'
import { MenuPage } from './pages/customer/MenuPage'
import { PackageDetailsPage } from './pages/customer/PackageDetailsPage'
import { CartPage } from './pages/customer/CartPage'
import { OrderPresentationPage } from './pages/customer/OrderPresentationPage'
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage'
import { OrderDetailsPage } from './pages/customer/OrderDetailsPage'
import { NotFoundPage } from './pages/customer/NotFoundPage'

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

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1))
      let attempts = 0
      let timer

      const tryScroll = () => {
        const element = document.getElementById(id)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <ConfirmProvider>
          <ScrollManager />
          <Routes>
            <Route path="/order/:id" element={<OrderPresentationPage />} />

            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/package/:id" element={<PackageDetailsPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/history" element={<OrderHistoryPage />} />
              <Route path="/history/:id" element={<OrderDetailsPage />} />
              <Route path="*" element={<NotFoundPage />} />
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
