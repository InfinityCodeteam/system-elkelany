import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Search, Plus, Package } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { getUnitLabel, formatQty, getUnitStep, UNIT_OPTIONS } from '../../lib/units'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

export default function StockIn() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState([])

  useEffect(() => { fetchProducts(); fetchHistory() }, [])

  async function fetchProducts() {
    const { data } = await supabase.from('products')
      .select('id,name,buy_price,sell_price,stock_quantity,unit_type,categories(name)')
      .order('name')
    setProducts(data ?? [])
  }

  async function fetchHistory() {
    const { data } = await supabase.from('stock_movements')
      .select('*, products(name,unit_type)')
      .eq('type', 'STOCK_IN')
      .order('created_at', { ascending: false })
      .limit(20)
    setHistory(data ?? [])
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const qty = parseFloat(quantity)
    if (!selected) return toast.error('اختر منتجاً أولاً')
    if (!qty || qty <= 0) return toast.error('أدخل كمية صحيحة')
    setSaving(true)
    const { error } = await supabase.rpc('create_stock_in', {
      p_product_id: selected.id,
      p_quantity: qty,
      p_unit_price: Number(unitPrice) || Number(selected.buy_price),
      p_created_by: 'Admin',
      p_note: note || `إضافة مخزون — ${qty} ${selected.unit_type === 'meter' ? 'متر' : 'قطعة'}`,
    })
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success(`تمت إضافة ${qty} ${selected.unit_type === 'meter' ? 'متر' : 'قطعة'} من "${selected.name}"`)
    fetchProducts(); fetchHistory()
    setSelected(null); setQuantity(''); setNote('')
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-5">
      <div className="text-right">
        <h1 className="text-2xl font-bold text-gray-900">إضافة مخزون</h1>
        <p className="text-sm text-gray-400">تسجيل البضاعة الواردة من الموردين</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* قائمة المنتجات */}
        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-3 text-right text-sm">اختر المنتج</h3>
          <div className="relative mb-3">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." className="input pr-9" />
          </div>
          <div className="space-y-0.5 max-h-96 overflow-y-auto">
            {filtered.map(p => (
              <button key={p.id}
                onClick={() => { setSelected(p); setQuantity(''); setUnitPrice(String(p.buy_price)); setNote('') }}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-right transition-colors ${
                  selected?.id === p.id ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-gray-50'
                }`}>
                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <Package size={13} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <p className="font-semibold text-gray-900 truncate text-sm">{p.name}</p>
                  <p className="text-xs text-gray-400">
                    {formatQty(p.stock_quantity, p)} {getUnitLabel(p)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* نموذج الإضافة */}
        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-4 text-right text-sm">بيانات الإضافة</h3>
          {!selected ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <Package size={40} className="mb-3 text-gray-200" />
              <p className="text-sm">اختر منتجاً أولاً</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-right">
                <p className="font-bold text-indigo-900 text-sm">{selected.name}</p>
                <p className="text-xs text-indigo-500 mt-0.5">
                  المخزون: {formatQty(selected.stock_quantity, selected)} {getUnitLabel(selected)}
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                  الكمية ({getUnitLabel(selected)}) *
                </label>
                <input type="number" min="0.01" step={getUnitStep(selected)}
                  value={quantity} onChange={e => setQuantity(e.target.value)} className="input" placeholder="0" autoFocus />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                  سعر الشراء / {getUnitLabel(selected)}
                </label>
                <input type="number" min="0" step="0.01" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="input" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">ملاحظة</label>
                <input value={note} onChange={e => setNote(e.target.value)} className="input" placeholder="مثال: شحنة مورد يناير" />
              </div>
              {quantity && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm text-right">
                  <p className="text-emerald-700 font-semibold">التكلفة: {fmt(Number(unitPrice || 0) * Number(quantity || 0))}</p>
                  <p className="text-emerald-600 text-xs mt-0.5">
                    المخزون بعد الإضافة: {formatQty(Number(selected.stock_quantity) + Number(quantity || 0), selected)} {getUnitLabel(selected)}
                  </p>
                </div>
              )}
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="btn-success flex-1 flex items-center justify-center gap-2">
                  <Plus size={15} /> {saving ? 'جاري الحفظ…' : 'إضافة للمخزون'}
                </button>
                <button type="button" onClick={() => setSelected(null)} className="btn-secondary">مسح</button>
              </div>
            </form>
          )}
        </div>

        {/* آخر إضافات */}
        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-3 text-right text-sm">آخر الإضافات</h3>
          <div className="space-y-0.5 max-h-[500px] overflow-y-auto">
            {history.length === 0
              ? <p className="text-sm text-gray-400 text-center py-8">لا يوجد سجل بعد</p>
              : history.map(m => (
                <div key={m.id} className="py-2.5 border-b border-gray-50 last:border-0 text-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-emerald-600 font-bold flex-shrink-0 text-xs">
                      +{Number(m.quantity).toFixed(m.products?.unit_type === 'meter' ? 2 : 0)} {m.products?.unit_type === 'meter' ? 'م' : 'ق'}
                    </span>
                    <p className="font-semibold text-gray-900 truncate flex-1 mx-2 text-right text-xs">{m.products?.name ?? 'محذوف'}</p>
                  </div>
                  <div className="flex justify-between mt-0.5">
                    <p className="text-xs text-gray-400">{format(parseISO(m.created_at), 'MM/dd HH:mm')}</p>
                    <p className="text-xs text-gray-400 text-right truncate max-w-[50%]">{m.note ?? '—'}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
