import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Search, CreditCard, X, CheckCircle, History } from 'lucide-react'
import { format, parseISO } from 'date-fns'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

export default function CustomerPayment({ workerName }) {
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [showList, setShowList] = useState(false)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => { fetchCustomers() }, [])

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowList(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function fetchCustomers() {
    const { data } = await supabase.from('customers').select('id,name,phone,balance').order('name')
    setCustomers(data ?? [])
  }

  async function fetchHistory(customerId) {
    setHistoryLoading(true)
    const { data } = await supabase
      .from('customer_transactions')
      .select('*')
      .eq('customer_id', customerId)
      .in('type', ['PAYMENT', 'CHARGE'])
      .order('created_at', { ascending: false })
      .limit(10)
    setHistory(data ?? [])
    setHistoryLoading(false)
  }

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone ?? '').includes(search)
  )

  function selectCustomer(c) {
    setSelected(c)
    setSearch(c.name)
    setShowList(false)
    setAmount('')
    fetchHistory(c.id)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (!selected) return toast.error('اختر عميلاً أولاً')
    if (!amt || amt <= 0) return toast.error('أدخل مبلغاً صحيحاً')

    setSaving(true)
    const { error } = await supabase.rpc('record_customer_payment', {
      p_customer_id: selected.id,
      p_amount: amt,
      p_note: note || 'دفعة نقدية',
      p_created_by: workerName,
    })
    setSaving(false)

    if (error) return toast.error(error.message)

    toast.success(`✓ تم تسجيل دفعة ${fmt(amt)} من ${selected.name}`)

    // تحديث الرصيد في الواجهة
    const newBalance = Number(selected.balance) - amt
    setSelected({ ...selected, balance: newBalance })
    fetchHistory(selected.id)
    fetchCustomers()
    setAmount('')
    setNote('')
  }

  const newBalance = selected && amount ? Number(selected.balance) - parseFloat(amount || 0) : null

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* نموذج الدفعة */}
        <div className="card p-6 shadow-md">
          <div className="flex items-center gap-3 mb-5 justify-end">
            <div className="text-right">
              <h2 className="text-lg font-bold text-gray-900">تحصيل دفعة</h2>
              <p className="text-sm text-gray-500">تسجيل مبلغ مدفوع من عميل</p>
            </div>
            <div className="w-11 h-11 bg-emerald-50 rounded-2xl flex items-center justify-center flex-shrink-0 border border-emerald-100">
              <CreditCard size={20} className="text-emerald-600" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* بحث العميل */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">العميل *</label>
              <div className="relative" ref={searchRef}>
                <div className="relative">
                  <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={e => {
                      setSearch(e.target.value)
                      setShowList(true)
                      if (!e.target.value) { setSelected(null); setHistory([]) }
                    }}
                    onFocus={() => setShowList(true)}
                    placeholder="ابحث بالاسم أو الهاتف..."
                    className="input pr-9 pl-8"
                    autoComplete="off"
                  />
                  {selected && (
                    <button type="button"
                      onClick={() => { setSelected(null); setSearch(''); setHistory([]) }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      <X size={14} />
                    </button>
                  )}
                </div>

                {showList && search && filtered.length > 0 && (
                  <div className="absolute z-30 top-full mt-1 w-full bg-white rounded-xl shadow-xl border border-gray-100 max-h-52 overflow-y-auto">
                    {filtered.map(c => (
                      <button key={c.id} type="button" onClick={() => selectCustomer(c)}
                        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-50 text-right transition-colors">
                        <span className={`text-xs font-bold ${Number(c.balance) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                          {Number(c.balance) > 0 ? fmt(c.balance) : '✓'}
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
            </div>

            {/* بيانات العميل */}
            {selected && (
              <div className={`rounded-xl p-4 text-right border ${Number(selected.balance) > 0 ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
                <p className="font-bold text-gray-900 text-base">{selected.name}</p>
                <p className={`font-bold text-xl mt-1 ${Number(selected.balance) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {Number(selected.balance) > 0
                    ? `مديونية: ${fmt(selected.balance)}`
                    : Number(selected.balance) < 0
                      ? `رصيد دائن: ${fmt(Math.abs(selected.balance))}`
                      : 'حساب سليم ✓'}
                </p>
              </div>
            )}

            {/* المبلغ */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">
                المبلغ المدفوع (ج.م) *
              </label>
              <input
                type="number" min="0.01" step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="input text-2xl font-bold text-center"
                placeholder="0.00"
                disabled={!selected}
              />
            </div>

            {/* معاينة الرصيد */}
            {selected && amount && parseFloat(amount) > 0 && (
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-bold text-red-500">{fmt(selected.balance)}</span>
                  <span className="text-gray-500">الرصيد الحالي</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-emerald-600">- {fmt(parseFloat(amount))}</span>
                  <span className="text-gray-500">المدفوع</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2">
                  <span className={`font-bold text-base ${(newBalance ?? 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {fmt(newBalance ?? 0)}
                  </span>
                  <span className="text-gray-700 font-semibold">الرصيد بعد الدفع</span>
                </div>
              </div>
            )}

            {/* ملاحظة */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5 text-right">ملاحظة</label>
              <input
                value={note}
                onChange={e => setNote(e.target.value)}
                className="input"
                placeholder="دفع نقدي / تحويل بنكي..."
              />
            </div>

            <button type="submit" disabled={saving || !selected || !amount || parseFloat(amount) <= 0}
              className="btn-success w-full py-3 text-base font-bold flex items-center justify-center gap-2">
              {saving
                ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                : <><CheckCircle size={18} /> تسجيل الدفعة</>}
            </button>
          </form>
        </div>

        {/* سجل الدفعات */}
        <div className="card p-5">
          <div className="flex items-center gap-2 justify-end mb-4">
            <h3 className="font-bold text-gray-900 text-sm">
              {selected ? `آخر معاملات — ${selected.name}` : 'آخر الدفعات'}
            </h3>
            <History size={16} className="text-indigo-500" />
          </div>

          {!selected ? (
            <div className="text-center py-10 text-gray-400">
              <CreditCard size={32} className="mx-auto mb-2 text-gray-200" />
              <p className="text-sm">اختر عميلاً لعرض سجله</p>
            </div>
          ) : historyLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : history.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">لا توجد معاملات سابقة</p>
          ) : (
            <div className="space-y-0.5 max-h-80 overflow-y-auto">
              {history.map(tx => (
                <div key={tx.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                  <div className="text-left">
                    <span className={`font-bold text-sm ${tx.type === 'PAYMENT' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {tx.type === 'PAYMENT' ? '- ' : '+ '}{fmt(tx.amount)}
                    </span>
                    <p className="text-xs text-gray-400 mt-0.5">{format(parseISO(tx.created_at), 'yyyy/MM/dd HH:mm')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-gray-700">
                      {tx.type === 'PAYMENT' ? 'دفعة' : 'مديونية'}
                    </p>
                    <p className="text-xs text-gray-400">{tx.note || '—'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
