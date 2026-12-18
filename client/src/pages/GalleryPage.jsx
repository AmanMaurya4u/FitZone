import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

const CATEGORIES = [
  'All',
  'Strength Zone',
  'Cardio Studio',
  'Functional Arena',
  'CrossFit',
  'Recovery',
];

export default function GalleryPage() {
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchGallery = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/public/gallery', {
          params: activeCategory !== 'All' ? { category: activeCategory } : {},
        });
        setItems(data.items || []);
        setError('');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, [activeCategory]);

  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          FACILITY TOUR
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          GYM <span className="text-[#C6FF00]">GALLERY</span>
        </h1>
        <p className="text-neutral-400">
          Explore our strength floor, turf track, cardio deck, and recovery studio.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-10">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition ${
              activeCategory === cat
                ? 'bg-[#C6FF00] text-[#0A0A0A]'
                : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center text-amber-400 text-sm">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-neutral-400 text-sm">
          No gallery items found in this category.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item._id}
              className="group relative rounded-2xl overflow-hidden border border-white/10 h-72"
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <span className="text-[11px] font-bold uppercase text-[#C6FF00]">
                  {item.category}
                </span>
                <h3 className="font-display text-2xl text-white">{item.title}</h3>
                {item.caption && (
                  <p className="text-xs text-neutral-300 mt-1">{item.caption}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
