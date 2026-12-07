import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Info, Clock } from 'lucide-react';
import { formatISTDateTime } from '../utils/time';

export interface PortalSafetyEvent {
  id: number;
  vehicle_id?: number;
  event_type?: string;
  severity?: string;
  message?: string;
  status?: string;
  reason?: string;
  alcohol_status?: string;
  rash_driving_status?: string;
  engine_state?: string;
  risk_score?: number;
  timestamp: string;
}

interface PortalEventCardProps {
  event: PortalSafetyEvent;
  index?: number;
}

export const PortalEventCard: React.FC<PortalEventCardProps> = ({ event, index = 0 }) => {
  const rawSeverity = (event.severity || event.status || 'SAFE').toLowerCase();
  const isCritical = rawSeverity === 'critical';
  const isWarning = rawSeverity === 'warning';
  const severityLabel = isCritical ? 'critical' : isWarning ? 'warning' : 'safe';

  const titleText = (
    event.event_type ||
    (event.rash_driving_status === 'DETECTED'
      ? 'Rash Driving'
      : event.alcohol_status && event.alcohol_status !== 'NORMAL'
      ? `Alcohol ${event.alcohol_status}`
      : event.status || 'Telemetry Event')
  ).replace(/_/g, ' ');

  const messageText =
    event.message ||
    event.reason ||
    `Risk Score: ${event.risk_score ?? 0} · Engine: ${event.engine_state ?? 'ON'}`;

  const tone = isCritical
    ? {
        border: 'border-[#b94343]/35 bg-[#b94343]/5',
        badge: 'bg-[#b94343] text-white',
        icon: <ShieldAlert className="w-4 h-4 text-[#b94343]" />,
      }
    : isWarning
    ? {
        border: 'border-[#a66a12]/35 bg-[#a66a12]/5',
        badge: 'bg-[#a66a12] text-white',
        icon: <AlertTriangle className="w-4 h-4 text-[#a66a12]" />,
      }
    : {
        border: 'border-[#b9d3d7] bg-[#cfe0e3]/60',
        badge: 'bg-[#16865f] text-white',
        icon: <Info className="w-4 h-4 text-[#087d80]" />,
      };

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.04, 0.25) }}
      whileHover={{ x: 2 }}
      className={`p-3.5 rounded-xl border ${tone.border} transition-all`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 shrink-0">{tone.icon}</div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#062f3d] capitalize">
                {titleText}
              </span>
              <span
                className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${tone.badge}`}
              >
                {severityLabel}
              </span>
            </div>
            <p className="text-xs text-[#123744] mt-1 leading-relaxed">
              {messageText}
            </p>
          </div>
        </div>
        <div className="text-[10px] font-mono text-[#55737c] shrink-0 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formatISTDateTime(event.timestamp)}
        </div>
      </div>
    </motion.div>
  );
};
