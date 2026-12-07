import { motion, useReducedMotion } from 'framer-motion';
import { Cloud, Cpu, LayoutDashboard, Radio } from 'lucide-react';
import { useSafeRideSimulation } from '../simulation/SimulationContext';
import type { SensorComponentSpec } from '../data/experienceStages';

interface ConnectedPipelineBarProps {
  activeSensorId: SensorComponentSpec['id'];
}

export function ConnectedPipelineBar({ activeSensorId }: ConnectedPipelineBarProps) {
  const prefersReduced = useReducedMotion();
  const sim = useSafeRideSimulation();

  const sensorReadingText =
    activeSensorId === 'mq3'
      ? `${sim.alcoholAdc} ADC`
      : activeSensorId === 'mpu6050'
        ? `${sim.accelG}g`
        : activeSensorId === 'dht11'
          ? `${sim.tempC}°C`
          : activeSensorId === 'neo6m'
            ? `${sim.speedKmh} km/h`
            : `${sim.jerkPct}% Jerk`;

  const nodes = [
    {
      label: activeSensorId.toUpperCase(),
      sub: sensorReadingText,
      icon: Radio,
      fraction: 0.57,
    },
    {
      label: 'CHIP',
      sub: 'Evaluating',
      icon: Cpu,
      fraction: 0.80,
    },
    {
      label: 'BACKEND',
      sub: sim.connectivity === 'SYNCING' ? 'Syncing' : 'Streaming',
      icon: Cloud,
      fraction: 0.88,
    },
    {
      label: 'DASHBOARD',
      sub: sim.scenario.toUpperCase(),
      icon: LayoutDashboard,
      fraction: 0.96,
    },
  ];

  return (
    <div className="rounded-2xl border border-[#b9d3d7] bg-[#cfe0e3]/75 p-3">
      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#55737c]">
        <span>Live Connected Data Flow (Simulated)</span>
        <span className="font-mono text-[#087d80]">
          {sim.connectivity === 'CONNECTED' ? '● LIVE STREAM' : '◌ SYNCING'}
        </span>
      </div>

      <div className="relative grid grid-cols-4 items-center gap-1.5">
        {/* Animated Conduit Line Behind Nodes */}
        <div
          aria-hidden="true"
          className="absolute left-6 right-6 top-4 h-0.5 overflow-hidden rounded-full bg-[#b9d3d7]"
        >
          {!prefersReduced && (
            <motion.div
              className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#087d80] to-transparent"
              animate={{ x: ['-100%', '350%'] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
            />
          )}
        </div>

        {nodes.map((node) => {
          const Icon = node.icon;
          return (
            <button
              key={node.label}
              type="button"
              onClick={() => sim.scrollToExperienceFraction(node.fraction)}
              className="group relative z-10 flex flex-col items-center rounded-xl p-1 text-center transition-transform hover:-translate-y-0.5"
              title={`Jump to ${node.label}`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#087d80]/50 bg-[#062f3d] text-[#4ad0d2] shadow-sm transition-colors group-hover:bg-[#087d80] group-hover:text-[#e2eff0]">
                <Icon className="h-3.5 w-3.5" />
              </div>
              <span className="mt-1 font-mono text-[9px] font-bold text-[#062f3d]">
                {node.label}
              </span>
              <span className="font-mono text-[9px] font-semibold text-[#087d80]">
                {node.sub}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
