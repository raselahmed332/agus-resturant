import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../../store/AppStore'
import { Sheet } from '../ui/sheet'
import { CartBody } from './CartBody'

export function CartDrawer() {
  const { cartOpen, closeCart, confirmOrder } = useStore()
  const navigate = useNavigate()

  const handleBrowse = () => {
    closeCart()
    navigate('/menu')
  }

  const handleConfirm = () => {
    const order = confirmOrder()
    if (!order) return
    closeCart()
    navigate(`/order/${order.id}`)
  }

  return (
    <Sheet open={cartOpen} onOpenChange={(open) => !open && closeCart()} label="Your Cart">
      <CartBody onBrowse={handleBrowse} onConfirm={handleConfirm} dense />
      <div className="border-t border-border px-5 py-1 text-center">
        <Link to="/cart" onClick={closeCart} className="inline-flex min-h-11 items-center px-3 text-[13px] font-medium text-muted hover:text-primary focus-ring">
          Open full cart page
        </Link>
      </div>
    </Sheet>
  )
}
