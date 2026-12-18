import BMICalculatorWidget from '../components/BMICalculatorWidget';

export default function BMIPage() {
  return (
    <div className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-bold uppercase tracking-widest text-[#C6FF00]">
          BODY MASS INDEX
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-white mt-2 mb-4">
          BMI <span className="text-[#C6FF00]">CALCULATOR</span>
        </h1>
        <p className="text-neutral-400 text-sm">
          Calculate your Body Mass Index and see standard classification ranges.
        </p>
      </div>

      <BMICalculatorWidget />

      <div className="mt-10 grid sm:grid-cols-4 gap-4">
        {[
          { label: 'Underweight', range: '< 18.5', color: 'text-sky-400' },
          { label: 'Normal', range: '18.5 – 24.9', color: 'text-[#C6FF00]' },
          { label: 'Overweight', range: '25.0 – 29.9', color: 'text-amber-400' },
          { label: 'Obese', range: '≥ 30.0', color: 'text-red-400' },
        ].map((item, i) => (
          <div key={i} className="glass-card rounded-xl p-5 border border-white/10 text-center">
            <div className={`font-display text-2xl ${item.color}`}>{item.range}</div>
            <div className="text-xs text-neutral-400 mt-1">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
