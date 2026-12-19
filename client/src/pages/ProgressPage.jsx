import { useEffect, useState } from 'react';
import { TrendingUp, Target, Plus, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const INITIAL_WEIGHTS = [
  { date: 'Wk 1', weight: 78.4 },
  { date: 'Wk 2', weight: 77.6 },
  { date: 'Wk 3', weight: 76.9 },
  { date: 'Wk 4', weight: 76.1 },
  { date: 'Wk 5', weight: 75.5 },
];

const WORKOUT_HISTORY = [
  { id: 1, title: 'Barbell Strength Foundation', date: '16 Dec 2026', duration: '48 min' },
  { id: 2, title: 'Neon HIIT Metabolic Burn', date: '14 Dec 2026', duration: '36 min' },
  { id: 3, title: 'Push-Pull Hypertrophy Split', date: '12 Dec 2026', duration: '62 min' },
];

export default function ProgressPage() {
  const { isAuthenticated } = useAuth();
  const [weights, setWeights] = useState(INITIAL_WEIGHTS);
  const [workouts, setWorkouts] = useState(WORKOUT_HISTORY);
  const [newWeight, setNewWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState(72.0);

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/fitness/logs')
      .then((res) => {
        const logs = res.data.logs || [];
        const weightLogs = logs
          .filter((l) => l.type === 'weight' && l.weightKg)
          .reverse()
          .map((l) => ({
            date: new Date(l.loggedAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
            }),
            weight: l.weightKg,
          }));
        if (weightLogs.length > 0) setWeights(weightLogs);

        const workoutLogs = logs
          .filter((l) => l.type === 'workout')
          .map((l) => ({
            id: l._id,
            title: l.title || 'Workout Session',
            date: new Date(l.loggedAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            duration: `${l.durationMinutes || 30} min`,
          }));
        if (workoutLogs.length > 0) setWorkouts(workoutLogs);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const currentWeight = weights[weights.length - 1]?.weight || 75.5;

  const handleLogWeight = async (e) => {
    e.preventDefault();
    const val = parseFloat(newWeight);
    if (!val || val < 30 || val > 250) {
      return toast.error('Enter a valid weight between 30 and 250 kg.');
    }
    const rounded = Number(val.toFixed(1));
    if (isAuthenticated) {
      try {
        const { data } = await api.post('/fitness/logs', {
          type: 'weight',
          weightKg: rounded,
        });
        setWeights((prev) => [
          ...prev,
          {
            date: new Date(data.log.loggedAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
            }),
            weight: rounded,
          },
        ]);
      } catch (err) {
        return toast.error(getErrorMessage(err));
      }
    } else {
      setWeights((prev) => [...prev, { date: `Wk ${prev.length + 1}`, weight: rounded }]);
    }
    setNewWeight('');
    toast.success('Weight entry logged!');
  };

  return (
    <div className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          PERFORMANCE METRICS
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-1">
          PROGRESS <span className="text-primary">TRACKING</span>
        </h1>
        <p className="text-sm text-on-surface-secondary mt-2">
          Track bodyweight trends, completed workouts, and target milestones.
        </p>
      </div>

      {/* Top KPIs */}
      <div className="grid sm:grid-cols-3 gap-5 mb-10">
        <div className="rounded-2xl bg-surface-secondary border border-outline p-6">
          <div className="text-xs text-on-surface-secondary mb-1">Current Weight</div>
          <div className="font-mono text-3xl font-bold text-white tabular-nums">
            {currentWeight} kg
          </div>
        </div>
        <div className="rounded-2xl bg-surface-secondary border border-outline p-6">
          <div className="text-xs text-on-surface-secondary mb-1">Target Goal</div>
          <div className="font-mono text-3xl font-bold text-primary tabular-nums">
            {goalWeight} kg
          </div>
        </div>
        <div className="rounded-2xl bg-surface-secondary border border-outline p-6">
          <div className="text-xs text-on-surface-secondary mb-1">Completed Sessions</div>
          <div className="font-mono text-3xl font-bold text-white tabular-nums">
            {workouts.length}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Weight Chart */}
        <div className="lg:col-span-2 rounded-2xl bg-surface-secondary border border-outline p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="font-display text-2xl text-white">WEIGHT HISTORY (KG)</h2>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weights}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222222" />
                <XAxis dataKey="date" stroke="#ADABAA" fontSize={12} />
                <YAxis domain={['auto', 'auto']} stroke="#ADABAA" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151515',
                    borderColor: '#313030',
                    color: '#FFFFFF',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#C6FF00"
                  strokeWidth={3}
                  dot={{ fill: '#C6FF00', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Log Weight & Goal */}
        <div className="space-y-6">
          <form
            onSubmit={handleLogWeight}
            className="rounded-2xl bg-surface-secondary border border-outline p-6 space-y-4"
          >
            <h3 className="font-display text-2xl text-white">LOG WEIGHT</h3>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Today&apos;s Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="75.0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-[10px] bg-primary hover:bg-primary-hover text-surface font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              Add Entry
            </button>
          </form>

          <div className="rounded-2xl bg-surface-secondary border border-outline p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              <h3 className="font-display text-xl text-white">GOAL TARGET</h3>
            </div>
            <input
              type="number"
              step="0.5"
              value={goalWeight}
              onChange={(e) => setGoalWeight(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Workout History */}
      <div className="mt-8 rounded-2xl bg-surface-secondary border border-outline p-6">
        <h2 className="font-display text-2xl text-white mb-4">RECENT WORKOUT HISTORY</h2>
        <div className="space-y-3">
          {workouts.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-surface border border-outline flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <div>
                  <div className="font-semibold text-white">{item.title}</div>
                  <div className="text-xs text-on-surface-secondary">{item.date}</div>
                </div>
              </div>
              <span className="font-mono text-xs text-primary tabular-nums">
                {item.duration}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
