import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  CircleCheckBig,
  FolderTree,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { AdminNote, AdminPageHeader, PublishBar } from '../../components/admin/common'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Dialog } from '../../components/ui/dialog'
import { Field, Input, Select, Textarea } from '../../components/ui/input'
import { Switch } from '../../components/ui/switch'
import { Badge } from '../../components/ui/badge'
import { Tabs, TabPanel } from '../../components/ui/tabs'
import { ImageField } from '../../components/ui/image-field'
import { FoodImage } from '../../components/ui/food-image'
import { EmptyState } from '../../components/ui/empty-state'
import { useToast } from '../../components/ui/toast'
import { useConfirm } from '../../components/ui/confirm'
import { moveInArray, toastTouchedPages, useDirtyDialogClose } from '../../components/admin/editors/editorUtils'
import { formatSAR, uid } from '../../lib/utils'

const emptyCategory = { id: '', nameEn: '', nameAr: '', active: true, order: 1 }

const emptyFood = {
  id: '',
  categoryId: '',
  nameEn: '',
  nameAr: '',
  descEn: '',
  descAr: '',
  price: '',
  calories: '',
  image: '',
  available: true,
  active: true,
  order: 1,
}

export function MenuManagerPage() {
  const { working, updateDraft } = useStore()
  const { toast } = useToast()
  const confirm = useConfirm()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [categoryDialog, setCategoryDialog] = useState({ open: false, editing: null })
  const [foodDialog, setFoodDialog] = useState({ open: false, editing: null })
  usePageMeta('Digital Menu — AGUS Admin')

  const tab = searchParams.get('tab') === 'categories' ? 'categories' : 'foods'

  const categories = useMemo(
    () => [...working.categories].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [working.categories],
  )
  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.nameEn])),
    [categories],
  )
  const categoryOrder = useMemo(
    () => new Map(categories.map((category, index) => [category.id, index])),
    [categories],
  )

  const foods = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return [...working.foods]
      .filter((food) => (categoryFilter === 'all' ? true : food.categoryId === categoryFilter))
      .filter((food) =>
        needle
          ? [food.nameEn, food.nameAr, food.descEn, food.descAr]
              .filter(Boolean)
              .some((value) => String(value).toLowerCase().includes(needle))
          : true,
      )
      .sort(
        (a, b) =>
          (categoryOrder.get(a.categoryId) ?? 99) - (categoryOrder.get(b.categoryId) ?? 99) ||
          (a.order || 0) - (b.order || 0),
      )
  }, [working.foods, search, categoryFilter, categoryOrder])

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    if (tab === 'categories') setCategoryDialog({ open: true, editing: null })
    else setFoodDialog({ open: true, editing: null })
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
    // Consume the query flag once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const switchTab = (value) => {
    setSearchParams({ tab: value })
    setSearch('')
    setCategoryFilter('all')
  }

  const saveCategory = (form) => {
    const isNew = !form.id
    updateDraft(
      (draft) => {
        if (isNew) {
          draft.categories = [
            ...draft.categories,
            { ...form, id: uid('cat'), order: draft.categories.length + 1, active: form.active !== false },
          ]
        } else {
          draft.categories = draft.categories.map((category) =>
            category.id === form.id ? { ...category, ...form } : category,
          )
        }
      },
      {
        type: 'category',
        label: form.nameEn || 'Menu category',
        action: isNew ? 'added' : 'updated',
      },
    )
    setCategoryDialog({ open: false, editing: null })
    toast({
      type: 'success',
      title: isNew ? 'Category added to draft' : 'Category updated in draft',
      description: 'Publish your changes to update the digital menu.',
    })
  }

  const removeCategory = async (category) => {
    const count = working.foods.filter((food) => food.categoryId === category.id).length
    const ok = await confirm({
      title: `Delete “${category.nameEn}”?`,
      description:
        count > 0
          ? `This category contains ${count} ${count === 1 ? 'dish' : 'dishes'}. Deleting it also removes those dishes from the menu draft. Confirmed customer orders are not affected.`
          : 'This removes the category from the digital menu draft.',
      confirmLabel: 'Delete category',
    })
    if (!ok) return
    const removedIds = new Set(
      working.foods.filter((food) => food.categoryId === category.id).map((food) => food.id),
    )
    const touched = updateDraft(
      (draft) => {
        draft.categories = draft.categories.filter((item) => item.id !== category.id)
        draft.foods = draft.foods.filter((food) => food.categoryId !== category.id)
        draft.signature.foodIds = (draft.signature.foodIds || []).filter((id) => !removedIds.has(id))
      },
      { type: 'category', label: category.nameEn, action: 'deleted' },
    )
    toast({ type: 'success', title: 'Category deleted', description: 'Publish to update the website.' })
    toastTouchedPages(toast, touched, ['menu'])
  }

  const moveCategory = (category, direction) => {
    updateDraft(
      (draft) => {
        const sorted = [...draft.categories].sort((a, b) => (a.order || 0) - (b.order || 0))
        draft.categories = moveInArray(sorted, category.id, direction).map((item, index) => ({
          ...item,
          order: index + 1,
        }))
      },
      { type: 'category', label: 'Menu category order' },
    )
  }

  const toggleCategoryActive = (category, value) => {
    updateDraft(
      (draft) => {
        draft.categories = draft.categories.map((item) =>
          item.id === category.id ? { ...item, active: value } : item,
        )
      },
      { type: 'category', label: category.nameEn, action: value ? 'activated' : 'deactivated' },
    )
  }

  const saveFood = (form) => {
    const isNew = !form.id
    updateDraft(
      (draft) => {
        if (isNew) {
          const siblings = draft.foods.filter((food) => food.categoryId === form.categoryId)
          draft.foods = [
            ...draft.foods,
            {
              ...form,
              id: uid('food'),
              price: Number(form.price) || 0,
              calories:
                form.calories === '' || form.calories === null || form.calories === undefined
                  ? null
                  : Number(form.calories) || 0,
              order: siblings.length + 1,
              available: form.available !== false,
              active: form.active !== false,
            },
          ]
        } else {
          draft.foods = draft.foods.map((food) =>
            food.id === form.id
              ? {
                  ...food,
                  ...form,
                  price: Number(form.price) || 0,
                  calories:
                    form.calories === '' || form.calories === null || form.calories === undefined
                      ? null
                      : Number(form.calories) || 0,
                  available: form.available !== false,
                  active: form.active !== false,
                }
              : food,
          )
        }
      },
      {
        type: 'food',
        label: form.nameEn || 'Menu dish',
        action: isNew ? 'added' : 'updated',
      },
    )
    setFoodDialog({ open: false, editing: null })
    toast({
      type: 'success',
      title: isNew ? 'Dish added to draft' : 'Dish updated in draft',
      description: 'Publish your changes to update the digital menu and homepage.',
    })
  }

  const removeFood = async (food) => {
    const ok = await confirm({
      title: `Delete “${food.nameEn}”?`,
      description:
        'This removes the dish from the digital menu draft and from the Signature Dishes section if featured. Confirmed customer orders are not affected.',
      confirmLabel: 'Delete dish',
    })
    if (!ok) return
    const touched = updateDraft(
      (draft) => {
        draft.foods = draft.foods.filter((item) => item.id !== food.id)
        draft.signature.foodIds = (draft.signature.foodIds || []).filter((id) => id !== food.id)
      },
      { type: 'food', label: food.nameEn, action: 'deleted' },
    )
    toast({ type: 'success', title: 'Dish deleted', description: 'Publish to update the website.' })
    toastTouchedPages(toast, touched, ['menu'])
  }

  const toggleFood = (food, key, value) => {
    updateDraft(
      (draft) => {
        draft.foods = draft.foods.map((item) => (item.id === food.id ? { ...item, [key]: value } : item))
      },
      {
        type: 'food',
        label: food.nameEn,
        action:
          key === 'available'
            ? value
              ? 'marked available'
              : 'marked unavailable'
            : value
              ? 'activated'
              : 'deactivated',
      },
    )
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Website content"
        title="Digital Menu"
        description="Manage the bilingual menu categories and dishes shared by the digital menu and the Signature Dishes homepage section."
        actions={
          <Button
            onClick={() =>
              tab === 'categories'
                ? setCategoryDialog({ open: true, editing: null })
                : setFoodDialog({ open: true, editing: null })
            }
          >
            <Plus className="h-4 w-4" />
            {tab === 'categories' ? 'Add Category' : 'Add Food Item'}
          </Button>
        }
      />
      <PublishBar pageId="menu" label="menu" previewHref="/menu?preview=menu" />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={[
            { value: 'foods', label: 'Food Items', icon: UtensilsCrossed, count: working.foods.length },
            { value: 'categories', label: 'Categories', icon: FolderTree, count: working.categories.length },
          ]}
          value={tab}
          onChange={switchTab}
          idPrefix="menu-manager"
        />
        <p className="text-[11px] text-muted">
          <CircleCheckBig className="mr-1 inline h-3.5 w-3.5 text-emerald-500" />
          {working.foods.filter((food) => food.available).length} of {working.foods.length} dishes marked available
        </p>
      </div>

      <TabPanel idPrefix="menu-manager" value={tab} activeValue={tab}>
      {tab === 'categories' ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Menu categories</CardTitle>
              <CardDescription>
                Category order controls the sequence in the digital menu. Inactive categories are hidden from
                customers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {categories.map((category, index) => {
                const count = working.foods.filter((food) => food.categoryId === category.id).length
                return (
                  <div
                    key={category.id}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-[11px] font-semibold text-primary">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold">{category.nameEn}</p>
                          <Badge variant={category.active ? 'success' : 'default'}>
                            {category.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <p className="arabic truncate text-right text-xs text-muted sm:text-left" dir="rtl">
                          {category.nameAr}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {count} {count === 1 ? 'dish' : 'dishes'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <Switch
                        checked={category.active}
                        onCheckedChange={(value) => toggleCategoryActive(category, value)}
                        label={`Toggle ${category.nameEn}`}
                      />
                      <span className="mx-1 h-5 w-px bg-border" />
                      <button
                        type="button"
                        aria-label={`Move ${category.nameEn} up`}
                        disabled={index === 0}
                        onClick={() => moveCategory(category, -1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${category.nameEn} down`}
                        disabled={index === categories.length - 1}
                        onClick={() => moveCategory(category, 1)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-card hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategoryDialog({ open: true, editing: category })}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-[11px] font-semibold text-primary transition hover:bg-primary hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${category.nameEn}`}
                        onClick={() => removeCategory(category)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
              {categories.length === 0 ? (
                <EmptyState
                  icon={FolderTree}
                  title="No categories yet"
                  description="Add a menu category before adding dishes."
                  action={
                    <Button onClick={() => setCategoryDialog({ open: true, editing: null })}>
                      <Plus className="h-4 w-4" />
                      Add Category
                    </Button>
                  }
                />
              ) : null}
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg">How categories work</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-6 text-muted">
              <p>
                Categories are shared across the bilingual digital menu. Each category needs an English and an
                Arabic name.
              </p>
              <p>
                Inactive categories keep their dishes in the workspace but hide the category from the customer
                menu.
              </p>
              <p>
                Deleting a category also deletes its dishes from the draft. Confirmed orders keep their frozen
                snapshots and are not changed.
              </p>
              <AdminNote tone="warning">
                This demo menu is sourced from agusrestaurants.com and is for demonstration only. Confirm current
                prices, calories and availability with the restaurant before going live.
              </AdminNote>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by English or Arabic name"
                  className="pl-9 pr-9"
                  aria-label="Search dishes"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <Select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by category"
                className="sm:w-[220px]"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nameEn}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2.5">
              {foods.map((food) => (
                <Card key={food.id}>
                  <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                    <FoodImage
                      src={food.image}
                      alt={food.nameEn}
                      className="h-28 w-full shrink-0 rounded-lg object-cover sm:h-[74px] sm:w-[104px]"
                      iconClassName="h-6 w-6"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{food.nameEn}</p>
                        <Badge variant={food.available ? 'success' : 'warning'}>
                          {food.available ? 'Available' : 'Unavailable'}
                        </Badge>
                        {!food.active ? <Badge variant="default">Hidden</Badge> : null}
                      </div>
                      <p className="arabic truncate text-right text-xs text-muted sm:text-left" dir="rtl">
                        {food.nameAr}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{food.descEn}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                        <span className="font-semibold text-primary">{formatSAR(food.price)}</span>
                        <span>·</span>
                        <span>{categoryNameById.get(food.categoryId) || 'Uncategorised'}</span>
                        {food.calories ? (
                          <>
                            <span>·</span>
                            <span>{food.calories} Cal</span>
                          </>
                        ) : null}
                        <span>·</span>
                        <span>Order {food.order}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2 sm:border-0 sm:pt-0">
                      <label className="flex min-h-10 items-center gap-1.5 text-[10px] font-medium text-muted">
                        Available
                        <Switch
                          checked={food.available}
                          onCheckedChange={(value) => toggleFood(food, 'available', value)}
                          label={`Toggle availability of ${food.nameEn}`}
                        />
                      </label>
                      <label className="flex min-h-10 items-center gap-1.5 text-[10px] font-medium text-muted">
                        Visible
                        <Switch
                          checked={food.active !== false}
                          onCheckedChange={(value) => toggleFood(food, 'active', value)}
                          label={`Toggle visibility of ${food.nameEn}`}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setFoodDialog({ open: true, editing: food })}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 text-[11px] font-semibold text-primary transition hover:bg-primary hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${food.nameEn}`}
                        onClick={() => removeFood(food)}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
              {foods.length === 0 ? (
                <EmptyState
                  icon={UtensilsCrossed}
                  title="No dishes found"
                  description={
                    search || categoryFilter !== 'all'
                      ? 'Try clearing the search or category filter.'
                      : 'Add your first dish to the digital menu.'
                  }
                  action={
                    <Button onClick={() => setFoodDialog({ open: true, editing: null })}>
                      <Plus className="h-4 w-4" />
                      Add Food Item
                    </Button>
                  }
                />
              ) : null}
            </div>
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg">Menu rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-6 text-muted">
              <p>
                <span className="font-semibold text-foreground">Available</span> controls whether guests can add a
                dish to their order. Unavailable dishes stay listed but cannot be ordered.
              </p>
              <p>
                <span className="font-semibold text-foreground">Visible</span> hides the dish completely from the
                customer menu and homepage.
              </p>
              <p>
                Featured dishes in Signature Dishes reference the same dish records, so price and availability stay
                in sync.
              </p>
              <AdminNote>
                All menu changes are saved to the draft. Press Publish to make them live.
              </AdminNote>
            </CardContent>
          </Card>
        </div>
      )}
      </TabPanel>

      <CategoryDialog
        open={categoryDialog.open}
        onOpenChange={(open) => setCategoryDialog({ open, editing: open ? categoryDialog.editing : null })}
        category={categoryDialog.editing}
        onSave={saveCategory}
      />

      <FoodDialog
        open={foodDialog.open}
        onOpenChange={(open) => setFoodDialog({ open, editing: open ? foodDialog.editing : null })}
        food={foodDialog.editing}
        categories={categories}
        onSave={saveFood}
      />
    </div>
  )
}

function CategoryDialog({ open, onOpenChange, category, onSave }) {
  const [form, setForm] = useState(emptyCategory)
  const [errors, setErrors] = useState({})
  const initialRef = useRef('')

  useEffect(() => {
    if (!open) return
    const initial = category ? { ...category } : emptyCategory
    setForm(initial)
    initialRef.current = JSON.stringify(initial)
    setErrors({})
  }, [open, category])

  const guardedClose = useDirtyDialogClose(
    onOpenChange,
    open && JSON.stringify(form) !== initialRef.current,
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const submit = () => {
    const nextErrors = {}
    if (!form.nameEn.trim()) nextErrors.nameEn = 'English name is required.'
    if (!form.nameAr.trim()) nextErrors.nameAr = 'Arabic name is required.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave({ ...form, nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim() })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={guardedClose}
      title={category ? 'Edit category' : 'Add category'}
      description="Categories group dishes in the bilingual digital menu."
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={() => guardedClose(false)}>
            Cancel
          </Button>
          <Button className="min-h-10" onClick={submit}>{category ? 'Save changes' : 'Add category'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="English name" error={errors.nameEn} required htmlFor="category-nameEn">
          <Input id="category-nameEn" value={form.nameEn} onChange={(event) => set({ nameEn: event.target.value })} />
        </Field>
        <Field label="Arabic name" error={errors.nameAr} required>
          <Input
            value={form.nameAr}
            onChange={(event) => set({ nameAr: event.target.value })}
            className="arabic text-right"
            dir="rtl"
          />
        </Field>
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
          <div>
            <p className="text-xs font-semibold">Active category</p>
            <p className="text-[11px] text-muted">Inactive categories are hidden from the customer menu.</p>
          </div>
          <Switch
            checked={form.active !== false}
            onCheckedChange={(value) => set({ active: value })}
            label="Category active"
          />
        </div>
      </div>
    </Dialog>
  )
}

function FoodDialog({ open, onOpenChange, food, categories, onSave }) {
  const [form, setForm] = useState(emptyFood)
  const [errors, setErrors] = useState({})
  const initialRef = useRef('')

  useEffect(() => {
    if (!open) return
    const initial = food
      ? { ...food, price: String(food.price ?? ''), calories: String(food.calories ?? '') }
      : { ...emptyFood, categoryId: categories[0]?.id || '', order: 1 }
    setForm(initial)
    initialRef.current = JSON.stringify(initial)
    setErrors({})
    // Only reset when the dialog opens for a (different) dish.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, food])

  const guardedClose = useDirtyDialogClose(
    onOpenChange,
    open && JSON.stringify(form) !== initialRef.current,
  )

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const submit = () => {
    const nextErrors = {}
    if (!form.nameEn.trim()) nextErrors.nameEn = 'English name is required.'
    if (!form.nameAr.trim()) nextErrors.nameAr = 'Arabic name is required.'
    if (!form.categoryId) nextErrors.categoryId = 'Choose a category.'
    if (form.price === '' || Number.isNaN(Number(form.price)) || Number(form.price) < 0)
      nextErrors.price = 'Enter a valid price.'
    if (
      form.calories !== '' &&
      (Number.isNaN(Number(form.calories)) || Number(form.calories) < 0)
    )
      nextErrors.calories = 'Enter valid calories or leave blank.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave({
      ...form,
      nameEn: form.nameEn.trim(),
      nameAr: form.nameAr.trim(),
      price: Number(form.price),
      calories:
        form.calories === '' || form.calories === null || form.calories === undefined
          ? null
          : Number(form.calories) || 0,
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={guardedClose}
      title={food ? 'Edit dish' : 'Add food item'}
      description="Dishes are bilingual by design: English on the left, Arabic on the right."
      size="lg"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={() => guardedClose(false)}>
            Cancel
          </Button>
          <Button className="min-h-10" onClick={submit}>{food ? 'Save changes' : 'Add dish'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <ImageField
            label="Dish image"
            value={form.image}
            onChange={(value) => set({ image: value })}
            aspect="aspect-[16/8]"
            hint="Optional. Use a landscape food photograph. Images are stored locally in this browser."
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English name" error={errors.nameEn} required htmlFor="food-nameEn">
            <Input id="food-nameEn" value={form.nameEn} onChange={(event) => set({ nameEn: event.target.value })} />
          </Field>
          <Field label="Arabic name" error={errors.nameAr} required>
            <Input
              value={form.nameAr}
              onChange={(event) => set({ nameAr: event.target.value })}
              className="arabic text-right"
              dir="rtl"
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Category" error={errors.categoryId} required>
            <Select value={form.categoryId} onChange={(event) => set({ categoryId: event.target.value })}>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nameEn} — {category.nameAr}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Price (SAR)" error={errors.price} required htmlFor="food-price">
            <Input id="food-price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => set({ price: event.target.value })}
            />
          </Field>
          <Field
            label="Calories (kcal)"
            error={errors.calories}
            hint="Optional. Shown on the customer menu."
          >
            <Input
              type="number"
              min="0"
              step="1"
              value={form.calories}
              onChange={(event) => set({ calories: event.target.value })}
              placeholder="e.g. 185"
            />
          </Field>
        </div>
        <Field label="English description">
          <Textarea rows={3} value={form.descEn} onChange={(event) => set({ descEn: event.target.value })} />
        </Field>
        <Field label="Arabic description">
          <Textarea
            rows={3}
            value={form.descAr}
            onChange={(event) => set({ descAr: event.target.value })}
            className="arabic text-right"
            dir="rtl"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Display order" hint="Lower numbers appear first inside the category.">
            <Input
              type="number"
              min="1"
              value={form.order}
              onChange={(event) => set({ order: Number(event.target.value) || 1 })}
            />
          </Field>
          <div className="space-y-2 pt-1 sm:pt-6">
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
              <span className="text-xs font-medium">Available to order</span>
              <Switch
                checked={form.available !== false}
                onCheckedChange={(value) => set({ available: value })}
                label="Dish available"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
              <span className="text-xs font-medium">Visible on menu</span>
              <Switch
                checked={form.active !== false}
                onCheckedChange={(value) => set({ active: value })}
                label="Dish visible"
              />
            </div>
          </div>
        </div>
        <AdminNote>
          Availability is shown to customers immediately after publishing. Confirmed orders store their own
          snapshot, so editing a dish later never changes an existing order.
        </AdminNote>
      </div>
    </Dialog>
  )
}
