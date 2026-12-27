"""Create PostGIS tables and seed Kathmandu and Biratnagar POIs."""

from datetime import time
import hashlib
import os
from pathlib import Path
import sys

from dotenv import load_dotenv
from geoalchemy2.elements import WKTElement
from sqlalchemy import select

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")
sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.models import City, PointOfInterest, Review, User  # noqa: E402


def _hash_password_dev(password: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"pbkdf2_sha256$100000${salt}${dk.hex()}"


CITIES_DATA = [
    {
        "name": "Kathmandu",
        "country": "Nepal",
        "timezone": "Asia/Kathmandu",
        "latitude": 27.7172,
        "longitude": 85.3240,
        "description": (
            "Himalayan valley capital famed for medieval Durbar Squares, hilltop stupas "
            "bathed in golden hour light, and authentic Newari and Tibetan street cuisine."
        ),
    },
    {
        "name": "Biratnagar",
        "country": "Nepal",
        "timezone": "Asia/Kathmandu",
        "latitude": 26.4525,
        "longitude": 87.2718,
        "description": (
            "Industrial and cultural hub of eastern Nepal's Terai plains, blending historic "
            "mill heritage, vibrant bazaar street food, and wide unobstructed sunset horizons."
        ),
    },
]

POIS_DATA = {
    "Kathmandu": [
        {
            "name": "Swayambhunath Stupa (Monkey Temple)",
            "category": "photography",
            "subcategory": "Hilltop Stupa & Panorama",
            "description": "Ancient whitewashed stupa perched above Kathmandu Valley with 360-degree sunrise and golden hour views.",
            "address": "Swayambhu Hill, Kathmandu",
            "latitude": 27.7149,
            "longitude": 85.2903,
            "open_hour": time(5, 0),
            "close_hour": time(20, 30),
            "recommended_duration_min": 75,
            "best_time_window": "sunrise",
            "photo_tip": "Stand on the eastern terrace 20 minutes before sunrise to frame the golden spire against morning valley mist.",
            "must_try_item": None,
            "entry_fee_npr": 200,
        },
        {
            "name": "Asan Tole Spice Market",
            "category": "photography",
            "subcategory": "Street Photography & Heritage",
            "description": "Centuries-old six-way bazaar intersection teeming with spice stalls, brassware, and morning temple rituals.",
            "address": "Asan Chowk, Old Kathmandu",
            "latitude": 27.7076,
            "longitude": 85.3121,
            "open_hour": time(6, 30),
            "close_hour": time(19, 30),
            "recommended_duration_min": 45,
            "best_time_window": "morning",
            "photo_tip": "Use a 35mm lens from the Annapurna Temple steps for dynamic angled morning sunbeams cutting through the alleys.",
            "must_try_item": "Fresh Sel Roti & Spiced Lassi",
            "entry_fee_npr": 0,
        },
        {
            "name": "Garden of Dreams (Swapna Bagaicha)",
            "category": "photography",
            "subcategory": "Neoclassical Garden",
            "description": "Restored neo-classical oasis with tranquil pavilions, fountains, and soft filtered light away from city traffic.",
            "address": "Kaiser Mahal, Tridevi Marg, Kathmandu",
            "latitude": 27.7141,
            "longitude": 85.3145,
            "open_hour": time(9, 0),
            "close_hour": time(21, 0),
            "recommended_duration_min": 50,
            "best_time_window": "morning",
            "photo_tip": "Frame the marble sunken amphitheater through the eastern pavilion arches during soft late-morning light.",
            "must_try_item": None,
            "entry_fee_npr": 400,
        },
        {
            "name": "Yangling Tibetan Restaurant",
            "category": "food",
            "subcategory": "Tibetan & Himalayan Kitchen",
            "description": "Beloved hidden alley spot in Thamel known for handmade juicy momos, crispy chili momos, and comforting thukpa.",
            "address": "Kaldhara Marg, Thamel, Kathmandu",
            "latitude": 27.7154,
            "longitude": 85.3106,
            "open_hour": time(10, 30),
            "close_hour": time(21, 30),
            "recommended_duration_min": 50,
            "best_time_window": "afternoon",
            "photo_tip": "Request a window table for natural side-light food photography of steaming buff/veg momos.",
            "must_try_item": "Steamed Momo & Chili Potato",
            "entry_fee_npr": 0,
        },
        {
            "name": "Patan Durbar Square",
            "category": "photography",
            "subcategory": "UNESCO Royal Courtyard",
            "description": "Masterpiece of Newari stone and woodcarving featuring Krishna Mandir and warm terracotta palace facades.",
            "address": "Mangal Bazaar, Lalitpur",
            "latitude": 27.6727,
            "longitude": 85.3253,
            "open_hour": time(7, 0),
            "close_hour": time(19, 0),
            "recommended_duration_min": 75,
            "best_time_window": "golden_hour",
            "photo_tip": "Shoot from the upper rooftop cafes along the western row during golden hour as warm orange light hits the brick temples.",
            "must_try_item": None,
            "entry_fee_npr": 1000,
        },
        {
            "name": "Honacha Newari Kitchen",
            "category": "food",
            "subcategory": "Authentic Newari Eatery",
            "description": "Legendary centuries-old hole-in-the-wall behind Krishna Mandir serving sizzling wood-fired choila and lentil bara.",
            "address": "Behind Krishna Mandir, Patan Durbar Square",
            "latitude": 27.6722,
            "longitude": 85.3250,
            "open_hour": time(11, 0),
            "close_hour": time(19, 30),
            "recommended_duration_min": 40,
            "best_time_window": "afternoon",
            "photo_tip": "Capture close-up textures of beaten rice and spiced buff choila by the doorway.",
            "must_try_item": "Buff Choila, Egg Bara & Samay Baji",
            "entry_fee_npr": 0,
        },
        {
            "name": "Boudhanath Stupa",
            "category": "photography",
            "subcategory": "Great Mandala Stupa",
            "description": "One of the largest spherical stupas in the world, alive with prayer flags, kora pilgrims, and evening butter lamps.",
            "address": "Boudha, Kathmandu",
            "latitude": 27.7215,
            "longitude": 85.3620,
            "open_hour": time(5, 0),
            "close_hour": time(21, 30),
            "recommended_duration_min": 70,
            "best_time_window": "sunset",
            "photo_tip": "Climb to a third-floor terrace café on the south-west rim 30 minutes before sunset for silhouettes and twilight lamps.",
            "must_try_item": "Tibetan Butter Tea & Laphing in side alleys",
            "entry_fee_npr": 400,
        },
        {
            "name": "Pashupatinath Bagmati Ghats",
            "category": "heritage",
            "subcategory": "Sacred Riverfront & Aarati",
            "description": "Sacred Hindu riverfront ghats famous for atmospheric morning rituals and the glowing evening Sandhya Aarati.",
            "address": "Pashupati Nath Road, Kathmandu",
            "latitude": 27.7104,
            "longitude": 85.3488,
            "open_hour": time(5, 0),
            "close_hour": time(20, 30),
            "recommended_duration_min": 65,
            "best_time_window": "evening",
            "photo_tip": "Cross to the eastern terrace steps before 18:00 for unobstructed long-exposure shots of the Sandhya Aarati oil lamps.",
            "must_try_item": None,
            "entry_fee_npr": 1000,
        },
        {
            "name": "Kirtipur Newa Lahana & Bagh Bhairab",
            "category": "food",
            "subcategory": "Hilltop Newari Dining & Skyline",
            "description": "Historic hilltop settlement offering authentic Newari feasts alongside sweeping valley views at dusk.",
            "address": "Kirtipur Old Town, Kathmandu Valley",
            "latitude": 27.6788,
            "longitude": 85.2768,
            "open_hour": time(10, 0),
            "close_hour": time(20, 30),
            "recommended_duration_min": 75,
            "best_time_window": "sunset",
            "photo_tip": "Arrive 20 minutes before sunset to shoot Kathmandu's twinkling basin lights from the Chilancho Stupa ridge.",
            "must_try_item": "Newari Khaja Set & Yomari",
            "entry_fee_npr": 0,
        },
        {
            "name": "Bhaktapur Nyatapola Square",
            "category": "photography",
            "subcategory": "Five-Story Pagoda & Pottery",
            "description": "Nepal's tallest pagoda towering over Taumadhi Square, surrounded by traditional pottery alleys and Juju Dhau stalls.",
            "address": "Taumadhi Square, Bhaktapur",
            "latitude": 27.6713,
            "longitude": 85.4293,
            "open_hour": time(6, 0),
            "close_hour": time(20, 0),
            "recommended_duration_min": 80,
            "best_time_window": "golden_hour",
            "photo_tip": "Low-angle wide shot from the southeast corner of Taumadhi Square captures all five roof tiers in warm directional light.",
            "must_try_item": "Clay-pot Juju Dhau (King Curd)",
            "entry_fee_npr": 1800,
        },
    ],
    "Biratnagar": [
        {
            "name": "Singhiya Riverfront & Haat Khola Ghat",
            "category": "photography",
            "subcategory": "Riverfront Sunrise Spot",
            "description": "Peaceful eastern riverfront of Biratnagar where morning mist rises over calm water and local wooden boats.",
            "address": "Haat Khola, Eastern Biratnagar",
            "latitude": 26.4628,
            "longitude": 87.2925,
            "open_hour": time(5, 0),
            "close_hour": time(19, 0),
            "recommended_duration_min": 45,
            "best_time_window": "sunrise",
            "photo_tip": "Position facing east near the bridge railing at dawn for golden reflections across the Singhiya river.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Kali Mandir Main Road",
            "category": "heritage",
            "subcategory": "Historic City Temple",
            "description": "Biratnagar's iconic red-and-gold Hindu temple complex at the heart of Main Road, glowing with evening lamps.",
            "address": "Main Road, Biratnagar",
            "latitude": 26.4551,
            "longitude": 87.2784,
            "open_hour": time(5, 30),
            "close_hour": time(20, 30),
            "recommended_duration_min": 40,
            "best_time_window": "morning",
            "photo_tip": "Morning side-light illuminates the vibrant archway carvings and flower offerings without harsh midday glare.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Gopal Sweet House & Mithai Hub",
            "category": "food",
            "subcategory": "Traditional Terai Breakfast & Sweets",
            "description": "Beloved Main Road sweet shop serving hot flaky samosas, syrupy jalebi, rabri, and creamy dahi lassi.",
            "address": "Main Road near Kali Mandir, Biratnagar",
            "latitude": 26.4543,
            "longitude": 87.2779,
            "open_hour": time(6, 30),
            "close_hour": time(21, 0),
            "recommended_duration_min": 35,
            "best_time_window": "morning",
            "photo_tip": "Capture crisp golden jalebi spirals straight from the morning karahi.",
            "must_try_item": "Hot Jalebi, Samosa Chaat & Kulhad Lassi",
            "entry_fee_npr": 0,
        },
        {
            "name": "Radha Krishna Mandir (Tintoliya)",
            "category": "heritage",
            "subcategory": "Temple Courtyard & Murals",
            "description": "Serene temple precinct famed for the annual Krishna Janmashtami Rath Yatra and ornate courtyard art.",
            "address": "Tintoliya, Biratnagar",
            "latitude": 26.4637,
            "longitude": 87.2793,
            "open_hour": time(6, 0),
            "close_hour": time(20, 0),
            "recommended_duration_min": 45,
            "best_time_window": "morning",
            "photo_tip": "Shoot symmetrical courtyard frames beneath the painted arches before noon.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Sahid Rangashala & Maidan Grounds",
            "category": "photography",
            "subcategory": "Open Sky & Local Portraits",
            "description": "Historic stadium grounds and shaded avenues ideal for candid sports, street, and golden-hour architectural frames.",
            "address": "Rangashala Marg, Biratnagar",
            "latitude": 26.4602,
            "longitude": 87.2825,
            "open_hour": time(5, 30),
            "close_hour": time(19, 0),
            "recommended_duration_min": 45,
            "best_time_window": "golden_hour",
            "photo_tip": "Late afternoon golden light cuts cleanly across the open field for dramatic silhouette shots.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Biratnagar Jute Mill Heritage Gate",
            "category": "photography",
            "subcategory": "Industrial Heritage Landmark",
            "description": "Birthplace of Nepal's modern industry (est. 1936), offering evocative brick facades and vintage railway-era character.",
            "address": "Rani, Southern Biratnagar",
            "latitude": 26.4176,
            "longitude": 87.2856,
            "open_hour": time(7, 0),
            "close_hour": time(18, 0),
            "recommended_duration_min": 50,
            "best_time_window": "golden_hour",
            "photo_tip": "Frame the weathered brick gateway and tall chimneys in warm late-afternoon light for timeless documentary tones.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Traffic Chowk Chaat & Golgappa Street",
            "category": "food",
            "subcategory": "Terai Street Food Hub",
            "description": "Bustling evening food hub famous for spicy dahi-puri, aloo tikki chaat, chowmein, and smoky street snacks.",
            "address": "Traffic Chowk, Biratnagar",
            "latitude": 26.4586,
            "longitude": 87.2775,
            "open_hour": time(14, 0),
            "close_hour": time(21, 30),
            "recommended_duration_min": 45,
            "best_time_window": "evening",
            "photo_tip": "Use fast shutter speed under warm street cart bulbs to capture bustling chaat plating action.",
            "must_try_item": "Dahi Puri, Papdi Chaat & Spicy Phuchka",
            "entry_fee_npr": 0,
        },
        {
            "name": "Mahendra Chowk Clock Tower & Bazaar",
            "category": "photography",
            "subcategory": "City Center & Night Street",
            "description": "Iconic traffic roundabout and bustling bazaar junction that lights up with rickshaws and neon storefronts at dusk.",
            "address": "Mahendra Chowk, Biratnagar",
            "latitude": 26.4528,
            "longitude": 87.2757,
            "open_hour": time(6, 0),
            "close_hour": time(22, 0),
            "recommended_duration_min": 35,
            "best_time_window": "evening",
            "photo_tip": "Try a 1/4s slow-shutter shot at blue hour to capture light trails of cycle rickshaws circling the central monument.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Kanchanbari Airport Sunset Horizon",
            "category": "photography",
            "subcategory": "Wide Plains Sunset Viewpoint",
            "description": "Open western horizon near Kanchanbari Road with unobstructed Terai skies turning deep crimson and amber at sunset.",
            "address": "Kanchanbari - Airport Road, Biratnagar",
            "latitude": 26.4815,
            "longitude": 87.2640,
            "open_hour": time(5, 30),
            "close_hour": time(19, 30),
            "recommended_duration_min": 45,
            "best_time_window": "sunset",
            "photo_tip": "Arrive 25 minutes before sunset with a telephoto lens to compress the glowing sun over the flat Terai tree line.",
            "must_try_item": None,
            "entry_fee_npr": 0,
        },
        {
            "name": "Bargachi Sekuwa & Momo Corner",
            "category": "food",
            "subcategory": "Charcoal Grill & Local Dining",
            "description": "Popular evening dining stretch in Bargachi serving charcoal-grilled pork/chicken sekuwa and spicy jhol momo.",
            "address": "Bargachi Chowk, Biratnagar",
            "latitude": 26.4765,
            "longitude": 87.2791,
            "open_hour": time(13, 0),
            "close_hour": time(22, 0),
            "recommended_duration_min": 55,
            "best_time_window": "evening",
            "photo_tip": "Shoot warm charcoal smoke rising behind skewered sekuwa plates.",
            "must_try_item": "Charcoal Sekuwa & Jhol Momo",
            "entry_fee_npr": 0,
        },
    ],
}


def seed() -> None:
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        # 1. Seed demo community user
        demo_user = db.scalar(select(User).where(User.email == "explorer@optiroute.local"))
        if not demo_user:
            demo_user = User(
                full_name="Aarav Shrestha",
                email="explorer@optiroute.local",
                hashed_password=_hash_password_dev("optiroute123"),
                preferred_city="Kathmandu",
                preferred_theme="photography",
            )
            db.add(demo_user)
            db.flush()

        # 2. Seed cities and POIs
        city_map: dict[str, City] = {}
        created_pois = 0

        for city_info in CITIES_DATA:
            city = db.scalar(select(City).where(City.name == city_info["name"]))
            if not city:
                city = City(
                    **city_info,
                    location=WKTElement(
                        f"POINT({city_info['longitude']} {city_info['latitude']})", srid=4326
                    ),
                )
                db.add(city)
                db.flush()
            city_map[city.name] = city

        for city_name, pois in POIS_DATA.items():
            city = city_map[city_name]
            for poi_info in pois:
                existing = db.scalar(
                    select(PointOfInterest).where(
                        PointOfInterest.city_id == city.id,
                        PointOfInterest.name == poi_info["name"],
                    )
                )
                if not existing:
                    poi = PointOfInterest(
                        city_id=city.id,
                        **poi_info,
                        location=WKTElement(
                            f"POINT({poi_info['longitude']} {poi_info['latitude']})", srid=4326
                        ),
                    )
                    db.add(poi)
                    db.flush()
                    created_pois += 1

                    # Seed one helpful initial community review per hotspot
                    review = Review(
                        poi_id=poi.id,
                        user_id=demo_user.id,
                        rating=5 if poi_info["best_time_window"] in {"golden_hour", "sunset", "sunrise"} else 4,
                        crowd_level="moderate",
                        suggested_best_time=poi_info["best_time_window"],
                        photo_frame_tip=poi_info["photo_tip"],
                        comment=(
                            f"Verified local hotspot in {city_name}. "
                            + (
                                f"Don't miss {poi_info['must_try_item']}!"
                                if poi_info["must_try_item"]
                                else "Lighting and atmosphere are unbeatable during the recommended window."
                            )
                        ),
                    )
                    db.add(review)
                    poi.avg_rating = float(review.rating)
                    poi.review_count = 1

        db.commit()
        print(
            f"Seed complete: {len(city_map)} cities ready, "
            f"{created_pois} new POIs inserted."
        )


if __name__ == "__main__":
    seed()
