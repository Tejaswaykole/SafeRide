import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useTheme } from '../portal/context/ThemeContext';

/**
 * Subtle, scroll-driven ambient background layer.
 * Uses GPU-composited transforms and opacity only, shifting softly
 * between approved blue-grey and muted teal tones without rapid flashing.
 */
export function AmbientBackground() {
  const prefersReduced = useReducedMotion();
  const { isDark } = useTheme();
  const { scrollYProgress } = useScroll();

  const orbTopX = useTransform(scrollYProgress, [0, 0.5, 1], ['-6%', '8%', '-4%']);
  const orbTopY = useTransform(scrollYProgress, [0, 0.5, 1], ['-4%', '12%', '24%']);
  const orbBottomX = useTransform(scrollYProgress, [0, 0.5, 1], ['8%', '-10%', '6%']);
  const tintOpacity = useTransform(scrollYProgress, [0, 0.45, 0.8, 1], [0.18, 0.34, 0.28, 0.22]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${
        isDark ? 'bg-black' : 'bg-[#cfe0e3]'
      }`}
    >
      {/* Base vertical atmospheric gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, #000000 0%, #050505 50%, #000000 100%)'
            : 'linear-gradient(180deg, #d7e6e9 0%, #cfe0e3 36%, #c6dadd 72%, #cfe0e3 100%)',
        }}
      />

      {/* Slow scroll-driven teal reflection */}
      <motion.div
        className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(8,125,128,0.16) 0%, rgba(8,125,128,0) 70%)',
          x: prefersReduced ? 0 : orbTopX,
          y: prefersReduced ? 0 : orbTopY,
          opacity: prefersReduced ? 0.2 : tintOpacity,
        }}
      />

      {/* Secondary deep navy-teal horizon wash */}
      <motion.div
        className="absolute bottom-[-180px] right-[-80px] h-[560px] w-[560px] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(6,47,61,0.14) 0%, rgba(6,47,61,0) 72%)',
          x: prefersReduced ? 0 : orbBottomX,
        }}
      />
    </div>
  );
}
