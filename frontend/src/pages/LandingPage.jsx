import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import api from '../api/client'
import Navbar from '../components/Navbar'
import SolarCurveChart from '../components/SolarCurveChart'
import { useAuth } from '../context/AuthContext'

const WINDOW_LABELS = {
  sunrise: 'Sunrise',
  morning: 'Morning',
  afternoon: 'Afternoon',
  golden_hour: 'Golden hour',
  sunset: 'Sunset',
  evening: 'Evening',
  anytime: 'Anytime',
}

export default function LandingPage() {
  const { user } = useAuth()
  const [cities, setCities] = useState([])
  const [activeCityName, setActiveCityName] = useState('Kathmandu')

  useEffect(() => {
    api
      .get('/api/cities/overview')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCities(res.data)
        }
      })
      .catch(() => setCities([]))
  }, [])

  const activeCity =
    cities.find((c) => c.name === activeCityName) || cities[0] || null

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-[1440px] mx-auto px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 animate-enter">
              <h1 className="font-display text-[44px] sm:text-[56px] lg:text-[64px] leading-[1.04] tracking-[-0.025em] font-normal text-[#1f1b16]">
                Right place at the right hour
              </h1>
              <p className="mt-6 text-[18px] leading-[28px] text-[#5e554a] max-w-[34rem]">
                OptiRoute sequences photography viewpoints and local food stops around
                golden-hour light, opening hours, and real transit time in Kathmandu and
                Biratnagar.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/planner' : '/register'}
                  className="h-11 px-5 rounded-lg inline-flex items-center gap-2 text-[14px] font-medium bg-[#b45309] text-[#fdfbf7] hover:bg-[#92400e] active:scale-[0.98]"
                >
                  <span>{user ? 'Plan an itinerary' : 'Create free account'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="h-11 px-5 rounded-lg inline-flex items-center text-[14px] font-medium bg-[#efe9df] text-[#1f1b16] border border-[rgba(31,27,22,0.09)] hover:bg-[#e7dfd2] active:scale-[0.98]"
                >
                  {user ? 'Open workspace' : 'Sign in'}
                </Link>
              </div>
            </div>

            {/* Product Preview Moment */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] shadow-[0_8px_24px_rgba(31,27,22,0.06)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(31,27,22,0.08)]">
                  <div>
                    <div className="text-[12px] font-mono-tabular text-[#7b7266]">
                      {activeCity
                        ? `${activeCity.latitude.toFixed(4)}° N · ${activeCity.longitude.toFixed(4)}° E`
                        : '27.7172° N · 85.3240° E'}
                    </div>
                    <h2 className="text-[16px] font-medium text-[#1f1b16] mt-0.5">
                      {activeCity ? `${activeCity.name} solar & route window` : 'Solar & route window'}
                    </h2>
                  </div>

                  <div className="inline-flex p-1 rounded-lg bg-[#efe9df] border border-[rgba(31,27,22,0.08)]">
                    {['Kathmandu', 'Biratnagar'].map((name) => {
                      const isSelected = (activeCity?.name || activeCityName) === name
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setActiveCityName(name)}
                          className={`h-8 px-3 rounded-md text-[13px] font-medium cursor-pointer ${
                            isSelected
                              ? 'bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]'
                              : 'text-[#5e554a] hover:text-[#1f1b16]'
                          }`}
                        >
                          {name}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Live Solar Metrics Row */}
                <div className="grid grid-cols-3 gap-4 py-4 border-b border-[rgba(31,27,22,0.08)]">
                  <div>
                    <div className="text-[12px] text-[#7b7266]">Sunrise</div>
                    <div className="text-[18px] font-medium font-mono-tabular text-[#1f1b16] mt-0.5">
                      {activeCity?.solar?.sunrise || '06:52'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#7b7266]">Evening golden hour</div>
                    <div className="text-[18px] font-medium font-mono-tabular text-[#92400e] mt-0.5">
                      {activeCity?.solar
                        ? `${activeCity.solar.evening_golden_start}–${activeCity.solar.evening_golden_end}`
                        : '16:41–17:32'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#7b7266]">Sunset</div>
                    <div className="text-[18px] font-medium font-mono-tabular text-[#1f1b16] mt-0.5">
                      {activeCity?.solar?.sunset || '17:15'}
                    </div>
                  </div>
                </div>

                {/* Solar Curve */}
                <div className="pt-4">
                  <SolarCurveChart solar={activeCity?.solar} height={190} />
                </div>

                {/* Signature Route Hairline Preview */}
                {activeCity?.highlights?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[rgba(31,27,22,0.08)]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[13px] font-medium text-[#5e554a]">
                        Sample timed sequence
                      </span>
                      <span className="text-[12px] font-mono-tabular text-[#7b7266]">
                        {activeCity.poi_count} seeded hotspots
                      </span>
                    </div>

                    <ol className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-[rgba(31,27,22,0.16)]">
                      {activeCity.highlights.map((spot) => (
                        <li
                          key={spot.id}
                          className="relative flex items-center justify-between gap-4 text-[14px]"
                        >
                          <span
                            className={`absolute -left-5 top-1.5 w-[7px] h-[7px] rounded-full ${
                              spot.best_time_window === 'golden_hour' ||
                              spot.best_time_window === 'sunset' ||
                              spot.best_time_window === 'sunrise'
                                ? 'bg-[#b45309]'
                                : 'bg-[#1f1b16]'
                            }`}
                          />
                          <div className="min-w-0">
                            <span className="font-medium text-[#1f1b16] truncate block">
                              {spot.name}
                            </span>
                            <span className="text-[12px] text-[#7b7266]">
                              {spot.subcategory || spot.category}
                            </span>
                          </div>
                          <div className="shrink-0 text-right font-mono-tabular">
                            <span className="text-[13px] text-[#1f1b16] block">
                              {WINDOW_LABELS[spot.best_time_window] || spot.best_time_window}
                            </span>
                            <span className="text-[12px] text-[#7b7266]">
                              {spot.recommended_duration_min} min
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Seeded Cities Index */}
        <section
          id="cities"
          className="border-t border-[rgba(31,27,22,0.09)] bg-[#fdfbf7]"
        >
          <div className="max-w-[1440px] mx-auto px-6 lg:px-8 py-16">
            <div className="max-w-xl mb-10">
              <h2 className="text-[28px] leading-[1.15] font-medium text-[#1f1b16]">
                Two seeded cities, mapped by light and kitchen hours
              </h2>
              <p className="mt-3 text-[15px] text-[#5e554a]">
                Every hotspot includes exact coordinates, opening hours, optimal lighting or
                dining windows, and verified community notes.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {cities.map((city) => (
                <div
                  key={city.id}
                  className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#f7f4ee] p-6"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-[20px] font-medium text-[#1f1b16]">
                      {city.name}, {city.country}
                    </h3>
                    <span className="text-[13px] font-mono-tabular text-[#5e554a]">
                      {city.photo_count} photo · {city.food_count} food
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] leading-[22px] text-[#5e554a]">
                    {city.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-[rgba(31,27,22,0.08)] flex flex-wrap gap-6 text-[13px] font-mono-tabular text-[#5e554a]">
                    <span>Sunrise {city.solar.sunrise}</span>
                    <span>Golden {city.solar.evening_golden_start}</span>
                    <span>Sunset {city.solar.sunset}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Three-step Workflow */}
        <section
          id="workflow"
          className="border-t border-[rgba(31,27,22,0.09)] bg-[#f7f4ee]"
        >
          <div className="max-w-[1440px] mx-auto px-6 lg:px-8 py-16">
            <h2 className="text-[28px] leading-[1.15] font-medium text-[#1f1b16] mb-10">
              How OptiRoute schedules a day
            </h2>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
                <div className="text-[12px] font-mono-tabular text-[#92400e] mb-3">01</div>
                <h3 className="text-[16px] font-medium text-[#1f1b16]">
                  Set city and time budget
                </h3>
                <p className="mt-2 text-[14px] leading-[22px] text-[#5e554a]">
                  Choose Kathmandu or Biratnagar, your available hours, and whether to
                  prioritize photography, food, or both.
                </p>
              </div>
              <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
                <div className="text-[12px] font-mono-tabular text-[#92400e] mb-3">02</div>
                <h3 className="text-[16px] font-medium text-[#1f1b16]">
                  Sequence by light and distance
                </h3>
                <p className="mt-2 text-[14px] leading-[22px] text-[#5e554a]">
                  The routing engine aligns scenic stops with sunrise or golden hour while
                  keeping transit legs compact.
                </p>
              </div>
              <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
                <div className="text-[12px] font-mono-tabular text-[#92400e] mb-3">03</div>
                <h3 className="text-[16px] font-medium text-[#1f1b16]">
                  Refine on map and share notes
                </h3>
                <p className="mt-2 text-[14px] leading-[22px] text-[#5e554a]">
                  Inspect stops on OpenStreetMap, add hotspots from community search, and
                  post crowd or framing tips.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
