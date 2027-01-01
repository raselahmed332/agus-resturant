import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Gift,
  Layers,
  Pause,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
import { Button } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { Field, Input, Select, Textarea } from '../../components/ui/input'
import { Switch } from '../../components/ui/switch'
import { Badge } from '../../components/ui/badge'
import { Tabs } from '../../components/ui/tabs'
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

  const savePackage = (pkg) => {
    updateDraft(
      (draft) => {
        const list = normalizePackages(draft.packages)
        const index = list.findIndex((item) => item.id === pkg.id)
        if (index >= 0) list[index] = pkg
        else list.push(pkg)
        draft.packages = list
      },
      { type: 'packages', label: pkg.nameEn || 'Package', action: 'updated' },
    )
    setEditing(null)
    toast({
      type: 'success',
      title: 'Saved to Packages draft',
      description: 'Publish the Packages page to make it live. Other page drafts are untouched.',
    })
  }

  const patchPackage = (id, patch, label) => {
    updateDraft(
      (draft) => {
        draft.packages = normalizePackages(draft.packages).map((pkg) =>
          pkg.id === id ? normalizePackage({ ...pkg, ...patch }) : pkg,
        )
      },
      { type: 'packages', label, action: 'updated' },
    )
  }

  const deletePackage = async (pkg) => {
    const ok = await confirm({
      title: `Delete “${pkg.nameEn}”?`,
      description: 'It will be removed from the Packages draft. Publish to apply it live.',
      confirmLabel: 'Delete package',
      destructive: true,
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.packages = normalizePackages(draft.packages).filter((item) => item.id !== pkg.id)
      },
      { type: 'packages', label: pkg.nameEn, action: 'deleted' },
    )
  }

  const movePackage = (id, direction) => {
    updateDraft(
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
  }

  const saveSections = (next, label) => {
    updateDraft(
      (draft) => {
        draft.menuSections = next.map((section, index) => ({ ...section, order: index + 1 }))
      },
      { type: 'packages', label, action: 'updated' },
    )
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Universal Package Builder"
        title="Packages & Promotions"
        description="Build any package type — gathering boxes, lunch offers, promotions — with fixed items, selection groups, optional items, extra charges, free items, quantity offers, schedules and highlights. No hardcoded package types."
        actions={
          <Button onClick={() => setEditing(blankPackage(sections[0]?.id || ''))}>
            <Plus className="h-4 w-4" /> New Package
          </Button>
        }
      />
      <PublishBar pageId="packages" label="packages" previewHref="/menu?preview=packages" />
      <AdminNote>
        Packages publish independently from the menu and homepage. Schedules use Asia/Riyadh time and
        update automatically on the customer site.
      </AdminNote>

      <div className="mt-5">
        <Tabs
          items={[
            { value: 'packages', label: `Packages (${packages.length})` },
            { value: 'sections', label: `Menu Sections (${sections.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === 'sections' ? (
        <SectionsEditor sections={sections} packages={packages} onSave={saveSections} />
      ) : editing ? (
        <PackageEditor
          key={editing.id}
          initial={editing}
          foods={foods}
          sections={sections}
          onCancel={() => setEditing(null)}
          onSave={savePackage}
        />
      ) : packages.length ? (
        <div className="mt-5 space-y-3">
          {packages.map((pkg) => {
            const state = promotionStatus(pkg)
            return (
              <Card key={pkg.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{pkg.nameEn}</p>
                    <span className="arabic text-sm text-muted" dir="rtl">{pkg.nameAr}</span>
                    <Badge variant={state.available ? 'success' : 'warning'}>
                      {state.status}
                    </Badge>
                    {pkg.highlight.home ? <Badge variant="primary">Homepage highlight</Badge> : null}
                    {pkg.highlight.menu ? <Badge variant="primary">Menu highlight</Badge> : null}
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
                    variant="primary"
                    onClick={() => patchPackage(pkg.id, { paused: !pkg.paused }, pkg.nameEn)}
                  >
                    {pkg.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {pkg.paused ? 'Resume' : 'Pause'}
                  </Button>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    Active
                    <Switch
                      checked={pkg.active}
                      label={`${pkg.nameEn} active`}
                      onCheckedChange={(value) => patchPackage(pkg.id, { active: value }, pkg.nameEn)}
                    />
                  </label>
                  <Button size="sm" variant="primary" onClick={() => setEditing(pkg)}>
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
            description="Create your first package with the Universal Package Builder."
            action={
              <Button onClick={() => setEditing(blankPackage(sections[0]?.id || ''))}>
                <Plus className="h-4 w-4" /> New Package
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}

function IconButton({ label, danger, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card transition focus-ring ${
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
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Dynamic menu sections. Place any package in any section from the package editor — nothing is hardcoded.
        </p>
        <Button
          size="sm"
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
            <Field label="Section name (English)">
              <Input value={section.nameEn} onChange={(e) => update(section.id, { nameEn: e.target.value })} />
            </Field>
            <Field label="Section name (Arabic)">
              <Input value={section.nameAr} dir="rtl" onChange={(e) => update(section.id, { nameAr: e.target.value })} />
            </Field>
            <Field label="Description (English)">
              <Input value={section.descEn} onChange={(e) => update(section.id, { descEn: e.target.value })} />
            </Field>
            <Field label="Description (Arabic)">
              <Input value={section.descAr} dir="rtl" onChange={(e) => update(section.id, { descAr: e.target.value })} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">
              {packages.filter((pkg) => pkg.sectionId === section.id).length} package(s) placed here
            </span>
            <span className="flex-1" />
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted">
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

function PackageEditor({ initial, foods, sections, onCancel, onSave }) {
  const [pkg, setPkg] = useState(() => normalizePackage(structuredClone(initial)))
  const set = (patch) => setPkg((prev) => normalizePackage({ ...prev, ...patch }))
  const setNested = (key, patch) => setPkg((prev) => normalizePackage({ ...prev, [key]: { ...prev[key], ...patch } }))

  return (
    <div className="mt-5 space-y-5">
      <Card className="p-5">
        <SectionTitle icon={Gift} title="Package Basics" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Name (English)" required>
            <Input value={pkg.nameEn} onChange={(e) => set({ nameEn: e.target.value })} placeholder="Gathering Box" />
          </Field>
          <Field label="Name (Arabic)">
            <Input value={pkg.nameAr} dir="rtl" onChange={(e) => set({ nameAr: e.target.value })} />
          </Field>
          <Field label="Description (English)">
            <Textarea rows={3} value={pkg.descEn} onChange={(e) => set({ descEn: e.target.value })} />
          </Field>
          <Field label="Description (Arabic)">
            <Textarea rows={3} value={pkg.descAr} dir="rtl" onChange={(e) => set({ descAr: e.target.value })} />
          </Field>
          <Field label="Menu section (placement)">
            <Select value={pkg.sectionId} onChange={(e) => set({ sectionId: e.target.value })}>
              <option value="">No section</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>{section.nameEn}</option>
              ))}
            </Select>
          </Field>
          <Field label="Display order">
            <Input type="number" value={pkg.order} onChange={(e) => set({ order: Number(e.target.value) || 0 })} />
          </Field>
        </div>
        <div className="mt-4">
          <ImageField label="Package image" value={pkg.image} onChange={(value) => set({ image: value })} />
        </div>
        <div className="mt-4 flex flex-wrap gap-5">
          <ToggleRow label="Active" checked={pkg.active} onChange={(v) => set({ active: v })} />
          <ToggleRow label="Paused" checked={pkg.paused} onChange={(v) => set({ paused: v })} />
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle icon={Layers} title="Pricing" />
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Pricing mode">
            <Select value={pkg.pricingMode} onChange={(e) => set({ pricingMode: e.target.value })}>
              <option value="fixed">Fixed package price</option>
              <option value="quantity">Quantity-based pricing</option>
            </Select>
          </Field>
          <Field label="Package price (SAR)">
            <Input type="number" min="0" step="0.01" value={pkg.price} onChange={(e) => set({ price: Number(e.target.value) || 0 })} />
          </Field>
          <Field label="Quantity offers rule">
            <Select value={pkg.offerRule} onChange={(e) => set({ offerRule: e.target.value })}>
              <option value="stack">Offers stack together</option>
              <option value="tier">Only highest matching tier</option>
            </Select>
          </Field>
        </div>
        {pkg.pricingMode === 'quantity' ? (
          <div className="mt-4 space-y-2">
            {pkg.quantityTiers.map((tier) => (
              <div key={tier.id} className="flex flex-wrap items-end gap-2">
                <Field label="From quantity" className="w-36">
                  <Input type="number" min="1" value={tier.minQty} onChange={(e) => set({ quantityTiers: pkg.quantityTiers.map((t) => t.id === tier.id ? { ...t, minQty: Number(e.target.value) || 1 } : t) })} />
                </Field>
                <Field label="Unit price (SAR)" className="w-40">
                  <Input type="number" min="0" step="0.01" value={tier.unitPrice} onChange={(e) => set({ quantityTiers: pkg.quantityTiers.map((t) => t.id === tier.id ? { ...t, unitPrice: Number(e.target.value) || 0 } : t) })} />
                </Field>
                <IconButton label="Remove price tier" danger onClick={() => set({ quantityTiers: pkg.quantityTiers.filter((t) => t.id !== tier.id) })}>
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
            <Button size="sm" variant="primary" onClick={() => set({ quantityTiers: [...pkg.quantityTiers, { id: uid('tier'), minQty: 2, unitPrice: pkg.price }] })}>
              <Plus className="h-3.5 w-3.5" /> Add price tier
            </Button>
          </div>
        ) : null}
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle icon={Layers} title="Fixed / Included Items" />
          <ToggleRow label="Enable section" checked={pkg.fixedItemsEnabled} onChange={(v) => set({ fixedItemsEnabled: v })} />
        </div>
        {pkg.fixedItemsEnabled ? (
          <FoodRows
            rows={pkg.fixedItems}
            foods={foods}
            qtyLabel="Qty"
            onChange={(rows) => set({ fixedItems: rows })}
            makeRow={() => ({ id: uid('fi'), foodId: foods[0]?.id || '', qty: 1 })}
          />
        ) : (
          <p className="mt-3 text-xs text-muted">Section disabled — it will not show to customers.</p>
        )}
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle icon={Layers} title="Selection Groups" />
          <Button
            size="sm"
            variant="primary"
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
        </div>
        <div className="mt-4 space-y-4">
          {pkg.selectionGroups.map((group) => (
            <SelectionGroupEditor
              key={group.id}
              group={group}
              foods={foods}
              onChange={(next) =>
                set({ selectionGroups: pkg.selectionGroups.map((g) => (g.id === group.id ? next : g)) })
              }
              onRemove={() => set({ selectionGroups: pkg.selectionGroups.filter((g) => g.id !== group.id) })}
            />
          ))}
          {!pkg.selectionGroups.length ? <p className="text-xs text-muted">No selection groups. Fully fixed packages need none.</p> : null}
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle icon={Plus} title="Optional Items (extra charge, customer may skip)" />
        <FoodRows
          rows={pkg.optionalItems}
          foods={foods}
          qtyLabel="Max qty"
          qtyKey="maxQty"
          charge
          onChange={(rows) => set({ optionalItems: rows })}
          makeRow={() => ({ id: uid('opt'), foodId: foods[0]?.id || '', extraCharge: 0, maxQty: 1 })}
        />
      </Card>

      <Card className="p-5">
        <SectionTitle icon={Gift} title="Free Items" />
        <p className="mt-1 text-xs text-muted">Leave empty and no free-item section or banner is shown.</p>
        <FoodRows
          rows={pkg.freeItems}
          foods={foods}
          qtyLabel="Free qty"
          condition
          onChange={(rows) => set({ freeItems: rows })}
          makeRow={() => ({ id: uid('free'), foodId: foods[0]?.id || '', qty: 1, conditionEn: '', conditionAr: '' })}
        />
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle icon={Gift} title="Quantity-Based Offers" />
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              set({
                quantityOffers: [
                  ...pkg.quantityOffers,
                  { id: uid('qo'), minQty: 2, freeItems: [], messageEn: '', messageAr: '' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add offer
          </Button>
        </div>
        <div className="mt-4 space-y-4">
          {pkg.quantityOffers.map((offer) => (
            <div key={offer.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="grid gap-3 md:grid-cols-[140px_1fr_1fr_auto]">
                <Field label="Buy quantity">
                  <Input
                    type="number" min="1" value={offer.minQty}
                    onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, minQty: Number(e.target.value) || 1 } : o) })}
                  />
                </Field>
                <Field label="Offer message (English)">
                  <Input
                    value={offer.messageEn}
                    onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, messageEn: e.target.value } : o) })}
                  />
                </Field>
                <Field label="Offer message (Arabic)">
                  <Input
                    value={offer.messageAr} dir="rtl"
                    onChange={(e) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, messageAr: e.target.value } : o) })}
                  />
                </Field>
                <div className="flex items-end">
                  <IconButton label="Remove offer" danger onClick={() => set({ quantityOffers: pkg.quantityOffers.filter((o) => o.id !== offer.id) })}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
              <p className="mt-3 text-xs font-semibold text-muted">Free items for this offer</p>
              <FoodRows
                rows={offer.freeItems}
                foods={foods}
                qtyLabel="Free qty"
                onChange={(rows) => set({ quantityOffers: pkg.quantityOffers.map((o) => o.id === offer.id ? { ...o, freeItems: rows } : o) })}
                makeRow={() => ({ id: uid('qof'), foodId: foods[0]?.id || '', qty: 1 })}
              />
            </div>
          ))}
          {!pkg.quantityOffers.length ? <p className="text-xs text-muted">No quantity offers.</p> : null}
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle icon={Sparkles} title="Promotion Messages & Card Display" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Promotion title (English)"><Input value={pkg.promo.titleEn} onChange={(e) => setNested('promo', { titleEn: e.target.value })} /></Field>
          <Field label="Promotion title (Arabic)"><Input value={pkg.promo.titleAr} dir="rtl" onChange={(e) => setNested('promo', { titleAr: e.target.value })} /></Field>
          <Field label="Badge (English)"><Input value={pkg.promo.badgeEn} onChange={(e) => setNested('promo', { badgeEn: e.target.value })} /></Field>
          <Field label="Badge (Arabic)"><Input value={pkg.promo.badgeAr} dir="rtl" onChange={(e) => setNested('promo', { badgeAr: e.target.value })} /></Field>
          <Field label="Customer message (English)"><Textarea rows={2} value={pkg.promo.messageEn} onChange={(e) => setNested('promo', { messageEn: e.target.value })} /></Field>
          <Field label="Customer message (Arabic)"><Textarea rows={2} value={pkg.promo.messageAr} dir="rtl" onChange={(e) => setNested('promo', { messageAr: e.target.value })} /></Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-5">
          <ToggleRow label="Message on card" checked={pkg.promo.showOnCard} onChange={(v) => setNested('promo', { showOnCard: v })} />
          <ToggleRow label="Message on details" checked={pkg.promo.showOnDetails} onChange={(v) => setNested('promo', { showOnDetails: v })} />
        </div>
        <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted">Show on package card</p>
        <div className="flex flex-wrap gap-5">
          {Object.keys(pkg.cardDisplay).map((key) => (
            <ToggleRow
              key={key}
              label={key}
              checked={pkg.cardDisplay[key]}
              onChange={(v) => setNested('cardDisplay', { [key]: v })}
            />
          ))}
        </div>
      </Card>

      <ScheduleEditor pkg={pkg} set={set} />

      <Card className="p-5">
        <SectionTitle icon={Sparkles} title="Promotion Highlights" />
        <div className="mt-4 flex flex-wrap gap-5">
          <ToggleRow label="Homepage Highlight" checked={pkg.highlight.home} onChange={(v) => setNested('highlight', { home: v })} />
          <ToggleRow label="Digital Menu Highlight" checked={pkg.highlight.menu} onChange={(v) => setNested('highlight', { menu: v })} />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Highlight order">
            <Input type="number" value={pkg.highlight.order} onChange={(e) => setNested('highlight', { order: Number(e.target.value) || 0 })} />
          </Field>
          <Field label="Highlight layout">
            <Select value={pkg.highlight.layout} onChange={(e) => setNested('highlight', { layout: e.target.value })}>
              <option value="slider">Slider</option>
              <option value="grid">Grid</option>
            </Select>
          </Field>
          <Field label="Highlight title (English)">
            <Input value={pkg.highlight.titleEn} onChange={(e) => setNested('highlight', { titleEn: e.target.value })} placeholder="Defaults to package name" />
          </Field>
          <Field label="Highlight title (Arabic)">
            <Input value={pkg.highlight.titleAr} dir="rtl" onChange={(e) => setNested('highlight', { titleAr: e.target.value })} />
          </Field>
          <Field label="Highlight description (English)">
            <Input value={pkg.highlight.descEn} onChange={(e) => setNested('highlight', { descEn: e.target.value })} />
          </Field>
          <Field label="Highlight message (English)">
            <Input value={pkg.highlight.messageEn} onChange={(e) => setNested('highlight', { messageEn: e.target.value })} />
          </Field>
          <Field label="Homepage-only title (optional)">
            <Input
              value={pkg.highlight.homeContent?.titleEn || ''}
              onChange={(e) => setNested('highlight', { homeContent: { ...pkg.highlight.homeContent, titleEn: e.target.value } })}
            />
          </Field>
          <Field label="Menu-only title (optional)">
            <Input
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
      </Card>

      <div className="sticky bottom-4 flex flex-wrap justify-end gap-2 rounded-2xl border border-border bg-card/95 p-3 shadow-lift backdrop-blur">
        <Button variant="primary" onClick={onCancel}>Cancel</Button>
        <Button disabled={!pkg.nameEn.trim()} onClick={() => onSave(pkg)}>
          Save to Packages Draft
        </Button>
      </div>
    </div>
  )
}

function ScheduleEditor({ pkg, set }) {
  const schedule = pkg.schedule
  const setRule = (rule, patch) =>
    set({ schedule: { ...schedule, [rule]: { ...schedule[rule], ...patch } } })
  const state = promotionStatus(pkg)

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle icon={CalendarClock} title="Schedule & Validity (Asia/Riyadh)" />
        <Badge variant={state.available ? 'success' : 'warning'}>Now: {state.status}</Badge>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">
        Each rule can be used alone or combined. Disabled rules never restrict the promotion.
        When several rules are enabled, all of them must match. Manual Inactive/Paused always wins.
      </p>

      <div className="mt-4 space-y-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <ToggleRow
            label="Weekly days rule"
            checked={schedule.weekdays.enabled}
            onChange={(v) => setRule('weekdays', { enabled: v })}
          />
          {schedule.weekdays.enabled ? (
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
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition focus-ring ${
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
                className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 focus-ring"
              >
                Every day
              </button>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <ToggleRow
            label="Date validity rule"
            checked={schedule.dateRange.enabled}
            onChange={(v) => setRule('dateRange', { enabled: v })}
          />
          {schedule.dateRange.enabled ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Start date">
                <Input type="date" value={schedule.dateRange.start} onChange={(e) => setRule('dateRange', { start: e.target.value })} />
              </Field>
              <Field label="End date (auto-expires after)">
                <Input type="date" value={schedule.dateRange.end} onChange={(e) => setRule('dateRange', { end: e.target.value })} />
              </Field>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <ToggleRow
            label="Daily time rule"
            checked={schedule.dailyTime.enabled}
            onChange={(v) => setRule('dailyTime', { enabled: v })}
          />
          {schedule.dailyTime.enabled ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Daily start time">
                <Input type="time" value={schedule.dailyTime.start} onChange={(e) => setRule('dailyTime', { start: e.target.value })} />
              </Field>
              <Field label="Daily end time (may cross midnight)">
                <Input type="time" value={schedule.dailyTime.end} onChange={(e) => setRule('dailyTime', { end: e.target.value })} />
              </Field>
            </div>
          ) : null}
        </div>

        <Field label="When expired" className="max-w-sm">
          <Select value={pkg.expiredBehavior} onChange={(e) => set({ expiredBehavior: e.target.value })}>
            <option value="hide">Hide from customers</option>
            <option value="show">Show as Expired / Not Available</option>
          </Select>
        </Field>
        {scheduleSummary(pkg) ? (
          <p className="text-xs text-muted">Customer validity text: {scheduleSummary(pkg)}</p>
        ) : null}
      </div>
    </Card>
  )
}

function SelectionGroupEditor({ group, foods, onChange, onRemove }) {
  const set = (patch) => onChange({ ...group, ...patch })
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Group name (English)">
          <Input value={group.nameEn} onChange={(e) => set({ nameEn: e.target.value })} />
        </Field>
        <Field label="Group name (Arabic)">
          <Input value={group.nameAr} dir="rtl" onChange={(e) => set({ nameAr: e.target.value })} />
        </Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Minimum selections">
          <Input type="number" min="0" value={group.min} onChange={(e) => set({ min: Number(e.target.value) || 0 })} />
        </Field>
        <Field label="Maximum selections">
          <Input type="number" min="0" value={group.max ?? ''} placeholder="No limit" onChange={(e) => set({ max: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
        <Field label="Exact selections (optional)">
          <Input type="number" min="0" value={group.exact ?? ''} placeholder="Not exact" onChange={(e) => set({ exact: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
        <Field label="Repeat limit per item">
          <Input type="number" min="1" value={group.repeatLimit ?? ''} placeholder="No limit" disabled={!group.allowRepeat} onChange={(e) => set({ repeatLimit: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <ToggleRow label="Allow same item multiple times" checked={group.allowRepeat} onChange={(v) => set({ allowRepeat: v })} />
        <span className="flex-1" />
        <Button size="sm" variant="destructive-outline" onClick={onRemove}>
          <Trash2 className="h-3.5 w-3.5" /> Remove group
        </Button>
      </div>
      <p className="mt-4 text-xs font-semibold text-muted">Available items (extra charge = premium charge per selection)</p>
      <FoodRows
        rows={group.items}
        foods={foods}
        charge
        onChange={(rows) => set({ items: rows })}
        makeRow={() => ({ id: uid('gi'), foodId: foods[0]?.id || '', extraCharge: 0 })}
      />
    </div>
  )
}

function FoodRows({ rows, foods, onChange, makeRow, qtyLabel, qtyKey = 'qty', charge = false, condition = false }) {
  const update = (id, patch) => onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  return (
    <div className="mt-3 space-y-2">
      {rows.map((row) => (
        <div key={row.id} className="flex flex-wrap items-end gap-2">
          <Field label="Food item" className="min-w-[220px] flex-1">
            <Select value={row.foodId} onChange={(e) => update(row.id, { foodId: e.target.value })}>
              {foods.map((food) => (
                <option key={food.id} value={food.id}>
                  {food.nameEn} · {formatSAR(food.price)}
                </option>
              ))}
            </Select>
          </Field>
          {qtyLabel ? (
            <Field label={qtyLabel} className="w-28">
              <Input type="number" min="0" value={row[qtyKey] ?? 1} onChange={(e) => update(row.id, { [qtyKey]: Number(e.target.value) || 0 })} />
            </Field>
          ) : null}
          {charge ? (
            <Field label="Extra charge (SAR)" className="w-36">
              <Input type="number" min="0" step="0.01" value={row.extraCharge ?? 0} onChange={(e) => update(row.id, { extraCharge: Number(e.target.value) || 0 })} />
            </Field>
          ) : null}
          {condition ? (
            <>
              <Field label="Condition (English)" className="min-w-[180px] flex-1">
                <Input value={row.conditionEn || ''} onChange={(e) => update(row.id, { conditionEn: e.target.value })} />
              </Field>
              <Field label="Condition (Arabic)" className="min-w-[180px] flex-1">
                <Input value={row.conditionAr || ''} dir="rtl" onChange={(e) => update(row.id, { conditionAr: e.target.value })} />
              </Field>
            </>
          ) : null}
          <IconButton label="Remove item" danger onClick={() => onChange(rows.filter((item) => item.id !== row.id))}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </div>
      ))}
      <Button size="sm" variant="primary" onClick={() => onChange([...rows, makeRow()])}>
        <Plus className="h-3.5 w-3.5" /> Add item
      </Button>
    </div>
  )
}

function SectionTitle({ icon: Icon, title }) {
  return (
    <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon className="h-4 w-4" />
      </span>
      {title}
    </h3>
  )
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
      <Switch checked={Boolean(checked)} label={label} onCheckedChange={onChange} />
      {label}
    </label>
  )
}
