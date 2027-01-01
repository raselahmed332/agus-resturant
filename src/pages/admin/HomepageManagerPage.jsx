import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUp,
  ArrowDown,
  BookOpen,
  Eye,
  GalleryHorizontal,
  GripVertical,
  LayoutTemplate,
  Megaphone,
  Menu,
  PanelBottom,
  Pencil,
  Plus,
  Quote,
  Trash2,
  UtensilsCrossed,
  MapPin,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminPageHeader, AdminNote } from '../../components/admin/common'
import { PublishBar } from '../../components/admin/common'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Switch } from '../../components/ui/switch'
import { useToast } from '../../components/ui/toast'
import { useConfirm } from '../../components/ui/confirm'
import { SECTION_TEMPLATES } from '../../data/seed'
import { cn, publicAsset, uid } from '../../lib/utils'
import { SECTION_CANONICAL_HREF, compactOrders, moveSectionBy, moveSectionTo, pageName, sectionPreviewAnchors, toastTouchedPages } from '../../components/admin/editors/editorUtils'
import { ownerPageForSection } from '../../lib/pageDrafts'

const icons = {
  Menu,
  GalleryHorizontal,
  UtensilsCrossed,
  BookOpen,
  MapPin,
  PanelBottom,
  Megaphone,
  Quote,
}

const templateIcons = {
  header: Menu,
  hero: GalleryHorizontal,
  signature: UtensilsCrossed,
  about: BookOpen,
  branches: MapPin,
  footer: PanelBottom,
  cta: Megaphone,
  quote: Quote,
}

const newSectionData = {
  cta: {
    kickerEn: 'Seasonal',
    headingEn: 'A table worth slowing down for',
    headingAr: 'طاولة تستحق التوقف عندها',
    descriptionEn: 'Join us for a quiet, considered Japanese meal — crafted daily and served with care.',
    descriptionAr: 'انضم إلينا لتجربة يابانية هادئة ومدروسة، تُحضّر يومياً وتُقدّم بعناية.',
    buttonTextEn: 'Explore Menu',
    buttonTextAr: 'استكشف القائمة',
    buttonLink: '/menu',
    image: publicAsset('/images/hero-ramen.jpg'),
  },
  quote: {
    quoteEn: 'Simplicity, prepared with care, is the truest luxury.',
    quoteAr: 'البساطة، حين تُحضّر بعناية، هي أرقى أشكال الفخامة.',
    author: 'The AGUS Kitchen',
  },
}

export function HomepageManagerPage() {
  const { working, updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [addOpen, setAddOpen] = useState(false)
  const [dragId, setDragId] = useState(null)
  usePageMeta('Homepage Management — AGUS Admin')

  const sections = [...working.homepageSections].sort((a, b) => a.order - b.order)
  const existingTypes = new Set(sections.map((section) => section.type))

  const toggleActive = (section, value) => {
    const touched = updateDraft(
      (draft) => {
        const target = draft.homepageSections.find((item) => item.id === section.id)
        if (target) target.active = value
      },
      { type: section.type, label: `${section.title} section`, action: value ? 'activated' : 'deactivated' },
    )
    toastTouchedPages(toast, touched, ['homepage'])
  }

  const move = (section, direction) => {
    const touched = updateDraft(
      (draft) => moveSectionBy(draft, section.id, direction),
      { type: 'homepage', label: 'Homepage section order' },
    )
    toastTouchedPages(toast, touched, ['homepage'])
  }

  const handleDrop = (targetId) => {
    if (!dragId || dragId === targetId) return
    const touched = updateDraft((draft) => moveSectionTo(draft, dragId, targetId), {
      type: 'homepage',
      label: 'Homepage section order',
    })
    toastTouchedPages(toast, touched, ['homepage'])
    setDragId(null)
  }

  const removeSection = async (section) => {
    const extraWarning =
      section.type === 'header' || section.type === 'footer'
        ? ' This is a core navigation section. The website will hide it until the section is added again.'
        : ''
    const ok = await confirm({
      title: `Delete “${section.title}”?`,
      description: `This removes the section from the homepage draft. Its saved content stays in the workspace until you reset demo data.${extraWarning}`,
      confirmLabel: 'Delete section',
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.homepageSections = compactOrders(
          [...draft.homepageSections]
            .filter((item) => item.id !== section.id)
            .sort((a, b) => a.order - b.order),
        )
      },
      { type: 'homepage', label: `${section.title} section`, action: 'deleted' },
    )
    toast({ type: 'success', title: 'Section deleted', description: 'Publish to update the website.' })
  }

  const addSection = (template) => {
    const id = `sec_${template.type}_${uid('s').split('_').pop()}`
    updateDraft(
      (draft) => {
        const order = draft.homepageSections.length + 1
        draft.homepageSections.push({
          id,
          type: template.type,
          title: template.label,
          active: true,
          order,
          ...(template.type === 'cta' || template.type === 'quote'
            ? { data: structuredClone(newSectionData[template.type]) }
            : {}),
        })
      },
      { type: 'homepage', label: `${template.label} section`, action: 'added' },
    )
    setAddOpen(false)
    toast({ type: 'success', title: 'Section added to draft', description: 'Edit the section, then publish.' })
    // Content owned by another page is edited on that page, not in a duplicate editor.
    navigate(SECTION_CANONICAL_HREF[template.type] || `/admin/homepage/${id}`)
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Website content"
        title="Homepage Management"
        description="Add, edit, reorder, activate and delete homepage sections. Edits are saved as a draft until you publish."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Section
          </Button>
        }
      />

      <PublishBar pageId="homepage" label="homepage" previewHref="/?preview=homepage" />

      <AdminNote tone="info">
        Drag sections to reorder them, or use the arrow buttons on smaller screens. The public homepage always uses
        the published version. Use <span className="font-semibold">Preview draft</span> to review unpublished changes.
        Section order and Active/Inactive are Homepage changes; each section's content is edited in its own home
        (shown on the row) and published from there.
      </AdminNote>

      <div className="mt-5 space-y-2.5">
        {sections.map((section, index) => {
          const Icon = icons[section.type] || LayoutTemplate
          return (
            <div
              key={section.id}
              draggable
              onDragStart={() => setDragId(section.id)}
              onDragEnd={() => setDragId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => handleDrop(section.id)}
              className={cn(
                'group flex flex-col gap-3 rounded-xl border border-border bg-card px-3.5 py-3 shadow-soft transition sm:flex-row sm:items-center',
                dragId === section.id && 'opacity-50',
                !section.active && 'bg-surface/70',
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                  type="button"
                  aria-label={`Drag ${section.title}`}
                  className="hidden h-10 w-10 cursor-grab items-center justify-center rounded-md text-muted/50 hover:bg-surface hover:text-foreground active:cursor-grabbing sm:flex"
                >
                  <GripVertical className="h-4 w-4" />
                </button>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{section.title}</p>
                    <Badge variant={section.active ? 'success' : 'default'}>
                      {section.active ? 'Active' : 'Inactive'}
                    </Badge>
                    <span className="text-[10px] uppercase tracking-wider text-muted">#{index + 1}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {SECTION_TEMPLATES.find((template) => template.type === section.type)?.label || section.type} template
                    {ownerPageForSection(section.type) !== 'homepage'
                      ? ` · Content edited in ${pageName(ownerPageForSection(section.type))}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 self-end sm:self-auto">
                <Switch
                  checked={section.active}
                  onCheckedChange={(value) => toggleActive(section, value)}
                  label={`Toggle ${section.title}`}
                />
                <span className="mx-1 h-5 w-px bg-border" />
                <button
                  type="button"
                  aria-label={`Move ${section.title} up`}
                  disabled={index === 0}
                  onClick={() => move(section, -1)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${section.title} down`}
                  disabled={index === sections.length - 1}
                  onClick={() => move(section, 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <Link
                  to={SECTION_CANONICAL_HREF[section.type] || `/admin/homepage/${section.id}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-[11px] font-semibold text-primary transition hover:bg-primary hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  {SECTION_CANONICAL_HREF[section.type]
                    ? `Edit in ${pageName(ownerPageForSection(section.type))}`
                    : 'Edit'}
                </Link>
                <Link
                  to={sectionPreviewAnchors[section.type] || '/?preview=homepage'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preview ${section.title}`}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-primary"
                >
                  <Eye className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  aria-label={`Delete ${section.title}`}
                  onClick={() => removeSection(section)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {sections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <LayoutTemplate className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-display text-lg font-semibold">No homepage sections</p>
          <p className="mt-1 text-sm text-muted">Add a section to start building the homepage.</p>
          <Button className="mt-4" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Section
          </Button>
        </div>
      ) : null}

      <Dialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add a homepage section"
        description="Choose an approved section template. Each template has its own dedicated editor."
        size="lg"
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SECTION_TEMPLATES.map((template) => {
            const Icon = templateIcons[template.type] || LayoutTemplate
            const disabled = template.singleton && existingTypes.has(template.type)
            return (
              <button
                key={template.type}
                type="button"
                disabled={disabled}
                onClick={() => addSection(template)}
                className={cn(
                  'flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 text-left transition',
                  disabled
                    ? 'cursor-not-allowed opacity-45'
                    : 'hover:border-primary/40 hover:bg-card hover:shadow-soft',
                )}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{template.label}</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-muted">{template.description}</p>
                  {disabled ? (
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Already on homepage
                    </p>
                  ) : null}
                </div>
              </button>
            )
          })}
        </div>
        <div className="mt-4">
          <AdminNote>
            New sections are added to the draft. Published content will not change until you press Publish.
          </AdminNote>
        </div>
      </Dialog>
    </div>
  )
}
