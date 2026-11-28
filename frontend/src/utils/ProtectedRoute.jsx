import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth()

  // Wait until authentication has been checked
  if (isLoading) {
    return <div>Checking authentication...</div>
  }

  // If not authenticated, go to login
  if (!isAuthenticated) {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    return <Navigate to="/" replace />
  }

  // If authenticated, render the protected page
  return <Outlet />
}

export default ProtectedRoute