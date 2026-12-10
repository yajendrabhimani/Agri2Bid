// src/utils/PublicOnlyRoute.jsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/utils/roleRedirect'

// Home / Login / Register are for logged-OUT users.
// A logged-in user is sent straight to their own dashboard.
const PublicOnlyRoute = () => {
  const { isAuthenticated, role } = useAuth()

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(role)} replace />
  }

  return <Outlet />
}

export default PublicOnlyRoute
