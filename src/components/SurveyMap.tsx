import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  color: string;
  ring: boolean;
  label: string;
}

const INDIA: L.LatLngTuple = [20.6, 78.9];

const SurveyMap: React.FC<{ points: MapPoint[]; className?: string }> = ({ points, className = 'h-[440px]' }) => {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, { scrollWheelZoom: true }).setView(INDIA, 4);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !layer.current) return;
    layer.current.clearLayers();
    for (const p of points) {
      const text = document.createElement('span');
      text.textContent = p.label;
      L.circleMarker([p.lat, p.lng], { radius: 8, color: p.ring ? '#7c3aed' : '#ffffff', weight: p.ring ? 3 : 1.5, fillColor: p.color, fillOpacity: 1 }).bindPopup(text).addTo(layer.current);
    }
    if (points.length) m.fitBounds(L.latLngBounds(points.map((p): L.LatLngTuple => [p.lat, p.lng])).pad(0.4), { maxZoom: 14 });
    else m.setView(INDIA, 4);
  }, [points]);

  return <div ref={box} className={`w-full rounded ${className}`} role="application" aria-label="Map of survey locations" />;
};

export default SurveyMap;
