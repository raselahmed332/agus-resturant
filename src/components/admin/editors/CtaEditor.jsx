import { Megaphone } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Textarea } from '../../ui/input'
import { ImageField } from '../../ui/image-field'
import { AdminNote } from '../common'
import { validateLink } from './editorUtils'

export function CtaEditor({ section }) {
  const { updateDraft } = useStore()
  const data = section.data || {}

  const update = (patch) => {
    updateDraft(
      (draft) => {
        const target = draft.homepageSections.find((item) => item.id === section.id)
        if (target) target.data = { ...(target.data || {}), ...patch }
      },
      { type: 'homepage', label: section.title },
    )
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_460px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Megaphone className="h-4 w-4 text-primary" />
            Call-to-action content
          </CardTitle>
          <CardDescription>Promotional banner with bilingual copy and a single action.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageField
            label="Background image"
            value={data.image || ''}
            onChange={(value) => update({ image: value })}
            aspect="aspect-[16/7]"
            hint="The image is displayed behind a dark overlay. Use a wide photograph."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English kicker">
              <Input value={data.kickerEn || ''} onChange={(event) => update({ kickerEn: event.target.value })} />
            </Field>
            <Field label="Arabic kicker">
              <Input
                value={data.kickerAr || ''}
                onChange={(event) => update({ kickerAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <Field label="English heading">
            <Input value={data.headingEn || ''} onChange={(event) => update({ headingEn: event.target.value })} />
          </Field>
          <Field label="Arabic heading">
            <Input
              value={data.headingAr || ''}
              onChange={(event) => update({ headingAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
          <Field label="English description">
            <Textarea
              rows={3}
              value={data.descriptionEn || ''}
              onChange={(event) => update({ descriptionEn: event.target.value })}
            />
          </Field>
          <Field label="Arabic description">
            <Textarea
              rows={3}
              value={data.descriptionAr || ''}
              onChange={(event) => update({ descriptionAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English button text">
              <Input
                value={data.buttonTextEn || ''}
                onChange={(event) => update({ buttonTextEn: event.target.value })}
              />
            </Field>
            <Field label="Arabic button text">
              <Input
                value={data.buttonTextAr || ''}
                onChange={(event) => update({ buttonTextAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <Field
            label="Button destination"
            htmlFor="cta-button-link"
            error={validateLink(data.buttonLink || '') || undefined}
            hint="Use an internal path such as /menu, or a full https:// URL."
          >
            <Input
              id="cta-button-link"
              value={data.buttonLink || ''}
              onChange={(event) => update({ buttonLink: event.target.value })}
              placeholder="/menu"
            />
          </Field>
          <AdminNote>Only this section uses this content. Add another CTA section for a separate promotion.</AdminNote>
        </CardContent>
      </Card>

      <Card className="h-fit xl:sticky xl:top-24">
        <CardHeader>
          <CardTitle className="text-lg">Live preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-hidden rounded-xl bg-[#171313] p-5 text-white">
            {data.image ? (
              <img src={data.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 to-transparent" />
            <div className="relative">
              <p className="text-[8px] font-semibold uppercase tracking-[0.24em] text-[#E52B48]">
                {data.kickerEn || 'Kicker'}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold leading-tight">
                {data.headingEn || 'Heading'}
              </h3>
              <p className="arabic mt-1 text-right text-sm text-white/75">{data.headingAr}</p>
              <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-white/60">{data.descriptionEn}</p>
              <span className="mt-3 inline-flex h-7 items-center rounded-lg bg-primary px-2.5 text-[9px] font-semibold">
                {data.buttonTextEn || 'Button'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
