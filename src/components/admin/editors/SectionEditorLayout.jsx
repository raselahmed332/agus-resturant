import { Link } from 'react-router-dom'
import { Eye, Layers } from 'lucide-react'
import { AdminPageHeader, PublishBar } from '../common'
import { Badge } from '../../ui/badge'
import { Switch } from '../../ui/switch'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { sectionPreviewAnchors } from './editorUtils'

export function SectionEditorLayout({ section, typeLabel, title, description, children }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()

  const toggleActive = (value) => {
    updateDraft(
      (draft) => {
        const target = draft.homepageSections.find((item) => item.id === section.id)
        if (target) target.active = value
      },
      { type: section.type, label: `${title} section`, action: value ? 'activated' : 'deactivated' },
    )
    toast({
      type: 'success',
      title: value ? 'Section activated in draft' : 'Section deactivated in draft',
      description: 'Publish your changes to update the live website.',
    })
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Homepage section"
        title={title}
        description={description}
        backTo="/admin/homepage"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="hidden sm:inline-flex">
              <Layers className="h-3 w-3" />
              {typeLabel}
            </Badge>
            <Link
              to={sectionPreviewAnchors[section.type] || '/?preview=homepage'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold transition hover:border-primary/40 hover:text-primary"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Link>
            <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium">
              Active
              <Switch checked={section.active} onCheckedChange={toggleActive} label="Section active" />
            </label>
          </div>
        }
      />
      <PublishBar pageId="homepage" label="homepage" previewHref={sectionPreviewAnchors[section.type] || '/?preview=homepage'} />
      {children}
    </div>
  )
}
