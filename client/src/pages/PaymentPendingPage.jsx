import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';

export default function PaymentPendingPage() {
  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-8 border border-amber-400/30 text-center">
        <div className="w-16 h-16 rounded-full bg-amber-400/15 text-amber-400 flex items-center justify-center mx-auto mb-5">
          <Clock className="w-9 h-9" />
        </div>
        <h1 className="font-display text-4xl text-white">PAYMENT PENDING</h1>
        <p className="text-sm text-neutral-400 mt-2 mb-7">
          Your payment is currently being processed by the bank. Once confirmed via
          Razorpay, your membership will activate automatically in your dashboard.
        </p>
        <Link
          to="/dashboard"
          className="inline-block w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition"
        >
          Go to My Dashboard
        </Link>
      </div>
    </div>
  );
}
