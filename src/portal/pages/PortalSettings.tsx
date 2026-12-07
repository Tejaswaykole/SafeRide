import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Server, ShieldCheck, Sliders, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiBaseUrl } from '../config/api';

export const PortalSettings: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [alcoholThreshold, setAlcoholThreshold] = useState('0.08');
  const [crashThreshold, setCrashThreshold] = useState('2.5');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Account Profile */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="lg:col-span-5 rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-6 shadow-md space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#062f3d] text-white flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#062f3d]">Account Profile</h2>
            <p className="text-xs text-[#55737c]">Authenticated session details</p>
          </div>
        </div>

        <div className="space-y-2.5 pt-2 text-xs">
          <div className="p-3 rounded-xl bg-[#cfe0e3]/75 border border-[#b9d3d7] flex justify-between">
            <span className="text-[#55737c]">Full Name</span>
            <span className="font-bold text-[#062f3d]">{user?.full_name || '-'}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#cfe0e3]/75 border border-[#b9d3d7] flex justify-between">
            <span className="text-[#55737c]">Username</span>
            <span className="font-mono font-semibold text-[#062f3d]">{user?.username}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#cfe0e3]/75 border border-[#b9d3d7] flex justify-between">
            <span className="text-[#55737c]">Role</span>
            <span className="font-bold uppercase text-[#087d80]">
              {isAdmin ? 'Owner' : 'Driver'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#cfe0e3]/75 border border-[#b9d3d7] flex justify-between">
            <span className="text-[#55737c]">Backend API</span>
            <span className="font-mono text-[#123744] flex items-center gap-1">
              <Server className="w-3 h-3 text-[#087d80]" />
              {getApiBaseUrl()}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Safety Thresholds */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
        className="lg:col-span-7 rounded-3xl bg-[#e2eff0]/95 border border-[#b9d3d7] p-6 shadow-md"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#087d80] text-white flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#062f3d]">Safety Cutoff Thresholds</h2>
            <p className="text-xs text-[#55737c]">
              Reference parameters enforced by ESP32 &amp; FastAPI safety engine
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#123744] mb-1.5">
                MQ-3 Alcohol Cutoff (mg/L)
              </label>
              <input
                type="number"
                step="0.01"
                value={alcoholThreshold}
                onChange={(e) => setAlcoholThreshold(e.target.value)}
                disabled={!isAdmin}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#cfe0e3]/70 border border-[#b9d3d7] text-sm text-[#062f3d] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123744] mb-1.5">
                MPU6050 Impact Trigger (G)
              </label>
              <input
                type="number"
                step="0.1"
                value={crashThreshold}
                onChange={(e) => setCrashThreshold(e.target.value)}
                disabled={!isAdmin}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#cfe0e3]/70 border border-[#b9d3d7] text-sm text-[#062f3d] disabled:opacity-60"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#cfe0e3]/70 border border-[#b9d3d7] text-xs text-[#55737c] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#087d80] shrink-0" />
            {isAdmin
              ? 'Owner privileges active: threshold preferences and remote relay controls enabled.'
              : 'Driver view: thresholds are managed by the Vehicle Owner.'}
          </div>

          {isAdmin && (
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#062f3d] hover:bg-[#087d80] text-white text-xs font-semibold transition-colors"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  Preferences Saved
                </>
              ) : (
                'Save Preferences'
              )}
            </button>
          )}
        </form>
      </motion.div>
    </div>
  );
};
