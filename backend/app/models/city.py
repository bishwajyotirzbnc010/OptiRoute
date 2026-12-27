from geoalchemy2 import Geometry
from sqlalchemy import Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class City(Base):
    """Supported destination city with center coordinates and timezone."""

    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    country: Mapped[str] = mapped_column(String(80), default="Nepal", nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kathmandu", nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    location: Mapped[object] = mapped_column(Geometry("POINT", srid=4326), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    pois = relationship("PointOfInterest", back_populates="city", cascade="all, delete-orphan")
    itineraries = relationship("Itinerary", back_populates="city", cascade="all, delete-orphan")
