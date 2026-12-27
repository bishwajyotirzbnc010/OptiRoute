import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api from "../api/client";
import AppShell from "../components/AppShell";
import SolarCurveChart from "../components/SolarCurveChart";
import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(
    user?.preferred_city || "Kathmandu",
  );
  const [savedItineraries, setSavedItineraries] = useState([]);

  useEffect(() => {
    api
      .get("/api/itineraries")
      .then((res) =>
        setSavedItineraries(Array.isArray(res.data) ? res.data : []),
      )
      .catch(() => setSavedItineraries([]));
  }, []);

  const handleDeleteItinerary = async (id) => {
    try {
      await api.delete(`/api/itineraries/${id}`);
      setSavedItineraries((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore for now or show toast
    }
  };
  useEffect(() => {
    api
      .get("/api/cities/overview")
      .then((res) => setCities(res.data))
      .catch(() => setCities([]));
  }, []);

  const cityData =
    cities.find((c) => c.name === selectedCity) || cities[0] || null;

  const computeDaylightSpan = (solar) => {
    if (!solar?.sunrise || !solar?.sunset) return "10h 23m";
    const [sh, sm] = solar.sunrise.split(":").map(Number);
    const [eh, em] = solar.sunset.split(":").map(Number);
    const diff = eh * 60 + em - (sh * 60 + sm);
    return `${Math.floor(diff / 60)}h ${String(diff % 60).padStart(2, "0")}m`;
  };

  const actions = (
    <Link
      to="/planner"
      className="h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[14px] font-medium bg-[#b45309] text-[#fdfbf7] hover:bg-[#92400e] active:scale-[0.98]"
    >
      <span>Plan itinerary</span>
      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
    </Link>
  );

  return (
    <AppShell
      title={`${cityData?.name || selectedCity} · Field Overview`}
      subtitle={
        cityData?.solar
          ? `Solar schedule for ${cityData.solar.date} (${cityData.solar.timezone})`
          : "Geo-temporal workspace"
      }
      actions={actions}
    >
      {/* Compact Stats Row (numbers + factual comparisons only) */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5">
          <div className="text-[13px] text-[#5e554a]">Seeded hotspots</div>
          <div className="mt-2 text-[30px] leading-none font-medium font-mono-tabular text-[#1f1b16]">
            {cityData?.poi_count ?? 10}
          </div>
          <div className="mt-2 text-[12px] text-[#7b7266]">
            {cityData
              ? `${cityData.photo_count} photo & heritage, ${cityData.food_count} food`
              : "Kathmandu & Biratnagar active"}
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5">
          <div className="text-[13px] text-[#5e554a]">Evening golden hour</div>
          <div className="mt-2 text-[30px] leading-none font-medium font-mono-tabular text-[#92400e]">
            {cityData?.solar?.evening_golden_start || "16:41"}
          </div>
          <div className="mt-2 text-[12px] text-[#7b7266] font-mono-tabular">
            Window ends {cityData?.solar?.evening_golden_end || "17:32"}
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5">
          <div className="text-[13px] text-[#5e554a]">Daylight duration</div>
          <div className="mt-2 text-[30px] leading-none font-medium font-mono-tabular text-[#1f1b16]">
            {computeDaylightSpan(cityData?.solar)}
          </div>
          <div className="mt-2 text-[12px] text-[#7b7266] font-mono-tabular">
            {cityData?.solar
              ? `Sunrise ${cityData.solar.sunrise} · Sunset ${cityData.solar.sunset}`
              : "Calculated via astronomical horizon"}
          </div>
        </div>
      </div>

      {/* Main 2/3 Chart + 1/3 Route List Split */}
      <div className="grid lg:grid-cols-12 gap-6 mt-6">
        <section className="lg:col-span-8 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Sun elevation &amp; golden-hour bands
              </h2>
              <p className="text-[13px] text-[#7b7266] mt-0.5">
                Shaded ochre intervals mark ideal low-angle photography light
              </p>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-[#efe9df] border border-[rgba(31,27,22,0.08)]">
              {["Kathmandu", "Biratnagar"].map((cityName) => (
                <button
                  key={cityName}
                  type="button"
                  onClick={() => setSelectedCity(cityName)}
                  className={`h-8 px-3 rounded-md text-[13px] font-medium cursor-pointer ${
                    (cityData?.name || selectedCity) === cityName
                      ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                      : "text-[#5e554a] hover:text-[#1f1b16]"
                  }`}
                >
                  {cityName}
                </button>
              ))}
            </div>
          </div>

          <SolarCurveChart solar={cityData?.solar} height={290} />

          <div className="mt-4 pt-4 border-t border-[rgba(31,27,22,0.08)] flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#5e554a] font-mono-tabular">
            <span>
              Morning golden {cityData?.solar?.morning_golden_start || "--:--"}–
              {cityData?.solar?.morning_golden_end || "--:--"}
            </span>
            <span>Solar noon {cityData?.solar?.solar_noon || "--:--"}</span>
            <span>
              Blue hour {cityData?.solar?.blue_hour_start || "--:--"}–
              {cityData?.solar?.blue_hour_end || "--:--"}
            </span>
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Featured light windows
              </h2>
              <Link
                to="/hotspots"
                className="text-[13px] text-[#92400e] hover:underline font-medium"
              >
                View all
              </Link>
            </div>

            <ol className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-[rgba(31,27,22,0.16)]">
              {(cityData?.highlights || []).map((spot) => (
                <li key={spot.id} className="relative">
                  <span
                    className={`absolute -left-5 top-1.5 w-[7px] h-[7px] rounded-full ${
                      spot.best_time_window === "golden_hour" ||
                      spot.best_time_window === "sunset" ||
                      spot.best_time_window === "sunrise"
                        ? "bg-[#b45309]"
                        : "bg-[#1f1b16]"
                    }`}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-[#1f1b16] truncate">
                        {spot.name}
                      </div>
                      <div className="text-[12px] text-[#7b7266]">
                        {spot.subcategory || spot.category}
                      </div>
                    </div>
                    <div className="text-[12px] font-mono-tabular text-[#5e554a] shrink-0">
                      {spot.open_hour}–{spot.close_hour}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 pt-4 border-t border-[rgba(31,27,22,0.08)] flex items-center justify-between text-[13px]">
            <Link to="/reviews" className="text-[#5e554a] hover:text-[#1f1b16]">
              Community reviews
            </Link>
            <Link to="/profile" className="text-[#5e554a] hover:text-[#1f1b16]">
              Default: {user?.preferred_city || "Kathmandu"}
            </Link>
          </div>
        </aside>
      </div>
      <section className="mt-6 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[16px] font-medium text-[#1f1b16]">
            Saved itineraries
          </h2>
          <Link
            to="/planner"
            className="text-[13px] text-[#92400e] hover:underline font-medium"
          >
            + New route
          </Link>
        </div>

        {savedItineraries.length === 0 ? (
          <p className="text-[13px] text-[#7b7266]">
            No saved itineraries yet. Generate and save a route in the planner.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedItineraries.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[rgba(31,27,22,0.09)] bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[14px] font-medium text-[#1f1b16] truncate">
                    {item.title || `${item.city_name} · ${item.target_date}`}
                  </div>
                  <div className="text-[12px] text-[#7b7266] mt-0.5 font-mono-tabular">
                    {item.city_name} · {item.target_date}
                  </div>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#5e554a]">
                    {item.stops?.length ?? 0} stops
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteItinerary(item.id)}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
