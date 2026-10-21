
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button, Input } from '@base-ui/react'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import logo from '../assets/logo.png'
import api from '@/api/axios'

const Register = () => {
    const navigate = useNavigate()

    const [user, setUser] = useState({
        name: '',
        email: '',
        password: '',
        role: 'farmer',
    })

    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => {
        setUser((prevDetails) => ({
            ...prevDetails,
            [e.target.name]: e.target.value,
        }))

        setError('')
    }

    const handleRegister = async (e) => {
        e.preventDefault()
        setError('')

        if (user.password.length < 6) {
            setError('Password must be at least 6 characters.')
            return
        }

        try {
            setLoading(true)

            const response = await api.post('/user/register', {
                name: user.name.trim(),
                email: user.email.trim(),
                password: user.password,
                role: user.role,
            })

            if (response.data.success) {
                navigate('/login')
            } else {
                setError(response.data.message || 'Registration failed.')
            }
        } catch (error) {
            setError(
                error.response?.data?.message || 'Unable to register. Please try again.'
            )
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
                    <form onSubmit={handleRegister} className="grid gap-3">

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
                                placeholder="Enter your name"
                                className="h-8 w-full text-sm px-3 border border-gray-300 hover:border-green-500 focus:border-green-600 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:border-green-500 rounded-sm"
                                required
                                autoComplete="name"
                            />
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
                                placeholder="Enter your email"
                                className="h-8 w-full text-sm px-3 border border-gray-300 hover:border-green-500 focus:border-green-600 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:border-green-500 rounded-sm"
                                required
                                autoComplete="email"
                            />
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
                                    placeholder="Create password"
                                    className="h-8 w-full text-sm px-3 pr-9 border border-gray-300 hover:border-green-600 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:border-green-500 rounded-sm"
                                    required
                                    minLength={6}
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
                                className="h-8 w-full bg-white text-sm px-2 border border-gray-300 hover:border-green-500 focus:border-green-600 focus:outline-none rounded-sm"
                                required
                            >
                                <option value="farmer">Farmer</option>
                                <option value="buyer">Buyer</option>
                            </select>
                        </div>

                        {/* Error */}
                        {error && (
                            <p className="text-xs text-red-600" role="alert">
                                {error}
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
