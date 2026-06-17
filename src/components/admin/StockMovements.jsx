import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { format, parseISO, startOfDay, endOfDay, subDays } from 'date-fns'
import { Search, ArrowUpRight, ArrowDownRight, ShoppingCart, ArrowUpDown } from 'lucide-react'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

const TYPE_CONFIG = {
  SALE:      { label: 'بيع',  color: 'bg-blue-100 text-blue-700',    icon: ShoppingCart },
  STOCK_IN:  { label: 'وارد', color: 'bg-emerald-100 text-emerald-700', icon: ArrowUpRight },
  STOCK_OUT: { label: 'صادر', color: 'bg-red-100 text-red-700',      icon: ArrowDownRight },
}

const DATE_OPTS = [
  { value: 'today', label: 'اليوم' },
  { value: 'week',  label: '7 أيام' },
  { value: 'month', label: '30 يوم' },
  { value: 'all',   label: 'الكل' },
]

export default function StockMovements() {
  const [movements, setMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('today')

  useEffect(() => { fetchMovements() }, [dateFilter, typeFilter])

  async function fetchMovements() {
    setLoading(true)
    const today = new Date()
    let q = supabase.from('stock_movements').select('*, products(name,unit_type)').order('created_at', { ascending: false })
    if (dateFilter === 'today') q = q.gte('created_at', startOfDay(today).toISOString()).lte('created_at', endOfDay(today).toISOString())
    else if (dateFilter === 'week') q = q.gte('created_at', startOfDay(subDays(today, 7)).toISOString())
    else if (dateFilter === 'month') q = q.gte('created_at', startOfDay(subDays(today, 30)).toISOString())
    if (typeFilter) q = q.eq('type', typeFilter)
    const { data } = await q.limit(300)
    setMovements(data ?? [])
    setLoading(false)
  }

  const filtered = movements.filter(m => {
    const q = search.toLowerCase()
    return !q || (m.products?.name ?? '').toLowerCase().includes(q) || (m.created_by ?? '').toLowerCase().includes(q) || (m.note ?? '').toLowerCase().includes(q)
  })

  return (
    <div className="space-y-5">
      <div className="text-right">
        <h1 className="text-2xl font-bold text-gray-900">حركات المخزون</h1>
        <p className="text-sm text-gray-400">{filtered.length} حركة</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." className="input pr-9" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="input w-auto">
          <option value="">كل الأنواع</option>
          <option value="SALE">بيع</option>
          <option value="STOCK_IN">وارد</option>
          <option value="STOCK_OUT">صادر</option>
        </select>
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {DATE_OPTS.map(opt => (
            <button key={opt.value} onClick={() => setDateFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                dateFilter === opt.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-right">
                <th className="table-header px-4 py-3.5">النوع</th>
                <th className="table-header px-4 py-3.5">المنتج</th>
                <th className="table-header px-4 py-3.5 text-left">الكمية</th>
                <th className="table-header px-4 py-3.5 text-left">سعر الوحدة</th>
                <th className="table-header px-4 py-3.5 text-left">الإجمالي</th>
                <th className="table-header px-4 py-3.5">بواسطة</th>
                <th className="table-header px-4 py-3.5">ملاحظة</th>
                <th className="table-header px-4 py-3.5 text-left">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <ArrowUpDown size={36} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-gray-400 text-sm">لا توجد حركات</p>
                </td></tr>
              ) : filtered.map(m => {
                const cfg = TYPE_CONFIG[m.type] ?? TYPE_CONFIG.STOCK_OUT
                const Icon = cfg.icon
                const isMetered = m.products?.unit_type === 'meter'
                return (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${cfg.color}`}>
                        <Icon size={11} /> {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900 text-right">{m.products?.name ?? 'محذوف'}</td>
                    <td className="px-4 py-3 text-left font-bold">
                      <span className={m.type === 'STOCK_IN' ? 'text-emerald-600' : 'text-red-500'}>
                        {m.type === 'STOCK_IN' ? '+' : '-'}{Number(m.quantity).toFixed(isMetered ? 2 : 0)} {isMetered ? 'م' : 'ق'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-left text-gray-500 text-sm">{fmt(m.unit_price)}</td>
                    <td className="px-4 py-3 text-left font-semibold text-gray-900">{fmt(m.total_price)}</td>
                    <td className="px-4 py-3 text-gray-400 text-right text-xs">{m.created_by}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs text-right max-w-[120px] truncate">{m.note ?? '—'}</td>
                    <td className="px-4 py-3 text-left text-gray-400 text-xs">
                      <div>{format(parseISO(m.created_at), 'yyyy/MM/dd')}</div>
                      <div>{format(parseISO(m.created_at), 'HH:mm')}</div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
