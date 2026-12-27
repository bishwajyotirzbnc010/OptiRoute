import { useEffect, useState } from "react";
import {
  Clock,
  MapPin,
  Camera,
  Navigation,
  Sparkles,
  Bookmark,
} from "lucide-react";
import api from "../api/client";
import AppShell from "../components/AppShell";
import RouteMap from "../components/RouteMap";
import { useCustomRoute } from "../context/CustomRouteContext";

function formatApiError(detail, fallback = "Request failed.") {
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const field = Array.isArray(item.loc) ? item.loc.join(".") : "";
          return field
            ? `${field}: ${item.msg || JSON.stringify(item)}`
            : item.msg || JSON.stringify(item);
        }
        return String(item);
      })
      .join(" | ");
  }
  if (typeof detail === "object") {
    return detail.msg || detail.message || JSON.stringify(detail);
  }
  return String(detail);
}

export default function PlannerPage() {
  const { selectedSpots, removeSpot, clearSpots } = useCustomRoute();
  const [strictCustomOnly, setStrictCustomOnly] = useState(false);
  const [cities, setCities] = useState([]);
  const [form, setForm] = useState({
    city_name: "Kathmandu",
    target_date: new Date().toISOString().slice(0, 10),
    start_time: "14:00:00",
    end_time: "19:30:00",
    theme: "balanced",
    travel_mode: "mixed",
    max_stops: 5,
    title: "Golden Hour Route",
    save: false,
  });

  const [itinerary, setItinerary] = useState(null);
  const [selectedStopOrder, setSelectedStopOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    api
      .get("/api/cities")
      .then((res) => {
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.cities || [];
        setCities(list);
        if (list.length > 0) {
          const first = typeof list[0] === "string" ? list[0] : list[0].name;
          if (first) setForm((prev) => ({ ...prev, city_name: first }));
        }
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSaveMessage("");
    setSaveError("");
    setSelectedStopOrder(null);
    try {
      const payload = {
        ...form,
        max_stops: Number(form.max_stops),
        custom_poi_ids: selectedSpots.map((s) => s.id),
        strict_custom_only: strictCustomOnly && selectedSpots.length > 0,
      };
      const res = await api.post("/api/itineraries/generate", payload);
      setItinerary(res.data);
    } catch (err) {
      setError(
        formatApiError(
          err.response?.data?.detail,
          "Could not generate itinerary.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItinerary = async () => {
    if (!itinerary) return;
    setSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const stopsList = Array.isArray(itinerary.stops) ? itinerary.stops : [];

      const computedDistanceKm =
        typeof itinerary.total_distance_km === "number"
          ? itinerary.total_distance_km
          : Number(
              stopsList
                .reduce(
                  (sum, s) => sum + (Number(s.distance_from_prev_km) || 0),
                  0,
                )
                .toFixed(2),
            );

      const computedTravelMin =
        typeof itinerary.total_travel_min === "number"
          ? itinerary.total_travel_min
          : Math.round(
              stopsList.reduce(
                (sum, s) => sum + (Number(s.travel_from_prev_min) || 0),
                0,
              ),
            );

      await api.post("/api/itineraries", {
        title: form.title || `${form.city_name} · ${form.target_date}`,
        city_name: form.city_name,
        target_date: form.target_date,
        start_time: itinerary.start_time || form.start_time,
        end_time: itinerary.end_time || form.end_time,
        total_distance_km: computedDistanceKm,
        total_travel_min: computedTravelMin,
        theme: form.theme,
        travel_mode: form.travel_mode,
        stops: stopsList,
      });
      setSaveMessage("Saved to your itineraries.");
    } catch (err) {
      setSaveError(
        formatApiError(err.response?.data?.detail, "Could not save itinerary."),
      );
    } finally {
      setSaving(false);
    }
  };

  const stops = itinerary?.stops || [];

  return (
    <AppShell
      title="Plan itinerary"
      subtitle="Geo-temporal route optimizer and interactive map"
    >
      {selectedSpots.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#b45309]/25 bg-[#fdfbf7] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#92400e]">
              Custom route POIs ({selectedSpots.length}):
            </span>
            {selectedSpots.map((spot) => (
              <span
                key={spot.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9df] px-2.5 py-1 text-[#1f1b16]"
              >
                {spot.name}
                <button
                  type="button"
                  onClick={() => removeSpot(spot.id)}
                  className="text-[#5e554a] hover:text-[#1f1b16]"
                  aria-label={`Remove ${spot.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-[#5e554a] cursor-pointer">
              <input
                type="checkbox"
                checked={strictCustomOnly}
                onChange={(e) => setStrictCustomOnly(e.target.checked)}
              />
              Strict custom only
            </label>
            <button
              type="button"
              onClick={clearSpots}
              className="text-[#92400e] hover:underline font-medium"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 md:grid-cols-6"
      >
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#5e554a]">
            City
          </label>
          <input
            type="text"
            list="city-options"
            value={form.city_name}
            onChange={(e) => setForm({ ...form, city_name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            required
          />
          <datalist id="city-options">
            {cities.map((c, idx) => {
              const name = typeof c === "string" ? c : c.name;
              return <option key={idx} value={name} />;
            })}
          </datalist>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5e554a]">
            Date
          </label>
          <input
            type="date"
            value={form.target_date}
            onChange={(e) => setForm({ ...form, target_date: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5e554a]">
            Start
          </label>
          <input
            type="time"
            step="1"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5e554a]">
            End
          </label>
          <input
            type="time"
            step="1"
            value={form.end_time}
            onChange={(e) => setForm({ ...form, end_time: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Optimizing..." : "Generate"}
          </button>
          {itinerary && (
            <button
              type="button"
              onClick={handleSaveItinerary}
              disabled={saving}
              title="Save itinerary"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#b45309] bg-[#fdfbf7] px-3 py-2 text-sm font-medium text-[#92400e] hover:bg-[#efe9df] disabled:opacity-60 cursor-pointer"
            >
              <Bookmark className="h-4 w-4" />
              {saving ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {typeof error === "string" ? error : formatApiError(error)}
        </div>
      )}

      {saveError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {typeof saveError === "string"
            ? saveError
            : formatApiError(saveError)}
        </div>
      )}

      {saveMessage && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {saveMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Map Column */}
        <div className="lg:col-span-7">
          <RouteMap
            stops={stops}
            selectedStopOrder={selectedStopOrder}
            onSelectStop={setSelectedStopOrder}
          />
        </div>

        {/* Timeline Column */}
        <div className="space-y-3 lg:col-span-5">
          {stops.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#fdfbf7] p-8 text-center text-sm text-[#5e554a]">
              Click <strong>Generate</strong> above to plot your timed route on
              the map.
            </div>
          ) : (
            stops.map((stop) => {
              const isSelected = stop.stop_order === selectedStopOrder;
              return (
                <div
                  key={stop.stop_order}
                  onClick={() => setSelectedStopOrder(stop.stop_order)}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    isSelected
                      ? "border-orange-500 bg-orange-50 shadow-sm"
                      : "border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                          isSelected ? "bg-orange-600" : "bg-blue-700"
                        }`}
                      >
                        {stop.stop_order}
                      </span>
                      <h3 className="font-semibold text-slate-900">
                        {stop.poi_name}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                      {stop.category}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5e554a]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {stop.arrival_time} – {stop.departure_time} (
                      {stop.duration_min} min)
                    </span>
                    {stop.stop_order > 1 && (
                      <span className="flex items-center gap-1">
                        <Navigation className="h-3.5 w-3.5" />
                        {stop.travel_from_prev_min} min (
                        {stop.distance_from_prev_km} km)
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {stop.open_hour} – {stop.close_hour}
                    </span>
                  </div>

                  {stop.timing_note && (
                    <p className="mt-2 text-xs font-medium text-amber-800">
                      {stop.timing_note}
                    </p>
                  )}

                  {stop.photo_tip && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
                      <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>{stop.photo_tip}</span>
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
