import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';

export default function TrainersPage() {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        const { data } = await api.get('/public/trainers');
        setTrainers(data.trainers || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchTrainers();
  }, []);

  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-12">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          COACHING STAFF
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          CERTIFIED <span className="text-[#C6FF00]">TRAINERS</span>
        </h1>
        <p className="text-neutral-400">
          Work with experienced strength, conditioning, and mobility specialists.
        </p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-96 rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center text-amber-400 text-sm">
          {error}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trainers.map((t) => (
            <div
              key={t._id}
              className="glass-card rounded-2xl overflow-hidden border border-white/10 flex flex-col"
            >
              <img
                src={t.imageUrl}
                alt={t.name}
                className="w-full h-64 object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-[#C6FF00]">
                    {t.specialty}
                  </span>
                  <h3 className="font-display text-2xl text-white mt-1">{t.name}</h3>
                  <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                    {t.bio}
                  </p>
                </div>
                <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-1.5">
                  {(t.certifications || []).map((cert, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 text-[11px] text-neutral-300"
                    >
                      <Award className="w-3 h-3 text-[#C6FF00]" />
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
