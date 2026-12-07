import { motion } from 'framer-motion';
import { Activity, Cloud, Cpu, LayoutDashboard } from 'lucide-react';
import { TIMELINE_STEPS } from '../data/experienceStages';
import { useSafeRideSimulation } from '../simulation/SimulationContext';

interface ConnectedTimelineOverlayProps {
  progress: number;
}

const STEP_ICONS = {
  detect: Activity,
  process: Cpu,
  connect: Cloud,
  monitor: LayoutDashboard,
} as const;

const STEP_TARGET_FRACTIONS: Record<string, number> = {
  detect: 0.65,
  process: 0.80,
  connect: 0.89,
  monitor: 0.96,
};

export function ConnectedTimelineOverlay({ progress }: ConnectedTimelineOverlayProps) {
  const sim = useSafeRideSimulation();
  const localProgress = Math.max(0, Math.min(1, (progress - 0.83) / 0.09));

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35 }}
      className="w-full max-w-xl rounded-3xl border border-[#b9d3d7] bg-[#e2eff0]/95 p-5 shadow-sr-elevated backdrop-blur-md sm:p-6"
    >
      <div className="flex items-center justify-between border-b border-[#b9d3d7] pb-3">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#087d80]">
            Connected Data Journey
          </span>
          <h3 className="text-lg font-extrabold text-[#062f3d] sm:text-xl">
            From Vehicle Sensor to Dashboard
          </h3>
        </div>
        <span className="rounded-full bg-[#062f3d] px-3 py-1 font-mono text-[11px] font-semibold text-[#6ad0d2]">
          {Math.round(localProgress * 100)}%
        </span>
      </div>

      {/* Connected Pipeline Conduit */}
      <div className="relative mt-5 space-y-3">
        <div
          aria-hidden="true"
          className="absolute bottom-5 left-[21px] top-5 w-0.5 bg-[#b9d3d7]"
        >
          <div
            className="w-full bg-[#087d80] transition-all duration-200"
            style={{ height: `${Math.round(localProgress * 100)}%` }}
          />
        </div>

        {TIMELINE_STEPS.map((step) => {
          const Icon = STEP_ICONS[step.key];
          const active = progress >= step.threshold;

          const liveBadge =
            step.key === 'detect'
              ? `${sim.alcoholAdc} ADC • ${sim.accelG}g`
              : step.key === 'process'
                ? `${sim.jerkPct}% Jerk`
                : step.key === 'connect'
                  ? sim.connectivity
                  : `${sim.speedKmh} km/h`;

          return (
            <motion.button
              key={step.key}
              type="button"
              onClick={() => sim.scrollToExperienceFraction(STEP_TARGET_FRACTIONS[step.key])}
              whileHover={{ x: 5 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className={`relative flex w-full items-start gap-3.5 rounded-2xl border p-3 text-left transition-colors duration-300 ${
                active
                  ? 'border-[#087d80] bg-[#062f3d] text-[#e2eff0] shadow-sm'
                  : 'border-[#b9d3d7]/70 bg-[#cfe0e3]/60 text-[#55737c] hover:border-[#087d80]/50'
              }`}
            >
              <div
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  active
                    ? 'border-[#4ad0d2]/60 bg-[#087d80] text-[#e2eff0]'
                    : 'border-[#b9d3d7] bg-[#e2eff0] text-[#55737c]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        active ? 'text-[#6ad0d2]' : 'text-[#55737c]'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="text-xs font-extrabold tracking-wide">{step.title}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold ${
                      active ? 'text-[#6ae0b2]' : 'text-[#55737c]'
                    }`}
                  >
                    {active && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#6ae0b2]" />}
                    {liveBadge}
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-xs font-semibold ${
                    active ? 'text-[#e2eff0]' : 'text-[#123744]'
                  }`}
                >
                  {step.summary}
                </p>
                <p
                  className={`mt-0.5 text-[11px] leading-relaxed ${
                    active ? 'text-[#b9d3d7]' : 'text-[#55737c]'
                  }`}
                >
                  {step.detail}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
