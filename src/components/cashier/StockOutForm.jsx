import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Search, Package, AlertTriangle, X } from 'lucide-react'
import { getUnitLabel, getUnitShort, formatQty, isContinuousUnit, getUnitStep } from '../../lib/units'

const REASONS = [
  { value: 'damage',   label: 'تالف / معيب' },
  { value: 'usage',    label: 'استخدام داخلي' },
  { value: 'transfer', label: 'نقل لفرع آخر' },
  { value: 'expired',  label: 'منتهي الصلاحية' },
  { value: 'other',    label: 'سبب آخر' },
]

export default function StockOutForm({ workerName }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('damage')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [showList, setShowList] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => { fetchProducts() }, [])

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowList(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function fetchProducts() {
    const { data } = await supabase
      .from('products')
      .select('id,name,sell_price,buy_price,stock_quantity,unit_type,unit_label,categories(name)')
      .gt('stock_quantity', 0)
      .order('name')
    setProducts(data ?? [])
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))

  function selectProduct(p) {
    setSelected(p)
    setSearch(p.name)
    setShowList(false)
    setQuantity('')
  }

  function clearSelected() {
    setSelected(null)
    setSearch('')
    setQuantity('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const qty = parseFloat(quantity)
    if (!selected) return toast.error('اختر منتجاً أولاً')
    if (!qty || qty <= 0) return toast.error('أدخل كمية صحيحة')
    if (qty > Number(selected.stock_quantity)) {
      return toast.error(`المتاح فقط: ${formatQty(selected.stock_quantity, selected)} ${getUnitLabel(selected)}`)
    }

    setSaving(true)
    const reasonLabel = REASONS.find(r => r.value === reason)?.label ?? reason
    const { error } = await supabase.rpc('create_stock_out', {
      p_product_id: selected.id,
      p_quantity: qty,
      p_unit_price: selected.sell_price,
      p_created_by: workerName,
      p_note: note || reasonLabel,
    })
    setSaving(false)

    if (error) return toast.error(error.message)

    toast.success(`تم صرف ${qty} ${getUnitLabel(selected)} من "${selected.name}"`)
    setSelected(null); setSearch(''); setQuantity(''); setNote(''); setReason('damage')
    fetchProducts()
  }

  const remainingAfter = selected && quantity
    ? Number(selected.stock_quantity) - parseFloat(quantity || 0)
    : null

  return (
    <div className="p-4 max-w-lg mx-auto">
      <div className="card p-6 shadow-md">
        <div className="flex items-center gap-3 mb-6 justify-end">
          <div className="text-right">
            <h2 className="text-lg font-bold text-gray-900">خروج مخزون</h2>
            <p className="text-sm text-gray-500">تسجيل صرف بضاعة</p>
          </div>
          <div className="w-11 h-11 bg-red-50 rounded-2xl flex items-center justify-center flex-shrink-0 border border-red-100">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* بحث المنتج */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">المنتج *</label>
            <div className="relative" ref={searchRef}>
              <div className="relative">
                <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={e => { setSearch(e.target.value); setShowList(true); if (!e.target.value) setSelected(null) }}
                  onFocus={() => setShowList(true)}
                  placeholder="ابحث عن منتج..."
                  className="input pr-9 pl-8"
                  autoComplete="off"
                />
                {selected && (
                  <button type="button" onClick={clearSelected}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5">
                    <X size={14} />
                  </button>
                )}
              </div>

              {showList && search && filtered.length > 0 && (
                <div className="absolute z-30 top-full mt-1 w-full bg-white rounded-xl shadow-xl border border-gray-100 max-h-52 overflow-y-auto">
                  {filtered.map(p => (
                    <button key={p.id} type="button" onClick={() => selectProduct(p)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 text-right transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Package size={13} className="text-gray-500" />
                      </div>
                      <div className="flex-1 min-w-0 text-right">
                        <p className="text-sm font-bold text-gray-900 truncate">{p.name}</p>
                        <p className="text-xs text-gray-400">
                          {formatQty(p.stock_quantity, p)} {getUnitLabel(p)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {selected && (
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-3.5 text-sm text-right">
              <p className="font-bold text-orange-800">{selected.name}</p>
              <p className="text-orange-600 text-xs mt-0.5">
                المتاح: <strong>{formatQty(selected.stock_quantity, selected)}</strong> {getUnitLabel(selected)}
                {selected.categories?.name && <span className="text-orange-400 mr-2">· {selected.categories.name}</span>}
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">
              الكمية ({selected ? getUnitLabel(selected) : 'وحدة'}) *
            </label>
            <input
              type="number"
              min="0.01"
              step={selected ? getUnitStep(selected) : '1'}
              max={selected?.stock_quantity}
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              className="input"
              placeholder={selected ? `الحد الأقصى: ${formatQty(selected.stock_quantity, selected)}` : 'اختر منتجاً أولاً'}
              disabled={!selected}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">السبب *</label>
            <select value={reason} onChange={e => setReason(e.target.value)} className="input">
              {REASONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">ملاحظات إضافية</label>
            <textarea value={note} onChange={e => setNote(e.target.value)}
              className="input h-20 resize-none" placeholder="تفاصيل إضافية..." />
          </div>

          {selected && quantity && parseFloat(quantity) > 0 && parseFloat(quantity) <= Number(selected.stock_quantity) && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-3.5 text-sm text-right">
              <p className="text-red-700 font-bold">
                سيتم خصم <strong>{quantity}</strong> {getUnitLabel(selected)} من "{selected.name}"
              </p>
              <p className="text-red-400 text-xs mt-0.5">
                المتبقي: <span className={`font-bold ${(remainingAfter ?? 0) <= 0 ? 'text-red-700' : (remainingAfter ?? 0) <= 5 ? 'text-amber-600' : 'text-gray-700'}`}>
                  {formatQty(remainingAfter ?? 0, selected)}
                </span> {getUnitLabel(selected)}
              </p>
            </div>
          )}

          <button type="submit" disabled={saving || !selected || !quantity}
            className="btn-danger w-full py-3 text-base font-bold flex items-center justify-center gap-2">
            {saving
              ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
              : <><AlertTriangle size={18} /> تسجيل الخروج</>}
          </button>
        </form>
      </div>
    </div>
  )
}
