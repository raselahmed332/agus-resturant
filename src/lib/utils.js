import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

export function publicAsset(path) {
  if (!path || !path.startsWith('/')) return path
  return `${import.meta.env.BASE_URL}${path.slice(1)}`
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

export function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return { date: '—', time: '—', full: '—' }
  return {
    date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    full: date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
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
