from datetime import date, datetime, time, timezone

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Itinerary(Base):
    """Generated or saved geo-temporal daily itinerary."""

    __tablename__ = "itineraries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    city_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cities.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    theme: Mapped[str] = mapped_column(String(40), default="balanced", nullable=False)
    travel_mode: Mapped[str] = mapped_column(String(20), default="mixed", nullable=False)
    total_distance_km: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total_travel_min: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sunrise_time: Mapped[str | None] = mapped_column(String(16), nullable=True)
    sunset_time: Mapped[str | None] = mapped_column(String(16), nullable=True)
    golden_hour_start: Mapped[str | None] = mapped_column(String(16), nullable=True)
    golden_hour_end: Mapped[str | None] = mapped_column(String(16), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user = relationship("User", back_populates="itineraries")
    city = relationship("City", back_populates="itineraries")
    stops = relationship(
        "ItineraryStop",
        back_populates="itinerary",
        cascade="all, delete-orphan",
        order_by="ItineraryStop.stop_order",
    )


class ItineraryStop(Base):
    """Single timed stop within an itinerary."""

    __tablename__ = "itinerary_stops"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    itinerary_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("itineraries.id", ondelete="CASCADE"), nullable=False, index=True
    )
    poi_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("points_of_interest.id", ondelete="CASCADE"), nullable=False
    )
    stop_order: Mapped[int] = mapped_column(Integer, nullable=False)
    arrival_time: Mapped[time] = mapped_column(Time, nullable=False)
    departure_time: Mapped[time] = mapped_column(Time, nullable=False)
    travel_from_prev_min: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    distance_from_prev_km: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    timing_note: Mapped[str | None] = mapped_column(String(255), nullable=True)

    itinerary = relationship("Itinerary", back_populates="stops")
    poi = relationship("PointOfInterest", back_populates="itinerary_stops")
