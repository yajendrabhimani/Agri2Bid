import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button, Input } from '@base-ui/react'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import logo from '../assets/logo.png'
import api from '@/api/axios'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/utils/roleRedirect'
import { getApiError } from '@/utils/apiError'

import { isEmailFormatValid } from '@/utils/validator'

const inputClass = (hasError, extra = '') =>
  `h-8 text-sm px-3 ${extra} border rounded-sm focus:outline-none focus:ring-0 focus-visible:ring-0 ${hasError
    ? 'border-red-500 hover:border-red-500 focus:border-red-600 focus-visible:border-red-500'
    : 'border-gray-300 hover:border-green-500 focus:border-green-600 focus-visible:border-green-500'
  }`

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="text-[11px] leading-snug text-red-600">
      {message}
    </p>
  ) : null

const Login = () => {

  const navigate = useNavigate()
  const location = useLocation()

  const { login } = useAuth()

  const [user, setUser] = useState({
    email: "",
    password: ""
  })

  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  // set by the Register page after a successful sign-up
  const justRegistered = location.state?.registered

  // quick checks before calling the server
  const validate = () => {
    const errors = {}

    if (!user.email.trim()) errors.email = 'Email is required.'
    else if (!isEmailFormatValid(user.email)) errors.email = 'Enter a valid email address.'

    if (!user.password) errors.password = 'Password is required.'

    return errors
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setFormError('')

    const errors = validate()
    setFieldErrors(errors)

    if (errors.email || errors.password) {
      document.getElementById(errors.email ? 'email' : 'password')?.focus()
      return
    }

    try {
      setLoading(true)

      const response = await api.post('/user/login-user', {
        email: user.email.trim().toLowerCase(),
        password: user.password,
      })

      const { accessToken, refreshToken, user: loggedInUser } = response.data

      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)

      // saves user + role in localStorage AND in context
      login(loggedInUser)

      // straight to their own dashboard
      navigate(getDashboardPath(loggedInUser.role), { replace: true })
    } catch (error) {
      const serverErrors = error.response?.data?.errors

      if (serverErrors) {
        setFieldErrors(serverErrors)
      } else {
        setFormError(getApiError(error, 'Login failed. Please try again.'))
      }

      // wrong credentials: clear the password so it can be typed again
      if (error.response?.status === 401) {
        setUser((prev) => ({ ...prev, password: '' }))
        document.getElementById('password')?.focus()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    // keeps the old values and changes only the field being typed in
    setUser((prevDetails) => ({
      ...prevDetails,
      [e.target.name]: e.target.value
    }))

    // typing again clears the old messages
    setFormError('')
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: '' }))
  }

  const [showPassword, setShowPassword] = useState(false)

  return (

    <div className="min-h-screen flex items-center justify-center bg-white px-4 border-none">
      <Card className="w-full max-w-[240px] ring-0 border-t-3 border-t-green-800 shadow-sm py-0 pt-0 overflow-hidden">

        <CardHeader className="pt-5  pb-2">

          <CardTitle className="text-lg font-bold text-green-900">
            <img
              src={logo}
              alt="Agri2Bid Logo"
              className="w-16 h-16 mx-auto object-contain"
            />
          </CardTitle>

          {/* this is the breakline */}
          <div className="mt-2 h-px w-full bg-green-100"></div>

        </CardHeader>

        <CardContent className="pb-5">
          {/* noValidate: our own messages are shown instead of the browser's pop-ups */}
          <form onSubmit={handleLogin} className="grid gap-3" noValidate>

            {justRegistered && !formError && (
              <p className="text-xs text-green-700" role="status">
                Account created. Please log in.
              </p>
            )}

            <div className="grid gap-1">
              <Label htmlFor="email" className="text-xs text-slate-500">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                name="email"
                value={user.email}
                onChange={handleChange}
                className={inputClass(fieldErrors.email, 'w-full')}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                required
                autoComplete='email'
              />
              <FieldError id="email-error" message={fieldErrors.email} />
            </div>

            <div className="grid gap-1">
              <Label htmlFor="password" className="text-xs text-slate-500">
                Password
              </Label>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={user.password}
                  onChange={handleChange}
                  className={inputClass(fieldErrors.password, 'w-full pr-9')}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  required
                  autoComplete='current-password'
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <FieldError id="password-error" message={fieldErrors.password} />

            </div>

            {/* wrong password, server down, too many attempts... */}
            {formError && (
              <p className="text-xs text-red-600" role="alert">
                {formError}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-9 mt-2 bg-green-800 hover:bg-green-900 text-sm text-white rounded-sm disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>

            <p className="text-center text-xs text-slate-500">
              Not Registered?{' '}
              <Link
                to="/register"
                className="text-green-800 font-semibold hover:underline"
              >
                Register
              </Link>
            </p>

          </form>
        </CardContent>
      </Card>
    </div>
  )
}
export default Login