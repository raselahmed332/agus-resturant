import { ArrowDown, ArrowUp, Menu, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { useConfirm } from '../../ui/confirm'
import { Button } from '../../ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../ui/card'
import { Field, Input } from '../../ui/input'
import { Switch } from '../../ui/switch'
import { ImageField } from '../../ui/image-field'
import { AdminNote } from '../common'
import { DEFAULT_LOGO } from '../../../data/seed'
import { uid } from '../../../lib/utils'
import { moveInArray, setGlobalLogo } from './editorUtils'

export function HeaderEditor({ content }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const nav = content.header.nav || []

  const update = (patch) => {
    updateDraft(
      (draft) => {
        draft.header = { ...draft.header, ...patch }
        if (patch.logo !== undefined) setGlobalLogo(draft, patch.logo)
      },
      { type: 'header', label: 'Header & navigation' },
    )
  }

  const updateNav = (id, patch) => {
    updateDraft(
      (draft) => {
        draft.header.nav = draft.header.nav.map((item) => (item.id === id ? { ...item, ...patch } : item))
      },
      { type: 'header', label: 'Header navigation' },
    )
  }

  const moveNav = (id, direction) => {
    updateDraft(
      (draft) => {
        draft.header.nav = moveInArray(draft.header.nav, id, direction)
      },
      { type: 'header', label: 'Header navigation' },
    )
  }

  const addNav = () => {
    updateDraft(
      (draft) => {
        draft.header.nav = [
          ...draft.header.nav,
          { id: uid('nav'), label: 'New Link', href: '/', active: true },
        ]
      },
      { type: 'header', label: 'Header navigation', action: 'updated' },
    )
    toast({ type: 'success', title: 'Navigation link added', description: 'Edit its label and destination.' })
  }

  const removeNav = async (item) => {
    const ok = await confirm({
      title: `Remove “${item.label}” link?`,
      description: 'This removes the link from the header draft. You can add it again at any time.',
      confirmLabel: 'Remove link',
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.header.nav = draft.header.nav.filter((link) => link.id !== item.id)
      },
      { type: 'header', label: 'Header navigation' },
    )
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Menu className="h-4 w-4 text-primary" />
              Header identity
            </CardTitle>
            <CardDescription>The original AGUS logo is shared across every page and the footer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ImageField
              label="Logo asset"
              value={content.header.logo}
              onChange={(value) => update({ logo: value })}
              defaultValue={DEFAULT_LOGO}
              aspect="aspect-[3/1]"
              hint="Use the original AGUS logo file. Uploading a replacement updates the logo across the whole website."
            />
            <AdminNote tone="warning">
              Never replace the logo with ordinary text or a redesigned wordmark. Keep the exact original AGUS
              lettering.
            </AdminNote>
            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                label="Theme toggle"
                description="Show the Light / Dark / System control in the header."
                checked={content.header.showThemeToggle !== false}
                onChange={(value) => update({ showThemeToggle: value })}
              />
              <ToggleRow
                label="Order history icon"
                description="Show the separate order history icon in the header."
                checked={content.header.showHistory !== false}
                onChange={(value) => update({ showHistory: value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Navigation</CardTitle>
              <CardDescription>Labels and destinations used by the desktop and mobile header.</CardDescription>
            </div>
            <Button size="sm" variant="secondary" onClick={addNav}>
              <Plus className="h-3.5 w-3.5" />
              Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {nav.map((item, index) => (
              <div
                key={item.id}
                className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Field label="Label">
                  <Input
                    value={item.label}
                    onChange={(event) => updateNav(item.id, { label: event.target.value })}
                    placeholder="Menu"
                    aria-label={`Navigation label ${index + 1}`}
                  />
                </Field>
                <Field label="Link">
                  <Input
                    value={item.href}
                    onChange={(event) => updateNav(item.id, { href: event.target.value })}
                    placeholder="/menu"
                    aria-label={`Navigation link ${index + 1}`}
                  />
                </Field>
                <div className="flex items-center justify-end gap-1 sm:pt-5">
                  <Switch
                    checked={item.active !== false}
                    onCheckedChange={(value) => updateNav(item.id, { active: value })}
                    label={`Toggle ${item.label}`}
                  />
                  <button
                    type="button"
                    aria-label={`Move ${item.label} up`}
                    disabled={index === 0}
                    onClick={() => moveNav(item.id, -1)}
                    className="rounded-md p-1.5 text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.label} down`}
                    disabled={index === nav.length - 1}
                    onClick={() => moveNav(item.id, 1)}
                    className="rounded-md p-1.5 text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.label}`}
                    onClick={() => removeNav(item)}
                    className="rounded-md p-1.5 text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {nav.length === 0 ? (
              <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                No navigation links. Add at least one so guests can move around the website.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-lg">Header preview</CardTitle>
          <CardDescription>Approximate desktop presentation.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-border bg-background p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <img src={content.header.logo} alt="AGUS logo" className="h-8 w-auto object-contain" />
              <div className="flex flex-wrap justify-end gap-2">
                {nav
                  .filter((item) => item.active)
                  .map((item) => (
                    <span key={item.id} className="text-[9px] font-medium text-muted">
                      {item.label}
                    </span>
                  ))}
              </div>
              <div className="h-6 w-6 rounded-full border border-border" />
            </div>
            <div className="space-y-2 pt-4">
              <div className="h-2 w-3/4 rounded bg-surface" />
              <div className="h-2 w-1/2 rounded bg-surface" />
              <div className="mt-3 h-8 w-24 rounded-lg bg-primary/80" />
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted">
            Logo height and spacing are responsive. Arabic navigation content is not used in the header by design.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
      <div>
        <p className="text-xs font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 text-[11px] leading-4 text-muted">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} label={label} />
    </div>
  )
}
