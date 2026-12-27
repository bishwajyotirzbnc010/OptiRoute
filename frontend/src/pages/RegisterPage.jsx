import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    preferred_city: 'Kathmandu',
    preferred_theme: 'balanced',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(form)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 sm:p-8 shadow-[0_8px_24px_rgba(31,27,22,0.05)] animate-enter">
          <h1 className="text-[24px] font-medium text-[#1f1b16]">Create account</h1>
          <p className="mt-1.5 text-[14px] text-[#5e554a]">
            Choose your default city and exploration focus
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/8 px-3 py-2.5 text-[13px] text-[#b91c1c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Bishwajyoti Rajbanshi"
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Password (min 6 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Create password"
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-city"
                  className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
                >
                  Preferred city
                </label>
                <select
                  id="reg-city"
                  value={form.preferred_city}
                  onChange={(e) => setForm({ ...form, preferred_city: e.target.value })}
                  className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
                >
                  <option value="Kathmandu">Kathmandu</option>
                  <option value="Biratnagar">Biratnagar</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="reg-theme"
                  className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
                >
                  Focus theme
                </label>
                <select
                  id="reg-theme"
                  value={form.preferred_theme}
                  onChange={(e) => setForm({ ...form, preferred_theme: e.target.value })}
                  className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
                >
                  <option value="balanced">Balanced</option>
                  <option value="photography">Photography</option>
                  <option value="food">Culinary</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-lg bg-[#b45309] hover:bg-[#92400e] disabled:opacity-60 text-[#fdfbf7] font-medium text-[14px] active:scale-[0.98] cursor-pointer"
            >
              {submitting ? 'Creating account' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#5e554a]">
            Already registered?{' '}
            <Link to="/login" className="text-[#92400e] hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
