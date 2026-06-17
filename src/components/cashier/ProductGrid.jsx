import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Search, Package, RefreshCw, CheckCircle2 } from 'lucide-react'
import { getUnitLabel, getUnitShort, formatQty } from '../../lib/units'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

function stockStatus(p) {
  const qty = Number(p.stock_quantity)
  if (qty <= 0) return { label: 'نفد',     dot: 'bg-red-400',    text: 'text-red-500' }
  if (qty <= 5) return { label: `${formatQty(qty, p)} ${getUnitShort(p)}`, dot: 'bg-amber-400', text: 'text-amber-600' }
  return {        label: `${formatQty(qty, p)} ${getUnitShort(p)}`, dot: 'bg-emerald-400', text: 'text-emerald-600' }
}

export default function ProductGrid({ onAddToCart, cartItems }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [selectedCat, setSelectedCat] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase.from('products').select('*, categories(name)').order('name'),
      supabase.from('categories').select('*').order('name'),
    ])
    setProducts(prods ?? [])
    setCategories(cats ?? [])
    setLoading(false)
  }

  const cartMap = Object.fromEntries(cartItems.map(i => [i.product.id, i.quantity]))

  const filtered = products.filter(p => {
    const ms = p.name.toLowerCase().includes(search.toLowerCase())
    const mc = !selectedCat || p.category_id === selectedCat
    return ms && mc
  })

  return (
    <div className="flex flex-col h-full">
      {/* شريط البحث */}
      <div className="px-4 py-3 space-y-2.5 border-b border-gray-100 bg-white">
        <div className="flex gap-2">
          <button onClick={fetchData}
            className="p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:bg-gray-50 hover:text-gray-600 flex-shrink-0 transition-colors"
            title="تحديث">
            <RefreshCw size={15} />
          </button>
          <div className="relative flex-1">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث عن منتج..."
              className="input pr-9"
            />
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCat('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex-shrink-0 transition-all ${
              !selectedCat ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            الكل
          </button>
          {categories.map(cat => (
            <button key={cat.id} onClick={() => setSelectedCat(selectedCat === cat.id ? '' : cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex-shrink-0 transition-all ${
                selectedCat === cat.id ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* شبكة المنتجات */}
      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Package size={40} className="mx-auto mb-3 text-gray-200" />
            <p className="text-sm">{search ? 'لا توجد منتجات تطابق البحث' : 'لا توجد منتجات'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {filtered.map(p => {
              const inCart = cartMap[p.id] ?? 0
              const status = stockStatus(p)
              const isOut = Number(p.stock_quantity) <= 0
              const unitLabel = getUnitLabel(p)
              const unitShort = getUnitShort(p)

              return (
                <button
                  key={p.id}
                  onClick={() => !isOut && onAddToCart(p)}
                  disabled={isOut}
                  className={`relative text-right rounded-2xl border-2 transition-all active:scale-95 overflow-hidden flex flex-col ${
                    isOut
                      ? 'border-gray-100 opacity-40 cursor-not-allowed bg-gray-50'
                      : inCart > 0
                        ? 'border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100'
                        : 'border-gray-100 bg-white hover:border-indigo-200 hover:shadow-md hover:shadow-gray-100'
                  }`}
                >
                  {/* شارة الكمية في السلة */}
                  {inCart > 0 && (
                    <div className="absolute top-2 left-2 min-w-[24px] h-6 bg-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold z-10 px-1.5 shadow-sm">
                      {formatQty(inCart, p)}
                    </div>
                  )}

                  <div className="flex flex-col flex-1 p-3">
                    {/* صورة / أيقونة المنتج */}
                    <div className={`w-full aspect-square rounded-xl flex flex-col items-center justify-center mb-2.5 overflow-hidden ${
                      inCart > 0 ? 'bg-indigo-100' : 'bg-gray-50'
                    }`}>
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          onError={e => {
                            e.target.style.display = 'none'
                            e.target.nextSibling?.style && (e.target.nextSibling.style.display = 'flex')
                          }}
                        />
                      ) : null}
                      {(!p.image_url || true) && (
                        <div className={`w-full h-full flex-col items-center justify-center ${p.image_url ? 'hidden' : 'flex'}`}>
                          {inCart > 0
                            ? <CheckCircle2 size={28} className="text-indigo-500" />
                            : <Package size={28} className="text-gray-300" />}
                          <span className={`text-xs font-bold mt-1 ${inCart > 0 ? 'text-indigo-500' : 'text-gray-400'}`}>
                            {unitLabel}
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs font-bold text-gray-900 leading-snug line-clamp-2 min-h-[2.5rem] text-right">{p.name}</p>
                    {p.categories?.name && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate text-right">{p.categories.name}</p>
                    )}

                    <div className="mt-auto pt-2">
                      <p className="text-sm font-bold text-indigo-600">
                        {fmt(p.sell_price)}
                        <span className="text-xs text-gray-400 font-normal"> /{unitShort}</span>
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${status.dot}`} />
                        <span className={`text-xs font-bold ${status.text}`}>{status.label}</span>
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
