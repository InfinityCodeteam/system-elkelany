import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts'
import { format, subDays, parseISO, startOfDay, endOfDay } from 'date-fns'
import {
  TrendingUp, DollarSign, Package, AlertTriangle, ShoppingCart, Users,
  RefreshCw, CreditCard, UserCheck,
} from 'lucide-react'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

function StatCard({ label, value, icon: Icon, color, bg, sub }) {
  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className={`p-2.5 rounded-xl flex-shrink-0 ${bg}`}>
          <Icon size={20} className={color} />
        </div>
        <div className="flex-1 text-right">
          <p className="text-xs font-semibold text-gray-400">{label}</p>
          <p className="text-xl font-bold text-gray-900 mt-0.5 leading-tight">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState({ sales: 0, revenue: 0, profit: 0, stockValue: 0, customers: 0, totalDebt: 0 })
  const [revenueData, setRevenueData] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [topCustomers, setTopCustomers] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [recentSales, setRecentSales] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    await Promise.all([
      fetchStats(), fetchRevenueData(), fetchTopProducts(),
      fetchLowStock(), fetchRecentSales(), fetchTopCustomers(),
    ])
    setLoading(false)
  }

  async function fetchStats() {
    const today = new Date()
    const start = startOfDay(today).toISOString()
    const end = endOfDay(today).toISOString()
    const [salesRes, productRes, custRes] = await Promise.all([
      supabase.from('sales').select('total_price,total_profit').gte('created_at', start).lte('created_at', end),
      supabase.from('products').select('buy_price,stock_quantity'),
      supabase.from('customers').select('id,balance'),
    ])
    const rev   = (salesRes.data ?? []).reduce((s, r) => s + Number(r.total_price), 0)
    const prof  = (salesRes.data ?? []).reduce((s, r) => s + Number(r.total_profit), 0)
    const sv    = (productRes.data ?? []).reduce((s, r) => s + Number(r.buy_price) * Number(r.stock_quantity), 0)
    const debt  = (custRes.data ?? []).filter(c => Number(c.balance) > 0).reduce((s, c) => s + Number(c.balance), 0)
    setStats({ sales: salesRes.data?.length ?? 0, revenue: rev, profit: prof, stockValue: sv, customers: custRes.data?.length ?? 0, totalDebt: debt })
  }

  async function fetchRevenueData() {
    const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i))
    const { data } = await supabase
      .from('sales').select('created_at,total_price,total_profit')
      .gte('created_at', startOfDay(days[0]).toISOString())
      .lte('created_at', endOfDay(days[6]).toISOString())
    const grouped = {}
    days.forEach(d => { grouped[format(d, 'yyyy-MM-dd')] = { date: format(d, 'M/d'), revenue: 0, profit: 0 } })
    ;(data ?? []).forEach(s => {
      const key = format(parseISO(s.created_at), 'yyyy-MM-dd')
      if (grouped[key]) { grouped[key].revenue += Number(s.total_price); grouped[key].profit += Number(s.total_profit) }
    })
    setRevenueData(Object.values(grouped))
  }

  async function fetchTopProducts() {
    const { data } = await supabase.from('sale_items').select('product_id,quantity,products(name)').limit(500)
    const map = {}
    ;(data ?? []).forEach(item => {
      const k = item.product_id
      if (!map[k]) map[k] = { name: item.products?.name ?? '—', qty: 0 }
      map[k].qty += Number(item.quantity)
    })
    setTopProducts(
      Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 7)
        .map(p => ({ name: p.name.length > 14 ? p.name.slice(0, 14) + '…' : p.name, qty: Number(p.qty.toFixed(1)) }))
    )
  }

  async function fetchTopCustomers() {
    const { data } = await supabase
      .from('customers').select('id,name,balance')
      .gt('balance', 0).order('balance', { ascending: false }).limit(5)
    setTopCustomers(data ?? [])
  }

  async function fetchLowStock() {
    const { data } = await supabase.from('products')
      .select('id,name,stock_quantity,unit_type,unit_label')
      .lte('stock_quantity', 5).order('stock_quantity').limit(8)
    setLowStock(data ?? [])
  }

  async function fetchRecentSales() {
    const { data } = await supabase.from('sales')
      .select('id,customer_name,total_price,total_profit,created_by,created_at')
      .order('created_at', { ascending: false }).limit(8)
    setRecentSales(data ?? [])
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-indigo-600 border-t-transparent" />
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={fetchAll} className="btn-secondary text-sm flex items-center gap-1.5">
          <RefreshCw size={14} /> تحديث
        </button>
        <div className="text-right">
          <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
          <p className="text-sm text-gray-400 mt-0.5">{format(new Date(), 'EEEE d MMMM yyyy')}</p>
        </div>
      </div>

      {/* إحصاء اليوم */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="مبيعات اليوم"    value={stats.sales}           icon={ShoppingCart} color="text-indigo-600" bg="bg-indigo-50"  sub="فاتورة" />
        <StatCard label="إيرادات اليوم"   value={fmt(stats.revenue)}    icon={DollarSign}   color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard label="أرباح اليوم"     value={fmt(stats.profit)}     icon={TrendingUp}   color="text-blue-600"   bg="bg-blue-50" />
        <StatCard label="قيمة المخزون"    value={fmt(stats.stockValue)} icon={Package}      color="text-purple-600" bg="bg-purple-50" sub="بسعر الشراء" />
        <StatCard label="إجمالي المديونيات" value={fmt(stats.totalDebt)} icon={CreditCard}  color="text-red-600"    bg="bg-red-50" />
        <StatCard label="العملاء"          value={stats.customers}       icon={Users}        color="text-amber-600"  bg="bg-amber-50" sub="مسجل" />
      </div>

      {/* الرسوم البيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-bold text-gray-900 mb-4 text-right text-sm">الإيرادات والأرباح — آخر 7 أيام</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pro" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fontFamily: 'Cairo', fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v, name) => [fmt(v), name === 'revenue' ? 'إيرادات' : 'أرباح']}
                contentStyle={{ borderRadius: '12px', border: '1px solid #f3f4f6', fontSize: '12px', fontFamily: 'Cairo' }}
              />
              <Area type="monotone" dataKey="revenue" name="إيرادات" stroke="#6366f1" fill="url(#rev)" strokeWidth={2.5} dot={false} />
              <Area type="monotone" dataKey="profit" name="أرباح" stroke="#10b981" fill="url(#pro)" strokeWidth={2.5} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-4 text-right text-sm">الأكثر مبيعاً</h3>
          {topProducts.length === 0
            ? <p className="text-sm text-gray-400 text-center py-10">لا توجد بيانات بعد</p>
            : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={topProducts} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fontFamily: 'Cairo', fill: '#6b7280' }} width={85} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #f3f4f6', fontSize: '12px', fontFamily: 'Cairo' }} />
                  <Bar dataKey="qty" name="الكمية" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
        </div>
      </div>

      {/* تنبيهات + مديونيات + آخر مبيعات */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* تنبيهات المخزون */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${lowStock.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {lowStock.length > 0 ? `${lowStock.length} منتج` : 'جيد'}
            </span>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-gray-900 text-sm">تنبيهات المخزون</h3>
              <AlertTriangle size={15} className={lowStock.length > 0 ? 'text-amber-500' : 'text-gray-300'} />
            </div>
          </div>
          {lowStock.length === 0
            ? <p className="text-sm text-gray-400 text-center py-6">مستويات المخزون جيدة ✓</p>
            : lowStock.map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className={`font-bold text-sm ${Number(p.stock_quantity) <= 0 ? 'text-red-600' : 'text-amber-600'}`}>
                  {Number(p.stock_quantity).toFixed(0)}
                </span>
                <span className="text-xs text-gray-700 truncate max-w-[70%] text-right">{p.name}</span>
              </div>
            ))}
        </div>

        {/* أعلى مديونيات */}
        <div className="card p-5">
          <div className="flex items-center gap-1.5 justify-end mb-4">
            <h3 className="font-bold text-gray-900 text-sm">أكبر المديونيات</h3>
            <UserCheck size={15} className="text-red-400" />
          </div>
          {topCustomers.length === 0
            ? <p className="text-sm text-gray-400 text-center py-6">لا توجد مديونيات</p>
            : topCustomers.map((c, i) => (
              <div key={c.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="font-bold text-sm text-red-600">{fmt(c.balance)}</span>
                <div className="flex items-center gap-1.5 text-right">
                  <span className="text-xs text-gray-600 font-medium truncate max-w-[90px]">{c.name}</span>
                  <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                </div>
              </div>
            ))}
        </div>

        {/* آخر المبيعات */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-bold text-gray-900 mb-4 text-right text-sm">آخر المبيعات</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right border-b border-gray-50">
                  <th className="table-header pb-3 text-right">العميل</th>
                  <th className="table-header pb-3 text-right">البائع</th>
                  <th className="table-header pb-3 text-left">الإيراد</th>
                  <th className="table-header pb-3 text-left">الربح</th>
                  <th className="table-header pb-3 text-left">الوقت</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.length === 0
                  ? <tr><td colSpan={5} className="text-center text-gray-400 py-8 text-sm">لا توجد مبيعات بعد</td></tr>
                  : recentSales.map(sale => (
                    <tr key={sale.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-2.5 text-gray-900 text-right font-medium text-xs">{sale.customer_name || 'زبون عابر'}</td>
                      <td className="py-2.5 text-gray-400 text-right text-xs">{sale.created_by}</td>
                      <td className="py-2.5 text-left font-semibold text-gray-900 text-xs">{fmt(sale.total_price)}</td>
                      <td className="py-2.5 text-left font-semibold text-emerald-600 text-xs">{fmt(sale.total_profit)}</td>
                      <td className="py-2.5 text-left text-gray-400 text-xs">{format(parseISO(sale.created_at), 'HH:mm')}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
