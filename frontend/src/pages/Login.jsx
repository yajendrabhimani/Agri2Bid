import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button, Input } from '@base-ui/react'
import { Eye, EyeOff } from 'lucide-react'
import React from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import logo from '../assets/logo.png'
import api from '@/api/axios'
import { useAuth } from '@/context/AuthContext'

const Login = () => {

  const navigate = useNavigate()

  const { login } = useAuth()

  const [user, setUser] = useState({
    email: "",
    password: ""
  })

  const handleLogin = async (e) => {

    // very important to have an preventDefault()
    // becuase it will protect us from uncommon behaviour of form submitting and console
    e.preventDefault()

    try {

      const response = await api.post('/user/login-user', { email: user.email.trim(), password: user.password })

      localStorage.setItem("accessToken", response.data.accessToken)
      localStorage.setItem("refreshToken", response.data.refreshToken)
      localStorage.setItem("user", JSON.stringify(response.data.user));

      login()
      if (response.data.user.role === "farmer") {
        navigate("/farmer/create-auction");
      }
      else if (response.data.user.role === "buyer") {
        navigate("/auctions");
      }
    }
    catch (error) {
      console.log("error in login: ", error.response)
    }
  }

  const handleChange = (e) => {
    // this is because when suppose user is entering the "email" but by mistake he type "e" instade of "b"
    // then at that time this funciton will still have past characters or value we can say 
    setUser((prevDetails) => ({
      ...prevDetails,
      [e.target.name]: e.target.value
    }))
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
          <form onSubmit={handleLogin} className="grid gap-3" >

            <div className="grid gap-1">
              <Label htmlFor="email" className="text-xs text-slate-500">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                name="email"
                onChange={handleChange}
                className=" h-8 text-sm px-3  border border-gray-300 hover:border-green-500 focus:border-green-600 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:border-green-500 rounded-sm"
                required
                autoComplete='new-email'
              />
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
                  onChange={handleChange}
                  className=" h-8 w-46 text-sm px-3 border border-gray-300 hover:border-green-600 focus:green-blue-800 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:border-green-500 rounded-sm"
                  required
                  autoComplete='new-password'
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

            </div>

            <Button
              type="submit"
              className="w-full h-9 mt-2 bg-green-800 hover:bg-green-900 text-sm text-white rounded-sm"
            >
              Login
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