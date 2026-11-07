import { Link, Outlet, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, UploadCloud } from 'lucide-react'
import { SiteHeader } from '../../components/customer/SiteHeader'
import { SiteFooter } from '../../components/customer/SiteFooter'
import { FloatingCart } from '../../components/customer/FloatingCart'
import { CartDrawer } from '../../components/customer/CartDrawer'
import { useStore } from '../../store/AppStore'
import { Button } from '../../components/ui/button'
import { useToast } from '../../components/ui/toast'

function DraftPreviewBar() {
  const { publish, closeCart } = useStore()
  const navigate = useNavigate()
  const { toast } = useToast()

  return (
    <div className="sticky top-0 z-50 bg-[#171313] text-white">
      <div className="site-container flex flex-wrap items-center justify-between gap-2 py-2">
        <p className="flex items-center gap-2 text-[11px] font-medium">
          <Eye className="h-3.5 w-3.5 text-[#E52B48]" />
          Draft preview — this content is not visible to customers.
        </p>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/homepage"
            onClick={closeCart}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 px-2.5 text-[11px] font-medium text-white/80 transition hover:border-white/50 hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to admin
          </Link>
          <Button
            size="sm"
            className="h-8 text-[11px]"
            onClick={() => {
              publish()
              toast({ type: 'success', title: 'Changes published', description: 'The live website is now updated.' })
              navigate('/admin/homepage')
            }}
          >
            <UploadCloud className="h-3 w-3" />
            Publish
          </Button>
        </div>
      </div>
    </div>
  )
}

export function CustomerLayout() {
  const { publicContent, isSectionActive, previewDraft } = useStore()
  const headerActive = isSectionActive('header', publicContent)
  const footerActive = isSectionActive('footer', publicContent)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {previewDraft ? <DraftPreviewBar /> : null}
      {headerActive ? <SiteHeader /> : null}
      <main className="flex-1">
        <Outlet />
      </main>
      {footerActive ? <SiteFooter /> : null}
      <FloatingCart />
      <CartDrawer />
    </div>
  )
}
