import { useState } from 'react';
import { Dumbbell, Search, ChevronDown } from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/fitnessData';

const MUSCLE_GROUPS = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

export default function ExercisesPage() {
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('All');
  const [expandedId, setExpandedId] = useState(EXERCISE_LIBRARY[0]?.id);

  const filtered = EXERCISE_LIBRARY.filter((ex) => {
    const matchesSearch =
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.equipment.toLowerCase().includes(search.toLowerCase());
    const matchesMuscle = muscle === 'All' || ex.muscle === muscle;
    return matchesSearch && matchesMuscle;
  });

  return (
    <div className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          FORM &amp; TECHNIQUE
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-1">
          EXERCISE <span className="text-primary">LIBRARY</span>
        </h1>
        <p className="text-sm text-on-surface-secondary mt-2">
          Search movements by muscle group and review step-by-step execution cues.
        </p>
      </div>

      {/* Search & Muscle Filters */}
      <div className="flex flex-col md:flex-row gap-4 justify-between mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-on-surface-secondary absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercise or equipment..."
            aria-label="Search exercises"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-outline text-sm text-white focus:outline-none focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m}
              onClick={() => setMuscle(m)}
              className={`px-3.5 py-2 rounded-[10px] text-xs font-bold transition ${
                muscle === m
                  ? 'bg-primary text-surface'
                  : 'bg-surface-secondary border border-outline text-on-surface-secondary hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface-secondary border border-outline p-10 text-center text-sm text-on-surface-secondary">
          No exercises found matching your filter.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ex) => {
            const isOpen = expandedId === ex.id;
            return (
              <div
                key={ex.id}
                className="rounded-2xl bg-surface-secondary border border-outline p-6 flex flex-col justify-between hover:border-primary/50 transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-2.5 py-1 rounded-full bg-primary-container text-primary text-[11px] font-bold uppercase">
                      {ex.muscle}
                    </span>
                    <span className="text-xs text-on-surface-secondary">
                      {ex.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <Dumbbell className="w-5 h-5 text-primary shrink-0" />
                    <h2 className="font-display text-2xl text-white">{ex.name}</h2>
                  </div>
                  <p className="text-xs text-on-surface-secondary mb-4">
                    Equipment: <span className="text-white">{ex.equipment}</span>
                  </p>
                </div>

                <div>
                  <button
                    onClick={() => setExpandedId(isOpen ? null : ex.id)}
                    className="w-full py-2.5 px-3 rounded-[10px] bg-surface-elevated hover:bg-outline text-xs font-semibold text-white flex items-center justify-between transition"
                  >
                    <span>Execution Instructions</span>
                    <ChevronDown
                      className={`w-4 h-4 text-primary transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <ol className="mt-3 space-y-2 text-xs text-on-surface-secondary list-decimal list-inside bg-surface p-3.5 rounded-xl border border-outline-subtle">
                      {ex.instructions.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
