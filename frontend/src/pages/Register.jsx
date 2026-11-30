import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button, Input } from '@base-ui/react'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import logo from '../assets/logo.png'
import api from '@/api/axios'
import { getApiError } from '@/utils/apiError'
import { validateEmail, validateName, validatePassword, validateRole } from '@/utils/validator.js'

const FIELDS = ['name', 'email', 'password', 'role']

// one rule per field (same rules the server applies)
const rules = {
    name: (form) => validateName(form.name),
    email: (form) => validateEmail(form.email),
    password: (form) => validatePassword(form.password, { name: form.name, email: form.email }),
    role: (form) => validateRole(form.role),
}

const inputClass = (hasError, extra = '') =>
    `h-8 w-full text-sm px-3 ${extra} border rounded-sm focus:outline-none focus:ring-0 focus-visible:ring-0 ${hasError
        ? 'border-red-500 hover:border-red-500 focus:border-red-600 focus-visible:border-red-500'
        : 'border-gray-300 hover:border-green-500 focus:border-green-600 focus-visible:border-green-500'
    }`

const FieldError = ({ id, message }) =>
    message ? (
        <p id={id} role="alert" className="text-[11px] leading-snug text-red-600">
            {message}
        </p>
    ) : null

const Register = () => {
    const navigate = useNavigate()

    const [user, setUser] = useState({
        name: '',
        email: '',
        password: '',
        role: 'farmer',
    })

    const [showPassword, setShowPassword] = useState(false)
    const [fieldErrors, setFieldErrors] = useState({}) // message per field
    const [touched, setTouched] = useState({}) // fields the person has already left
    const [formError, setFormError] = useState('') // errors that don't belong to one field
    const [loading, setLoading] = useState(false)

    const check = (field, form) => rules[field](form) ?? ''

    const focusField = (field) => document.getElementById(field)?.focus()

    const handleChange = (e) => {
        const { name, value } = e.target
        const next = { ...user, [name]: value }

        setUser(next)
        setFormError('')

        // keep messages of visited fields up to date while typing
        setFieldErrors((prev) => {
            const updated = { ...prev }
            FIELDS.forEach((field) => {
                if (touched[field] || (field === name && prev[field])) {
                    updated[field] = check(field, next)
                }
            })
            return updated
        })
    }

    const handleBlur = (e) => {
        const { name } = e.target
        setTouched((prev) => ({ ...prev, [name]: true }))
        setFieldErrors((prev) => ({ ...prev, [name]: check(name, user) }))
    }

    const handleRegister = async (e) => {
        e.preventDefault()
        setFormError('')

        // check everything before talking to the server
        const errors = {}
        FIELDS.forEach((field) => {
            const message = check(field, user)
            if (message) errors[field] = message
        })

        setTouched({ name: true, email: true, password: true, role: true })
        setFieldErrors(errors)

        const firstInvalid = FIELDS.find((field) => errors[field])
        if (firstInvalid) {
            focusField(firstInvalid)
            return
        }

        try {
            setLoading(true)

            const response = await api.post('/user/register', {
                name: user.name.trim(),
                email: user.email.trim().toLowerCase(),
                password: user.password,
                role: user.role,
            })

            if (response.data.success) {
                navigate('/login', { replace: true, state: { registered: true } })
            } else {
                setFormError(response.data.message || 'Registration failed.')
            }
        } catch (error) {
            const serverErrors = error.response?.data?.errors

            if (serverErrors) {
                // the server named the fields that are wrong (e.g. "email already exists")
                setFieldErrors((prev) => ({ ...prev, ...serverErrors }))
                const first = FIELDS.find((field) => serverErrors[field])
                if (first) focusField(first)
                else setFormError(error.response.data.message)
            } else {
                setFormError(getApiError(error, 'Unable to register. Please try again.'))
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-white px-4 border-none">
            <Card className="w-full max-w-[280px] ring-0 border-t-3 border-t-green-800 shadow-sm py-0 pt-0 overflow-hidden">

                <CardHeader className="pt-5 pb-2">
                    <CardTitle className="text-lg font-bold text-green-900">
                        <img
                            src={logo}
                            alt="Agri2Bid Logo"
                            className="w-16 h-16 mx-auto object-contain"
                        />
                    </CardTitle>

                    <div className="mt-2 h-px w-full bg-green-100"></div>
                </CardHeader>

                <CardContent className="pb-5">
                    {/* noValidate: our own messages are shown instead of the browser's pop-ups */}
                    <form onSubmit={handleRegister} className="grid gap-3" noValidate>

                        {/* Name */}
                        <div className="grid gap-1">
                            <Label htmlFor="name" className="text-xs text-slate-500">
                                Full Name
                            </Label>

                            <Input
                                id="name"
                                type="text"
                                name="name"
                                value={user.name}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="Enter your name"
                                className={inputClass(fieldErrors.name)}
                                aria-invalid={!!fieldErrors.name}
                                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                                required
                                maxLength={60}
                                autoComplete="name"
                            />
                            <FieldError id="name-error" message={fieldErrors.name} />
                        </div>

                        {/* Email */}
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
                                onBlur={handleBlur}
                                placeholder="Enter your email"
                                className={inputClass(fieldErrors.email)}
                                aria-invalid={!!fieldErrors.email}
                                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                                required
                                maxLength={254}
                                autoComplete="email"
                            />
                            <FieldError id="email-error" message={fieldErrors.email} />
                        </div>

                        {/* Password */}
                        <div className="grid gap-1">
                            <Label htmlFor="password" className="text-xs text-slate-500">
                                Password
                            </Label>

                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={user.password}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    placeholder="Create password"
                                    className={inputClass(fieldErrors.password, 'pr-9')}
                                    aria-invalid={!!fieldErrors.password}
                                    aria-describedby="password-help"
                                    required
                                    maxLength={64}
                                    autoComplete="new-password"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>

                            {fieldErrors.password ? (
                                <FieldError id="password-help" message={fieldErrors.password} />
                            ) : (
                                <p id="password-help" className="text-[11px] leading-snug text-slate-400">
                                    8+ characters with upper and lower case, a number and a symbol.
                                </p>
                            )}
                        </div>

                        {/* Role */}
                        <div className="grid gap-1">
                            <Label htmlFor="role" className="text-xs text-slate-500">
                                Register As
                            </Label>

                            <select
                                id="role"
                                name="role"
                                value={user.role}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                aria-invalid={!!fieldErrors.role}
                                className="h-8 w-full bg-white text-sm px-2 border border-gray-300 hover:border-green-500 focus:border-green-600 focus:outline-none rounded-sm"
                                required
                            >
                                <option value="farmer">Farmer</option>
                                <option value="buyer">Buyer</option>
                            </select>
                            <FieldError id="role-error" message={fieldErrors.role} />
                        </div>

                        {/* Error that isn't about one field (network, server, rate limit) */}
                        {formError && (
                            <p className="text-xs text-red-600" role="alert">
                                {formError}
                            </p>
                        )}

                        {/* Register button */}
                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full h-9 mt-2 bg-green-800 hover:bg-green-900 text-sm text-white rounded-sm disabled:opacity-60"
                        >
                            {loading ? 'Registering...' : 'Register'}
                        </Button>

                        <p className="text-center text-xs text-slate-500">
                            Already registered?{' '}
                            <Link
                                to="/login"
                                className="text-green-800 font-semibold hover:underline"
                            >
                                Login
                            </Link>
                        </p>

                    </form>
                </CardContent>
            </Card>
        </div>
    )
}

export default Register