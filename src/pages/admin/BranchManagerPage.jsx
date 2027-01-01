import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Dialog } from '../../components/ui/dialog'
import { Field, Input } from '../../components/ui/input'
import { Switch } from '../../components/ui/switch'
import { Badge } from '../../components/ui/badge'
import { useToast } from '../../components/ui/toast'
import { useConfirm } from '../../components/ui/confirm'
import { moveInArray, toastTouchedPages, useDirtyDialogClose, validateOptionalUrl } from '../../components/admin/editors/editorUtils'
import { uid } from '../../lib/utils'
import { safeHttpsUrl } from '../../lib/storage'

const emptyBranch = {
  id: '',
  nameEn: '',
  nameAr: '',
  addressEn: '',
  addressAr: '',
  phone: '',
  hoursEn: 'Daily · 12:00 PM — 12:00 AM',
  hoursAr: 'يومياً · ١٢:٠٠ ظهراً — ١٢:٠٠ منتصف الليل',
  lat: '24.7136',
  lng: '46.6753',
  mapEmbed: '',
  directionsUrl: '',
}

export function BranchManagerPage() {
  const { working, updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [searchParams, setSearchParams] = useSearchParams()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  usePageMeta('Branch Management — AGUS Admin')

  const branches = useMemo(
    () => [...working.branchesList].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [working.branchesList],
  )

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    setEditing(null)
    setDialogOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
    // Consume the query flag once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (branch) => {
    setEditing(branch)
    setDialogOpen(true)
  }

  const saveBranch = (form) => {
    const isNew = !form.id
    const id = form.id || uid('branch')
    const touched = updateDraft(
      (draft) => {
        const next = {
          ...form,
          id,
          lat: Number(form.lat) || 0,
          lng: Number(form.lng) || 0,
          order: isNew ? draft.branchesList.length + 1 : form.order,
          active: form.active !== false,
          isDemo: true,
        }
        if (isNew) {
          draft.branchesList = [...draft.branchesList, next]
          draft.branches.branchIds = [...(draft.branches.branchIds || []), id]
        } else {
          draft.branchesList = draft.branchesList.map((branch) => (branch.id === id ? next : branch))
        }
      },
      { type: 'branch', label: form.nameEn || 'Branch details', action: isNew ? 'added' : 'updated' },
    )
    setDialogOpen(false)
    toastTouchedPages(toast, touched, ['branches'])
    toast({
      type: 'success',
      title: isNew ? 'Branch added to draft' : 'Branch updated in draft',
      description: isNew
        ? 'The new branch was also added to the homepage Branches section.'
        : 'Publish your changes to update the live website.',
    })
  }

  const toggleActive = (branch, value) => {
    updateDraft(
      (draft) => {
        draft.branchesList = draft.branchesList.map((item) =>
          item.id === branch.id ? { ...item, active: value } : item,
        )
      },
      { type: 'branch', label: branch.nameEn, action: value ? 'activated' : 'deactivated' },
    )
  }

  const move = (branch, direction) => {
    updateDraft(
      (draft) => {
        const sorted = [...draft.branchesList].sort((a, b) => (a.order || 0) - (b.order || 0))
        const next = moveInArray(sorted, branch.id, direction).map((item, index) => ({
          ...item,
          order: index + 1,
        }))
        draft.branchesList = next
        const included = new Set(draft.branches.branchIds || [])
        draft.branches.branchIds = next.map((item) => item.id).filter((id) => included.has(id))
      },
      { type: 'branch', label: 'Branch display order' },
    )
  }

  const remove = async (branch) => {
    const ok = await confirm({
      title: `Delete “${branch.nameEn}”?`,
      description:
        'This removes the branch from the branch list and from the homepage Branches section draft. Publish to apply the change to the live website.',
      confirmLabel: 'Delete branch',
    })
    if (!ok) return
    const touched = updateDraft(
      (draft) => {
        draft.branchesList = draft.branchesList.filter((item) => item.id !== branch.id)
        draft.branches.branchIds = (draft.branches.branchIds || []).filter((id) => id !== branch.id)
      },
      { type: 'branch', label: branch.nameEn, action: 'deleted' },
    )
    toast({ type: 'success', title: 'Branch deleted', description: 'Publish to update the website.' })
    toastTouchedPages(toast, touched, ['branches'])
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Website content"
        title="Branch Management"
        description="Manage every branch record used by the homepage Branches section. All changes go to the draft first."
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add Branch
          </Button>
        }
      />
      <PublishBar pageId="branches" label="branches" previewHref="/?preview=branches#branches" />

      <AdminNote tone="warning">
        Demo branch data. Map locations are sample coordinates and are not verified restaurant addresses. Replace
        them with real branch details before any production use.
      </AdminNote>

      <div className="mt-5 space-y-3">
        {branches.map((branch, index) => (
          <Card key={branch.id} className="overflow-hidden">
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <MapPin className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{branch.nameEn || 'Untitled branch'}</h3>
                  <Badge variant={branch.active ? 'success' : 'default'}>
                    {branch.active ? 'Visible' : 'Hidden'}
                  </Badge>
                  <span className="text-[10px] uppercase tracking-wider text-muted">#{index + 1}</span>
                  {branch.isDemo ? <Badge variant="outline">Demo</Badge> : null}
                </div>
                <p className="arabic mt-0.5 text-right text-xs text-muted sm:text-left" dir="rtl">
                  {branch.nameAr}
                </p>
                <div className="mt-2 grid gap-1 text-[11px] text-muted sm:grid-cols-2">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                    <span className="line-clamp-2">{branch.addressEn}</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Phone className="mt-0.5 h-3 w-3 shrink-0" />
                    <span dir="ltr">{branch.phone}</span>
                  </p>
                </div>
                <p className="mt-1 text-[10px] text-muted/80">
                  Coordinates: {branch.lat}, {branch.lng}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 self-end sm:self-auto">
                <Switch
                  checked={branch.active}
                  onCheckedChange={(value) => toggleActive(branch, value)}
                  label={`Toggle ${branch.nameEn}`}
                />
                <span className="mx-1 h-5 w-px bg-border" />
                <button
                  type="button"
                  aria-label={`Move ${branch.nameEn} up`}
                  disabled={index === 0}
                  onClick={() => move(branch, -1)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${branch.nameEn} down`}
                  disabled={index === branches.length - 1}
                  onClick={() => move(branch, 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(branch)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-[11px] font-semibold text-primary transition hover:bg-primary hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
                <a
                  href={
                    safeHttpsUrl(
                      branch.directionsUrl,
                      `https://www.google.com/maps/dir/?api=1&destination=${branch.lat},${branch.lng}`,
                    )
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open directions for ${branch.nameEn}`}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-primary"
                >
                  <Navigation className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  aria-label={`Delete ${branch.nameEn}`}
                  onClick={() => remove(branch)}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Card>
        ))}

        {branches.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <MapPin className="mx-auto h-8 w-8 text-muted" />
              <p className="mt-3 font-display text-lg font-semibold">No branches</p>
              <p className="mt-1 text-sm text-muted">Add a branch to show it on the homepage.</p>
              <Button className="mt-4" onClick={openNew}>
                <Plus className="h-4 w-4" />
                Add Branch
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <BranchDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        branch={editing}
        onSave={saveBranch}
      />
    </div>
  )
}

function BranchDialog({ open, onOpenChange, branch, onSave }) {
  const [form, setForm] = useState(emptyBranch)
  const [errors, setErrors] = useState({})
  const initialRef = useRef('')

  useEffect(() => {
    if (!open) return
    const initial = branch ? { ...branch } : emptyBranch
    setForm(initial)
    initialRef.current = JSON.stringify(initial)
    setErrors({})
  }, [open, branch])

  const guardedClose = useDirtyDialogClose(
    onOpenChange,
    open && JSON.stringify(form) !== initialRef.current,
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const coords = `${Number(form.lat) || 0},${Number(form.lng) || 0}`

  const generateMap = () => {
    set({
      mapEmbed: `https://maps.google.com/maps?q=${coords}&z=15&output=embed`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${coords}`,
    })
  }

  const submit = () => {
    const nextErrors = {}
    if (!form.nameEn.trim()) nextErrors.nameEn = 'English branch name is required.'
    if (!form.phone.trim()) nextErrors.phone = 'Contact number is required.'
    if (form.lat === '' || Number.isNaN(Number(form.lat))) nextErrors.lat = 'Enter a valid latitude.'
    if (form.lng === '' || Number.isNaN(Number(form.lng))) nextErrors.lng = 'Enter a valid longitude.'
    if (form.directionsUrl?.trim() && !safeHttpsUrl(form.directionsUrl)) {
      nextErrors.directionsUrl = 'Directions URL must start with https:// (or leave it empty).'
    }
    if (validateOptionalUrl(form.mapEmbed)) nextErrors.mapEmbed = validateOptionalUrl(form.mapEmbed)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave({ ...form, nameEn: form.nameEn.trim(), phone: form.phone.trim() })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={guardedClose}
      title={branch ? 'Edit branch' : 'Add branch'}
      description="This record is shared by Branch Management and the homepage Branches section."
      size="lg"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={() => guardedClose(false)}>
            Cancel
          </Button>
          <Button className="min-h-10" onClick={submit}>{branch ? 'Save changes' : 'Add branch'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English name" error={errors.nameEn} required>
            <Input value={form.nameEn} onChange={(event) => set({ nameEn: event.target.value })} />
          </Field>
          <Field label="Arabic name">
            <Input
              value={form.nameAr}
              onChange={(event) => set({ nameAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English address">
            <Input value={form.addressEn} onChange={(event) => set({ addressEn: event.target.value })} />
          </Field>
          <Field label="Arabic address">
            <Input
              value={form.addressAr}
              onChange={(event) => set({ addressAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Contact number" error={errors.phone} required>
            <Input value={form.phone} onChange={(event) => set({ phone: event.target.value })} dir="ltr" />
          </Field>
          <Field label="Opening hours (English)">
            <Input value={form.hoursEn} onChange={(event) => set({ hoursEn: event.target.value })} />
          </Field>
        </div>
        <Field label="Opening hours (Arabic)">
          <Input
            value={form.hoursAr}
            onChange={(event) => set({ hoursAr: event.target.value })}
            className="arabic text-right"
            dir="rtl"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Latitude" error={errors.lat}>
            <Input type="number" step="0.0001" value={form.lat} onChange={(event) => set({ lat: event.target.value })} />
          </Field>
          <Field label="Longitude" error={errors.lng}>
            <Input type="number" step="0.0001" value={form.lng} onChange={(event) => set({ lng: event.target.value })} />
          </Field>
        </div>
        <Field
          label="Google Maps embed URL"
          error={errors.mapEmbed}
          hint="Must start with https:// to be used on the website. Sample coordinates are not verified addresses."
        >
          <Input value={form.mapEmbed} onChange={(event) => set({ mapEmbed: event.target.value })} dir="ltr" />
        </Field>
        <Field
          label="Get Directions URL"
          error={errors.directionsUrl}
          hint="Must start with https://. Leave empty to generate directions from the coordinates."
        >
          <Input
            value={form.directionsUrl}
            onChange={(event) => set({ directionsUrl: event.target.value })}
            dir="ltr"
          />
        </Field>
        <Button type="button" variant="secondary" size="sm" className="min-h-10" onClick={generateMap}>
          <Navigation className="h-3.5 w-3.5" />
          Regenerate map links from coordinates
        </Button>
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
          <div>
            <p className="text-xs font-semibold">Visible on website</p>
            <p className="text-[11px] text-muted">Hidden branches keep their data but are not shown to guests.</p>
          </div>
          <Switch
            checked={form.active !== false}
            onCheckedChange={(value) => set({ active: value })}
            label="Branch visible"
          />
        </div>
        <AdminNote>
          Opening hours and addresses are demo content until confirmed by the restaurant. Never present sample
          coordinates as a real location.
        </AdminNote>
      </div>
    </Dialog>
  )
}
