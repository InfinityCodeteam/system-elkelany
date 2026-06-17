import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2, Tag } from 'lucide-react'

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [counts, setCounts] = useState({})

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    const [{ data: cats }, { data: prods }] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('products').select('category_id'),
    ])
    setCategories(cats ?? [])
    const c = {}
    ;(prods ?? []).forEach(p => { if (p.category_id) c[p.category_id] = (c[p.category_id] ?? 0) + 1 })
    setCounts(c)
    setLoading(false)
  }

  function openCreate() { setEditing(null); setName(''); setModalOpen(true) }
  function openEdit(cat) { setEditing(cat.id); setName(cat.name); setModalOpen(true) }

  async function handleSave() {
    if (!name.trim()) return toast.error('اسم الصنف مطلوب')
    setSaving(true)
    const { error } = editing
      ? await supabase.from('categories').update({ name: name.trim() }).eq('id', editing)
      : await supabase.from('categories').insert({ name: name.trim() })
    setSaving(false)
    if (error) return toast.error(error.message.includes('unique') ? 'هذا الاسم موجود بالفعل' : error.message)
    toast.success(editing ? 'تم التحديث' : 'تمت الإضافة')
    setModalOpen(false); fetchData()
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (error) return toast.error('لا يمكن الحذف: يوجد منتجات في هذا الصنف')
    toast.success('تم حذف الصنف'); fetchData()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> إضافة صنف
        </button>
        <div className="text-right">
          <h1 className="text-2xl font-bold text-gray-900">الأصناف</h1>
          <p className="text-sm text-gray-400">{categories.length} صنف</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : categories.length === 0 ? (
          <div className="col-span-3 text-center py-12">
            <Tag size={36} className="mx-auto mb-2 text-gray-200" />
            <p className="text-gray-400 text-sm">لا توجد أصناف. أضف أول صنف!</p>
          </div>
        ) : categories.map(cat => (
          <div key={cat.id} className="card p-5 flex items-center gap-4 group hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center flex-shrink-0 border border-indigo-100">
              <Tag size={20} className="text-indigo-500" />
            </div>
            <div className="flex-1 text-right">
              <p className="font-bold text-gray-900">{cat.name}</p>
              <p className="text-sm text-gray-400 mt-0.5">{counts[cat.id] ?? 0} منتج</p>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openEdit(cat)} className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50 transition-colors">
                <Edit2 size={14} />
              </button>
              <button onClick={() => setDeleteTarget(cat)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الصنف' : 'إضافة صنف جديد'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-right">اسم الصنف *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              className="input"
              placeholder="مثال: ستائر بلاك اوت"
              autoFocus
            />
          </div>
          <div className="flex justify-start gap-3 pt-1">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'جاري الحفظ…' : editing ? 'تحديث' : 'إضافة'}
            </button>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDelete(deleteTarget?.id)}
        title="حذف الصنف"
        message={`هل تريد حذف "${deleteTarget?.name}"؟ المنتجات في هذا الصنف ستفقد تصنيفها.`}
      />
    </div>
  )
}
