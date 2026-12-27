import { useState } from 'react'
import { Check } from 'lucide-react'
import AppShell from '../components/AppShell'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    preferred_city: user?.preferred_city || 'Kathmandu',
    preferred_theme: user?.preferred_theme || 'balanced',
  })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaved(false)
    setError('')
    setSaving(true)
    try {
      await updateProfile(form)
      setSaved(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update profile settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell
      title="Profile settings"
      subtitle={`Signed in as ${user?.email}`}
    >
      <div className="max-w-xl">
        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
          <h2 className="text-[16px] font-medium text-[#1f1b16]">
            Default planning preferences
          </h2>
          <p className="mt-1 text-[13px] text-[#7b7266]">
            Used as initial defaults when generating new routes
          </p>

          {saved && (
            <div className="mt-4 rounded-lg border border-[#15803d]/25 bg-[#15803d]/8 px-3 py-2.5 text-[13px] text-[#15803d] flex items-center gap-2">
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Preferences saved</span>
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/8 px-3 py-2.5 text-[13px] text-[#b91c1c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full h-10 rounded-lg border border-[rgba(31,27,22,0.14)] bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
                >
                  Preferred city
                </label>
                <select
                  id="profile-city"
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
                  htmlFor="profile-theme"
                  className="block text-[13px] font-medium text-[#5e554a] mb-1.5"
                >
                  Preferred theme
                </label>
                <select
                  id="profile-theme"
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
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-[#1f1b16] hover:bg-[#332d26] disabled:opacity-60 text-[#fdfbf7] font-medium text-[14px] active:scale-[0.98] cursor-pointer"
            >
              {saving ? 'Saving' : 'Save changes'}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  )
}
