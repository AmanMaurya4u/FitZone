import { useState } from 'react';
import { Calculator, Activity } from 'lucide-react';

export default function BMICalculatorWidget() {
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('72');
  const [result, setResult] = useState(null);

  const calculateBMI = (e) => {
    e.preventDefault();
    const h = parseFloat(heightCm);
    const w = parseFloat(weightKg);
    if (!h || !w || h <= 0 || w <= 0) return;

    const hMeters = h / 100;
    const bmi = Number((w / (hMeters * hMeters)).toFixed(1));

    let category = 'Normal Weight';
    let color = 'text-[#C6FF00]';
    let advice = 'Great baseline! Focus on progressive strength and lean muscle maintenance.';

    if (bmi < 18.5) {
      category = 'Underweight';
      color = 'text-sky-400';
      advice = 'Prioritize a calorie-surplus nutrition plan paired with compound strength training.';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Overweight';
      color = 'text-amber-400';
      advice = 'Combine metabolic HIIT conditioning with 3x weekly resistance workouts.';
    } else if (bmi >= 30) {
      category = 'Obese';
      color = 'text-red-400';
      advice = 'Start with low-impact cardio, mobility, and guided coaching check-ins.';
    }

    setResult({ bmi, category, color, advice });
  };

  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 border border-white/10">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-2xl tracking-wide text-white">
            INSTANT BMI CALCULATOR
          </h3>
          <p className="text-xs text-neutral-400">
            Check your Body Mass Index and recommended training focus
          </p>
        </div>
      </div>

      <form onSubmit={calculateBMI} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Height (cm)
          </label>
          <input
            type="number"
            min="80"
            max="250"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white focus:outline-none focus:border-[#C6FF00]"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Weight (kg)
          </label>
          <input
            type="number"
            min="25"
            max="300"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white focus:outline-none focus:border-[#C6FF00]"
            required
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm tracking-wide hover:bg-[#d8ff4d] transition shadow-neon"
        >
          Calculate BMI
        </button>
      </form>

      {result && (
        <div className="mt-6 p-5 rounded-xl bg-[#0A0A0A] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-neutral-400">
              <Activity className="w-4 h-4 text-[#C6FF00]" />
              Your BMI Result
            </div>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-display text-4xl text-white">{result.bmi}</span>
              <span className={`text-sm font-bold ${result.color}`}>{result.category}</span>
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">{result.advice}</p>
          </div>
        </div>
      )}
    </div>
  );
}
