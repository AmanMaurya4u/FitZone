import { Link, useNavigate } from 'react-router-dom';
import { Zap, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardSidebarLayout({
  navItems,
  activeTab,
  onTabChange,
  subtitle,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const initials = (user?.fullName || 'FZ')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-white">
      {/* Persistent 260px Desktop Sidebar / Responsive Top Bar on Mobile */}
      <aside className="lg:w-[260px] lg:min-h-screen bg-surface-secondary border-b lg:border-b-0 lg:border-r border-outline flex flex-col justify-between p-5 lg:p-6 shrink-0">
        <div className="flex flex-col gap-6 lg:gap-8">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-primary text-surface flex items-center justify-center shadow-neon">
                <Zap className="w-5 h-5 fill-current" />
              </span>
              <span className="font-display text-3xl tracking-wider text-white">
                FIT<span className="text-primary">ZONE</span>
              </span>
            </Link>

            <button
              onClick={handleLogout}
              className="lg:hidden p-2 rounded-lg bg-surface-elevated text-red-400"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <nav
            aria-label="Dashboard navigation"
            className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-primary-container text-primary'
                      : 'text-on-surface-secondary hover:text-white hover:bg-surface-elevated'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="hidden lg:flex flex-col gap-4 pt-6 border-t border-outline-subtle">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-on-surface-secondary hover:text-white hover:bg-surface-elevated transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>

          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-full bg-primary text-surface flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user?.fullName || 'FitZone Member'}
              </p>
              <p className="text-xs text-on-surface-secondary truncate">{subtitle}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] text-sm font-semibold text-red-400 hover:bg-surface-elevated transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Fluid Main Workspace */}
      <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-7xl w-full">{children}</main>
    </div>
  );
}
