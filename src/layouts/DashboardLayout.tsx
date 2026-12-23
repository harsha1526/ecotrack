import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bot,
  Car,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
  Utensils,
  X,
  Zap,
  AlertCircle,
} from 'lucide-react';
import { EcoTrackLogo } from '../components/EcoTrackLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/ecobot', label: 'EcoBot AI', icon: Bot },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Track Emissions',
    items: [
      { to: '/track/transportation', label: 'Transportation', icon: Car },
      { to: '/track/food', label: 'Food & Diet', icon: Utensils },
      { to: '/track/energy', label: 'Home Energy', icon: Zap },
      { to: '/history', label: 'Activity History', icon: History },
    ],
  },
  {
    label: 'Goals & Reports',
    items: [
      { to: '/budget', label: 'Carbon Budget', icon: Gauge },
      { to: '/achievements', label: 'Achievements', icon: Award },
      { to: '/reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/ecobot': 'EcoBot Assistant',
  '/analytics': 'Historical Analytics',
  '/track/transportation': 'Transportation Tracking',
  '/track/food': 'Food Consumption Tracking',
  '/track/energy': 'Household Energy Tracking',
  '/history': 'Activity History',
  '/budget': 'Carbon Budget',
  '/achievements': 'Achievements & Streaks',
  '/reports': 'Sustainability Reports',
  '/profile': 'User Profile',
  '/settings': 'Settings & Factors',
};

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [verifMessage, setVerifMessage] = useState<string | null>(null);
  const { user, profile, isDemoMode, logout, resendVerification, dataError } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'EcoTrack';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setVerifMessage('Verification email sent. Check your inbox and reload after verifying.');
    } catch {
      setVerifMessage('Could not send verification email right now. Please wait a moment and try again.');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <NavLink to="/dashboard" onClick={() => setSidebarOpen(false)}>
          <EcoTrackLogo size={26} />
        </NavLink>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-emerald-50 text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="px-3 py-2">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            {profile?.fullName || user?.displayName || 'EcoTrack User'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {isDemoMode ? 'Sample Demo Workspace' : user?.email || ''}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{isDemoMode ? 'Exit demo mode' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1210] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 bg-white dark:bg-[#111A17] border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[82vw] bg-white dark:bg-[#111A17] border-r border-slate-200 dark:border-slate-800 h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#111A17] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500">EcoTrack</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <NavLink
              to="/track/transportation"
              className="px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Log activity
            </NavLink>
          </div>
        </header>

        {/* Contextual banners (only when relevant) */}
        {isDemoMode && (
          <div className="px-4 sm:px-6 lg:px-8 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span>
              Viewing sample demo workspace. Changes stay local to this browser session until you sign in with Firebase.
            </span>
            <NavLink to="/login" className="font-semibold underline underline-offset-2 whitespace-nowrap">
              Sign in to save data
            </NavLink>
          </div>
        )}

        {!isDemoMode && user && !user.emailVerified && (
          <div className="px-4 sm:px-6 lg:px-8 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Please verify your email address ({user.email}) to enable saving records to Firestore.
              {verifMessage && <span className="ml-1 font-medium">{verifMessage}</span>}
            </span>
            <button
              type="button"
              onClick={() => void handleResendVerification()}
              className="font-semibold underline underline-offset-2 whitespace-nowrap"
            >
              Resend email
            </button>
          </div>
        )}

        {dataError && (
          <div className="px-4 sm:px-6 lg:px-8 py-2.5 bg-red-50 dark:bg-red-950/30 border-b border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-300">
            {dataError}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
