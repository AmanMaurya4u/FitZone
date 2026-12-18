import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.devResetToken) {
        setDevToken(data.devResetToken);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-8 border border-white/10">
        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-display text-4xl text-white">FORGOT PASSWORD</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Enter your registered email to receive a password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition shadow-neon disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Request Reset Link'}
          </button>
        </form>

        {devToken && (
          <div className="mt-5 p-4 rounded-xl bg-[#C6FF00]/10 border border-[#C6FF00]/30 text-xs">
            <p className="text-[#C6FF00] font-semibold mb-1">Development Reset Link:</p>
            <Link
              to={`/reset-password/${devToken}`}
              className="underline text-white break-all"
            >
              Click here to reset password
            </Link>
          </div>
        )}

        <p className="text-center text-xs text-neutral-400 mt-6">
          Remembered your password?{' '}
          <Link to="/login" className="text-[#C6FF00] hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}
