import { Link } from 'react-router-dom';
import { Dumbbell, Mail, Phone, MapPin, Github, Linkedin, Twitter } from 'lucide-react';
import {
  useWebsiteContent,
  DEFAULT_WEBSITE_CONTENT,
  safeExternalUrl,
} from '../hooks/useWebsiteContent';

export default function Footer() {
  const cms = useWebsiteContent();
  const socialLinks = [
    {
      name: 'GitHub',
      href: safeExternalUrl(cms.socialLinks?.github, DEFAULT_WEBSITE_CONTENT.socialLinks.github),
      icon: Github,
    },
    {
      name: 'LinkedIn',
      href: safeExternalUrl(cms.socialLinks?.linkedin, DEFAULT_WEBSITE_CONTENT.socialLinks.linkedin),
      icon: Linkedin,
    },
    {
      name: 'X (Twitter)',
      href: safeExternalUrl(cms.socialLinks?.twitter, DEFAULT_WEBSITE_CONTENT.socialLinks.twitter),
      icon: Twitter,
    },
  ];

  return (
    <footer className="bg-[#070707] border-t border-white/10 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-lg bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center">
                <Dumbbell className="w-5 h-5 stroke-[2.4]" />
              </div>
              <span className="font-display text-3xl tracking-wider text-white">
                FIT<span className="text-[#C6FF00]">ZONE</span>
              </span>
            </Link>
            <p className="text-neutral-400 text-sm leading-relaxed mb-5">
              {cms.footerDescription || DEFAULT_WEBSITE_CONTENT.footerDescription}
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map(({ name, href, icon: Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  title={name}
                  className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#C6FF00] hover:text-[#0A0A0A] text-neutral-300 flex items-center justify-center transition"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-xl tracking-wider text-white mb-4">
              QUICK LINKS
            </h4>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              <li><Link to="/about" className="hover:text-[#C6FF00] transition">About FitZone</Link></li>
              <li><Link to="/services" className="hover:text-[#C6FF00] transition">Training Programs</Link></li>
              <li><Link to="/trainers" className="hover:text-[#C6FF00] transition">Expert Trainers</Link></li>
              <li><Link to="/plans" className="hover:text-[#C6FF00] transition">Membership Plans</Link></li>
              <li><Link to="/bmi-calculator" className="hover:text-[#C6FF00] transition">BMI Calculator</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xl tracking-wider text-white mb-4">
              MEMBER PORTAL
            </h4>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              <li><Link to="/dashboard" className="hover:text-[#C6FF00] transition">Member Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-[#C6FF00] transition">Member Login</Link></li>
              <li><Link to="/register" className="hover:text-[#C6FF00] transition">Create Account</Link></li>
              <li><Link to="/gallery" className="hover:text-[#C6FF00] transition">Gym Gallery</Link></li>
              <li><Link to="/contact" className="hover:text-[#C6FF00] transition">Contact Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xl tracking-wider text-white mb-4">
              CLUB HOURS & CONTACT
            </h4>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C6FF00] shrink-0 mt-0.5" />
                <span>{cms.address || DEFAULT_WEBSITE_CONTENT.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#C6FF00] shrink-0" />
                <span>{cms.phone || DEFAULT_WEBSITE_CONTENT.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#C6FF00] shrink-0" />
                <span>{cms.email || DEFAULT_WEBSITE_CONTENT.email}</span>
              </li>
              <li className="text-xs text-neutral-500 pt-1">
                {cms.openingHours || DEFAULT_WEBSITE_CONTENT.openingHours}
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} FitZone Fitness Club. All rights reserved.</p>
          <p>Powered by Razorpay Test Mode &amp; MongoDB Atlas</p>
        </div>
      </div>
    </footer>
  );
}
