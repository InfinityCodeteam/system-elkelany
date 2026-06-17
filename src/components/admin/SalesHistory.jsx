import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal from '../shared/Modal'
import { format, parseISO, startOfDay, endOfDay, subDays } from 'date-fns'
import { Search, Eye, ShoppingBag } from 'lucide-react'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

const DATE_OPTS = [
  { value: 'today', label: 'اليوم' },
  { value: 'week',  label: '7 أيام' },
  { value: 'month', label: '30 يوم' },
  { value: 'all',   label: 'الكل' },
]

export default function SalesHistory() {
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('today')
  const [detailSale, setDetailSale] = useState(null)
  const [detailItems, setDetailItems] = useState([])

  useEffect(() => { fetchSales() }, [dateFilter])

  async function fetchSales() {
    setLoading(true)
    const today = new Date()
    let q = supabase.from('sales').select('*').order('created_at', { ascending: false })
    if (dateFilter === 'today') q = q.gte('created_at', startOfDay(today).toISOString()).lte('created_at', endOfDay(today).toISOString())
    else if (dateFilter === 'week') q = q.gte('created_at', startOfDay(subDays(today, 7)).toISOString())
    else if (dateFilter === 'month') q = q.gte('created_at', startOfDay(subDays(today, 30)).toISOString())
    const { data } = await q.limit(300)
    setSales(data ?? [])
    setLoading(false)
  }

  async function openDetail(sale) {
    setDetailSale(sale)
    const { data } = await supabase.from('sale_items').select('*, products(name,unit_type)').eq('sale_id', sale.id)
    setDetailItems(data ?? [])
  }

  const filtered = sales.filter(s => {
    const q = search.toLowerCase()
    return !q || (s.customer_name ?? '').toLowerCase().includes(q) || (s.created_by ?? '').toLowerCase().includes(q)
  })

  const totalRevenue = filtered.reduce((s, r) => s + Number(r.total_price), 0)
  const totalProfit = filtered.reduce((s, r) => s + Number(r.total_profit), 0)

  return (
    <div className="space-y-5">
      <div className="text-right">
        <h1 className="text-2xl font-bold text-gray-900">سجل المبيعات</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {filtered.length} فاتورة · {fmt(totalRevenue)} إيراد · {fmt(totalProfit)} ربح
        </p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالعميل أو البائع..." className="input pr-9" />
        </div>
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

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'إجمالي الفواتير', value: `${filtered.length}`, unit: 'فاتورة' },
          { label: 'إجمالي الإيرادات', value: fmt(totalRevenue) },
          { label: 'إجمالي الأرباح', value: fmt(totalProfit), color: 'text-emerald-600' },
        ].map(c => (
          <div key={c.label} className="card p-4 text-center">
            <p className="text-xs text-gray-400 font-semibold">{c.label}</p>
            <p className={`text-xl font-bold mt-1 ${c.color ?? 'text-gray-900'}`}>
              {c.value} {c.unit && <span className="text-sm font-medium text-gray-400">{c.unit}</span>}
            </p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-right">
                <th className="table-header px-4 py-3.5">#</th>
                <th className="table-header px-4 py-3.5">العميل</th>
                <th className="table-header px-4 py-3.5">البائع</th>
                <th className="table-header px-4 py-3.5 text-left">الإيراد</th>
                <th className="table-header px-4 py-3.5 text-left">الربح</th>
                <th className="table-header px-4 py-3.5 text-left">التاريخ</th>
                <th className="table-header px-4 py-3.5 text-center">تفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12">
                  <ShoppingBag size={36} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-gray-400 text-sm">لا توجد مبيعات</p>
                </td></tr>
              ) : filtered.map((sale, i) => (
                <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-300 font-mono text-xs">{filtered.length - i}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900 text-right">{sale.customer_name || 'زبون عابر'}</td>
                  <td className="px-4 py-3 text-gray-400 text-right text-xs">{sale.created_by}</td>
                  <td className="px-4 py-3 text-left font-semibold text-gray-900">{fmt(sale.total_price)}</td>
                  <td className="px-4 py-3 text-left font-semibold text-emerald-600">{fmt(sale.total_profit)}</td>
                  <td className="px-4 py-3 text-left text-gray-400 text-xs">
                    <div>{format(parseISO(sale.created_at), 'yyyy/MM/dd')}</div>
                    <div>{format(parseISO(sale.created_at), 'HH:mm')}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => openDetail(sale)} className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50 transition-colors">
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!detailSale} onClose={() => { setDetailSale(null); setDetailItems([]) }} title={`فاتورة — ${detailSale?.customer_name || 'زبون عابر'}`} size="lg">
        {detailSale && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: 'رقم الفاتورة', val: detailSale.id.slice(0, 8).toUpperCase() },
                { label: 'البائع', val: detailSale.created_by },
                { label: 'التاريخ', val: format(parseISO(detailSale.created_at), 'yyyy/MM/dd HH:mm') },
                { label: 'العميل', val: detailSale.customer_name || 'زبون عابر' },
              ].map(r => (
                <div key={r.label} className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-right">
                  <p className="text-gray-400 text-xs">{r.label}</p>
                  <p className="font-semibold text-gray-900 mt-0.5">{r.val}</p>
                </div>
              ))}
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 rounded-xl">
                <tr className="text-right">
                  <th className="table-header px-3 py-2.5 rounded-r-xl">المنتج</th>
                  <th className="table-header px-3 py-2.5 text-left">الكمية</th>
                  <th className="table-header px-3 py-2.5 text-left">السعر</th>
                  <th className="table-header px-3 py-2.5 text-left">الإجمالي</th>
                  <th className="table-header px-3 py-2.5 text-left rounded-l-xl">الربح</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {detailItems.map(item => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 text-gray-900 text-right">{item.products?.name ?? 'منتج محذوف'}</td>
                    <td className="px-3 py-2.5 text-left text-gray-600">
                      {Number(item.quantity).toFixed(item.products?.unit_type === 'meter' ? 2 : 0)} {item.products?.unit_type === 'meter' ? 'م' : 'ق'}
                    </td>
                    <td className="px-3 py-2.5 text-left text-gray-600">{fmt(item.price)}</td>
                    <td className="px-3 py-2.5 text-left font-semibold">{fmt(Number(item.price) * Number(item.quantity))}</td>
                    <td className="px-3 py-2.5 text-left text-emerald-600 font-semibold">{fmt(Number(item.profit) * Number(item.quantity))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-gray-200">
                <tr>
                  <td colSpan={3} className="px-3 py-2.5 text-right font-bold text-gray-900">الإجمالي</td>
                  <td className="px-3 py-2.5 text-left font-bold text-gray-900">{fmt(detailSale.total_price)}</td>
                  <td className="px-3 py-2.5 text-left font-bold text-emerald-600">{fmt(detailSale.total_profit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Modal>
    </div>
  )
}
