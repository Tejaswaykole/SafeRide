import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers, Navigation } from 'lucide-react';
import { authFetch, getVehicleRestUrl } from '../config/api';

interface PortalMapProps {
  latitude: number;
  longitude: number;
  speed?: number;
  vehicleId?: number;
  isCritical?: boolean;
  heightClass?: string;
  onLocationSynced?: (lat: number, lng: number) => void;
}

export const PortalMap: React.FC<PortalMapProps> = ({
  latitude,
  longitude,
  speed = 0,
  vehicleId = 1,
  isCritical = false,
  heightClass = 'h-72',
  onLocationSynced,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const osmLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);

  const [satellite, setSatellite] = useState(false);
  const [syncingGps, setSyncingGps] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  const validLat = Number.isFinite(latitude) && latitude !== 0 ? latitude : 19.076;
  const validLng = Number.isFinite(longitude) && longitude !== 0 ? longitude : 72.8777;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [validLat, validLng],
      zoom: 15,
      maxZoom: 21,
      zoomControl: true,
    });

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxNativeZoom: 19,
      maxZoom: 21,
    });
    const sat = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      {
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Hybrid Satellite',
        maxNativeZoom: 20,
        maxZoom: 21,
      }
    );

    osm.addTo(map);

    const icon = L.divIcon({
      className: 'custom-vehicle-marker',
      html: `<div class="vehicle-marker-wrapper">
        <div class="vehicle-radar-ring ${isCritical ? 'critical' : ''}"></div>
        <div class="vehicle-core-dot ${isCritical ? 'critical' : ''}"></div>
      </div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([validLat, validLng], { icon }).addTo(map);
    marker.bindPopup(
      `<div style="font-family:sans-serif;font-size:12px;">
        <strong>Vehicle #${vehicleId}</strong><br/>
        Lat: ${validLat.toFixed(5)}<br/>
        Lng: ${validLng.toFixed(5)}
      </div>`
    );

    mapRef.current = map;
    markerRef.current = marker;
    osmLayerRef.current = osm;
    satLayerRef.current = sat;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([validLat, validLng]);
    markerRef.current.setIcon(
      L.divIcon({
        className: 'custom-vehicle-marker',
        html: `<div class="vehicle-marker-wrapper">
          <div class="vehicle-radar-ring ${isCritical ? 'critical' : ''}"></div>
          <div class="vehicle-core-dot ${isCritical ? 'critical' : ''}"></div>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })
    );
    markerRef.current.setPopupContent(
      `<div style="font-family:sans-serif;font-size:12px;">
        <strong>Vehicle #${vehicleId}</strong><br/>
        Speed: ${speed.toFixed(1)} km/h<br/>
        ${validLat.toFixed(5)}, ${validLng.toFixed(5)}
      </div>`
    );
    mapRef.current.panTo([validLat, validLng], { animate: true, duration: 0.6 });
  }, [validLat, validLng, speed, isCritical, vehicleId]);

  useEffect(() => {
    const map = mapRef.current;
    const osm = osmLayerRef.current;
    const sat = satLayerRef.current;
    if (!map || !osm || !sat) return;

    if (satellite) {
      if (map.hasLayer(osm)) map.removeLayer(osm);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(osm)) osm.addTo(map);
    }
  }, [satellite]);

  const handleRecenter = () => {
    mapRef.current?.setView([validLat, validLng], 15, { animate: true });
  };

  const handleSyncBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsFeedback('Geolocation unavailable in browser');
      return;
    }
    setSyncingGps(true);
    setGpsFeedback(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/sync-location`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude: lat, longitude: lng }),
          });
          if (res.ok) {
            setGpsFeedback('Live GPS synced to backend');
            onLocationSynced?.(lat, lng);
          } else {
            setGpsFeedback('Backend rejected location sync');
          }
        } catch {
          setGpsFeedback('Network error syncing GPS');
        } finally {
          setSyncingGps(false);
          window.setTimeout(() => setGpsFeedback(null), 3500);
        }
      },
      () => {
        setSyncingGps(false);
        setGpsFeedback('Location permission denied');
        window.setTimeout(() => setGpsFeedback(null), 3500);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#b9d3d7] bg-[#cfe0e3]">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />

      {/* Map Overlay Controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSatellite((s) => !s)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#062f3d]/90 hover:bg-[#087d80] text-white text-[11px] font-semibold shadow-md backdrop-blur-sm transition-colors"
        >
          <Layers className="w-3.5 h-3.5" />
          {satellite ? 'Street Map' : 'Satellite'}
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#e2eff0]/95 hover:bg-white text-[#062f3d] border border-[#b9d3d7] text-[11px] font-semibold shadow-md transition-colors"
          title="Recenter on vehicle"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#087d80]" />
          Center
        </button>
        <button
          type="button"
          onClick={handleSyncBrowserGps}
          disabled={syncingGps}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#087d80] hover:bg-[#062f3d] text-white text-[11px] font-semibold shadow-md transition-colors disabled:opacity-60"
        >
          <Navigation className="w-3.5 h-3.5" />
          {syncingGps ? 'Syncing...' : 'Sync My GPS'}
        </button>
      </div>

      {/* Bottom Coordinates Pill */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#062f3d]/90 text-[#e2eff0] text-[11px] font-mono shadow-md backdrop-blur-sm">
        <span>
          {validLat.toFixed(5)}, {validLng.toFixed(5)}
        </span>
        {gpsFeedback && (
          <span className="text-[#5de2e5] font-sans font-semibold border-l border-white/20 pl-2">
            {gpsFeedback}
          </span>
        )}
      </div>
    </div>
  );
};
