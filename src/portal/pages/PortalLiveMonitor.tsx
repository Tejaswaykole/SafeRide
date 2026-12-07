import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  Droplets,
  Power,
  RefreshCw,
  Thermometer,
  Wifi,
  WifiOff,
  Wine,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authFetch, getVehicleRestUrl, getVehicleWsUrl } from '../config/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { PortalSensorCard } from '../components/PortalSensorCard';
import { PortalCardSkeleton } from '../components/PortalSkeletons';

interface LiveTelemetry {
  alcohol_level?: number;
  alcohol_value?: number;
  temperature: number;
  humidity?: number;
  accel_x: number;
  accel_y: number;
  accel_z: number;
  risk_score?: number;
  current_risk_score?: number;
  safety_state?: string;
  current_status?: string;
  relay_cutoff?: boolean;
  relay_state?: string;
  engine_state?: string;
}

const INITIAL: LiveTelemetry = {
  alcohol_value: 175,
  temperature: 26.0,
  humidity: 48,
  accel_x: 0.02,
  accel_y: -0.01,
  accel_z: 9.81,
  risk_score: 10,
  safety_state: 'SAFE',
  relay_cutoff: false,
};

export const PortalLiveMonitor: React.FC = () => {
  const { activeVehicleId } = useAuth();
  const vehicleId = activeVehicleId;
  const { isConnected, lastMessage, reconnect } = useWebSocket(getVehicleWsUrl(vehicleId));

  const [data, setData] = useState<LiveTelemetry>(INITIAL);
  const [loading, setLoading] = useState(true);
  const [packets, setPackets] = useState(0);
  const [hardwareConnected, setHardwareConnected] = useState(false);

  const checkHardwareOnline = useCallback((lastSeen?: string) => {
    if (!lastSeen) return false;
    const normalized =
      lastSeen.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(lastSeen) ? lastSeen : `${lastSeen}Z`;
    const ms = new Date(normalized).getTime();
    return Number.isFinite(ms) && Date.now() - ms <= 30000;
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const base = getVehicleRestUrl(vehicleId);
      const [res, trendRes] = await Promise.all([
        authFetch(`${base}/status`),
        authFetch(`${base}/risk-trend`),
      ]);
      if (res.ok) {
        const json = await res.json();
        setData((prev) => ({ ...prev, ...json }));
        setHardwareConnected(checkHardwareOnline(json.last_seen));
      } else {
        setHardwareConnected(false);
      }
      if (trendRes.ok) {
        const trend = await trendRes.json();
        if (Array.isArray(trend) && trend.length > 0) {
          const latest = trend[trend.length - 1];
          setData((prev) => ({
            ...prev,
            alcohol_value: latest.alcohol_value ?? prev.alcohol_value,
            temperature: latest.temperature ?? prev.temperature,
            accel_x: latest.accel_x ?? prev.accel_x,
            accel_y: latest.accel_y ?? prev.accel_y,
            accel_z: latest.accel_z ?? prev.accel_z,
          }));
        }
      }
    } catch {
      setHardwareConnected(false);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, checkHardwareOnline]);

  useEffect(() => {
    loadStatus();
    const timer = window.setInterval(loadStatus, 3000);
    return () => window.clearInterval(timer);
  }, [loadStatus]);

  useEffect(() => {
    if (!lastMessage || typeof lastMessage !== 'object') return;
    setData((prev) => ({ ...prev, ...(lastMessage as Partial<LiveTelemetry>) }));
    setHardwareConnected(true);
    setPackets((p) => p + 1);
  }, [lastMessage]);

  return (
    <div className="space-y-6">
      {/* Stream Status Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-[#062f3d] text-[#e2eff0] p-6 border border-[#123744] shadow-lg flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#087d80] flex items-center justify-center">
            {isConnected ? <Wifi className="w-5 h-5 text-white" /> : <WifiOff className="w-5 h-5 text-white" />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              ESP32 Hardware Stream · Vehicle #{vehicleId}
            </h2>
            <p className="text-xs text-[#9ec4cb]">
              {isConnected
                ? `Connected via WebSocket · ${packets} live packets received`
                : 'WebSocket reconnecting · HTTP polling active (3s)'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={reconnect}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#123744] hover:bg-[#087d80] text-xs font-semibold text-white transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reconnect Stream
        </button>
      </motion.div>

      {/* Live Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <PortalCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(() => {
            const alc = data.alcohol_value ?? (data.alcohol_level ?? 0) * 1000;
            const risk = data.current_risk_score ?? data.risk_score ?? 0;
            const isCut = Boolean(
              data.relay_cutoff || data.relay_state === 'OFF' || data.engine_state === 'OFF'
            );
            return (
              <>
                <PortalSensorCard
                  index={0}
                  title="MQ-3 Alcohol Concentration"
                  value={hardwareConnected ? Math.round(alc).toString() : '--'}
                  unit={hardwareConnected ? 'ADC' : undefined}
                  subtitle={hardwareConnected ? 'Live telemetry' : 'Hardware not connected'}
                  status={
                    !hardwareConnected
                      ? 'neutral'
                      : alc > 1000
                      ? 'critical'
                      : alc >= 700
                      ? 'warning'
                      : 'safe'
                  }
                  icon={<Wine className="w-5 h-5" />}
                />
                <PortalSensorCard
                  index={1}
                  title="DHT11 Temperature"
                  value={hardwareConnected ? (data.temperature ?? 26).toFixed(1) : '--'}
                  unit={hardwareConnected ? '°C' : undefined}
                  subtitle={hardwareConnected ? 'Live telemetry' : 'Hardware not connected'}
                  status={
                    !hardwareConnected
                      ? 'neutral'
                      : (data.temperature ?? 26) > 45
                      ? 'critical'
                      : 'safe'
                  }
                  icon={<Thermometer className="w-5 h-5" />}
                />
                <PortalSensorCard
                  index={2}
                  title="DHT11 Humidity"
                  value={hardwareConnected ? String(Math.round(data.humidity ?? 48)) : '--'}
                  unit={hardwareConnected ? '%' : undefined}
                  subtitle={hardwareConnected ? 'Live telemetry' : 'Hardware not connected'}
                  status={hardwareConnected ? 'safe' : 'neutral'}
                  icon={<Droplets className="w-5 h-5" />}
                />
                <PortalSensorCard
                  index={3}
                  title="MPU6050 Axis (X / Y / Z)"
                  value={
                    hardwareConnected
                      ? `${(data.accel_x ?? 0).toFixed(2)}, ${(data.accel_y ?? 0).toFixed(2)}`
                      : '--'
                  }
                  unit={hardwareConnected ? `Z:${(data.accel_z ?? 9.8).toFixed(1)}` : undefined}
                  subtitle={
                    hardwareConnected ? 'Raw accelerometer m/s²' : 'Hardware not connected'
                  }
                  status="neutral"
                  icon={<Activity className="w-5 h-5" />}
                />
                <PortalSensorCard
                  index={4}
                  title="Composite Risk Index"
                  value={hardwareConnected ? String(Math.round(risk)) : '--'}
                  unit={hardwareConnected ? '/ 100' : undefined}
                  subtitle={hardwareConnected ? 'Live telemetry' : 'Hardware not connected'}
                  status={
                    !hardwareConnected
                      ? 'neutral'
                      : risk >= 70
                      ? 'critical'
                      : risk >= 40
                      ? 'warning'
                      : 'safe'
                  }
                  icon={<Cpu className="w-5 h-5" />}
                />
                <PortalSensorCard
                  index={5}
                  title="Ignition Relay Output"
                  value={!hardwareConnected ? '--' : isCut ? 'OPEN (CUT)' : 'CLOSED (ON)'}
                  subtitle={hardwareConnected ? 'Live telemetry' : 'Hardware not connected'}
                  status={!hardwareConnected ? 'neutral' : isCut ? 'critical' : 'safe'}
                  icon={<Power className="w-5 h-5" />}
                />
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
