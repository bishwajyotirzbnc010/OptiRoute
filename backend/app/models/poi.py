from datetime import datetime, time, timezone

from geoalchemy2 import Geometry
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class PointOfInterest(Base):
    """Photography, food, or heritage hotspot with geo-temporal metadata."""

    __tablename__ = "points_of_interest"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    city_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cities.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    subcategory: Mapped[str | None] = mapped_column(String(80), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    address: Mapped[str | None] = mapped_column(String(255), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    location: Mapped[object] = mapped_column(Geometry("POINT", srid=4326), nullable=False)
    open_hour: Mapped[time] = mapped_column(Time, nullable=False)
    close_hour: Mapped[time] = mapped_column(Time, nullable=False)
    recommended_duration_min: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    best_time_window: Mapped[str] = mapped_column(String(40), default="anytime", nullable=False)
    photo_tip: Mapped[str | None] = mapped_column(Text, nullable=True)
    must_try_item: Mapped[str | None] = mapped_column(String(150), nullable=True)
    entry_fee_npr: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    avg_rating: Mapped[float] = mapped_column(Float, default=4.5, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    city = relationship("City", back_populates="pois")
    reviews = relationship("Review", back_populates="poi", cascade="all, delete-orphan")
    itinerary_stops = relationship(
        "ItineraryStop", back_populates="poi", cascade="all, delete-orphan"
    )
