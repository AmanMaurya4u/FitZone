import { Link, useLocation } from 'react-router-dom';
import { XCircle, RotateCcw } from 'lucide-react';

export default function PaymentFailedPage() {
  const { state } = useLocation();
  const reason =
    state?.reason || 'The transaction could not be completed. No membership was activated.';

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-8 border border-red-500/30 text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center mx-auto mb-5">
          <XCircle className="w-9 h-9" />
        </div>
        <h1 className="font-display text-4xl text-white">PAYMENT FAILED</h1>
        <p className="text-sm text-neutral-400 mt-2 mb-7">{reason}</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/plans"
            className="flex-1 py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#d8ff4d] transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </Link>
          <Link
            to="/contact"
            className="flex-1 py-3.5 rounded-xl bg-white/10 text-white font-semibold text-sm flex items-center justify-center hover:bg-white/15 transition"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
