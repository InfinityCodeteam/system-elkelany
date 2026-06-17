import { useState } from 'react'
import ProductGrid from '../components/cashier/ProductGrid'
import Cart from '../components/cashier/Cart'
import Invoice from '../components/cashier/Invoice'
import StockOutForm from '../components/cashier/StockOutForm'
import CustomerPayment from '../components/cashier/CustomerPayment'
import { ShoppingCart, AlertTriangle, LogIn, X, LayoutGrid, CreditCard } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const WORKER_KEY = 'curtain_pos_worker_name'

const TABS = [
  { id: 'pos',     label: 'POS',     icon: LayoutGrid },
  { id: 'payment', label: 'دفعة',    icon: CreditCard },
  { id: 'stockout',label: 'صرف',     icon: AlertTriangle },
]

export default function CashierPage() {
  const { user } = useAuth()
  const [workerName, setWorkerName] = useState(() => localStorage.getItem(WORKER_KEY) ?? '')
  const [nameInput, setNameInput] = useState('')
  const [cart, setCart] = useState([])
  const [activeTab, setActiveTab] = useState('pos')
  const [invoice, setInvoice] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)

  const needsName = !workerName

  function confirmName() {
    const n = nameInput.trim()
    if (!n) return
    localStorage.setItem(WORKER_KEY, n)
    setWorkerName(n)
  }

  function changeWorker() {
    localStorage.removeItem(WORKER_KEY)
    setWorkerName('')
    setNameInput('')
  }

  function addToCart(product) {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id)
      if (existing) {
        if (existing.quantity >= product.stock_quantity) return prev
        return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      }
      return [...prev, { product, quantity: 1 }]
    })
  }

  function updateQty(productId, qty) {
    if (qty <= 0) removeFromCart(productId)
    else setCart(prev => prev.map(i => i.product.id === productId ? { ...i, quantity: qty } : i))
  }

  function removeFromCart(productId) {
    setCart(prev => prev.filter(i => i.product.id !== productId))
  }

  function clearCart() { setCart([]) }
  function handleSaleComplete(sale) { setInvoice(sale) }

  const totalItems = cart.reduce((s, i) => s + Number(i.quantity), 0)
  const totalPrice = cart.reduce((s, i) => s + Number(i.product.sell_price) * Number(i.quantity), 0)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Modal تسجيل الدخول */}
      {needsName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-indigo-200">
              <ShoppingCart size={28} className="text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">أهلاً بك!</h2>
            <p className="text-gray-400 text-sm mb-6">أدخل اسمك لبدء الوردية</p>
            <input
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && confirmName()}
              placeholder="اسمك..."
              className="input text-center text-base mb-4"
              autoFocus
            />
            <button onClick={confirmName} disabled={!nameInput.trim()} className="btn-primary w-full py-3 text-base">
              بدء الوردية
            </button>
            {user && (
              <a href="/admin" className="block mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium">
                الذهاب للإدارة ←
              </a>
            )}
          </div>
        </div>
      )}

      {/* الشريط العلوي */}
      <header className="bg-white border-b border-gray-100 px-4 py-2.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center shadow-sm shadow-indigo-200">
            <ShoppingCart size={15} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm leading-tight">محل الستائر</p>
            <p className="text-xs text-gray-400 leading-tight">{workerName || '—'}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Tabs */}
          <div className="flex gap-0.5 bg-gray-100 rounded-xl p-1">
            {TABS.map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon size={13} /> {tab.label}
                  {tab.id === 'pos' && cart.length > 0 && (
                    <span className="w-4 h-4 bg-indigo-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                      {cart.length}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {workerName && (
            <button
              onClick={changeWorker}
              className="hidden sm:flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <LogIn size={13} />
              <span className="max-w-[80px] truncate">{workerName}</span>
            </button>
          )}

          {/* زر سلة موبايل */}
          {activeTab === 'pos' && (
            <button
              onClick={() => setCartOpen(true)}
              className="lg:hidden relative p-2 rounded-xl bg-indigo-600 text-white shadow-sm"
            >
              <ShoppingCart size={18} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs font-bold flex items-center justify-center shadow-sm">
                  {Math.round(totalItems)}
                </span>
              )}
            </button>
          )}

          {user && (
            <a href="/admin" className="hidden sm:flex items-center text-xs text-indigo-600 hover:text-indigo-700 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 font-bold transition-colors">
              الإدارة
            </a>
          )}
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      {activeTab === 'pos' ? (
        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-hidden">
            <ProductGrid onAddToCart={addToCart} cartItems={cart} />
          </div>
          <aside className="hidden lg:flex flex-col w-80 bg-white border-r border-gray-100 flex-shrink-0 shadow-sm">
            <Cart
              items={cart}
              onUpdateQty={updateQty}
              onRemove={removeFromCart}
              onClear={clearCart}
              workerName={workerName}
              onSaleComplete={handleSaleComplete}
            />
          </aside>
        </div>
      ) : activeTab === 'payment' ? (
        <div className="flex-1 overflow-y-auto py-6">
          <CustomerPayment workerName={workerName} />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto py-6">
          <StockOutForm workerName={workerName} />
        </div>
      )}

      {/* درج السلة موبايل */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
                <X size={18} />
              </button>
              <span className="font-bold text-gray-900">السلة</span>
              <div className="w-8" />
            </div>
            <div className="flex-1 overflow-hidden">
              <Cart
                items={cart}
                onUpdateQty={updateQty}
                onRemove={removeFromCart}
                onClear={clearCart}
                workerName={workerName}
                onSaleComplete={(sale) => { handleSaleComplete(sale); setCartOpen(false) }}
              />
            </div>
          </div>
        </div>
      )}

      {/* شريط سفلي موبايل */}
      {activeTab === 'pos' && totalItems > 0 && !cartOpen && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between shadow-2xl">
          <span className="text-sm font-semibold">{Math.round(totalItems)} منتج</span>
          <span className="font-bold">{totalPrice.toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م</span>
          <button onClick={() => setCartOpen(true)} className="bg-white text-indigo-600 font-bold text-sm px-4 py-1.5 rounded-xl shadow-sm">
            السلة
          </button>
        </div>
      )}

      {invoice && (
        <Invoice sale={invoice} items={invoice.items} onClose={() => setInvoice(null)} />
      )}
    </div>
  )
}
