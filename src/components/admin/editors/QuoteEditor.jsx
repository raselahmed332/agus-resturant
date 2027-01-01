import { Quote } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Textarea } from '../../ui/input'
import { ImageField } from '../../ui/image-field'

export function QuoteEditor({ section }) {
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
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Quote className="h-4 w-4 text-primary" />
            Editorial quote
          </CardTitle>
          <CardDescription>A large pull quote with attribution and an optional image.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="English quote" htmlFor="quote-en">
            <Textarea id="quote-en"
              rows={4}
              value={data.quoteEn || ''}
              onChange={(event) => update({ quoteEn: event.target.value })}
            />
          </Field>
          <Field label="Arabic quote" htmlFor="quote-ar">
            <Textarea id="quote-ar"
              rows={4}
              value={data.quoteAr || ''}
              onChange={(event) => update({ quoteAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
          <Field label="Attribution" htmlFor="quote-author">
            <Input id="quote-author" value={data.author || ''} onChange={(event) => update({ author: event.target.value })} />
          </Field>
          <ImageField
            label="Optional image"
            value={data.image || ''}
            onChange={(value) => update({ image: value })}
            aspect="aspect-[16/9]"
          />
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-lg">Live preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-border bg-background p-5 text-center">
            <Quote className="mx-auto h-5 w-5 text-primary/40" />
            <p className="mt-3 font-display text-lg font-medium leading-snug">
              “{data.quoteEn || 'Your quote appears here.'}”
            </p>
            {data.quoteAr ? (
              <p className="arabic mt-2 text-right text-sm leading-6 text-muted">«{data.quoteAr}»</p>
            ) : null}
            <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-primary">
              {data.author || 'Attribution'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
