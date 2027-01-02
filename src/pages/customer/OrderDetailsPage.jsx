import { Link, useParams } from 'react-router-dom'
import { OrderCode, OrderNote, OrderTableNumber, PackageSnapshotDetails } from './OrderBits'
import { ArrowLeft, Clock3, History, ShieldCheck } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { EmptyState } from '../../components/ui/empty-state'
import { FoodImage } from '../../components/ui/food-image'
import { formatDateTime, formatSAR } from '../../lib/utils'
import { lineSubtotal, recomputeOrderTotal } from '../../lib/orderPresentation'

export function OrderDetailsPage() {
  const { id } = useParams()
  const { orders } = useStore()
  const order = orders.find((item) => item.id === id)
  usePageMeta('Order Details — AGUS Restaurant', 'Confirmed order details stored on this device.')

  if (!order) {
    return (
      <div className="site-container flex min-h-[60vh] items-center justify-center py-16">
        <div className="w-full max-w-lg">
          <EmptyState
            icon={History}
            title="Order not found"
            description="This order is not stored in this browser. It may have been created on a different device."
            action={
              <Link
                to="/history"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to History
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const dt = formatDateTime(order.createdAt)

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-8 md:py-10">
          <Link
            to="/history"
            className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-primary focus-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Order History
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Confirmed order</p>
              <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Order Details</h1>
              <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-lg font-semibold text-foreground/60">تفاصيل الطلب</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <OrderCode order={order} />
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs text-muted">
                <Clock3 className="h-3.5 w-3.5 text-primary" />
                {dt.date} · {dt.time}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="site-container max-w-3xl py-8 md:py-10">
        <OrderTableNumber order={order} />
        <OrderNote order={order} />
        <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <ul className="divide-y divide-border">
            {order.items.map((item, index) => (
              <li key={`${item.foodId}-${index}`} className="flex gap-4 px-5 py-4 sm:px-6">
                <FoodImage
                  src={item.image}
                  sizes="96px"
                  alt={item.nameEn}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  iconClassName="h-6 w-6"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{item.nameEn}</p>
                      {item.nameAr ? (
                      <p lang="ar" dir="rtl" className="arabic text-right text-base text-muted">
                        {item.nameAr}
                      </p>
                    ) : null}
                      <p className="mt-1 text-xs text-muted">
                        {formatSAR(item.price)} × {item.qty}
                      </p>
                    </div>
                    <p className="price shrink-0 text-lg font-bold text-foreground">
                      {formatSAR(lineSubtotal(item))}
                    </p>
                  </div>
                  <PackageSnapshotDetails item={item} />
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-border px-5 py-4 sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Total</p>
              <p className="price text-2xl font-semibold text-primary">{formatSAR(recomputeOrderTotal(order))}</p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/history"
                className="inline-flex h-11 min-h-11 items-center rounded-xl border border-border px-4 text-[13px] font-semibold text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
              >
                Back
              </Link>
              <Link
                to={`/order/${order.id}`}
                className="inline-flex h-11 min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-white transition hover:bg-primary-hover focus-ring"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Show to Waiter
              </Link>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-xs leading-5 text-muted">
          Confirmed orders are immutable. They cannot be edited or deleted from this interface.
        </p>
      </section>
    </div>
  )
}
