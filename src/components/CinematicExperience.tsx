import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Cpu, Monitor, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  ASSEMBLY_PHASES,
  SAFERIDE_SENSORS,
  type SensorComponentSpec,
} from '../data/experienceStages';
import { FEATURE_FLAGS } from '../config/features';
import { hasWebGLSupport, SceneLoadingOverlay } from './LoadingScreen';
import { ConnectedTimelineOverlay } from './ConnectedTimelineOverlay';
import { ConnectedDashboardPanel } from './ConnectedDashboardPanel';
import { ConnectedPipelineBar } from './ConnectedPipelineBar';
import { useSafeRideSimulation } from '../simulation/SimulationContext';

const LazySafeRideVehicle3D = lazy(() =>
  import('./SafeRideVehicle3D').then((m) => ({ default: m.SafeRideVehicle3D })),
);

function SensorHardwareIcon({ id }: { id: SensorComponentSpec['id'] }) {
  switch (id) {
    case 'mq3':
      return (
        <img
          src="/images/mq3-sensor.png"
          alt="MQ-3 Alcohol Sensor"
          className="h-10 w-10 shrink-0 rounded-xl border border-[#b9d3d7] bg-white object-contain p-0.5 shadow-sm"
        />
      );
    case 'mpu6050':
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
          <rect x="5" y="7" width="26" height="22" rx="3" fill="#155da0" stroke="#062f3d" strokeWidth="1.5" />
          <rect x="13" y="13" width="10" height="10" rx="1.5" fill="#121e24" />
          <circle cx="15.5" cy="15.5" r="1" fill="#6ad0d2" />
          {[9, 14, 19, 24].map((x) => (
            <circle key={x} cx={x} cy="25.5" r="1.3" fill="#e2c268" />
          ))}
        </svg>
      );
    case 'dht11':
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
          <rect x="8" y="5" width="20" height="22" rx="2.5" fill="#2393c7" stroke="#062f3d" strokeWidth="1.5" />
          <g fill="#0b3e54">
            <rect x="11" y="8" width="4" height="4" rx="0.5" />
            <rect x="16" y="8" width="4" height="4" rx="0.5" />
            <rect x="21" y="8" width="4" height="4" rx="0.5" />
            <rect x="11" y="13" width="4" height="4" rx="0.5" />
            <rect x="16" y="13" width="4" height="4" rx="0.5" />
            <rect x="21" y="13" width="4" height="4" rx="0.5" />
            <rect x="11" y="18" width="4" height="4" rx="0.5" />
            <rect x="16" y="18" width="4" height="4" rx="0.5" />
            <rect x="21" y="18" width="4" height="4" rx="0.5" />
          </g>
          <line x1="13" y1="27" x2="13" y2="33" stroke="#9eb5bc" strokeWidth="2" />
          <line x1="18" y1="27" x2="18" y2="33" stroke="#9eb5bc" strokeWidth="2" />
          <line x1="23" y1="27" x2="23" y2="33" stroke="#9eb5bc" strokeWidth="2" />
        </svg>
      );
    case 'neo6m':
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
          <rect x="5" y="6" width="26" height="24" rx="3" fill="#155da0" stroke="#062f3d" strokeWidth="1.5" />
          <rect x="9" y="10" width="18" height="16" rx="2" fill="#d9cfb8" stroke="#8d8471" strokeWidth="1" />
          <circle cx="18" cy="18" r="2.2" fill="#9eb5bc" />
        </svg>
      );
    case 'esp32':
    default:
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#062f3d] text-[#4ad0d2]">
          <Cpu className="h-5 w-5" />
        </div>
      );
  }
}

function getStageKey(p: number): string {
  if (p < 0.52) {
    const idx = ASSEMBLY_PHASES.findIndex((ph) => p >= ph.range[0] && p < ph.range[1]);
    return `asm-${idx === -1 ? ASSEMBLY_PHASES.length - 1 : idx}`;
  }
  if (p < 0.83) {
    const idx = SAFERIDE_SENSORS.findIndex(
      (s) => p >= s.scrollRange[0] && p < s.scrollRange[1],
    );
    return `sensor-${idx === -1 ? 0 : idx}`;
  }
  if (p < 0.915) return 'timeline';
  return 'dashboard';
}

export function CinematicExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = Boolean(useReducedMotion());
  const sim = useSafeRideSimulation();
  const [webglReady] = useState(() => hasWebGLSupport());
  const [isMobile, setIsMobile] = useState(false);
  const [infotainmentEnabled, setInfotainmentEnabled] = useState<boolean>(
    FEATURE_FLAGS.ENABLE_INFOTAINMENT_DEMO,
  );
  const [stageKey, setStageKey] = useState('asm-0');
  const [timelineProgress, setTimelineProgress] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [tourPct, setTourPct] = useState(0);

  useEffect(() => {
    const onStartTour = () => setAutoPlaying(true);
    window.addEventListener('saferide:start-tour', onStartTour);
    return () => window.removeEventListener('saferide:start-tour', onStartTour);
  }, []);

  useEffect(() => {
    if (!autoPlaying || !containerRef.current) return;

    const el = containerRef.current;
    const startY = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64);
    const endY = Math.max(startY + 1, startY + el.offsetHeight - window.innerHeight + 64);
    const currentY = window.scrollY;
    const fromY = currentY >= startY && currentY < endY - 24 ? currentY : startY;
    const totalSpan = Math.max(1, endY - startY);
    const remainingRatio = Math.max(0.05, (endY - fromY) / totalSpan);
    const durationMs = remainingRatio * 26000;

    if (fromY === startY && currentY < startY) {
      window.scrollTo({ top: startY, behavior: 'instant' as ScrollBehavior });
    }

    let rafId = 0;
    const startedAt = performance.now();

    const stopTour = () => setAutoPlaying(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Space', ' '].includes(e.key)) {
        stopTour();
      }
    };

    window.addEventListener('wheel', stopTour, { passive: true });
    window.addEventListener('touchstart', stopTour, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startedAt);
      const t = Math.min(1, elapsed / durationMs);
      const nextY = fromY + (endY - fromY) * t;
      window.scrollTo({ top: nextY, behavior: 'instant' as ScrollBehavior });
      setTourPct(Math.round(((nextY - startY) / totalSpan) * 100));

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setAutoPlaying(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', stopTour);
      window.removeEventListener('touchstart', stopTour);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [autoPlaying]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useEffect(() => {
    if (prefersReduced) return;
    return scrollYProgress.on('change', (v) => {
      const nextKey = getStageKey(v);
      setStageKey((prev) => (prev === nextKey ? prev : nextKey));
      if (nextKey.startsWith('sensor-')) {
        const idx = Number(nextKey.split('-')[1]);
        const spec = SAFERIDE_SENSORS[idx];
        if (spec) sim.setActiveSensorId(spec.id);
      }
      if (v >= 0.82 && v <= 0.93) {
        setTimelineProgress(Math.round(v * 100) / 100);
      }
    });
  }, [scrollYProgress, prefersReduced, sim]);

  const effectiveKey = prefersReduced ? 'dashboard' : stageKey;
  const effectiveTimelineProgress = prefersReduced ? 0.93 : timelineProgress;
  const roadScaleX = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  const isAssembly = effectiveKey.startsWith('asm-');
  const isSensor = effectiveKey.startsWith('sensor-');
  const isTimeline = effectiveKey === 'timeline';
  const isDashboard = effectiveKey === 'dashboard';

  const activeAssemblyPhase = isAssembly
    ? ASSEMBLY_PHASES[Number(effectiveKey.split('-')[1])] ?? ASSEMBLY_PHASES[0]
    : ASSEMBLY_PHASES[0];

  const activeSensor = isSensor
    ? SAFERIDE_SENSORS[Number(effectiveKey.split('-')[1])] ?? SAFERIDE_SENSORS[0]
    : SAFERIDE_SENSORS[0];

  const liveSensorReading =
    activeSensor.id === 'mq3'
      ? `${sim.alcoholAdc} ADC`
      : activeSensor.id === 'mpu6050'
        ? `${sim.accelG}g / ${sim.gyroDps}°/s`
        : activeSensor.id === 'dht11'
          ? `${sim.tempC}°C / ${sim.humidityPct}%`
          : activeSensor.id === 'neo6m'
            ? `${sim.latitude.toFixed(4)}°N, ${sim.longitude.toFixed(4)}°E`
            : `${sim.jerkPct}% Jerk • ${sim.connectivity}`;

  return (
    <section
      id="experience-3d"
      ref={containerRef}
      className="relative min-h-[540vh] md:min-h-[760vh]"
      aria-label="SafeRide interactive 3D scroll experience"
    >
      <div id="how-it-works" className="pointer-events-none absolute top-[83%] h-1 w-full" />

      <div className="sticky top-16 flex min-h-[calc(100vh-4rem)] w-full flex-col justify-between py-4 sm:py-6">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Top Stage Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#b9d3d7] bg-[#e2eff0] px-3.5 py-1.5 text-xs font-semibold text-[#123744] shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#087d80]" />
              <span>
                {isAssembly
                  ? `3D Vehicle Assembly • Step ${activeAssemblyPhase.id} of 06`
                  : isSensor
                    ? `Sensor Integration • ${activeSensor.name}`
                    : isTimeline
                      ? 'Connected Data Journey'
                      : 'Connected Monitoring Preview'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!prefersReduced && (
                <button
                  type="button"
                  onClick={() => setAutoPlaying((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-all ${
                    autoPlaying
                      ? 'border-[#087d80] bg-[#087d80] text-white'
                      : 'border-[#062f3d] bg-[#062f3d] text-[#e2eff0] hover:border-[#087d80] hover:bg-[#087d80]'
                  }`}
                >
                  {autoPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause 3D Tour ({tourPct}%)</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Auto-Play 3D Experience</span>
                    </>
                  )}
                </button>
              )}

              {!prefersReduced && !autoPlaying && tourPct > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    if (containerRef.current) {
                      const top = containerRef.current.getBoundingClientRect().top + window.scrollY;
                      window.scrollTo({ top, behavior: 'auto' });
                    }
                    setTourPct(0);
                    setAutoPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#b9d3d7] bg-[#e2eff0] px-3 py-1.5 text-xs font-semibold text-[#123744] shadow-sm hover:border-[#087d80] hover:text-[#087d80]"
                  title="Restart 3D Tour from beginning"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </button>
              )}

              {FEATURE_FLAGS.ENABLE_INFOTAINMENT_DEMO && (
                <button
                  type="button"
                  onClick={() => setInfotainmentEnabled((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#b9d3d7] bg-[#e2eff0] px-3.5 py-1.5 text-xs font-semibold text-[#123744] shadow-sm transition-colors hover:border-[#087d80] hover:text-[#087d80]"
                >
                  <Monitor className="h-3.5 w-3.5 text-[#087d80]" />
                  <span>
                    Infotainment Concept: {infotainmentEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Dedicated Docked Layout */}
          <div className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            {/* 3D Vehicle Stage */}
            <div className="relative min-h-[340px] overflow-hidden rounded-3xl border border-[#b9d3d7] bg-gradient-to-b from-[#d8e8ea] via-[#cfe0e3] to-[#bfd4d8] shadow-sr-elevated sm:min-h-[440px] lg:col-span-7 lg:min-h-[520px]">
              {webglReady ? (
                <Suspense fallback={<SceneLoadingOverlay />}>
                  <LazySafeRideVehicle3D
                    scrollProgress={scrollYProgress}
                    reducedMotion={prefersReduced}
                    infotainmentEnabled={infotainmentEnabled}
                    isMobile={isMobile}
                    speedKmh={sim.speedKmh}
                    activeSensorId={sim.activeSensorId}
                    onSelectSensor={(sensor) => {
                      sim.setActiveSensorId(sensor.id);
                      sim.scrollToExperienceFraction(
                        (sensor.scrollRange[0] + sensor.scrollRange[1]) / 2,
                      );
                    }}
                  />
                  <SceneLoadingOverlay />
                </Suspense>
              ) : (
                <div className="flex h-full w-full items-center justify-center p-6">
                  <div className="max-w-sm rounded-2xl border border-[#b9d3d7] bg-[#e2eff0] p-6 text-center">
                    <ShieldCheck className="mx-auto h-8 w-8 text-[#087d80]" />
                    <h2 className="mt-3 text-base font-bold text-[#062f3d]">
                      WebGL 3D View Unavailable
                    </h2>
                    <p className="mt-1.5 text-xs text-[#55737c]">
                      Continue scrolling to inspect the SafeRide architecture in the docked panel.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Dedicated Docked Inspector Column with Smooth Staggered Arrivals */}
            <div className="flex flex-col justify-center lg:col-span-5">
              <AnimatePresence mode="popLayout" initial={false}>
                {isAssembly && (
                  <motion.div
                    key="panel-assembly"
                    initial={{ opacity: 0, x: 24, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                    className="flex h-full flex-col justify-between rounded-3xl border border-[#b9d3d7] bg-[#e2eff0] p-6 shadow-sr-card"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#087d80]">
                        Exploded 3D Assembly • Stage {activeAssemblyPhase.id}
                      </span>
                      <motion.div
                        key={activeAssemblyPhase.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24 }}
                      >
                        <h2 className="mt-2 text-2xl font-extrabold text-[#062f3d]">
                          {activeAssemblyPhase.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#123744]">
                          {activeAssemblyPhase.subtitle}
                        </p>
                      </motion.div>

                      <div className="mt-5 space-y-2">
                        {ASSEMBLY_PHASES.map((ph) => {
                          const active = ph.id === activeAssemblyPhase.id;
                          const done = Number(ph.id) < Number(activeAssemblyPhase.id);
                          return (
                            <motion.button
                              key={ph.id}
                              type="button"
                              onClick={() =>
                                sim.scrollToExperienceFraction((ph.range[0] + ph.range[1]) / 2)
                              }
                              whileHover={{ x: 4 }}
                              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                                active
                                  ? 'border-[#087d80] bg-[#062f3d] text-[#e2eff0] shadow-sm'
                                  : done
                                    ? 'border-[#b9d3d7] bg-[#cfe0e3]/60 text-[#123744] hover:border-[#087d80]/60'
                                    : 'border-transparent text-[#55737c] hover:bg-[#cfe0e3]/35'
                              }`}
                            >
                              <span>
                                <span className="mr-2 font-mono opacity-80">{ph.id}</span>
                                {ph.title}
                              </span>
                              {done && <span className="text-[10px] text-[#16865f]">Aligned</span>}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[#b9d3d7] pt-3 text-xs text-[#55737c]">
                      Click any stage above or keep scrolling to enter the cockpit.
                    </div>
                  </motion.div>
                )}

                {isSensor && (
                  <motion.div
                    key={`panel-sensor-${activeSensor.id}`}
                    initial={{ opacity: 0, x: 24, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                    className="flex h-full flex-col justify-between gap-3 rounded-3xl border border-[#b9d3d7] bg-[#e2eff0] p-5 shadow-sr-card sm:p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#087d80]">
                          Proposed Integration
                        </span>
                        <span className="rounded-md border border-[#b9d3d7] bg-[#cfe0e3] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#062f3d]">
                          Live Demo: {liveSensorReading}
                        </span>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: 0.04 }}
                        className="mt-2.5 flex items-center gap-3.5"
                      >
                        <SensorHardwareIcon id={activeSensor.id} />
                        <div>
                          <h2 className="text-lg font-extrabold text-[#062f3d] sm:text-xl">
                            {activeSensor.name}
                          </h2>
                          <span className="text-[11px] font-medium text-[#55737c]">
                            Conceptual vehicle placement • Click any sensor pill or 3D hotspot
                          </span>
                        </div>
                      </motion.div>

                      <dl className="mt-3 space-y-2 text-xs">
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, delay: 0.08 }}
                          whileHover={{ y: -2 }}
                          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/50 p-2.5 transition-colors hover:border-[#087d80]"
                        >
                          <dt className="text-[10px] font-bold uppercase tracking-wider text-[#55737c]">
                            Intended Position
                          </dt>
                          <dd className="mt-0.5 font-medium text-[#123744]">
                            {activeSensor.intendedPosition}
                          </dd>
                        </motion.div>
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, delay: 0.13 }}
                          whileHover={{ y: -2 }}
                          className="rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/50 p-2.5 transition-colors hover:border-[#087d80]"
                        >
                          <dt className="text-[10px] font-bold uppercase tracking-wider text-[#55737c]">
                            SafeRide Role
                          </dt>
                          <dd className="mt-0.5 text-[#123744]">{activeSensor.saferideRole}</dd>
                        </motion.div>
                      </dl>
                    </div>

                    {/* Live Animated Sensor -> Chip -> Backend -> Dashboard Pipeline */}
                    <ConnectedPipelineBar activeSensorId={activeSensor.id} />

                    {/* Clickable Sensor Step Pills */}
                    <div className="border-t border-[#b9d3d7] pt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {SAFERIDE_SENSORS.map((s) => (
                          <motion.button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              sim.setActiveSensorId(s.id);
                              sim.scrollToExperienceFraction(
                                (s.scrollRange[0] + s.scrollRange[1]) / 2,
                              );
                            }}
                            whileHover={{ scale: 1.07 }}
                            whileTap={{ scale: 0.96 }}
                            className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                              s.id === activeSensor.id
                                ? 'bg-[#062f3d] text-[#6ad0d2]'
                                : 'bg-[#cfe0e3] text-[#55737c] hover:text-[#062f3d]'
                            }`}
                          >
                            {s.pillLabel}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {isTimeline && (
                  <motion.div
                    key="panel-timeline"
                    initial={{ opacity: 0, x: 24, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                  >
                    <ConnectedTimelineOverlay progress={effectiveTimelineProgress} />
                  </motion.div>
                )}

                {isDashboard && (
                  <motion.div
                    key="panel-dashboard"
                    initial={{ opacity: 0, x: 24, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                  >
                    <ConnectedDashboardPanel />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Unified Road & Progress Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold text-[#123744]/80">
              <button
                type="button"
                onClick={() => sim.scrollToExperienceFraction(0.05)}
                className="hover:text-[#087d80]"
              >
                01 ASSEMBLY
              </button>
              <button
                type="button"
                onClick={() => sim.scrollToExperienceFraction(0.56)}
                className="hover:text-[#087d80]"
              >
                02 COCKPIT &amp; MQ-3
              </button>
              <button
                type="button"
                onClick={() => sim.scrollToExperienceFraction(0.72)}
                className="hover:text-[#087d80]"
              >
                03 SENSORS
              </button>
              <button
                type="button"
                onClick={() => sim.scrollToExperienceFraction(0.95)}
                className="hover:text-[#087d80]"
              >
                04 TIMELINE &amp; DASHBOARD
              </button>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full border border-[#b9d3d7] bg-[#e2eff0]">
              <motion.div
                className="h-full origin-left rounded-full bg-gradient-to-r from-[#062f3d] via-[#087d80] to-[#16865f]"
                style={{ scaleX: prefersReduced ? 1 : roadScaleX }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
