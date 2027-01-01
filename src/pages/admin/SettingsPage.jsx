import { useState } from 'react'
import {
  Building2,
  Globe2,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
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
  const { working, updateDraft, resetDemoData } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [resetting, setResetting] = useState(false)
  usePageMeta('Website Settings — AGUS Admin')

  const settings = working.settings
  const socials = settings.socials || []

  const update = (patch, label = 'Website settings') => {
    updateDraft(
      (draft) => {
        draft.settings = { ...draft.settings, ...patch }
        if (patch.logo !== undefined) setGlobalLogo(draft, patch.logo)
      },
      { type: 'settings', label },
    )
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

  const removeSocial = (social) => {
    updateDraft(
      (draft) => {
        draft.settings.socials = (draft.settings.socials || []).filter((item) => item.id !== social.id)
      },
      { type: 'settings', label: 'Social profiles', action: 'deleted' },
    )
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset demo data?',
      description:
        'This restores the original demo homepage, menu, branches, footer and settings. Any unpublished draft is discarded. Your theme, admin profile, cart and order history are not changed.',
      confirmLabel: 'Reset demo data',
      destructive: true,
    })
    if (!ok) return
    setResetting(true)
    resetDemoData()
    setResetting(false)
    toast({
      type: 'success',
      title: 'Demo data reset',
      description: 'The original demo content has been restored and published.',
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
                onChange={(value) => update({ logo: value }, 'Website logo')}
                defaultValue={DEFAULT_LOGO}
                aspect="aspect-[3/1]"
                hint="Keep the exact original AGUS logo. Uploading updates the header, footer and every page."
              />
              <Field label="Site name" hint="Used in page titles and the admin panel.">
                <Input value={settings.siteName} onChange={(event) => update({ siteName: event.target.value })} />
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
                hint="Visitors can always change the theme from the header. Their choice is saved in this browser."
              >
                <Select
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
              <CardDescription>Site-level contact information. Footer contact has its own editor.</CardDescription>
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
                Demo contact details are placeholders. They are not verified restaurant contact information.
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
              <Button size="sm" variant="secondary" onClick={addSocial}>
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
                  <Field label="Profile URL">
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
                      className="rounded-md p-1.5 text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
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
                The footer displays the social links defined in the Footer editor. This list is a separate
                site-level profile list.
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
                Reset restores the original homepage sections, menu, branches, footer and settings, and discards
                any unpublished draft. Theme, admin profile, cart and order history are kept.
              </p>
              <Button variant="destructive-outline" onClick={handleReset} disabled={resetting} className="w-full">
                <RotateCcw className="h-4 w-4" />
                Reset demo data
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
    </div>
  )
}
