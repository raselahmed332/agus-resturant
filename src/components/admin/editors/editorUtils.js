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
