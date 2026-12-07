import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Clock,
  Cpu,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  UserCheck,
  Car,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { authFetch, getVehicleRestUrl } from '../config/api';
import { formatISTDateTime, formatISTTime } from '../utils/time';

interface PortalHeaderProps {
  title: string;
  onOpenMenu: () => void;
}

interface HeaderEvent {
  id: number;
  event_type?: string;
  severity?: string;
  message?: string;
  status?: string;
  reason?: string;
  alcohol_status?: string;
  rash_driving_status?: string;
  timestamp: string;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({ title, onOpenMenu }) => {
  const {
    user,
    isAdmin,
    logout,
    vehicles,
    activeVehicle,
    activeVehicleId,
    setActiveVehicleId,
  } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const vehicleId = activeVehicleId;
  const readStorageKey = `saferide_notif_read_id_${vehicleId}`;
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);

  const [clock, setClock] = useState(() => formatISTTime(new Date()));
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<'alerts' | 'all'>('alerts');
  const [recentEvents, setRecentEvents] = useState<HeaderEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [lastReadId, setLastReadId] = useState<number>(() => {
    const saved = localStorage.getItem(readStorageKey);
    return saved ? Number(saved) || 0 : 0;
  });

  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatISTTime(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadEvents = useCallback(async () => {
    try {
      const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/events?limit=15`);
      if (res.ok) {
        const data = await res.json();
        setRecentEvents(Array.isArray(data) ? data : []);
      }
    } catch {
      // Silent fallback when offline
    }
  }, [vehicleId]);

  useEffect(() => {
    loadEvents();
    const poll = window.setInterval(loadEvents, 10000);
    return () => window.clearInterval(poll);
  }, [loadEvents]);

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  };

  const handleMarkAllRead = () => {
    const maxId = recentEvents.reduce((max, ev) => Math.max(max, ev.id), lastReadId);
    setLastReadId(maxId);
    localStorage.setItem(readStorageKey, String(maxId));
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const alertEvents = useMemo(
    () =>
      recentEvents.filter((e) => {
        const sev = (e.severity || e.status || 'safe').toLowerCase();
        return sev === 'critical' || sev === 'warning';
      }),
    [recentEvents]
  );

  const unreadAlerts = useMemo(
    () => alertEvents.filter((e) => e.id > lastReadId),
    [alertEvents, lastReadId]
  );

  const hasUnreadCritical = unreadAlerts.some(
    (e) => (e.severity || e.status || '').toLowerCase() === 'critical'
  );

  const displayedEvents = notifTab === 'alerts' ? alertEvents : recentEvents;

  return (
    <header className="h-16 bg-[#e2eff0]/90 backdrop-blur-md border-b border-[#b9d3d7] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="lg:hidden p-2 rounded-xl bg-[#cfe0e3] border border-[#b9d3d7] text-[#123744] hover:bg-[#b9d3d7]/60"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-base sm:text-lg font-bold text-[#062f3d] leading-tight">
            {title}
          </h1>
          <p className="text-[11px] text-[#55737c] hidden sm:block">
            Real-time vehicle safety monitoring &amp; remote control
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Owner Connected Device Switcher */}
        {isAdmin && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDeviceMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#cfe0e3]/85 border border-[#b9d3d7] hover:border-[#087d80] text-xs font-semibold text-[#062f3d] transition-colors"
              title="Switch connected device"
            >
              <Cpu className="w-3.5 h-3.5 text-[#087d80]" />
              <span className="hidden sm:inline max-w-[130px] truncate">
                {activeVehicle?.device_id || `Vehicle #${activeVehicleId}`}
              </span>
              <span className="sm:hidden">#{activeVehicleId}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#55737c]" />
            </button>

            <AnimatePresence>
              {deviceMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-64 bg-[#e2eff0] border border-[#b9d3d7] rounded-2xl shadow-xl p-2 z-50"
                >
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#55737c]">
                    Connected Devices ({vehicles.length || 1})
                  </div>
                  <div className="mt-1 space-y-1 max-h-52 overflow-y-auto">
                    {(vehicles.length > 0
                      ? vehicles
                      : [{ id: activeVehicleId, device_id: 'SAFERIDE-001', vehicle_name: 'Demo SafeRide Vehicle' }]
                    ).map((dev) => {
                      const active = dev.id === activeVehicleId;
                      return (
                        <button
                          key={dev.id}
                          type="button"
                          onClick={() => {
                            setActiveVehicleId(dev.id);
                            setDeviceMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between ${
                            active
                              ? 'bg-[#062f3d] text-white'
                              : 'hover:bg-[#cfe0e3] text-[#123744]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{dev.vehicle_name}</div>
                            <div className="text-[10px] font-mono opacity-80">{dev.device_id}</div>
                          </div>
                          <span className="w-2 h-2 rounded-full bg-[#16865f] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Live IST Clock */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7] text-xs font-mono text-[#123744]">
          <Clock className="w-3.5 h-3.5 text-[#087d80]" />
          <span>{clock} IST</span>
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7] text-[#123744] hover:border-[#087d80] transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className={`relative p-2 rounded-xl border transition-colors ${
              notifOpen
                ? 'bg-[#062f3d] border-[#062f3d] text-white'
                : 'bg-[#cfe0e3]/80 border-[#b9d3d7] text-[#123744] hover:border-[#087d80]'
            }`}
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell className="w-4 h-4" />
            {unreadAlerts.length > 0 && (
              <span
                className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-white text-[9px] font-bold flex items-center justify-center shadow-sm ${
                  hasUnreadCritical ? 'bg-[#b94343]' : 'bg-[#a66a12]'
                }`}
              >
                {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#e2eff0] border border-[#b9d3d7] rounded-2xl shadow-2xl p-3.5 z-50"
              >
                <div className="flex items-center justify-between px-1 pb-2.5 border-b border-[#b9d3d7]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#062f3d]">Notifications</span>
                    {unreadAlerts.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#b94343]/15 text-[#b94343] text-[10px] font-bold">
                        {unreadAlerts.length} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleManualRefresh}
                      className="p-1 rounded-lg text-[#55737c] hover:text-[#062f3d] hover:bg-[#cfe0e3]"
                      title="Refresh notifications"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={unreadAlerts.length === 0}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087d80] hover:underline disabled:opacity-40"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark read
                    </button>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="grid grid-cols-2 gap-1 p-1 mt-2.5 rounded-xl bg-[#cfe0e3] border border-[#b9d3d7]/70">
                  <button
                    type="button"
                    onClick={() => setNotifTab('alerts')}
                    className={`py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      notifTab === 'alerts'
                        ? 'bg-[#062f3d] text-white'
                        : 'text-[#55737c] hover:text-[#062f3d]'
                    }`}
                  >
                    Alerts ({alertEvents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifTab('all')}
                    className={`py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      notifTab === 'all'
                        ? 'bg-[#062f3d] text-white'
                        : 'text-[#55737c] hover:text-[#062f3d]'
                    }`}
                  >
                    All Activity ({recentEvents.length})
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {displayedEvents.length === 0 ? (
                    <div className="py-7 text-center text-xs text-[#55737c]">
                      {notifTab === 'alerts'
                        ? 'No warning or critical alerts'
                        : 'No recent safety activity'}
                    </div>
                  ) : (
                    displayedEvents.map((ev) => {
                      const sev = (ev.severity || ev.status || 'safe').toLowerCase();
                      const isUnread = ev.id > lastReadId && (sev === 'critical' || sev === 'warning');
                      const titleText = (
                        ev.event_type ||
                        (ev.rash_driving_status === 'DETECTED'
                          ? 'Rash Driving'
                          : ev.alcohol_status && ev.alcohol_status !== 'NORMAL'
                          ? `Alcohol ${ev.alcohol_status}`
                          : ev.status || 'Event')
                      ).replace(/_/g, ' ');
                      const msgText = ev.message || ev.reason || 'Telemetry update';

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            if (ev.id > lastReadId) {
                              setLastReadId(ev.id);
                              localStorage.setItem(readStorageKey, String(ev.id));
                            }
                            setNotifOpen(false);
                            navigate('/portal/events');
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all hover:border-[#087d80] ${
                            isUnread
                              ? 'bg-white/80 border-[#087d80]/50 shadow-xs'
                              : 'bg-[#cfe0e3]/70 border-[#b9d3d7]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#062f3d] capitalize flex items-center gap-1.5">
                              {isUnread && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#087d80]" />
                              )}
                              {titleText}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                sev === 'critical'
                                  ? 'bg-[#b94343]/15 text-[#b94343]'
                                  : sev === 'warning'
                                  ? 'bg-[#a66a12]/15 text-[#a66a12]'
                                  : 'bg-[#16865f]/15 text-[#16865f]'
                              }`}
                            >
                              {sev}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#55737c] mt-0.5 line-clamp-2">
                            {msgText}
                          </p>
                          <div className="text-[10px] font-mono text-[#55737c]/80 mt-1">
                            {formatISTDateTime(ev.timestamp)}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#b9d3d7] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/portal/events');
                    }}
                    className="text-[11px] font-semibold text-[#087d80] hover:underline"
                  >
                    Open full Safety Events log →
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#cfe0e3]/80 border border-[#b9d3d7]">
          <div className="w-6 h-6 rounded-lg bg-[#062f3d] text-white flex items-center justify-center">
            {isAdmin ? <UserCheck className="w-3.5 h-3.5" /> : <Car className="w-3.5 h-3.5" />}
          </div>
          <div className="leading-tight">
            <div className="text-xs font-semibold text-[#062f3d]">
              {user?.full_name || user?.username}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-[#087d80] font-semibold">
              {isAdmin ? 'Owner' : 'Driver'}
            </div>
          </div>
        </div>

        {/* Sign Out */}
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#062f3d] hover:bg-[#b94343] text-white text-xs font-semibold transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
