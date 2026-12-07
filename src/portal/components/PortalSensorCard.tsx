import React from 'react';
import { motion } from 'framer-motion';

export type SensorCardStatus = 'safe' | 'warning' | 'critical' | 'neutral';

interface PortalSensorCardProps {
  title: string;
  value: string;
  unit?: string;
  subtitle?: string;
  status?: SensorCardStatus;
  icon: React.ReactNode;
  index?: number;
}

const STATUS_STYLES: Record<
  SensorCardStatus,
  { card: string; badge: string; dot: string; iconBg: string }
> = {
  safe: {
    card: '!bg-[#16865f]/15 !border-[#16865f]/55 hover:!border-[#16865f]',
    badge: 'bg-[#16865f]/20 text-[#10b981] border-[#16865f]/40',
    dot: 'bg-[#10b981]',
    iconBg: 'bg-[#16865f]/20 text-[#10b981]',
  },
  warning: {
    card: '!bg-[#d97706]/18 !border-[#f59e0b]/65 hover:!border-[#f59e0b]',
    badge: 'bg-[#f59e0b]/20 text-[#f59e0b] border-[#f59e0b]/45',
    dot: 'bg-[#f59e0b]',
    iconBg: 'bg-[#f59e0b]/20 text-[#f59e0b]',
  },
  critical: {
    card: '!bg-[#b94343]/22 !border-[#ef4444]/75 hover:!border-[#ef4444]',
    badge: 'bg-[#ef4444]/20 text-[#ef4444] border-[#ef4444]/50',
    dot: 'bg-[#ef4444]',
    iconBg: 'bg-[#ef4444]/20 text-[#ef4444]',
  },
  neutral: {
    card: 'bg-[#e2eff0]/95 border-[#b9d3d7] hover:border-[#087d80]/60',
    badge: 'bg-[#087d80]/12 text-[#087d80] border-[#087d80]/25',
    dot: 'bg-[#087d80]',
    iconBg: 'bg-[#087d80]/12 text-[#087d80]',
  },
};

export const PortalSensorCard: React.FC<PortalSensorCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  status = 'neutral',
  icon,
  index = 0,
}) => {
  const styles = STATUS_STYLES[status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      className={`rounded-2xl border ${styles.card} p-4 sm:p-5 shadow-sm hover:shadow-md transition-all`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#55737c]">
            {title}
          </span>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#062f3d] tracking-tight tabular-nums">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-semibold text-[#55737c]">{unit}</span>
            )}
          </div>
        </div>
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBg}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-[#b9d3d7]/70 flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#55737c] truncate">
          {subtitle || 'Live telemetry'}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${styles.badge}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />
          {status}
        </span>
      </div>
    </motion.div>
  );
};
