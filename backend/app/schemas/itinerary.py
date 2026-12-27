from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ItineraryGenerateRequest(BaseModel):
    city_name: str = Field(..., min_length=2, max_length=80)
    target_date: date | None = None
    start_time: time = Field(default=time(14, 0))
    end_time: time = Field(default=time(19, 30))
    theme: Literal["photography", "food", "balanced"] = "balanced"
    travel_mode: Literal["walking", "driving", "mixed"] = "mixed"
    custom_poi_ids: list[int] = Field(default_factory=list)
    strict_custom_only: bool = False
    max_stops: int = Field(default=5, ge=2, le=8)
    title: str | None = Field(default=None, max_length=150)
    save: bool = False

    @model_validator(mode="after")
    def validate_time_window(self) -> "ItineraryGenerateRequest":
        start_min = self.start_time.hour * 60 + self.start_time.minute
        end_min = self.end_time.hour * 60 + self.end_time.minute
        if end_min - start_min < 60:
            raise ValueError("Time window must be at least 60 minutes long.")
        return self


class StopOutput(BaseModel):
    stop_order: int
    poi_id: int
    poi_name: str
    category: str
    subcategory: str | None
    address: str | None
    latitude: float
    longitude: float
    arrival_time: str
    departure_time: str
    duration_min: int
    travel_from_prev_min: int
    distance_from_prev_km: float
    best_time_window: str
    window_match: Literal["optimal", "good", "flexible"]
    timing_note: str
    photo_tip: str | None
    must_try_item: str | None
    open_hour: str
    close_hour: str


class SolarSummary(BaseModel):
    date: str
    timezone: str
    sunrise: str
    solar_noon: str
    sunset: str
    morning_golden_start: str
    morning_golden_end: str
    evening_golden_start: str
    evening_golden_end: str
    blue_hour_start: str
    blue_hour_end: str


class ItineraryResponse(BaseModel):
    id: int | None = None
    title: str
    city_name: str
    target_date: str
    start_time: str
    end_time: str
    theme: str
    travel_mode: str
    total_distance_km: float
    total_travel_min: int
    total_visit_min: int
    route_source: Literal["osrm", "haversine"]
    route_coordinates: list[list[float]]  # [[lat, lon], ...] for Leaflet
    solar: SolarSummary
    stops: list[StopOutput]
    created_at: datetime | None = None


class ItinerarySaveStop(BaseModel):
    poi_id: int
    stop_order: int
    arrival_time: str
    departure_time: str
    travel_from_prev_min: int = 0
    distance_from_prev_km: float = 0.0
    timing_note: str | None = None


class ItinerarySaveRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    city_name: str
    target_date: date
    start_time: str
    end_time: str
    theme: str
    travel_mode: str
    total_distance_km: float
    total_travel_min: int
    sunrise_time: str | None = None
    sunset_time: str | None = None
    golden_hour_start: str | None = None
    golden_hour_end: str | None = None
    stops: list[ItinerarySaveStop]
