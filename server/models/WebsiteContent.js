import mongoose from 'mongoose';

const websiteContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'main',
      unique: true,
    },
    heroBadge: { type: String, default: 'FITZONE PERFORMANCE CLUB' },
    heroTitle: { type: String, default: 'BUILD YOUR STRONGEST SELF' },
    heroSubtitle: {
      type: String,
      default:
        'Train inside a black-and-neon sanctuary built for serious strength, metabolic conditioning, and sustainable transformation.',
    },
    announcementActive: { type: Boolean, default: false },
    announcementText: { type: String, default: '' },
    promoBannerActive: { type: Boolean, default: false },
    promoBannerText: { type: String, default: '' },
    address: { type: String, default: 'Matihari, Lucknow, Uttar Pradesh' },
    phone: { type: String, default: '+91 9170353158' },
    email: { type: String, default: 'mauryaman917035@gmail.com' },
    openingHours: { type: String, default: 'Mon – Sun: 5:00 AM – 11:00 PM' },
    footerDescription: {
      type: String,
      default:
        'High-performance strength, conditioning, and recovery club engineered for athletes and everyday lifters committed to building their strongest self.',
    },
    socialLinks: {
      github: { type: String, default: 'https://github.com/AmanMaurya4u' },
      linkedin: { type: String, default: 'https://www.linkedin.com/in/aman-maurya-b282412b4/' },
      twitter: { type: String, default: 'https://x.com/AmanMau06' },
    },
    faqs: [
      {
        q: { type: String, trim: true },
        a: { type: String, trim: true },
      },
    ],
    testimonials: [
      {
        name: { type: String, trim: true },
        role: { type: String, trim: true },
        quote: { type: String, trim: true },
        rating: { type: Number, default: 5, min: 1, max: 5 },
      },
    ],
    membershipBenefits: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

const WebsiteContent = mongoose.model('WebsiteContent', websiteContentSchema);
export default WebsiteContent;
