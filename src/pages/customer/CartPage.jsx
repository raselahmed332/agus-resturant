import { useNavigate } from 'react-router-dom'
import { PlateCutleryIcon } from '../../components/ui/plate-cutlery-icon'
import { useStore } from '../../store/AppStore'
import { CartBody } from '../../components/customer/CartBody'
import { usePageMeta } from '../../lib/usePageMeta'

export function CartPage() {
  const { confirmOrder } = useStore()
  const navigate = useNavigate()
  usePageMeta('Your Cart — AGUS Restaurant', 'Prepare your AGUS order and show it to your waiter.')

  const handleConfirm = () => {
    const order = confirmOrder()
    if (!order) return
    navigate(`/order/${order.id}`)
  }

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface">
        <div className="site-container py-9 md:py-12">
          <p className="eyebrow">Your Order</p>
          <h1 className="mt-2 flex items-center gap-3 font-display text-3xl font-semibold sm:text-4xl">
            <PlateCutleryIcon className="h-7 w-7 text-primary" />
            Your Cart
          </h1>
          <p lang="ar" dir="rtl" className="arabic mt-1 text-right text-xl font-semibold text-foreground/65">سلتك</p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Review your dishes, adjust quantities, then prepare the order to present to your waiter.
          </p>
        </div>
      </section>

      <section className="site-container max-w-3xl py-8 md:py-10">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <CartBody onBrowse={() => navigate('/menu')} onConfirm={handleConfirm} />
        </div>
      </section>
    </div>
  )
}
