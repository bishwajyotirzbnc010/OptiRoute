from datetime import date

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models import City, PointOfInterest
from app.routers import auth, itineraries, pois
from app.services.solar import get_city_solar_windows

app = FastAPI(
    title=settings.app_name,
    description="Geo-Temporal Itinerary Planner for Tourism and Photography",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(pois.router)
app.include_router(itineraries.router)


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    return {"message": "Welcome to OptiRoute API", "docs": "/docs"}


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)) -> dict[str, str | bool]:
    """Verify API, PostgreSQL connection, and PostGIS availability."""
    try:
        db.execute(text("SELECT 1"))
        postgis_version = db.execute(text("SELECT PostGIS_Version()")).scalar()
        return {
            "status": "ok",
            "database": "connected",
            "postgis": str(postgis_version),
        }
    except Exception as exc:
        return {
            "status": "degraded",
            "database": "disconnected",
            "error": str(exc),
        }


@app.get("/api/cities", tags=["Cities"])
def list_cities(db: Session = Depends(get_db)) -> list[dict]:
    """List supported destination cities with coordinates and POI counts."""
    stmt = (
        select(
            City.id,
            City.name,
            City.country,
            City.timezone,
            City.latitude,
            City.longitude,
            City.description,
            func.count(PointOfInterest.id).label("poi_count"),
        )
        .outerjoin(PointOfInterest, PointOfInterest.city_id == City.id)
        .group_by(City.id)
        .order_by(City.name)
    )
    rows = db.execute(stmt).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "country": r.country,
            "timezone": r.timezone,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "description": r.description,
            "poi_count": r.poi_count,
        }
        for r in rows
    ]


@app.get("/api/cities/overview", tags=["Cities"])
def cities_overview(
    target_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Return each seeded city with live solar windows and sample spotlight POIs."""
    cities = db.scalars(select(City).order_by(City.name)).all()
    result = []
    for city in cities:
        pois = db.scalars(
            select(PointOfInterest)
            .where(PointOfInterest.city_id == city.id)
            .order_by(PointOfInterest.open_hour, PointOfInterest.id)
        ).all()
        solar = get_city_solar_windows(
            city.name,
            city.country,
            city.timezone,
            city.latitude,
            city.longitude,
            target_date=target_date,
        )
        # Pick up to 4 representative stops ordered naturally by time window
        window_order = {
            "sunrise": 0,
            "morning": 1,
            "afternoon": 2,
            "golden_hour": 3,
            "sunset": 4,
            "evening": 5,
            "anytime": 6,
        }
        ordered_pois = sorted(
            pois, key=lambda p: (window_order.get(p.best_time_window, 6), p.id)
        )
        highlights = []
        seen_windows = set()
        for poi in ordered_pois:
            if poi.best_time_window not in seen_windows or len(highlights) < 4:
                highlights.append(
                    {
                        "id": poi.id,
                        "name": poi.name,
                        "category": poi.category,
                        "subcategory": poi.subcategory,
                        "best_time_window": poi.best_time_window,
                        "open_hour": poi.open_hour.strftime("%H:%M"),
                        "close_hour": poi.close_hour.strftime("%H:%M"),
                        "recommended_duration_min": poi.recommended_duration_min,
                        "latitude": poi.latitude,
                        "longitude": poi.longitude,
                    }
                )
                seen_windows.add(poi.best_time_window)
            if len(highlights) == 4:
                break

        result.append(
            {
                "id": city.id,
                "name": city.name,
                "country": city.country,
                "latitude": city.latitude,
                "longitude": city.longitude,
                "description": city.description,
                "poi_count": len(pois),
                "photo_count": sum(1 for p in pois if p.category in {"photography", "heritage"}),
                "food_count": sum(1 for p in pois if p.category == "food"),
                "solar": solar,
                "highlights": highlights,
            }
        )
    return result
