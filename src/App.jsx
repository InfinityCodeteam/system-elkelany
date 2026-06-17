import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { isConfigured } from './lib/supabase'
import LoginPage from './pages/LoginPage'
import AdminPage from './pages/AdminPage'
import CashierPage from './pages/CashierPage'
import ProtectedRoute from './components/shared/ProtectedRoute'
import SetupScreen from './components/shared/SetupScreen'

export default function App() {
  if (!isConfigured) {
    return <SetupScreen />
  }

  return (
    <AuthProvider>
      <Router>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' },
          }}
        />
        <Routes>
          <Route path="/" element={<Navigate to="/cashier" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cashier" element={<CashierPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  )
}
