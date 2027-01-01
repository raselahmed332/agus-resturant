import { useConfirm } from '../../ui/confirm'
import { ADMIN_PAGES } from '../../../lib/pageDrafts'

export function compactOrders(list) {
  return list.map((item, index) => ({ ...item, order: index + 1 }))
}

export function moveInArray(list, id, direction) {
  const index = list.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= list.length) return list
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

export function reorderById(list, id, direction) {
  const sorted = [...list].sort((a, b) => (a.order || 0) - (b.order || 0))
  const index = sorted.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= sorted.length) return list
  const next = [...sorted]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return compactOrders(next)
}

export function moveSectionTo(draft, sectionId, targetId) {
  const sorted = [...draft.homepageSections].sort((a, b) => a.order - b.order)
  const from = sorted.findIndex((item) => item.id === sectionId)
  const to = sorted.findIndex((item) => item.id === targetId)
  if (from < 0 || to < 0 || from === to) return
  const [item] = sorted.splice(from, 1)
  sorted.splice(to, 0, item)
  draft.homepageSections = compactOrders(sorted)
}

export function moveSectionBy(draft, sectionId, direction) {
  draft.homepageSections = reorderById(draft.homepageSections, sectionId, direction)
}

export function setGlobalLogo(draft, value) {
  draft.settings.logo = value
  draft.header.logo = value
  draft.footer.logo = value
}

export function updateSlideOrder(draft, slideId, direction) {
  draft.hero.slides = reorderById(draft.hero.slides, slideId, direction)
}

export const sectionPreviewAnchors = {
  header: '/?preview=homepage',
  hero: '/?preview=hero',
  signature: '/?preview=homepage#signature',
  about: '/?preview=about#about',
  branches: '/?preview=branches#branches',
  footer: '/?preview=footer#contact',
  cta: '/?preview=homepage',
  quote: '/?preview=homepage',
}

// --- Shared admin helpers ---------------------------------------------------

export const pageName = (pageId) => ADMIN_PAGES.find((page) => page.id === pageId)?.name || pageId

// updateDraft returns every page draft an edit touched. When an edit also
// changed another page's draft (e.g. deleting a dish that was featured in
// Signature Dishes), say so plainly instead of surprising the owner later.
export function toastTouchedPages(toast, touched, expectedPageIds = []) {
  const extra = (touched || []).filter((pageId) => !expectedPageIds.includes(pageId))
  if (!extra.length) return
  toast({
    type: 'info',
    title: `Also updated draft: ${extra.map(pageName).join(', ')}`,
    description: 'That change touched another page too. Publish that page separately when you are ready.',
  })
}

// Inline link validation for admin editors: empty and script/data URLs are
// rejected; internal paths, anchors, https/http, mailto and tel are allowed.
export function validateLink(value) {
  const link = String(value ?? '').trim()
  if (!link) return 'Link is empty. Add a destination such as /menu or https://example.com.'
  if (/^(javascript|data|vbscript):/i.test(link)) return 'That link type is not allowed. Use /menu or a full https:// URL.'
  if (link.startsWith('//')) return 'Use a full https:// URL, not a // link.'
  if (link.startsWith('/') || link.startsWith('#')) return ''
  if (/^(https?:\/\/|mailto:|tel:)/i.test(link)) return ''
  return 'Use an internal path such as /menu, or a full https:// URL.'
}

// For URL fields that may legitimately be empty (social profiles, maps):
// empty is fine, dangerous schemes are not.
export function validateOptionalUrl(value) {
  if (!String(value ?? '').trim()) return ''
  return validateLink(value)
}

// Dialog close guard: backdrop tap / Escape / Cancel asks before throwing
// away unsaved form input instead of silently losing it.
export function useDirtyDialogClose(onOpenChange, isDirty) {
  const confirm = useConfirm()
  return async (open) => {
    if (open || !isDirty) {
      onOpenChange(open)
      return
    }
    const ok = await confirm({
      title: 'Discard your unsaved changes?',
      description: 'You changed this form but have not saved it. Closing now will lose those changes.',
      confirmLabel: 'Discard changes',
      cancelLabel: 'Keep editing',
      destructive: true,
    })
    if (ok) onOpenChange(false)
  }
}


// Canonical editor page for each section type. Sections whose content is
// owned by another page (hero/about/branches/footer) link out to that page
// from the Homepage manager instead of opening a duplicate editor.
export const SECTION_CANONICAL_HREF = {
  hero: '/admin/hero',
  about: '/admin/about',
  branches: '/admin/branches',
  footer: '/admin/footer',
}
