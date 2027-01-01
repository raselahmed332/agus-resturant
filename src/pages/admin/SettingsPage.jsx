import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  Download,
  Globe2,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
import { toastTouchedPages, validateOptionalUrl } from '../../components/admin/editors/editorUtils'
import { Dialog } from '../../components/ui/dialog'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Field, Input, Select, Textarea } from '../../components/ui/input'
import { Switch } from '../../components/ui/switch'
import { ImageField } from '../../components/ui/image-field'
import { useToast } from '../../components/ui/toast'
import { useConfirm } from '../../components/ui/confirm'
import { setGlobalLogo } from '../../components/admin/editors/editorUtils'
import { DEFAULT_LOGO } from '../../data/seed'
import { uid } from '../../lib/utils'

const themeOptions = [
  { value: 'system', label: 'System preference' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

const socialPlatforms = ['Instagram', 'X', 'Facebook', 'TikTok']

export function SettingsPage() {
  const { working, updateDraft, resetDemoData, exportData, importData } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')
  const [backupDownloaded, setBackupDownloaded] = useState(false)
  const importRef = useRef(null)
  usePageMeta('Website Settings — AGUS Admin')

  const settings = working.settings
  const socials = settings.socials || []

  const update = (patch, label = 'Website settings') => {
    const touched = updateDraft(
      (draft) => {
        draft.settings = { ...draft.settings, ...patch }
        if (patch.logo !== undefined) setGlobalLogo(draft, patch.logo)
      },
      { type: 'settings', label },
    )
    toastTouchedPages(toast, touched, ['settings'])
  }

  // The logo must never be removed (the site would lose its brand mark).
  // ImageField's Remove button calls onChange('') — refuse it here.
  const updateLogo = (value) => {
    if (!value) {
      toast({
        type: 'warning',
        title: 'Logo cannot be removed',
        description: 'The website needs its logo. Upload a replacement, or use Reset to restore the original AGUS logo.',
      })
      return
    }
    update({ logo: value }, 'Website logo')
  }

  const updateContact = (patch) => {
    updateDraft(
      (draft) => {
        draft.settings.contact = { ...draft.settings.contact, ...patch }
      },
      { type: 'settings', label: 'Contact details' },
    )
  }

  const updateSocial = (id, patch) => {
    updateDraft(
      (draft) => {
        draft.settings.socials = (draft.settings.socials || []).map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        )
      },
      { type: 'settings', label: 'Social profiles' },
    )
  }

  const addSocial = () => {
    updateDraft(
      (draft) => {
        draft.settings.socials = [
          ...(draft.settings.socials || []),
          { id: uid('soc'), platform: 'Instagram', label: 'Instagram', href: 'https://instagram.com', active: true },
        ]
      },
      { type: 'settings', label: 'Social profiles', action: 'added' },
    )
    toast({ type: 'success', title: 'Social profile added' })
  }

  const removeSocial = async (social) => {
    const ok = await confirm({
      title: `Remove ${social.label}?`,
      description: 'This removes the social profile from the Website Settings draft.',
      confirmLabel: 'Remove profile',
      destructive: true,
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.settings.socials = (draft.settings.socials || []).filter((item) => item.id !== social.id)
      },
      { type: 'settings', label: 'Social profiles', action: 'deleted' },
    )
  }

  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `agus-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setBackupDownloaded(true)
    toast({ type: 'success', title: 'Backup downloaded', description: 'Keep this JSON file safe — you can import it below to restore everything.' })
  }

  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    let data
    try {
      data = JSON.parse(await file.text())
    } catch {
      toast({ type: 'error', title: 'Import failed', description: 'That file is not a valid AGUS backup JSON.' })
      return
    }
    const ok = await confirm({
      title: 'Import this backup?',
      description:
        'This replaces ALL published content, every page draft and the publishing history in this browser with the backup. Download a backup of the current data first if you may need it.',
      confirmLabel: 'Import backup',
      destructive: true,
    })
    if (!ok) return
    if (importData(data)) {
      toast({ type: 'success', title: 'Backup imported', description: 'Published content, drafts and history were restored from the file.' })
    } else {
      toast({ type: 'error', title: 'Import failed', description: 'That file is not an AGUS backup (missing published content).' })
    }
  }

  const handleReset = () => {
    resetDemoData()
    setResetOpen(false)
    setResetText('')
    setBackupDownloaded(false)
    toast({
      type: 'success',
      title: 'Demo data reset',
      description: 'Original demo content restored. All drafts and publishing history were cleared.',
    })
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Configuration"
        title="Website Settings"
        description="Brand asset, default appearance, contact details, social profiles and search engine metadata."
      />
      <PublishBar pageId="settings" label="settings" previewHref="/?preview=settings" />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="h-4 w-4 text-primary" />
                Site identity
              </CardTitle>
              <CardDescription>The logo asset and site name used across the website.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ImageField
                label="Original AGUS logo"
                value={settings.logo}
                onChange={updateLogo}
                defaultValue={DEFAULT_LOGO}
                aspect="aspect-[3/1]"
                hint="Keep the exact original AGUS logo. This is the only place the logo is edited; uploading updates the header, footer and every page (publish Homepage and Footer too). The logo cannot be removed."
              />
              <Field label="Site name" hint="Used in page titles and the admin panel." htmlFor="settings-site-name">
                <Input id="settings-site-name" value={settings.siteName} onChange={(event) => update({ siteName: event.target.value })} />
              </Field>
              <AdminNote tone="warning">
                Never replace the AGUS logo with plain text or a different wordmark. This demo ships with a logo
                extracted from the supplied reference; upload a higher-resolution original if you have one.
              </AdminNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Palette className="h-4 w-4 text-primary" />
                Appearance
              </CardTitle>
              <CardDescription>Default theme for first-time visitors.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field
                label="Default theme"
                htmlFor="settings-default-theme"
                hint="Visitors can always change the theme from the header. Their choice is saved in this browser."
              >
                <Select
                  id="settings-default-theme"
                  value={settings.defaultTheme || 'system'}
                  onChange={(event) => update({ defaultTheme: event.target.value }, 'Default theme')}
                >
                  {themeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <AdminNote>
                The default theme applies to new visitors on this device. An existing saved theme preference takes
                priority.
              </AdminNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Globe2 className="h-4 w-4 text-primary" />
                Contact details
              </CardTitle>
              <CardDescription>Site-level contact details kept in Website Settings. The phone, email and address customers see in the footer are edited separately in the Footer editor.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Phone">
                  <Input
                    value={settings.contact.phone}
                    onChange={(event) => updateContact({ phone: event.target.value })}
                    dir="ltr"
                  />
                </Field>
                <Field label="Email">
                  <Input
                    type="email"
                    value={settings.contact.email}
                    onChange={(event) => updateContact({ email: event.target.value })}
                    dir="ltr"
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="English address">
                  <Input
                    value={settings.contact.addressEn}
                    onChange={(event) => updateContact({ addressEn: event.target.value })}
                  />
                </Field>
                <Field label="Arabic address">
                  <Input
                    value={settings.contact.addressAr}
                    onChange={(event) => updateContact({ addressAr: event.target.value })}
                    className="arabic text-right"
                    dir="rtl"
                  />
                </Field>
              </div>
              <AdminNote>
                Demo contact details are placeholders. They are not verified restaurant contact information.{' '}
                Looking for the contact column shown in the footer?{' '}
                <Link to="/admin/footer" className="font-semibold text-primary hover:underline">
                  Edit Footer contact
                </Link>
                .
              </AdminNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Share2 className="h-4 w-4 text-primary" />
                  Social profiles
                </CardTitle>
                <CardDescription>Site-level social links.</CardDescription>
              </div>
              <Button size="sm" variant="secondary" className="min-h-10" onClick={addSocial}>
                <Plus className="h-3.5 w-3.5" />
                Add profile
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {socials.map((social, index) => (
                <div
                  key={social.id}
                  className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-[150px_1fr_auto]"
                >
                  <Field label="Platform">
                    <Select
                      value={social.platform}
                      onChange={(event) =>
                        updateSocial(social.id, {
                          platform: event.target.value,
                          label: event.target.value,
                        })
                      }
                      aria-label={`Social platform ${index + 1}`}
                    >
                      {socialPlatforms.map((platform) => (
                        <option key={platform} value={platform}>
                          {platform}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Profile URL" error={validateOptionalUrl(social.href) || undefined}>
                    <Input
                      value={social.href}
                      onChange={(event) => updateSocial(social.id, { href: event.target.value })}
                      dir="ltr"
                      aria-label={`Social URL ${index + 1}`}
                    />
                  </Field>
                  <div className="flex items-center justify-end gap-1 sm:pt-5">
                    <Switch
                      checked={social.active !== false}
                      onCheckedChange={(value) => updateSocial(social.id, { active: value })}
                      label={`Toggle ${social.label}`}
                    />
                    <button
                      type="button"
                      aria-label={`Delete ${social.label}`}
                      onClick={() => removeSocial(social)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {socials.length === 0 ? (
                <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                  No social profiles configured.
                </p>
              ) : null}
              <AdminNote>
                These are site-level profiles kept in Settings. The social icons customers see in the footer come
                from the{' '}
                <Link to="/admin/footer" className="font-semibold text-primary hover:underline">
                  Footer editor
                </Link>{' '}
                — edit them there to change the footer.
              </AdminNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="h-4 w-4 text-primary" />
                Search engine metadata
              </CardTitle>
              <CardDescription>Used for the browser title and page description.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="SEO title" hint={`${(settings.seoTitle || '').length} characters`}>
                <Input
                  value={settings.seoTitle}
                  onChange={(event) => update({ seoTitle: event.target.value }, 'SEO title')}
                />
              </Field>
              <Field label="Meta description" hint={`${(settings.metaDescription || '').length} characters`}>
                <Textarea
                  rows={4}
                  value={settings.metaDescription}
                  onChange={(event) => update({ metaDescription: event.target.value }, 'Meta description')}
                />
              </Field>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Search preview</p>
                <p className="mt-2 truncate text-sm font-medium text-blue-700 dark:text-blue-400">
                  {settings.seoTitle || 'Page title'}
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-500">agus-restaurant.demo</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted">
                  {settings.metaDescription || 'Page description'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <RotateCcw className="h-4 w-4 text-primary" />
                Demo data
              </CardTitle>
              <CardDescription>Restore the original frontend demonstration content.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-6 text-muted">
                Reset replaces <span className="font-semibold text-foreground">all published content on every page</span>{' '}
                (homepage, hero, menu, packages, branches, about, footer, settings), discards{' '}
                <span className="font-semibold text-foreground">every unpublished page draft</span> and clears the{' '}
                <span className="font-semibold text-foreground">publishing history</span>. Theme, admin profile,
                cart and order history are kept. Download a backup first — after resetting, the backup is the only
                way back.
              </p>
              <Button variant="secondary" onClick={downloadBackup} className="min-h-10 w-full">
                <Download className="h-4 w-4" />
                Download backup (JSON)
              </Button>
              <Button variant="secondary" onClick={() => importRef.current?.click()} className="min-h-10 w-full">
                <Upload className="h-4 w-4" />
                Import backup (JSON)
              </Button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import backup file"
                onChange={handleImport}
              />
              <Button
                variant="destructive-outline"
                onClick={() => {
                  setResetText('')
                  setResetOpen(true)
                }}
                className="min-h-10 w-full"
              >
                <RotateCcw className="h-4 w-4" />
                Reset demo data…
              </Button>
              <AdminNote tone="warning">
                This is a frontend demonstration only. All content lives in this browser's Local Storage; there is
                no backend, database or real payment processing.
              </AdminNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Content ownership</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-6 text-muted">
              <p>
                Homepage section copy, header, hero slides, about, branches and footer each have dedicated editors
                under <span className="font-semibold text-foreground">Website content</span>.
              </p>
              <p>
                The digital menu is the single source of truth for dishes. Featured Signature Dishes reference the
                same records.
              </p>
              <p>
                Every admin page has its own draft and publishes independently. Publishing one page never
                publishes another page's draft, and the customer site never reads unpublished content.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog
        open={resetOpen}
        onOpenChange={(open) => {
          if (!open) setResetOpen(false)
        }}
        title="Reset ALL demo data?"
        description="This cannot be undone without a backup file."
        size="sm"
        footer={
          <>
            <Button variant="secondary" className="min-h-10" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="min-h-10"
              disabled={resetText !== 'RESET'}
              onClick={handleReset}
            >
              <RotateCcw className="h-4 w-4" />
              Reset everything
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm leading-6 text-muted">
          <p>
            This replaces <span className="font-semibold text-foreground">all published content on every page</span>,
            discards <span className="font-semibold text-foreground">every unpublished draft</span> and clears the{' '}
            <span className="font-semibold text-foreground">publishing history</span> in this browser. Theme, admin
            profile, cart and order history are kept.
          </p>
          <Button variant="secondary" className="min-h-10 w-full" onClick={downloadBackup}>
            <Download className="h-4 w-4" />
            {backupDownloaded ? 'Backup downloaded — download again' : 'Download backup first (JSON)'}
          </Button>
          <Field label="Type RESET to confirm" htmlFor="reset-confirm">
            <Input
              id="reset-confirm"
              value={resetText}
              onChange={(event) => setResetText(event.target.value)}
              placeholder="RESET"
              autoComplete="off"
            />
          </Field>
        </div>
      </Dialog>
    </div>
  )
}
