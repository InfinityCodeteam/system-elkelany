import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Package, Tag, ShoppingBag, ArrowUpDown,
  Users, LogOut, Menu, ShoppingCart, Plus, ChevronLeft, UserCheck, X,
} from 'lucide-react'

const NAV = [
  { id: 'dashboard',   label: 'لوحة التحكم',   icon: LayoutDashboard },
  { id: 'products',    label: 'المنتجات',        icon: Package },
  { id: 'categories',  label: 'الأصناف',         icon: Tag },
  { id: 'customers',   label: 'العملاء',         icon: UserCheck },
  { id: 'stock-in',    label: 'إضافة مخزون',     icon: Plus },
  { id: 'sales',       label: 'سجل المبيعات',    icon: ShoppingBag },
  { id: 'movements',   label: 'حركات المخزون',   icon: ArrowUpDown },
  { id: 'workers',     label: 'نشاط العمال',     icon: Users },
]

export default function AdminLayout({ activeSection, onSectionChange, children }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    toast.success('تم تسجيل الخروج')
    navigate('/login')
  }

  const NavItem = ({ item }) => {
    const Icon = item.icon
    const active = activeSection === item.id
    return (
      <button
        onClick={() => { onSectionChange(item.id); setSidebarOpen(false) }}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all text-right ${
          active
            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`}
      >
        <Icon size={17} className="flex-shrink-0" />
        <span className="flex-1 text-right">{item.label}</span>
        {active && <ChevronLeft size={13} className="opacity-70" />}
      </button>
    )
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"
        >
          <X size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-bold text-gray-900 text-sm leading-tight">محل الستائر</p>
            <p className="text-xs text-gray-400">لوحة الإدارة</p>
          </div>
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center shadow-md shadow-indigo-200 flex-shrink-0">
            <ShoppingCart size={17} className="text-white" />
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {NAV.map(item => <NavItem key={item.id} item={item} />)}
      </nav>

      <div className="p-3 border-t border-gray-100 space-y-0.5">
        <div className="px-3 py-1.5 mb-1">
          <p className="text-xs text-gray-400 truncate text-right">{user?.email}</p>
        </div>
        <a
          href="/cashier"
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-all"
        >
          <ShoppingCart size={17} />
          <span>شاشة الكاشير</span>
        </a>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all"
        >
          <LogOut size={17} />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop sidebar — on the right for RTL */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 flex-shrink-0 order-last">
        <SidebarContent />
      </aside>

      {/* Mobile overlay — slides from the RIGHT for RTL */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute right-0 top-0 bottom-0 w-72 bg-white border-l border-gray-100 z-50 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100 shadow-sm">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
          >
            <Menu size={20} />
          </button>
          <span className="font-bold text-gray-900 flex-1 text-right">
            {NAV.find(n => n.id === activeSection)?.label ?? 'الإدارة'}
          </span>
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <ShoppingCart size={15} className="text-white" />
          </div>
        </div>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
