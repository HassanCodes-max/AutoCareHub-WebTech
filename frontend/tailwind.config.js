/** @type {import('tailwindcss').Config} */
export default {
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
          100: '#E7ECF4',
          50: '#F3F6FA',
        },
        brand: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          500: '#22C55E',
          600: '#16A34A',
          700: '#15803D',
        },
        ink: '#172033',
        muted: '#64748B',
        line: '#E2E8F0',
        page: '#F8FAFC',
        warning: { 50: '#FFFBEB', 100: '#FEF3C7', 500: '#F59E0B', 700: '#B45309' },
        danger: { 50: '#FEF2F2', 100: '#FEE2E2', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C' },
        info: { 50: '#EFF6FF', 100: '#DBEAFE', 500: '#3B82F6', 700: '#1D4ED8' },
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
