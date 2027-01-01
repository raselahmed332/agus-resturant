import { useEffect } from 'react'
import { PackageSnapshotDetails } from './OrderBits'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock3, History, ShieldCheck } from 'lucide-react'
import { usePublicContent, useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { EmptyState } from '../../components/ui/empty-state'
import { FoodImage } from '../../components/ui/food-image'
import { formatDateTime, formatSAR } from '../../lib/utils'
import { BranchBadge, OrderCode, OrderNote, OrderTableNumber } from './OrderBits'

export function OrderPresentationPage() {
  const { id } = useParams()
  const { orders } = useStore()
  const content = usePublicContent()
  const order = orders.find((item) => item.id === id)
  const branch = (content.branchesList || []).find((item) => item.active)
  usePageMeta('Your Order — AGUS Restaurant')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Keep the screen awake while the guest shows this to the waiter
  // (where the browser supports it); re-acquire when tab becomes visible.
  useEffect(() => {
    if (!order?.id || !('wakeLock' in navigator)) return undefined
    let lock = null
    let cancelled = false
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
        if (cancelled) await lock.release().catch(() => {})
      } catch {
        // Wake lock is best-effort only.
      }
    }
    acquire()
    const onVisible = () => {
      if (document.visibilityState === 'visible') acquire()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [order])

  if (!order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4">
        <div className="w-full max-w-lg">
          <EmptyState
            icon={ShieldCheck}
            title="Order not found"
            description="This confirmed order does not exist on this device. Orders are stored only in this browser."
            action={
              <Link
                to="/menu"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Menu
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const dateTime = formatDateTime(order.createdAt)

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-card shadow-soft">
        <header className="border-b border-border px-5 py-5 text-center sm:px-8">
          <Link to="/" className="inline-flex min-h-11 items-center justify-center focus-ring" aria-label="AGUS Restaurant home">
            <BrandLogo className="h-11" />
          </Link>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-primary">
            Order Confirmation
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-foreground">Your Order</h1>
          <p lang="ar" dir="rtl" className="arabic mt-0.5 text-xl font-semibold text-foreground/65">طلبك</p>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
            Please show this screen to our staff so they can check and accept your order.
          </p>
          <p lang="ar" dir="rtl" className="arabic mx-auto mt-1 max-w-sm text-right text-[13px] leading-6 text-muted/80">
            يرجى إظهار هذه الشاشة لفريقنا لمراجعة طلبك وقبوله.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1">
              <Clock3 className="h-3.5 w-3.5" />
              {dateTime.date} · {dateTime.time}
            </span>
            <OrderCode order={order} />
            <BranchBadge branch={branch} />
          </div>
          <OrderTableNumber order={order} />
          <OrderNote order={order} />
        </header>

        <div className="flex-1 px-5 py-2 sm:px-8">
          <ul className="divide-y divide-border">
            {order.items.map((item, index) => (
              <li key={`${item.foodId}-${index}`} className="flex gap-4 py-5">
                <FoodImage
                  src={item.image}
                  sizes="96px"
                  alt={item.nameEn}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                  iconClassName="h-6 w-6"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-foreground">{item.nameEn}</p>
                      {item.nameAr ? (
                        <p lang="ar" dir="rtl" className="arabic text-right text-base text-muted">
                          {item.nameAr}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                      × {item.qty}
                    </span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-3">
                    <p className="text-xs text-muted">{formatSAR(item.price)} each</p>
                    <p className="price text-lg font-bold text-foreground">{formatSAR(item.subtotal)}</p>
                  </div>
                  <PackageSnapshotDetails item={item} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-5 pb-5 sm:px-8">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Check className="h-4 w-4 shrink-0" />
            Order confirmed on this device. This is not an online payment or order submission.
          </div>
        </div>

        <footer className="sticky bottom-0 border-t border-border bg-card/95 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:px-8">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <span className="font-display text-xl font-semibold">
              Total{' '}
              <span lang="ar" dir="rtl" className="arabic text-base font-semibold text-muted">
                المبلغ الإجمالي
              </span>
            </span>
            <span className="price text-3xl font-semibold text-primary">{formatSAR(order.total)}</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              to="/menu"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Menu
            </Link>
            <Link
              to="/history"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
            >
              <History className="h-4 w-4" />
              Order History
            </Link>
          </div>
          <p className="mt-2 text-center text-[10px] leading-4 text-muted">
            Your cart has been cleared for a new order. Confirmed orders cannot be edited.
          </p>
        </footer>
      </div>
    </div>
  )
}
