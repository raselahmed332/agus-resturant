import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GalleryHorizontal } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminPageHeader } from '../../components/admin/common'
import { PublishBar } from '../../components/admin/common'
import { HeroEditor } from '../../components/admin/editors/HeroEditor'
import { Badge } from '../../components/ui/badge'

export function HeroPage() {
  const { working } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const autoNew = searchParams.get('new') === '1'
  usePageMeta('Hero Slider — AGUS Admin')

  useEffect(() => {
    if (!autoNew) return
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
    // Only consume the query flag once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <AdminPageHeader
        eyebrow="Website content"
        title="Hero Slider"
        description="The one home for the hero slider: add, edit, reorder and activate slides. Changes save automatically to the Hero draft first."
        backTo="/admin/homepage"
        actions={
          <Badge variant="default">
            <GalleryHorizontal className="h-3 w-3" />
            Hero Banner &amp; Slider
          </Badge>
        }
      />
      <PublishBar pageId="hero" label="hero slider" previewHref="/?preview=hero" />
      <HeroEditor content={working} autoNew={autoNew} />
    </div>
  )
}
