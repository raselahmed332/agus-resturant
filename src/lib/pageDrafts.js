// Page-wise Draft & Publish (Fixing List #1).
// Every manageable admin page owns an independent slice of the content.
// A draft is stored per page; publishing a page copies ONLY that page's
// slice into the published content and never touches another page's draft.

export const ADMIN_PAGES = [
  { id: 'homepage', name: 'Homepage', keys: ['homepageSections', 'header', 'signature'], href: '/admin/homepage' },
  { id: 'hero', name: 'Hero Slider', keys: ['hero'], href: '/admin/hero' },
  { id: 'menu', name: 'Digital Menu', keys: ['categories', 'foods'], href: '/admin/menu' },
  { id: 'packages', name: 'Packages & Promotions', keys: ['packages', 'menuSections'], href: '/admin/packages' },
  { id: 'branches', name: 'Branches', keys: ['branches', 'branchesList'], href: '/admin/branches' },
  { id: 'about', name: 'About AGUS', keys: ['about'], href: '/admin/about' },
  { id: 'footer', name: 'Footer', keys: ['footer'], href: '/admin/footer' },
  { id: 'settings', name: 'Website Settings', keys: ['settings'], href: '/admin/settings' },
]

export const PAGE_IDS = ADMIN_PAGES.map((page) => page.id)

export function pageDef(pageId) {
  return ADMIN_PAGES.find((page) => page.id === pageId) || null
}

// Which page owns a top-level content key (used to route edits to drafts).
export function pageForKey(key) {
  return ADMIN_PAGES.find((page) => page.keys.includes(key))?.id || null
}

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)))

export function extractSlice(content, pageId) {
  const def = pageDef(pageId)
  if (!def || !content) return {}
  const slice = {}
  def.keys.forEach((key) => {
    slice[key] = clone(content[key])
  })
  return slice
}

export function applySlice(content, pageId, slice) {
  const def = pageDef(pageId)
  if (!def || !slice) return content
  const next = { ...content }
  def.keys.forEach((key) => {
    if (key in slice) next[key] = clone(slice[key])
  })
  return next
}

// Admin "working" view: published content overlaid with every page draft.
export function composeWorking(published, pageDrafts = {}) {
  let working = published
  PAGE_IDS.forEach((pageId) => {
    if (pageDrafts[pageId]) working = applySlice(working, pageId, pageDrafts[pageId])
  })
  return working
}

export function slicesEqual(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
}

export function pageHasPending(published, pageDrafts, pageId) {
  const draft = pageDrafts?.[pageId]
  if (!draft) return false
  return !slicesEqual(draft, extractSlice(published, pageId))
}

// Human-readable summary of what changed inside a slice, for the dashboard
// overview and publishing history.
const FRIENDLY_KEYS = {
  homepageSections: 'Homepage sections', header: 'Header', signature: 'Signature dishes',
  hero: 'Hero slider', categories: 'Menu categories', foods: 'Dishes',
  packages: 'Packages & offers', menuSections: 'Menu sections', branches: 'Branch details',
  branchesList: 'Branch list', about: 'About AGUS', footer: 'Footer', settings: 'Website settings',
}
export const friendlyKey = (key) => FRIENDLY_KEYS[key] || key

export function describeSliceChanges(publishedSlice, draftSlice) {
  if (!draftSlice) return []
  const changes = []
  Object.keys(draftSlice).forEach((key) => {
    const before = publishedSlice?.[key]
    const after = draftSlice[key]
    if (slicesEqual(before, after)) return
    if (Array.isArray(before) && Array.isArray(after)) {
      const beforeIds = new Map(before.map((item) => [item?.id, item]))
      const afterIds = new Map(after.map((item) => [item?.id, item]))
      const added = after.filter((item) => item?.id && !beforeIds.has(item.id)).length
      const removed = before.filter((item) => item?.id && !afterIds.has(item.id)).length
      const edited = after.filter(
        (item) => item?.id && beforeIds.has(item.id) && !slicesEqual(beforeIds.get(item.id), item),
      ).length
      const parts = []
      if (added) parts.push(`${added} added`)
      if (edited) parts.push(`${edited} edited`)
      if (removed) parts.push(`${removed} removed`)
      if (!parts.length) parts.push('reordered')
      changes.push(`${friendlyKey(key)}: ${parts.join(', ')}`)
    } else {
      changes.push(`${friendlyKey(key)} updated`)
    }
  })
  return changes
}

// Pure publish: returns the next published content, the remaining drafts
// (other pages untouched; drafts that now match published are cleared),
// and a history entry. Publishing one page can never publish another.
export function publishPage({ published, pageDrafts = {}, pageMeta = {}, history = [] }, pageId, now = Date.now()) {
  const def = pageDef(pageId)
  if (!def) return null
  const draftSlice = pageDrafts[pageId]
  if (!draftSlice || !pageHasPending(published, pageDrafts, pageId)) return null

  const previousSlice = extractSlice(published, pageId)
  const nextPublished = applySlice(published, pageId, draftSlice)
  const changes = describeSliceChanges(previousSlice, draftSlice)
  const version = (pageMeta[pageId]?.version || 0) + 1

  const nextDrafts = { ...pageDrafts }
  delete nextDrafts[pageId]
  // Any other page draft that now equals published content is no longer pending.
  PAGE_IDS.forEach((id) => {
    if (nextDrafts[id] && slicesEqual(nextDrafts[id], extractSlice(nextPublished, id))) {
      delete nextDrafts[id]
    }
  })

  const nextMeta = {
    ...pageMeta,
    [pageId]: { ...(pageMeta[pageId] || {}), lastPublished: now, version },
  }
  const entry = {
    id: `pub_${pageId}_${now}`,
    pageId,
    pageName: def.name,
    at: now,
    version,
    previousVersion: version - 1,
    changes,
  }
  return {
    published: nextPublished,
    pageDrafts: nextDrafts,
    pageMeta: nextMeta,
    history: [entry, ...history].slice(0, 100),
    entry,
  }
}

// Route an edit (previous working content -> next working content) into the
// owning page drafts. Only pages whose keys actually changed get a draft.
export function routeEditToDrafts({ published, pageDrafts = {} }, previousWorking, nextWorking, now = Date.now()) {
  const nextDrafts = { ...pageDrafts }
  const touched = []
  ADMIN_PAGES.forEach((page) => {
    const changed = page.keys.some((key) => !slicesEqual(previousWorking?.[key], nextWorking?.[key]))
    if (!changed) return
    touched.push(page.id)
    const slice = extractSlice(nextWorking, page.id)
    if (slicesEqual(slice, extractSlice(published, page.id))) {
      delete nextDrafts[page.id]
    } else {
      nextDrafts[page.id] = slice
    }
  })
  return { pageDrafts: nextDrafts, touched, savedAt: now }
}

export function pageStatus(published, pageDrafts, pageMeta, pageId) {
  const def = pageDef(pageId)
  const pending = pageHasPending(published, pageDrafts, pageId)
  const meta = pageMeta?.[pageId] || {}
  return {
    pageId,
    name: def?.name || pageId,
    href: def?.href || '/admin',
    draftStatus: pending ? 'Draft pending' : 'No draft',
    publishedStatus: meta.lastPublished ? `Published v${meta.version || 1}` : 'Published (seed)',
    pending,
    changes: pending
      ? describeSliceChanges(extractSlice(published, pageId), pageDrafts[pageId])
      : [],
    lastSaved: meta.lastSaved || null,
    lastPublished: meta.lastPublished || null,
    version: meta.version || 0,
  }
}

// Which admin page owns a homepage section type (for correct PublishBar).
export const SECTION_OWNER_PAGE = {
  hero: 'hero', signature: 'homepage', about: 'about', branches: 'branches',
  footer: 'footer', header: 'homepage', quote: 'homepage', cta: 'homepage',
}
export function ownerPageForSection(type) {
  return SECTION_OWNER_PAGE[type] || 'homepage'
}
