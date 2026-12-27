import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import AppShell from '../components/AppShell'

const WINDOW_LABELS = {
  sunrise: 'Sunrise',
  morning: 'Morning',
  afternoon: 'Afternoon',
  golden_hour: 'Golden hour',
  sunset: 'Sunset',
  evening: 'Evening',
  anytime: 'Anytime',
}

export default function ReviewsPage() {
  const [city, setCity] = useState('All')
  const [crowd, setCrowd] = useState('all')
  const [reviews, setReviews] = useState([])
  const [pois, setPois] = useState([])
  const [loading, setLoading] = useState(true)

  const [form, setForm] = useState({
    poi_id: '',
    rating: 5,
    crowd_level: 'low',
    suggested_best_time: 'golden_hour',
    photo_frame_tip: '',
    comment: '',
  })
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const params = {}
      if (city !== 'All') params.city = city
      if (crowd !== 'all') params.crowd_level = crowd
      const [revRes, poiRes] = await Promise.all([
        api.get('/api/reviews', { params }),
        api.get('/api/pois'),
      ])
      setReviews(revRes.data)
      setPois(poiRes.data)
      if (!form.poi_id && poiRes.data.length > 0) {
        setForm((prev) => ({ ...prev, poi_id: String(poiRes.data[0].id) }))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [city, crowd])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.poi_id) return
    setNotice('')
    setSubmitting(true)
    try {
      await api.post(`/api/pois/${form.poi_id}/reviews`, {
        rating: Number(form.rating),
        crowd_level: form.crowd_level,
        suggested_best_time: form.suggested_best_time,
        photo_frame_tip: form.photo_frame_tip || null,
        comment: form.comment,
      })
      setForm((prev) => ({ ...prev, photo_frame_tip: '', comment: '' }))
      setNotice('Community note published')
      await loadData()
    } catch (err) {
      setNotice(err.response?.data?.detail || 'Could not publish note')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      title="Community reviews"
      subtitle="Crowd density reports, dining notes, and optimal lighting observations"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Feed */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {['All', 'Kathmandu', 'Biratnagar'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className={`h-8 px-3 rounded-lg text-[13px] font-medium cursor-pointer ${
                    city === c
                      ? 'bg-[#efe9df] text-[#1f1b16] border border-[rgba(31,27,22,0.09)]'
                      : 'text-[#5e554a] hover:text-[#1f1b16]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <select
              aria-label="Crowd level filter"
              value={crowd}
              onChange={(e) => setCrowd(e.target.value)}
              className="h-8 px-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[13px] text-[#1f1b16]"
            >
              <option value="all">All crowd levels</option>
              <option value="low">Low crowd</option>
              <option value="moderate">Moderate crowd</option>
              <option value="high">High crowd</option>
            </select>
          </div>

          {loading ? (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 text-[14px] text-[#7b7266]">
              Loading reviews
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 text-[14px] text-[#5e554a]">
              No reviews match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <Link
                        to="/hotspots"
                        className="text-[15px] font-medium text-[#1f1b16] hover:text-[#92400e]"
                      >
                        {rev.poi_name}
                      </Link>
                      <span className="ml-2 text-[12px] text-[#7b7266]">
                        {rev.city_name}
                      </span>
                    </div>
                    <div className="text-[12px] font-mono-tabular text-[#5e554a]">
                      {rev.rating}/5 · Crowd {rev.crowd_level}
                      {rev.suggested_best_time
                        ? ` · ${WINDOW_LABELS[rev.suggested_best_time] || rev.suggested_best_time}`
                        : ''}
                    </div>
                  </div>

                  <p className="mt-2.5 text-[14px] leading-[22px] text-[#5e554a]">
                    {rev.comment}
                  </p>

                  {rev.photo_frame_tip && (
                    <div className="mt-3 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] px-3 py-2 text-[12px] text-[#5e554a]">
                      <span className="font-medium text-[#92400e]">Framing tip: </span>
                      {rev.photo_frame_tip}
                    </div>
                  )}

                  <div className="mt-3 text-[12px] text-[#7b7266]">
                    Posted by {rev.author_name}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Quick Review Composer */}
        <aside className="lg:col-span-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 lg:sticky lg:top-6">
          <h2 className="text-[16px] font-medium text-[#1f1b16]">
            Contribute a field note
          </h2>
          <p className="mt-1 text-[13px] text-[#7b7266]">
            Help other travelers time crowds, food freshness, and light
          </p>

          {notice && (
            <div className="mt-4 rounded-lg border border-[#b45309]/25 bg-[#b45309]/10 px-3 py-2 text-[13px] text-[#92400e]">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-[12px] text-[#5e554a] mb-1">Hotspot</label>
              <select
                required
                value={form.poi_id}
                onChange={(e) => setForm({ ...form, poi_id: e.target.value })}
                className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
              >
                {pois.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.city_name} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#5e554a] mb-1">Rating</label>
                <select
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: e.target.value })}
                  className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#5e554a] mb-1">Crowd</label>
                <select
                  value={form.crowd_level}
                  onChange={(e) => setForm({ ...form, crowd_level: e.target.value })}
                  className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px]"
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#5e554a] mb-1">
                Optimal visiting window
              </label>
              <select
                value={form.suggested_best_time}
                onChange={(e) =>
                  setForm({ ...form, suggested_best_time: e.target.value })
                }
                className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
              >
                {Object.entries(WINDOW_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-[#5e554a] mb-1">
                Framing or ordering tip
              </label>
              <input
                type="text"
                value={form.photo_frame_tip}
                onChange={(e) =>
                  setForm({ ...form, photo_frame_tip: e.target.value })
                }
                placeholder="West terrace steps, 24mm lens"
                className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#5e554a] mb-1">Review</label>
              <textarea
                required
                minLength={4}
                rows={3}
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="Share lighting, crowd, or flavor feedback"
                className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] p-3 text-[13px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-9 rounded-lg bg-[#b45309] hover:bg-[#92400e] disabled:opacity-60 text-[#fdfbf7] text-[13px] font-medium active:scale-[0.98] cursor-pointer"
            >
              {submitting ? 'Publishing' : 'Publish review'}
            </button>
          </form>
        </aside>
      </div>
    </AppShell>
  )
}
