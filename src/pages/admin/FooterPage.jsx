import { PanelBottom } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminPageHeader, PublishBar } from '../../components/admin/common'
import { FooterEditor } from '../../components/admin/editors/FooterEditor'
import { Badge } from '../../components/ui/badge'

export function FooterPage() {
  const { working } = useStore()
  usePageMeta('Footer Management — AGUS Admin')

  return (
    <div>
      <AdminPageHeader
        eyebrow="Homepage section"
        title="Footer Management"
        description="Edit the footer logo, taglines, quick links, contact details, social profiles and copyright."
        backTo="/admin/homepage"
        actions={
          <Badge variant="default">
            <PanelBottom className="h-3 w-3" />
            Footer section
          </Badge>
        }
      />
      <PublishBar pageId="footer" label="footer" previewHref="/?preview=footer#contact" />
      <FooterEditor content={working} section={working.homepageSections.find((item) => item.type === 'footer')} />
    </div>
  )
}
