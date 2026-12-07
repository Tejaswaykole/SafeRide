import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Activity, AlertTriangle, CheckCircle2, MapPin, ShieldAlert, Thermometer, Wind } from 'lucide-react';
import { useSafeRideSimulation, type SimHistoryPoint, type SimScenario } from '../simulation/SimulationContext';

function buildPolyline(points: SimHistoryPoint[], scenario: SimScenario): string {
  if (points.length === 0) return '';
  return points
    .map((pt, idx) => {
      const x = 10 + (idx / Math.max(1, points.length - 1)) * 280;
      const val =
        scenario === 'critical'
          ? Math.min(98, Math.max(60, pt.alcoholAdc / 12))
          : scenario === 'warning'
            ? Math.min(82, Math.max(35, pt.motionScore))
            : Math.min(40, Math.max(10, pt.motionScore));
      const y = 88 - (val / 100) * 72;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function ConnectedDashboardPanel() {
  const prefersReduced = useReducedMotion();
  const sim = useSafeRideSimulation();
  const [showMapTooltip, setShowMapTooltip] = useState(false);

  const color =
    sim.scenario === 'normal'
      ? '#16865f'
      : sim.scenario === 'warning'
        ? '#a66a12'
        : '#b94343';

  const bgTint =
    sim.scenario === 'normal'
      ? 'rgba(22, 134, 95, 0.12)'
      : sim.scenario === 'warning'
        ? 'rgba(166, 106, 18, 0.14)'
        : 'rgba(185, 67, 67, 0.14)';

  const badgeText =
    sim.scenario === 'normal'
      ? 'SAFE • ALL CLEAR'
      : sim.scenario === 'warning'
        ? 'WARNING • ELEVATED'
        : 'CRITICAL • SAFETY ALERT';

  const polylinePoints = buildPolyline(sim.history, sim.scenario);

  // Route marker position driven by live gpsProgress (0..1)
  const markerX = 12 + sim.gpsProgress * 76;
  const markerY = 78 - sim.gpsProgress * 56 - Math.sin(sim.gpsProgress * Math.PI) * 10;

  return (
    <motion.div
      id="dashboard-preview"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35 }}
      className="w-full max-w-2xl rounded-3xl border border-[#b9d3d7] bg-[#e2eff0]/95 p-5 shadow-sr-elevated backdrop-blur-md sm:p-6"
    >
      {/* Header + Interactive Scenario Switcher */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#b9d3d7] pb-3.5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#087d80]">
              Connected Monitoring • Simulated Live Engine
            </span>
            <span className="rounded bg-[#062f3d] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#6ad0d2]">
              {sim.connectivity}
            </span>
          </div>
          <h3 className="text-base font-extrabold text-[#062f3d] sm:text-lg">
            SafeRide Web Dashboard
          </h3>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#b9d3d7] bg-[#cfe0e3] p-1">
          {(
            [
              { key: 'normal', label: 'Safe' },
              { key: 'warning', label: 'Warning' },
              { key: 'critical', label: 'Critical' },
            ] as const
          ).map((item) => {
            const selected = sim.scenario === item.key;
            return (
              <motion.button
                key={item.key}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => sim.setScenario(item.key, true)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  selected
                    ? 'bg-[#062f3d] text-[#e2eff0]'
                    : 'text-[#55737c] hover:text-[#123744]'
                }`}
              >
                {item.label}
              </motion.button>
            );
          })}
          <button
            type="button"
            onClick={() => sim.setAutoCycle(!sim.autoCycle)}
            className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
              sim.autoCycle
                ? 'bg-[#087d80] text-[#e2eff0]'
                : 'text-[#55737c] hover:text-[#123744]'
            }`}
            title="Toggle automatic scenario cycle"
          >
            AUTO
          </button>
        </div>
      </div>

      {/* Smooth Alert Notification Banner */}
      <AnimatePresence mode="wait">
        <motion.div
          key={sim.scenario}
          initial={prefersReduced ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: 4 }}
          transition={{ duration: 0.22 }}
          className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
          style={{ backgroundColor: bgTint, borderColor: color }}
        >
          <div className="flex items-center gap-2.5">
            {sim.scenario === 'normal' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16865f]" />
            ) : sim.scenario === 'warning' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#a66a12]" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#b94343]" />
            )}
            <div>
              <div className="text-xs font-bold text-[#062f3d]">{sim.alertTitle}</div>
              <div className="text-[11px] text-[#123744]/85">{sim.alertDetail}</div>
            </div>
          </div>
          <span
            className="hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline"
            style={{ color }}
          >
            {badgeText}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Live Changing Telemetry Metrics Grid */}
      <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 350, damping: 24 }}
          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/65 p-3 transition-colors hover:border-[#087d80] hover:shadow-sm"
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#55737c]">
            <Wind className="h-3 w-3 text-[#087d80]" /> Alcohol
          </div>
          <div className="mt-1 font-mono text-base font-extrabold text-[#062f3d]">
            {sim.alcoholAdc} <span className="text-[10px] font-normal text-[#55737c]">ADC</span>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 350, damping: 24 }}
          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/65 p-3 transition-colors hover:border-[#087d80] hover:shadow-sm"
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#55737c]">
            <Activity className="h-3 w-3 text-[#087d80]" /> Motion ({sim.jerkPct}%)
          </div>
          <div className="mt-1 font-mono text-xs font-extrabold text-[#062f3d]">
            {sim.accelG}g / {sim.gyroDps}°/s
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 350, damping: 24 }}
          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/65 p-3 transition-colors hover:border-[#087d80] hover:shadow-sm"
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#55737c]">
            <Thermometer className="h-3 w-3 text-[#087d80]" /> Cabin DHT11
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-[#062f3d]">
            {sim.tempC}°C <span className="text-[11px] font-semibold text-[#55737c]">/ {sim.humidityPct}%</span>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -4, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 350, damping: 24 }}
          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/65 p-3 transition-colors hover:border-[#087d80] hover:shadow-sm"
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#55737c]">
            <MapPin className="h-3 w-3 text-[#087d80]" /> Speed ({sim.speedKmh} km/h)
          </div>
          <div className="mt-1 font-mono text-[10px] font-bold text-[#16865f]">
            {sim.latitude.toFixed(4)}°N, {sim.longitude.toFixed(4)}°E
          </div>
        </motion.div>
      </div>

      {/* Live Rolling Sensor Chart + Interactive Moving GPS Route */}
      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/50 p-3 sm:col-span-7">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#062f3d]">
            <span>Live Telemetry Trend (Simulated)</span>
            <span className="font-mono text-[#55737c]">{sim.history.length} samples</span>
          </div>
          <svg viewBox="0 0 300 96" className="h-24 w-full">
            {[16, 44, 72].map((y) => (
              <line
                key={y}
                x1="8"
                y1={y}
                x2="292"
                y2={y}
                stroke="#b9d3d7"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            ))}
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          </svg>
        </div>

        <div className="rounded-xl border border-[#b9d3d7] bg-[#062f3d] p-3 text-[#e2eff0] sm:col-span-5">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
            <span>GPS Route (Demo)</span>
            <span className="font-mono text-[10px] text-[#6ad0d2]">{sim.speedKmh} km/h</span>
          </div>
          <div className="relative h-24 overflow-hidden rounded-lg border border-[#194c5c] bg-[#093442]">
            <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
              <path
                d="M 12 78 Q 46 66 58 46 T 88 22"
                fill="none"
                stroke="#2b6b7d"
                strokeWidth="3"
                strokeDasharray="3 3"
              />
            </svg>
            <button
              type="button"
              onClick={() => setShowMapTooltip((prev) => !prev)}
              onMouseEnter={() => setShowMapTooltip(true)}
              onMouseLeave={() => setShowMapTooltip(false)}
              aria-label="Inspect simulated vehicle coordinates"
              className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#e2eff0] shadow transition-all duration-500"
              style={{
                left: `${markerX}%`,
                top: `${markerY}%`,
                backgroundColor: color,
              }}
            />
            {showMapTooltip && (
              <div className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-[#062f3d]/95 px-2 py-0.5 font-mono text-[9px] text-[#e2eff0] shadow">
                {sim.latitude.toFixed(4)}°N, {sim.longitude.toFixed(4)}°E
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
