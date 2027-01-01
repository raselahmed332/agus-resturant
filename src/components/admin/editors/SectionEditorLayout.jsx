import { Link } from 'react-router-dom'
import { Eye, Layers } from 'lucide-react'
import { AdminPageHeader, PublishBar } from '../common'
import { Badge } from '../../ui/badge'
import { Switch } from '../../ui/switch'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { ownerPageForSection } from '../../../lib/pageDrafts'
import { pageName, sectionPreviewAnchors, toastTouchedPages } from './editorUtils'

export function SectionEditorLayout({ section, typeLabel, title, description, children }) {
  const { updateDraft, pageStatuses } = useStore()
  const { toast } = useToast()
  // The publish bar must point at the page that actually owns this section's
  // content (e.g. About edits create an About draft, not a Homepage draft).
  const ownerPageId = ownerPageForSection(section.type)
  const homepagePending = pageStatuses.find((item) => item.pageId === 'homepage')?.pending
  const showHomepageBar = ownerPageId !== 'homepage' && homepagePending

  const toggleActive = (value) => {
    const touched = updateDraft(
      (draft) => {
        const target = draft.homepageSections.find((item) => item.id === section.id)
        if (target) target.active = value
      },
      { type: section.type, label: `${title} section`, action: value ? 'activated' : 'deactivated' },
    )
    toast({
      type: 'success',
      title: value ? 'Section activated in draft' : 'Section deactivated in draft',
      description:
        ownerPageId === 'homepage'
          ? 'Publish the Homepage to update the live website.'
          : 'Showing/hiding this section is a Homepage change — publish the Homepage bar below to apply it.',
    })
    toastTouchedPages(toast, touched, ['homepage'])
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
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold transition hover:border-primary/40 hover:text-primary"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Link>
            <label className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium">
              Active on homepage
              <Switch checked={section.active} onCheckedChange={toggleActive} label="Section active" />
            </label>
          </div>
        }
      />
      <PublishBar
        pageId={ownerPageId}
        label={pageName(ownerPageId).toLowerCase()}
        previewHref={sectionPreviewAnchors[section.type] || `/?preview=${ownerPageId}`}
      />
      {showHomepageBar ? (
        <>
          <p className="-mt-3 mb-2 text-xs text-muted">
            Section order and Active/Inactive belong to the Homepage page, which also has unpublished changes:
          </p>
          <PublishBar pageId="homepage" label="homepage" previewHref="/?preview=homepage" sticky={false} />
        </>
      ) : null}
      {children}
    </div>
  )
}
