import { BookOpen } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminPageHeader, PublishBar } from '../../components/admin/common'
import { AboutEditor } from '../../components/admin/editors/AboutEditor'
import { Badge } from '../../components/ui/badge'

export function AboutPage() {
  const { working } = useStore()
  usePageMeta('About AGUS — AGUS Admin')

  return (
    <div>
      <AdminPageHeader
        eyebrow="Website content"
        title="About AGUS"
        description="The one home for the About section: bilingual story, image and call to action. Changes save automatically to the About draft until you publish. Show or hide the section from Homepage Management."
        backTo="/admin/homepage"
        actions={
          <Badge variant="default">
            <BookOpen className="h-3 w-3" />
            About section
          </Badge>
        }
      />
      <PublishBar pageId="about" label="about section" previewHref="/?preview=about#about" />
      <AboutEditor content={working} section={working.homepageSections.find((item) => item.type === 'about')} />
    </div>
  )
}
