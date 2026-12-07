import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PortalSidebar } from './PortalSidebar';
import { PortalHeader } from './PortalHeader';

const ROUTE_TITLES: Record<string, string> = {
  '/portal': 'Safety Command Dashboard',
  '/portal/live': 'Live Hardware Monitor',
  '/portal/sensors': 'Sensor Telemetry Logs',
  '/portal/map': 'Live Vehicle GPS Map',
  '/portal/events': 'Safety Events & Alerts',
  '/portal/settings': 'System & Threshold Settings',
};

export const PortalLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const title = ROUTE_TITLES[location.pathname] || 'SafeRide Portal';

  return (
    <div className="min-h-screen bg-[#cfe0e3] text-[#123744] flex">
      <PortalSidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <PortalHeader title={title} onOpenMenu={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-7xl mx-auto"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};
