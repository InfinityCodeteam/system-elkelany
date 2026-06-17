import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Trash2, Plus, Minus, ShoppingCart, Check, UserCheck, ChevronDown, X, Banknote } from 'lucide-react'
import { getUnitLabel, getUnitShort, isContinuousUnit } from '../../lib/units'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

export default function Cart({ items, onUpdateQty, onRemove, onClear, workerName, onSaleComplete }) {
  const [customers, setCustomers] = useState([])
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [showCustomerList, setShowCustomerList] = useState(false)
  const [amountPaid, setAmountPaid] = useState('')
  const [loading, setLoading] = useState(false)
  const customerRef = useRef(null)

  useEffect(() => { fetchCustomers() }, [])

  useEffect(() => {
    function handleClickOutside(e) {
      if (customerRef.current && !customerRef.current.contains(e.target)) {
        setShowCustomerList(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function fetchCustomers() {
    const { data } = await supabase.from('customers').select('id,name,phone,balance').order('name')
    setCustomers(data ?? [])
  }

  const invoiceTotal = items.reduce((s, i) => s + Number(i.product.sell_price) * Number(i.quantity), 0)
  const previousBalance = selectedCustomer ? Number(selectedCustomer.balance) : 0
  const paid = parseFloat(amountPaid) || 0
  const totalDue = invoiceTotal + previousBalance
  const remaining = totalDue - paid

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    (c.phone ?? '').includes(customerSearch)
  )

  function selectCustomer(c) {
    setSelectedCustomer(c)
    setCustomerSearch(c.name)
    setShowCustomerList(false)
  }

  function clearCustomer() {
    setSelectedCustomer(null)
    setCustomerSearch('')
    setAmountPaid('')
  }

  async function handleCompleteSale() {
    if (items.length === 0) return toast.error('السلة فارغة')

    for (const item of items) {
      if (Number(item.quantity) > Number(item.product.stock_quantity)) {
        return toast.error(`المخزون غير كافٍ لـ "${item.product.name}" (المتاح: ${Number(item.product.stock_quantity).toFixed(2)})`)
      }
    }

    setLoading(true)

    const profit = items.reduce(
      (s, i) => s + (Number(i.product.sell_price) - Number(i.product.buy_price)) * Number(i.quantity), 0
    )

    const { data: saleId, error } = await supabase.rpc('create_sale', {
      p_customer_name: selectedCustomer?.name ?? 'زبون عابر',
      p_total_price: invoiceTotal,
      p_total_profit: profit,
      p_created_by: workerName,
      p_customer_id: selectedCustomer?.id ?? null,
      p_amount_paid: paid,
      p_items: items.map(i => ({
        product_id: i.product.id,
        quantity: Number(i.quantity),
        price: Number(i.product.sell_price),
        profit: Number(i.product.sell_price) - Number(i.product.buy_price),
        total: Number(i.product.sell_price) * Number(i.quantity),
      })),
    })

    setLoading(false)
    if (error) return toast.error(error.message)

    const { data: sale } = await supabase.from('sales').select('*').eq('id', saleId).single()

    onSaleComplete({
      ...sale,
      customer: selectedCustomer,
      previous_balance: previousBalance,
      amount_paid: paid,
      items: items.map(i => ({
        products: {
          name: i.product.name,
          unit_type: i.product.unit_type,
          unit_label: i.product.unit_label,
        },
        quantity: i.quantity,
        price: i.product.sell_price,
      })),
    })

    onClear()
    clearCustomer()
    fetchCustomers()
    toast.success('تم إتمام البيع بنجاح!')
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-12 px-4 text-center">
        <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-4 border-2 border-dashed border-gray-200">
          <ShoppingCart size={30} className="text-gray-300" />
        </div>
        <p className="text-gray-500 font-bold">السلة فارغة</p>
        <p className="text-sm text-gray-400 mt-1">اضغط على المنتجات لإضافتها</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* رأس السلة */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <button onClick={onClear} className="text-xs text-red-500 hover:text-red-700 font-bold px-2 py-1 rounded-lg hover:bg-red-50 transition-colors">
          مسح الكل
        </button>
        <h3 className="font-bold text-gray-900">السلة <span className="text-indigo-600">({items.length})</span></h3>
      </div>

      {/* اختيار العميل */}
      <div className="px-4 pt-3 pb-2 border-b border-gray-100">
        <div ref={customerRef} className="relative">
          <div className="flex items-center gap-1.5 mb-1.5">
            <UserCheck size={14} className="text-indigo-500" />
            <span className="text-xs font-bold text-gray-600">العميل</span>
            {selectedCustomer && Number(selectedCustomer.balance) > 0 && (
              <span className="text-xs text-red-500 font-bold">
                · مديون {fmt(selectedCustomer.balance)}
              </span>
            )}
          </div>
          <div className="relative">
            <input
              value={customerSearch}
              onChange={e => {
                setCustomerSearch(e.target.value)
                setShowCustomerList(true)
                if (!e.target.value) setSelectedCustomer(null)
              }}
              onFocus={() => setShowCustomerList(true)}
              placeholder="زبون عابر (اختياري)..."
              className="input text-sm pr-3 pl-7"
            />
            {selectedCustomer
              ? <button onClick={clearCustomer} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5">
                  <X size={13} />
                </button>
              : <ChevronDown size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            }
          </div>

          {showCustomerList && customerSearch && filteredCustomers.length > 0 && (
            <div className="absolute z-30 top-full mt-1 w-full bg-white rounded-xl shadow-xl border border-gray-100 max-h-44 overflow-y-auto">
              {filteredCustomers.map(c => (
                <button key={c.id} type="button" onClick={() => selectCustomer(c)}
                  className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-50 text-right transition-colors">
                  <span className={`text-xs font-bold ${Number(c.balance) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    {Number(c.balance) > 0
                      ? `مدين: ${fmt(c.balance)}`
                      : Number(c.balance) < 0 ? `دائن: ${fmt(Math.abs(c.balance))}` : '✓'}
                  </span>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{c.name}</p>
                    {c.phone && <p className="text-xs text-gray-400">{c.phone}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* حقل المبلغ المدفوع — يظهر فقط عند اختيار عميل */}
        {selectedCustomer && (
          <div className="mt-2 space-y-2">
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 flex items-center justify-between">
              <span className={`text-xs font-bold ${Number(selectedCustomer.balance) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                {Number(selectedCustomer.balance) > 0
                  ? `رصيد سابق: ${fmt(selectedCustomer.balance)}`
                  : 'حساب سليم ✓'}
              </span>
              <p className="text-sm font-bold text-indigo-900">{selectedCustomer.name}</p>
            </div>

            <div className="flex items-center gap-2">
              <Banknote size={14} className="text-emerald-500 flex-shrink-0" />
              <span className="text-xs font-bold text-gray-600 flex-shrink-0">مدفوع الآن</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountPaid}
                onChange={e => setAmountPaid(e.target.value)}
                placeholder="0.00 (اختياري)"
                className="input text-sm flex-1"
              />
            </div>
          </div>
        )}
      </div>

      {/* عناصر السلة */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {items.map(item => {
          const continuous = isContinuousUnit(item.product)
          const unitShort = getUnitShort(item.product)
          return (
            <div key={item.product.id} className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <div className="flex justify-between items-start mb-2.5">
                <button onClick={() => onRemove(item.product.id)} className="p-1 text-gray-300 hover:text-red-400 flex-shrink-0 transition-colors">
                  <Trash2 size={14} />
                </button>
                <p className="text-sm font-bold text-gray-900 text-right flex-1 mr-1 leading-snug">{item.product.name}</p>
              </div>

              <div className="flex items-center justify-between">
                {continuous ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      max={item.product.stock_quantity}
                      value={item.quantity}
                      onChange={e => onUpdateQty(item.product.id, parseFloat(e.target.value) || 0)}
                      className="w-20 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm font-bold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <span className="text-xs text-gray-400 font-medium">{unitShort}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                      disabled={item.quantity >= item.product.stock_quantity}
                      className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-indigo-50 hover:border-indigo-200 text-gray-600 disabled:opacity-30 transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                    <span className="w-7 text-center text-sm font-bold text-gray-900">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-red-50 hover:border-red-200 text-gray-600 transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                  </div>
                )}

                <div className="text-left">
                  <p className="text-sm font-bold text-gray-900">{fmt(Number(item.product.sell_price) * Number(item.quantity))}</p>
                  <p className="text-xs text-gray-400">{fmt(item.product.sell_price)} / {unitShort}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* الإجمالي وزر الإتمام */}
      <div className="border-t border-gray-100 px-4 py-4 space-y-3 bg-white">
        {/* ملخص المبالغ */}
        {selectedCustomer ? (
          <div className="space-y-1.5 text-sm bg-gray-50 rounded-xl p-3 border border-gray-100">
            <div className="flex justify-between text-gray-600">
              <span className="font-semibold">{fmt(invoiceTotal)}</span>
              <span>إجمالي الفاتورة</span>
            </div>
            {previousBalance > 0 && (
              <div className="flex justify-between text-red-500">
                <span className="font-semibold">+ {fmt(previousBalance)}</span>
                <span>رصيد سابق</span>
              </div>
            )}
            {paid > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span className="font-semibold">- {fmt(paid)}</span>
                <span>مدفوع الآن</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t border-gray-200 pt-1.5 mt-1">
              <span className={remaining > 0 ? 'text-red-600' : 'text-emerald-600'}>
                {fmt(Math.abs(remaining))}
              </span>
              <span className="text-gray-900">{remaining > 0 ? 'المتبقي' : 'رصيد دائن'}</span>
            </div>
          </div>
        ) : (
          <div className="flex justify-between items-center">
            <span className="text-xl font-bold text-indigo-600">{fmt(invoiceTotal)}</span>
            <span className="text-sm font-semibold text-gray-500">الإجمالي</span>
          </div>
        )}

        <button
          onClick={handleCompleteSale}
          disabled={loading}
          className="btn-success w-full flex items-center justify-center gap-2 py-3.5 text-base font-bold rounded-xl"
        >
          {loading
            ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
            : <><Check size={20} /> إتمام البيع</>}
        </button>
      </div>
    </div>
  )
}
