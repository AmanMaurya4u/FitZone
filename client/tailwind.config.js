/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0A',
        charcoal: '#151515',
        surface: '#0A0A0A',
        'surface-secondary': '#151515',
        'surface-elevated': '#1C1B1B',
        outline: '#313030',
        'outline-subtle': '#222222',
        neon: '#C6FF00',
        'neon-dim': '#8FB900',
        primary: '#C6FF00',
        'primary-hover': '#D9FF78',
        'primary-container': '#273500',
        'on-surface-secondary': '#ADABAA',
        'text-muted': '#787776',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 24px rgba(198, 255, 0, 0.25)',
        'neon-strong': '0 0 40px rgba(198, 255, 0, 0.4)',
      },
    },
  },
  plugins: [],
};
