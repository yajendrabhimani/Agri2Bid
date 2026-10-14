import { Routes, Route, BrowserRouter, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import ProtectedRoute from './utils/ProtectedRoute.jsx'
import CreateAuction from './pages/CreateAuction'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* All routes inside this route require authentication */}
        <Route element={<ProtectedRoute />}>
          <Route path="/farmer/create-auction" element={<CreateAuction />} />
        </Route>

        {/* Default route */}
        <Route path="/" element={<Navigate to="/farmer/create-auction" replace />} />
      </Routes>
    </BrowserRouter>
  )
}