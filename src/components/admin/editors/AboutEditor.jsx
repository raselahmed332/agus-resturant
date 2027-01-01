import { BookOpen } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Textarea } from '../../ui/input'
import { ImageField } from '../../ui/image-field'
import { AdminNote } from '../common'
import { validateLink } from './editorUtils'

export function AboutEditor({ content }) {
  const { updateDraft } = useStore()
  const about = content.about

  const update = (patch) => {
    updateDraft(
      (draft) => {
        draft.about = { ...draft.about, ...patch }
      },
      { type: 'homepage', label: 'About AGUS section' },
    )
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-4 w-4 text-primary" />
              Editorial content
            </CardTitle>
            <CardDescription>Bilingual story, image and call-to-action for the About section.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ImageField
              label="About image"
              value={about.image}
              onChange={(value) => update({ image: value })}
              aspect="aspect-[4/3]"
              hint="Use a restaurant or chef photograph. Avoid crop distortion by using a landscape or portrait source."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="English kicker">
                <Input value={about.kickerEn} onChange={(event) => update({ kickerEn: event.target.value })} />
              </Field>
              <Field label="Arabic kicker">
                <Input
                  value={about.kickerAr}
                  onChange={(event) => update({ kickerAr: event.target.value })}
                  className="arabic text-right"
                  dir="rtl"
                />
              </Field>
            </div>
            <Field label="English heading">
              <Input value={about.headingEn} onChange={(event) => update({ headingEn: event.target.value })} />
            </Field>
            <Field label="Arabic heading">
              <Input
                value={about.headingAr}
                onChange={(event) => update({ headingAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
            <Field label="English description">
              <Textarea
                rows={6}
                value={about.descriptionEn}
                onChange={(event) => update({ descriptionEn: event.target.value })}
              />
            </Field>
            <Field label="Arabic description">
              <Textarea
                rows={6}
                value={about.descriptionAr}
                onChange={(event) => update({ descriptionAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="English button text">
                <Input
                  value={about.buttonTextEn}
                  onChange={(event) => update({ buttonTextEn: event.target.value })}
                />
              </Field>
              <Field label="Arabic button text">
                <Input
                  value={about.buttonTextAr}
                  onChange={(event) => update({ buttonTextAr: event.target.value })}
                  className="arabic text-right"
                  dir="rtl"
                />
              </Field>
            </div>
            <Field
              label="Button destination"
              htmlFor="about-button-link"
              error={validateLink(about.buttonLink) || undefined}
              hint="Use an internal path such as /menu, or a full https:// URL."
            >
              <Input
                id="about-button-link"
                value={about.buttonLink}
                onChange={(event) => update({ buttonLink: event.target.value })}
                placeholder="/menu"
              />
            </Field>
            <AdminNote>
              The About section is a standalone homepage section. Deactivate it from the homepage manager to hide it
              without deleting the content.
            </AdminNote>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit xl:sticky xl:top-24">
        <CardHeader>
          <CardTitle className="text-lg">Live preview</CardTitle>
          <CardDescription>Uses your current draft values.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-border bg-background">
            {about.image ? (
              <img src={about.image} alt="About preview" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center bg-surface text-xs text-muted">
                Add an image
              </div>
            )}
            <div className="p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-primary">{about.kickerEn}</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold leading-tight">{about.headingEn}</h3>
              <p className="arabic mt-1 text-right text-sm font-semibold text-muted">{about.headingAr}</p>
              <p className="mt-2 line-clamp-3 text-[11px] leading-5 text-muted">{about.descriptionEn}</p>
              <span className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-primary px-3 text-[10px] font-semibold text-white">
                {about.buttonTextEn}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
