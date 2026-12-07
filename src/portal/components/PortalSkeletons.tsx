import React from 'react';
import { motion } from 'framer-motion';

export const PortalCardSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`rounded-2xl bg-[#e2eff0]/80 border border-[#b9d3d7] p-5 overflow-hidden relative ${className}`}
  >
    <div className="animate-pulse space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-3 w-24 rounded-full bg-[#b9d3d7]/70" />
        <div className="h-8 w-8 rounded-xl bg-[#b9d3d7]/70" />
      </div>
      <div className="h-7 w-28 rounded-lg bg-[#b9d3d7]/80" />
      <div className="h-2.5 w-36 rounded-full bg-[#b9d3d7]/60" />
    </div>
  </div>
);

export const PortalRowSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-2.5">
    {Array.from({ length: rows }).map((_, idx) => (
      <motion.div
        key={idx}
        initial={{ opacity: 0.5 }}
        animate={{ opacity: [0.5, 0.85, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: idx * 0.12 }}
        className="h-14 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7]/70"
      />
    ))}
  </div>
);
