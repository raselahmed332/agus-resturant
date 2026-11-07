import { ArrowDown, ArrowUp, PanelBottom, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { useConfirm } from '../../ui/confirm'
import { Button } from '../../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Select } from '../../ui/input'
import { Switch } from '../../ui/switch'
import { ImageField } from '../../ui/image-field'
import { AdminNote } from '../common'
import { DEFAULT_LOGO } from '../../../data/seed'
import { uid } from '../../../lib/utils'
import { moveInArray, setGlobalLogo } from './editorUtils'

const socialPlatforms = ['Instagram', 'X', 'Facebook', 'TikTok']

export function FooterEditor({ content }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const footer = content.footer
  const quickLinks = footer.quickLinks || []
  const socials = footer.socials || []

  const update = (patch) => {
    updateDraft(
      (draft) => {
        draft.footer = { ...draft.footer, ...patch }
        if (patch.logo !== undefined) setGlobalLogo(draft, patch.logo)
      },
      { type: 'homepage', label: 'Footer section' },
    )
  }

  const updateContact = (patch) => {
    updateDraft(
      (draft) => {
        draft.footer.contact = { ...draft.footer.contact, ...patch }
      },
      { type: 'homepage', label: 'Footer contact details' },
    )
  }

  const updateQuickLink = (id, patch) => {
    updateDraft(
      (draft) => {
        draft.footer.quickLinks = draft.footer.quickLinks.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        )
      },
      { type: 'homepage', label: 'Footer quick links' },
    )
  }

  const moveQuickLink = (id, direction) => {
    updateDraft(
      (draft) => {
        draft.footer.quickLinks = moveInArray(draft.footer.quickLinks, id, direction)
      },
      { type: 'homepage', label: 'Footer quick links' },
    )
  }

  const addQuickLink = () => {
    updateDraft(
      (draft) => {
        draft.footer.quickLinks = [
          ...draft.footer.quickLinks,
          { id: uid('fl'), labelEn: 'New Link', labelAr: 'رابط جديد', href: '/', active: true },
        ]
      },
      { type: 'homepage', label: 'Footer quick links', action: 'added' },
    )
    toast({ type: 'success', title: 'Quick link added', description: 'Edit the English and Arabic labels.' })
  }

  const removeQuickLink = async (link) => {
    const ok = await confirm({
      title: `Remove “${link.labelEn}” link?`,
      description: 'This removes the link from the footer draft. You can add it again at any time.',
      confirmLabel: 'Remove link',
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.footer.quickLinks = draft.footer.quickLinks.filter((item) => item.id !== link.id)
      },
      { type: 'homepage', label: 'Footer quick links', action: 'deleted' },
    )
  }

  const updateSocial = (id, patch) => {
    updateDraft(
      (draft) => {
        draft.footer.socials = draft.footer.socials.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        )
      },
      { type: 'homepage', label: 'Footer social links' },
    )
  }

  const addSocial = () => {
    updateDraft(
      (draft) => {
        draft.footer.socials = [
          ...draft.footer.socials,
          { id: uid('fs'), platform: 'Instagram', label: 'Instagram', href: 'https://instagram.com', active: true },
        ]
      },
      { type: 'homepage', label: 'Footer social links', action: 'added' },
    )
    toast({ type: 'success', title: 'Social link added', description: 'Set the platform and profile URL.' })
  }

  const removeSocial = async (social) => {
    const ok = await confirm({
      title: `Remove ${social.label}?`,
      description: 'This removes the social profile link from the footer draft.',
      confirmLabel: 'Remove link',
    })
    if (!ok) return
    updateDraft(
      (draft) => {
        draft.footer.socials = draft.footer.socials.filter((item) => item.id !== social.id)
      },
      { type: 'homepage', label: 'Footer social links', action: 'deleted' },
    )
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <PanelBottom className="h-4 w-4 text-primary" />
              Brand & tagline
            </CardTitle>
            <CardDescription>
              The footer logo is shared with the header and the rest of the website.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ImageField
              label="Logo asset"
              value={footer.logo}
              onChange={(value) => update({ logo: value })}
              defaultValue={DEFAULT_LOGO}
              aspect="aspect-[3/1]"
              hint="Uploading a replacement updates the logo across the website. Keep the exact original AGUS lettering."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="English tagline">
                <Input value={footer.taglineEn} onChange={(event) => update({ taglineEn: event.target.value })} />
              </Field>
              <Field label="Arabic tagline">
                <Input
                  value={footer.taglineAr}
                  onChange={(event) => update({ taglineAr: event.target.value })}
                  className="arabic text-right"
                  dir="rtl"
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="English copyright">
                <Input
                  value={footer.copyrightEn}
                  onChange={(event) => update({ copyrightEn: event.target.value })}
                />
              </Field>
              <Field label="Arabic copyright">
                <Input
                  value={footer.copyrightAr}
                  onChange={(event) => update({ copyrightAr: event.target.value })}
                  className="arabic text-right"
                  dir="rtl"
                />
              </Field>
            </div>
            <AdminNote tone="warning">
              Never replace the logo with ordinary text or a redesigned wordmark. Keep the exact original AGUS
              lettering supplied by the restaurant.
            </AdminNote>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Quick links</CardTitle>
              <CardDescription>Navigation shown in the footer's first column.</CardDescription>
            </div>
            <Button size="sm" variant="secondary" onClick={addQuickLink}>
              <Plus className="h-3.5 w-3.5" />
              Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {quickLinks.map((link, index) => (
              <div
                key={link.id}
                className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
              >
                <Field label="English label">
                  <Input
                    value={link.labelEn}
                    onChange={(event) => updateQuickLink(link.id, { labelEn: event.target.value })}
                    aria-label={`Quick link English label ${index + 1}`}
                  />
                </Field>
                <Field label="Arabic label">
                  <Input
                    value={link.labelAr}
                    onChange={(event) => updateQuickLink(link.id, { labelAr: event.target.value })}
                    className="arabic text-right"
                    dir="rtl"
                    aria-label={`Quick link Arabic label ${index + 1}`}
                  />
                </Field>
                <Field label="Destination">
                  <Input
                    value={link.href}
                    onChange={(event) => updateQuickLink(link.id, { href: event.target.value })}
                    aria-label={`Quick link destination ${index + 1}`}
                  />
                </Field>
                <div className="flex items-center justify-end gap-1 sm:pt-5">
                  <Switch
                    checked={link.active !== false}
                    onCheckedChange={(value) => updateQuickLink(link.id, { active: value })}
                    label={`Toggle ${link.labelEn}`}
                  />
                  <button
                    type="button"
                    aria-label={`Move ${link.labelEn} up`}
                    disabled={index === 0}
                    onClick={() => moveQuickLink(link.id, -1)}
                    className="rounded-md p-1.5 text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${link.labelEn} down`}
                    disabled={index === quickLinks.length - 1}
                    onClick={() => moveQuickLink(link.id, 1)}
                    className="rounded-md p-1.5 text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${link.labelEn}`}
                    onClick={() => removeQuickLink(link)}
                    className="rounded-md p-1.5 text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {quickLinks.length === 0 ? (
              <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                No quick links. Add one to help guests navigate from the footer.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Contact details</CardTitle>
            <CardDescription>Shown in the footer contact column.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone">
                <Input
                  value={footer.contact.phone}
                  onChange={(event) => updateContact({ phone: event.target.value })}
                  dir="ltr"
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={footer.contact.email}
                  onChange={(event) => updateContact({ email: event.target.value })}
                  dir="ltr"
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="English address">
                <Input
                  value={footer.contact.addressEn}
                  onChange={(event) => updateContact({ addressEn: event.target.value })}
                />
              </Field>
              <Field label="Arabic address">
                <Input
                  value={footer.contact.addressAr}
                  onChange={(event) => updateContact({ addressAr: event.target.value })}
                  className="arabic text-right"
                  dir="rtl"
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Social profiles</CardTitle>
              <CardDescription>Icon buttons displayed at the end of the footer.</CardDescription>
            </div>
            <Button size="sm" variant="secondary" onClick={addSocial}>
              <Plus className="h-3.5 w-3.5" />
              Add social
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
                    placeholder="https://instagram.com/…"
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
                No social profiles yet.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit xl:sticky xl:top-24">
        <CardHeader>
          <CardTitle className="text-lg">Footer preview</CardTitle>
          <CardDescription>Approximate presentation of the published footer.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl bg-[#171313] p-4 text-white">
            <img src={footer.logo} alt="AGUS logo" className="h-9 w-auto object-contain" />
            <p className="mt-3 text-[10px] leading-4 text-white/60">{footer.taglineEn}</p>
            <p className="arabic mt-1 text-right text-[10px] leading-4 text-white/45">{footer.taglineAr}</p>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <p className="text-[7px] font-semibold uppercase tracking-[0.2em] text-[#E52B48]">Quick Links</p>
                <ul className="mt-1.5 space-y-1">
                  {quickLinks
                    .filter((link) => link.active)
                    .map((link) => (
                      <li key={link.id} className="text-[9px] text-white/60">
                        {link.labelEn}
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <p className="text-[7px] font-semibold uppercase tracking-[0.2em] text-[#E52B48]">Contact</p>
                <p className="mt-1.5 break-all text-[9px] text-white/60">{footer.contact.phone}</p>
                <p className="break-all text-[9px] text-white/60">{footer.contact.email}</p>
                <p className="mt-1 text-[9px] text-white/45">{footer.contact.addressEn}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <p className="text-[8px] text-white/40">{footer.copyrightEn}</p>
              <div className="flex gap-1.5">
                {socials
                  .filter((social) => social.active)
                  .map((social) => (
                    <span
                      key={social.id}
                      className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 text-[7px] text-white/60"
                    >
                      {social.platform.slice(0, 1)}
                    </span>
                  ))}
              </div>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted">
            The footer is hidden from the live website when its homepage section is inactive.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
