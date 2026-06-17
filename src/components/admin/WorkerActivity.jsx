import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { format, parseISO, startOfDay, subDays } from 'date-fns'
import { Users, ShoppingCart, ArrowDownRight } from 'lucide-react'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

const DATE_OPTS = [
  { value: 'today', label: 'اليوم' },
  { value: 'week',  label: 'آخر 7 أيام' },
  { value: 'month', label: 'آخر 30 يوم' },
  { value: 'all',   label: 'الكل' },
]

export default function WorkerActivity() {
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFilter, setDateFilter] = useState('today')
  const [selected, setSelected] = useState(null)
  const [workerSales, setWorkerSales] = useState([])
  const [workerMoves, setWorkerMoves] = useState([])

  useEffect(() => { fetchData() }, [dateFilter])

  async function fetchData() {
    setLoading(true)
    const today = new Date()
    let startDate = dateFilter === 'today' ? startOfDay(today).toISOString()
      : dateFilter === 'week' ? startOfDay(subDays(today, 7)).toISOString()
      : dateFilter === 'month' ? startOfDay(subDays(today, 30)).toISOString()
      : null

    let sQ = supabase.from('sales').select('created_by,total_price,total_profit,created_at')
    let mQ = supabase.from('stock_movements').select('created_by,type,quantity,created_at')
    if (startDate) { sQ = sQ.gte('created_at', startDate); mQ = mQ.gte('created_at', startDate) }

    const [{ data: sales }, { data: moves }] = await Promise.all([sQ, mQ])
    const map = {}
    ;(sales ?? []).forEach(s => {
      const w = s.created_by
      if (!map[w]) map[w] = { name: w, salesCount: 0, revenue: 0, profit: 0, stockOuts: 0 }
      map[w].salesCount++; map[w].revenue += Number(s.total_price); map[w].profit += Number(s.total_profit)
    })
    ;(moves ?? []).forEach(m => {
      const w = m.created_by
      if (!map[w]) map[w] = { name: w, salesCount: 0, revenue: 0, profit: 0, stockOuts: 0 }
      if (m.type === 'STOCK_OUT') map[w].stockOuts++
    })
    setWorkers(Object.values(map).sort((a, b) => b.revenue - a.revenue))
    setLoading(false); setSelected(null)
  }

  async function selectWorker(name) {
    setSelected(name)
    const today = new Date()
    let startDate = dateFilter === 'today' ? startOfDay(today).toISOString()
      : dateFilter === 'week' ? startOfDay(subDays(today, 7)).toISOString()
      : dateFilter === 'month' ? startOfDay(subDays(today, 30)).toISOString()
      : null
    let sQ = supabase.from('sales').select('*').eq('created_by', name).order('created_at', { ascending: false }).limit(20)
    let mQ = supabase.from('stock_movements').select('*, products(name)').eq('created_by', name).neq('type', 'SALE').order('created_at', { ascending: false }).limit(20)
    if (startDate) { sQ = sQ.gte('created_at', startDate); mQ = mQ.gte('created_at', startDate) }
    const [{ data: ws }, { data: wm }] = await Promise.all([sQ, mQ])
    setWorkerSales(ws ?? []); setWorkerMoves(wm ?? [])
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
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
        <div className="text-right">
          <h1 className="text-2xl font-bold text-gray-900">نشاط العمال</h1>
          <p className="text-sm text-gray-400">{workers.length} عامل نشط</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : workers.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={40} className="mx-auto mb-3 text-gray-200" />
          <p className="text-gray-400 text-sm">لا يوجد نشاط في هذه الفترة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="space-y-2.5">
            {workers.map(w => (
              <button key={w.name} onClick={() => selectWorker(w.name)}
                className={`w-full card p-4 text-right transition-all hover:shadow-md ${
                  selected === w.name ? 'ring-2 ring-indigo-500 shadow-md shadow-indigo-100' : ''
                }`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 text-right">
                    <p className="font-bold text-gray-900">{w.name}</p>
                    <p className="text-xs text-gray-400">{w.salesCount} فاتورة · {w.stockOuts} صادر</p>
                  </div>
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Users size={17} className="text-indigo-600" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-50 rounded-lg p-2 text-right">
                    <p className="text-gray-400">الإيراد</p>
                    <p className="font-bold text-gray-900 mt-0.5">{fmt(w.revenue)}</p>
                  </div>
                  <div className="bg-emerald-50 rounded-lg p-2 text-right">
                    <p className="text-emerald-500 text-xs">الربح</p>
                    <p className="font-bold text-emerald-700 mt-0.5">{fmt(w.profit)}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2">
            {!selected ? (
              <div className="card p-12 text-center h-full flex items-center justify-center">
                <div>
                  <Users size={40} className="mx-auto mb-3 text-gray-200" />
                  <p className="text-gray-400 text-sm">اختر عاملاً لعرض تفاصيله</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="card p-5">
                  <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 justify-end text-sm">
                    آخر مبيعات {selected} <ShoppingCart size={15} className="text-indigo-500" />
                  </h3>
                  <div className="space-y-0.5 max-h-60 overflow-y-auto">
                    {workerSales.length === 0
                      ? <p className="text-sm text-gray-400 text-center py-4">لا توجد مبيعات</p>
                      : workerSales.map(s => (
                        <div key={s.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0 text-sm">
                          <div className="text-left">
                            <p className="font-semibold text-gray-900">{fmt(s.total_price)}</p>
                            <p className="text-xs text-emerald-600">{fmt(s.total_profit)} ربح</p>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-900 font-medium">{s.customer_name || 'زبون عابر'}</p>
                            <p className="text-xs text-gray-400">{format(parseISO(s.created_at), 'MM/dd HH:mm')}</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="card p-5">
                  <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 justify-end text-sm">
                    عمليات المخزون <ArrowDownRight size={15} className="text-red-400" />
                  </h3>
                  <div className="space-y-0.5 max-h-60 overflow-y-auto">
                    {workerMoves.length === 0
                      ? <p className="text-sm text-gray-400 text-center py-4">لا توجد عمليات</p>
                      : workerMoves.map(m => (
                        <div key={m.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0 text-sm">
                          <span className={`font-bold ${m.type === 'STOCK_IN' ? 'text-emerald-600' : 'text-red-500'}`}>
                            {m.type === 'STOCK_IN' ? '+' : '-'}{Number(m.quantity).toFixed(2)}
                          </span>
                          <div className="text-right">
                            <p className="text-gray-900 font-medium">{m.products?.name ?? 'محذوف'}</p>
                            <p className="text-xs text-gray-400">{m.note} · {format(parseISO(m.created_at), 'MM/dd HH:mm')}</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
