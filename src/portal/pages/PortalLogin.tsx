import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  UserCheck,
  Car,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth, type UserRole } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const PortalLogin: React.FC = () => {
  const { user, login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<'owner' | 'driver'>('owner');
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/portal', { replace: true });
    }
  }, [user, navigate]);

  const handleRoleSwitch = (role: 'owner' | 'driver') => {
    setSelectedRole(role);
    setError(null);
  };

  const fillDemo = (role: 'owner' | 'driver') => {
    setSelectedRole(role);
    setIsRegister(false);
    setError(null);
    if (role === 'owner') {
      setUsername('owner');
      setPassword('owner123');
    } else {
      setUsername('driver');
      setPassword('driver123');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }
    if (isRegister && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(
          username.trim(),
          fullName.trim(),
          password,
          selectedRole as UserRole
        );
      } else {
        await login(username.trim(), password);
      }
      navigate('/portal', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#cfe0e3] text-[#123744] relative overflow-hidden flex flex-col justify-between">
      {/* Full-Screen Background Vehicle Image (car on left, open road on right behind form) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#062f3d]">
        <img
          src="/images/login-vehicle.jpg"
          alt="SafeRide Connected Luxury Electric Vehicle"
          className="w-full h-full object-cover object-[78%_center] -scale-x-100"
        />
        {/* Subtle right-side readability gradient without obscuring the car on the left */}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-l from-[#062f3d]/55 via-[#062f3d]/15 to-transparent" />
        <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#062f3d]/35 via-[#062f3d]/20 to-[#062f3d]/65" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 pt-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:text-[#9adfe1] transition-colors bg-[#062f3d]/75 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to 3D Experience
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-full bg-[#e2eff0]/95 backdrop-blur-md border border-[#b9d3d7] text-[#062f3d] hover:border-[#087d80] transition-colors shadow-sm"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-2.5 bg-[#e2eff0]/95 backdrop-blur-md border border-[#b9d3d7] px-3.5 py-1.5 rounded-full shadow-sm">
            <div className="w-7 h-7 rounded-lg bg-[#062f3d] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-[#e2eff0]" />
            </div>
            <span className="font-bold tracking-tight text-sm text-[#062f3d]">
              SafeRide <span className="text-[#087d80] font-semibold">Portal</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content: Open Left Car Showcase + Right Login Form Card */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* Bottom-left subtle badge over open road */}
        <div className="hidden lg:flex self-end pb-2">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#062f3d]/80 backdrop-blur-md border border-white/15 text-white text-xs shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#16865f] animate-pulse" />
            <span className="font-semibold">SafeRide Connected Fleet</span>
            <span className="text-[#9adfe1]">· Live FastAPI Telemetry</span>
          </div>
        </div>

        {/* Right: Login Form Card */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[430px] shrink-0 bg-[#e2eff0]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-[#b9d3d7] shadow-2xl"
        >
          {/* Role Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#cfe0e3] border border-[#b9d3d7] mb-5">
            {(['owner', 'driver'] as const).map((role) => {
              const active = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleSwitch(role)}
                  className={`relative py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] transition-colors flex items-center justify-center gap-2 ${
                    active ? 'text-[#e2eff0]' : 'text-[#55737c] hover:text-[#123744]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="login-role-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#062f3d] shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    {role === 'owner' ? (
                      <UserCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Car className="w-3.5 h-3.5" />
                    )}
                    {role === 'owner' ? 'Vehicle Owner' : 'Driver'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mb-5">
            <h1 className="text-xl font-bold text-[#062f3d]">
              {isRegister ? 'Create SafeRide Account' : 'Sign in to SafeRide'}
            </h1>
            <p className="text-xs text-[#55737c] mt-1">
              {isRegister
                ? `Register a new ${selectedRole} profile linked to Vehicle #1.`
                : `Authenticate as ${selectedRole} to access live telemetry & controls.`}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="auth-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-4 p-3 rounded-xl bg-[#b94343]/10 border border-[#b94343]/30 text-[#b94343] text-xs font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-[#123744] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#55737c] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Utkarsha Waykole"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#cfe0e3]/60 border border-[#b9d3d7] text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:outline-none focus:border-[#087d80] focus:bg-white/80 transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#123744] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#55737c] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={selectedRole === 'owner' ? 'owner' : 'driver'}
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#cfe0e3]/60 border border-[#b9d3d7] text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:outline-none focus:border-[#087d80] focus:bg-white/80 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123744] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#55737c] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#cfe0e3]/60 border border-[#b9d3d7] text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:outline-none focus:border-[#087d80] focus:bg-white/80 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#55737c] hover:text-[#123744] p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 rounded-xl bg-[#087d80] hover:bg-[#062f3d] text-white font-semibold text-sm shadow-md transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isRegister ? 'Creating Account...' : 'Signing In...'}
                </>
              ) : (
                <>
                  {isRegister ? 'Create Account' : 'Sign In to Portal'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          {/* Quick Demo Credentials Inside Login Card */}
          <div className="mt-5 pt-4 border-t border-[#b9d3d7]">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#55737c] mb-2">
              Quick Demo Credentials
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('owner')}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                  selectedRole === 'owner'
                    ? 'bg-[#062f3d] border-[#062f3d] text-white'
                    : 'bg-[#cfe0e3]/70 border-[#b9d3d7] text-[#123744] hover:border-[#087d80]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold flex items-center gap-1">
                    <UserCheck className="w-3 h-3 shrink-0" />
                    Owner
                  </div>
                  <div className="text-[10px] font-mono opacity-80 truncate">
                    owner / owner123
                  </div>
                </div>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#087d80] text-white">
                  Fill
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('driver')}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                  selectedRole === 'driver'
                    ? 'bg-[#062f3d] border-[#062f3d] text-white'
                    : 'bg-[#cfe0e3]/70 border-[#b9d3d7] text-[#123744] hover:border-[#087d80]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold flex items-center gap-1">
                    <Car className="w-3 h-3 shrink-0" />
                    Driver
                  </div>
                  <div className="text-[10px] font-mono opacity-80 truncate">
                    driver / driver123
                  </div>
                </div>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#087d80] text-white">
                  Fill
                </span>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#b9d3d7] text-center text-xs text-[#55737c]">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setError(null);
                  }}
                  className="font-semibold text-[#087d80] hover:underline"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setError(null);
                  }}
                  className="font-semibold text-[#087d80] hover:underline"
                >
                  Create account
                </button>
              </>
            )}
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 text-center pb-4 text-[11px] text-white/80 font-medium drop-shadow-sm">
        SafeRide Vehicle Safety Telemetry &amp; Control System
      </footer>
    </div>
  );
};
