import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-[#263247] dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-slate-800"
    >
      {isDark ? (
        <Moon className="h-4 w-4 text-[#F97316]" />
      ) : (
        <Sun className="h-4 w-4 text-[#EA580C]" />
      )}
    </button>
  );
}
