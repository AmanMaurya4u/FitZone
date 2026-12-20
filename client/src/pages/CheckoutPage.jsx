import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ShieldCheck, Lock, Check, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { normalizeIndianMobile } from '../utils/phone';

export default function CheckoutPage() {
  const { planId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [plan, setPlan] = useState(location.state?.plan || null);
  const [loadingPlan, setLoadingPlan] = useState(!location.state?.plan);
  const [processing, setProcessing] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (plan) return;
    const fetchPlan = async () => {
      try {
        const { data } = await api.get(`/public/plans/${planId}`);
        setPlan(data.plan);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not load membership plan.'));
        navigate('/plans');
      } finally {
        setLoadingPlan(false);
      }
    };
    fetchPlan();
  }, [planId, plan, navigate]);

  const handlePayNow = async () => {
    if (!window.Razorpay) {
      toast.error('Razorpay SDK failed to load. Please refresh the page.');
      return;
    }

    setProcessing(true);
    try {
      // 1. Fetch latest authenticated user details & create Razorpay order on backend
      const [{ data: meData }, { data: orderData }] = await Promise.all([
        api.get('/auth/me'),
        api.post('/payments/create-order', {
          planId: plan._id,
          ...(appliedCoupon?.couponCode && { couponCode: appliedCoupon.couponCode }),
        }),
      ]);

      const activeUser = meData?.user || user;
      const prefillName = orderData.customer?.name || activeUser?.fullName || '';
      const prefillEmail = orderData.customer?.email || activeUser?.email || '';
      const prefillContact =
        orderData.customer?.contact || normalizeIndianMobile(activeUser?.mobile);

      const options = {
        key: orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'FitZone Fitness Club',
        description: `${plan.name} (${plan.durationMonths} Month${
          plan.durationMonths > 1 ? 's' : ''
        })`,
        order_id: orderData.order.id,
        ...(orderData.customer?.id && { customer_id: orderData.customer.id }),
        remember_customer: false,
        prefill: {
          name: prefillName,
          email: prefillEmail,
          contact: prefillContact,
        },
        theme: {
          color: '#C6FF00',
        },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verifyRes.data.success) {
              navigate('/payment-success', {
                replace: true,
                state: {
                  payment: verifyRes.data.payment,
                  membership: verifyRes.data.membership,
                  plan,
                },
              });
            } else if (verifyRes.data.status === 'pending') {
              navigate('/payment-pending', {
                replace: true,
                state: { payment: verifyRes.data.payment },
              });
            }
          } catch (verifyErr) {
            toast.error(getErrorMessage(verifyErr));
            navigate('/payment-failed', {
              replace: true,
              state: { reason: getErrorMessage(verifyErr) },
            });
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await api.post('/payments/failed', {
                razorpay_order_id: orderData.order.id,
                reason: 'Checkout modal closed before payment completion',
              });
            } catch {
              // ignore secondary error
            }
            setProcessing(false);
            toast.error('Payment cancelled.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        try {
          await api.post('/payments/failed', {
            razorpay_order_id: orderData.order.id,
            reason: resp?.error?.description || 'Payment failed at gateway',
          });
        } catch {
          // ignore
        }
        navigate('/payment-failed', {
          replace: true,
          state: { reason: resp?.error?.description || 'Payment failed' },
        });
      });

      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setProcessing(false);
    }
  };

  if (loadingPlan) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#C6FF00] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!plan) return null;

  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          SECURE CHECKOUT
        </span>
        <h1 className="font-display text-5xl text-white mt-1">
          COMPLETE YOUR <span className="text-[#C6FF00]">MEMBERSHIP</span>
        </h1>
      </div>

      <div className="grid md:grid-cols-5 gap-8">
        <div className="md:col-span-3 glass-card rounded-2xl p-6 sm:p-8 border border-white/10">
          <h2 className="font-display text-2xl text-white mb-4">MEMBER DETAILS</h2>
          <div className="space-y-3 text-sm mb-8 p-4 rounded-xl bg-[#0A0A0A] border border-white/10">
            <div className="flex justify-between">
              <span className="text-neutral-400">Name</span>
              <span className="font-medium text-white">{user?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Email</span>
              <span className="font-medium text-white">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Mobile</span>
              <span className="font-medium text-white">{user?.mobile}</span>
            </div>
          </div>

          <h3 className="font-display text-2xl text-white mb-3">INCLUDED BENEFITS</h3>
          <ul className="space-y-2.5 mb-6">
            {(plan.features || []).map((f, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-300">
                <Check className="w-4 h-4 text-[#C6FF00] shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 text-xs text-neutral-400 pt-4 border-t border-white/10">
            <ShieldCheck className="w-4 h-4 text-[#C6FF00]" />
            <span>
              256-bit encrypted Razorpay Test Mode checkout. Your membership activates
              automatically after signature verification.
            </span>
          </div>
        </div>

        <div className="md:col-span-2 glass-card rounded-2xl p-6 border border-[#C6FF00]/40 h-fit">
          <h2 className="font-display text-2xl text-white mb-4">ORDER SUMMARY</h2>
          <div className="space-y-3 text-sm pb-5 border-b border-white/10">
            <div className="flex justify-between">
              <span className="text-neutral-400">Plan</span>
              <span className="font-semibold text-white">{plan.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Duration</span>
              <span className="text-white">
                {plan.durationMonths} {plan.durationMonths === 1 ? 'Month' : 'Months'}
              </span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-[#C6FF00]">
                <span>Coupon ({appliedCoupon.couponCode})</span>
                <span>-₹{Number(appliedCoupon.discountAmount).toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-400">Taxes</span>
              <span className="text-white">Included</span>
            </div>
          </div>

          <div className="flex gap-2 py-4 border-b border-white/10">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Promo coupon code"
              className="flex-1 px-3 py-2 rounded-xl bg-[#0A0A0A] border border-white/10 text-xs text-white font-mono uppercase focus:outline-none focus:border-[#C6FF00]"
            />
            <button
              type="button"
              disabled={validatingCoupon || !couponInput.trim()}
              onClick={async () => {
                setValidatingCoupon(true);
                try {
                  const { data } = await api.post('/public/validate-coupon', {
                    planId: plan._id,
                    couponCode: couponInput.trim(),
                  });
                  setAppliedCoupon(data);
                  toast.success(`Coupon ${data.couponCode} applied!`);
                } catch (err) {
                  setAppliedCoupon(null);
                  toast.error(getErrorMessage(err));
                } finally {
                  setValidatingCoupon(false);
                }
              }}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white disabled:opacity-50"
            >
              {validatingCoupon ? '...' : 'Apply'}
            </button>
          </div>

          <div className="flex items-baseline justify-between py-5">
            <span className="text-sm font-semibold text-neutral-300">Total Payable</span>
            <span className="font-display text-4xl text-[#C6FF00]">
              ₹{Number(appliedCoupon ? appliedCoupon.finalAmount : plan.price).toLocaleString('en-IN')}
            </span>
          </div>

          <button
            onClick={handlePayNow}
            disabled={processing}
            className="w-full py-4 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-[#d8ff4d] transition shadow-neon disabled:opacity-60"
          >
            <CreditCard className="w-4 h-4" />
            <span>{processing ? 'Opening Razorpay...' : 'Pay with Razorpay'}</span>
          </button>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
            <Lock className="w-3 h-3" />
            <span>Powered by Razorpay</span>
          </div>
          <p className="mt-2 text-[11px] text-center text-neutral-500 leading-relaxed">
            If Razorpay shows a previously saved number under &ldquo;Using as&rdquo;,
            click it inside the Razorpay window to switch accounts.
          </p>
        </div>
      </div>
    </div>
  );
}
