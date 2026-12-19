import { useEffect, useState } from 'react';
import { Apple, Plus, Trash2, Flame } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TARGETS = {
  calories: 2400,
  protein: 170,
  carbs: 260,
  fats: 70,
};

const INITIAL_MEALS = [
  {
    id: 1,
    name: 'Oats, Whey & Almonds',
    mealType: 'Breakfast',
    calories: 520,
    protein: 38,
    carbs: 58,
    fats: 14,
  },
  {
    id: 2,
    name: 'Grilled Chicken & Brown Rice',
    mealType: 'Lunch',
    calories: 680,
    protein: 52,
    carbs: 74,
    fats: 16,
  },
];

export default function NutritionPage() {
  const { isAuthenticated } = useAuth();
  const [meals, setMeals] = useState(INITIAL_MEALS);
  const [form, setForm] = useState({
    name: '',
    mealType: 'Dinner',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/fitness/logs', { params: { type: 'meal' } })
      .then((res) => {
        if (res.data.logs) {
          setMeals(
            res.data.logs.map((l) => ({
              id: l._id,
              name: l.title,
              mealType: l.mealType || 'Snack',
              calories: l.calories,
              protein: l.protein,
              carbs: l.carbs,
              fats: l.fats,
            }))
          );
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + Number(m.calories || 0),
      protein: acc.protein + Number(m.protein || 0),
      carbs: acc.carbs + Number(m.carbs || 0),
      fats: acc.fats + Number(m.fats || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const handleAddMeal = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.calories) return;
    const payload = {
      type: 'meal',
      title: form.name.trim(),
      mealType: form.mealType,
      calories: Number(form.calories),
      protein: Number(form.protein || 0),
      carbs: Number(form.carbs || 0),
      fats: Number(form.fats || 0),
    };

    if (isAuthenticated) {
      try {
        const { data } = await api.post('/fitness/logs', payload);
        setMeals((prev) => [
          {
            id: data.log._id,
            name: data.log.title,
            mealType: data.log.mealType || form.mealType,
            calories: data.log.calories,
            protein: data.log.protein,
            carbs: data.log.carbs,
            fats: data.log.fats,
          },
          ...prev,
        ]);
      } catch (err) {
        return toast.error(getErrorMessage(err));
      }
    } else {
      setMeals((prev) => [{ id: Date.now(), name: payload.title, ...payload }, ...prev]);
    }
    setForm({
      name: '',
      mealType: 'Snack',
      calories: '',
      protein: '',
      carbs: '',
      fats: '',
    });
    toast.success('Meal logged!');
  };

  const handleDeleteMeal = async (id) => {
    if (isAuthenticated && typeof id === 'string') {
      try {
        await api.delete(`/fitness/logs/${id}`);
      } catch (err) {
        return toast.error(getErrorMessage(err));
      }
    }
    setMeals((prev) => prev.filter((m) => m.id !== id));
    toast.success('Meal removed');
  };

  const macroCards = [
    { label: 'Calories', val: totals.calories, target: TARGETS.calories, unit: 'kcal' },
    { label: 'Protein', val: totals.protein, target: TARGETS.protein, unit: 'g' },
    { label: 'Carbs', val: totals.carbs, target: TARGETS.carbs, unit: 'g' },
    { label: 'Fats', val: totals.fats, target: TARGETS.fats, unit: 'g' },
  ];

  return (
    <div className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          FUEL &amp; RECOVERY
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-1">
          NUTRITION <span className="text-primary">TRACKER</span>
        </h1>
        <p className="text-sm text-on-surface-secondary mt-2">
          Monitor daily calories, protein, carbs, and fats against your athletic targets.
        </p>
      </div>

      {/* Macro Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {macroCards.map((m) => {
          const pct = Math.min(100, Math.round((m.val / m.target) * 100));
          return (
            <div
              key={m.label}
              className="rounded-2xl bg-surface-secondary border border-outline p-5"
            >
              <div className="flex items-center justify-between text-xs text-on-surface-secondary mb-2">
                <span>{m.label}</span>
                <Flame className="w-4 h-4 text-primary" />
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {m.val}{' '}
                <span className="text-xs font-normal text-on-surface-secondary">
                  / {m.target} {m.unit}
                </span>
              </div>
              <div className="mt-3 w-full h-2 rounded-full bg-surface border border-outline-subtle overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Meal Log Form */}
        <form
          onSubmit={handleAddMeal}
          className="lg:col-span-2 rounded-2xl bg-surface-secondary border border-outline p-6 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2.5">
            <Apple className="w-5 h-5 text-primary" />
            <h2 className="font-display text-2xl text-white">LOG MEAL</h2>
          </div>

          <div>
            <label className="block text-xs text-on-surface-secondary mb-1">
              Meal Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Paneer Tikka & Quinoa"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Meal Type
              </label>
              <select
                value={form.mealType}
                onChange={(e) => setForm({ ...form, mealType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snack">Snack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Calories (kcal) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
                placeholder="450"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Protein (g)
              </label>
              <input
                type="number"
                min="0"
                value={form.protein}
                onChange={(e) => setForm({ ...form, protein: e.target.value })}
                placeholder="35"
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Carbs (g)
              </label>
              <input
                type="number"
                min="0"
                value={form.carbs}
                onChange={(e) => setForm({ ...form, carbs: e.target.value })}
                placeholder="40"
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1">
                Fats (g)
              </label>
              <input
                type="number"
                min="0"
                value={form.fats}
                onChange={(e) => setForm({ ...form, fats: e.target.value })}
                placeholder="12"
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-outline text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-[10px] bg-primary hover:bg-primary-hover text-surface font-bold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            Add to Today&apos;s Log
          </button>
        </form>

        {/* Logged Meals */}
        <div className="lg:col-span-3 rounded-2xl bg-surface-secondary border border-outline p-6">
          <h2 className="font-display text-2xl text-white mb-5">TODAY&apos;S MEALS</h2>
          {meals.length === 0 ? (
            <p className="text-sm text-on-surface-secondary">
              No meals logged today. Add your first meal using the form.
            </p>
          ) : (
            <div className="space-y-3">
              {meals.map((meal) => (
                <div
                  key={meal.id}
                  className="p-4 rounded-xl bg-surface border border-outline flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase text-primary">
                      {meal.mealType}
                    </span>
                    <div className="font-semibold text-white text-sm">{meal.name}</div>
                    <div className="text-xs text-on-surface-secondary font-mono tabular-nums mt-1">
                      {meal.calories} kcal • P: {meal.protein}g • C: {meal.carbs}g • F:{' '}
                      {meal.fats}g
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteMeal(meal.id)}
                    aria-label={`Remove ${meal.name}`}
                    className="p-2 rounded-lg bg-surface-elevated text-red-400 hover:bg-red-500/15 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
