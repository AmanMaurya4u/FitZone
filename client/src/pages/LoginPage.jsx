import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [rateLimitMsg, setRateLimitMsg] = useState('');
  const [twoFactorTempToken, setTwoFactorTempToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const { login, verifyTwoFactor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fromPath = location.state?.from?.pathname;

  useEffect(() => {
    if (retrySeconds <= 0) {
      setRateLimitMsg('');
      return;
    }
    const timer = setInterval(() => {
      setRetrySeconds((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retrySeconds]);

  const formatCountdown = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (retrySeconds > 0) return;

    setLoading(true);
    try {
      const data = await login({
        ...form,
        email: form.email.trim().toLowerCase(),
      });
      if (data.requiresTwoFactor) {
        setTwoFactorTempToken(data.tempToken);
        toast.success('Enter your 6-digit authenticator or recovery code.');
        return;
      }
      toast.success(data.message || 'Welcome back!');
      if (fromPath) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(data.user?.role && data.user.role !== 'user' ? '/admin/dashboard' : '/dashboard', {
          replace: true,
        });
      }
    } catch (err) {
      if (err?.response?.status === 429) {
        const headerRetry = Number(err.response.headers?.['retry-after']);
        const bodyRetry = Number(err.response.data?.retryAfterSeconds);
        const seconds = bodyRetry || headerRetry || 60;
        const msg =
          err.response.data?.message ||
          'Too many failed login attempts. Please wait before trying again.';
        setRetrySeconds(seconds);
        setRateLimitMsg(msg);
        toast.error(msg);
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-8 border border-white/10">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
            WELCOME BACK
          </span>
          <h1 className="font-display text-4xl text-white mt-1">MEMBER LOGIN</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Access your FitZone membership, receipts, and renewal options.
          </p>
        </div>

        {retrySeconds > 0 && (
          <div
            role="alert"
            className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 text-xs text-amber-200 flex items-start gap-3"
          >
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{rateLimitMsg}</p>
              <p className="mt-1 font-mono text-amber-300 tabular-nums">
                Try again in {formatCountdown(retrySeconds)}
              </p>
            </div>
          </div>
        )}

        {twoFactorTempToken ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setLoading(true);
              try {
                const data = await verifyTwoFactor({
                  tempToken: twoFactorTempToken,
                  code: twoFactorCode.trim(),
                });
                toast.success(data.message || 'Authenticated!');
                navigate(
                  data.user?.role && data.user.role !== 'user' ? '/admin/dashboard' : '/dashboard',
                  { replace: true }
                );
              } catch (err) {
                toast.error(getErrorMessage(err));
              } finally {
                setLoading(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Authenticator / Recovery Code
              </label>
              <input
                type="text"
                required
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="123456 or XXXX-XXXX"
                className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm font-mono focus:outline-none focus:border-[#C6FF00]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition shadow-neon disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify 2FA Code'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTwoFactorTempToken('');
                setTwoFactorCode('');
              }}
              className="w-full py-2 text-xs text-neutral-400 hover:text-white"
            >
              Back to password login
            </button>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-neutral-400">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#C6FF00] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0A0A0A] border border-outline text-white text-sm focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-secondary hover:text-white p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || retrySeconds > 0}
            className="w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#d8ff4d] transition shadow-neon disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>
              {retrySeconds > 0
                ? `Locked (${formatCountdown(retrySeconds)})`
                : loading
                ? 'Signing in...'
                : 'Sign In'}
            </span>
          </button>
        </form>
        )}

        <p className="text-center text-xs text-neutral-400 mt-6">
          New to FitZone?{' '}
          <Link to="/register" className="text-[#C6FF00] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
