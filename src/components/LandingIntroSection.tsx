import { motion } from 'framer-motion';
import { Activity, ArrowDown, ArrowRight, Cpu, MapPin, Play, ShieldCheck, Wind } from 'lucide-react';

const CAPABILITIES = [
  {
    icon: Wind,
    title: 'Alcohol Sensing Concept',
    desc: 'MQ-3 gas sensing designed around non-intrusive cabin and steering-wheel integration.',
  },
  {
    icon: Activity,
    title: 'Motion & Jerk Detection',
    desc: 'MPU6050 6-axis telemetry identifies harsh braking, sharp tilts, and rash driving.',
  },
  {
    icon: MapPin,
    title: 'Real-Time GPS Tracking',
    desc: 'NEO-6M satellite positioning tracks speed, trip distance, and last active coordinates.',
  },
  {
    icon: Cpu,
    title: 'Computerized Chip Processing',
    desc: 'On-board computerized chip evaluates safety states and streams live WebSocket alerts.',
  },
];

export function LandingIntroSection() {
  return (
    <>
      {/* Normal Website Hero Section */}
      <section
        id="home"
        className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-16"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-[#b9d3d7] bg-[#e2eff0] p-6 shadow-sr-elevated sm:p-10 lg:grid-cols-12 lg:p-12"
        >
          {/* Left Copy with Staggered Arrival */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#b9d3d7] bg-[#cfe0e3] px-3.5 py-1 text-xs font-semibold text-[#062f3d]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#087d80]" />
              <span>SafeRide Vehicle Safety System</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-tight text-[#062f3d] sm:text-5xl"
            >
              A smarter way to look after every journey.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="mt-4 text-base leading-relaxed text-[#123744]/90 sm:text-lg"
            >
              Monitor vehicle conditions, detect potential risks and stay connected with your
              vehicle through SafeRide.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.28 }}
              className="mt-7 flex flex-wrap items-center gap-3.5"
            >
              <motion.a
                href="#experience-3d"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#062f3d] px-6 py-3.5 text-sm font-bold text-[#e2eff0] shadow-sm transition-colors hover:bg-[#087d80]"
              >
                Explore SafeRide
                <ArrowRight className="h-4 w-4" />
              </motion.a>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  const target = document.getElementById('experience-3d');
                  if (target) {
                    const top = target.getBoundingClientRect().top + window.scrollY;
                    window.scrollTo({ top, behavior: 'auto' });
                  }
                  window.dispatchEvent(new CustomEvent('saferide:start-tour'));
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087d80] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#062f3d]"
              >
                <Play className="h-4 w-4 fill-current" />
                1-Click 3D Tour
              </motion.button>
              <motion.a
                href="#how-it-works"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/70 px-6 py-3.5 text-sm font-bold text-[#123744] transition-colors hover:border-[#087d80] hover:text-[#087d80]"
              >
                How It Works
              </motion.a>
            </motion.div>
          </div>

          {/* Right Automotive Hero Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, x: 18 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: 'easeOut' }}
            className="group relative overflow-hidden rounded-2xl border border-[#b9d3d7] bg-[#cfe0e3] lg:col-span-6"
          >
            <img
              src="/images/hero-car.jpg"
              alt="Modern SafeRide vehicle on a coastal highway"
              className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-lg border border-[#b9d3d7] bg-[#e2eff0]/92 px-3 py-1.5 text-xs font-semibold text-[#062f3d] backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 text-[#087d80]" />
              <span>Connected Telemetry &amp; Safety</span>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Normal Website Info / Capabilities Overview */}
      <section
        id="product"
        className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8 lg:pb-16"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45 }}
          className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#087d80]">
              Platform Overview
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#062f3d] sm:text-3xl">
              Built around multi-sensor vehicle awareness.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#55737c]">
            Before stepping into the interactive 3D walkthrough, explore the four core pillars
            powering SafeRide monitoring.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -6, scale: 1.015 }}
                className="group rounded-2xl border border-[#b9d3d7] bg-[#e2eff0] p-5 shadow-sr-card transition-colors duration-200 hover:border-[#087d80] hover:shadow-sr-elevated"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#062f3d] text-[#4ad0d2] transition-all duration-300 group-hover:scale-110 group-hover:bg-[#087d80] group-hover:text-[#e2eff0]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#062f3d] transition-colors group-hover:text-[#087d80]">
                  {cap.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#55737c] sm:text-sm">
                  {cap.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Transition Prompt into 3D Scroll Experience */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45 }}
          whileHover={{ y: -3 }}
          className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#0b475a] bg-[#062f3d] px-6 py-6 text-[#e2eff0] shadow-sr-card transition-shadow hover:shadow-sr-elevated sm:flex-row sm:px-8"
        >
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6ad0d2]">
              Interactive Walkthrough
            </span>
            <h3 className="mt-1 text-lg font-extrabold sm:text-xl">
              Let&apos;s experience SafeRide in 3D through scroll.
            </h3>
            <p className="mt-0.5 text-xs text-[#b9d3d7] sm:text-sm">
              Scroll smoothly below to assemble the vehicle, inspect cockpit &amp; sensor
              integrations, and follow data to the dashboard.
            </p>
          </div>
          <motion.a
            href="#experience-3d"
            whileHover={{ y: -2, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#087d80] px-5 py-3 text-xs font-bold text-[#e2eff0] transition-colors hover:bg-[#0a9498] sm:text-sm"
          >
            Start 3D Experience
            <ArrowDown className="h-4 w-4 animate-bounce" />
          </motion.a>
        </motion.div>
      </section>
    </>
  );
}
