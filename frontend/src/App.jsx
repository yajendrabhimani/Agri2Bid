// src/App.jsx
import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import RunningAuctions from './pages/RunningAuctions'
import AuctionDetails from './pages/AuctionDetails'
import CreateAuction from './pages/farmer/CreateAuction'
import FarmerDashboard from './pages/farmer/FarmerDashboard'
import BuyerDashboard from './pages/buyer/BuyerAuction'

import ProtectedRoute from './utils/ProtectedRoute.jsx'
import PublicOnlyRoute from './utils/PublicOnlyRoute.jsx'
import ScrollProgress from './components/scrollProgress/ScrollProgress'
import SplashScreen from './components/SplashScreen/SplaceScreen'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminAuctionDetails from './pages/admin/AdminAuctionDetails'
import AdminAuctions from './pages/admin/AdminAuction'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)

  return (
    <>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      <BrowserRouter>
        <ScrollProgress />

        <Routes>
          <Route path="/" element={<Home />} />
          {/* 1. PUBLIC (logged-out users only) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          {/* 2. ANY logged-in user (farmer or buyer) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/auctions" element={<RunningAuctions />} />
            <Route path="/auction/:auctionId" element={<AuctionDetails />} />
          </Route>

          {/* 3. FARMER only */}
          <Route element={<ProtectedRoute allowedRoles={['farmer']} />}>
            <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
            <Route path="/farmer/create-auction" element={<CreateAuction />} />
          </Route>

          {/* 4. BUYER only */}
          <Route element={<ProtectedRoute allowedRoles={['buyer']} />}>
            <Route path="/buyer/dashboard" element={<BuyerDashboard />} />
          </Route>


          {/* 4. ADMIN only */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/auctions" element={<AdminAuctions />} />
            <Route path="/admin/auctions/:auctionId" element={<AdminAuctionDetails />} />
          </Route>

          {/* Anything unknown -> "/" (which sends logged-in users to their dashboard) */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}