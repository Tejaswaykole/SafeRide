import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../portal/context/ThemeContext';

interface NavbarProps {
  onOpenLoginModal?: () => void;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'product', label: 'Product', href: '#product' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'support', label: 'Support', href: '#support' },
];

export function Navbar({ onOpenLoginModal }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const handlePortalClick = () => {
    if (onOpenLoginModal) {
      onOpenLoginModal();
      return;
    }
    navigate('/login');
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 140;
      const order = ['support', 'how-it-works', 'product', 'home'];
      for (const id of order) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (y >= top) {
            setActiveId(id);
            return;
          }
        }
      }
      setActiveId('home');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="sticky top-0 z-50 border-b border-[#b9d3d7] bg-[#e2eff0]/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#home" className="flex items-center gap-2.5 text-[#123744] focus:outline-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#b9d3d7] bg-[#062f3d] text-[#e2eff0] shadow-sm">
            <ShieldCheck className="h-5 w-5 text-[#49b8bb]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight text-[#062f3d]">
              Safe<span className="text-[#087d80]">Ride</span>
            </span>
            <span className="text-[10px] font-medium tracking-wide text-[#55737c]">
              Vehicle Safety Platform
            </span>
          </div>
        </a>

        {/* Desktop Nav with Active Scroll Tracking */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`relative py-1 text-sm font-semibold transition-colors ${
                  isActive ? 'text-[#087d80]' : 'text-[#123744] hover:text-[#087d80]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#087d80]"
                  />
                )}
              </a>
            );
          })}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg border border-[#b9d3d7] bg-[#cfe0e3]/75 p-2 text-[#123744] transition-colors hover:border-[#087d80] hover:text-[#087d80]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={handlePortalClick}
            className="rounded-lg border border-[#062f3d] bg-[#062f3d] px-4 py-2 text-sm font-semibold text-[#e2eff0] transition-colors hover:border-[#087d80] hover:bg-[#087d80]"
          >
            Login
          </motion.button>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center rounded-lg border border-[#b9d3d7] bg-[#cfe0e3]/70 p-2 text-[#123744]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-lg border border-[#b9d3d7] bg-[#cfe0e3]/70 p-2 text-[#123744]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[#b9d3d7] bg-[#e2eff0] md:hidden"
          >
            <div className="flex flex-col gap-2 px-4 py-4">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                    activeId === item.id
                      ? 'bg-[#062f3d] text-[#e2eff0]'
                      : 'text-[#123744] hover:bg-[#cfe0e3]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handlePortalClick();
                }}
                className="mt-1 rounded-lg bg-[#062f3d] px-4 py-2.5 text-left text-sm font-semibold text-[#e2eff0]"
              >
                Login
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
