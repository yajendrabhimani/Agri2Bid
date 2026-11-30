// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react'

export const AuthContext = createContext(null)

// Read the saved session ONCE, synchronously, so there is no "loading" flash.
// A session is valid only if we have BOTH a token and a user with a role.
const readSession = () => {
  try {
    const token = localStorage.getItem('accessToken')
    const user = JSON.parse(localStorage.getItem('user'))
    if (token && user?.role) return user
  } catch {
    // corrupted localStorage -> treat as logged out
  }
  return null
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readSession)

  // Call this from Login.jsx after the API says the login worked.
  const login = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)