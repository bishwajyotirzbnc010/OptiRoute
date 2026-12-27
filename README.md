# OptiRoute

OptiRoute is a geo-temporal itinerary planner that optimizes city sightseeing routes using opening hours, travel times, and solar light windows (sunrise, golden hour, solar noon, sunset, and blue hour).

## Tech Stack
- **Frontend:** React 19, Vite, Tailwind CSS, Leaflet, Lucide React
- **Backend:** FastAPI, SQLAlchemy, Pydantic, Uvicorn
- **Map & Visualization:** Leaflet (interactive synchronized pins and polylines) + custom Solar Curve Chart

## Seeded Cities
- **Kathmandu**
- **Biratnagar**

## Key Features
- **Field Overview (`/dashboard`):** Solar schedule KPIs, interactive sun elevation & golden-hour chart, featured light windows, and **Saved itineraries** (list & delete).
- **Hotspots (`/hotspots`):** Browse seeded POIs and queue custom spots into your route via `CustomRouteContext` (`localStorage`).
- **Route Planner (`/planner`):** Generate timed itineraries with optional `custom_poi_ids` and `strict_custom_only` filtering, synchronized Leaflet map and timeline cards, and one-click saving.
- **Persistence & Stability:** Full itinerary persistence (`POST /api/itineraries`, `GET /api/itineraries`, `DELETE /api/itineraries/{id}`) with normalized FastAPI error handling.

## Project Structure
```text
Optiroute/
├── backend/          # FastAPI backend & routing engine
├── frontend/         # React 19 + Vite + Tailwind CSS app
└── README.md