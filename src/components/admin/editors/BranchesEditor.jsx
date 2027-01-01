import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ExternalLink, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { useConfirm } from '../../ui/confirm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Textarea } from '../../ui/input'
import { Button } from '../../ui/button'
import { Dialog } from '../../ui/dialog'
import { Switch } from '../../ui/switch'
import { Badge } from '../../ui/badge'
import { AdminNote } from '../common'
import { moveInArray, toastTouchedPages, useDirtyDialogClose, validateOptionalUrl } from './editorUtils'

export function BranchesEditor({ content }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [editing, setEditing] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const section = content.branches
  const includedIds = section.branchIds || []
  const byId = new Map(content.branchesList.map((branch) => [branch.id, branch]))
  const included = includedIds.map((id) => byId.get(id)).filter(Boolean)
  const notIncluded = content.branchesList.filter((branch) => !includedIds.includes(branch.id))

  const updateSection = (patch) => {
    updateDraft(
      (draft) => {
        draft.branches = { ...draft.branches, ...patch }
      },
      { type: 'homepage', label: 'Branches & Contact section' },
    )
  }

  const updateBranch = (id, patch, label) => {
    const touched = updateDraft(
      (draft) => {
        draft.branchesList = draft.branchesList.map((branch) =>
          branch.id === id ? { ...branch, ...patch } : branch,
        )
      },
      { type: 'branch', label: label || 'Branch details' },
    )
    toastTouchedPages(toast, touched, ['branches'])
  }

  const includeBranch = (id) => {
    updateSection({ branchIds: [...includedIds, id] })
    toast({ type: 'success', title: 'Branch added to section', description: 'Publish to update the homepage.' })
  }

  const removeBranch = async (branch) => {
    const ok = await confirm({
      title: `Remove “${branch.nameEn}” from this section?`,
      description: 'The branch record stays in Branch Management; it just will not show in this homepage section.',
      confirmLabel: 'Remove from section',
      destructive: true,
    })
    if (ok) updateSection({ branchIds: includedIds.filter((item) => item !== branch.id) })
  }

  const moveBranch = (id, direction) => {
    updateSection({ branchIds: moveInArray(includedIds, id, direction) })
  }

  const openEdit = (branch) => {
    setEditing(branch)
    setDialogOpen(true)
  }

  const saveBranch = (form) => {
    updateBranch(form.id, form, form.nameEn || 'Branch details')
    setDialogOpen(false)
    toast({ type: 'success', title: 'Branch details updated', description: 'Shared with the homepages and branch manager.' })
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-4 w-4 text-primary" />
            Section copy
          </CardTitle>
          <CardDescription>Branch cards use the shared branch data source.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English kicker">
              <Input value={section.kickerEn} onChange={(event) => updateSection({ kickerEn: event.target.value })} />
            </Field>
            <Field label="Arabic kicker">
              <Input
                value={section.kickerAr}
                onChange={(event) => updateSection({ kickerAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English heading">
              <Input value={section.headingEn} onChange={(event) => updateSection({ headingEn: event.target.value })} />
            </Field>
            <Field label="Arabic heading">
              <Input
                value={section.headingAr}
                onChange={(event) => updateSection({ headingAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <Field label="English description">
            <Textarea
              rows={3}
              value={section.descriptionEn}
              onChange={(event) => updateSection({ descriptionEn: event.target.value })}
            />
          </Field>
          <Field label="Arabic description">
            <Textarea
              rows={3}
              value={section.descriptionAr}
              onChange={(event) => updateSection({ descriptionAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Branches in this section</CardTitle>
            <CardDescription>Reorder to control the display order on the homepage.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {included.map((branch, index) => (
                <div
                  key={branch.id}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-3"
                >
                  <span className="w-5 text-center text-[10px] font-semibold text-muted">{index + 1}</span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{branch.nameEn}</p>
                    <p className="arabic truncate text-right text-[11px] text-muted">{branch.nameAr}</p>
                    <p className="truncate text-[10px] text-muted">{branch.phone}</p>
                  </div>
                  <Badge variant={branch.active ? 'success' : 'default'}>
                    {branch.active ? 'Visible' : 'Hidden'}
                  </Badge>
                  <Switch
                    checked={branch.active}
                    onCheckedChange={(value) =>
                      updateBranch(branch.id, { active: value }, branch.nameEn)
                    }
                    label={`Toggle ${branch.nameEn}`}
                  />
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label="Move branch up"
                      disabled={index === 0}
                      onClick={() => moveBranch(branch.id, -1)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move branch down"
                      disabled={index === included.length - 1}
                      onClick={() => moveBranch(branch.id, 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Edit branch details"
                      onClick={() => openEdit(branch)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-primary"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove branch from section"
                      onClick={() => removeBranch(branch)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {included.length === 0 ? (
                <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                  No branches selected. Add one from the list on the right.
                </p>
              ) : null}
            </div>
            <AdminNote tone="info">
              Map embeds, directions links, contact numbers and opening hours are edited in the branch details dialog
              and stay in sync with Branch Management.
            </AdminNote>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Available branches</CardTitle>
            <CardDescription>Add a branch card to this homepage section.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {notIncluded.map((branch) => (
                <div
                  key={branch.id}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-3"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{branch.nameEn}</p>
                    <p className="text-[10px] text-muted">{branch.addressEn}</p>
                  </div>
                  <Button size="sm" variant="secondary" className="min-h-10" onClick={() => includeBranch(branch.id)}>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              ))}
              {notIncluded.length === 0 ? (
                <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                  Every branch is already included in this section.
                </p>
              ) : null}
            </div>
            <div className="mt-4 rounded-xl border border-border bg-surface px-3.5 py-3">
              <p className="text-[11px] leading-5 text-muted">
                Need to add or delete a branch, or edit its map marker?{' '}
                <Link to="/admin/branches" className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary hover:underline">
                  Open Branch Management
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <BranchQuickEditDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        branch={editing}
        onSave={saveBranch}
      />
    </div>
  )
}

const emptyBranch = {
  id: '',
  nameEn: '',
  nameAr: '',
  addressEn: '',
  addressAr: '',
  phone: '',
  hoursEn: '',
  hoursAr: '',
  lat: 24.7136,
  lng: 46.6753,
  mapEmbed: '',
  directionsUrl: '',
}

function BranchQuickEditDialog({ open, onOpenChange, branch, onSave }) {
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
    if (validateOptionalUrl(form.mapEmbed)) nextErrors.mapEmbed = validateOptionalUrl(form.mapEmbed)
    if (validateOptionalUrl(form.directionsUrl)) nextErrors.directionsUrl = validateOptionalUrl(form.directionsUrl)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave({ ...form, nameEn: form.nameEn.trim() })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={guardedClose}
      title="Branch details"
      description="These fields update the shared branch record used across the website."
      size="lg"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={() => guardedClose(false)}>
            Cancel
          </Button>
          <Button className="min-h-10" onClick={submit}>Save branch</Button>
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
            <Input value={form.phone} onChange={(event) => set({ phone: event.target.value })} />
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
          <Field label="Latitude">
            <Input
              type="number"
              step="0.0001"
              value={form.lat}
              onChange={(event) => set({ lat: event.target.value })}
            />
          </Field>
          <Field label="Longitude">
            <Input
              type="number"
              step="0.0001"
              value={form.lng}
              onChange={(event) => set({ lng: event.target.value })}
            />
          </Field>
        </div>
        <Field label="Google Maps embed URL" error={errors.mapEmbed} hint="Use an https:// map embed URL. Sample coordinates are not verified addresses.">
          <Input value={form.mapEmbed} onChange={(event) => set({ mapEmbed: event.target.value })} />
        </Field>
        <Field label="Get Directions URL" error={errors.directionsUrl}>
          <Input value={form.directionsUrl} onChange={(event) => set({ directionsUrl: event.target.value })} />
        </Field>
        <Button type="button" variant="secondary" size="sm" className="min-h-10" onClick={generateMap}>
          Regenerate map links from coordinates
        </Button>
        <AdminNote>
          This is demo data. Map locations are sample coordinates, not verified restaurant addresses. Always keep
          contact and map information clearly marked as demo content until real branch data is supplied.
        </AdminNote>
      </div>
    </Dialog>
  )
}
