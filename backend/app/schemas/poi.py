from datetime import datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class POICreate(BaseModel):
    city_name: str = Field(..., min_length=2, max_length=80)
    name: str = Field(..., min_length=2, max_length=150)
    category: Literal["photography", "food", "heritage", "nature"]
    subcategory: str | None = Field(default=None, max_length=80)
    description: str = Field(..., min_length=10)
    address: str | None = Field(default=None, max_length=255)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    open_hour: time
    close_hour: time
    recommended_duration_min: int = Field(default=45, ge=10, le=360)
    best_time_window: Literal[
        "sunrise", "morning", "afternoon", "golden_hour", "sunset", "evening", "anytime"
    ] = "anytime"
    photo_tip: str | None = None
    must_try_item: str | None = Field(default=None, max_length=150)
    entry_fee_npr: int = Field(default=0, ge=0)


class POIResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    city_id: int
    city_name: str
    name: str
    category: str
    subcategory: str | None
    description: str
    address: str | None
    latitude: float
    longitude: float
    open_hour: time
    close_hour: time
    recommended_duration_min: int
    best_time_window: str
    photo_tip: str | None
    must_try_item: str | None
    entry_fee_npr: int
    avg_rating: float
    review_count: int
    distance_km: float | None = None


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    crowd_level: Literal["low", "moderate", "high"] = "moderate"
    suggested_best_time: Literal[
        "sunrise", "morning", "afternoon", "golden_hour", "sunset", "evening", "anytime"
    ] | None = None
    photo_frame_tip: str | None = Field(default=None, max_length=500)
    comment: str = Field(..., min_length=4, max_length=1500)


class ReviewResponse(BaseModel):
    id: int
    poi_id: int
    poi_name: str
    city_name: str
    user_id: int
    author_name: str
    rating: int
    crowd_level: str
    suggested_best_time: str | None
    photo_frame_tip: str | None
    comment: str
    created_at: datetime


class POIDetailResponse(POIResponse):
    reviews: list[ReviewResponse]
