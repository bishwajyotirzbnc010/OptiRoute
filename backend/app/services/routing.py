from __future__ import annotations

from datetime import date, datetime, time
from itertools import combinations, permutations
import json
import math
import urllib.error
import urllib.request
from zoneinfo import ZoneInfo

from app.models import City, PointOfInterest
from app.services.solar import get_city_solar_windows


def _to_min(t: time | str) -> int:
    if isinstance(t, str):
        parts = t.split(":")
        return int(parts[0]) * 60 + int(parts[1])
    return t.hour * 60 + t.minute


def _fmt_min(total_min: int) -> str:
    clamped = max(0, min(23 * 60 + 59, int(round(total_min))))
    return f"{clamped // 60:02d}:{clamped % 60:02d}"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in kilometers between two WGS84 points."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def estimate_leg_minutes(distance_km: float, travel_mode: str, city_name: str) -> int:
    """Estimate realistic urban transit minutes between two points."""
    if distance_km <= 0.05:
        return 2
    # Urban street winding factor ~1.32x over straight-line haversine
    street_km = distance_km * 1.32
    if travel_mode == "walking":
        return max(3, int(round((street_km / 4.3) * 60)))
    if travel_mode == "driving":
        speed_kmh = 26.0 if city_name.lower() == "biratnagar" else 20.0
        return max(4, int(round((street_km / speed_kmh) * 60 + 3)))
    # Mixed: walk short hops <= 1.1km, otherwise local transit/cab
    if street_km <= 1.1:
        return max(3, int(round((street_km / 4.4) * 60)))
    speed_kmh = 25.0 if city_name.lower() == "biratnagar" else 20.0
    return max(5, int(round((street_km / speed_kmh) * 60 + 4)))


def _ideal_window_bounds(
    window_name: str,
    solar: dict,
    open_m: int,
    close_m: int,
    trip_start_m: int,
) -> tuple[int, int]:
    """Convert a POI's semantic best_time_window into concrete minute-of-day bounds."""
    sunrise_m = _to_min(solar["sunrise"])
    sunset_m = _to_min(solar["sunset"])
    mg_start = _to_min(solar["morning_golden_start"])
    mg_end = _to_min(solar["morning_golden_end"])
    eg_start = _to_min(solar["evening_golden_start"])
    eg_end = _to_min(solar["evening_golden_end"])

    if window_name == "sunrise":
        return (max(open_m, sunrise_m - 20), min(close_m, sunrise_m + 45))
    if window_name == "golden_hour":
        # Prefer morning golden hour if user starts early morning, else evening golden hour
        if trip_start_m < 10 * 60 and mg_end >= trip_start_m:
            return (max(open_m, mg_start), min(close_m, mg_end + 15))
        return (max(open_m, eg_start - 10), min(close_m, eg_end + 10))
    if window_name == "sunset":
        return (max(open_m, sunset_m - 35), min(close_m, sunset_m + 20))
    if window_name == "morning":
        return (max(open_m, sunrise_m + 30), min(close_m, 11 * 60 + 45))
    if window_name == "afternoon":
        return (max(open_m, 11 * 60 + 30), min(close_m, eg_start))
    if window_name == "evening":
        return (max(open_m, sunset_m - 10), min(close_m, 21 * 60 + 30))
    return (open_m, close_m)


def _theme_affinity(poi: PointOfInterest, theme: str) -> float:
    if theme == "photography":
        if poi.category == "photography":
            return 1.25
        if poi.category in {"heritage", "nature"}:
            return 1.05
        return 0.45
    if theme == "food":
        if poi.category == "food":
            return 1.35
        if poi.must_try_item:
            return 0.95
        return 0.50
    # balanced
    if poi.category == "food":
        return 1.05
    if poi.category in {"photography", "heritage"}:
        return 1.05
    return 0.9


def _evaluate_sequence(
    seq: list[PointOfInterest],
    start_m: int,
    end_m: int,
    theme: str,
    travel_mode: str,
    city_name: str,
    solar: dict,
    priority_ids: set[int],
) -> tuple[float, list[dict], float, int, int] | None:
    """Simulate visiting `seq` in order, computing arrival/departure times and score."""
    cur_m = start_m
    total_dist = 0.0
    total_travel = 0
    total_visit = 0
    score = 0.0
    scheduled: list[dict] = []

    for idx, poi in enumerate(seq):
        open_m = _to_min(poi.open_hour)
        close_m = _to_min(poi.close_hour)
        dur = poi.recommended_duration_min

        if idx == 0:
            leg_km = 0.0
            leg_min = 0
        else:
            prev = seq[idx - 1]
            leg_km = haversine_km(prev.latitude, prev.longitude, poi.latitude, poi.longitude)
            leg_min = estimate_leg_minutes(leg_km, travel_mode, city_name)

        arrival_m = cur_m + leg_min
        if arrival_m < open_m:
            # Wait briefly if opening soon, otherwise avoid long dead wait
            wait_m = open_m - arrival_m
            if wait_m > 40:
                return None
            arrival_m = open_m

        departure_m = arrival_m + dur
        if departure_m > end_m or departure_m > close_m:
            # Allow slight trim up to 15 mins on last stop if feasible
            available = min(end_m, close_m) - arrival_m
            if available >= max(20, int(dur * 0.65)):
                departure_m = arrival_m + available
                dur = available
            else:
                return None

        ideal_start, ideal_end = _ideal_window_bounds(
            poi.best_time_window, solar, open_m, close_m, start_m
        )
        overlap = max(0, min(departure_m, ideal_end) - max(arrival_m, ideal_start))

        if poi.best_time_window == "anytime":
            window_match = "flexible"
            timing_bonus = 0.35
            note = "Open access" if idx > 0 else "Starting point"
        elif overlap >= min(20, dur * 0.4):
            window_match = "optimal"
            timing_bonus = 1.6
            if poi.best_time_window == "golden_hour":
                if ideal_start < 12 * 60:
                    note = f"Aligned with morning golden hour ({solar['morning_golden_start']}–{solar['morning_golden_end']})"
                else:
                    note = f"Aligned with golden hour ({solar['evening_golden_start']}–{solar['evening_golden_end']})"
            elif poi.best_time_window == "sunset":
                note = f"Timed for sunset at {solar['sunset']}"
            elif poi.best_time_window == "sunrise":
                note = f"Timed for sunrise at {solar['sunrise']}"
            else:
                note = f"Peak {poi.best_time_window} window"
        elif abs(((arrival_m + departure_m) / 2) - ((ideal_start + ideal_end) / 2)) <= 90:
            window_match = "good"
            timing_bonus = 0.7
            note = f"Near recommended {poi.best_time_window.replace('_', ' ')} window"
        else:
            window_match = "flexible"
            timing_bonus = 0.1
            note = f"Scheduled inside opening hours ({_fmt_min(open_m)}–{_fmt_min(close_m)})"

        if idx > 0 and window_match != "optimal":
            note = f"{round(leg_km * 1.32, 1)} km ({leg_min} min) transit · {note}"

        custom_bonus = 3.0 if poi.id in priority_ids else 0.0
        rating_bonus = (poi.avg_rating or 4.0) * 0.25
        affinity = _theme_affinity(poi, theme)

        score += (affinity * 2.0) + timing_bonus + rating_bonus + custom_bonus - (leg_km * 0.22)

        total_dist += leg_km * 1.32
        total_travel += leg_min
        total_visit += dur
        cur_m = departure_m

        scheduled.append(
            {
                "poi": poi,
                "stop_order": idx + 1,
                "arrival_time": _fmt_min(arrival_m),
                "departure_time": _fmt_min(departure_m),
                "duration_min": dur,
                "travel_from_prev_min": leg_min,
                "distance_from_prev_km": round(leg_km * 1.32, 2),
                "window_match": window_match,
                "timing_note": note,
            }
        )

    # Extra diversity reward for balanced theme when both photo & food are included
    if theme == "balanced":
        cats = {s["poi"].category for s in scheduled}
        if "food" in cats and ("photography" in cats or "heritage" in cats):
            score += 1.5

    return score, scheduled, round(total_dist, 2), total_travel, total_visit


def fetch_osrm_polyline(
    stops: list[dict], travel_mode: str
) -> tuple[list[list[float]], str, float | None, int | None]:
    """Fetch real street geometry from free public OSRM server, with clean fallback."""
    fallback_coords = [[s["poi"].latitude, s["poi"].longitude] for s in stops]
    if len(stops) < 2:
        return fallback_coords, "haversine", None, None

    profile = "foot" if travel_mode == "walking" else "driving"
    coords_str = ";".join(
        f"{s['poi'].longitude:.6f},{s['poi'].latitude:.6f}" for s in stops
    )
    url = (
        f"https://router.project-osrm.org/route/v1/{profile}/{coords_str}"
        "?overview=full&geometries=geojson"
    )
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "OptiRoute-TU-Project/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=1.5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        if data.get("code") == "Ok" and data.get("routes"):
            route = data["routes"][0]
            geojson_coords = route["geometry"]["coordinates"]
            leaflet_coords = [[pt[1], pt[0]] for pt in geojson_coords]
            dist_km = round(route["distance"] / 1000.0, 2)
            dur_min = max(1, int(round(route["duration"] / 60.0)))
            return leaflet_coords, "osrm", dist_km, dur_min
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
        pass

    return fallback_coords, "haversine", None, None


def generate_geo_temporal_itinerary(
    city: City,
    pois: list[PointOfInterest],
    target_date: date | None,
    start_time: time,
    end_time: time,
    theme: str,
    travel_mode: str,
    custom_poi_ids: list[int],
    strict_custom_only: bool,
    max_stops: int,
) -> dict:
    """Solve for the best geo-temporal sequence of POIs within the user's constraints."""
    tz = ZoneInfo(city.timezone)
    day = target_date or datetime.now(tz).date()
    solar = get_city_solar_windows(
        city.name, city.country, city.timezone, city.latitude, city.longitude, target_date=day
    )

    start_m = _to_min(start_time)
    end_m = _to_min(end_time)
    priority_ids = set(custom_poi_ids)

    # Filter feasible POIs overlapping the requested window
    feasible: list[PointOfInterest] = []
    for poi in pois:
        if strict_custom_only and poi.id not in priority_ids:
            continue
        open_m = _to_min(poi.open_hour)
        close_m = _to_min(poi.close_hour)
        overlap = min(close_m, end_m) - max(open_m, start_m)
        if overlap >= 25 or poi.id in priority_ids:
            feasible.append(poi)

    if not feasible and not strict_custom_only:
        feasible = list(pois)

    # Rank pool to top 8 candidates so combinatorial search stays <50ms
    def _candidate_rank(poi: PointOfInterest) -> float:
        ideal_s, ideal_e = _ideal_window_bounds(
            poi.best_time_window, solar, _to_min(poi.open_hour), _to_min(poi.close_hour), start_m
        )
        in_window = 1.5 if min(ideal_e, end_m) - max(ideal_s, start_m) >= 20 else 0.0
        custom = 10.0 if poi.id in priority_ids else 0.0
        return custom + _theme_affinity(poi, theme) + in_window + (poi.avg_rating or 4.0) * 0.2

    pool = sorted(feasible, key=_candidate_rank, reverse=True)[:8]
    target_k = min(max_stops, len(pool))
    # Cap exact permutation search size at 5 stops if pool is large, or 6 with greedy seed
    best_result = None

    # Sort pool chronologically by ideal midpoint to speed up & seed beam search
    def _ideal_mid(p: PointOfInterest) -> float:
        s, e = _ideal_window_bounds(
            p.best_time_window, solar, _to_min(p.open_hour), _to_min(p.close_hour), start_m
        )
        return (s + e) / 2.0

    # Try subsets of size target_k down to 2 until a valid schedule is found
    for k in range(target_k, 1, -1):
        # Always include as many custom_poi_ids from pool as fit
        required = [p for p in pool if p.id in priority_ids][:k]
        optional = [p for p in pool if p.id not in priority_ids]
        needed_opt = k - len(required)

        if strict_custom_only and required:
            subsets = [tuple(required)]
        else:
            subsets = [
                tuple(required) + opt_combo
                for opt_combo in combinations(optional[:7], needed_opt)
            ][:20]

        for subset in subsets:
            if len(subset) <= 5:
                orderings = list(permutations(subset))
            else:
                # For 6+ stops, test chronological ordering + nearest-neighbor variations
                chrono = tuple(sorted(subset, key=_ideal_mid))
                orderings = [chrono]
                for anchor in subset:
                    rem = [p for p in subset if p.id != anchor.id]
                    nn = [anchor]
                    while rem:
                        last = nn[-1]
                        nxt = min(
                            rem,
                            key=lambda p: haversine_km(
                                last.latitude, last.longitude, p.latitude, p.longitude
                            ),
                        )
                        nn.append(nxt)
                        rem.remove(nxt)
                    orderings.append(tuple(nn))

            for seq in orderings:
                evaluated = _evaluate_sequence(
                    list(seq), start_m, end_m, theme, travel_mode, city.name, solar, priority_ids
                )
                if evaluated is None:
                    continue
                if best_result is None or evaluated[0] > best_result[0]:
                    best_result = evaluated

        if best_result is not None:
            break

    # Fallback: single best POI if window is very tight
    if best_result is None and pool:
        for poi in pool:
            evaluated = _evaluate_sequence(
                [poi], start_m, end_m, theme, travel_mode, city.name, solar, priority_ids
            )
            if evaluated is not None:
                best_result = evaluated
                break

    if best_result is None:
        return {
            "stops": [],
            "total_distance_km": 0.0,
            "total_travel_min": 0,
            "total_visit_min": 0,
            "route_source": "haversine",
            "route_coordinates": [],
            "solar": solar,
            "target_date": day.isoformat(),
        }

    _, scheduled, total_dist, total_travel, total_visit = best_result
    route_coords, route_source, osrm_dist, _ = fetch_osrm_polyline(
        scheduled, travel_mode
    )

    return {
        "stops": scheduled,
        "total_distance_km": osrm_dist if osrm_dist is not None else total_dist,
        "total_travel_min": total_travel,
        "total_visit_min": total_visit,
        "route_source": route_source,
        "route_coordinates": route_coords,
        "solar": solar,
        "target_date": day.isoformat(),
    }
