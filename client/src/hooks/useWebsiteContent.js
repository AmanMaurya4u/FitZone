import { useEffect, useState } from 'react';
import api from '../services/api';

export const DEFAULT_WEBSITE_CONTENT = {
  heroBadge: 'FITZONE PERFORMANCE CLUB',
  heroTitle: 'BUILD YOUR STRONGEST SELF',
  heroSubtitle:
    'Train inside a black-and-neon sanctuary built for serious strength, metabolic conditioning, and sustainable transformation.',
  announcementActive: false,
  announcementText: '',
  promoBannerActive: false,
  promoBannerText: '',
  address: 'Matihari, Lucknow, Uttar Pradesh',
  phone: '+91 9170353158',
  email: 'mauryaman917035@gmail.com',
  openingHours: 'Mon – Sun: 5:00 AM – 11:00 PM',
  footerDescription:
    'High-performance strength, conditioning, and recovery club engineered for athletes and everyday lifters committed to building their strongest self.',
  socialLinks: {
    github: 'https://github.com/AmanMaurya4u',
    linkedin: 'https://www.linkedin.com/in/aman-maurya-b282412b4/',
    twitter: 'https://x.com/AmanMau06',
  },
};

export const safeExternalUrl = (url, fallback) => {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : fallback;
};

let cachedContent = null;
let pendingPromise = null;

export function useWebsiteContent() {
  const [content, setContent] = useState(cachedContent || DEFAULT_WEBSITE_CONTENT);

  useEffect(() => {
    if (cachedContent) {
      setContent(cachedContent);
      return;
    }
    if (!pendingPromise) {
      pendingPromise = api
        .get('/public/content')
        .then((res) => {
          if (res.data?.content) {
            cachedContent = {
              ...DEFAULT_WEBSITE_CONTENT,
              ...res.data.content,
              socialLinks: {
                ...DEFAULT_WEBSITE_CONTENT.socialLinks,
                ...(res.data.content.socialLinks || {}),
              },
            };
          }
          return cachedContent || DEFAULT_WEBSITE_CONTENT;
        })
        .catch(() => DEFAULT_WEBSITE_CONTENT);
    }

    let mounted = true;
    pendingPromise.then((data) => {
      if (mounted && data) setContent(data);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return content;
}
