import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, Menu, Settings, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { LiveISTClock } from './LiveISTClock';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  isAdmin: boolean;
}

export function Navbar({ isAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isUserLoggedIn } = useAuth();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1 text-sm font-medium py-5 border-b-2 transition-colors whitespace-nowrap ${
      isActive
        ? 'border-[#EA580C] text-[#0F172A] font-semibold'
        : 'border-transparent text-slate-600 hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Left: Brand + Vertical Divider */}
          <div className="flex items-center gap-5">
            <Link to="/" className="shrink-0">
              <BrandLogo />
            </Link>

            <div className="hidden lg:block h-7 w-px bg-slate-200" />

            {/* Center Nav Links */}
            <nav className="hidden lg:flex items-center gap-6">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/news" className={navLinkClass}>
                News Feed
              </NavLink>
              <NavLink to="/study-desk" className={navLinkClass}>
                My Study Desk
              </NavLink>
              <NavLink to="/subjects" className={navLinkClass}>
                Subjects
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </NavLink>
            </nav>
          </div>

          {/* Right: Live IST Clock, Theme Toggle, My Study Desk / Sign In + Admin */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <LiveISTClock />
            </div>
            <ThemeToggle />
            <div className="hidden md:flex items-center gap-2">
              <Link
                to={isUserLoggedIn ? '/study-desk' : '/login'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#C2410C] transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                {isUserLoggedIn ? `My Study Desk (${user?.name.split(' ')[0]})` : 'My Study Desk'}
              </Link>
              <Link
                to={isAdmin ? '/admin' : '/admin/login'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <Settings className="h-3.5 w-3.5 text-slate-500" />
                {isAdmin ? 'Admin Desk' : 'Admin'}
              </Link>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-slate-800"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 py-4 space-y-3">
            <div className="sm:hidden">
              <LiveISTClock />
            </div>
            <div className="flex flex-col space-y-1">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-700 hover:text-[#EA580C]">
                Home
              </NavLink>
              <NavLink to="/news" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-700 hover:text-[#EA580C]">
                News Feed
              </NavLink>
              <NavLink to="/study-desk" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-700 hover:text-[#EA580C]">
                My Study Desk
              </NavLink>
              <NavLink to="/subjects" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-700 hover:text-[#EA580C]">
                Subjects
              </NavLink>
            </div>
            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
              <Link
                to={isUserLoggedIn ? '/study-desk' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white"
              >
                <User className="h-3.5 w-3.5" />
                {isUserLoggedIn ? `My Study Desk (${user?.name.split(' ')[0]})` : 'Sign In / Study Desk'}
              </Link>
              <Link
                to={isAdmin ? '/admin' : '/admin/login'}
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                <Settings className="h-3.5 w-3.5" />
                {isAdmin ? 'Admin Desk' : 'Admin'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
