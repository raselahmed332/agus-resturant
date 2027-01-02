import { useEffect } from 'react'
import { PackageSnapshotDetails } from './OrderBits'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CheckCheck, Clock3, History, ShieldCheck } from 'lucide-react'
import { usePublicContent, useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { EmptyState } from '../../components/ui/empty-state'
import { FoodImage } from '../../components/ui/food-image'
import { formatDateTime, formatSAR } from '../../lib/utils'
import {
  branchForOrder,
  lineSubtotal,
  orderItemCount,
  recomputeOrderTotal,
} from '../../lib/orderPresentation'
import { BranchBadge, OrderCode, OrderNote, OrderTableNumber } from './OrderBits'

export function OrderPresentationPage() {
  const { id } = useParams()
  const { orders, markOrderStaffSeen } = useStore()
  const content = usePublicContent()
  const order = orders.find((item) => item.id === id)
  const branch = branchForOrder(order, content.branchesList || [])
  usePageMeta('Your Order — AGUS Restaurant')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Keep the screen awake while the guest shows this to the waiter
  // (where the browser supports it); re-acquire when tab becomes visible.
  // Any previous lock is released before a new one is requested, and the
  // lock is released on unmount — never overwritten/leaked.
  useEffect(() => {
    if (!order?.id || !('wakeLock' in navigator)) return undefined
    let lock = null
    let cancelled = false
    let acquiring = false
    const release = async () => {
      const current = lock
      lock = null
      if (current) await current.release().catch(() => {})
    }
    const acquire = async () => {
      if (acquiring || document.visibilityState !== 'visible') return
      acquiring = true
      try {
        await release()
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) {
          await next.release().catch(() => {})
        } else {
          lock = next
          next.addEventListener?.('release', () => {
            if (lock === next) lock = null
          })
        }
      } catch {
        // Wake lock is best-effort only.
      } finally {
        acquiring = false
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
      release()
    }
  }, [order?.id])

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
                <span lang="ar" dir="rtl" className="arabic font-semibold">العودة إلى القائمة</span>
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const dateTime = formatDateTime(order.createdAt)
  const itemCount = orderItemCount(order)
  const total = recomputeOrderTotal(order)
  const staffSeen = Boolean(order.staffSeenAt)

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-card shadow-soft">
        <header className="border-b border-border px-5 py-3 text-center sm:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex min-h-11 items-center focus-ring" aria-label="AGUS Restaurant home">
              <BrandLogo className="h-8" />
            </Link>
            <h1 className="font-display text-xl font-semibold text-foreground">
              Your Order{' '}
              <span lang="ar" dir="rtl" className="arabic text-lg font-semibold text-foreground/65">طلبك</span>
            </h1>
            <span className="w-16" aria-hidden="true" />
          </div>
          <p className="mt-1 text-[13px] leading-5 text-[#383838] dark:text-[#d9d9d9]">
            Please show this screen to our staff.{' '}
            <span lang="ar" dir="rtl" className="arabic">يرجى إظهار هذه الشاشة لفريقنا.</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1">
              <Clock3 className="h-3.5 w-3.5" />
              {dateTime.date} · {dateTime.time} Riyadh
            </span>
            <OrderCode order={order} />
            <BranchBadge branch={branch} />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 font-semibold text-foreground">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
              <span lang="ar" dir="rtl" className="arabic font-semibold">صنف</span>
            </span>
          </div>
          <OrderTableNumber order={order} compact />
          <OrderNote order={order} compact />
          {staffSeen ? (
            <div className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCheck className="h-4 w-4 shrink-0" />
              Staff has seen this order
              <span lang="ar" dir="rtl" className="arabic">شاهد الموظفون هذا الطلب</span>
            </div>
          ) : null}
        </header>

        <div className="flex-1 px-5 py-1 sm:px-8">
          <ul className="divide-y divide-border">
            {order.items.map((item, index) => (
              <li key={`${item.foodId}-${index}`} className="flex gap-4 py-4">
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
                      <p className="text-lg font-semibold leading-snug text-foreground">{item.nameEn}</p>
                      {item.nameAr ? (
                        <p lang="ar" dir="rtl" className="arabic text-right text-[19px] font-semibold leading-snug text-[#383838] dark:text-[#d9d9d9]">
                          {item.nameAr}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-sm font-bold text-primary">
                      × {item.qty}
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <p className="text-[13px] text-[#383838] dark:text-[#d9d9d9]">
                      {formatSAR(item.price)} each{' '}
                      <span lang="ar" dir="rtl" className="arabic"> للواحد</span>
                    </p>
                    <p className="price text-lg font-bold text-foreground">{formatSAR(lineSubtotal(item))}</p>
                  </div>
                  <PackageSnapshotDetails item={item} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-5 pb-4 sm:px-8">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Check className="h-4 w-4 shrink-0" />
            <span>
              Order confirmed on this device. This is not an online payment or order submission.{' '}
              <span lang="ar" dir="rtl" className="arabic">تم تأكيد الطلب على هذا الجهاز، وليس دفعاً أو إرسالاً عبر الإنترنت.</span>
            </span>
          </div>
        </div>

        <footer className="sticky bottom-0 border-t border-border bg-card/95 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-8">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <span className="font-display text-xl font-semibold">
              Total{' '}
              <span lang="ar" dir="rtl" className="arabic text-base font-semibold text-muted">
                المبلغ الإجمالي
              </span>
              <span className="ml-2 align-middle text-[13px] font-medium text-[#383838] dark:text-[#d9d9d9]">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </span>
            <span className="price text-3xl font-semibold text-primary">{formatSAR(total)}</span>
          </div>
          <button
            type="button"
            disabled={staffSeen}
            onClick={() => markOrderStaffSeen(order.id)}
            className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl bg-emerald-600 px-5 py-2 text-white transition hover:bg-emerald-700 disabled:cursor-default disabled:bg-emerald-700/70 focus-ring"
          >
            <span className="inline-flex items-center gap-2 text-[15px] font-bold leading-5">
              <CheckCheck className="h-5 w-5" />
              {staffSeen ? 'Done — Staff has seen this' : 'Done — Staff has seen this'}
            </span>
            <span lang="ar" dir="rtl" className="arabic text-[13px] font-semibold leading-5">
              تم — شاهد الموظفون هذا الطلب
            </span>
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Link
              to="/menu"
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary px-3 py-2 text-center text-white transition hover:bg-primary-hover focus-ring"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold leading-5">
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Back to Menu
              </span>
              <span lang="ar" dir="rtl" className="arabic text-xs font-semibold leading-4">العودة إلى القائمة</span>
            </Link>
            <Link
              to="/history"
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-border px-3 py-2 text-center text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold leading-5">
                <History className="h-4 w-4 shrink-0" />
                Order History
              </span>
              <span lang="ar" dir="rtl" className="arabic text-xs font-semibold leading-4">سجل الطلبات</span>
            </Link>
          </div>
          <p className="mt-2 text-center text-[11px] leading-4 text-muted">
            {staffSeen
              ? 'You can now go back to the menu. This order stays in Order History.'
              : 'Show this screen to staff first, then tap Done. Your cart has been cleared for a new order.'}
          </p>
        </footer>
      </div>
    </div>
  )
}
