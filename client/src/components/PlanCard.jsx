import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PlanCard({ plan }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleBuyNow = () => {
    const checkoutPath = `/checkout/${plan._id || plan.slug}`;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: checkoutPath } } });
      return;
    }
    navigate(checkoutPath, { state: { plan } });
  };

  return (
    <div
      className={`relative rounded-2xl p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 ${
        plan.isRecommended
          ? 'bg-gradient-to-b from-[#171B0A] to-[#111111] neon-border-glow'
          : 'glass-card hover:border-white/25'
      }`}
    >
      {plan.isRecommended && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#C6FF00] text-[#0A0A0A] text-xs font-extrabold tracking-wider flex items-center gap-1.5 shadow-neon">
          <Sparkles className="w-3.5 h-3.5" />
          RECOMMENDED
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C6FF00]">
            {plan.durationMonths} {plan.durationMonths === 1 ? 'Month' : 'Months'}
          </span>
        </div>

        <h3 className="font-display text-3xl tracking-wide text-white mb-2">
          {plan.name}
        </h3>
        <p className="text-sm text-neutral-400 mb-6 min-h-[40px]">
          {plan.description}
        </p>

        <div className="flex items-baseline gap-1.5 mb-6 pb-6 border-b border-outline">
          <span className="font-display text-5xl text-white tabular-nums">
            ₹{Number(plan.price).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-on-surface-secondary">
            / {plan.durationMonths} {plan.durationMonths === 1 ? 'month' : 'months'}
          </span>
        </div>

        <ul className="space-y-3 mb-8">
          {(plan.features || []).map((feat, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-300">
              <Check className="w-4 h-4 text-[#C6FF00] shrink-0 mt-0.5" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={handleBuyNow}
        className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
          plan.isRecommended
            ? 'bg-[#C6FF00] text-[#0A0A0A] hover:bg-[#d8ff4d] shadow-neon'
            : 'bg-white/10 text-white hover:bg-[#C6FF00] hover:text-[#0A0A0A]'
        }`}
      >
        <span>Buy Now</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
