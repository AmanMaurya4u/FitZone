import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import PlanCard from '../components/PlanCard';

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data } = await api.get('/public/plans');
        setPlans(data.plans || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          MEMBERSHIP PRICING
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          CHOOSE YOUR <span className="text-[#C6FF00]">MEMBERSHIP</span>
        </h1>
        <p className="text-neutral-400 text-sm">
          All memberships are stored in MongoDB, activated securely via Razorpay, and
          include automatic expiry &amp; renewal calculation.
        </p>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-[460px] rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center text-amber-400 text-sm">
          {error}
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan) => (
            <PlanCard key={plan._id} plan={plan} />
          ))}
        </div>
      )}

      {/* Facility Breakdown (Stitch Reference) */}
      <div className="mt-20 grid md:grid-cols-3 gap-6">
        {[
          {
            title: 'Gym Equipment Access',
            desc: 'Calibrated competition barbells, squat racks, and custom urethane dumbbells up to 60kg.',
          },
          {
            title: 'Workout Facilities',
            desc: '30m indoor sprint turf, Concept2 rowers, curved treadmills, and functional CrossFit rig.',
          },
          {
            title: 'Locker Access',
            desc: 'Private rain showers, digital lockers, steam recovery suites, and hydration stations.',
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-surface-secondary border border-outline p-6"
          >
            <h3 className="font-display text-2xl text-white mb-2">{item.title}</h3>
            <p className="text-sm text-on-surface-secondary leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
