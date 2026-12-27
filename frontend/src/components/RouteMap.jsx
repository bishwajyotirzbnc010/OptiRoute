import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function RouteMap({ stops = [], selectedStopOrder, onSelectStop }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    mapRef.current = L.map(mapContainerRef.current, {
      center: [27.7172, 85.324], // Default Kathmandu center
      zoom: 13,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(mapRef.current);

    layerGroupRef.current = L.layerGroup().addTo(mapRef.current);

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    if (!stops.length) return;

    const sorted = [...stops].sort((a, b) => a.stop_order - b.stop_order);
    const latLngs = sorted.map((s) => [s.latitude, s.longitude]);

    // Draw route polyline connecting stops in order
    L.polyline(latLngs, {
      color: '#2563eb',
      weight: 4,
      opacity: 0.8,
      dashArray: '8, 6',
    }).addTo(layerGroup);

    // Draw numbered markers
    sorted.forEach((stop) => {
      const isSelected = stop.stop_order === selectedStopOrder;
      const icon = L.divIcon({
        className: 'custom-stop-marker',
        html: `<div style="
          width: ${isSelected ? '34px' : '28px'};
          height: ${isSelected ? '34px' : '28px'};
          border-radius: 9999px;
          background: ${isSelected ? '#ea580c' : '#1e40af'};
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 13px;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
          transition: all 0.15s ease;
        ">${stop.stop_order}</div>`,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14],
      });

      const marker = L.marker([stop.latitude, stop.longitude], { icon })
        .addTo(layerGroup)
        .bindPopup(
          `<strong>#${stop.stop_order} ${stop.poi_name}</strong><br/>
           ${stop.arrival_time} – ${stop.departure_time} (${stop.duration_min} min)<br/>
           <em>${stop.timing_note || ''}</em>`
        );

      marker.on('click', () => onSelectStop?.(stop.stop_order));

      if (isSelected) {
        marker.openPopup();
        map.panTo([stop.latitude, stop.longitude], { animate: true });
      }
    });

    if (selectedStopOrder == null) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [40, 40] });
    }
  }, [stops, selectedStopOrder, onSelectStop]);

  return (
    <div
      ref={mapContainerRef}
      className="h-[500px] w-full rounded-xl border border-slate-200 shadow-sm z-0"
    />
  );
}