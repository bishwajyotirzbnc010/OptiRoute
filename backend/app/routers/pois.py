from fastapi import APIRouter, Depends, HTTPException, Query, status
from geoalchemy2 import Geography
from geoalchemy2.elements import WKTElement
from sqlalchemy import cast, func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import City, PointOfInterest, Review, User
from app.routers.auth import get_current_user
from app.schemas.poi import (
    POICreate,
    POIDetailResponse,
    POIResponse,
    ReviewCreate,
    ReviewResponse,
)

router = APIRouter(prefix="/api", tags=["Hotspots & Reviews"])


def _serialize_poi(
    poi: PointOfInterest, city_name: str, distance_km: float | None = None
) -> POIResponse:
    return POIResponse(
        id=poi.id,
        city_id=poi.city_id,
        city_name=city_name,
        name=poi.name,
        category=poi.category,
        subcategory=poi.subcategory,
        description=poi.description,
        address=poi.address,
        latitude=poi.latitude,
        longitude=poi.longitude,
        open_hour=poi.open_hour,
        close_hour=poi.close_hour,
        recommended_duration_min=poi.recommended_duration_min,
        best_time_window=poi.best_time_window,
        photo_tip=poi.photo_tip,
        must_try_item=poi.must_try_item,
        entry_fee_npr=poi.entry_fee_npr,
        avg_rating=round(float(poi.avg_rating), 2),
        review_count=poi.review_count,
        distance_km=round(distance_km, 2) if distance_km is not None else None,
    )


@router.get("/pois", response_model=list[POIResponse])
def list_pois(
    city: str | None = Query(default=None, description="City name (e.g. Kathmandu, Biratnagar)"),
    category: str | None = Query(default=None),
    best_time_window: str | None = Query(default=None),
    q: str | None = Query(default=None),
    near_lat: float | None = Query(default=None, ge=-90, le=90),
    near_lon: float | None = Query(default=None, ge=-180, le=180),
    db: Session = Depends(get_db),
) -> list[POIResponse]:
    """Search and filter POIs, optionally ordered by PostGIS spherical distance."""
    distance_expr = None
    if near_lat is not None and near_lon is not None:
        ref_geog = cast(
            func.ST_SetSRID(func.ST_MakePoint(near_lon, near_lat), 4326), Geography
        )
        distance_expr = (func.ST_Distance(cast(PointOfInterest.location, Geography), ref_geog) / 1000.0).label(
            "distance_km"
        )
        stmt = select(PointOfInterest, City.name.label("city_name"), distance_expr).join(
            City, City.id == PointOfInterest.city_id
        )
    else:
        stmt = select(PointOfInterest, City.name.label("city_name")).join(
            City, City.id == PointOfInterest.city_id
        )

    if city and city.lower() != "all":
        stmt = stmt.where(func.lower(City.name) == city.strip().lower())

    if category and category.lower() != "all":
        stmt = stmt.where(PointOfInterest.category == category.strip().lower())

    if best_time_window and best_time_window.lower() != "all":
        stmt = stmt.where(
            PointOfInterest.best_time_window == best_time_window.strip().lower()
        )

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                PointOfInterest.name.ilike(pattern),
                PointOfInterest.subcategory.ilike(pattern),
                PointOfInterest.description.ilike(pattern),
                PointOfInterest.must_try_item.ilike(pattern),
                PointOfInterest.address.ilike(pattern),
            )
        )

    if distance_expr is not None:
        stmt = stmt.order_by(distance_expr.asc(), PointOfInterest.avg_rating.desc())
    else:
        stmt = stmt.order_by(
            City.name.asc(), PointOfInterest.avg_rating.desc(), PointOfInterest.name.asc()
        )

    rows = db.execute(stmt).all()
    if distance_expr is not None:
        return [_serialize_poi(r[0], r[1], float(r[2])) for r in rows]
    return [_serialize_poi(r[0], r[1]) for r in rows]


@router.get("/pois/{poi_id}", response_model=POIDetailResponse)
def get_poi_detail(poi_id: int, db: Session = Depends(get_db)) -> POIDetailResponse:
    row = db.execute(
        select(PointOfInterest, City.name)
        .join(City, City.id == PointOfInterest.city_id)
        .where(PointOfInterest.id == poi_id)
    ).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotspot not found.")

    poi, city_name = row
    review_rows = db.execute(
        select(Review, User.full_name)
        .join(User, User.id == Review.user_id)
        .where(Review.poi_id == poi_id)
        .order_by(Review.created_at.desc())
    ).all()

    reviews = [
        ReviewResponse(
            id=rev.id,
            poi_id=rev.poi_id,
            poi_name=poi.name,
            city_name=city_name,
            user_id=rev.user_id,
            author_name=author_name,
            rating=rev.rating,
            crowd_level=rev.crowd_level,
            suggested_best_time=rev.suggested_best_time,
            photo_frame_tip=rev.photo_frame_tip,
            comment=rev.comment,
            created_at=rev.created_at,
        )
        for rev, author_name in review_rows
    ]

    base = _serialize_poi(poi, city_name)
    return POIDetailResponse(**base.model_dump(), reviews=reviews)


@router.post("/pois", response_model=POIResponse, status_code=status.HTTP_201_CREATED)
def create_poi(
    payload: POICreate,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> POIResponse:
    city = db.scalar(
        select(City).where(func.lower(City.name) == payload.city_name.strip().lower())
    )
    if not city:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"City '{payload.city_name}' is not configured.",
        )

    poi = PointOfInterest(
        city_id=city.id,
        name=payload.name.strip(),
        category=payload.category,
        subcategory=payload.subcategory.strip() if payload.subcategory else None,
        description=payload.description.strip(),
        address=payload.address.strip() if payload.address else None,
        latitude=payload.latitude,
        longitude=payload.longitude,
        location=WKTElement(f"POINT({payload.longitude} {payload.latitude})", srid=4326),
        open_hour=payload.open_hour,
        close_hour=payload.close_hour,
        recommended_duration_min=payload.recommended_duration_min,
        best_time_window=payload.best_time_window,
        photo_tip=payload.photo_tip.strip() if payload.photo_tip else None,
        must_try_item=payload.must_try_item.strip() if payload.must_try_item else None,
        entry_fee_npr=payload.entry_fee_npr,
        avg_rating=0.0,
        review_count=0,
    )
    db.add(poi)
    db.commit()
    db.refresh(poi)
    return _serialize_poi(poi, city.name)


@router.get("/reviews", response_model=list[ReviewResponse])
def list_recent_reviews(
    city: str | None = Query(default=None),
    crowd_level: str | None = Query(default=None),
    limit: int = Query(default=40, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[ReviewResponse]:
    stmt = (
        select(Review, PointOfInterest.name, City.name, User.full_name)
        .join(PointOfInterest, PointOfInterest.id == Review.poi_id)
        .join(City, City.id == PointOfInterest.city_id)
        .join(User, User.id == Review.user_id)
    )

    if city and city.lower() != "all":
        stmt = stmt.where(func.lower(City.name) == city.strip().lower())
    if crowd_level and crowd_level.lower() != "all":
        stmt = stmt.where(Review.crowd_level == crowd_level.strip().lower())

    stmt = stmt.order_by(Review.created_at.desc()).limit(limit)
    rows = db.execute(stmt).all()

    return [
        ReviewResponse(
            id=rev.id,
            poi_id=rev.poi_id,
            poi_name=poi_name,
            city_name=city_name,
            user_id=rev.user_id,
            author_name=author_name,
            rating=rev.rating,
            crowd_level=rev.crowd_level,
            suggested_best_time=rev.suggested_best_time,
            photo_frame_tip=rev.photo_frame_tip,
            comment=rev.comment,
            created_at=rev.created_at,
        )
        for rev, poi_name, city_name, author_name in rows
    ]


@router.post(
    "/pois/{poi_id}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    poi_id: int,
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewResponse:
    row = db.execute(
        select(PointOfInterest, City.name)
        .join(City, City.id == PointOfInterest.city_id)
        .where(PointOfInterest.id == poi_id)
    ).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotspot not found.")

    poi, city_name = row
    review = Review(
        poi_id=poi.id,
        user_id=current_user.id,
        rating=payload.rating,
        crowd_level=payload.crowd_level,
        suggested_best_time=payload.suggested_best_time,
        photo_frame_tip=payload.photo_frame_tip.strip()
        if payload.photo_frame_tip
        else None,
        comment=payload.comment.strip(),
    )
    db.add(review)
    db.flush()

    stats = db.execute(
        select(func.avg(Review.rating), func.count(Review.id)).where(
            Review.poi_id == poi.id
        )
    ).first()
    poi.avg_rating = float(stats[0] or payload.rating)
    poi.review_count = int(stats[1] or 1)

    db.commit()
    db.refresh(review)

    return ReviewResponse(
        id=review.id,
        poi_id=review.poi_id,
        poi_name=poi.name,
        city_name=city_name,
        user_id=current_user.id,
        author_name=current_user.full_name,
        rating=review.rating,
        crowd_level=review.crowd_level,
        suggested_best_time=review.suggested_best_time,
        photo_frame_tip=review.photo_frame_tip,
        comment=review.comment,
        created_at=review.created_at,
    )
