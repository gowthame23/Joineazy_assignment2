import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar, WakeupBanner } from './ui';

export function AppShell({ children, title, breadcrumbs = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isProfessor = user?.role === 'professor';

  // One entry per real page. The dashboard is where the course grid lives, so it
  // stays highlighted inside course and assignment pages too.
  const navItems = isProfessor
    ? [{ label: 'Dashboard', path: '/professor', icon: LayoutDashboard }]
    : [{ label: 'Dashboard', path: '/student', icon: LayoutDashboard }];

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between bg-ink text-white select-none">
      <div>
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/10">
          <Link
            to={isProfessor ? '/professor' : '/student'}
            className="flex items-center gap-3 focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center font-display font-extrabold text-white text-base shadow-sm">
              J
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg leading-none tracking-tight text-white">
                Joineazy
              </span>
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mt-0.5">
                {isProfessor ? 'Faculty Portal' : 'Student Portal'}
              </span>
            </div>
          </Link>

          {/* Close button on mobile drawer */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            // Match exact path for dashboard, or subpath
            const isActive =
              location.pathname === item.path ||
              location.pathname.startsWith(`${item.path}/`);

            return (
              <NavLink
                key={idx}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white/10 text-white font-semibold shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r" />
                )}
                <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Card & Logout at bottom */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10 mb-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <Avatar name={user?.name || ''} size="sm" />
            <div className="truncate">
              <div className="text-xs font-semibold text-white truncate">
                {user?.name}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {user?.email}
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
              isProfessor
                ? 'bg-accent/20 text-accent border border-accent/30'
                : 'bg-primary/20 text-primary-tint border border-primary/30'
            }`}
          >
            {user?.role}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text">
      <WakeupBanner />

      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar: w-64 */}
        <aside className="hidden md:flex md:w-64 md:shrink-0 flex-col border-r border-slate-800">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer (backdrop + panel) */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden flex"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="fixed inset-0 bg-ink/60 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-72 max-w-full bg-ink h-full shadow-2xl flex flex-col">
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Top Bar */}
          <header className="h-16 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open sidebar menu"
                className="md:hidden p-2 -ml-2 text-text-2 hover:text-text rounded-lg hover:bg-canvas focus:outline-none"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Breadcrumbs */}
              {breadcrumbs.length > 0 ? (
                <nav className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm text-text-3" aria-label="Breadcrumb">
                  {breadcrumbs.map((b, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                      {b.path ? (
                        <Link
                          to={b.path}
                          className="hover:text-text transition-colors truncate shrink-0 max-w-[80px] sm:max-w-xs"
                        >
                          {b.label}
                        </Link>
                      ) : (
                        <span className="font-semibold text-text truncate min-w-0 sm:max-w-md">
                          {b.label}
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              ) : (
                title && (
                  <h1 className="text-lg sm:text-xl font-display font-bold text-text truncate">
                    {title}
                  </h1>
                )
              )}
            </div>

            {/* Top right quick user info */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline-block text-xs font-medium text-text-2">
                {user?.name}
              </span>
              <Avatar name={user?.name || ''} size="sm" />
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export default AppShell;
