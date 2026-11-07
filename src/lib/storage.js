const PREFIX = 'agus.v1.'

export const KEYS = {
  content: `${PREFIX}content`,
  draft: `${PREFIX}draft`,
  cart: `${PREFIX}cart`,
  orders: `${PREFIX}orders`,
  theme: `${PREFIX}theme`,
  session: `${PREFIX}session`,
  meta: `${PREFIX}meta`,
  profile: `${PREFIX}admin-profile`,
  version: `${PREFIX}seed-version`,
}

export const SEED_VERSION = 2

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch (error) {
    console.warn(`[AGUS] Could not read ${key}`, error)
    return fallback
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error(`[AGUS] Could not save ${key}`, error)
    return false
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key)
  } catch (error) {
    console.warn(`[AGUS] Could not remove ${key}`, error)
  }
}

export function isStorageAvailable() {
  try {
    const probe = `${PREFIX}probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}
