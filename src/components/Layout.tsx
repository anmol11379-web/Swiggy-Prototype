import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarClock,
  ChefHat,
  Clock,
  Home,
  Moon,
  RotateCcw,
  ShoppingBag,
  Store,
  Sun,
  Users,
  UtensilsCrossed,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { useLectureGap } from '../store/LectureGapContext';
import type { UserRole } from '../types';
import { StudentOnboardingModal } from './StudentOnboardingModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentRole,
    currentUser,
    switchRole,
    resetDemoData,
    cart,
    toasts,
    dismissToast,
    orders,
  } = useLectureGap();
  const location = useLocation();
  const navigate = useNavigate();

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('swiggy_lecturegap_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('swiggy_lecturegap_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('swiggy_lecturegap_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const targets = Array.from(document.querySelectorAll('main section, .scroll-reveal'));
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      el.classList.add('scroll-reveal');
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);
  const readyOrdersCount = orders.filter(
    (o) => o.studentId === currentUser.id && o.status === 'READY'
  ).length;

  const handleRoleSwitch = (role: UserRole) => {
    switchRole(role);
    if (role === 'student') navigate('/student');
    if (role === 'restaurant') navigate('/restaurant');
    if (role === 'admin') navigate('/admin');
  };

  const navItems =
    currentRole === 'student'
      ? [
          { to: '/student', label: 'Home', icon: Home },
          { to: '/student/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
          { to: '/student/timetable', label: 'Timetable', icon: CalendarClock },
          { to: '/student/group', label: 'Break Together', icon: Users },
          {
            to: '/student/orders',
            label: 'Orders',
            icon: Clock,
            badge: readyOrdersCount > 0 ? readyOrdersCount : undefined,
          },
        ]
      : currentRole === 'restaurant'
      ? [
          { to: '/restaurant', label: 'Partner Dashboard', icon: ChefHat },
        ]
      : [
          { to: '/admin', label: 'Campus Operations & BI', icon: BarChart3 },
        ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F4] text-[#202124] overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Brand */}
          <Link
            to={currentRole === 'student' ? '/student' : currentRole === 'restaurant' ? '/restaurant' : '/admin'}
            className="flex items-center gap-1.5 sm:gap-2.5 group shrink-0 min-w-0"
          >
            <div className="flex h-7 w-7 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm transition-transform group-hover:scale-105 shrink-0">
              {/* Swiggy-inspired location pin mark */}
              <svg
                viewBox="0 0 32 32"
                className="h-4 w-4 sm:h-6 sm:w-6 fill-current"
                aria-hidden="true"
              >
                <path d="M16 3C10.48 3 6 7.48 6 13c0 7.15 8.56 15.16 9.53 16.05a.7.7 0 0 0 .94 0C17.44 28.16 26 20.15 26 13c0-5.52-4.48-10-10-10zm2.45 14.35c-1.26.74-2.96.65-4.38-.05a.75.75 0 0 1 .67-1.34c.96.48 2.09.56 2.95.05.54-.32.8-.84.66-1.34-.15-.53-.7-.85-1.92-1.16-1.49-.38-2.9-.98-3.32-2.46-.36-1.27.18-2.67 1.38-3.44 1.3-.83 3.04-.74 4.3-.08a.75.75 0 1 1-.7 1.33c-.86-.45-1.96-.5-2.79.02-.59.38-.85 1.02-.7 1.56.17.6.82.93 2.07 1.25 1.48.38 2.8.98 3.21 2.41.36 1.25-.21 2.55-1.43 3.25z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 sm:gap-2">
                <span className="font-display text-xs sm:text-lg font-extrabold tracking-tight text-[#202124] whitespace-nowrap">
                  Swiggy <span className="text-[#FC8019]">LectureGap</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-red-700 border border-red-200 whitespace-nowrap">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-600" />
                  </span>
                  <span className="hidden sm:inline">Demo Mode</span>
                  <span className="sm:hidden">Demo</span>
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#777777] hidden sm:block whitespace-nowrap">
                Beat the Bell. Not Your Break.
              </p>
            </div>
          </Link>

          {/* Desktop Role Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/student'
                  ? location.pathname === '/student' || location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#FFF3E8] text-[#FC8019]'
                      : 'text-[#555555] hover:bg-orange-50/50 hover:text-[#202124]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#198754] px-1.5 text-[11px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Role Switcher & Reset */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="flex items-center rounded-xl bg-[#FFF9F4] p-0.5 sm:p-1 border border-orange-100">
              <button
                type="button"
                onClick={() => handleRoleSwitch('student')}
                title="Student View"
                className={`flex items-center gap-1 rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  currentRole === 'student'
                    ? 'bg-[#FC8019] text-white shadow-xs'
                    : 'text-[#555555] hover:text-[#202124]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Student</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('restaurant')}
                title="Partner View"
                className={`flex items-center gap-1 rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  currentRole === 'restaurant'
                    ? 'bg-[#FC8019] text-white shadow-xs'
                    : 'text-[#555555] hover:text-[#202124]'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Partner</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('admin')}
                title="Admin View"
                className={`flex items-center gap-1 rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  currentRole === 'admin'
                    ? 'bg-[#FC8019] text-white shadow-xs'
                    : 'text-[#555555] hover:text-[#202124]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            </div>

            {currentRole === 'student' && (
              <Link
                to="/student/checkout"
                className="relative flex items-center gap-1 rounded-xl border border-orange-200 bg-white p-1.5 sm:px-3 sm:py-2 text-xs font-bold text-[#202124] hover:border-[#FC8019] transition-colors"
              >
                <ShoppingBag className="h-4 w-4 text-[#FC8019]" />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && (
                  <span className="flex h-4 min-w-4 sm:h-5 sm:min-w-5 items-center justify-center rounded-full bg-[#FC8019] px-1 sm:px-1.5 text-[10px] sm:text-[11px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 sm:p-2 text-xs font-medium text-[#555555] hover:border-orange-300 hover:text-[#FC8019] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#FC8019]" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              title="Reset Data"
              className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-xs font-medium text-[#777777] hover:border-orange-300 hover:text-[#FC8019] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6">
        <div key={location.pathname} className="animate-page-in">
          {children}
        </div>
      </main>
      <StudentOnboardingModal />

      {/* Sticky Student Cart Bar above Mobile Bottom Nav */}
      {currentRole === 'student' && cartCount > 0 && !location.pathname.includes('/checkout') && (
        <div className="sticky bottom-16 md:bottom-4 z-30 mx-auto w-full max-w-xl px-3 sm:px-4">
          <Link
            to="/student/checkout"
            className="flex items-center justify-between rounded-2xl bg-[#202124] px-4 py-3 sm:px-5 sm:py-3.5 text-white shadow-xl hover:bg-black transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} • ₹{cartTotal}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-300">Select your lecture break &amp; checkout</p>
              </div>
            </div>
            <span className="rounded-xl bg-[#FC8019] px-3 py-2 text-xs font-bold text-white">
              Checkout →
            </span>
          </Link>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      {currentRole === 'student' && (
        <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden items-center justify-around border-t border-orange-100 bg-white/95 backdrop-blur-md px-1 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/student'
                ? location.pathname === '/student' || location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                  active ? 'text-[#FC8019]' : 'text-[#777777]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-[64px]">
                  {item.label === 'Break Together' ? 'Squad' : item.label}
                </span>
                {item.badge && (
                  <span className="absolute top-0.5 right-2 h-2 w-2 rounded-full bg-[#198754]" />
                )}
              </Link>
            );
          })}
        </nav>
      )}

      {/* Footer */}
      <footer className="border-t border-orange-100 bg-white pt-5 pb-24 md:pb-5 mt-6 sm:mt-12">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 text-xs text-[#777777]">
          <p>
            <strong className="text-[#202124]">Swiggy LectureGap</strong> — Campus Scheduled Pickup
          </p>
          <p>Active Role: <strong className="text-[#FC8019] uppercase">{currentRole}</strong> ({currentUser.name})</p>
        </div>
      </footer>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-lg transition-all ${
              toast.type === 'success'
                ? 'border-emerald-200'
                : toast.type === 'error'
                ? 'border-red-200'
                : 'border-orange-200'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-[#198754] shrink-0 mt-0.5" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="h-5 w-5 text-[#FC8019] shrink-0 mt-0.5" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#202124]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#777777] mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
