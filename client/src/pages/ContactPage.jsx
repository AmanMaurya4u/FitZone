import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import ContactFormWidget from '../components/ContactFormWidget';

export default function ContactPage() {
  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-12">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          CONTACT FITZONE
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          WE&apos;RE HERE TO <span className="text-[#C6FF00]">HELP</span>
        </h1>
        <p className="text-neutral-400 text-sm">
          Submit an enquiry directly to our team. All enquiries are logged in our
          admin portal for fast follow-up.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-10">
        <div className="lg:col-span-2 space-y-4">
          {[
            {
              icon: MapPin,
              title: 'Club Address',
              text: '24/7 Power District, Indiranagar, Bengaluru 560038',
            },
            {
              icon: Phone,
              title: 'Phone',
              text: '+91 98765 43210',
            },
            {
              icon: Mail,
              title: 'Email',
              text: 'support@fitzone.in',
            },
            {
              icon: Clock,
              title: 'Opening Hours',
              text: 'Monday – Sunday: 5:00 AM – 11:00 PM',
            },
          ].map((item, i) => (
            <div
              key={i}
              className="glass-card rounded-2xl p-5 border border-white/10 flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-sm">{item.title}</h3>
                <p className="text-xs text-neutral-400 mt-1">{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-3">
          <ContactFormWidget />
        </div>
      </div>
    </div>
  );
}
