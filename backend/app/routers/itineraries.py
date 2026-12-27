from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import City, Itinerary, ItineraryStop, PointOfInterest, User
from app.routers.auth import get_current_user, get_optional_current_user
from app.schemas.itinerary import (
    ItineraryGenerateRequest,
    ItineraryResponse,
    ItinerarySaveRequest,
    SolarSummary,
    StopOutput,
)
from app.services.routing import fetch_osrm_polyline, generate_geo_temporal_itinerary
from app.services.solar import get_city_solar_windows

router = APIRouter(prefix="/api/itineraries", tags=["Geo-Temporal Routing"])


def _parse_hhmm(val: str):
    parts = val.split(":")
    return datetime.strptime(f"{int(parts[0]):02d}:{int(parts[1]):02d}", "%H:%M").time()


@router.post("/generate", response_model=ItineraryResponse)
def generate_itinerary(
    payload: ItineraryGenerateRequest,
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> ItineraryResponse:
    city = db.scalar(
        select(City).where(func.lower(City.name) == payload.city_name.strip().lower())
    )
    if not city:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"City '{payload.city_name}' not found.",
        )

    pois = db.scalars(
        select(PointOfInterest).where(PointOfInterest.city_id == city.id)
    ).all()
    if not pois:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No hotspots found for {city.name}.",
        )

    result = generate_geo_temporal_itinerary(
        city=city,
        pois=list(pois),
        target_date=payload.target_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        theme=payload.theme,
        travel_mode=payload.travel_mode,
        custom_poi_ids=payload.custom_poi_ids,
        strict_custom_only=payload.strict_custom_only,
        max_stops=payload.max_stops,
    )

    if not result["stops"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No hotspots fit inside the requested time window. Try widening your hours.",
        )

    title = payload.title or f"{city.name} {payload.theme.title()} Route"
    solar = result["solar"]

    stops_out = [
        StopOutput(
            stop_order=s["stop_order"],
            poi_id=s["poi"].id,
            poi_name=s["poi"].name,
            category=s["poi"].category,
            subcategory=s["poi"].subcategory,
            address=s["poi"].address,
            latitude=s["poi"].latitude,
            longitude=s["poi"].longitude,
            arrival_time=s["arrival_time"],
            departure_time=s["departure_time"],
            duration_min=s["duration_min"],
            travel_from_prev_min=s["travel_from_prev_min"],
            distance_from_prev_km=s["distance_from_prev_km"],
            best_time_window=s["poi"].best_time_window,
            window_match=s["window_match"],
            timing_note=s["timing_note"],
            photo_tip=s["poi"].photo_tip,
            must_try_item=s["poi"].must_try_item,
            open_hour=s["poi"].open_hour.strftime("%H:%M"),
            close_hour=s["poi"].close_hour.strftime("%H:%M"),
        )
        for s in result["stops"]
    ]

    saved_id = None
    created_at = None
    if payload.save and current_user:
        itin = Itinerary(
            user_id=current_user.id,
            city_id=city.id,
            title=title,
            target_date=datetime.strptime(result["target_date"], "%Y-%m-%d").date(),
            start_time=payload.start_time,
            end_time=payload.end_time,
            theme=payload.theme,
            travel_mode=payload.travel_mode,
            total_distance_km=result["total_distance_km"],
            total_travel_min=result["total_travel_min"],
            sunrise_time=solar["sunrise"],
            sunset_time=solar["sunset"],
            golden_hour_start=solar["evening_golden_start"],
            golden_hour_end=solar["evening_golden_end"],
        )
        db.add(itin)
        db.flush()
        for st in stops_out:
            db.add(
                ItineraryStop(
                    itinerary_id=itin.id,
                    poi_id=st.poi_id,
                    stop_order=st.stop_order,
                    arrival_time=_parse_hhmm(st.arrival_time),
                    departure_time=_parse_hhmm(st.departure_time),
                    travel_from_prev_min=st.travel_from_prev_min,
                    distance_from_prev_km=st.distance_from_prev_km,
                    timing_note=st.timing_note,
                )
            )
        db.commit()
        db.refresh(itin)
        saved_id = itin.id
        created_at = itin.created_at

    return ItineraryResponse(
        id=saved_id,
        title=title,
        city_name=city.name,
        target_date=result["target_date"],
        start_time=payload.start_time.strftime("%H:%M"),
        end_time=payload.end_time.strftime("%H:%M"),
        theme=payload.theme,
        travel_mode=payload.travel_mode,
        total_distance_km=result["total_distance_km"],
        total_travel_min=result["total_travel_min"],
        total_visit_min=result["total_visit_min"],
        route_source=result["route_source"],
        route_coordinates=result["route_coordinates"],
        solar=SolarSummary(**{k: v for k, v in solar.items() if k != "elevation_curve"}),
        stops=stops_out,
        created_at=created_at,
    )


@router.post("", response_model=ItineraryResponse, status_code=status.HTTP_201_CREATED)
def save_itinerary(
    payload: ItinerarySaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ItineraryResponse:
    city = db.scalar(
        select(City).where(func.lower(City.name) == payload.city_name.strip().lower())
    )
    if not city:
        raise HTTPException(status_code=404, detail="City not found.")

    itin = Itinerary(
        user_id=current_user.id,
        city_id=city.id,
        title=payload.title.strip(),
        target_date=payload.target_date,
        start_time=_parse_hhmm(payload.start_time),
        end_time=_parse_hhmm(payload.end_time),
        theme=payload.theme,
        travel_mode=payload.travel_mode,
        total_distance_km=payload.total_distance_km,
        total_travel_min=payload.total_travel_min,
        sunrise_time=payload.sunrise_time,
        sunset_time=payload.sunset_time,
        golden_hour_start=payload.golden_hour_start,
        golden_hour_end=payload.golden_hour_end,
    )
    db.add(itin)
    db.flush()

    for st in payload.stops:
        db.add(
            ItineraryStop(
                itinerary_id=itin.id,
                poi_id=st.poi_id,
                stop_order=st.stop_order,
                arrival_time=_parse_hhmm(st.arrival_time),
                departure_time=_parse_hhmm(st.departure_time),
                travel_from_prev_min=st.travel_from_prev_min,
                distance_from_prev_km=st.distance_from_prev_km,
                timing_note=st.timing_note,
            )
        )
    db.commit()
    return get_itinerary(itin.id, current_user=current_user, db=db)


@router.get("", response_model=list[dict])
def list_saved_itineraries(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = db.execute(
        select(Itinerary, City.name, func.count(ItineraryStop.id))
        .join(City, City.id == Itinerary.city_id)
        .outerjoin(ItineraryStop, ItineraryStop.itinerary_id == Itinerary.id)
        .where(Itinerary.user_id == current_user.id)
        .group_by(Itinerary.id, City.name)
        .order_by(Itinerary.created_at.desc())
    ).all()
    return [
        {
            "id": itin.id,
            "title": itin.title,
            "city_name": city_name,
            "target_date": itin.target_date.isoformat(),
            "start_time": itin.start_time.strftime("%H:%M"),
            "end_time": itin.end_time.strftime("%H:%M"),
            "theme": itin.theme,
            "travel_mode": itin.travel_mode,
            "total_distance_km": itin.total_distance_km,
            "total_travel_min": itin.total_travel_min,
            "stop_count": stop_count,
            "created_at": itin.created_at,
        }
        for itin, city_name, stop_count in rows
    ]


@router.get("/{itinerary_id}", response_model=ItineraryResponse)
def get_itinerary(
    itinerary_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ItineraryResponse:
    row = db.execute(
        select(Itinerary, City)
        .join(City, City.id == Itinerary.city_id)
        .where(Itinerary.id == itinerary_id, Itinerary.user_id == current_user.id)
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Itinerary not found.")

    itin, city = row
    stop_rows = db.execute(
        select(ItineraryStop, PointOfInterest)
        .join(PointOfInterest, PointOfInterest.id == ItineraryStop.poi_id)
        .where(ItineraryStop.itinerary_id == itin.id)
        .order_by(ItineraryStop.stop_order.asc())
    ).all()

    solar = get_city_solar_windows(
        city.name, city.country, city.timezone, city.latitude, city.longitude, target_date=itin.target_date
    )

    stops_for_poly = [{"poi": poi} for _, poi in stop_rows]
    coords, source, _, _ = fetch_osrm_polyline(stops_for_poly, itin.travel_mode)

    stops_out = []
    total_visit = 0
    for st, poi in stop_rows:
        dur = (
            st.departure_time.hour * 60 + st.departure_time.minute
            - (st.arrival_time.hour * 60 + st.arrival_time.minute)
        )
        total_visit += max(0, dur)
        stops_out.append(
            StopOutput(
                stop_order=st.stop_order,
                poi_id=poi.id,
                poi_name=poi.name,
                category=poi.category,
                subcategory=poi.subcategory,
                address=poi.address,
                latitude=poi.latitude,
                longitude=poi.longitude,
                arrival_time=st.arrival_time.strftime("%H:%M"),
                departure_time=st.departure_time.strftime("%H:%M"),
                duration_min=max(0, dur),
                travel_from_prev_min=st.travel_from_prev_min,
                distance_from_prev_km=st.distance_from_prev_km,
                best_time_window=poi.best_time_window,
                window_match="optimal"
                if (st.timing_note or "").lower().startswith(("aligned", "timed", "peak"))
                else "good",
                timing_note=st.timing_note or "",
                photo_tip=poi.photo_tip,
                must_try_item=poi.must_try_item,
                open_hour=poi.open_hour.strftime("%H:%M"),
                close_hour=poi.close_hour.strftime("%H:%M"),
            )
        )

    return ItineraryResponse(
        id=itin.id,
        title=itin.title,
        city_name=city.name,
        target_date=itin.target_date.isoformat(),
        start_time=itin.start_time.strftime("%H:%M"),
        end_time=itin.end_time.strftime("%H:%M"),
        theme=itin.theme,
        travel_mode=itin.travel_mode,
        total_distance_km=itin.total_distance_km,
        total_travel_min=itin.total_travel_min,
        total_visit_min=total_visit,
        route_source=source,
        route_coordinates=coords,
        solar=SolarSummary(**{k: v for k, v in solar.items() if k != "elevation_curve"}),
        stops=stops_out,
        created_at=itin.created_at,
    )


@router.delete("/{itinerary_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_itinerary(
    itinerary_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    itin = db.scalar(
        select(Itinerary).where(
            Itinerary.id == itinerary_id, Itinerary.user_id == current_user.id
        )
    )
    if not itin:
        raise HTTPException(status_code=404, detail="Itinerary not found.")
    db.delete(itin)
    db.commit()
