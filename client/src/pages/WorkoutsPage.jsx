import { useEffect, useState } from 'react';
import {
  Clock,
  Flame,
  Play,
  Search,
  Square,
  X,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { WORKOUT_PLANS } from '../data/fitnessData';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function WorkoutsPage() {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSession]);

  const filtered = WORKOUT_PLANS.filter((w) => {
    const matchesSearch =
      w.title.toLowerCase().includes(search.toLowerCase()) ||
      w.goal.toLowerCase().includes(search.toLowerCase());
    const matchesDiff = difficulty === 'All' || w.difficulty === difficulty;
    return matchesSearch && matchesDiff;
  });

  const startWorkout = (workout) => {
    setActiveSession(workout);
    setElapsedSeconds(0);
    setSelectedWorkout(null);
    toast.success(`Started "${workout.title}"!`);
  };

  const finishWorkout = async () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    if (isAuthenticated) {
      try {
        await api.post('/fitness/logs', {
          type: 'workout',
          title: activeSession.title,
          durationMinutes: mins,
          calories: activeSession.calories,
        });
      } catch {
        // Non-blocking: toast still confirms local session completion
      }
    }
    toast.success(`Completed "${activeSession.title}" in ${mins} min!`);
    setActiveSession(null);
    setElapsedSeconds(0);
  };

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            TRAINING BLUEPRINTS
          </span>
          <h1 className="font-display text-5xl sm:text-6xl text-white mt-1">
            WORKOUT <span className="text-primary">PLANS</span>
          </h1>
          <p className="text-sm text-on-surface-secondary mt-2 max-w-xl">
            Structured strength, hypertrophy, and metabolic conditioning sessions built
            by FitZone coaches.
          </p>
        </div>

        {activeSession && (
          <div className="rounded-2xl bg-primary-container border border-primary px-5 py-3.5 flex items-center gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase text-primary">
                ACTIVE SESSION
              </div>
              <div className="text-sm font-semibold text-white">
                {activeSession.title}
              </div>
            </div>
            <div className="font-mono text-lg font-bold text-primary tabular-nums">
              {formatTime(elapsedSeconds)}
            </div>
            <button
              onClick={finishWorkout}
              className="px-3.5 py-2 rounded-[10px] bg-primary text-surface text-xs font-bold flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Finish
            </button>
          </div>
        )}
      </div>

      {/* Search & Difficulty Filter */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-on-surface-secondary absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workouts by name or goal..."
            aria-label="Search workouts"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-outline text-sm text-white focus:outline-none focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              onClick={() => setDifficulty(diff)}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold transition ${
                difficulty === diff
                  ? 'bg-primary text-surface'
                  : 'bg-surface-secondary border border-outline text-on-surface-secondary hover:text-white'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {/* Workout Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface-secondary border border-outline p-10 text-center text-sm text-on-surface-secondary">
          No workout plans match your search or difficulty filter.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((w) => (
            <div
              key={w.id}
              className="rounded-2xl bg-surface-secondary border border-outline overflow-hidden flex flex-col justify-between hover:border-primary/60 hover:-translate-y-1 transition duration-200"
            >
              <div>
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={w.image}
                    alt={w.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-surface/90 border border-outline text-[11px] font-bold text-primary">
                    {w.difficulty}
                  </span>
                </div>
                <div className="p-5">
                  <div className="text-xs font-semibold text-primary uppercase mb-1">
                    {w.goal}
                  </div>
                  <h2 className="font-display text-2xl text-white mb-2">{w.title}</h2>
                  <p className="text-xs text-on-surface-secondary leading-relaxed mb-4">
                    {w.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-on-surface-secondary font-mono tabular-nums">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      {w.duration}
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-primary" />
                      {w.calories} kcal
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 flex gap-2">
                <button
                  onClick={() => setSelectedWorkout(w)}
                  className="flex-1 py-2.5 rounded-[10px] bg-surface-elevated hover:bg-outline text-xs font-semibold text-white transition"
                >
                  Details
                </button>
                <button
                  onClick={() => startWorkout(w)}
                  className="flex-1 py-2.5 rounded-[10px] bg-primary hover:bg-primary-hover text-surface text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Workout Details Modal */}
      {selectedWorkout && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface-secondary border border-outline p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <span className="text-xs font-bold text-primary uppercase">
                  {selectedWorkout.difficulty} • {selectedWorkout.duration}
                </span>
                <h2 className="font-display text-3xl text-white mt-1">
                  {selectedWorkout.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedWorkout(null)}
                aria-label="Close modal"
                className="p-2 rounded-lg bg-surface-elevated text-on-surface-secondary hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-on-surface-secondary mb-5">
              {selectedWorkout.description}
            </p>

            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              EXERCISES ({selectedWorkout.exercises.length})
            </h3>
            <div className="space-y-2.5 mb-6">
              {selectedWorkout.exercises.map((ex, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-surface border border-outline flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-white font-medium">{ex.name}</span>
                  </div>
                  <span className="font-mono text-xs text-primary tabular-nums">
                    {ex.sets} • Rest {ex.rest}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => startWorkout(selectedWorkout)}
              className="w-full py-3.5 rounded-[10px] bg-primary hover:bg-primary-hover text-surface font-bold text-sm flex items-center justify-center gap-2 transition shadow-neon"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Workout Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
