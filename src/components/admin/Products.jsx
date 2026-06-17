import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2, Search, Package, TrendingUp, Ruler, Scale, Tag, Image } from 'lucide-react'
import { UNIT_OPTIONS, getUnitLabel, getUnitShort, formatQty } from '../../lib/units'

const fmt = (n) => `${Number(n ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 2 })} ج.م`

const EMPTY = {
  name: '', category_id: '', buy_price: '', sell_price: '',
  stock_quantity: '', unit_type: 'piece', unit_label: '', image_url: ''
}

const UNIT_ICONS = { piece: Package, meter: Ruler, kg: Scale, custom: Tag }

export default function Products() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [stockModal, setStockModal] = useState(null)
  const [stockQty, setStockQty] = useState('')
  const [stockNote, setStockNote] = useState('')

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

  function openCreate() { setEditing(null); setForm(EMPTY); setModalOpen(true) }
  function openEdit(p) {
    setEditing(p.id)
    setForm({
      name: p.name, category_id: p.category_id ?? '',
      buy_price: p.buy_price, sell_price: p.sell_price,
      stock_quantity: p.stock_quantity, unit_type: p.unit_type ?? 'piece',
      unit_label: p.unit_label ?? '', image_url: p.image_url ?? '',
    })
    setModalOpen(true)
  }

  async function handleSave() {
    if (!form.name.trim()) return toast.error('اسم المنتج مطلوب')
    if (form.unit_type === 'custom' && !form.unit_label.trim()) return toast.error('أدخل اسم الوحدة المخصصة')
    if (Number(form.sell_price) < Number(form.buy_price)) return toast.error('سعر البيع يجب أن يكون ≥ سعر الشراء')
    setSaving(true)
    const payload = {
      name: form.name.trim(),
      category_id: form.category_id || null,
      buy_price: Number(form.buy_price) || 0,
      sell_price: Number(form.sell_price) || 0,
      stock_quantity: Number(form.stock_quantity) || 0,
      unit_type: form.unit_type,
      unit_label: form.unit_type === 'custom' ? form.unit_label.trim() : null,
      image_url: form.image_url.trim() || null,
    }
    const { error } = editing
      ? await supabase.from('products').update(payload).eq('id', editing)
      : await supabase.from('products').insert(payload)
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success(editing ? 'تم تحديث المنتج' : 'تم إضافة المنتج')
    setModalOpen(false); fetchData()
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success('تم حذف المنتج'); fetchData()
  }

  async function handleStockIn() {
    const qty = parseFloat(stockQty)
    if (!qty || qty <= 0) return toast.error('أدخل كمية صحيحة')
    const { error } = await supabase.rpc('create_stock_in', {
      p_product_id: stockModal.id,
      p_quantity: qty,
      p_unit_price: Number(stockModal.buy_price),
      p_created_by: 'Admin',
      p_note: stockNote || `إضافة مخزون — ${qty} ${getUnitLabel(stockModal)}`,
    })
    if (error) return toast.error(error.message)
    toast.success(`تمت إضافة ${qty} ${getUnitLabel(stockModal)}`)
    setStockModal(null); setStockQty(''); setStockNote('')
    fetchData()
  }

  const filtered = products.filter(p => {
    const ms = p.name.toLowerCase().includes(search.toLowerCase())
    const mc = !catFilter || p.category_id === catFilter
    const mu = !unitFilter || p.unit_type === unitFilter
    return ms && mc && mu
  })

  const margin = (p) => p.sell_price > 0 ? (((p.sell_price - p.buy_price) / p.sell_price) * 100).toFixed(0) : 0

  const unitOption = UNIT_OPTIONS.find(u => u.value === form.unit_type)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> إضافة منتج
        </button>
        <div className="text-right">
          <h1 className="text-2xl font-bold text-gray-900">المنتجات</h1>
          <p className="text-sm text-gray-400">{products.length} منتج</p>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث عن منتج..." className="input pr-9" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="input w-auto">
          <option value="">كل الأصناف</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={unitFilter} onChange={e => setUnitFilter(e.target.value)} className="input w-auto">
          <option value="">كل الوحدات</option>
          {UNIT_OPTIONS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-right">
                <th className="table-header px-4 py-3.5">المنتج</th>
                <th className="table-header px-4 py-3.5">الصنف</th>
                <th className="table-header px-4 py-3.5">الوحدة</th>
                <th className="table-header px-4 py-3.5 text-left">شراء</th>
                <th className="table-header px-4 py-3.5 text-left">بيع</th>
                <th className="table-header px-4 py-3.5 text-left">هامش</th>
                <th className="table-header px-4 py-3.5 text-left">مخزون</th>
                <th className="table-header px-4 py-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <Package size={36} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-gray-400 text-sm">لا توجد منتجات</p>
                </td></tr>
              ) : filtered.map(p => {
                const UnitIcon = UNIT_ICONS[p.unit_type] ?? Package
                const unitLabel = getUnitLabel(p)
                const unitShort = getUnitShort(p)
                return (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 justify-end">
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{p.name}</p>
                        </div>
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name}
                            className="w-9 h-9 rounded-lg object-cover flex-shrink-0 border border-gray-100"
                            onError={e => { e.target.style.display = 'none' }}
                          />
                        ) : (
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            p.unit_type === 'meter' ? 'bg-blue-50' : p.unit_type === 'kg' ? 'bg-orange-50' : p.unit_type === 'custom' ? 'bg-purple-50' : 'bg-indigo-50'
                          }`}>
                            <UnitIcon size={14} className={
                              p.unit_type === 'meter' ? 'text-blue-500' : p.unit_type === 'kg' ? 'text-orange-500' : p.unit_type === 'custom' ? 'text-purple-500' : 'text-indigo-500'
                            } />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-right text-xs">{p.categories?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        p.unit_type === 'meter' ? 'bg-blue-100 text-blue-700' :
                        p.unit_type === 'kg'    ? 'bg-orange-100 text-orange-700' :
                        p.unit_type === 'custom'? 'bg-purple-100 text-purple-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {unitLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-left text-gray-500 text-sm">{fmt(p.buy_price)}</td>
                    <td className="px-4 py-3 text-left font-semibold text-gray-900">{fmt(p.sell_price)}</td>
                    <td className="px-4 py-3 text-left">
                      <span className={`font-bold text-sm ${Number(margin(p)) >= 20 ? 'text-emerald-600' : Number(margin(p)) >= 10 ? 'text-amber-600' : 'text-red-500'}`}>
                        {margin(p)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-left">
                      <span className={`font-bold ${Number(p.stock_quantity) <= 0 ? 'text-red-600' : Number(p.stock_quantity) <= 5 ? 'text-amber-600' : 'text-gray-900'}`}>
                        {formatQty(p.stock_quantity, p)} {unitShort}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => { setStockModal(p); setStockQty(''); setStockNote('') }}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors" title="إضافة مخزون">
                          <TrendingUp size={14} />
                        </button>
                        <button onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50 transition-colors" title="تعديل">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors" title="حذف">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal إضافة / تعديل */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل منتج' : 'إضافة منتج جديد'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">اسم المنتج *</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              className="input" placeholder="مثال: ستارة بلاك اوت 200 سم" autoFocus />
          </div>

          {/* وحدة القياس */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5 text-right">وحدة القياس *</label>
            <div className="grid grid-cols-2 gap-2">
              {UNIT_OPTIONS.map(u => {
                const Icon = UNIT_ICONS[u.value] ?? Package
                return (
                  <button key={u.value} type="button" onClick={() => setForm({ ...form, unit_type: u.value, unit_label: '' })}
                    className={`p-3 rounded-xl border-2 text-right transition-all ${
                      form.unit_type === u.value ? 'border-indigo-500 bg-indigo-50' : 'border-gray-100 hover:border-gray-200 bg-gray-50'
                    }`}>
                    <div className="flex items-center gap-2 justify-end mb-0.5">
                      <span className="font-bold text-gray-900 text-sm">{u.label}</span>
                      <Icon size={14} className={form.unit_type === u.value ? 'text-indigo-600' : 'text-gray-400'} />
                    </div>
                    <p className="text-xs text-gray-400">{u.desc}</p>
                  </button>
                )
              })}
            </div>
            {form.unit_type === 'custom' && (
              <input
                value={form.unit_label}
                onChange={e => setForm({ ...form, unit_label: e.target.value })}
                className="input mt-2"
                placeholder="اسم الوحدة مثل: علبة، كرتون، رول..."
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">الصنف</label>
            <select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })} className="input">
              <option value="">بدون صنف</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                سعر الشراء / {unitOption?.label ?? 'وحدة'} *
              </label>
              <input type="number" min="0" step="0.01" value={form.buy_price}
                onChange={e => setForm({ ...form, buy_price: e.target.value })} className="input" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                سعر البيع / {unitOption?.label ?? 'وحدة'} *
              </label>
              <input type="number" min="0" step="0.01" value={form.sell_price}
                onChange={e => setForm({ ...form, sell_price: e.target.value })} className="input" placeholder="0.00" />
            </div>
          </div>

          {!editing && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
                الكمية الابتدائية ({unitOption?.label ?? 'وحدة'})
              </label>
              <input type="number" min="0" step={unitOption?.step ?? '1'} value={form.stock_quantity}
                onChange={e => setForm({ ...form, stock_quantity: e.target.value })} className="input" placeholder="0" />
            </div>
          )}

          {/* صورة المنتج */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
              <span className="flex items-center gap-1 justify-end"><Image size={14} /> رابط صورة المنتج (اختياري)</span>
            </label>
            <input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })}
              className="input text-left" dir="ltr" placeholder="https://raw.githubusercontent.com/.../image.jpg" />
            {form.image_url && (
              <img src={form.image_url} alt="معاينة" className="mt-2 h-20 rounded-xl object-cover border border-gray-100"
                onError={e => { e.target.style.display = 'none' }} />
            )}
          </div>

          {form.buy_price && form.sell_price && Number(form.sell_price) > 0 && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm text-right">
              <span className="text-emerald-700 font-semibold">
                هامش الربح: {(((form.sell_price - form.buy_price) / form.sell_price) * 100).toFixed(1)}%
                {' '}({fmt(form.sell_price - form.buy_price)} / {unitOption?.label ?? 'وحدة'})
              </span>
            </div>
          )}

          <div className="flex justify-start gap-3 pt-1">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'جاري الحفظ…' : editing ? 'تحديث' : 'إضافة'}
            </button>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Modal إضافة مخزون */}
      <Modal open={!!stockModal} onClose={() => setStockModal(null)} title={`إضافة مخزون — ${stockModal?.name}`} size="sm">
        <div className="space-y-4">
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-right">
            <p className="text-indigo-700 font-semibold text-sm">
              المخزون الحالي: {formatQty(stockModal?.stock_quantity, stockModal)} {getUnitLabel(stockModal)}
            </p>
            <p className="text-indigo-400 text-xs mt-0.5">سعر الشراء: {fmt(stockModal?.buy_price)}</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">
              الكمية المضافة ({getUnitLabel(stockModal)}) *
            </label>
            <input type="number" min="0.01"
              step={UNIT_OPTIONS.find(u => u.value === stockModal?.unit_type)?.step ?? '1'}
              value={stockQty} onChange={e => setStockQty(e.target.value)}
              className="input" placeholder="0" autoFocus />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">ملاحظة</label>
            <input value={stockNote} onChange={e => setStockNote(e.target.value)} className="input"
              placeholder="مثال: شحنة جديدة من المورد" />
          </div>
          <div className="flex justify-start gap-3 pt-1">
            <button onClick={handleStockIn} className="btn-success">إضافة للمخزون</button>
            <button onClick={() => setStockModal(null)} className="btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDelete(deleteTarget?.id)}
        title="حذف المنتج"
        message={`هل أنت متأكد من حذف "${deleteTarget?.name}"؟ لا يمكن التراجع.`}
      />
    </div>
  )
}
