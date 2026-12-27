from datetime import date, datetime
from zoneinfo import ZoneInfo

from astral import LocationInfo, SunDirection
from astral.sun import blue_hour, elevation, golden_hour, sun


def get_city_solar_windows(
    city_name: str,
    country: str,
    timezone_name: str,
    latitude: float,
    longitude: float,
    target_date: date | None = None,
) -> dict:
    """Compute sunrise, sunset, golden-hour, blue-hour, and hourly sun elevations."""
    tz = ZoneInfo(timezone_name)
    day = target_date or datetime.now(tz).date()
    loc = LocationInfo(city_name, country, timezone_name, latitude, longitude)

    solar = sun(loc.observer, date=day, tzinfo=tz)
    gh_morning = golden_hour(loc.observer, date=day, direction=SunDirection.RISING, tzinfo=tz)
    gh_evening = golden_hour(loc.observer, date=day, direction=SunDirection.SETTING, tzinfo=tz)
    bh_evening = blue_hour(loc.observer, date=day, direction=SunDirection.SETTING, tzinfo=tz)

    curve = []
    for hour in range(5, 21):
        dt = datetime(day.year, day.month, day.day, hour, 0, tzinfo=tz)
        alt = round(float(elevation(loc.observer, dt)), 1)
        curve.append({"hour": f"{hour:02d}:00", "elevation": alt})

    return {
        "date": day.isoformat(),
        "timezone": timezone_name,
        "sunrise": solar["sunrise"].strftime("%H:%M"),
        "solar_noon": solar["noon"].strftime("%H:%M"),
        "sunset": solar["sunset"].strftime("%H:%M"),
        "morning_golden_start": gh_morning[0].strftime("%H:%M"),
        "morning_golden_end": gh_morning[1].strftime("%H:%M"),
        "evening_golden_start": gh_evening[0].strftime("%H:%M"),
        "evening_golden_end": gh_evening[1].strftime("%H:%M"),
        "blue_hour_start": bh_evening[0].strftime("%H:%M"),
        "blue_hour_end": bh_evening[1].strftime("%H:%M"),
        "elevation_curve": curve,
    }
