import { Routes, Route, BrowserRouter } from 'react-router-dom'
import Login from './pages/Login'
import Farmer from './pages/Farmer'


export default function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={
            <Login />
          }
          />

          <Route path="/farmer" element={
            <Farmer />
          }
          />
        </Routes>
      </BrowserRouter>
    </>
  )
}