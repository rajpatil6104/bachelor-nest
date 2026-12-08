'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition hover:border-brand-action hover:text-brand-action"
    >
      {theme === 'dark' ? (
        <Sun size={20} strokeWidth={2} aria-hidden />
      ) : (
        <Moon size={20} strokeWidth={2} aria-hidden />
      )}
    </button>
  );
}
