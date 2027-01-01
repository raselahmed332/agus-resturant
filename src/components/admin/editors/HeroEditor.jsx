import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, GalleryHorizontal, Monitor, Pencil, Plus, Smartphone, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { useConfirm } from '../../ui/confirm'
import { Button } from '../../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Dialog } from '../../ui/dialog'
import { Field, Input, Textarea } from '../../ui/input'
import { Switch } from '../../ui/switch'
import { Badge } from '../../ui/badge'
import { ImageField } from '../../ui/image-field'
import { EmptyState } from '../../ui/empty-state'
import { cn, publicAsset, uid } from '../../../lib/utils'
import { moveInArray, toastTouchedPages, useDirtyDialogClose, validateLink } from './editorUtils'

const blankSlide = {
  id: '',
  image: '',
  headingEn: '',
  headingAr: '',
  descriptionEn: '',
  descriptionAr: '',
  ctaTextEn: 'Explore Menu',
  ctaTextAr: 'استكشف القائمة',
  link: '/menu',
  active: true,
  order: 1,
}

export function HeroEditor({ content, autoNew = false }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [dialogOpen, setDialogOpen] = useState(Boolean(autoNew))
  const [editing, setEditing] = useState(null)
  const [device, setDevice] = useState('desktop')
  const [previewIndex, setPreviewIndex] = useState(0)

  const slides = useMemo(
    () => [...content.hero.slides].sort((a, b) => a.order - b.order),
    [content.hero.slides],
  )
  const activeSlides = slides.filter((slide) => slide.active)
  const previewSlide = activeSlides[previewIndex] || activeSlides[0]

  useEffect(() => {
    if (previewIndex > activeSlides.length - 1) setPreviewIndex(0)
  }, [activeSlides.length, previewIndex])

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (slide) => {
    setEditing(slide)
    setDialogOpen(true)
  }

  const saveSlide = (form) => {
    const isNew = !form.id
    const nextSlide = {
      ...form,
      id: form.id || uid('slide'),
      order: isNew ? slides.length + 1 : form.order,
    }
    const touched = updateDraft(
      (draft) => {
        const exists = draft.hero.slides.some((slide) => slide.id === nextSlide.id)
        draft.hero.slides = exists
          ? draft.hero.slides.map((slide) => (slide.id === nextSlide.id ? nextSlide : slide))
          : [...draft.hero.slides, nextSlide]
      },
      {
        type: 'hero',
        label: nextSlide.headingEn || 'Hero slide',
        action: isNew ? 'added' : 'updated',
      },
    )
    setDialogOpen(false)
    toastTouchedPages(toast, touched, ['hero'])
    toast({
      type: 'success',
      title: isNew ? 'Slide added to draft' : 'Slide updated in draft',
      description: 'Publish your changes to update the live homepage.',
    })
  }

  const toggleActive = (slide, value) => {
    updateDraft(
      (draft) => {
        draft.hero.slides = draft.hero.slides.map((item) =>
          item.id === slide.id ? { ...item, active: value } : item,
        )
      },
      { type: 'hero', label: slide.headingEn || 'Hero slide', action: value ? 'activated' : 'deactivated' },
    )
  }

  const move = (slide, direction) => {
    updateDraft(
      (draft) => {
        draft.hero.slides = moveInArray(
          [...draft.hero.slides].sort((a, b) => a.order - b.order),
          slide.id,
          direction,
        ).map((item, index) => ({ ...item, order: index + 1 }))
      },
      { type: 'hero', label: 'Hero slide order' },
    )
  }

  const remove = async (slide) => {
    const ok = await confirm({
      title: 'Delete this slide?',
      description: `“${slide.headingEn}” will be removed from the hero slider draft. This cannot be undone after publishing.`,
      confirmLabel: 'Delete slide',
    })
    if (!ok) return
    const touched = updateDraft(
      (draft) => {
        draft.hero.slides = draft.hero.slides
          .filter((item) => item.id !== slide.id)
          .map((item, index) => ({ ...item, order: index + 1 }))
      },
      { type: 'hero', label: slide.headingEn || 'Hero slide', action: 'deleted' },
    )
    toastTouchedPages(toast, touched, ['hero'])
    toast({ type: 'success', title: 'Slide deleted', description: 'Publish to update the live slider.' })
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_430px]">
      <div className="space-y-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <GalleryHorizontal className="h-4 w-4 text-primary" />
                Slides
              </CardTitle>
              <CardDescription>
                {slides.length} total · {activeSlides.length} active. Order controls the live slider sequence.
              </CardDescription>
            </div>
            <Button size="sm" className="min-h-10" onClick={openNew}>
              <Plus className="h-3.5 w-3.5" />
              Add slide
            </Button>
          </CardHeader>
          <CardContent>
            {slides.length === 0 ? (
              <EmptyState
                icon={GalleryHorizontal}
                title="No hero slides"
                description="Add a slide to create the homepage banner. Only active slides appear on the website."
                action={
                  <Button onClick={openNew}>
                    <Plus className="h-4 w-4" />
                    Add first slide
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {slides.map((slide, index) => (
                  <div
                    key={slide.id}
                    className={cn(
                      'flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center',
                      !slide.active && 'opacity-60',
                    )}
                  >
                    <img
                      src={slide.image || publicAsset('/images/hero-sushi.jpg')}
                      alt=""
                      className="h-20 w-full rounded-lg object-cover sm:h-16 sm:w-24"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{slide.headingEn || 'Untitled slide'}</p>
                        <Badge variant={slide.active ? 'success' : 'default'}>
                          {slide.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="arabic mt-0.5 truncate text-right text-xs text-muted sm:text-left" dir="rtl">
                        {slide.headingAr}
                      </p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted">Slide #{index + 1}</p>
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <Switch
                        checked={slide.active}
                        onCheckedChange={(value) => toggleActive(slide, value)}
                        label={`Toggle slide ${index + 1}`}
                      />
                      <span className="mx-1 h-5 w-px bg-border" />
                      <button
                        type="button"
                        aria-label="Move slide up"
                        disabled={index === 0}
                        onClick={() => move(slide, -1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move slide down"
                        disabled={index === slides.length - 1}
                        onClick={() => move(slide, 1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(slide)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-[11px] font-semibold text-primary transition hover:bg-primary hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label="Delete slide"
                        onClick={() => remove(slide)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit xl:sticky xl:top-24">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Desktop / mobile preview</CardTitle>
            <CardDescription>Active slides only, using draft content.</CardDescription>
          </div>
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              aria-label="Desktop preview"
              onClick={() => setDevice('desktop')}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-md transition',
                device === 'desktop' ? 'bg-card text-primary shadow-sm' : 'text-muted',
              )}
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              onClick={() => setDevice('mobile')}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-md transition',
                device === 'mobile' ? 'bg-card text-primary shadow-sm' : 'text-muted',
              )}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {previewSlide ? (
            <div className={cn('mx-auto transition-all', device === 'mobile' ? 'w-[260px]' : 'w-full')}>
              <div className="relative overflow-hidden rounded-xl bg-[#171313]">
                <img
                  src={previewSlide.image}
                  alt={previewSlide.headingEn}
                  className={cn('w-full object-cover', device === 'mobile' ? 'h-[420px]' : 'h-[280px]')}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="text-[7px] font-semibold uppercase tracking-[0.28em] text-white/60">
                    AGUS Restaurant
                  </p>
                  <h3
                    className={cn(
                      'mt-1.5 text-balance font-display font-semibold leading-tight',
                      device === 'mobile' ? 'text-xl' : 'text-2xl',
                    )}
                  >
                    {previewSlide.headingEn}
                  </h3>
                  <p className="arabic mt-1 text-right text-[11px] text-white/75">{previewSlide.headingAr}</p>
                  <p className="mt-1.5 line-clamp-2 text-[9px] leading-4 text-white/55">
                    {previewSlide.descriptionEn}
                  </p>
                  <span className="mt-2.5 inline-flex h-7 items-center rounded-lg bg-primary px-2.5 text-[9px] font-semibold">
                    {previewSlide.ctaTextEn}
                  </span>
                </div>
              </div>
              {activeSlides.length > 1 ? (
                <div className="mt-3 flex justify-center gap-1.5">
                  {activeSlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      aria-label={`Preview slide ${index + 1}`}
                      onClick={() => setPreviewIndex(index)}
                      className="flex h-10 w-10 items-center justify-center rounded-full"
                    >
                      <span
                        className={cn(
                          'h-1.5 rounded-full transition-all',
                          index === previewIndex ? 'w-6 bg-primary' : 'w-2 bg-border',
                        )}
                      />
                    </button>
                  ))}
                </div>
              ) : null}
              <p className="mt-3 text-center text-[11px] leading-5 text-muted">
                The live slider auto-plays every 5.5 seconds and supports swipe gestures on mobile.
              </p>
            </div>
          ) : (
            <EmptyState
              icon={GalleryHorizontal}
              title="No active slides"
              description="Activate at least one slide to preview the hero banner."
            />
          )}
        </CardContent>
      </Card>

      <SlideDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={saveSlide}
      />
    </div>
  )
}

function SlideDialog({ open, onOpenChange, editing, onSave }) {
  const [form, setForm] = useState(blankSlide)
  const [errors, setErrors] = useState({})
  const initialRef = useRef('')

  useEffect(() => {
    if (!open) return
    const initial = editing ? { ...editing } : { ...blankSlide, id: '' }
    setForm(initial)
    initialRef.current = JSON.stringify(initial)
    setErrors({})
  }, [open, editing])

  const guardedClose = useDirtyDialogClose(
    onOpenChange,
    open && JSON.stringify(form) !== initialRef.current,
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const submit = () => {
    const nextErrors = {}
    if (!form.image) nextErrors.image = 'Add a background image.'
    if (!form.headingEn.trim()) nextErrors.headingEn = 'English heading is required.'
    if (!form.headingAr.trim()) nextErrors.headingAr = 'Arabic heading is required.'
    if (validateLink(form.link)) nextErrors.link = validateLink(form.link)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave({ ...form, headingEn: form.headingEn.trim(), headingAr: form.headingAr.trim() })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={guardedClose}
      title={editing ? 'Edit hero slide' : 'Add hero slide'}
      description="Bilingual hero content, image, call-to-action and visibility."
      size="lg"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={() => guardedClose(false)}>
            Cancel
          </Button>
          <Button className="min-h-10" onClick={submit}>{editing ? 'Save changes' : 'Add slide'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <ImageField
            label="Background image"
            value={form.image}
            onChange={(value) => set({ image: value })}
            aspect="aspect-[16/8]"
            hint="Use a premium landscape food photograph. A dark overlay is applied automatically."
          />
          {errors.image ? <p className="mt-1 text-xs font-medium text-red-600">{errors.image}</p> : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English heading" error={errors.headingEn} required htmlFor="slide-headingEn">
            <Input id="slide-headingEn" value={form.headingEn} onChange={(event) => set({ headingEn: event.target.value })} />
          </Field>
          <Field label="Arabic heading" error={errors.headingAr} required>
            <Input
              value={form.headingAr}
              onChange={(event) => set({ headingAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </div>
        <Field label="English description">
          <Textarea
            rows={2}
            value={form.descriptionEn}
            onChange={(event) => set({ descriptionEn: event.target.value })}
          />
        </Field>
        <Field label="Arabic description">
          <Textarea
            rows={2}
            value={form.descriptionAr}
            onChange={(event) => set({ descriptionAr: event.target.value })}
            className="arabic text-right"
            dir="rtl"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English button text">
            <Input value={form.ctaTextEn} onChange={(event) => set({ ctaTextEn: event.target.value })} />
          </Field>
          <Field label="Arabic button text">
            <Input
              value={form.ctaTextAr}
              onChange={(event) => set({ ctaTextAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </div>
        <Field label="Button destination" error={errors.link} required htmlFor="slide-link" hint="Internal path such as /menu, or a full https:// URL.">
          <Input id="slide-link" value={form.link} onChange={(event) => set({ link: event.target.value })} placeholder="/menu" />
        </Field>
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
          <div>
            <p className="text-xs font-semibold">Active slide</p>
            <p className="text-[11px] text-muted">Inactive slides are hidden from the website.</p>
          </div>
          <Switch checked={form.active} onCheckedChange={(value) => set({ active: value })} label="Active slide" />
        </div>
      </div>
    </Dialog>
  )
}
