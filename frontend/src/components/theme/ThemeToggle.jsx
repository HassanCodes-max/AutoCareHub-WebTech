import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Sun/moon switch. `onDark` is for placement on a navy background (sidebar, dark hero).
 * The accessible name always describes the action, e.g. "Switch to dark mode".
 */
export default function ThemeToggle({ className = '', withLabel = false, onDark = false }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = isDark ? Sun : Moon;
  const tone = onDark
    ? 'text-slate-300 hover:bg-white/10 hover:text-white'
    : 'border border-line bg-surface text-muted hover:bg-navy-50 hover:text-heading';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg transition-colors ${withLabel ? 'px-3 text-sm font-medium' : 'w-9'} ${tone} ${className}`}
    >
      <Icon className={`h-[18px] w-[18px] ${isDark ? 'text-warning-500' : ''}`} aria-hidden="true" />
      {withLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
