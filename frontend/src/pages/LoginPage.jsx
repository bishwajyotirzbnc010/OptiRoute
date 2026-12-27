import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/client'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || 'Incorrect email or password')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = () => {
    setEmail('explorer@optiroute.local')
    setPassword('optiroute123')
  }

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 sm:p-8 shadow-[0_8px_24px_rgba(31,27,22,0.05)] animate-enter">
          <h1 className="text-[24px] font-medium text-[#1f1b16]">Sign in</h1>
          <p className="mt-1.5 text-[14px] text-[#5e554a]">
            Open your itinerary workspace and community notes
          </p>

          <button
            type="button"
            onClick={fillDemo}
            className="mt-5 w-full h-9 px-3 rounded-lg text-[13px] font-medium bg-[#efe9df] text-[#1f1b16] border border-[rgba(31,27,22,0.09)] hover:bg-[#e7dfd2] active:scale-[0.98] cursor-pointer"
          >
            Use demo explorer account
          </button>

          {error && (
            <div className="mt-4 rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/8 px-3 py-2.5 text-[13px] text-[#b91c1c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-lg bg-[#1f1b16] hover:bg-[#332d26] disabled:opacity-60 text-[#fdfbf7] font-medium text-[14px] active:scale-[0.98] cursor-pointer"
            >
              {submitting ? 'Signing in' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#5e554a]">
            New to OptiRoute?{' '}
            <Link to="/register" className="text-[#92400e] hover:underline font-medium">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
