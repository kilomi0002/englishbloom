import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home,
  BookOpen,
  Link2,
  MessageCircle,
  Headphones,
  Menu,
  X,
  Star,
} from 'lucide-react';
import { useProgressStore } from '../store/useProgressStore';

const navItems = [
  { to: '/', label: '首页', icon: Home },
  { to: '/patterns', label: '句型练习', icon: BookOpen },
  { to: '/collocations', label: '短语搭配', icon: Link2 },
  { to: '/dialogue', label: '情景对话', icon: MessageCircle },
  { to: '/listening', label: '听力训练', icon: Headphones },
];

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const totalStars = useProgressStore((s) => s.totalStars);
  const streak = useProgressStore((s) => s.streak);

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Desktop navbar */}
      <nav className="hidden md:flex items-center justify-between px-6 py-3 bg-gradient-to-r from-pink via-pink to-pink-light text-white shadow-md sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <div className="text-xl font-bold tracking-wide flex items-center gap-1">
            EnglishBloom 🌸
          </div>
          <div className="flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-white/25 text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/15 hover:text-white'
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1 bg-white/20 px-3 py-1.5 rounded-full">
            <Star size={14} className="text-yellow-300" fill="currentColor" />
            <span className="font-semibold">{totalStars}</span>
          </div>
          <div className="flex items-center gap-1 bg-white/20 px-3 py-1.5 rounded-full">
            🔥 <span className="font-semibold">{streak}天</span>
          </div>
        </div>
      </nav>

      {/* Mobile navbar top bar */}
      <nav className="md:hidden flex items-center justify-between px-4 py-3 bg-gradient-to-r from-pink to-pink-light text-white shadow-md sticky top-0 z-50">
        <div className="text-lg font-bold flex items-center gap-1">
          EnglishBloom 🌸
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full text-xs">
            <Star size={12} className="text-yellow-300" fill="currentColor" />
            <span className="font-semibold">{totalStars}</span>
          </div>
          <div className="flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full text-xs">
            🔥 <span className="font-semibold">{streak}天</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Mobile dropdown menu */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="md:hidden bg-white border-b border-pink-light/50 shadow-lg px-4 py-2 flex flex-col gap-1"
        >
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-pink-light text-pink'
                    : 'text-text hover:bg-pink-light/30'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </motion.div>
      )}

      {/* Main content */}
      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-pink-light/50 shadow-lg z-50 flex items-center justify-around px-2 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-xs transition-all duration-200 ${
                isActive
                  ? 'text-pink font-semibold'
                  : 'text-text-light hover:text-text'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom spacing for mobile */}
      <div className="md:hidden h-16" />
    </div>
  );
}
