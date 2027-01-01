import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CircleCheckBig,
  CircleOff,
  Clock3,
  FolderTree,
  GalleryHorizontal,
  LayoutTemplate,
  MapPin,
  Plus,
  UtensilsCrossed,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { useToast } from '../../components/ui/toast'
import { Card } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { formatDateTime, timeAgo } from '../../lib/utils'
import { PublishConfirmDialog } from '../../components/admin/common'
import { useMediaQuery } from '../../lib/useMediaQuery'

const activityIcons = {
  food: UtensilsCrossed,
  category: FolderTree,
  homepage: LayoutTemplate,
  branch: MapPin,
  settings: LayoutTemplate,
  hero: GalleryHorizontal,
}

export function AdminDashboardPage() {
  const { working, meta, session, publish, pageStatuses, publishHistory } = useStore()
  const { toast } = useToast()
  const isMobileChart = useMediaQuery('(max-width: 639px)')
  const [publishing, setPublishing] = useState(null)
  usePageMeta('Admin Dashboard — AGUS Restaurant')

  const stats = useMemo(() => {
    const foods = working.foods || []
    return {
      categories: working.categories.length,
      foods: foods.length,
      available: foods.filter((food) => food.available).length,
      unavailable: foods.filter((food) => !food.available).length,
      branches: working.branchesList.length,
      activeSections: working.homepageSections.filter((section) => section.active).length,
    }
  }, [working])

  const categoryData = useMemo(
    () =>
      [...working.categories]
        .sort((a, b) => a.order - b.order)
        .map((category) => ({
          name: category.nameEn.replace(' & Rolls', '').replace(' & Noodles', '').replace(' & Salads', '').replace(' & Drinks', ''),
          dishes: working.foods.filter((food) => food.categoryId === category.id).length,
        })),
    [working],
  )

  const availabilityData = useMemo(
    () => [
      { name: 'Available', value: stats.available, color: '#B5122B' },
      { name: 'Unavailable', value: stats.unavailable, color: '#D9C7C9' },
    ],
    [stats.available, stats.unavailable],
  )

  const cards = [
    { label: 'Menu Categories', value: stats.categories, icon: FolderTree, href: '/admin/menu?tab=categories' },
    { label: 'Food Items', value: stats.foods, icon: UtensilsCrossed, href: '/admin/menu?tab=foods' },
    { label: 'Available Items', value: stats.available, icon: CircleCheckBig, href: '/admin/menu?tab=foods' },
    { label: 'Unavailable Items', value: stats.unavailable, icon: CircleOff, href: '/admin/menu?tab=foods' },
    { label: 'Branches', value: stats.branches, icon: MapPin, href: '/admin/branches' },
    { label: 'Active Homepage Sections', value: stats.activeSections, icon: LayoutTemplate, href: '/admin/homepage' },
  ]

  const quickActions = [
    { label: 'Add New Food Item', description: 'Create a dish in the shared menu', href: '/admin/menu?tab=foods&new=1', icon: UtensilsCrossed },
    { label: 'Add Menu Category', description: 'Organise the digital menu', href: '/admin/menu?tab=categories&new=1', icon: FolderTree },
    { label: 'Add Hero Slide', description: 'Extend the homepage slider', href: '/admin/hero?new=1', icon: GalleryHorizontal },
    { label: 'Add Branch', description: 'Add a map and contact card', href: '/admin/branches?new=1', icon: MapPin },
    { label: 'Manage Homepage', description: 'Reorder and edit sections', href: '/admin/homepage', icon: LayoutTemplate },
    { label: 'Packages & Promotions', description: 'Package builder, schedules and highlights', href: '/admin/packages', icon: UtensilsCrossed },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Overview</p>
          <h2 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">
            Welcome back, {String(session?.name || 'Admin').split(' ')[0]}
          </h2>
          <p className="mt-2 text-sm text-muted">
            A live overview of the demo website content stored in this browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            View website
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold">Draft &amp; Publish Overview</h3>
            <p className="text-xs text-muted">
              Each page publishes independently. Publishing one page never publishes another page&apos;s draft.
            </p>
          </div>
          <Badge variant="default">{pageStatuses.filter((item) => item.pending).length} pending</Badge>
        </div>
        <div className="mt-4 space-y-2.5 sm:hidden">
          {pageStatuses.map((status) => (
            <div key={status.pageId} className="rounded-xl border border-border bg-surface p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Link to={status.href} className="inline-flex min-h-10 items-center font-semibold text-foreground">
                  {status.name}
                </Link>
                <span className={status.pending ? 'inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400' : 'inline-flex items-center gap-1.5 text-muted'}>
                  <span aria-hidden="true" className={status.pending ? 'h-2 w-2 rounded-full bg-amber-500' : 'h-2 w-2 rounded-full bg-emerald-500'} />
                  {status.draftStatus}
                </span>
              </div>
              <p className="text-xs leading-5 text-muted">
                {status.publishedStatus}
                {status.changes.length ? ` · ${status.changes.join('; ')}` : ''}
              </p>
              <p className="text-xs text-muted">
                Saved {status.lastSaved ? timeAgo(status.lastSaved) : '—'} · Published {status.lastPublished ? timeAgo(status.lastPublished) : '—'}
              </p>
              <Button size="sm" className="mt-2 min-h-10 w-full" disabled={!status.pending} onClick={() => setPublishing(status)}>
                Publish {status.name}
              </Button>
            </div>
          ))}
        </div>
        <div className="mt-4 hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted">
                <th className="py-2 pr-3 font-semibold">Page</th>
                <th className="py-2 pr-3 font-semibold">Draft status</th>
                <th className="py-2 pr-3 font-semibold">Published status</th>
                <th className="py-2 pr-3 font-semibold">Pending changes</th>
                <th className="py-2 pr-3 font-semibold">Last saved</th>
                <th className="py-2 pr-3 font-semibold">Last published</th>
                <th className="py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {pageStatuses.map((status) => (
                <tr key={status.pageId} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pr-3">
                    <Link to={status.href} className="font-semibold text-foreground hover:text-primary">
                      {status.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className={status.pending ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-muted'}>
                      {status.draftStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{status.publishedStatus}</td>
                  <td className="max-w-[220px] py-2.5 pr-3 text-muted">
                    {status.changes.length ? status.changes.join('; ') : '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{status.lastSaved ? timeAgo(status.lastSaved) : '—'}</td>
                  <td className="py-2.5 pr-3 text-muted">{status.lastPublished ? timeAgo(status.lastPublished) : '—'}</td>
                  <td className="py-2.5">
                    <Button size="sm" className="min-h-10" disabled={!status.pending} onClick={() => setPublishing(status)}>
                      Publish
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <h3 className="font-display text-lg font-semibold">Publishing History</h3>
        <p className="text-xs text-muted">Page, time, changes and published version for every publish.</p>
        {publishHistory.length ? (
          <ul className="mt-4 space-y-2.5">
            {publishHistory.slice(0, 10).map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-surface px-3.5 py-2.5 text-xs">
                <span>
                  <span className="font-semibold text-foreground">{entry.pageName}</span>
                  <span className="text-muted"> · v{entry.previousVersion} → v{entry.version}</span>
                  {entry.changes?.length ? <span className="block text-muted">{entry.changes.join('; ')}</span> : null}
                </span>
                <span className="text-muted">{formatDateTime(entry.at).full}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
            Nothing published yet in this browser.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.href}
            className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <card.icon className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted/40 transition group-hover:text-primary" />
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-foreground">{card.value}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Quick Actions</h3>
              <p className="text-xs text-muted">Common content management tasks</p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                to={action.href}
                className="group flex min-h-10 items-start gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 transition hover:border-primary/30 hover:bg-card"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
                  <action.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground">{action.label}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-muted">{action.description}</p>
                </div>
                <Plus className="mt-1 h-3.5 w-3.5 text-muted/40 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </Card>

      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">Dishes by Category</h3>
              <p className="text-xs text-muted">Based on the current menu data</p>
            </div>
            <Badge variant="default">Demo data</Badge>
          </div>
          <div
            className="mt-5 w-full"
            style={{ height: isMobileChart ? Math.max(260, categoryData.length * 38) : 260 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout={isMobileChart ? 'vertical' : 'horizontal'}
                margin={isMobileChart ? { top: 4, right: 16, left: 4, bottom: 4 } : { top: 10, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={isMobileChart}
                  horizontal={!isMobileChart}
                />
                {isMobileChart ? (
                  <>
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={104}
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                  </>
                ) : (
                  <>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: 'var(--muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                  </>
                )}
                <Tooltip
                  cursor={{ fill: 'var(--primary-soft)' }}
                  contentStyle={{
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: 'var(--text)',
                  }}
                />
                <Bar dataKey="dishes" fill="var(--primary)" radius={isMobileChart ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={isMobileChart ? 22 : 38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div>
            <h3 className="font-display text-lg font-semibold">Availability</h3>
            <p className="text-xs text-muted">Published menu availability</p>
          </div>
          <div className="relative mt-2 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={availabilityData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {availabilityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: 'var(--text)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl font-semibold">{stats.foods}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted">Total dishes</span>
            </div>
          </div>
          <div className="mt-1 flex justify-center gap-5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {stats.available} available
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="h-2 w-2 rounded-full bg-[#D9C7C9]" />
              {stats.unavailable} unavailable
            </span>
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Recent Updates</h3>
              <p className="text-xs text-muted">Latest content activity</p>
            </div>
            <Clock3 className="h-4 w-4 text-muted" />
          </div>
          <ul className="mt-4 space-y-3">
            {meta.activity.slice(0, 6).map((item) => {
              const Icon = activityIcons[item.type] || LayoutTemplate
              return (
                <li key={item.id} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">{item.label}</p>
                    <p className="text-[10px] capitalize text-muted">
                      {item.action} · {timeAgo(item.at)}
                    </p>
                  </div>
                </li>
              )
            })}
            {meta.activity.length === 0 ? (
              <li className="rounded-lg bg-surface px-3 py-6 text-center text-xs text-muted">
                No recent updates yet.
              </li>
            ) : null}
          </ul>
        </Card>
      </div>

      <PublishConfirmDialog
        status={publishing}
        open={Boolean(publishing)}
        onClose={() => setPublishing(null)}
        onConfirm={() => {
          const entry = publishing ? publish(publishing.pageId) : null
          setPublishing(null)
          if (entry) {
            toast({
              type: 'success',
              title: `${entry.pageName} published`,
              description: 'Only this page was published. Other page drafts are untouched.',
            })
          }
        }}
      />
      <p className="mt-6 rounded-xl border border-border bg-card px-4 py-3 text-[11px] leading-5 text-muted">
        These figures are calculated from the demo content in this project. They are not real business analytics.
      </p>
    </div>
  )
}
