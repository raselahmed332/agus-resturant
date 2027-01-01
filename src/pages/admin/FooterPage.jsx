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
        eyebrow="Website content"
        title="Footer Management"
        description="The one home for the footer: taglines, quick links, the contact column customers see, social profiles and copyright. The logo is edited in Website Settings."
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
