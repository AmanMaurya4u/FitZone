import { Link } from 'react-router-dom';
import { Award, ShieldCheck, Target, Users } from 'lucide-react';
import AnimatedCounter from '../components/AnimatedCounter';

export default function AboutPage() {
  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-14">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          OUR MISSION
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-5">
          ABOUT <span className="text-[#C6FF00]">FITZONE</span>
        </h1>
        <p className="text-neutral-400 text-lg leading-relaxed">
          Founded with a singular focus on measurable strength and longevity, FitZone
          blends competition-grade equipment, science-driven coaching, and seamless
          digital membership management.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
        {[
          { label: 'Active Members', value: 2400, suffix: '+' },
          { label: 'Transformations', value: 1850, suffix: '+' },
          { label: 'Certified Coaches', value: 18, suffix: '+' },
          { label: 'Training Area (Sq Ft)', value: 18000, suffix: '' },
        ].map((item, idx) => (
          <div key={idx} className="glass-card rounded-2xl p-6 border border-white/10">
            <div className="font-display text-4xl text-[#C6FF00]">
              <AnimatedCounter target={item.value} suffix={item.suffix} />
            </div>
            <div className="text-xs text-neutral-400 mt-1">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-16">
        {[
          {
            icon: Target,
            title: 'Purpose-Built Zones',
            desc: 'Dedicated Olympic lifting platforms, turf sprint tracks, and recovery bays.',
          },
          {
            icon: Users,
            title: 'Community First',
            desc: 'Train alongside supportive lifters and coaches who hold you accountable.',
          },
          {
            icon: Award,
            title: 'Verified Results',
            desc: 'Structured programming and monthly progress checkpoints built into your journey.',
          },
        ].map((card, i) => (
          <div key={i} className="glass-card rounded-2xl p-7 border border-white/10">
            <card.icon className="w-8 h-8 text-[#C6FF00] mb-4" />
            <h3 className="font-display text-2xl text-white mb-2">{card.title}</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-[#171B0A] to-[#121212] border border-[#C6FF00]/30 p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl text-white">
            READY TO TRAIN WITH US?
          </h2>
          <p className="text-sm text-neutral-300 mt-1">
            Pick a plan and activate your membership online in under 60 seconds.
          </p>
        </div>
        <Link
          to="/plans"
          className="px-7 py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition shrink-0"
        >
          View Membership Plans
        </Link>
      </div>
    </div>
  );
}
