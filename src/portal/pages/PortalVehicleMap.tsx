import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authFetch, getVehicleRestUrl } from '../config/api';
import { PortalMap } from '../components/PortalMap';
import { formatISTDateTime } from '../utils/time';

interface LocationLog {
  id: number;
  latitude: number;
  longitude: number;
  speed?: number;
  timestamp: string;
}

export const PortalVehicleMap: React.FC = () => {
  const { activeVehicleId } = useAuth();
  const vehicleId = activeVehicleId;

  const [lat, setLat] = useState(19.076);
  const [lng, setLng] = useState(72.8777);
  const [speed, setSpeed] = useState(0);
  const [isCritical, setIsCritical] = useState(false);
  const [history, setHistory] = useState<LocationLog[]>([]);

  const loadMapData = useCallback(async () => {
    try {
      const base = getVehicleRestUrl(vehicleId);
      const [statusRes, locsRes] = await Promise.all([
        authFetch(`${base}/status`),
        authFetch(`${base}/locations?limit=12`),
      ]);
      if (statusRes.ok) {
        const s = await statusRes.json();
        if (s.latitude) setLat(s.latitude);
        if (s.longitude) setLng(s.longitude);
        setSpeed(s.speed ?? 0);
        setIsCritical(Boolean(s.relay_cutoff || s.safety_state === 'CRITICAL'));
      }
      if (locsRes.ok) {
        const l = await locsRes.json();
        if (Array.isArray(l)) setHistory(l);
      }
    } catch {
      // offline fallback
    }
  }, [vehicleId]);

  useEffect(() => {
    loadMapData();
    const timer = window.setInterval(loadMapData, 5000);
    return () => window.clearInterval(timer);
  }, [loadMapData]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#062f3d] text-white flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#062f3d]">
                Vehicle #{vehicleId} Live GPS Map
              </h2>
              <p className="text-xs text-[#55737c]">
                Switch between Street &amp; Satellite layers or sync live browser coordinates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadMapData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#cfe0e3] hover:bg-[#b9d3d7] text-[#062f3d] text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh GPS
          </button>
        </div>

        <PortalMap
          latitude={lat}
          longitude={lng}
          speed={speed}
          vehicleId={vehicleId}
          isCritical={isCritical}
          heightClass="h-[440px]"
          onLocationSynced={(newLat, newLng) => {
            setLat(newLat);
            setLng(newLng);
            loadMapData();
          }}
        />
      </div>

      {/* Recent Location Breadcrumbs */}
      <div className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md">
        <h3 className="text-sm font-bold text-[#062f3d] mb-3">Recent GPS Waypoints</h3>
        {history.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#55737c]">
            No GPS waypoints logged yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 9).map((loc, idx) => (
              <div
                key={`${loc.timestamp}-${idx}`}
                className="p-3 rounded-xl bg-[#cfe0e3]/70 border border-[#b9d3d7] text-xs flex items-center justify-between"
              >
                <span className="font-mono font-semibold text-[#062f3d]">
                  {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                </span>
                <span className="text-[10px] text-[#55737c]">
                  {formatISTDateTime(loc.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
