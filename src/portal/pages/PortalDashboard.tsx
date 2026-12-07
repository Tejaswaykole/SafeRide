import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Power,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wine,
  Thermometer,
  Droplets,
  Activity,
  MapPin,
  Cpu,
  Wifi,
  WifiOff,
  RefreshCw,
  UserCheck,
  Car,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authFetch, getVehicleRestUrl, getVehicleWsUrl } from '../config/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { PortalSensorCard, type SensorCardStatus } from '../components/PortalSensorCard';
import { PortalEventCard, type PortalSafetyEvent } from '../components/PortalEventCard';
import { PortalMap } from '../components/PortalMap';
import { PortalCardSkeleton, PortalRowSkeleton } from '../components/PortalSkeletons';

interface VehicleStatus {
  vehicle_id: number;
  name?: string;
  plate_number?: string;
  alcohol_level?: number;
  alcohol_value?: number;
  temperature: number;
  humidity?: number;
  accel_x?: number;
  accel_y?: number;
  accel_z?: number;
  motion_g?: number;
  latitude: number;
  longitude: number;
  speed?: number;
  risk_score?: number;
  current_risk_score?: number;
  status?: string;
  safety_state?: string;
  current_status?: string;
  relay_cutoff?: boolean;
  relay_state?: string;
  engine_on?: boolean;
  engine_state?: string;
  owner_cutoff?: boolean;
  admin_cutoff?: boolean;
  critical_active?: boolean;
  critical_latched?: boolean;
  last_seen?: string;
  last_updated?: string;
}

interface RiskTrendPoint {
  timestamp: string;
  risk_score: number;
  alcohol_value?: number;
  temperature?: number;
  accel_x?: number;
  accel_y?: number;
  accel_z?: number;
}

const DEFAULT_STATUS: VehicleStatus = {
  vehicle_id: 1,
  name: 'SafeRide EV-01',
  plate_number: 'MH-12-SR-2026',
  alcohol_level: 0.01,
  temperature: 26.4,
  humidity: 48,
  motion_g: 1.0,
  latitude: 19.076,
  longitude: 72.8777,
  speed: 0,
  risk_score: 12,
  safety_state: 'SAFE',
  relay_cutoff: false,
  engine_on: true,
};

function buildBezierPath(points: number[], width: number, height: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const y = height - (points[0] / 100) * (height - 16) - 8;
    return `M 0 ${y} L ${width} ${y}`;
  }
  const stepX = width / (points.length - 1);
  const coords = points.map((val, idx) => ({
    x: idx * stepX,
    y: height - (Math.max(0, Math.min(100, val)) / 100) * (height - 20) - 10,
  }));

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const PortalDashboard: React.FC = () => {
  const { isAdmin, activeVehicleId, activeVehicle } = useAuth();
  const vehicleId = activeVehicleId;

  const [status, setStatus] = useState<VehicleStatus>(DEFAULT_STATUS);
  const [events, setEvents] = useState<PortalSafetyEvent[]>([]);
  const [riskTrend, setRiskTrend] = useState<number[]>([12, 15, 14, 18, 13, 11, 12]);
  const [waveform, setWaveform] = useState<number[]>([22, 26, 24, 30, 25, 21, 23, 28, 24, 20, 22, 25]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<'cutoff' | 'reset' | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [secondsSinceSync, setSecondsSinceSync] = useState(0);
  const [hardwareConnected, setHardwareConnected] = useState(false);

  const lastSyncRef = useRef<number>(0);
  const lastSeenRef = useRef<string | undefined>(undefined);
  const { isConnected, lastMessage } = useWebSocket(getVehicleWsUrl(vehicleId));

  const checkHardwareOnline = useCallback((lastSeen?: string) => {
    if (!lastSeen) return false;
    const normalized =
      lastSeen.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(lastSeen) ? lastSeen : `${lastSeen}Z`;
    const ms = new Date(normalized).getTime();
    if (!Number.isFinite(ms)) return false;
    return Date.now() - ms <= 30000;
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const base = getVehicleRestUrl(vehicleId);
      const [statusRes, eventsRes, trendRes] = await Promise.all([
        authFetch(`${base}/status`),
        authFetch(`${base}/events?limit=8`),
        authFetch(`${base}/risk-trend`),
      ]);

      if (statusRes.ok) {
        const sData = await statusRes.json();
        setStatus((prev) => ({ ...prev, ...sData }));
        lastSeenRef.current = sData.last_seen;
        setHardwareConnected(checkHardwareOnline(sData.last_seen));
        lastSyncRef.current = Date.now();
        setSecondsSinceSync(0);
      } else {
        setHardwareConnected(false);
      }
      if (eventsRes.ok) {
        const eData = await eventsRes.json();
        if (Array.isArray(eData)) setEvents(eData);
      }
      if (trendRes.ok) {
        const tData: RiskTrendPoint[] = await trendRes.json();
        if (Array.isArray(tData) && tData.length > 0) {
          setRiskTrend(tData.slice(-20).map((p) => Number(p.risk_score) || 0));
          const latest = tData[tData.length - 1];
          setStatus((prev) => ({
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
    fetchDashboardData();
    const interval = window.setInterval(fetchDashboardData, isConnected ? 6000 : 2500);
    return () => window.clearInterval(interval);
  }, [fetchDashboardData, isConnected]);

  // Live WebSocket updates
  useEffect(() => {
    if (!lastMessage || typeof lastMessage !== 'object') return;
    const msg = lastMessage as Partial<VehicleStatus> & { type?: string; id?: number; reason?: string };

    if (msg.type === 'safety_event' && msg.id) {
      setEvents((prev) => {
        if (prev.some((e) => e.id === msg.id)) return prev;
        const nextEv: PortalSafetyEvent = {
          id: msg.id as number,
          vehicle_id: msg.vehicle_id,
          status: msg.status,
          reason: msg.reason,
          risk_score: msg.risk_score,
          engine_state: msg.engine_state,
          timestamp: new Date().toISOString(),
        };
        return [nextEv, ...prev].slice(0, 20);
      });
      return;
    }

    if (
      msg.type === 'vehicle_status' ||
      msg.status !== undefined ||
      msg.current_risk_score !== undefined ||
      msg.current_status !== undefined ||
      msg.alcohol_value !== undefined ||
      msg.alcohol_level !== undefined ||
      msg.safety_state !== undefined ||
      msg.risk_score !== undefined ||
      msg.engine_state !== undefined
    ) {
      setStatus((prev) => ({
        ...prev,
        ...msg,
        current_status: msg.status ?? msg.current_status ?? msg.safety_state ?? prev.current_status,
        current_risk_score: msg.risk_score ?? msg.current_risk_score ?? prev.current_risk_score,
      }));
      lastSeenRef.current = new Date().toISOString();
      setHardwareConnected(true);
      lastSyncRef.current = Date.now();
      setSecondsSinceSync(0);
      const nextRisk = msg.risk_score ?? msg.current_risk_score;
      if (typeof nextRisk === 'number') {
        setRiskTrend((prev) => [...prev.slice(-19), nextRisk]);
      }
      const alcVal = Number(msg.alcohol_value ?? (msg.alcohol_level ?? 0) * 1000) || 0;
      const waveVal = Math.min(
        95,
        Math.max(10, Math.round(alcVal * 0.08 + (Number(nextRisk) || 10) * 0.7))
      );
      setWaveform((prev) => [...prev.slice(-19), waveVal]);
    }
  }, [lastMessage]);

  // 250ms ticker for live sync countdown & hardware timeout check
  useEffect(() => {
    const ticker = window.setInterval(() => {
      if (lastSyncRef.current > 0) {
        setSecondsSinceSync(Math.floor((Date.now() - lastSyncRef.current) / 1000));
      }
      setHardwareConnected(checkHardwareOnline(lastSeenRef.current));
    }, 500);
    return () => window.clearInterval(ticker);
  }, [checkHardwareOnline]);

  const handleCutoff = async () => {
    setActionLoading('cutoff');
    setActionToast(null);
    try {
      const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/admin-cutoff`, {
        method: 'POST',
      });
      if (res.ok) {
        setActionToast('Engine relay cut off remotely by Owner.');
        await fetchDashboardData();
      } else {
        setActionToast('Failed to send cutoff command.');
      }
    } catch {
      setActionToast('Network error sending cutoff command.');
    } finally {
      setActionLoading(null);
      window.setTimeout(() => setActionToast(null), 4000);
    }
  };

  const handleReset = async () => {
    setActionLoading('reset');
    setActionToast(null);
    try {
      const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/reset`, {
        method: 'POST',
      });
      if (res.ok) {
        setActionToast('System reset & engine relay restored.');
        await fetchDashboardData();
      } else {
        setActionToast('Failed to reset vehicle relay.');
      }
    } catch {
      setActionToast('Network error resetting system.');
    } finally {
      setActionLoading(null);
      window.setTimeout(() => setActionToast(null), 4000);
    }
  };

  const resolvedStatus = (
    status.current_status ||
    status.status ||
    status.safety_state ||
    'SAFE'
  ).toUpperCase();
  const resolvedRisk = status.current_risk_score ?? status.risk_score ?? 0;
  const isOwnerCutoff = Boolean(status.admin_cutoff || status.owner_cutoff);
  const isRelayCut = Boolean(
    status.relay_cutoff ||
      status.relay_state === 'OFF' ||
      status.engine_state === 'OFF' ||
      status.critical_active ||
      status.critical_latched
  );
  const isCritical = isRelayCut || resolvedStatus === 'CRITICAL';
  const isWarning = !isCritical && resolvedStatus === 'WARNING';
  const engineActive = !isRelayCut && status.engine_on !== false && status.engine_state !== 'OFF';

  const rawAlcohol = status.alcohol_value ?? (status.alcohol_level ?? 0) * 1000;
  const alcoholStatus: SensorCardStatus =
    rawAlcohol > 1000 ? 'critical' : rawAlcohol >= 700 ? 'warning' : 'safe';
  const tempVal = status.temperature ?? 26.4;
  const tempStatus: SensorCardStatus =
    tempVal > 45 ? 'critical' : tempVal > 36 ? 'warning' : 'safe';
  const motionG =
    status.motion_g ??
    Number(
      Math.sqrt(
        (status.accel_x ?? 0) ** 2 + (status.accel_y ?? 0) ** 2 + (status.accel_z ?? 9.8) ** 2
      ) / 9.81
    ).toFixed(2);
  const motionNum = Number(motionG) || 1.0;
  const motionStatus: SensorCardStatus =
    motionNum > 2.4 ? 'critical' : motionNum > 1.6 ? 'warning' : 'safe';

  // Event Donut Counts
  const eventCounts = useMemo(() => {
    let safe = 0;
    let warn = 0;
    let crit = 0;
    events.forEach((ev) => {
      const sev = (ev.severity || ev.status || 'safe').toLowerCase();
      if (sev === 'critical') crit += 1;
      else if (sev === 'warning') warn += 1;
      else safe += 1;
    });
    const total = Math.max(1, safe + warn + crit);
    return { safe, warn, crit, total };
  }, [events]);

  const trendPath = useMemo(() => buildBezierPath(riskTrend, 360, 120), [riskTrend]);
  const wavePath = useMemo(() => buildBezierPath(waveform, 360, 110), [waveform]);

  return (
    <div className="space-y-6">
      {/* Critical / Owner Cutoff Banner */}
      <AnimatePresence>
        {(isCritical || actionToast) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`rounded-2xl p-5 sm:p-6 border flex flex-wrap items-center justify-between gap-4 shadow-md ${
              isCritical
                ? 'bg-[#b94343] text-white border-[#922d2d]'
                : 'bg-[#062f3d] text-[#e2eff0] border-[#087d80]'
            }`}
          >
            <div className="flex items-center gap-4">
              <ShieldAlert className="w-7 h-7 shrink-0" />
              <div>
                <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider">
                  {isCritical
                    ? isOwnerCutoff
                      ? 'Owner Remote Ignition Cutoff Active'
                      : 'Critical Safety Lockout Engaged'
                    : 'Command Feedback'}
                </div>
                <div className="text-sm opacity-95 mt-0.5">
                  {actionToast ||
                    'Vehicle relay has been immobilized for driver safety. Owner reset required to resume.'}
                </div>
              </div>
            </div>
            {isAdmin && isCritical && (
              <button
                type="button"
                onClick={handleReset}
                disabled={actionLoading !== null}
                className="px-5 py-3 rounded-xl bg-white text-[#b94343] text-sm font-extrabold hover:bg-[#e2eff0] transition-colors flex items-center gap-2 shadow-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Restore Ignition
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Row: Engine Hero + Vehicle & Owner Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Engine Hero Widget (Dynamic Condition Theme: Safe=Green, Warning=Yellow, Critical=Red) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-7 rounded-3xl text-white p-7 sm:p-8 shadow-xl border flex flex-col justify-between min-h-[260px] transition-colors duration-500 ${
            !hardwareConnected
              ? 'bg-[#062f3d] border-[#123744]'
              : isCritical
              ? 'bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#450a0a] border-[#ef4444]/80'
              : isWarning
              ? 'bg-gradient-to-br from-[#78350f] via-[#b45309] to-[#451a03] border-[#f59e0b]/80'
              : 'bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#022c22] border-[#10b981]/80'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#123744] text-xs font-bold uppercase tracking-[0.14em] text-[#9adfe1]">
                {hardwareConnected ? (
                  <>
                    <Wifi className="w-4 h-4 text-[#16865f]" />
                    Hardware Online · {secondsSinceSync}s ago
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-[#a66a12]" />
                    Hardware Disconnected · {isConnected ? 'WS Ready' : 'Polling'}
                  </>
                )}
              </div>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {activeVehicle?.vehicle_name || status.name || 'SafeRide EV-01'}
              </h2>
              <p className="text-sm text-[#9ec4cb] mt-1.5 font-mono">
                {activeVehicle?.device_id || status.plate_number || 'SAFERIDE-001'} · Vehicle #{vehicleId}
              </p>
            </div>

            <div className="text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8db2b9]">
                Safety State
              </div>
              <div
                className={`mt-2 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm sm:text-base font-extrabold uppercase ${
                  isCritical
                    ? 'bg-[#b94343] text-white'
                    : isWarning
                    ? 'bg-[#a66a12] text-white'
                    : 'bg-[#16865f] text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                {resolvedStatus}
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-[#123744]">
            <div>
              <div className="text-xs font-semibold text-[#8db2b9] uppercase tracking-wider">
                Engine / Relay
              </div>
              <div className="mt-1.5 flex items-center gap-2.5 text-xl sm:text-2xl font-extrabold text-white">
                <Power
                  className={`w-6 h-6 shrink-0 ${
                    !hardwareConnected
                      ? 'text-[#8db2b9]'
                      : engineActive
                      ? 'text-[#16865f]'
                      : 'text-[#b94343]'
                  }`}
                />
                {!hardwareConnected ? '--' : engineActive ? 'IGNITION ON' : 'CUTOFF ACTIVE'}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#8db2b9] uppercase tracking-wider">
                Overall Risk Score
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-4xl sm:text-5xl font-extrabold text-white tabular-nums leading-none">
                  {hardwareConnected ? Math.round(resolvedRisk) : '--'}
                </span>
                {hardwareConnected && <span className="text-sm font-semibold text-[#8db2b9]">/ 100</span>}
              </div>
            </div>

            <div className="flex items-end sm:justify-end">
              <button
                type="button"
                onClick={fetchDashboardData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#123744] hover:bg-[#087d80] text-sm font-bold text-[#e2eff0] transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Sync Now
              </button>
            </div>
          </div>
        </motion.div>

        {/* Vehicle & Owner Controls */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="lg:col-span-5 rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-7 sm:p-8 shadow-md flex flex-col justify-between min-h-[260px]"
        >
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#062f3d] uppercase tracking-wider">
                Vehicle &amp; Owner Controls
              </h3>
              <ShieldCheck className="w-5 h-5 text-[#087d80]" />
            </div>

            <div className="mt-5 space-y-3">
              <div className="p-4 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7] flex items-center justify-between">
                <span className="text-sm font-medium text-[#55737c] flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-[#087d80]" />
                  Owner
                </span>
                <span className="text-sm sm:text-base font-extrabold text-[#062f3d]">
                  Utkarsha Waykole
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7] flex items-center justify-between">
                <span className="text-sm font-medium text-[#55737c] flex items-center gap-2.5">
                  <Car className="w-5 h-5 text-[#087d80]" />
                  Driver
                </span>
                <span className="text-sm sm:text-base font-extrabold text-[#062f3d]">
                  Tejas Waykole
                </span>
              </div>
            </div>
          </div>

          {isAdmin ? (
            <div className="mt-6 grid grid-cols-2 gap-3.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleCutoff}
                disabled={actionLoading !== null || !engineActive}
                className="py-3.5 px-4 rounded-xl bg-[#b94343] hover:bg-[#993333] text-white text-sm font-extrabold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Power className="w-4 h-4" />
                {actionLoading === 'cutoff' ? 'Cutting Off...' : 'Off Relay / Engine'}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleReset}
                disabled={actionLoading !== null}
                className="py-3.5 px-4 rounded-xl bg-[#16865f] hover:bg-[#11694a] text-white text-sm font-extrabold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                {actionLoading === 'reset' ? 'Resetting...' : 'Reset / Turn On'}
              </motion.button>
            </div>
          ) : (
            <div className="mt-6 p-3.5 rounded-xl bg-[#cfe0e3]/60 border border-[#b9d3d7] text-xs text-[#55737c]">
              Remote ignition cutoff and system reset are restricted to the Vehicle Owner.
            </div>
          )}
        </motion.div>
      </div>

      {/* Sensor Cards Grid (6 for Owner, 2 for Driver) */}
      {loading ? (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-3' : ''} gap-4`}>
          {Array.from({ length: isAdmin ? 6 : 2 }).map((_, i) => (
            <PortalCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-3' : ''} gap-4`}>
          {isAdmin && (
            <>
              <PortalSensorCard
                index={0}
                title="MQ-3 Alcohol Sensor"
                value={hardwareConnected ? Math.round(rawAlcohol).toString() : '--'}
                unit={hardwareConnected ? 'ADC' : undefined}
                subtitle={
                  hardwareConnected
                    ? 'Steering integrated breath check'
                    : 'Hardware not connected'
                }
                status={hardwareConnected ? alcoholStatus : 'neutral'}
                icon={<Wine className="w-5 h-5" />}
              />
              <PortalSensorCard
                index={1}
                title="DHT11 Temperature"
                value={hardwareConnected ? tempVal.toFixed(1) : '--'}
                unit={hardwareConnected ? '°C' : undefined}
                subtitle={
                  hardwareConnected ? 'Cabin thermal monitoring' : 'Hardware not connected'
                }
                status={hardwareConnected ? tempStatus : 'neutral'}
                icon={<Thermometer className="w-5 h-5" />}
              />
              <PortalSensorCard
                index={2}
                title="DHT11 Humidity"
                value={hardwareConnected ? String(Math.round(status.humidity ?? 48)) : '--'}
                unit={hardwareConnected ? '%' : undefined}
                subtitle={
                  hardwareConnected ? 'Cabin air moisture' : 'Hardware not connected'
                }
                status={hardwareConnected ? 'safe' : 'neutral'}
                icon={<Droplets className="w-5 h-5" />}
              />
              <PortalSensorCard
                index={3}
                title="MPU6050 Motion"
                value={hardwareConnected ? motionNum.toFixed(2) : '--'}
                unit={hardwareConnected ? 'G' : undefined}
                subtitle={
                  hardwareConnected
                    ? 'Impact & tilt accelerometer'
                    : 'Hardware not connected'
                }
                status={hardwareConnected ? motionStatus : 'neutral'}
                icon={<Activity className="w-5 h-5" />}
              />
            </>
          )}
          <PortalSensorCard
            index={4}
            title="NEO-6M GPS Status"
            value={hardwareConnected ? `${(status.speed ?? 0).toFixed(0)}` : '--'}
            unit={hardwareConnected ? 'km/h' : undefined}
            subtitle={
              hardwareConnected
                ? `${status.latitude.toFixed(4)}, ${status.longitude.toFixed(4)}`
                : 'Hardware not connected'
            }
            status="neutral"
            icon={<MapPin className="w-5 h-5" />}
          />
          <PortalSensorCard
            index={5}
            title="Engine / Relay State"
            value={!hardwareConnected ? '--' : engineActive ? 'ACTIVE' : 'LOCKED'}
            subtitle={
              !hardwareConnected
                ? 'Hardware not connected'
                : engineActive
                ? 'Ignition relay closed'
                : 'Cutoff relay engaged'
            }
            status={!hardwareConnected ? 'neutral' : engineActive ? 'safe' : 'critical'}
            icon={<Cpu className="w-5 h-5" />}
          />
        </div>
      )}

      {/* Map + Risk Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#062f3d]">Live Vehicle Position</h3>
              <p className="text-[11px] text-[#55737c]">
                Real-time GPS coordinates with browser sync
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#087d80] font-semibold">
              {status.latitude.toFixed(4)}, {status.longitude.toFixed(4)}
            </span>
          </div>
          <PortalMap
            latitude={status.latitude}
            longitude={status.longitude}
            speed={status.speed ?? 0}
            vehicleId={vehicleId}
            isCritical={isCritical}
            heightClass="h-72"
            onLocationSynced={(lat, lng) =>
              setStatus((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
          />
        </div>

        {/* Risk Score Trend SVG */}
        <div className="lg:col-span-5 rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#062f3d]">Risk Score Trend</h3>
              <span className="text-xs font-bold text-[#087d80] tabular-nums">
                Current: {Math.round(resolvedRisk)}
              </span>
            </div>
            <p className="text-[11px] text-[#55737c] mt-0.5">
              Rolling risk index across recent telemetry frames
            </p>
          </div>

          <div className="my-4 rounded-2xl bg-[#cfe0e3]/70 border border-[#b9d3d7] p-3">
            <svg viewBox="0 0 360 120" className="w-full h-36 overflow-visible">
              <defs>
                <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#087d80" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#087d80" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <line x1="0" y1="30" x2="360" y2="30" stroke="#b9d3d7" strokeDasharray="3 3" />
              <line x1="0" y1="60" x2="360" y2="60" stroke="#b9d3d7" strokeDasharray="3 3" />
              <line x1="0" y1="90" x2="360" y2="90" stroke="#b9d3d7" strokeDasharray="3 3" />
              {trendPath && (
                <>
                  <path
                    d={`${trendPath} L 360 120 L 0 120 Z`}
                    fill="url(#riskFill)"
                  />
                  <path
                    d={trendPath}
                    fill="none"
                    stroke={isCritical ? '#b94343' : '#087d80'}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </>
              )}
            </svg>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#55737c]">
            <span>0 = Safe Baseline</span>
            <span>100 = Critical Lockout</span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Owner Waveform + Events Donut + Recent Safety Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {isAdmin && (
          <div className="lg:col-span-4 rounded-3xl bg-[#062f3d] text-[#e2eff0] border border-[#123744] p-5 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Live Telemetry Waveform</h3>
                <span className="w-2 h-2 rounded-full bg-[#5de2e5] animate-ping" />
              </div>
              <p className="text-[11px] text-[#8db2b9] mt-0.5">
                ESP32 composite sensor signal
              </p>
            </div>

            <div className="my-4 rounded-2xl bg-[#123744]/60 border border-[#1d4d5e] p-3">
              <svg viewBox="0 0 360 110" className="w-full h-28">
                <path
                  d={wavePath}
                  fill="none"
                  stroke="#5de2e5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="text-[11px] text-[#9ec4cb] flex items-center justify-between">
              <span>Sample Rate: 1 Hz</span>
              <span>Channel: MQ-3 + MPU</span>
            </div>
          </div>
        )}

        {/* Events Donut */}
        <div
          className={`${
            isAdmin ? 'lg:col-span-3' : 'lg:col-span-4'
          } rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md flex flex-col justify-between`}
        >
          <div>
            <h3 className="text-sm font-bold text-[#062f3d]">Events Overview</h3>
            <p className="text-[11px] text-[#55737c]">Severity distribution</p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#cfe0e3"
                  strokeWidth="3.8"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#16865f"
                  strokeWidth="3.8"
                  strokeDasharray={`${(eventCounts.safe / eventCounts.total) * 100} 100`}
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#a66a12"
                  strokeWidth="3.8"
                  strokeDasharray={`${(eventCounts.warn / eventCounts.total) * 100} 100`}
                  strokeDashoffset={-((eventCounts.safe / eventCounts.total) * 100)}
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#b94343"
                  strokeWidth="3.8"
                  strokeDasharray={`${(eventCounts.crit / eventCounts.total) * 100} 100`}
                  strokeDashoffset={
                    -(((eventCounts.safe + eventCounts.warn) / eventCounts.total) * 100)
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-[#062f3d]">{events.length}</span>
                <span className="text-[10px] uppercase tracking-wider text-[#55737c]">
                  Events
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-semibold">
            <div className="p-1.5 rounded-lg bg-[#16865f]/10 text-[#16865f]">
              Safe: {eventCounts.safe}
            </div>
            <div className="p-1.5 rounded-lg bg-[#a66a12]/10 text-[#a66a12]">
              Warn: {eventCounts.warn}
            </div>
            <div className="p-1.5 rounded-lg bg-[#b94343]/10 text-[#b94343]">
              Crit: {eventCounts.crit}
            </div>
          </div>
        </div>

        {/* Recent Safety Events */}
        <div
          className={`${
            isAdmin ? 'lg:col-span-5' : 'lg:col-span-8'
          } rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md`}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#062f3d]">Recent Safety Events</h3>
              <p className="text-[11px] text-[#55737c]">Latest alerts from backend</p>
            </div>
          </div>

          {loading ? (
            <PortalRowSkeleton rows={4} />
          ) : events.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#55737c]">
              No safety events logged yet. All sensors operating normally.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {events.slice(0, 5).map((ev, idx) => (
                <PortalEventCard key={ev.id} event={ev} index={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
