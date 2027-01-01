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
        eyebrow="Homepage section"
        title="About AGUS"
        description="Edit the bilingual restaurant story, image and call to action. Changes are saved to the draft until published."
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
