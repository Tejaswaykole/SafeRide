import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Activity,
  Cpu,
  MapPin,
  AlertTriangle,
  Settings,
  ShieldCheck,
  ArrowLeft,
  X,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface PortalSidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { to: '/portal', label: 'Dashboard', icon: LayoutDashboard, end: true, adminOnly: false },
  { to: '/portal/live', label: 'Live Monitor', icon: Activity, end: false, adminOnly: true },
  { to: '/portal/sensors', label: 'Sensor Data', icon: Cpu, end: false, adminOnly: true },
  { to: '/portal/map', label: 'Vehicle Map', icon: MapPin, end: false, adminOnly: false },
  { to: '/portal/events', label: 'Safety Events', icon: AlertTriangle, end: false, adminOnly: false },
  { to: '/portal/settings', label: 'Settings', icon: Settings, end: false, adminOnly: false },
];

export const PortalSidebar: React.FC<PortalSidebarProps> = ({ mobileOpen, onClose }) => {
  const { isAdmin, user, vehicles, activeVehicleId, setActiveVehicleId, refreshVehicles } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const sidebarBody = (
    <div className="h-full w-64 bg-[#062f3d] text-[#e2eff0] flex flex-col justify-between border-r border-[#123744] select-none">
      <div>
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#123744]">
          <Link to="/portal" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-9 h-9 rounded-xl bg-[#087d80] flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white leading-none">
                SafeRide
              </div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#8db2b9] mt-1">
                {isAdmin ? 'Owner Command' : 'Driver Portal'}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#b9d3d7] hover:bg-[#123744]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3.5 space-y-1">
          <div className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7ca2aa]">
            Telemetry &amp; Control
          </div>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'text-white'
                      : 'text-[#b9d3d7] hover:text-white hover:bg-[#123744]/70'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="portal-nav-active"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-[#087d80] shadow-md"
                      />
                    )}
                    <Icon className="relative z-10 w-4 h-4 shrink-0" />
                    <span className="relative z-10">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Connected Devices Switcher + Back to 3D Landing */}
      <div className="p-4 border-t border-[#123744] space-y-3">
        {isAdmin ? (
          <div className="p-3 rounded-xl bg-[#123744]/60 border border-[#1d4d5e]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8db2b9]">
                Connected Devices ({vehicles.length || 1})
              </span>
              <button
                type="button"
                onClick={refreshVehicles}
                className="p-1 rounded-md text-[#8db2b9] hover:text-white hover:bg-[#1a4a5a] transition-colors"
                title="Refresh connected devices"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {(vehicles.length > 0
                ? vehicles
                : [{ id: activeVehicleId, device_id: 'SAFERIDE-001', vehicle_name: 'Demo SafeRide Vehicle' }]
              ).map((dev) => {
                const isSelected = dev.id === activeVehicleId;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => {
                      setActiveVehicleId(dev.id);
                      onClose();
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#087d80] border-[#5de2e5]/50 text-white shadow-sm'
                        : 'bg-[#062f3d]/70 border-[#1d4d5e] text-[#cfe0e3] hover:border-[#087d80]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate leading-tight">
                        {dev.vehicle_name || `Vehicle #${dev.id}`}
                      </div>
                      <div className="text-[10px] font-mono opacity-80 truncate mt-0.5">
                        {dev.device_id} · #{dev.id}
                      </div>
                    </div>
                    <Radio
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-[#5de2e5] animate-pulse' : 'text-[#7ca2aa]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="px-3 py-2.5 rounded-xl bg-[#123744]/60 border border-[#1d4d5e]">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#8db2b9]">
              Assigned Vehicle
            </div>
            <div className="text-xs font-semibold text-white mt-0.5">
              Vehicle #{user?.vehicle_id ?? 1} · ESP32-Node
            </div>
            <div className="text-[11px] text-[#5de2e5] mt-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16865f] animate-pulse" />
              System Armed
            </div>
          </div>
        )}

        <Link
          to="/"
          onClick={onClose}
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#123744] hover:bg-[#1a4a5a] text-[#cfe0e3] text-xs font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to 3D Landing
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#062f3d]/55 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 h-full"
          >
            {sidebarBody}
          </motion.aside>
        </div>
      )}
    </>
  );
};
