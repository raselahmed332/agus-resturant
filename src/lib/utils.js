import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

// Assets converted to WebP (logo: SVG, identical artwork). Stored content
// from before the conversion still references the old .jpg/.png paths, so
// exact known legacy paths are rewritten wherever they are resolved.
const LEGACY_ASSET_PATHS = {
  '/images/chef.jpg': '/images/chef.webp',
  '/images/hero-interior.jpg': '/images/hero-interior.webp',
  '/images/hero-ramen.jpg': '/images/hero-ramen.webp',
  '/images/hero-sushi.jpg': '/images/hero-sushi.webp',
  '/images/menu/agus-salad.jpg': '/images/menu/agus-salad.webp',
  '/images/menu/all_you_can_eat.png': '/images/menu/all_you_can_eat.webp',
  '/images/menu/avocado-hoso-maki.jpg': '/images/menu/avocado-hoso-maki.webp',
  '/images/menu/bakmi-goreng.jpg': '/images/menu/bakmi-goreng.webp',
  '/images/menu/banana-singapore.jpg': '/images/menu/banana-singapore.webp',
  '/images/menu/banana-split.png': '/images/menu/banana-split.webp',
  '/images/menu/beef-fillet.jpg': '/images/menu/beef-fillet.webp',
  '/images/menu/beef-lettuce-wraps.jpg': '/images/menu/beef-lettuce-wraps.webp',
  '/images/menu/beef-taco.jpg': '/images/menu/beef-taco.webp',
  '/images/menu/broccoli-beef.jpg': '/images/menu/broccoli-beef.webp',
  '/images/menu/californian-maki.jpg': '/images/menu/californian-maki.webp',
  '/images/menu/cheese-rolls.jpg': '/images/menu/cheese-rolls.webp',
  '/images/menu/chicken-cashew.jpg': '/images/menu/chicken-cashew.webp',
  '/images/menu/chicken-lettuce-wraps.jpg': '/images/menu/chicken-lettuce-wraps.webp',
  '/images/menu/chicken-nuggets.jpg': '/images/menu/chicken-nuggets.webp',
  '/images/menu/chicken-satay.jpg': '/images/menu/chicken-satay.webp',
  '/images/menu/chicken-strips.jpg': '/images/menu/chicken-strips.webp',
  '/images/menu/chicken-taco.jpg': '/images/menu/chicken-taco.webp',
  '/images/menu/chicken-tempura.jpg': '/images/menu/chicken-tempura.webp',
  '/images/menu/chicken-teriyaki-katsu.jpg': '/images/menu/chicken-teriyaki-katsu.webp',
  '/images/menu/clear-noodles-soup.jpg': '/images/menu/clear-noodles-soup.webp',
  '/images/menu/coconut-rice.jpg': '/images/menu/coconut-rice.webp',
  '/images/menu/crab-hoso-maki.png': '/images/menu/crab-hoso-maki.webp',
  '/images/menu/crab-maki.jpg': '/images/menu/crab-maki.webp',
  '/images/menu/crab-sushi.jpg': '/images/menu/crab-sushi.webp',
  '/images/menu/crab-taco.jpg': '/images/menu/crab-taco.webp',
  '/images/menu/crazy-chicken.jpg': '/images/menu/crazy-chicken.webp',
  '/images/menu/crispy-asian-salad.jpg': '/images/menu/crispy-asian-salad.webp',
  '/images/menu/crispy-crazy.jpg': '/images/menu/crispy-crazy.webp',
  '/images/menu/cucumber-hoso-maki.jpg': '/images/menu/cucumber-hoso-maki.webp',
  '/images/menu/dynamite-chicken.jpg': '/images/menu/dynamite-chicken.webp',
  '/images/menu/dynamite-shrimp.jpg': '/images/menu/dynamite-shrimp.webp',
  '/images/menu/edamame.jpg': '/images/menu/edamame.webp',
  '/images/menu/egg-fried-rice.jpg': '/images/menu/egg-fried-rice.webp',
  '/images/menu/french-fries.jpg': '/images/menu/french-fries.webp',
  '/images/menu/gathering_box.png': '/images/menu/gathering_box.webp',
  '/images/menu/green-chicken-curry.jpg': '/images/menu/green-chicken-curry.webp',
  '/images/menu/green-tea-tiramisu.jpg': '/images/menu/green-tea-tiramisu.webp',
  '/images/menu/kani-salad.jpg': '/images/menu/kani-salad.webp',
  '/images/menu/laksa.jpg': '/images/menu/laksa.webp',
  '/images/menu/lamb-ribs.jpg': '/images/menu/lamb-ribs.webp',
  '/images/menu/lunch_with_your_mood.png': '/images/menu/lunch_with_your_mood.webp',
  '/images/menu/mango-hoso-maki.jpg': '/images/menu/mango-hoso-maki.webp',
  '/images/menu/miso-soup.jpg': '/images/menu/miso-soup.webp',
  '/images/menu/molten-cake.jpg': '/images/menu/molten-cake.webp',
  '/images/menu/pad-thai-noodles.jpg': '/images/menu/pad-thai-noodles.webp',
  '/images/menu/plain-noodles.jpg': '/images/menu/plain-noodles.webp',
  '/images/menu/red-beef-curry.jpg': '/images/menu/red-beef-curry.webp',
  '/images/menu/red-chilli-shrimp.jpg': '/images/menu/red-chilli-shrimp.webp',
  '/images/menu/salmon-uromaki.png': '/images/menu/salmon-uromaki.webp',
  '/images/menu/salmon-yaki.jpg': '/images/menu/salmon-yaki.webp',
  '/images/menu/samurai-chicken.jpg': '/images/menu/samurai-chicken.webp',
  '/images/menu/samurai-salmon.jpg': '/images/menu/samurai-salmon.webp',
  '/images/menu/samurai-shrimp.jpg': '/images/menu/samurai-shrimp.webp',
  '/images/menu/samurai-tuna.jpg': '/images/menu/samurai-tuna.webp',
  '/images/menu/shanghai-beef-noodles.jpg': '/images/menu/shanghai-beef-noodles.webp',
  '/images/menu/shrimp-curry.jpg': '/images/menu/shrimp-curry.webp',
  '/images/menu/shrimp-hoso-maki.jpg': '/images/menu/shrimp-hoso-maki.webp',
  '/images/menu/shrimp-sushi.jpg': '/images/menu/shrimp-sushi.webp',
  '/images/menu/shrimp-taco.jpg': '/images/menu/shrimp-taco.webp',
  '/images/menu/shrimp-tempura.jpg': '/images/menu/shrimp-tempura.webp',
  '/images/menu/sichuan-beef.jpg': '/images/menu/sichuan-beef.webp',
  '/images/menu/signature-maki.jpg': '/images/menu/signature-maki.webp',
  '/images/menu/smoked-salmon-salad.jpg': '/images/menu/smoked-salmon-salad.webp',
  '/images/menu/special-shrimp-tempura.jpg': '/images/menu/special-shrimp-tempura.webp',
  '/images/menu/steamed-rice.jpg': '/images/menu/steamed-rice.webp',
  '/images/menu/sweet-and-sour-chicken.jpg': '/images/menu/sweet-and-sour-chicken.webp',
  '/images/menu/sweet-and-sour-shrimp.jpg': '/images/menu/sweet-and-sour-shrimp.webp',
  '/images/menu/sweet-corn-soup.jpg': '/images/menu/sweet-corn-soup.webp',
  '/images/menu/tempura-maki.jpg': '/images/menu/tempura-maki.webp',
  '/images/menu/teriyaki-salmon.jpg': '/images/menu/teriyaki-salmon.webp',
  '/images/menu/tom-yum-soup.jpg': '/images/menu/tom-yum-soup.webp',
  '/images/menu/vegetable-fried-rice.jpg': '/images/menu/vegetable-fried-rice.webp',
  '/images/menu/vegetable-noodles.jpg': '/images/menu/vegetable-noodles.webp',
  '/images/menu/vegetable-spring-rolls.jpg': '/images/menu/vegetable-spring-rolls.webp',
  '/images/menu/volcano.jpg': '/images/menu/volcano.webp',
  '/images/menu/wok_lunch_set.png': '/images/menu/wok_lunch_set.webp',
  '/brand/agus-logo.png': '/brand/agus-logo.svg',
  '/brand/agus-logo-dark.png': '/brand/agus-logo-dark.svg',
}

export function rewriteLegacyAssetPath(value) {
  if (typeof value !== 'string') return value
  const match = value.match(/^(.*?)(\/(?:images|brand)\/[A-Za-z0-9_./-]+\.(?:jpg|jpeg|png))([?#].*)?$/i)
  if (!match) return value
  const replacement = LEGACY_ASSET_PATHS[match[2].toLowerCase()]
  return replacement ? `${match[1]}${replacement}${match[3] || ''}` : value
}

export function publicAsset(path) {
  if (!path || !path.startsWith('/')) return path
  return `${import.meta.env.BASE_URL}${rewriteLegacyAssetPath(path).slice(1)}`
}

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatSAR(value) {
  const num = Number(value) || 0
  return `SAR ${num.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 })}`
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

// Restaurant-local time: always Asia/Riyadh, never the guest device's
// timezone, so staff and guest read the same order time.
export function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return { date: '—', time: '—', full: '—' }
  const timeZone = 'Asia/Riyadh'
  return {
    date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone }),
    time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone }),
    full: date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }),
  }
}

export function timeAgo(value) {
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return '—'
  const seconds = Math.max(1, Math.floor((Date.now() - then) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function clampNumber(value, min, max, fallback = min) {
  const num = Number(value)
  if (Number.isNaN(num)) return fallback
  return Math.min(max, Math.max(min, num))
}

export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function reorderById(list, id, direction) {
  const index = list.findIndex((item) => item.id === id)
  if (index === -1) return list
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  return moveItem(list, index, target)
}

export function sortByOrder(list) {
  return [...list].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.nameEn || a.title || '').localeCompare(String(b.nameEn || b.title || '')))
}

export function isImageData(value) {
  return typeof value === 'string' && value.startsWith('data:image/')
}

export function fileToDataUrl(file, { maxSize = 1400, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'))
      return
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file'))
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image is too large. Please use an image under 8MB.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read this image'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('This image could not be loaded'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const isPng = file.type === 'image/png' && file.size < 500 * 1024
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'auto' : 'auto' })
}
