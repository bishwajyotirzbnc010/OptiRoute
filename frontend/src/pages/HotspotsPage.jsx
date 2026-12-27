import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, MapPin, Plus, Search, Star, X } from 'lucide-react'
import api from '../api/client'
import AppShell from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { useCustomRoute } from '../context/CustomRouteContext'

const WINDOW_LABELS = {
  sunrise: 'Sunrise',
  morning: 'Morning',
  afternoon: 'Afternoon',
  golden_hour: 'Golden hour',
  sunset: 'Sunset',
  evening: 'Evening',
  anytime: 'Anytime',
}

const CATEGORY_DOT = {
  photography: 'bg-[#b45309]',
  food: 'bg-[#15803d]',
  heritage: 'bg-[#5e554a]',
  nature: 'bg-[#2f5d50]',
}

function formatTime(hhmmss) {
  if (!hhmmss) return '--:--'
  return hhmmss.slice(0, 5)
}

export default function HotspotsPage() {
  const { user } = useAuth()
  const { selectedSpots, toggleSpot, hasSpot } = useCustomRoute()

  const [city, setCity] = useState(user?.preferred_city || 'All')
  const [category, setCategory] = useState('all')
  const [windowFilter, setWindowFilter] = useState('all')
  const [query, setQuery] = useState('')

  const [pois, setPois] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  // Review composer
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    crowd_level: 'moderate',
    suggested_best_time: 'golden_hour',
    photo_frame_tip: '',
    comment: '',
  })
  const [reviewMsg, setReviewMsg] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  // New POI modal
  const [showAddModal, setShowAddModal] = useState(false)
  const [newPoi, setNewPoi] = useState({
    city_name: user?.preferred_city || 'Kathmandu',
    name: '',
    category: 'photography',
    subcategory: '',
    description: '',
    address: '',
    latitude: '27.7172',
    longitude: '85.3240',
    open_hour: '06:00',
    close_hour: '19:30',
    recommended_duration_min: 45,
    best_time_window: 'golden_hour',
    photo_tip: '',
    must_try_item: '',
    entry_fee_npr: 0,
  })
  const [addError, setAddError] = useState('')
  const [creatingPoi, setCreatingPoi] = useState(false)

  const fetchPois = async () => {
    setLoading(true)
    try {
      const params = {}
      if (city && city !== 'All') params.city = city
      if (category !== 'all') params.category = category
      if (windowFilter !== 'all') params.best_time_window = windowFilter
      if (query.trim()) params.q = query.trim()

      const res = await api.get('/api/pois', { params })
      setPois(res.data)
      if (res.data.length > 0 && !res.data.some((p) => p.id === selectedId)) {
        setSelectedId(res.data[0].id)
      } else if (res.data.length === 0) {
        setSelectedId(null)
        setDetail(null)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPois()
  }, [city, category, windowFilter, query])

  const loadDetail = async (id) => {
    if (!id) return
    setDetailLoading(true)
    try {
      const res = await api.get(`/api/pois/${id}`)
      setDetail(res.data)
      setReviewForm((prev) => ({
        ...prev,
        suggested_best_time: res.data.best_time_window || 'golden_hour',
      }))
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    if (selectedId) loadDetail(selectedId)
  }, [selectedId])

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!detail) return
    setReviewMsg('')
    setSubmittingReview(true)
    try {
      await api.post(`/api/pois/${detail.id}/reviews`, reviewForm)
      setReviewForm({
        rating: 5,
        crowd_level: 'moderate',
        suggested_best_time: detail.best_time_window || 'golden_hour',
        photo_frame_tip: '',
        comment: '',
      })
      setReviewMsg('Review posted')
      await Promise.all([loadDetail(detail.id), fetchPois()])
    } catch (err) {
      setReviewMsg(err.response?.data?.detail || 'Could not post review')
    } finally {
      setSubmittingReview(false)
    }
  }

  const handleCreatePoi = async (e) => {
    e.preventDefault()
    setAddError('')
    setCreatingPoi(true)
    try {
      const res = await api.post('/api/pois', {
        ...newPoi,
        latitude: Number(newPoi.latitude),
        longitude: Number(newPoi.longitude),
        recommended_duration_min: Number(newPoi.recommended_duration_min),
        entry_fee_npr: Number(newPoi.entry_fee_npr),
        photo_tip: newPoi.photo_tip || null,
        must_try_item: newPoi.must_try_item || null,
      })
      setShowAddModal(false)
      setCity(res.data.city_name)
      setSelectedId(res.data.id)
      await fetchPois()
    } catch (err) {
      setAddError(err.response?.data?.detail || 'Could not save hotspot')
    } finally {
      setCreatingPoi(false)
    }
  }

  const actions = (
    <div className="flex items-center gap-2">
      {selectedSpots.length > 0 && (
        <Link
          to="/planner"
          className="h-9 px-3.5 rounded-lg inline-flex items-center gap-2 text-[13px] font-medium bg-[#efe9df] text-[#1f1b16] border border-[rgba(31,27,22,0.09)] hover:bg-[#e7dfd2]"
        >
          <span>Custom route</span>
          <span className="font-mono-tabular text-[#92400e]">{selectedSpots.length}</span>
        </Link>
      )}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="h-9 px-3.5 rounded-lg inline-flex items-center gap-1.5 text-[13px] font-medium bg-[#1f1b16] text-[#fdfbf7] hover:bg-[#332d26] active:scale-[0.98] cursor-pointer"
      >
        <Plus className="w-4 h-4" strokeWidth={1.5} />
        <span>Catalog spot</span>
      </button>
    </div>
  )

  return (
    <AppShell
      title="Hotspots"
      subtitle="Photography viewpoints, heritage squares, and local kitchens"
      actions={actions}
    >
      {/* Filters Bar */}
      <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-[#7b7266] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search spots, dishes, or landmarks"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[14px] text-[#1f1b16] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
          />
        </div>

        <select
          aria-label="City filter"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
        >
          <option value="All">All cities</option>
          <option value="Kathmandu">Kathmandu</option>
          <option value="Biratnagar">Biratnagar</option>
        </select>

        <select
          aria-label="Category filter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
        >
          <option value="all">All categories</option>
          <option value="photography">Photography</option>
          <option value="food">Culinary / Food</option>
          <option value="heritage">Heritage</option>
        </select>

        <select
          aria-label="Optimal window filter"
          value={windowFilter}
          onChange={(e) => setWindowFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] text-[13px] text-[#1f1b16] focus:outline-none focus:border-[#b45309]"
        >
          <option value="all">Any light window</option>
          <option value="sunrise">Sunrise</option>
          <option value="morning">Morning</option>
          <option value="afternoon">Afternoon</option>
          <option value="golden_hour">Golden hour</option>
          <option value="sunset">Sunset</option>
          <option value="evening">Evening</option>
        </select>
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between px-1 pb-1 text-[12px] text-[#7b7266] font-mono-tabular">
            <span>{loading ? 'Loading' : `${pois.length} hotspots`}</span>
            <span>Sorted by rating</span>
          </div>

          {!loading && pois.length === 0 && (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 text-[14px] text-[#5e554a]">
              No hotspots match these filters. Clear search or switch city.
            </div>
          )}

          {pois.map((poi) => {
            const active = poi.id === selectedId
            const inRoute = hasSpot(poi.id)
            return (
              <button
                key={poi.id}
                type="button"
                onClick={() => setSelectedId(poi.id)}
                className={`w-full text-left rounded-xl border p-4 cursor-pointer ${
                  active
                    ? 'bg-[#fdfbf7] border-[#b45309] shadow-[0_1px_2px_rgba(31,27,22,0.05)]'
                    : 'bg-[#fdfbf7] border-[rgba(31,27,22,0.09)] hover:bg-[#efe9df]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          CATEGORY_DOT[poi.category] || 'bg-[#7b7266]'
                        }`}
                      />
                      <span className="text-[15px] font-medium text-[#1f1b16] truncate">
                        {poi.name}
                      </span>
                    </div>
                    <div className="mt-1 text-[13px] text-[#5e554a] truncate">
                      {poi.city_name} · {poi.subcategory || poi.category}
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono-tabular">
                    <div className="text-[13px] font-medium text-[#1f1b16]">
                      {poi.avg_rating > 0 ? poi.avg_rating.toFixed(1) : 'New'}
                    </div>
                    <div className="text-[12px] text-[#7b7266]">
                      {WINDOW_LABELS[poi.best_time_window] || poi.best_time_window}
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[rgba(31,27,22,0.06)] flex items-center justify-between text-[12px] font-mono-tabular text-[#7b7266]">
                  <span>
                    {formatTime(poi.open_hour)}–{formatTime(poi.close_hour)} ·{' '}
                    {poi.recommended_duration_min} min
                  </span>
                  {inRoute && (
                    <span className="text-[#92400e] font-medium">In custom route</span>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Right Location Info & Reviews */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          {detailLoading && !detail ? (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 text-[14px] text-[#7b7266]">
              Loading location details
            </div>
          ) : detail ? (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[rgba(31,27,22,0.08)]">
                <div>
                  <div className="flex items-center gap-2 text-[12px] font-mono-tabular text-[#7b7266]">
                    <span>{detail.city_name}</span>
                    <span>·</span>
                    <span>{detail.latitude.toFixed(4)}° N, {detail.longitude.toFixed(4)}° E</span>
                  </div>
                  <h2 className="mt-1 text-[22px] font-medium text-[#1f1b16]">
                    {detail.name}
                  </h2>
                  <p className="mt-1 text-[13px] text-[#5e554a]">
                    {detail.address || detail.subcategory}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSpot(detail)}
                  className={`h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[13px] font-medium active:scale-[0.98] cursor-pointer ${
                    hasSpot(detail.id)
                      ? 'bg-[#efe9df] text-[#1f1b16] border border-[#b45309]/50'
                      : 'bg-[#b45309] text-[#fdfbf7] hover:bg-[#92400e]'
                  }`}
                >
                  {hasSpot(detail.id) ? (
                    <>
                      <Check className="w-4 h-4 text-[#92400e]" strokeWidth={1.5} />
                      <span>Added to custom route</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="w-4 h-4" strokeWidth={1.5} />
                      <span>Add to custom route</span>
                    </>
                  )}
                </button>
              </div>

              {/* Description & Key Meta */}
              <div>
                <p className="text-[14px] leading-[22px] text-[#1f1b16]">
                  {detail.description}
                </p>

                <div className="grid sm:grid-cols-4 gap-3 mt-4">
                  <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3">
                    <div className="text-[12px] text-[#7b7266]">Hours</div>
                    <div className="mt-1 text-[14px] font-mono-tabular text-[#1f1b16]">
                      {formatTime(detail.open_hour)}–{formatTime(detail.close_hour)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3">
                    <div className="text-[12px] text-[#7b7266]">Best window</div>
                    <div className="mt-1 text-[14px] font-medium text-[#92400e]">
                      {WINDOW_LABELS[detail.best_time_window] || detail.best_time_window}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3">
                    <div className="text-[12px] text-[#7b7266]">Suggested stay</div>
                    <div className="mt-1 text-[14px] font-mono-tabular text-[#1f1b16]">
                      {detail.recommended_duration_min} min
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3">
                    <div className="text-[12px] text-[#7b7266]">Entry fee</div>
                    <div className="mt-1 text-[14px] font-mono-tabular text-[#1f1b16]">
                      {detail.entry_fee_npr > 0 ? `NPR ${detail.entry_fee_npr}` : 'Free'}
                    </div>
                  </div>
                </div>

                {(detail.photo_tip || detail.must_try_item) && (
                  <div className="mt-4 space-y-2">
                    {detail.photo_tip && (
                      <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3.5">
                        <div className="text-[12px] font-medium text-[#92400e]">
                          Photography framing note
                        </div>
                        <p className="mt-1 text-[13px] leading-[20px] text-[#5e554a]">
                          {detail.photo_tip}
                        </p>
                      </div>
                    )}
                    {detail.must_try_item && (
                      <div className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] p-3.5">
                        <div className="text-[12px] font-medium text-[#15803d]">
                          Recommended dish
                        </div>
                        <p className="mt-1 text-[13px] text-[#1f1b16]">
                          {detail.must_try_item}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Community Reviews Section */}
              <div className="pt-5 border-t border-[rgba(31,27,22,0.08)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[15px] font-medium text-[#1f1b16]">
                    Community notes ({detail.reviews.length})
                  </h3>
                  <div className="inline-flex items-center gap-1 text-[13px] font-mono-tabular text-[#5e554a]">
                    <Star className="w-3.5 h-3.5 text-[#b45309]" strokeWidth={1.5} />
                    <span>
                      {detail.avg_rating > 0 ? detail.avg_rating.toFixed(1) : 'No ratings'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {detail.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-medium text-[#1f1b16]">{rev.author_name}</span>
                        <span className="font-mono-tabular text-[#7b7266]">
                          {rev.rating}/5 · Crowd: {rev.crowd_level}
                          {rev.suggested_best_time
                            ? ` · Best: ${WINDOW_LABELS[rev.suggested_best_time] || rev.suggested_best_time}`
                            : ''}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-[20px] text-[#5e554a]">
                        {rev.comment}
                      </p>
                      {rev.photo_frame_tip && (
                        <p className="mt-1.5 text-[12px] text-[#7b7266]">
                          Frame tip: {rev.photo_frame_tip}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Inline Review Form */}
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-5 pt-5 border-t border-[rgba(31,27,22,0.08)] space-y-3"
                >
                  <div className="text-[13px] font-medium text-[#1f1b16]">
                    Add a field review
                  </div>

                  {reviewMsg && (
                    <div className="text-[13px] text-[#92400e]">{reviewMsg}</div>
                  )}

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12px] text-[#5e554a] mb-1">Rating</label>
                      <select
                        value={reviewForm.rating}
                        onChange={(e) =>
                          setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                        }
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
                      <label className="block text-[12px] text-[#5e554a] mb-1">
                        Crowd density
                      </label>
                      <select
                        value={reviewForm.crowd_level}
                        onChange={(e) =>
                          setReviewForm({ ...reviewForm, crowd_level: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px]"
                      >
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] text-[#5e554a] mb-1">
                        Suggested hour
                      </label>
                      <select
                        value={reviewForm.suggested_best_time}
                        onChange={(e) =>
                          setReviewForm({
                            ...reviewForm,
                            suggested_best_time: e.target.value,
                          })
                        }
                        className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px]"
                      >
                        {Object.entries(WINDOW_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={reviewForm.photo_frame_tip}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, photo_frame_tip: e.target.value })
                    }
                    placeholder="Optional photo angle or dish tip"
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
                  />

                  <textarea
                    required
                    minLength={4}
                    rows={2}
                    value={reviewForm.comment}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, comment: e.target.value })
                    }
                    placeholder="Share timing, lighting, or food quality observations"
                    className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] p-3 text-[13px] placeholder-[#7b7266] focus:outline-none focus:border-[#b45309]"
                  />

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="h-9 px-4 rounded-lg bg-[#1f1b16] hover:bg-[#332d26] disabled:opacity-60 text-[#fdfbf7] text-[13px] font-medium active:scale-[0.98] cursor-pointer"
                  >
                    {submittingReview ? 'Submitting' : 'Post note'}
                  </button>
                </form>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Catalog New Spot Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f1b16]/35">
          <div className="w-full max-w-lg rounded-2xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 shadow-[0_8px_24px_rgba(31,27,22,0.12)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[18px] font-medium text-[#1f1b16]">
                Catalog a hidden hotspot
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[#5e554a] hover:bg-[#efe9df] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {addError && (
              <div className="mb-4 rounded-lg border border-[#b91c1c]/25 bg-[#b91c1c]/8 px-3 py-2 text-[13px] text-[#b91c1c]">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreatePoi} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">City</label>
                  <select
                    value={newPoi.city_name}
                    onChange={(e) => {
                      const c = e.target.value
                      setNewPoi({
                        ...newPoi,
                        city_name: c,
                        latitude: c === 'Biratnagar' ? '26.4525' : '27.7172',
                        longitude: c === 'Biratnagar' ? '87.2718' : '85.3240',
                      })
                    }}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
                  >
                    <option value="Kathmandu">Kathmandu</option>
                    <option value="Biratnagar">Biratnagar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Category</label>
                  <select
                    value={newPoi.category}
                    onChange={(e) => setNewPoi({ ...newPoi, category: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
                  >
                    <option value="photography">Photography</option>
                    <option value="food">Culinary / Food</option>
                    <option value="heritage">Heritage</option>
                    <option value="nature">Nature</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#5e554a] mb-1">Spot name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newPoi.name}
                  onChange={(e) => setNewPoi({ ...newPoi, name: e.target.value })}
                  placeholder="Chobhar Gorge Viewpoint"
                  className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newPoi.latitude}
                    onChange={(e) => setNewPoi({ ...newPoi, latitude: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newPoi.longitude}
                    onChange={(e) => setNewPoi({ ...newPoi, longitude: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px] font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Opens</label>
                  <input
                    type="time"
                    required
                    value={newPoi.open_hour}
                    onChange={(e) => setNewPoi({ ...newPoi, open_hour: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Closes</label>
                  <input
                    type="time"
                    required
                    value={newPoi.close_hour}
                    onChange={(e) => setNewPoi({ ...newPoi, close_hour: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">Best window</label>
                  <select
                    value={newPoi.best_time_window}
                    onChange={(e) =>
                      setNewPoi({ ...newPoi, best_time_window: e.target.value })
                    }
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-2.5 text-[13px]"
                  >
                    {Object.entries(WINDOW_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#5e554a] mb-1">Description</label>
                <textarea
                  required
                  minLength={10}
                  rows={2}
                  value={newPoi.description}
                  onChange={(e) => setNewPoi({ ...newPoi, description: e.target.value })}
                  placeholder="Describe why this spot is worth visiting"
                  className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] p-3 text-[13px]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">
                    Photo tip (optional)
                  </label>
                  <input
                    type="text"
                    value={newPoi.photo_tip}
                    onChange={(e) => setNewPoi({ ...newPoi, photo_tip: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5e554a] mb-1">
                    Must-try dish (optional)
                  </label>
                  <input
                    type="text"
                    value={newPoi.must_try_item}
                    onChange={(e) => setNewPoi({ ...newPoi, must_try_item: e.target.value })}
                    className="w-full h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-[13px]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-4 rounded-lg text-[13px] text-[#5e554a] hover:bg-[#efe9df] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingPoi}
                  className="h-9 px-4 rounded-lg bg-[#b45309] hover:bg-[#92400e] disabled:opacity-60 text-[#fdfbf7] text-[13px] font-medium cursor-pointer"
                >
                  {creatingPoi ? 'Saving' : 'Save hotspot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}
