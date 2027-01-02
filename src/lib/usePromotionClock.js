import { useEffect, useState } from 'react'
import { nextPromotionBoundary } from './packages'

// Live promotion clock (Rasel decision 2027-01-02): a page left open must
// disable/hide an offer the moment its schedule ends, without a refresh.
// Schedules one timer for the next schedule boundary of the given packages
// (daily start/end, Riyadh midnight, date-range edges) instead of polling,
// and re-checks when the tab becomes visible again (timers are throttled
// or paused while the phone screen is off / tab is hidden).
const MAX_TIMER_MS = 6 * 60 * 60 * 1000

export function usePromotionClock(packages) {
  const [now, setNow] = useState(() => new Date())
  // Only the schedule-relevant fields should reset the timer.
  const signature = JSON.stringify(
    (Array.isArray(packages) ? packages : [packages])
      .filter(Boolean)
      .map((pkg) => [pkg.id, pkg.active, pkg.paused, pkg.schedule]),
  )

  useEffect(() => {
    const list = JSON.parse(signature).map(([id, active, paused, schedule]) => ({
      id, active, paused, schedule,
    }))
    const boundary = nextPromotionBoundary(list, new Date())
    let timer = null
    if (boundary !== null) {
      const delay = Math.min(Math.max(boundary - Date.now() + 300, 250), MAX_TIMER_MS)
      timer = window.setTimeout(() => setNow(new Date()), delay)
    }
    const recheck = () => {
      if (document.visibilityState === 'visible') setNow(new Date())
    }
    document.addEventListener('visibilitychange', recheck)
    window.addEventListener('focus', recheck)
    return () => {
      if (timer !== null) window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', recheck)
      window.removeEventListener('focus', recheck)
    }
  }, [signature, now])

  return now
}
