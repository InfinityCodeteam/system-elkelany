import { useState } from 'react'
import AdminLayout from '../components/admin/AdminLayout'
import Dashboard from '../components/admin/Dashboard'
import Products from '../components/admin/Products'
import Categories from '../components/admin/Categories'
import Customers from '../components/admin/Customers'
import SalesHistory from '../components/admin/SalesHistory'
import StockMovements from '../components/admin/StockMovements'
import WorkerActivity from '../components/admin/WorkerActivity'
import StockIn from '../components/admin/StockIn'

const SECTIONS = {
  dashboard:  Dashboard,
  products:   Products,
  categories: Categories,
  customers:  Customers,
  'stock-in': StockIn,
  sales:      SalesHistory,
  movements:  StockMovements,
  workers:    WorkerActivity,
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const Section = SECTIONS[activeSection] ?? Dashboard
  return (
    <AdminLayout activeSection={activeSection} onSectionChange={setActiveSection}>
      <Section />
    </AdminLayout>
  )
}
