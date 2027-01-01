import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react'
import { useStore } from '../../../store/AppStore'
import { useToast } from '../../ui/toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card'
import { Field, Input, Textarea } from '../../ui/input'
import { Badge } from '../../ui/badge'
import { EmptyState } from '../../ui/empty-state'
import { FoodImage } from '../../ui/food-image'
import { cn, formatSAR } from '../../../lib/utils'
import { moveInArray } from './editorUtils'
import { useConfirm } from '../../ui/confirm'

export function SignatureEditor({ content }) {
  const { updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const signature = content.signature
  const selectedIds = signature.foodIds || []
  const maxItems = Number(signature.maxItems) || 6

  const foodsById = useMemo(() => new Map(content.foods.map((food) => [food.id, food])), [content.foods])
  const selected = selectedIds.map((id) => foodsById.get(id)).filter(Boolean)

  const filteredFoods = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return [...content.foods]
      .filter((food) => (needle ? `${food.nameEn} ${food.nameAr}`.toLowerCase().includes(needle) : true))
      .sort((a, b) => (a.order || 0) - (b.order || 0))
  }, [content.foods, search])

  const update = (patch) => {
    updateDraft(
      (draft) => {
        draft.signature = { ...draft.signature, ...patch }
      },
      { type: 'homepage', label: 'Signature Dishes section' },
    )
  }

  const toggleFood = (food) => {
    const isSelected = selectedIds.includes(food.id)
    if (!isSelected && selectedIds.length >= maxItems) {
      toast({
        type: 'warning',
        title: 'Display limit reached',
        description: `Increase “Items displayed” above ${maxItems} or remove a selected dish first.`,
      })
      return
    }
    update(
      {
        foodIds: isSelected
          ? selectedIds.filter((id) => id !== food.id)
          : [...selectedIds, food.id],
      },
    )
  }

  const removeSelected = async (food) => {
    const ok = await confirm({
      title: `Remove “${food.nameEn}” from Signature Dishes?`,
      description: 'The dish stays in the Digital Menu; it just will not be featured here.',
      confirmLabel: 'Remove dish',
      destructive: true,
    })
    if (ok) update({ foodIds: selectedIds.filter((id) => id !== food.id) })
  }

  const moveSelected = (foodId, direction) => {
    update({ foodIds: moveInArray(selectedIds, foodId, direction) })
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UtensilsCrossed className="h-4 w-4 text-primary" />
            Section copy
          </CardTitle>
          <CardDescription>
            Featured dishes reference the shared Digital Menu — there is no duplicate food database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English kicker">
              <Input value={signature.kickerEn} onChange={(event) => update({ kickerEn: event.target.value })} />
            </Field>
            <Field label="Arabic kicker">
              <Input
                value={signature.kickerAr}
                onChange={(event) => update({ kickerAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English heading">
              <Input value={signature.headingEn} onChange={(event) => update({ headingEn: event.target.value })} />
            </Field>
            <Field label="Arabic heading">
              <Input
                value={signature.headingAr}
                onChange={(event) => update({ headingAr: event.target.value })}
                className="arabic text-right"
                dir="rtl"
              />
            </Field>
          </div>
          <Field label="English description">
            <Textarea
              rows={3}
              value={signature.descriptionEn}
              onChange={(event) => update({ descriptionEn: event.target.value })}
            />
          </Field>
          <Field label="Arabic description">
            <Textarea
              rows={3}
              value={signature.descriptionAr}
              onChange={(event) => update({ descriptionAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-[200px_1fr] sm:items-end">
            <Field label="Items displayed" hint="Between 1 and 9 dishes.">
              <Input
                type="number"
                min={1}
                max={9}
                value={signature.maxItems}
                onChange={(event) =>
                  update({ maxItems: Math.min(9, Math.max(1, Number(event.target.value) || 1)) })
                }
              />
            </Field>
            <p className="pb-3 text-xs text-muted">
              {selectedIds.length} selected · first {Math.min(maxItems, selectedIds.length)} appear on the homepage.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Selected dishes</CardTitle>
            <CardDescription>Reorder to control homepage display order.</CardDescription>
          </CardHeader>
          <CardContent>
            {selected.length === 0 ? (
              <EmptyState
                icon={UtensilsCrossed}
                title="No dishes selected"
                description="Choose dishes from the shared menu on the right."
              />
            ) : (
              <div className="space-y-2">
                {selected.map((food, index) => (
                  <div
                    key={food.id}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5"
                  >
                    <span className="w-5 text-center text-[10px] font-semibold text-muted">{index + 1}</span>
                    <FoodImage
                      src={food.image}
                      alt={food.nameEn}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{food.nameEn}</p>
                      <p className="arabic truncate text-right text-[11px] text-muted">{food.nameAr}</p>
                      <p className="mt-0.5 text-[10px] text-primary">{formatSAR(food.price)}</p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Move ${food.nameEn} up`}
                        disabled={index === 0}
                        onClick={() => moveSelected(food.id, -1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${food.nameEn} down`}
                        disabled={index === selected.length - 1}
                        onClick={() => moveSelected(food.id, 1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${food.nameEn}`}
                        onClick={() => removeSelected(food)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Choose from the Digital Menu</CardTitle>
            <CardDescription>Select up to {maxItems} dishes. Inactive dishes cannot be featured.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search dishes by English or Arabic name"
                className="h-10 pl-9"
                aria-label="Search menu foods"
              />
            </div>
            <div className="max-h-[440px] space-y-1.5 overflow-y-auto pr-1">
              {filteredFoods.map((food) => {
                const checked = selectedIds.includes(food.id)
                return (
                  <button
                    key={food.id}
                    type="button"
                    disabled={!food.active}
                    onClick={() => toggleFood(food)}
                    className={cn(
                      'flex min-h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition',
                      checked
                        ? 'border-primary/40 bg-primary-soft'
                        : 'border-border bg-surface hover:border-primary/25 hover:bg-card',
                      !food.active && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded border',
                        checked ? 'border-primary bg-primary text-white' : 'border-border bg-card',
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <FoodImage
                      src={food.image}
                      alt={food.nameEn}
                      className="h-9 w-9 shrink-0 rounded-md object-cover"
                      iconClassName="h-3.5 w-3.5"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{food.nameEn}</span>
                      <span className="arabic block truncate text-right text-[10px] text-muted">{food.nameAr}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-semibold text-primary">{formatSAR(food.price)}</span>
                      {!food.active ? <Badge variant="default">Inactive</Badge> : null}
                    </span>
                  </button>
                )
              })}
              {filteredFoods.length === 0 ? (
                <p className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">No dishes found.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Homepage preview</CardTitle>
          <CardDescription>First {maxItems} selected dishes, as they would appear.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selected.slice(0, maxItems).map((food) => (
              <div key={food.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                <FoodImage
                  src={food.image}
                  alt={food.nameEn}
                  className="aspect-[4/3] w-full object-cover"
                  iconClassName="h-8 w-8"
                />
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold">{food.nameEn}</p>
                    <p className="arabic text-right text-xs font-semibold">{food.nameAr}</p>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-primary">{formatSAR(food.price)}</p>
                </div>
              </div>
            ))}
            {selected.length === 0 ? (
              <p className="col-span-full rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                Select dishes to preview this section.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
