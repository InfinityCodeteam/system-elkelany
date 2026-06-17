import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import toast from 'react-hot-toast'
import { format, parseISO } from 'date-fns'
import {
  Plus, Edit2, Trash2, Search, UserCheck,
  TrendingDown, TrendingUp, History, Phone, Users,
} from 'lucide-react'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`
const EMPTY_FORM = { name: '', phone: '', notes: '' }

function BalanceTag({ balance, size = 'base' }) {
  const b = Number(balance)
  if (b > 0) return <span className={`font-bold text-red-600 ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>مدين {fmt(b)}</span>
  if (b < 0) return <span className={`font-bold text-emerald-600 ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>دائن {fmt(Math.abs(b))}</span>
  return <span className={`font-bold text-gray-400 ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>سليم ✓</span>
}

export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [txModal, setTxModal] = useState(null)
  const [txAmount, setTxAmount] = useState('')
  const [txNote, setTxNote] = useState('')

  const [historyCustomer, setHistoryCustomer] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => { fetchCustomers() }, [])

  async function fetchCustomers() {
    setLoading(true)
    const { data } = await supabase.from('customers').select('*').order('name')
    setCustomers(data ?? [])
    setLoading(false)
  }

  function openCreate() { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true) }
  function openEdit(c) { setEditing(c.id); setForm({ name: c.name, phone: c.phone ?? '', notes: c.notes ?? '' }); setModalOpen(true) }

  async function handleSave() {
    if (!form.name.trim()) return toast.error('اسم العميل مطلوب')
    setSaving(true)
    const payload = { name: form.name.trim(), phone: form.phone.trim(), notes: form.notes.trim() }
    const { error } = editing
      ? await supabase.from('customers').update(payload).eq('id', editing)
      : await supabase.from('customers').insert(payload)
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success(editing ? 'تم تحديث العميل' : 'تمت إضافة العميل')
    setModalOpen(false); fetchCustomers()
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('customers').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success('تم حذف العميل'); fetchCustomers()
  }

  async function handleTransaction() {
    const amount = parseFloat(txAmount)
    if (!amount || amount <= 0) return toast.error('أدخل مبلغاً صحيحاً')
    const fn = txModal.mode === 'payment' ? 'record_customer_payment' : 'record_customer_charge'
    const { error } = await supabase.rpc(fn, {
      p_customer_id: txModal.customer.id,
      p_amount: amount,
      p_note: txNote || (txModal.mode === 'payment' ? 'دفعة نقدية' : 'إضافة مديونية'),
      p_created_by: 'Admin',
    })
    if (error) return toast.error(error.message)
    toast.success(txModal.mode === 'payment' ? `تم تسجيل دفعة ${fmt(amount)}` : `تمت إضافة ${fmt(amount)} للمديونية`)
    setTxModal(null); setTxAmount(''); setTxNote('')
    fetchCustomers()
  }

  async function openHistory(customer) {
    setHistoryCustomer(customer)
    setHistoryLoading(true)
    const { data } = await supabase
      .from('customer_transactions')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(50)
    setHistory(data ?? [])
    setHistoryLoading(false)
  }

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone ?? '').includes(search)
  )

  const TX_CONFIG = {
    SALE:    { label: 'فاتورة مبيعات', color: 'text-red-600',    sign: '+' },
    PAYMENT: { label: 'دفعة',           color: 'text-emerald-600', sign: '-' },
    CHARGE:  { label: 'مديونية',        color: 'text-amber-600',  sign: '+' },
  }

  // حساب الرصيد بعد العملية مع تمثيل صحيح للإشارة
  function calcNewBalance() {
    if (!txModal || !txAmount) return null
    const current = Number(txModal.customer.balance)
    const delta = txModal.mode === 'payment' ? -parseFloat(txAmount) : parseFloat(txAmount)
    return current + delta
  }

  const totalDebt = customers.filter(c => c.balance > 0).reduce((s, c) => s + Number(c.balance), 0)
  const debtCount = customers.filter(c => c.balance > 0).length
  const creditCount = customers.filter(c => c.balance < 0).length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> إضافة عميل
        </button>
        <div className="text-right">
          <h1 className="text-2xl font-bold text-gray-900">العملاء</h1>
          <p className="text-sm text-gray-500">{customers.length} عميل مسجل</p>
        </div>
      </div>

      {/* ملخص مالي */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-400 font-semibold">إجمالي المديونيات</p>
          <p className="text-xl font-bold text-red-600 mt-1">{fmt(totalDebt)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-400 font-semibold">عملاء مدينون</p>
          <p className="text-xl font-bold text-amber-600 mt-1">{debtCount} <span className="text-sm font-medium text-gray-400">عميل</span></p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-400 font-semibold">أرصدة دائنة</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">{creditCount} <span className="text-sm font-medium text-gray-400">عميل</span></p>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو رقم الهاتف..." className="input pr-9" />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-right">
                <th className="table-header px-4 py-3">العميل</th>
                <th className="table-header px-4 py-3">الهاتف</th>
                <th className="table-header px-4 py-3 text-left">الرصيد</th>
                <th className="table-header px-4 py-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={4} className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-12">
                  <Users size={36} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-gray-400 text-sm">لا يوجد عملاء</p>
                </td></tr>
              ) : filtered.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5 justify-end">
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{c.name}</p>
                        {c.notes && <p className="text-xs text-gray-400 truncate max-w-[160px]">{c.notes}</p>}
                      </div>
                      <div className="w-9 h-9 bg-indigo-50 rounded-full flex items-center justify-center flex-shrink-0">
                        <UserCheck size={15} className="text-indigo-500" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-right text-sm">{c.phone || '—'}</td>
                  <td className="px-4 py-3 text-left">
                    <BalanceTag balance={c.balance} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1 flex-wrap">
                      <button
                        onClick={() => { setTxModal({ customer: c, mode: 'payment' }); setTxAmount(''); setTxNote('') }}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                      >
                        <TrendingDown size={12} /> دفعة
                      </button>
                      <button
                        onClick={() => { setTxModal({ customer: c, mode: 'charge' }); setTxAmount(''); setTxNote('') }}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
                      >
                        <TrendingUp size={12} /> مديونية
                      </button>
                      <button onClick={() => openHistory(c)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors" title="السجل">
                        <History size={14} />
                      </button>
                      <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50 transition-colors" title="تعديل">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors" title="حذف">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal إضافة/تعديل عميل */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">اسم العميل *</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input" placeholder="الاسم بالكامل" autoFocus />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">رقم الهاتف</label>
            <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input" placeholder="01xxxxxxxxx" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">ملاحظات</label>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input h-20 resize-none" placeholder="أي ملاحظات إضافية..." />
          </div>
          <div className="flex justify-start gap-3 pt-1">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'جاري الحفظ…' : editing ? 'تحديث' : 'إضافة'}
            </button>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Modal معاملة مالية */}
      <Modal
        open={!!txModal}
        onClose={() => setTxModal(null)}
        title={txModal?.mode === 'payment' ? `تسجيل دفعة — ${txModal?.customer?.name}` : `إضافة مديونية — ${txModal?.customer?.name}`}
        size="sm"
      >
        {txModal && (
          <div className="space-y-4">
            <div className={`rounded-xl p-3.5 text-right border ${txModal.mode === 'payment' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
              <p className="text-xs text-gray-500 font-semibold">الرصيد الحالي</p>
              <div className="mt-1">
                <BalanceTag balance={txModal.customer.balance} size="lg" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                {txModal.mode === 'payment' ? 'المبلغ المدفوع (ج.م)' : 'المبلغ المضاف (ج.م)'} *
              </label>
              <input
                type="number" min="0.01" step="0.01"
                value={txAmount}
                onChange={e => setTxAmount(e.target.value)}
                className="input text-xl font-bold"
                placeholder="0.00"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">ملاحظة</label>
              <input
                value={txNote}
                onChange={e => setTxNote(e.target.value)}
                className="input"
                placeholder={txModal.mode === 'payment' ? 'دفع نقدي / تحويل...' : 'سبب الإضافة...'}
              />
            </div>

            {/* معاينة الرصيد بعد العملية */}
            {txAmount && parseFloat(txAmount) > 0 && (() => {
              const newBalance = calcNewBalance()
              return (
                <div className={`rounded-xl p-3.5 text-right border ${txModal.mode === 'payment' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
                  <p className="text-xs text-gray-500 font-semibold">الرصيد بعد العملية</p>
                  <div className="mt-1">
                    <BalanceTag balance={newBalance} size="lg" />
                  </div>
                </div>
              )
            })()}

            <div className="flex justify-start gap-3 pt-1">
              <button
                onClick={handleTransaction}
                className={txModal.mode === 'payment' ? 'btn-success' : 'btn-warning'}
              >
                {txModal.mode === 'payment' ? '✓ تسجيل الدفعة' : '✓ إضافة المديونية'}
              </button>
              <button onClick={() => setTxModal(null)} className="btn-secondary">إلغاء</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal سجل المعاملات */}
      <Modal
        open={!!historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        title={`سجل معاملات — ${historyCustomer?.name}`}
        size="lg"
      >
        {historyCustomer && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 rounded-xl p-3 text-right border border-gray-100">
                <p className="text-xs text-gray-400">الرصيد الحالي</p>
                <div className="mt-1"><BalanceTag balance={historyCustomer.balance} size="lg" /></div>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-right border border-gray-100">
                <p className="text-xs text-gray-400">رقم الهاتف</p>
                <p className="font-bold text-gray-900 mt-1 flex items-center gap-1 justify-end">
                  <Phone size={13} /> {historyCustomer.phone || '—'}
                </p>
              </div>
            </div>

            {historyLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
              </div>
            ) : history.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-sm">لا توجد معاملات بعد</p>
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {history.map(tx => {
                  const cfg = TX_CONFIG[tx.type] ?? TX_CONFIG.CHARGE
                  return (
                    <div key={tx.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                      <div className="text-left">
                        <span className={`font-bold ${cfg.color}`}>{cfg.sign}{fmt(tx.amount)}</span>
                        <p className="text-xs text-gray-400 mt-0.5">{format(parseISO(tx.created_at), 'yyyy/MM/dd HH:mm')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-700">{cfg.label}</p>
                        <p className="text-xs text-gray-400">{tx.note || '—'}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDelete(deleteTarget?.id)}
        title="حذف العميل"
        message={`هل تريد حذف العميل "${deleteTarget?.name}"؟ سيتم حذف جميع معاملاته.`}
      />
    </div>
  )
}
