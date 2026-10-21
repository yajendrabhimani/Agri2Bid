import { createContext, useContext, useEffect, useState } from 'react'

// by making the CONTEXT we are storing the user Login information ONCE and let every componet use it as a authentication
// otherwise we need to use localStorage.getItem() in every component

export const AuthContext = createContext(null)


// creating the AuthProvider in which we will store all the information
export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken')

    if (accessToken) {
      // This only checks whether a token exists.
      // The backend must verify its validity.
      setIsAuthenticated(true)
    } else {
      setIsAuthenticated(false)
    }

    setIsLoading(false)
  }, [])

  const login = () => {
    setIsAuthenticated(true)
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem("user") 
    setIsAuthenticated(false)
  }

  return (

    // here value="" <- is the data that we wanted to share with every component
    <AuthContext.Provider
      value={{ isAuthenticated, isLoading, login, logout, }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)