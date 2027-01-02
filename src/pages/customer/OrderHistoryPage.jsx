import { useState } from 'react'
import { ChevronDown, Clock3, History, MapPin, ReceiptText, RotateCcw, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { EmptyState } from '../../components/ui/empty-state'
import { formatDateTime, formatSAR } from '../../lib/utils'
import { lineSubtotal, recomputeOrderTotal } from '../../lib/orderPresentation'
import { Badge } from '../../components/ui/badge'
import { useConfirm } from '../../components/ui/confirm'
import { useToast } from '../../components/ui/toast'
import { OrderNote } from './OrderBits'

export function OrderHistoryPage() {
  const { orders, cart, setCartItems, setOrderNote, setTableNumber } = useStore()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { toast } = useToast()
  const [expanded, setExpanded] = useState(() => new Set(orders[0] ? [orders[0].id] : []))

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const orderAgain = async (order) => {
    if (cart.length) {
      const ok = await confirm({
        title: 'Replace your current cart?',
        description: 'Ordering again will replace the items currently in your cart with this order.',
        confirmLabel: 'Replace cart',
      })
      if (!ok) return
    }
    setCartItems(
      order.items.map((item) => ({
        foodId: item.foodId,
        kind: item.kind || 'food',
        packageId: item.packageId || null,
        packageSnapshot: item.packageSnapshot || null,
        nameEn: item.nameEn,
        nameAr: item.nameAr,
        image: item.image,
        price: item.price,
        calories: item.calories ?? null,
        qty: Math.min(99, Math.max(1, item.qty || 1)),
      })),
    )
    // Restore the note/table too; prices & availability are re-checked
    // when the guest confirms, exactly like a fresh order.
    setOrderNote(order.note || '')
    if (order.tableNumber) setTableNumber(String(order.tableNumber))
    toast({
      type: 'success',
      title: 'Added to your cart',
      description: 'Review your order — prices are checked again when you confirm.',
    })
    navigate('/cart')
  }
  usePageMeta('Order History — AGUS Restaurant', 'Confirmed orders stored on this device.')

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-9 md:py-12">
          <p className="eyebrow">On this device</p>
          <h1 className="mt-2 flex items-center gap-3 font-display text-3xl font-semibold sm:text-4xl">
            <History className="h-7 w-7 text-primary" />
            Order History
          </h1>
          <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-xl font-semibold text-foreground/65">سجل الطلبات</p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Confirmed orders are kept only in this browser on this device. They are not synced, cannot be edited,
            and cannot be deleted through the interface.
          </p>
        </div>
      </section>

      <section className="site-container py-8 md:py-10">
        {orders.length === 0 ? (
          <div className="mx-auto max-w-xl">
            <EmptyState
              icon={History}
              title="No confirmed orders yet"
              description="Once you confirm an order for your waiter, it will appear here for reference on this device."
              action={
                <Link
                  to="/menu"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
                >
                  <ReceiptText className="h-4 w-4" />
                  Browse the Menu
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {orders.map((order) => {
              const dt = formatDateTime(order.createdAt)
              const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0)
              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition hover:border-primary/25 hover:shadow-lift"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5" />
                        {dt.date}
                      </span>
                      <span className="text-border">·</span>
                      <span>{dt.time}</span>
                      <Badge variant="success" className="ml-1">
                        Confirmed
                      </Badge>
                      {order.code ? (
                        <span className="font-bold text-primary">Order {order.code}</span>
                      ) : null}
                      {order.tableNumber ? <span>Table {order.tableNumber}</span> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-muted">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'} · {formatSAR(recomputeOrderTotal(order))}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggle(order.id)}
                        aria-expanded={expanded.has(order.id)}
                        aria-label={`${expanded.has(order.id) ? 'Collapse' : 'Expand'} order ${order.code || ''}`}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-muted transition hover:border-primary/40 hover:text-primary focus-ring"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${expanded.has(order.id) ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {expanded.has(order.id) ? (
                  <div className="px-5 py-4">
                    <ul className="space-y-2.5">
                      {order.items.map((item, index) => (
                        <li key={`${item.foodId}-${index}`} className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {item.nameEn} <span className="text-muted">× {item.qty}</span>
                            </p>
                            {item.nameAr ? (
                              <p lang="ar" dir="rtl" className="arabic truncate text-right text-[13px] text-muted">
                                {item.nameAr}
                              </p>
                            ) : null}
                          </div>
                          <span className="shrink-0 text-sm tabular-nums text-muted">{formatSAR(lineSubtotal(item))}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border/70 pt-3.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Total</p>
                        <p className="price text-2xl font-semibold text-primary">{formatSAR(recomputeOrderTotal(order))}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/history/${order.id}`}
                          className="inline-flex h-11 min-h-11 items-center rounded-xl border border-border px-4 text-[13px] font-semibold text-foreground transition hover:border-primary/40 hover:text-primary focus-ring"
                        >
                          View Details
                        </Link>
                        <Link
                          to={`/order/${order.id}`}
                          className="inline-flex h-11 min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-white transition hover:bg-primary-hover focus-ring"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Show Again
                        </Link>
                        <button
                          type="button"
                          onClick={() => orderAgain(order)}
                          className="inline-flex h-11 min-h-11 items-center gap-1.5 rounded-xl border border-primary/40 px-4 text-[13px] font-semibold text-primary transition hover:bg-primary-soft focus-ring"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Order Again
                          <span lang="ar" dir="rtl" className="arabic text-xs">
                            اطلب مجدداً
                          </span>
                        </button>
                      </div>
                    </div>
                    <OrderNote order={order} />
                  </div>
                  ) : null}
                </article>
              )
            })}

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-xs leading-5 text-muted">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              History is available only on this phone and browser. Clearing browser data may erase it. No cloud
              synchronization is used.
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
