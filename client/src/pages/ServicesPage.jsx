import { Link } from 'react-router-dom';
import { Flame, ArrowRight } from 'lucide-react';
import { GYM_FACILITIES, TRAINING_PROGRAMS } from '../data/staticContent';

export default function ServicesPage() {
  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-14">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          SERVICES &amp; PROGRAMS
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          TRAINING <span className="text-[#C6FF00]">DISCIPLINES</span>
        </h1>
        <p className="text-neutral-400">
          Whether your goal is maximal strength, fat loss, athletic conditioning, or
          mobility, our coaches and zones are structured to deliver measurable gains.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
        {TRAINING_PROGRAMS.map((prog, idx) => (
          <div
            key={idx}
            className="glass-card rounded-2xl p-6 border border-white/10 hover:border-[#C6FF00]/50 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center mb-4">
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-xs text-[#C6FF00] font-semibold mb-1">
              {prog.level} • {prog.duration}
            </div>
            <h3 className="font-display text-2xl text-white mb-2">{prog.title}</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">{prog.desc}</p>
          </div>
        ))}
      </div>

      <h2 className="font-display text-4xl text-white mb-8">FACILITY ZONES</h2>
      <div className="grid sm:grid-cols-2 gap-6 mb-12">
        {GYM_FACILITIES.map((fac, idx) => (
          <div
            key={idx}
            className="group relative rounded-2xl overflow-hidden border border-white/10 h-72"
          >
            <img
              src={fac.image}
              alt={fac.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <h3 className="font-display text-3xl text-white">{fac.name}</h3>
              <p className="text-sm text-neutral-300 mt-1">{fac.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center">
        <Link
          to="/plans"
          className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition shadow-neon"
        >
          <span>Explore Membership Plans</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
