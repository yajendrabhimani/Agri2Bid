import { Routes, Route, BrowserRouter, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import ProtectedRoute from './utils/ProtectedRoute.jsx'
import CreateAuction from './pages/farmer/CreateAuction'
import Register from './pages/Register'
import RunningAuctions from './pages/RunningAuctions'
import AuctionDetails from './pages/AuctionDetails'
import FarmerDashboard from './pages/farmer/FarmerDashboard'
import BuyerDashboard from './pages/buyer/BuyerAuction'
import Home from './pages/Home'
import ScrollProgress from './components/scrollProgress/ScrollProgress'
import { useState } from 'react'
import SplashScreen from "./components/SplashScreen/SplaceScreen";

export default function App() {

  const [showSplash, setShowSplash] = useState(true);

  return (

    <>
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}

      <BrowserRouter>

        <ScrollProgress />

        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/home" element={<Home />} />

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

            <Route
              path="/farmer/dashboard"
              element={<FarmerDashboard />}
            />

            <Route
              path="/buyer/dashboard"
              element={<BuyerDashboard />}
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
    </>
  )
}