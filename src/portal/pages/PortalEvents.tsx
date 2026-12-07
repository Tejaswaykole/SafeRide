import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authFetch, getVehicleRestUrl } from '../config/api';
import { PortalEventCard, type PortalSafetyEvent } from '../components/PortalEventCard';
import { PortalRowSkeleton } from '../components/PortalSkeletons';

export const PortalEvents: React.FC = () => {
  const { activeVehicleId } = useAuth();
  const vehicleId = activeVehicleId;

  const [events, setEvents] = useState<PortalSafetyEvent[]>([]);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`${getVehicleRestUrl(vehicleId)}/events?limit=50`);
      if (res.ok) {
        const json = await res.json();
        setEvents(Array.isArray(json) ? json : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const filtered =
    filter === 'all'
      ? events
      : events.filter((e) => {
          const sev = (e.severity || e.status || 'safe').toLowerCase();
          if (filter === 'info') return sev === 'safe' || sev === 'info';
          return sev === filter;
        });

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#062f3d] text-white flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#062f3d]">Safety Events &amp; Audit Log</h2>
            <p className="text-xs text-[#55737c]">
              Alcohol alerts, impact triggers, and Owner cutoff actions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'critical', 'warning', 'info'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setFilter(sev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                filter === sev
                  ? 'bg-[#062f3d] text-white'
                  : 'bg-[#cfe0e3] text-[#123744] hover:bg-[#b9d3d7]'
              }`}
            >
              {sev}
            </button>
          ))}
          <button
            type="button"
            onClick={loadEvents}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#087d80] text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-5 shadow-md">
        {loading ? (
          <PortalRowSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#55737c]">
            No safety events match the selected filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((ev, idx) => (
              <PortalEventCard key={ev.id} event={ev} index={idx} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
