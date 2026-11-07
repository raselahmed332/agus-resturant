import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useStore } from './store/AppStore'
import { ToastProvider } from './components/ui/toast'
import { ConfirmProvider } from './components/ui/confirm'
import { CustomerLayout } from './pages/customer/CustomerLayout'
import { HomePage } from './pages/customer/HomePage'
import { MenuPage } from './pages/customer/MenuPage'
import { CartPage } from './pages/customer/CartPage'
import { OrderPresentationPage } from './pages/customer/OrderPresentationPage'
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage'
import { OrderDetailsPage } from './pages/customer/OrderDetailsPage'
import { NotFoundPage } from './pages/customer/NotFoundPage'
import { AdminLayout } from './components/admin/AdminLayout'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { HomepageManagerPage } from './pages/admin/HomepageManagerPage'
import { SectionEditorPage } from './pages/admin/SectionEditorPage'
import { HeroPage } from './pages/admin/HeroPage'
import { MenuManagerPage } from './pages/admin/MenuManagerPage'
import { BranchManagerPage } from './pages/admin/BranchManagerPage'
import { AboutPage } from './pages/admin/AboutPage'
import { FooterPage } from './pages/admin/FooterPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { ProfilePage } from './pages/admin/ProfilePage'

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
              <Route path="/cart" element={<CartPage />} />
              <Route path="/history" element={<OrderHistoryPage />} />
              <Route path="/history/:id" element={<OrderDetailsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="homepage" element={<HomepageManagerPage />} />
              <Route path="homepage/:sectionId" element={<SectionEditorPage />} />
              <Route path="hero" element={<HeroPage />} />
              <Route path="menu" element={<MenuManagerPage />} />
              <Route path="branches" element={<BranchManagerPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="footer" element={<FooterPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </ConfirmProvider>
      </ToastProvider>
    </AppProvider>
  )
}
