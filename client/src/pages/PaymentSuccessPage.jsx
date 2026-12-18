import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Download, ArrowRight } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function PaymentSuccessPage() {
  const { state } = useLocation();
  const payment = state?.payment;
  const membership = state?.membership;
  const plan = state?.plan;

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg glass-card rounded-2xl p-8 border border-[#C6FF00]/40 text-center">
        <div className="w-16 h-16 rounded-full bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-display text-4xl text-white">PAYMENT SUCCESSFUL!</h1>
        <p className="text-sm text-neutral-400 mt-2 mb-6">
          Your FitZone membership has been verified and activated.
        </p>

        {payment && (
          <div className="text-left bg-[#0A0A0A] rounded-xl p-5 border border-white/10 space-y-2.5 text-sm mb-7">
            <div className="flex justify-between">
              <span className="text-neutral-400">Plan</span>
              <span className="font-semibold text-white">{plan?.name || 'Membership'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Amount Paid</span>
              <span className="font-bold text-[#C6FF00]">
                ₹{Number(payment.amount).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Receipt #</span>
              <span className="text-white font-mono text-xs">{payment.receiptNumber}</span>
            </div>
            {membership?.expiryDate && (
              <div className="flex justify-between">
                <span className="text-neutral-400">Valid Until</span>
                <span className="text-white">
                  {new Date(membership.expiryDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          {payment?._id && (
            <a
              href={`${API_URL}/payments/${payment._id}/receipt`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4 text-[#C6FF00]" />
              <span>Download Receipt</span>
            </a>
          )}
          <Link
            to="/dashboard"
            className="flex-1 py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#d8ff4d] transition"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
