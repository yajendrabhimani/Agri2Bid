import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import "@fontsource/baloo-bhai-2/400.css";
import "@fontsource/baloo-bhai-2/500.css";
import "@fontsource/baloo-bhai-2/600.css";
import "@fontsource/baloo-bhai-2/700.css";

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>
) 
