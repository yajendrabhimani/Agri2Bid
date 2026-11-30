// src/utils/ProtectedRoute.jsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/utils/roleRedirect'

// <ProtectedRoute />                          -> any logged-in user
// <ProtectedRoute allowedRoles={['farmer']} /> -> only farmers
const ProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, role } = useAuth()

  // 1. not logged in -> login page
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // 2. logged in but wrong role -> send them to THEIR OWN dashboard
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPath(role)} replace />
  }

  // 3. allowed
  return <Outlet />
}

export default ProtectedRoute