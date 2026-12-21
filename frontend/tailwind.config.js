/** @type {import('tailwindcss').Config} */
// Theme-aware colours read CSS variables (see src/index.css), so one class such as `bg-surface`
// or `text-heading` is correct in both light and dark mode. Variables hold "R G B" channels so
// Tailwind opacity modifiers (e.g. bg-surface/85) keep working.
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0B1424',
          900: '#101D32',
          800: '#172A46',
          700: '#22385C',
          600: '#2E4772',
          100: v('navy-100'),
          50: v('navy-50'),
        },
        brand: {
          50: v('brand-50'),
          100: v('brand-100'),
          200: v('brand-200'),
          500: '#22C55E',
          600: v('brand-600'),
          700: v('brand-700'),
          hover: '#16A34A',
        },
        ink: v('ink'),
        heading: v('heading'),
        muted: v('muted'),
        line: v('line'),
        page: v('page'),
        surface: v('surface'),
        warning: { 50: v('warning-50'), 100: v('warning-100'), 500: '#F59E0B', 700: v('warning-700') },
        danger: { 50: v('danger-50'), 100: v('danger-100'), 500: '#EF4444', 600: v('danger-600'), 700: v('danger-700'), hover: '#DC2626' },
        info: { 50: v('info-50'), 100: v('info-100'), 500: '#3B82F6', 700: v('info-700') },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 29, 50, 0.04), 0 1px 3px rgba(16, 29, 50, 0.06)',
        'card-hover': '0 4px 12px rgba(16, 29, 50, 0.08), 0 2px 4px rgba(16, 29, 50, 0.04)',
        pop: '0 20px 40px -12px rgba(16, 29, 50, 0.25)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
    },
  },
  plugins: [],
};
