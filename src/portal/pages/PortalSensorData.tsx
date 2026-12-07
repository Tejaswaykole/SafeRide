import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Download, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authFetch, getVehicleRestUrl } from '../config/api';
import { formatISTDateTime } from '../utils/time';
import { PortalRowSkeleton } from '../components/PortalSkeletons';

interface SensorReading {
  id: number;
  alcohol_value?: number;
  alcohol_level?: number;
  temperature?: number;
  humidity?: number;
  accel_x?: number;
  accel_y?: number;
  accel_z?: number;
  risk_score?: number;
  safety_state?: string;
  timestamp: string;
}

export const PortalSensorData: React.FC = () => {
  const { activeVehicleId } = useAuth();
  const vehicleId = activeVehicleId;

  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/sensor-readings?limit=40`);
      if (res.ok) {
        const json = await res.json();
        setReadings(Array.isArray(json) ? json : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const exportCsv = () => {
    if (readings.length === 0) return;
    const headers = ['id', 'timestamp', 'alcohol_value', 'temperature', 'accel_x', 'accel_y', 'accel_z'];
    const rows = readings.map((r) =>
      [
        r.id,
        r.timestamp,
        r.alcohol_value ?? r.alcohol_level ?? 0,
        r.temperature ?? 0,
        r.accel_x ?? 0,
        r.accel_y ?? 0,
        r.accel_z ?? 0,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saferide-vehicle-${vehicleId}-sensors.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#062f3d] text-white flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#062f3d]">Historical Sensor Telemetry</h2>
            <p className="text-xs text-[#55737c]">
              Owner-only raw database logs from ESP32 sensors
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadReadings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#cfe0e3] hover:bg-[#b9d3d7] text-[#062f3d] text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={readings.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#087d80] hover:bg-[#062f3d] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md overflow-hidden"
      >
        {loading ? (
          <PortalRowSkeleton rows={6} />
        ) : readings.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#55737c]">
            No sensor readings found in database.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#b9d3d7] text-[11px] uppercase tracking-wider text-[#55737c]">
                  <th className="py-3 px-3">Time (IST)</th>
                  <th className="py-3 px-3">Alcohol (ADC)</th>
                  <th className="py-3 px-3">Temp (°C)</th>
                  <th className="py-3 px-3">Accel X</th>
                  <th className="py-3 px-3">Accel Y</th>
                  <th className="py-3 px-3">Accel Z</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#b9d3d7]/50">
                {readings.map((row) => (
                  <tr key={row.id} className="hover:bg-[#cfe0e3]/50 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-[#123744]">
                      {formatISTDateTime(row.timestamp)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold tabular-nums">
                      {Math.round(row.alcohol_value ?? row.alcohol_level ?? 0)}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {(row.temperature ?? 0).toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{(row.accel_x ?? 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 tabular-nums">{(row.accel_y ?? 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 tabular-nums">{(row.accel_z ?? 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
};
