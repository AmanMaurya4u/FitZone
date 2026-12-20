import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Trainer from '../models/Trainer.js';
import Gallery from '../models/Gallery.js';
import { seedRolesIfEmpty } from './rbac.js';

dotenv.config();

export const DEFAULT_PLANS = [
  {
    name: 'Monthly Membership',
    slug: 'monthly',
    durationMonths: 1,
    durationDays: 30,
    price: 499,
    description: 'Flexible 1-month all-access pass to FitZone strength, cardio, and group zones.',
    features: [
      'Full Gym Floor & Free Weights Access',
      'Cardio & HIIT Studio Access',
      'Locker Room & Shower Facilities',
      'Initial Fitness & BMI Assessment',
    ],
    isRecommended: false,
    isActive: true,
    displayOrder: 1,
  },
  {
    name: 'Half-Yearly Membership',
    slug: 'half-yearly',
    durationMonths: 6,
    durationDays: 180,
    price: 2994,
    description: 'Our most popular 6-month transformation plan with structured coaching check-ins.',
    features: [
      'All Monthly Membership Benefits',
      '2 Personal Training Assessment Sessions',
      'Custom Workout & Nutrition Blueprint',
      'Unlimited Group Strength & Mobility Classes',
      'Priority Support & Freeze Option',
    ],
    isRecommended: true,
    isActive: true,
    displayOrder: 2,
  },
  {
    name: 'Yearly Membership',
    slug: 'yearly',
    durationMonths: 12,
    durationDays: 365,
    price: 5988,
    description: 'Complete 12-month elite commitment for year-round performance and recovery.',
    features: [
      'All Half-Yearly Membership Benefits',
      'Monthly 1-on-1 Body Composition Tracking',
      'Recovery Lounge & Steam Access',
      '2 Guest Passes Per Month',
      'Exclusive FitZone Athlete Merch Kit',
    ],
    isRecommended: false,
    isActive: true,
    displayOrder: 3,
  },
];

export const DEFAULT_TRAINERS = [
  {
    name: 'Vikram Rathore',
    specialty: 'Strength & Powerlifting',
    experienceYears: 9,
    bio: 'Former national powerlifting medalist specializing in compound strength progression and injury-proof biomechanics.',
    certifications: ['NSCA-CSCS', 'ACE Certified', 'Sports Nutritionist'],
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
    socialLinks: { instagram: 'https://instagram.com', linkedin: 'https://linkedin.com' },
  },
  {
    name: 'Ananya Sharma',
    specialty: 'HIIT & Functional Conditioning',
    experienceYears: 7,
    bio: 'High-energy conditioning coach focused on metabolic endurance, athletic agility, and sustainable fat loss.',
    certifications: ['CrossFit Level 2', 'NASM-CPT', 'Kettlebell Specialist'],
    imageUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80',
    socialLinks: { instagram: 'https://instagram.com', linkedin: 'https://linkedin.com' },
  },
  {
    name: 'Rohan Deshmukh',
    specialty: 'Hypertrophy & Physique Coaching',
    experienceYears: 8,
    bio: 'Precision physique coach crafting evidence-based hypertrophy splits and macro-periodized nutrition plans.',
    certifications: ['ISSA Master Trainer', 'Precision Nutrition L1'],
    imageUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=800&q=80',
    socialLinks: { instagram: 'https://instagram.com', linkedin: 'https://linkedin.com' },
  },
  {
    name: 'Meera Nair',
    specialty: 'Mobility, Core & Recovery',
    experienceYears: 6,
    bio: 'Movement specialist helping lifters unlock joint mobility, spinal stability, and faster post-session recovery.',
    certifications: ['FRCms', 'RYT-500', 'Pre/Post-Natal Fitness'],
    imageUrl: 'https://images.unsplash.com/photo-1548690312-e3b507d8c110?auto=format&fit=crop&w=800&q=80',
    socialLinks: { instagram: 'https://instagram.com', linkedin: 'https://linkedin.com' },
  },
];

export const DEFAULT_GALLERY = [
  {
    title: 'Olympic Lifting Platforms',
    category: 'Strength Zone',
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80',
    caption: 'Competition-grade Eleiko & Rogue barbells with calibrated plates.',
    isFeatured: true,
  },
  {
    title: 'Neon Turf & Sled Track',
    category: 'Functional Arena',
    imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80',
    caption: '30-meter indoor sprint turf for prowler pushes and plyometrics.',
    isFeatured: true,
  },
  {
    title: 'Endurance Cardio Deck',
    category: 'Cardio Studio',
    imageUrl: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=1200&q=80',
    caption: 'Curved treadmills, Concept2 rowers, and assault air bikes.',
    isFeatured: true,
  },
  {
    title: 'CrossFit Rig & Kettlebell Bay',
    category: 'CrossFit',
    imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?auto=format&fit=crop&w=1200&q=80',
    caption: 'Full modular rig for calisthenics, rings, and metabolic circuits.',
    isFeatured: false,
  },
  {
    title: 'Dumbbell & Cable Row',
    category: 'Strength Zone',
    imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1200&q=80',
    caption: 'Custom urethane dumbbells from 2.5 kg up to 60 kg.',
    isFeatured: false,
  },
  {
    title: 'Recovery & Mobility Studio',
    category: 'Recovery',
    imageUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1200&q=80',
    caption: 'Dedicated decompression zone with percussion therapy & stretching mats.',
    isFeatured: false,
  },
];

export const seedDatabaseIfEmpty = async () => {
  await seedRolesIfEmpty();

  const planCount = await MembershipPlan.countDocuments();
  if (planCount === 0) {
    await MembershipPlan.insertMany(DEFAULT_PLANS);
    console.log('[Seed] Default membership plans inserted.');
  }

  const trainerCount = await Trainer.countDocuments();
  if (trainerCount === 0) {
    await Trainer.insertMany(DEFAULT_TRAINERS);
    console.log('[Seed] Default trainers inserted.');
  }

  const galleryCount = await Gallery.countDocuments();
  if (galleryCount === 0) {
    await Gallery.insertMany(DEFAULT_GALLERY);
    console.log('[Seed] Default gallery items inserted.');
  }

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const existingAdmin = await User.findOne({ email: process.env.ADMIN_EMAIL.toLowerCase() });
    if (!existingAdmin) {
      await User.create({
        fullName: process.env.ADMIN_NAME || 'FitZone Admin',
        email: process.env.ADMIN_EMAIL.toLowerCase(),
        mobile: process.env.ADMIN_MOBILE || '9999999999',
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
      });
      console.log('[Seed] Admin account bootstrapped from environment variables.');
    }
  }
};

// Allow running standalone via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  (async () => {
    const ok = await connectDB();
    if (!ok) {
      console.error('[Seed] Cannot seed without a valid MONGO_URI.');
      process.exit(1);
    }
    await seedDatabaseIfEmpty();
    console.log('[Seed] Completed.');
    process.exit(0);
  })();
}
