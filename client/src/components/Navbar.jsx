import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Dumbbell, User, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/workouts', label: 'Workouts' },
  { to: '/exercises', label: 'Exercises' },
  { to: '/nutrition', label: 'Nutrition' },
  { to: '/progress', label: 'Progress' },
  { to: '/plans', label: 'Plans' },
  { to: '/trainers', label: 'Trainers' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0A0A0A]/95 backdrop-blur-md border-b border-white/10 shadow-lg'
          : 'bg-gradient-to-b from-[#0A0A0A]/90 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-lg bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center shadow-neon group-hover:scale-105 transition-transform">
            <Dumbbell className="w-6 h-6 stroke-[2.4]" />
          </div>
          <span className="font-display text-3xl tracking-wider text-white">
            FIT<span className="text-[#C6FF00]">ZONE</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-sm font-medium tracking-wide transition-colors ${
                  isActive
                    ? 'text-[#C6FF00]'
                    : 'text-neutral-300 hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to={isAdmin ? '/admin/dashboard' : '/dashboard'}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-white transition"
              >
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4 text-[#C6FF00]" />
                ) : (
                  <User className="w-4 h-4 text-[#C6FF00]" />
                )}
                <span>{user?.fullName?.split(' ')[0] || 'Dashboard'}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2.5 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 text-neutral-300 hover:text-red-400 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-semibold text-neutral-200 hover:text-[#C6FF00] transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-lg bg-[#C6FF00] text-[#0A0A0A] text-sm font-bold tracking-wide hover:bg-[#d8ff4d] shadow-neon transition"
              >
                Join Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden bg-[#0F0F0F] border-b border-white/10 px-4 pb-6 pt-2 space-y-2">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[#C6FF00]/15 text-[#C6FF00]'
                    : 'text-neutral-300 hover:bg-white/5'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={isAdmin ? '/admin/dashboard' : '/dashboard'}
                  onClick={() => setOpen(false)}
                  className="w-full py-2.5 rounded-lg bg-[#C6FF00] text-[#0A0A0A] font-bold text-center text-sm"
                >
                  {isAdmin ? 'Admin Dashboard' : 'My Dashboard'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-lg bg-white/5 text-red-400 font-semibold text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="w-full py-2.5 rounded-lg bg-white/5 text-white font-semibold text-center text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="w-full py-2.5 rounded-lg bg-[#C6FF00] text-[#0A0A0A] font-bold text-center text-sm"
                >
                  Join Now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
