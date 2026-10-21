import { Routes, Route, BrowserRouter, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import ProtectedRoute from './utils/ProtectedRoute.jsx'
import CreateAuction from './pages/farmer/CreateAuction'
import Register from './pages/Register'
import RunningAuctions from './pages/RunningAuctions'
import AuctionDetails from './pages/AuctionDetails'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* All routes inside this route require authentication */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/farmer/create-auction"
            element={<CreateAuction />}
          />
          <Route path="/auctions" element={<RunningAuctions />} />
          <Route
            path="/auction/:auctionId"
            element={<AuctionDetails />}
          />
        </Route>

        {/* Default route */}
        <Route
          path="/"
          element={<Navigate to="/farmer/create-auction" replace />}
        />

        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  )
}