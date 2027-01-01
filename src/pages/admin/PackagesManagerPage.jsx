import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronDown,
  Gift,
  Layers,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
import { toastTouchedPages } from '../../components/admin/editors/editorUtils'
import { Button } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { Field, Input, Select, Textarea } from '../../components/ui/input'
import { Switch } from '../../components/ui/switch'
import { Badge } from '../../components/ui/badge'
import { Tabs, TabPanel } from '../../components/ui/tabs'
import { ImageField } from '../../components/ui/image-field'
import { EmptyState } from '../../components/ui/empty-state'
import { useToast } from '../../components/ui/toast'
import { useConfirm } from '../../components/ui/confirm'
import { formatSAR, uid } from '../../lib/utils'
import {
  WEEKDAYS,
  emptySchedule,
  normalizeMenuSections,
  normalizePackage,
  normalizePackages,
  promotionStatus,
  scheduleSummary,
  validatePackage,
} from '../../lib/packages'

function blankPackage(sectionId = '') {
  return normalizePackage({
    id: uid('pkg'),
    nameEn: '',
    nameAr: '',
    descEn: '',
    descAr: '',
    image: '',
    price: 0,
    pricingMode: 'fixed',
    quantityTiers: [],
    active: true,
    paused: false,
    order: 1,
    sectionId,
    fixedItemsEnabled: false,
    fixedItems: [],
    selectionGroups: [],
    optionalItems: [],
    freeItems: [],
    quantityOffers: [],
    offerRule: 'stack',
    promo: {},
    cardDisplay: {},
    highlight: {},
    schedule: emptySchedule(),
    expiredBehavior: 'hide',
  })
}

// Starting points so the owner does not face 70 empty fields. A template is
// just a pre-filled package — every part stays editable afterwards.
const PACKAGE_TEMPLATES = [
  {
    id: 'fixed',
    label: 'Fixed box',
    description: 'One price, set items inside. Customer just orders it.',
    make: (sectionId, foods) => ({
      ...blankPackage(sectionId),
      nameEn: 'New Fixed Box',
      fixedItemsEnabled: true,
      fixedItems: foods[0] ? [{ id: uid('fi'), foodId: foods[0].id, qty: 1 }] : [],
    }),
  },
  {
    id: 'choose',
    label: 'Choose-your-own',
    description: 'Customer picks items from a group, e.g. choose 2 mains.',
    make: (sectionId, foods) => ({
      ...blankPackage(sectionId),
      nameEn: 'New Choose-Your-Own',
      selectionGroups: [
        {
          id: uid('grp'),
          nameEn: 'Choose your items',
          nameAr: '',
          min: 1,
          max: 2,
          exact: null,
          allowRepeat: false,
          repeatLimit: 1,
          items: foods.slice(0, 3).map((food) => ({ id: uid('gi'), foodId: food.id, extraCharge: 0 })),
        },
      ],
    }),
  },
  {
    id: 'buyx',
    label: 'Buy-X-get-Y',
    description: 'Buy a quantity, get free items, e.g. buy 2 get 1 free.',
    make: (sectionId, foods) => ({
      ...blankPackage(sectionId),
      nameEn: 'New Buy-X-Get-Y Offer',
      fixedItemsEnabled: true,
      fixedItems: foods[0] ? [{ id: uid('fi'), foodId: foods[0].id, qty: 1 }] : [],
      quantityOffers: [
        {
          id: uid('qo'),
          minQty: 2,
          freeItems: foods[0] ? [{ id: uid('qof'), foodId: foods[0].id, qty: 1 }] : [],
          messageEn: 'Buy 2, get 1 free',
          messageAr: '',
        },
      ],
    }),
  },
]

export function PackagesManagerPage() {
  const { working, updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState('packages')
  const [editing, setEditing] = useState(null)
  usePageMeta('Packages & Promotions — AGUS Admin')

  const packages = useMemo(
    () => normalizePackages(working.packages).sort((a, b) => a.order - b.order),
    [working.packages],
  )
  const sections = useMemo(
    () => normalizeMenuSections(working.menuSections).sort((a, b) => a.order - b.order),
    [working.menuSections],
  )
  const foods = useMemo(
    () => [...(working.foods || [])].sort((a, b) => a.nameEn.localeCompare(b.nameEn)),
    [working.foods],
  )
  const sectionName = (id) => sections.find((section) => section.id === id)?.nameEn || 'No section'

  // The editor auto-saves every change into the Packages draft (debounced),
  // exactly like the other admin editors — there is no Save button to forget
  // and switching tabs or pages cannot lose work.
  const autosavePackage = (pkg) => {
    const touched = updateDraft(
      (draft) => {
        const list = normalizePackages(draft.packages)
        const index = list.findIndex((item) => item.id === pkg.id)
        if (index >= 0) list[index] = pkg
        else list.push(pkg)
        draft.packages = list
      },
      { type: 'packages', label: pkg.nameEn || 'Package', action: 'updated' },
    )
    setEditing(pkg)
    toastTouchedPages(toast, touched, ['packages'])
  }

  const discardNewPackage = async (pkg) => {
    const ok = await confirm({
      title: 'Throw away this new package?',
      description: 'It was auto-saved to the Packages draft while you edited. Discarding removes it from the draft.',
      confirmLabel: 'Discard package',
      destructive: true,
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.packages = normalizePackages(draft.packages).filter((item) => item.id !== pkg.id)
      },
      { type: 'packages', label: pkg.nameEn || 'Package', action: 'deleted' },
    )
    setEditing(null)
  }

  const patchPackage = (id, patch, label) => {
    const touched = updateDraft(
      (draft) => {
        draft.packages = normalizePackages(draft.packages).map((pkg) =>
          pkg.id === id ? normalizePackage({ ...pkg, ...patch }) : pkg,
        )
      },
      { type: 'packages', label, action: 'updated' },
    )
    toastTouchedPages(toast, touched, ['packages'])
  }

  const deletePackage = async (pkg) => {
    const ok = await confirm({
      title: `Delete “${pkg.nameEn}”?`,
      description: 'It will be removed from the Packages draft. Publish to apply it live.',
      confirmLabel: 'Delete package',
      destructive: true,
    })
    if (!ok) return
    const touched = updateDraft(
      (draft) => {
        draft.packages = normalizePackages(draft.packages).filter((item) => item.id !== pkg.id)
      },
      { type: 'packages', label: pkg.nameEn, action: 'deleted' },
    )
    toast({ type: 'success', title: 'Package deleted from draft', description: 'Publish Packages to apply it live.' })
    toastTouchedPages(toast, touched, ['packages'])
  }

  const movePackage = (id, direction) => {
    const touched = updateDraft(
      (draft) => {
        const list = normalizePackages(draft.packages).sort((a, b) => a.order - b.order)
        const index = list.findIndex((item) => item.id === id)
        const target = index + direction
        if (index < 0 || target < 0 || target >= list.length) return
        ;[list[index], list[target]] = [list[target], list[index]]
        draft.packages = list.map((pkg, i) => ({ ...pkg, order: i + 1 }))
      },
      { type: 'packages', label: 'Package order', action: 'reordered' },
    )
    toastTouchedPages(toast, touched, ['packages'])
  }

  const saveSections = (next, label) => {
    const touched = updateDraft(
      (draft) => {
        draft.menuSections = next.map((section, index) => ({ ...section, order: index + 1 }))
      },
      { type: 'packages', label, action: 'updated' },
    )
    toastTouchedPages(toast, touched, ['packages'])
  }

  const startNew = (pkg) => {
    setTab('packages')
    setEditing(normalizePackage(pkg))
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Universal Package Builder"
        title="Packages & Promotions"
        description="Build any package type — gathering boxes, lunch offers, promotions — with fixed items, selection groups, optional items, extra charges, free items, quantity offers, schedules and highlights. No hardcoded package types."
        actions={
          <Button onClick={() => startNew(blankPackage(sections[0]?.id || ''))}>
            <Plus className="h-4 w-4" /> New Package
          </Button>
        }
      />
      <PublishBar pageId="packages" label="packages" previewHref="/menu?preview=packages" />
      <AdminNote>
        Packages publish independently from the menu and homepage. Schedules use Asia/Riyadh time and
        update automatically on the customer site. Editing a package saves automatically to the draft.
      </AdminNote>

      <div className="mt-5">
        <Tabs
          items={[
            { value: 'packages', label: `Packages (${packages.length})` },
            { value: 'sections', label: `Menu Sections (${sections.length})` },
          ]}
          value={tab}
          onChange={setTab}
          idPrefix="packages-manager"
        />
      </div>

      <TabPanel idPrefix="packages-manager" value={tab} activeValue={tab}>
      {tab === 'sections' ? (
        <SectionsEditor sections={sections} packages={packages} onSave={saveSections} />
      ) : editing ? (
        <PackageEditor
          key={editing.id}
          initial={editing}
          isNew={!packages.some((pkg) => pkg.id === editing.id)}
          foods={foods}
          sections={sections}
          onAutosave={autosavePackage}
          onClose={() => setEditing(null)}
          onDiscardNew={discardNewPackage}
        />
      ) : (
        <>
          <div className="mt-5">
            <p className="text-sm font-semibold text-foreground">Start from a template</p>
            <p className="mt-0.5 text-xs text-muted">Pre-filled starting points — everything stays editable.</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {PACKAGE_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => startNew(template.make(sections[0]?.id || '', foods))}
                  className="min-h-10 rounded-xl border border-border bg-card px-4 py-3.5 text-left shadow-soft transition hover:border-primary/40 hover:shadow-lift"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Gift className="h-4 w-4 text-primary" />
                    {template.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{template.description}</span>
                </button>
              ))}
            </div>
          </div>

          {packages.length ? (
            <div className="mt-5 space-y-3">
              {packages.map((pkg) => {
                const state = promotionStatus(pkg)
                const check = validatePackage(pkg, { sections, foods })
                return (
                  <Card key={pkg.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">{pkg.nameEn || 'Unnamed package'}</p>
                        <span className="arabic text-sm text-muted" dir="rtl">{pkg.nameAr}</span>
                        <Badge variant={state.available ? 'success' : 'warning'}>
                          {state.status}
                        </Badge>
                        {pkg.highlight.home ? <Badge variant="primary">Homepage highlight</Badge> : null}
                        {pkg.highlight.menu ? <Badge variant="primary">Menu highlight</Badge> : null}
                        {check.errors.length ? (
                          <Badge variant="warning">{check.errors.length} problem{check.errors.length === 1 ? '' : 's'} — fix before publishing</Badge>
                        ) : check.warnings.length ? (
                          <Badge variant="default">{check.warnings.length} warning{check.warnings.length === 1 ? '' : 's'}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted">
                        <span className="price font-semibold text-primary">{formatSAR(pkg.price)}</span>
                        {' · '}{sectionName(pkg.sectionId)}
                        {' · '}{pkg.selectionGroups.length} selection group(s)
                        {' · '}{pkg.quantityOffers.length} quantity offer(s)
                        {scheduleSummary(pkg) ? ` · ${scheduleSummary(pkg)}` : ' · Always available'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <IconButton label="Move up" onClick={() => movePackage(pkg.id, -1)}><ArrowUp className="h-4 w-4" /></IconButton>
                      <IconButton label="Move down" onClick={() => movePackage(pkg.id, 1)}><ArrowDown className="h-4 w-4" /></IconButton>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="min-h-10"
                        onClick={() => patchPackage(pkg.id, { paused: !pkg.paused }, pkg.nameEn)}
                      >
                        {pkg.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        {pkg.paused ? 'Resume' : 'Pause'}
                      </Button>
                      <label className="flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted">
                        Active
                        <Switch
                          checked={pkg.active}
                          label={`${pkg.nameEn} active`}
                          onCheckedChange={(value) => patchPackage(pkg.id, { active: value }, pkg.nameEn)}
                        />
                      </label>
                      <Button size="sm" className="min-h-10" onClick={() => setEditing(pkg)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <IconButton label={`Delete ${pkg.nameEn}`} danger onClick={() => deletePackage(pkg)}>
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                icon={Gift}
                title="No packages yet"
                description="Create your first package with the Universal Package Builder, or start from a template above."
                action={
                  <Button onClick={() => startNew(blankPackage(sections[0]?.id || ''))}>
                    <Plus className="h-4 w-4" /> New Package
                  </Button>
                }
              />
            </div>
          )}
        </>
      )}
      </TabPanel>
    </div>
  )
}

function IconButton({ label, danger, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card transition focus-ring ${
        danger ? 'text-muted hover:border-red-300 hover:text-red-600' : 'text-muted hover:border-primary/40 hover:text-primary'
      }`}
      {...props}
    >
      {children}
    </button>
  )
}

function SectionsEditor({ sections, packages, onSave }) {
  const confirm = useConfirm()
  const update = (id, patch) =>
    onSave(sections.map((section) => (section.id === id ? { ...section, ...patch } : section)), 'Menu section')
  const move = (id, direction) => {
    const list = [...sections]
    const index = list.findIndex((section) => section.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
    onSave(list, 'Menu section order')
  }
  const remove = async (section) => {
    const count = packages.filter((pkg) => pkg.sectionId === section.id).length
    const ok = await confirm({
      title: `Delete section “${section.nameEn}”?`,
      description: count
        ? `${count} package(s) are placed here. They will keep their data but will not show in a section until you place them again.`
        : 'The section will be removed from the Packages draft.',
      confirmLabel: 'Delete section',
      destructive: true,
    })
    if (ok) onSave(sections.filter((item) => item.id !== section.id), section.nameEn)
  }

  return (
    <div className="mt-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Dynamic menu sections. Place any package in any section from the package editor — nothing is hardcoded.
        </p>
        <Button
          size="sm"
          className="min-h-10"
          onClick={() =>
            onSave(
              [...sections, { id: uid('msec'), nameEn: 'New Section', nameAr: '', descEn: '', descAr: '', active: true, order: sections.length + 1 }],
              'New menu section',
            )
          }
        >
          <Plus className="h-4 w-4" /> Add Section
        </Button>
      </div>
      {sections.map((section) => (
        <Card key={section.id} className="p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Section name (English)" htmlFor={`msec-${section.id}-nameEn`}>
              <Input id={`msec-${section.id}-nameEn`} value={section.nameEn} onChange={(e) => update(section.id, { nameEn: e.target.value })} />
            </Field>
            <Field label="Section name (Arabic)" htmlFor={`msec-${section.id}-nameAr`}>
              <Input id={`msec-${section.id}-nameAr`} value={section.nameAr} dir="rtl" onChange={(e) => update(section.id, { nameAr: e.target.value })} />
            </Field>
            <Field label="Description (English)" htmlFor={`msec-${section.id}-descEn`}>
              <Input id={`msec-${section.id}-descEn`} value={section.descEn} onChange={(e) => update(section.id, { descEn: e.target.value })} />
            </Field>
            <Field label="Description (Arabic)" htmlFor={`msec-${section.id}-descAr`}>
              <Input id={`msec-${section.id}-descAr`} value={section.descAr} dir="rtl" onChange={(e) => update(section.id, { descAr: e.target.value })} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">
              {packages.filter((pkg) => pkg.sectionId === section.id).length} package(s) placed here
            </span>
            <span className="flex-1" />
            <label className="flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted">
              Visible
              <Switch checked={section.active} label={`${section.nameEn} visible`} onCheckedChange={(v) => update(section.id, { active: v })} />
            </label>
            <IconButton label="Move section up" onClick={() => move(section.id, -1)}><ArrowUp className="h-4 w-4" /></IconButton>
            <IconButton label="Move section down" onClick={() => move(section.id, 1)}><ArrowDown className="h-4 w-4" /></IconButton>
            <IconButton label={`Delete ${section.nameEn}`} danger onClick={() => remove(section)}><Trash2 className="h-4 w-4" /></IconButton>
          </div>
        </Card>
      ))}
      {!sections.length ? (
        <EmptyState icon={Layers} title="No menu sections" description="Add a section, then place packages in it." />
      ) : null}
    </div>
  )
}

// --- Package editor --------------------------------------------------------
// Auto-saves to the Packages draft (debounced) like every other editor.
// Validation errors/warnings are listed at the top and inline; tapping one
// opens its section and scrolls to the field.

const CARD_DISPLAY_LABELS = {
  image: 'Photo',
  description: 'Description',
  price: 'Price',
  badge: 'Offer badge',
  message: 'Offer message',
  included: 'Included items',
  selection: 'Choose-your-own groups',
  freeItems: 'Free items',
  quantityOffers: 'Buy-more offers',
  validity: 'Valid days & times',
}

// Which accordion a validation field belongs to.
function sectionForField(field) {
  if (field.startsWith('selectionGroups')) return 'groups'
  if (field.startsWith('fixedItems')) return 'fixed'
  if (field.startsWith('optionalItems')) return 'optional'
  if (field.startsWith('freeItems')) return 'free'
  if (field.startsWith('quantityOffers')) return 'offers'
  if (field.startsWith('schedule')) return 'schedule'
  if (field.startsWith('price') || field.startsWith('quantityTiers')) return 'pricing'
  return 'basics'
}

function PackageEditor({ initial, isNew, foods, sections, onAutosave, onClose, onDiscardNew }) {
  const confirm = useConfirm()
  const [pkg, setPkg] = useState(() => normalizePackage(structuredClone(initial)))
  const [openSections, setOpenSections] = useState(() => new Set(['basics', 'pricing']))
  const [savedAt, setSavedAt] = useState(null)
  const firstRender = useRef(true)
  const latest = useRef(pkg)
  latest.current = pkg
  const autosaveRef = useRef(onAutosave)
  autosaveRef.current = onAutosave
  const dirtyRef = useRef(false)

  const set = (patch) => setPkg((prev) => normalizePackage({ ...prev, ...patch }))
  const setNested = (key, patch) => setPkg((prev) => normalizePackage({ ...prev, [key]: { ...prev[key], ...patch } }))

  const check = useMemo(() => validatePackage(pkg, { sections, foods }), [pkg, sections, foods])
  const issueFor = (field) =>
    check.errors.find((issue) => issue.field === field) ||
    check.warnings.find((issue) => issue.field === field)

  // Debounced auto-save; flush on unmount so tab/page switches keep work.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return undefined
    }
    dirtyRef.current = true
    const timer = window.setTimeout(() => {
      autosaveRef.current(latest.current)
      dirtyRef.current = false
      setSavedAt(new Date())
    }, 600)
    return () => window.clearTimeout(timer)
  }, [pkg])

  useEffect(
    () => () => {
      if (dirtyRef.current) autosaveRef.current(latest.current)
    },
    [],
  )

  const toggleSection = (key) =>
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const goToIssue = (issue) => {
    const sectionKey = sectionForField(issue.field)
    setOpenSections((prev) => new Set(prev).add(sectionKey))
    window.setTimeout(() => {
      const exact = document.querySelector(`[data-pkg-field="${issue.field}"]`)
      const prefix = issue.field.split('.').slice(0, 2).join('.')
      const target =
        exact ||
        document.querySelector(`[data-pkg-field^="${prefix}"]`) ||
        document.querySelector(`[data-pkg-section="${sectionKey}"]`)
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      target?.querySelector?.('input, select, textarea, button')?.focus?.({ preventScroll: true })
    }, 60)
  }

  const handleClose = async () => {
    if (check.errors.length) {
      const ok = await confirm({
        title: 'This package still has problems',
        description: `${check.errors.map((issue) => issue.message).join(' ')} It is saved in the draft, but Packages cannot be published until these are fixed. Close anyway?`,
        confirmLabel: 'Close anyway',
        cancelLabel: 'Keep editing',
        destructive: false,
      })
      if (!ok) {
        goToIssue(check.errors[0])
        return
      }
    } else if (check.warnings.length) {
      const ok = await confirm({
        title: 'Check these warnings',
        description: check.warnings.map((issue) => issue.message).join(' '),
        confirmLabel: 'Close',
        cancelLabel: 'Keep editing',
        destructive: false,
      })
      if (!ok) return
    }
    onClose()
  }

  const removeWithConfirm = async (title, description, apply) => {
    const ok = await confirm({ title, description, confirmLabel: 'Remove', destructive: true })
    if (ok) apply()
  }

  const fieldError = (field) => {
    const issue = issueFor(field)
    return issue && check.errors.includes(issue) ? issue.message : undefined
  }
  const fieldHint = (field, fallback) => {
    const issue = issueFor(field)
    return issue && !check.errors.includes(issue) ? issue.message : fallback
  }

  return (
    <div className="mt-5">
      {(check.errors.length || check.warnings.length) ? (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-xs leading-5 ${
            check.errors.length
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300'
          }`}
          role="alert"
        >
          <p className="font-semibold">
            {check.errors.length
              ? `${check.errors.length} problem${check.errors.length === 1 ? '' : 's'} to fix before publishing`
              : 'Please check'}
          </p>
          <ul className="mt-1.5 space-y-1">
            {[...check.errors, ...check.warnings].map((issue) => (
              <li key={`${issue.field}-${issue.message}`}>
                <button
                  type="button"
                  onClick={() => goToIssue(issue)}
                  className="min-h-10 text-left font-medium underline decoration-dotted underline-offset-2 hover:decoration-solid"
                >
                  {issue.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="order-2 space-y-4 xl:order-1">
          <AccordionSection
            sectionKey="basics"
            icon={Gift}
            title="Package basics"
            description="Name, description, photo and where it appears in the menu."
            open={openSections.has('basics')}
            onToggle={toggleSection}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div data-pkg-field="nameEn">
                <Field label="Name (English)" required htmlFor="pkg-nameEn" error={fieldError('nameEn')}>
                  <Input id="pkg-nameEn" value={pkg.nameEn} onChange={(e) => set({ nameEn: e.target.value })} placeholder="Gathering Box" />
                </Field>
              </div>
              <div data-pkg-field="nameAr">
                <Field label="Name (Arabic)" htmlFor="pkg-nameAr" hint={fieldHint('nameAr')}>
                  <Input id="pkg-nameAr" value={pkg.nameAr} dir="rtl" onChange={(e) => set({ nameAr: e.target.value })} />
                </Field>
              </div>
              <Field label="Description (English)" htmlFor="pkg-descEn">
                <Textarea id="pkg-descEn" rows={3} value={pkg.descEn} onChange={(e) => set({ descEn: e.target.value })} />
              </Field>
              <div data-pkg-field="descAr">
                <Field label="Description (Arabic)" htmlFor="pkg-descAr" hint={fieldHint('descAr')}>
                  <Textarea id="pkg-descAr" rows={3} value={pkg.descAr} dir="rtl" onChange={(e) => set({ descAr: e.target.value })} />
                </Field>
              </div>
              <div data-pkg-field="sectionId">
                <Field label="Menu section (where customers see it)" htmlFor="pkg-section" hint={fieldHint('sectionId')}>
                  <Select id="pkg-section" value={pkg.sectionId} onChange={(e) => set({ sectionId: e.target.value })}>
                    <option value="">No section — will not show in the menu</option>
                    {sections.map((section) => (
                      <option key={section.id} value={section.id}>{section.nameEn}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Display order" htmlFor="pkg-order">
                <Input id="pkg-order" type="number" value={pkg.order} onChange={(e) => set({ order: Number(e.target.value) || 0 })} />
              </Field>
            </div>
            <div className="mt-4">
              <ImageField label="Package image" value={pkg.image} onChange={(value) => set({ image: value })} />
            </div>
            <div className="mt-4 flex flex-wrap gap-5">
              <ToggleRow label="Active (customers can see it)" checked={pkg.active} onChange={(v) => set({ active: v })} />
              <ToggleRow label="Paused (temporarily hidden)" checked={pkg.paused} onChange={(v) => set({ paused: v })} />
            </div>
          </AccordionSection>

          <AccordionSection
            sectionKey="pricing"
            icon={Layers}
            title="Pricing"
            description="One fixed price, or a lower price when buying more."
            open={openSections.has('pricing')}
            onToggle={toggleSection}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Pricing mode" htmlFor="pkg-pricing-mode">
                <Select id="pkg-pricing-mode" value={pkg.pricingMode} onChange={(e) => set({ pricingMode: e.target.value })}>
                  <option value="fixed">Fixed package price</option>
                  <option value="quantity">Quantity-based pricing</option>
                </Select>
              </Field>
              <div data-pkg-field="price">
                <Field label="Package price (SAR)" htmlFor="pkg-price" error={fieldError('price')} hint={fieldHint('price')}>
                  <Input id="pkg-price" type="number" min="0" step="0.01" value={pkg.price} onChange={(e) => set({ price: Number(e.target.value) || 0 })} />
                </Field>
              </div>
              <Field label="Quantity offers rule" htmlFor="pkg-offer-rule">
                <Select id="pkg-offer-rule" value={pkg.offerRule} onChange={(e) => set({ offerRule: e.target.value })}>
                  <option value="stack">Offers stack together</option>
                  <option value="tier">Only highest matching tier</option>
                </Select>
              </Field>
            </div>
            {pkg.pricingMode === 'quantity' ? (
              <div className="mt-4 space-y-2" data-pkg-field="quantityTiers">
                {fieldHint('quantityTiers') ? <p className="text-xs text-amber-700 dark:text-amber-400">{fieldHint('quantityTiers')}</p> : null}
                {pkg.quantityTiers.map((tier) => (
                  <div key={tier.id} className="flex flex-wrap items-end gap-2" data-pkg-field={`quantityTiers.${tier.id}`}>
                    <Field label="From quantity" className="w-36" htmlFor={`tier-${tier.id}-qty`}>
                      <Input id={`tier-${tier.id}-qty`} type="number" min="1" value={tier.minQty} onChange={(e) => set({ quantityTiers: pkg.quantityTiers.map((t) => t.id === tier.id ? { ...t, minQty: Number(e.target.value) || 1 } : t) })} />
                    </Field>
                    <Field label="Unit price (SAR)" className="w-40" htmlFor={`tier-${tier.id}-price`}>
                      <Input id={`tier-${tier.id}-price`} type="number" min="0" step="0.01" value={tier.unitPrice} onChange={(e) => set({ quantityTiers: pkg.quantityTiers.map((t) => t.id === tier.id ? { ...t, unitPrice: Number(e.target.value) || 0 } : t) })} />
                    </Field>
                    <IconButton
                      label="Remove price tier"
                      danger
                      onClick={() =>
                        removeWithConfirm('Remove this price tier?', 'Customers will pay the package price for that quantity instead.', () =>
                          set({ quantityTiers: pkg.quantityTiers.filter((t) => t.id !== tier.id) }),
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                ))}
                <Button size="sm" variant="secondary" className="min-h-10" onClick={() => set({ quantityTiers: [...pkg.quantityTiers, { id: uid('tier'), minQty: 2, unitPrice: pkg.price }] })}>
                  <Plus className="h-3.5 w-3.5" /> Add price tier
                </Button>
              </div>
            ) : null}
          </AccordionSection>

          <AccordionSection
            sectionKey="fixed"
            icon={Layers}
            title="Included items"
            description="Items always inside the package. Turn off for a fully choose-your-own package."
            open={openSections.has('fixed')}
            onToggle={toggleSection}
            action={<ToggleRow label="Include fixed items" checked={pkg.fixedItemsEnabled} onChange={(v) => set({ fixedItemsEnabled: v })} />}
          >
            {pkg.fixedItemsEnabled ? (
              <div data-pkg-field="fixedItems">
                <FoodRows
                  rows={pkg.fixedItems}
                  foods={foods}
                  qtyLabel="Qty"
                  fieldPrefix="fixedItems"
                  onChange={(rows) => set({ fixedItems: rows })}
                  makeRow={() => ({ id: uid('fi'), foodId: foods[0]?.id || '', qty: 1 })}
                />
              </div>
            ) : (
              <p className="text-xs text-muted">Turned off — no fixed items will show to customers.</p>
            )}
          </AccordionSection>

          <AccordionSection
            sectionKey="groups"
            icon={Layers}
            title="Choose-your-own groups"
            description="Groups where the customer picks, e.g. choose 2 mains."
            open={openSections.has('groups')}
            onToggle={toggleSection}
            action={
              <Button
                size="sm"
                variant="secondary"
                className="min-h-10"
                onClick={() =>
                  set({
                    selectionGroups: [
                      ...pkg.selectionGroups,
                      { id: uid('grp'), nameEn: 'Choose items', nameAr: '', min: 1, max: 1, exact: null, allowRepeat: false, repeatLimit: 1, items: [] },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add group
              </Button>
            }
          >
            <div className="space-y-4">
              {pkg.selectionGroups.map((group) => (
                <SelectionGroupEditor
                  key={group.id}
                  group={group}
                  foods={foods}
                  issues={[...check.errors, ...check.warnings].filter((issue) => issue.field.startsWith(`selectionGroups.${group.id}`))}
                  onChange={(next) =>
                    set({ selectionGroups: pkg.selectionGroups.map((g) => (g.id === group.id ? next : g)) })
                  }
                  onRemove={() =>
                    removeWithConfirm(
                      `Remove group “${group.nameEn || 'Choose items'}”?`,
                      'Customers will no longer choose from this group.',
                      () => set({ selectionGroups: pkg.selectionGroups.filter((g) => g.id !== group.id) }),
                    )
                  }
                />
              ))}
              {!pkg.selectionGroups.length ? <p className="text-xs text-muted">No selection groups. Fully fixed packages need none.</p> : null}
            </div>
          </AccordionSection>

          <AccordionSection
            sectionKey="optional"
            icon={Plus}
            title="Optional extras"
            description="Extra items the customer may add for an extra charge, or skip."
            open={openSections.has('optional')}
            onToggle={toggleSection}
          >
            <FoodRows
              rows={pkg.optionalItems}
              foods={foods}
              qtyLabel="Max qty"
              qtyKey="maxQty"
              charge
              fieldPrefix="optionalItems"
              onChange={(rows) => set({ optionalItems: rows })}
              makeRow={() => ({ id: uid('opt'), foodId: foods[0]?.id || '', extraCharge: 0, maxQty: 1 })}
            />
          </AccordionSection>

          <AccordionSection
            sectionKey="free"
            icon={Gift}
            title="Free items"
            description="Free items included with every package. Set a minimum package quantity to make a free item conditional. Leave empty to hide."
            open={openSections.has('free')}
            onToggle={toggleSection}
          >
            <FoodRows
              rows={pkg.freeItems}
              foods={foods}
              qtyLabel="Free qty"
              condition
              fieldPrefix="freeItems"
              onChange={(rows) => set({ freeItems: rows })}
              makeRow={() => ({ id: uid('free'), foodId: foods[0]?.id || '', qty: 1, minQty: 1, conditionEn: '', conditionAr: '' })}
            />
          </AccordionSection>

          <AccordionSection
            sectionKey="offers"
            icon={Gift}
            title="Buy-more offers"
            description="Free items when the customer buys a quantity, e.g. buy 2 get 1 free."
            open={openSections.has('offers')}
            onToggle={toggleSection}
            action={
              <Button
                size="sm"
                variant="secondary"
                className="min-h-10"
                onClick={() =>
                  set({
                    quantityOffers: [
                      ...pkg.quantityOffers,
                      { id: uid('qo'), minQty: 2, repeatMode: 'multiple', maxRedemptions: null, freeItems: [], messageEn: '', messageAr: '' },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add offer
              </Button>
            }
          >
            <div className="space-y-4">
              {pkg.quantityOffers.map((offer) => (
                <div key={offer.id} className="rounded-2xl border border-border bg-surface p-4" data-pkg-field={`quantityOffers.${offer.id}`}>
                  <div className="grid gap-3 md:grid-cols-[140px_1fr_1fr_auto]">
                    <Field label="Buy quantity" htmlFor={`offer-${offer.id}-qty`}>
                      <Input
                        id={`offer-${offer.id}-qty`}
                        type="number" min="1" value={offer.minQty}
                        onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, minQty: Number(e.target.value) || 1 } : o) })}
                      />
                    </Field>
                    <Field label="How often does it apply?" htmlFor={`offer-${offer.id}-repeat`}>
                      <Select
                        id={`offer-${offer.id}-repeat`}
                        value={offer.repeatMode || 'multiple'}
                        onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, repeatMode: e.target.value } : o) })}
                      >
                        <option value="multiple">Every qualifying multiple (buy 4 = 2× offer)</option>
                        <option value="once">Once per order</option>
                      </Select>
                    </Field>
                    <Field label="Max times (blank = no cap)" htmlFor={`offer-${offer.id}-maxRedemptions`}>
                      <Input
                        id={`offer-${offer.id}-maxRedemptions`}
                        type="number" min="1" value={offer.maxRedemptions ?? ''}
                        onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, maxRedemptions: e.target.value === '' ? null : Number(e.target.value) } : o) })}
                      />
                    </Field>
                    <Field label="Offer message (English)" htmlFor={`offer-${offer.id}-msgEn`}>
                      <Input
                        id={`offer-${offer.id}-msgEn`}
                        value={offer.messageEn}
                        onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, messageEn: e.target.value } : o) })}
                      />
                    </Field>
                    <Field label="Offer message (Arabic)" htmlFor={`offer-${offer.id}-msgAr`}>
                      <Input
                        id={`offer-${offer.id}-msgAr`}
                        value={offer.messageAr} dir="rtl"
                        onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, messageAr: e.target.value } : o) })}
                      />
                    </Field>
                    <div className="flex items-end">
                      <IconButton
                        label="Remove offer"
                        danger
                        onClick={() =>
                          removeWithConfirm('Remove this buy-more offer?', 'Customers will no longer get its free items.', () =>
                            set({ quantityOffers: pkg.quantityOffers.filter((o) => o.id !== offer.id) }),
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-muted">Free items for this offer</p>
                  <FoodRows
                    rows={offer.freeItems}
                    foods={foods}
                    qtyLabel="Free qty"
                    fieldPrefix={`quantityOffers.${offer.id}.freeItems`}
                    onChange={(rows) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, freeItems: rows } : o) })}
                    makeRow={() => ({ id: uid('qof'), foodId: foods[0]?.id || '', qty: 1 })}
                  />
                </div>
              ))}
              {!pkg.quantityOffers.length ? <p className="text-xs text-muted">No buy-more offers.</p> : null}
            </div>
          </AccordionSection>

          <AccordionSection
            sectionKey="promo"
            icon={Sparkles}
            title="Promotion message & card display"
            description="Badge and message on the card, and what the card shows."
            open={openSections.has('promo')}
            onToggle={toggleSection}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Promotion title (English)" htmlFor="pkg-promo-titleEn"><Input id="pkg-promo-titleEn" value={pkg.promo.titleEn} onChange={(e) => setNested('promo', { titleEn: e.target.value })} /></Field>
              <Field label="Promotion title (Arabic)" htmlFor="pkg-promo-titleAr"><Input id="pkg-promo-titleAr" value={pkg.promo.titleAr} dir="rtl" onChange={(e) => setNested('promo', { titleAr: e.target.value })} /></Field>
              <Field label="Badge (English)" htmlFor="pkg-promo-badgeEn"><Input id="pkg-promo-badgeEn" value={pkg.promo.badgeEn} onChange={(e) => setNested('promo', { badgeEn: e.target.value })} /></Field>
              <Field label="Badge (Arabic)" htmlFor="pkg-promo-badgeAr"><Input id="pkg-promo-badgeAr" value={pkg.promo.badgeAr} dir="rtl" onChange={(e) => setNested('promo', { badgeAr: e.target.value })} /></Field>
              <Field label="Customer message (English)" htmlFor="pkg-promo-msgEn"><Textarea id="pkg-promo-msgEn" rows={2} value={pkg.promo.messageEn} onChange={(e) => setNested('promo', { messageEn: e.target.value })} /></Field>
              <Field label="Customer message (Arabic)" htmlFor="pkg-promo-msgAr"><Textarea id="pkg-promo-msgAr" rows={2} value={pkg.promo.messageAr} dir="rtl" onChange={(e) => setNested('promo', { messageAr: e.target.value })} /></Field>
            </div>
            <div className="mt-4 flex flex-wrap gap-5">
              <ToggleRow label="Message on card" checked={pkg.promo.showOnCard} onChange={(v) => setNested('promo', { showOnCard: v })} />
              <ToggleRow label="Message on details page" checked={pkg.promo.showOnDetails} onChange={(v) => setNested('promo', { showOnDetails: v })} />
            </div>
            <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted">Show on package card</p>
            <div className="flex flex-wrap gap-5">
              {Object.keys(pkg.cardDisplay).map((key) => (
                <ToggleRow
                  key={key}
                  label={CARD_DISPLAY_LABELS[key] || key}
                  checked={pkg.cardDisplay[key]}
                  onChange={(v) => setNested('cardDisplay', { [key]: v })}
                />
              ))}
            </div>
          </AccordionSection>

          <ScheduleEditor pkg={pkg} set={set} issues={[...check.errors, ...check.warnings]} open={openSections.has('schedule')} onToggle={toggleSection} />

          <AccordionSection
            sectionKey="highlights"
            icon={Sparkles}
            title="Promotion highlights"
            description="Feature this package on the homepage or menu highlight slider."
            open={openSections.has('highlights')}
            onToggle={toggleSection}
          >
            <div className="flex flex-wrap gap-5">
              <ToggleRow label="Homepage highlight" checked={pkg.highlight.home} onChange={(v) => setNested('highlight', { home: v })} />
              <ToggleRow label="Digital menu highlight" checked={pkg.highlight.menu} onChange={(v) => setNested('highlight', { menu: v })} />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <Field label="Highlight order" htmlFor="pkg-hl-order">
                <Input id="pkg-hl-order" type="number" value={pkg.highlight.order} onChange={(e) => setNested('highlight', { order: Number(e.target.value) || 0 })} />
              </Field>
              <Field label="Highlight layout" htmlFor="pkg-hl-layout">
                <Select id="pkg-hl-layout" value={pkg.highlight.layout} onChange={(e) => setNested('highlight', { layout: e.target.value })}>
                  <option value="slider">Slider</option>
                  <option value="grid">Grid</option>
                </Select>
              </Field>
              <Field label="Highlight title (English)" htmlFor="pkg-hl-titleEn">
                <Input id="pkg-hl-titleEn" value={pkg.highlight.titleEn} onChange={(e) => setNested('highlight', { titleEn: e.target.value })} placeholder="Defaults to package name" />
              </Field>
              <Field label="Highlight title (Arabic)" htmlFor="pkg-hl-titleAr">
                <Input id="pkg-hl-titleAr" value={pkg.highlight.titleAr} dir="rtl" onChange={(e) => setNested('highlight', { titleAr: e.target.value })} />
              </Field>
              <Field label="Highlight description (English)" htmlFor="pkg-hl-descEn">
                <Input id="pkg-hl-descEn" value={pkg.highlight.descEn} onChange={(e) => setNested('highlight', { descEn: e.target.value })} />
              </Field>
              <Field label="Highlight message (English)" htmlFor="pkg-hl-msgEn">
                <Input id="pkg-hl-msgEn" value={pkg.highlight.messageEn} onChange={(e) => setNested('highlight', { messageEn: e.target.value })} />
              </Field>
              <Field label="Homepage-only title (optional)" htmlFor="pkg-hl-homeTitle">
                <Input
                  id="pkg-hl-homeTitle"
                  value={pkg.highlight.homeContent?.titleEn || ''}
                  onChange={(e) => setNested('highlight', { homeContent: { ...pkg.highlight.homeContent, titleEn: e.target.value } })}
                />
              </Field>
              <Field label="Menu-only title (optional)" htmlFor="pkg-hl-menuTitle">
                <Input
                  id="pkg-hl-menuTitle"
                  value={pkg.highlight.menuContent?.titleEn || ''}
                  onChange={(e) => setNested('highlight', { menuContent: { ...pkg.highlight.menuContent, titleEn: e.target.value } })}
                />
              </Field>
            </div>
            <div className="mt-4">
              <ImageField
                label="Highlight image (optional, defaults to package image)"
                value={pkg.highlight.image}
                onChange={(value) => setNested('highlight', { image: value })}
              />
            </div>
          </AccordionSection>
        </div>

        <div className="order-1 xl:order-2 xl:sticky xl:top-40">
          <PackagePreview pkg={pkg} foods={foods} sections={sections} />
        </div>
      </div>

      <div className="sticky bottom-4 mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 p-3 shadow-lift backdrop-blur">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" />
          Saved automatically{savedAt ? ` · ${savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ' to the Packages draft'}
        </span>
        <span className="flex-1" />
        {isNew ? (
          <Button variant="destructive-outline" className="min-h-10" onClick={() => onDiscardNew(pkg)}>
            Discard new package
          </Button>
        ) : null}
        <Button className="min-h-10" onClick={handleClose}>
          Done — back to packages
        </Button>
      </div>
    </div>
  )
}

function AccordionSection({ sectionKey, icon: Icon, title, description, open, onToggle, action, children }) {
  return (
    <Card className="overflow-hidden" data-pkg-section={sectionKey}>
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => onToggle(sectionKey)}
          className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold text-foreground">{title}</span>
            {description ? <span className="block text-xs leading-5 text-muted">{description}</span> : null}
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {action}
      </div>
      {open ? <div className="border-t border-border px-5 py-4">{children}</div> : null}
    </Card>
  )
}

// Live, PackageCard-like preview from the current (unsaved-to-live) values.
function PackagePreview({ pkg, foods, sections }) {
  const foodName = (id) => foods.find((food) => food.id === id)?.nameEn || 'Item'
  const state = promotionStatus(pkg)
  const section = sections.find((item) => item.id === pkg.sectionId)
  return (
    <Card className="overflow-hidden">
      <p className="border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
        Live preview — how the card will look
      </p>
      {pkg.cardDisplay.image && pkg.image ? (
        <img src={pkg.image} alt="" className="aspect-[16/9] w-full object-cover" />
      ) : null}
      <div className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {pkg.cardDisplay.badge && pkg.promo.badgeEn ? <Badge variant="primary">{pkg.promo.badgeEn}</Badge> : null}
          <Badge variant={state.available ? 'success' : 'warning'}>{state.status}</Badge>
          {section ? <span className="text-[11px] text-muted">{section.nameEn}</span> : <span className="text-[11px] font-semibold text-amber-600">No menu section</span>}
        </div>
        <p className="font-display text-xl font-semibold text-foreground">{pkg.nameEn || 'Package name'}</p>
        {pkg.nameAr ? <p className="arabic text-right text-sm text-muted" dir="rtl">{pkg.nameAr}</p> : null}
        {pkg.cardDisplay.description && pkg.descEn ? <p className="text-xs leading-5 text-muted">{pkg.descEn}</p> : null}
        {pkg.cardDisplay.message && pkg.promo.showOnCard && pkg.promo.messageEn ? (
          <p className="rounded-lg bg-primary-soft px-3 py-2 text-xs font-medium text-primary">{pkg.promo.messageEn}</p>
        ) : null}
        {pkg.cardDisplay.included && pkg.fixedItemsEnabled && pkg.fixedItems.length ? (
          <p className="text-xs leading-5 text-muted">
            <span className="font-semibold text-foreground">Includes:</span>{' '}
            {pkg.fixedItems.map((item) => `${item.qty || 1}× ${foodName(item.foodId)}`).join(', ')}
          </p>
        ) : null}
        {pkg.cardDisplay.selection
          ? pkg.selectionGroups.map((group) => (
              <p key={group.id} className="text-xs leading-5 text-muted">
                <span className="font-semibold text-foreground">{group.nameEn || 'Choose'}:</span>{' '}
                {(group.items || []).map((item) => foodName(item.foodId)).join(', ') || 'no items yet'}
              </p>
            ))
          : null}
        {pkg.cardDisplay.freeItems && pkg.freeItems.length ? (
          <p className="text-xs leading-5 text-emerald-700 dark:text-emerald-400">
            Free: {pkg.freeItems.map((item) => `${item.qty || 1}× ${foodName(item.foodId)}${item.minQty > 1 ? ` (order ${item.minQty}+)` : ''}`).join(', ')}
          </p>
        ) : null}
        {pkg.cardDisplay.quantityOffers
          ? pkg.quantityOffers.map((offer) => (
              <p key={offer.id} className="text-xs leading-5 text-muted">
                Buy {offer.minQty}: free {(offer.freeItems || []).map((item) => `${item.qty || 1}× ${foodName(item.foodId)}`).join(', ') || '—'}{offer.repeatMode === 'once' ? ' (once per order)' : ` (every ${offer.minQty})`}
                {offer.messageEn ? ` · ${offer.messageEn}` : ''}
              </p>
            ))
          : null}
        {pkg.cardDisplay.validity && scheduleSummary(pkg) ? (
          <p className="text-xs text-muted">{scheduleSummary(pkg)}</p>
        ) : null}
        <div className="flex items-center justify-between border-t border-border pt-3">
          {pkg.cardDisplay.price ? (
            <span className="price text-lg font-bold text-primary">{formatSAR(pkg.price)}</span>
          ) : <span />}
          <span className="inline-flex min-h-10 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-white">
            Add package
          </span>
        </div>
      </div>
    </Card>
  )
}

function ScheduleEditor({ pkg, set, issues, open, onToggle }) {
  const schedule = pkg.schedule
  const setRule = (rule, patch) =>
    set({ schedule: { ...schedule, [rule]: { ...schedule[rule], ...patch } } })
  const state = promotionStatus(pkg)
  const issueFor = (field) => issues.find((issue) => issue.field === field)

  return (
    <AccordionSection
      sectionKey="schedule"
      icon={CalendarClock}
      title="Schedule & validity (Asia/Riyadh)"
      description="Days, dates and hours when this package can be ordered. Off = always available."
      open={open}
      onToggle={onToggle}
      action={<Badge variant={state.available ? 'success' : 'warning'}>Now: {state.status}</Badge>}
    >
      <p className="text-xs leading-5 text-muted">
        Each rule can be used alone or combined. Disabled rules never restrict the promotion.
        When several rules are enabled, all of them must match. Manual Inactive/Paused always wins.
      </p>

      <div className="mt-4 space-y-4">
        <div className="rounded-2xl border border-border bg-surface p-4" data-pkg-field="schedule.weekdays">
          <ToggleRow
            label="Only on certain days of the week"
            checked={schedule.weekdays.enabled}
            onChange={(v) => setRule('weekdays', { enabled: v })}
          />
          {schedule.weekdays.enabled ? (
            <>
              <div className="mt-3 flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const selected = schedule.weekdays.days.includes(day)
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setRule('weekdays', {
                          days: selected
                            ? schedule.weekdays.days.filter((item) => item !== day)
                            : [...schedule.weekdays.days, day],
                        })
                      }
                      className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-ring ${
                        selected
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-card text-foreground hover:border-primary/50'
                      }`}
                    >
                      {day}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setRule('weekdays', { days: [...WEEKDAYS] })}
                  className="min-h-10 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 focus-ring"
                >
                  Every day
                </button>
              </div>
              {issueFor('schedule.weekdays') ? (
                <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{issueFor('schedule.weekdays').message}</p>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4" data-pkg-field="schedule.dateRange">
          <ToggleRow
            label="Only between certain dates"
            checked={schedule.dateRange.enabled}
            onChange={(v) => setRule('dateRange', { enabled: v })}
          />
          {schedule.dateRange.enabled ? (
            <>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Start date" htmlFor="pkg-sched-start">
                  <Input id="pkg-sched-start" type="date" value={schedule.dateRange.start} onChange={(e) => setRule('dateRange', { start: e.target.value })} />
                </Field>
                <div data-pkg-field="schedule.dateRange.end">
                  <Field label="End date (auto-expires after)" htmlFor="pkg-sched-end" error={issueFor('schedule.dateRange.end')?.message}>
                    <Input id="pkg-sched-end" type="date" value={schedule.dateRange.end} onChange={(e) => setRule('dateRange', { end: e.target.value })} />
                  </Field>
                </div>
              </div>
              {issueFor('schedule.dateRange') ? (
                <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">{issueFor('schedule.dateRange').message}</p>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4" data-pkg-field="schedule.dailyTime">
          <ToggleRow
            label="Only at certain hours each day"
            checked={schedule.dailyTime.enabled}
            onChange={(v) => setRule('dailyTime', { enabled: v })}
          />
          {schedule.dailyTime.enabled ? (
            <>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Daily start time" htmlFor="pkg-sched-time-start">
                  <Input id="pkg-sched-time-start" type="time" value={schedule.dailyTime.start} onChange={(e) => setRule('dailyTime', { start: e.target.value })} />
                </Field>
                <Field label="Daily end time (may cross midnight)" htmlFor="pkg-sched-time-end">
                  <Input id="pkg-sched-time-end" type="time" value={schedule.dailyTime.end} onChange={(e) => setRule('dailyTime', { end: e.target.value })} />
                </Field>
              </div>
              {issueFor('schedule.dailyTime') ? (
                <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{issueFor('schedule.dailyTime').message}</p>
              ) : null}
            </>
          ) : null}
        </div>

        <Field label="When expired" className="max-w-sm" htmlFor="pkg-expired">
          <Select id="pkg-expired" value={pkg.expiredBehavior} onChange={(e) => set({ expiredBehavior: e.target.value })}>
            <option value="hide">Hide from customers</option>
            <option value="show">Show as Expired / Not Available</option>
          </Select>
        </Field>
        {scheduleSummary(pkg) ? (
          <p className="text-xs text-muted">Customer validity text: {scheduleSummary(pkg)}</p>
        ) : null}
      </div>
    </AccordionSection>
  )
}

function SelectionGroupEditor({ group, foods, issues, onChange, onRemove }) {
  const set = (patch) => onChange({ ...group, ...patch })
  return (
    <div className="rounded-2xl border border-border bg-surface p-4" data-pkg-field={`selectionGroups.${group.id}`}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Group name (English)" htmlFor={`grp-${group.id}-nameEn`}>
          <Input id={`grp-${group.id}-nameEn`} value={group.nameEn} onChange={(e) => set({ nameEn: e.target.value })} />
        </Field>
        <Field label="Group name (Arabic)" htmlFor={`grp-${group.id}-nameAr`}>
          <Input id={`grp-${group.id}-nameAr`} value={group.nameAr} dir="rtl" onChange={(e) => set({ nameAr: e.target.value })} />
        </Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div data-pkg-field={`selectionGroups.${group.id}.min`}>
          <Field label="Minimum selections" htmlFor={`grp-${group.id}-min`}>
            <Input id={`grp-${group.id}-min`} type="number" min="0" value={group.min} onChange={(e) => set({ min: Number(e.target.value) || 0 })} />
          </Field>
        </div>
        <div data-pkg-field={`selectionGroups.${group.id}.max`}>
          <Field label="Maximum selections" htmlFor={`grp-${group.id}-max`}>
            <Input id={`grp-${group.id}-max`} type="number" min="0" value={group.max ?? ''} placeholder="No limit" onChange={(e) => set({ max: e.target.value === '' ? null : Number(e.target.value) })} />
          </Field>
        </div>
        <Field label="Exact selections (optional)" htmlFor={`grp-${group.id}-exact`}>
          <Input id={`grp-${group.id}-exact`} type="number" min="0" value={group.exact ?? ''} placeholder="Not exact" onChange={(e) => set({ exact: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
        <Field label="Repeat limit per item" htmlFor={`grp-${group.id}-repeat`}>
          <Input id={`grp-${group.id}-repeat`} type="number" min="1" value={group.repeatLimit ?? ''} placeholder="No limit" disabled={!group.allowRepeat} onChange={(e) => set({ repeatLimit: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
      </div>
      {issues.length ? (
        <ul className="mt-3 space-y-1 text-xs font-medium text-red-600 dark:text-red-400">
          {issues.map((issue) => (
            <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <ToggleRow label="Allow same item multiple times" checked={group.allowRepeat} onChange={(v) => set({ allowRepeat: v })} />
        <span className="flex-1" />
        <Button size="sm" variant="destructive-outline" className="min-h-10" onClick={onRemove}>
          <Trash2 className="h-3.5 w-3.5" /> Remove group
        </Button>
      </div>
      <p className="mt-4 text-xs font-semibold text-muted">Available items (extra charge = premium charge per selection)</p>
      <div data-pkg-field={`selectionGroups.${group.id}.items`}>
        <FoodRows
          rows={group.items}
          foods={foods}
          charge
          fieldPrefix={`selectionGroups.${group.id}.items`}
          onChange={(rows) => set({ items: rows })}
          makeRow={() => ({ id: uid('gi'), foodId: foods[0]?.id || '', extraCharge: 0 })}
        />
      </div>
    </div>
  )
}

// Searchable food picker: type to filter the (long) dish list, then pick.
function FoodPicker({ value, foods, onChange, id }) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const filtered = foods.filter(
    (food) =>
      food.id === value ||
      !needle ||
      `${food.nameEn} ${food.nameAr || ''}`.toLowerCase().includes(needle),
  )
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes…"
          aria-label="Search dishes"
          className="pl-9"
        />
      </div>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose a food item</option>
        {filtered.map((food) => (
          <option key={food.id} value={food.id}>
            {food.nameEn} · {formatSAR(food.price)}
          </option>
        ))}
      </Select>
      {needle && filtered.length <= 1 ? (
        <p className="text-[11px] text-muted">No other dishes match “{query}”.</p>
      ) : null}
    </div>
  )
}

function FoodRows({ rows, foods, onChange, makeRow, qtyLabel, qtyKey = 'qty', charge = false, condition = false, fieldPrefix = 'items' }) {
  const confirm = useConfirm()
  const update = (id, patch) => onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  const remove = async (row) => {
    const name = foods.find((food) => food.id === row.foodId)?.nameEn || 'this item'
    const ok = await confirm({
      title: `Remove ${name}?`,
      description: 'It will be removed from this package draft. You can add it again at any time.',
      confirmLabel: 'Remove item',
      destructive: true,
    })
    if (ok) onChange(rows.filter((item) => item.id !== row.id))
  }
  return (
    <div className="mt-3 space-y-2">
      {rows.map((row) => (
        <div key={row.id} className="flex flex-wrap items-end gap-2" data-pkg-field={`${fieldPrefix}.${row.id}`}>
          <Field label="Food item" className="min-w-[220px] flex-1" htmlFor={`${fieldPrefix}-${row.id}-food`}>
            <FoodPicker
              id={`${fieldPrefix}-${row.id}-food`}
              value={row.foodId}
              foods={foods}
              onChange={(foodId) => update(row.id, { foodId })}
            />
          </Field>
          {qtyLabel ? (
            <Field label={qtyLabel} className="w-28" htmlFor={`${fieldPrefix}-${row.id}-qty`}>
              <Input id={`${fieldPrefix}-${row.id}-qty`} type="number" min="0" value={row[qtyKey] ?? 1} onChange={(e) => update(row.id, { [qtyKey]: Number(e.target.value) || 0 })} />
            </Field>
          ) : null}
          {charge ? (
            <Field label="Extra charge (SAR)" className="w-36" htmlFor={`${fieldPrefix}-${row.id}-charge`}>
              <Input id={`${fieldPrefix}-${row.id}-charge`} type="number" min="0" step="0.01" value={row.extraCharge ?? 0} onChange={(e) => update(row.id, { extraCharge: Number(e.target.value) || 0 })} />
            </Field>
          ) : null}
          {condition ? (
            <>
              <Field label="Free when ordering at least (packages)" className="w-44" htmlFor={`${fieldPrefix}-${row.id}-minQty`}>
                <Input id={`${fieldPrefix}-${row.id}-minQty`} type="number" min="1" value={row.minQty ?? 1} onChange={(e) => update(row.id, { minQty: Number(e.target.value) || 1 })} />
              </Field>
              <Field label="Condition note (English)" className="min-w-[180px] flex-1" htmlFor={`${fieldPrefix}-${row.id}-condEn`}>
                <Input id={`${fieldPrefix}-${row.id}-condEn`} value={row.conditionEn || ''} onChange={(e) => update(row.id, { conditionEn: e.target.value })} />
              </Field>
              <Field label="Condition note (Arabic)" className="min-w-[180px] flex-1" htmlFor={`${fieldPrefix}-${row.id}-condAr`}>
                <Input id={`${fieldPrefix}-${row.id}-condAr`} value={row.conditionAr || ''} dir="rtl" onChange={(e) => update(row.id, { conditionAr: e.target.value })} />
              </Field>
            </>
          ) : null}
          <IconButton label="Remove item" danger onClick={() => remove(row)}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </div>
      ))}
      <Button size="sm" variant="secondary" className="min-h-10" onClick={() => onChange([...rows, makeRow()])}>
        <Plus className="h-3.5 w-3.5" /> Add item
      </Button>
    </div>
  )
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-foreground">
      <Switch checked={Boolean(checked)} label={label} onCheckedChange={onChange} />
      {label}
    </label>
  )
}
