import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Dumbbell,
  Flame,
  ShieldCheck,
  Star,
  Zap,
} from 'lucide-react';
import api from '../services/api';
import AnimatedCounter from '../components/AnimatedCounter';
import PlanCard from '../components/PlanCard';
import BMICalculatorWidget from '../components/BMICalculatorWidget';
import ContactFormWidget from '../components/ContactFormWidget';
import { useWebsiteContent } from '../hooks/useWebsiteContent';
import {
  WHY_CHOOSE_US,
  GYM_FACILITIES,
  TRAINING_PROGRAMS,
  TESTIMONIALS,
  FAQS,
} from '../data/staticContent';

export default function HomePage() {
  const cms = useWebsiteContent();
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    const loadPublicData = async () => {
      try {
        const [plansRes, trainersRes, galleryRes] = await Promise.all([
          api.get('/public/plans'),
          api.get('/public/trainers'),
          api.get('/public/gallery'),
        ]);
        setPlans(plansRes.data.plans || []);
        setTrainers((trainersRes.data.trainers || []).slice(0, 4));
        setGallery((galleryRes.data.items || []).slice(0, 6));
      } catch {
        // Backend may not be connected to MongoDB yet; sections handle empty state cleanly
      }
    };
    loadPublicData();
  }, []);

  return (
    <div className="overflow-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[92vh] flex items-center -mt-20 pt-20">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/85 to-[#0A0A0A]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C6FF00]/15 border border-[#C6FF00]/40 text-[#C6FF00] text-xs font-bold tracking-widest uppercase mb-6">
              <Zap className="w-3.5 h-3.5" />
              {cms.heroBadge || 'FITZONE PERFORMANCE CLUB'}
            </div>

            {cms.announcementActive && cms.announcementText && (
              <div className="mb-5 px-4 py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] text-xs font-bold tracking-wide inline-block">
                {cms.announcementText}
              </div>
            )}

            <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl leading-[0.95] tracking-wide text-white mb-6">
              {cms.heroTitle || (
                <>
                  BUILD YOUR <span className="text-[#C6FF00]">STRONGEST</span> SELF
                </>
              )}
            </h1>

            <p className="text-neutral-300 text-base sm:text-lg max-w-xl leading-relaxed mb-9">
              {cms.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="px-8 py-4 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-extrabold text-sm tracking-wide hover:bg-[#d8ff4d] transition shadow-neon-strong flex items-center gap-2"
              >
                <span>Join Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/plans"
                className="px-8 py-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm tracking-wide transition"
              >
                Explore Membership
              </Link>
            </div>
          </motion.div>

          {/* Animated Stats Strip */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl">
            {[
              { label: 'Active Members', value: 2400, suffix: '+' },
              { label: 'Pro Equipment Stations', value: 150, suffix: '+' },
              { label: 'Certified Coaches', value: 18, suffix: '+' },
              { label: 'Sq. Ft. Training Floor', value: 18000, suffix: '' },
            ].map((stat, i) => (
              <div
                key={i}
                className="glass-card rounded-xl p-4 border border-white/10"
              >
                <div className="font-display text-3xl sm:text-4xl text-[#C6FF00]">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-xs text-neutral-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. ABOUT FITZONE */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <img
              src="https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80"
              alt="About FitZone"
              className="rounded-2xl object-cover w-full h-[420px] border border-white/10"
            />
            <div className="absolute -bottom-5 -right-5 hidden sm:block glass-card p-5 rounded-2xl border border-[#C6FF00]/40">
              <div className="font-display text-3xl text-[#C6FF00]">10+ YEARS</div>
              <div className="text-xs text-neutral-300">Coaching Excellence</div>
            </div>
          </motion.div>

          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              ABOUT FITZONE
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2 mb-5">
              ENGINEERED FOR RELENTLESS PROGRESS
            </h2>
            <p className="text-neutral-400 leading-relaxed mb-6">
              FitZone is more than a gym floor—it is a performance ecosystem. Every zone
              is purpose-built with competition-grade iron, turf conditioning lanes,
              and dedicated recovery suites so you can push harder and recover smarter.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 mb-7">
              <div className="p-4 rounded-xl bg-[#121212] border border-white/10 flex items-start gap-3">
                <Dumbbell className="w-5 h-5 text-[#C6FF00] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-white">Pro Biomechanics</h4>
                  <p className="text-xs text-neutral-400 mt-1">
                    Calibrated racks, plates, and ergonomic machines.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#121212] border border-white/10 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#C6FF00] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-white">Zero Hidden Fees</h4>
                  <p className="text-xs text-neutral-400 mt-1">
                    Transparent plans with instant Razorpay activation.
                  </p>
                </div>
              </div>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#C6FF00] hover:underline"
            >
              <span>Discover Our Story</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. WHY CHOOSE US */}
      <section className="py-20 bg-[#0F0F0F] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              WHY CHOOSE US
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              THE FITZONE STANDARD
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map((item, idx) => (
              <div
                key={idx}
                className="glass-card rounded-2xl p-6 border border-white/10 hover:border-[#C6FF00]/50 transition group"
              >
                <div className="text-xs font-bold text-[#C6FF00] uppercase tracking-wider mb-3">
                  {item.metric}
                </div>
                <h3 className="font-display text-2xl text-white mb-2 group-hover:text-[#C6FF00] transition">
                  {item.title}
                </h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. GYM FACILITIES */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              WORLD-CLASS ZONES
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              GYM FACILITIES
            </h2>
          </div>
          <Link
            to="/gallery"
            className="text-sm font-semibold text-[#C6FF00] hover:underline flex items-center gap-1.5"
          >
            View Full Gallery <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GYM_FACILITIES.map((fac, idx) => (
            <div
              key={idx}
              className="group relative rounded-2xl overflow-hidden border border-white/10 h-80"
            >
              <img
                src={fac.image}
                alt={fac.name}
                className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />
              <div className="absolute bottom-0 p-5">
                <h3 className="font-display text-2xl text-white">{fac.name}</h3>
                <p className="text-xs text-neutral-300 mt-1">{fac.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. TRAINING PROGRAMS */}
      <section className="py-20 bg-[#0F0F0F] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              TRAINING PROGRAMS
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              FOUR SPECIALIZED TRAINING ZONES
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRAINING_PROGRAMS.map((prog, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#141414] border border-white/10 p-6 hover:border-[#C6FF00]/50 transition"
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
        </div>
      </section>

      {/* 6. PROFESSIONAL TRAINERS */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              MEET THE COACHES
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              PROFESSIONAL TRAINERS
            </h2>
          </div>
          <Link
            to="/trainers"
            className="text-sm font-semibold text-[#C6FF00] hover:underline flex items-center gap-1.5"
          >
            All Trainers <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {trainers.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trainers.map((t) => (
              <div
                key={t._id}
                className="glass-card rounded-2xl overflow-hidden border border-white/10 group"
              >
                <div className="h-64 overflow-hidden">
                  <img
                    src={t.imageUrl}
                    alt={t.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-5">
                  <span className="text-xs font-bold text-[#C6FF00] uppercase">
                    {t.specialty}
                  </span>
                  <h3 className="font-display text-2xl text-white mt-1">{t.name}</h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    {t.experienceYears}+ Years Experience
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-2xl p-8 text-center text-neutral-400 text-sm">
            Connect MongoDB Atlas to load FitZone&apos;s certified trainers from the database.
          </div>
        )}
      </section>

      {/* 7. MEMBERSHIP PRICING */}
      <section id="pricing" className="py-24 bg-[#0F0F0F] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              MEMBERSHIP PLANS
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              CHOOSE YOUR COMMITMENT
            </h2>
            <p className="text-neutral-400 text-sm mt-3">
              Instant online activation via Razorpay with automated expiry tracking &amp; PDF receipts.
            </p>
          </div>

          {plans.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-8 items-stretch">
              {plans.map((plan) => (
                <PlanCard key={plan._id} plan={plan} />
              ))}
            </div>
          ) : (
            <div className="glass-card rounded-2xl p-8 text-center text-neutral-400 text-sm">
              Membership plans load directly from MongoDB. Configure `MONGO_URI` in `server/.env` and restart the server to seed the 3 plans (₹499, ₹2,994, ₹5,988).
            </div>
          )}
        </div>
      </section>

      {/* 8. BMI CALCULATOR */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              FITNESS METRICS
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2 mb-4">
              KNOW YOUR STARTING POINT
            </h2>
            <p className="text-neutral-400 leading-relaxed mb-6">
              Use our instant BMI calculator to gauge your current body composition
              baseline and pair it with the right FitZone training program.
            </p>
            <Link
              to="/bmi-calculator"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#C6FF00] hover:underline"
            >
              <span>Open Full BMI Guide</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <BMICalculatorWidget />
        </div>
      </section>

      {/* 9. GYM GALLERY PREVIEW */}
      {gallery.length > 0 && (
        <section className="py-20 bg-[#0F0F0F] border-y border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-10">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
                  INSIDE THE CLUB
                </span>
                <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
                  GYM GALLERY
                </h2>
              </div>
              <Link
                to="/gallery"
                className="text-sm font-semibold text-[#C6FF00] hover:underline"
              >
                Explore All →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {gallery.map((item) => (
                <div
                  key={item._id}
                  className="relative rounded-2xl overflow-hidden h-64 border border-white/10 group"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <span className="text-[11px] font-bold uppercase text-[#C6FF00]">
                      {item.category}
                    </span>
                    <h4 className="font-display text-xl text-white">{item.title}</h4>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. CUSTOMER TESTIMONIALS */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
            MEMBER STORIES
          </span>
          <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
            TRUSTED BY DEDICATED LIFTERS
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, idx) => (
            <div key={idx} className="glass-card rounded-2xl p-6 border border-white/10">
              <div className="flex gap-1 text-[#C6FF00] mb-4">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#C6FF00]" />
                ))}
              </div>
              <p className="text-sm text-neutral-300 leading-relaxed mb-5">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div>
                <div className="font-semibold text-white text-sm">{t.name}</div>
                <div className="text-xs text-[#C6FF00]">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 11. FAQ ACCORDION */}
      <section className="py-20 bg-[#0F0F0F] border-y border-white/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              GOT QUESTIONS?
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2">
              FREQUENTLY ASKED QUESTIONS
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#141414] border border-white/10 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left"
                >
                  <span className="font-semibold text-sm sm:text-base text-white">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#C6FF00] transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 text-sm text-neutral-400 leading-relaxed border-t border-white/5 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. CONTACT FORM */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
              GET IN TOUCH
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-white mt-2 mb-4">
              READY TO START YOUR TRANSFORMATION?
            </h2>
            <p className="text-neutral-400 leading-relaxed mb-6">
              Have questions about membership plans, corporate passes, or personal
              training? Send us an enquiry and our team will respond promptly.
            </p>
            <div className="space-y-3 text-sm text-neutral-300">
              <p>📍 {cms.address}</p>
              <p>📞 {cms.phone}</p>
              <p>✉️ {cms.email}</p>
            </div>
          </div>
          <ContactFormWidget />
        </div>
      </section>
    </div>
  );
}
