import { useEffect } from 'react'

/** Canonical production origin + GitHub Pages base path. */
export const SITE_ORIGIN = 'https://raselahmed332.github.io/agus-resturant'

function setMeta(attr, key, value) {
  if (!value) return
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', value)
}

function setCanonical(url) {
  let tag = document.head.querySelector('link[rel="canonical"]')
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', 'canonical')
    document.head.appendChild(tag)
  }
  tag.setAttribute('href', url)
  setMeta('property', 'og:url', url)
}

/**
 * Per-page title/description. Optional third argument:
 * { robots, canonical } — canonical may be a path ('/menu') or full URL.
 */
export function usePageMeta(title, description, options) {
  const robots = options?.robots
  const canonical = options?.canonical
  useEffect(() => {
    if (title) {
      document.title = title
      setMeta('property', 'og:title', title)
      setMeta('name', 'twitter:title', title)
    }
    if (description) {
      setMeta('name', 'description', description)
      setMeta('property', 'og:description', description)
      setMeta('name', 'twitter:description', description)
    }
    if (robots) setMeta('name', 'robots', robots)
    if (canonical) {
      setCanonical(canonical.startsWith('http') ? canonical : `${SITE_ORIGIN}${canonical}`)
    }
  }, [title, description, robots, canonical])
}

/**
 * Route-level SEO policy, applied centrally from App so every route gets a
 * correct canonical + robots value even when the page only sets a title:
 *  - / and /menu are the indexable marketing pages (canonical = self,
 *    query strings like ?category= canonicalise to /menu).
 *  - /package/:id is indexable with a self canonical.
 *  - cart/history/order/admin/unknown are private or utility screens:
 *    noindex, nofollow.
 */
export function useRouteMeta(pathname) {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const isAdmin = path === '/admin' || path.startsWith('/admin/')
    const isPrivate =
      path === '/cart' ||
      path === '/history' ||
      path.startsWith('/history/') ||
      path.startsWith('/order/')
    const isKnownPublic =
      path === '/' || path === '/menu' || path.startsWith('/package/')

    if (isAdmin || isPrivate || !isKnownPublic) {
      setMeta('name', 'robots', 'noindex, nofollow')
    } else {
      setMeta('name', 'robots', 'index, follow')
    }
    // Canonical never carries query/hash; home keeps its trailing slash.
    setCanonical(path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`)
  }, [pathname])
}
