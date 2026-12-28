'use client';

import { Moon, Sun } from 'lucide-react';
import { portfolioData, type Lang } from '../data/portfolio';

interface TopBarProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function TopBar({ lang, onToggleLang, theme, onToggleTheme }: TopBarProps) {
  const { profile } = portfolioData;

  return (
    <header className="sticky top-4 z-40 mx-auto max-w-6xl px-4 sm:px-8">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white/85 px-4 py-2.5 shadow-sm backdrop-blur-md transition-colors duration-300 dark:border-zinc-800/90 dark:bg-[#121815]/85">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#047857] font-mono text-xs font-bold text-white dark:bg-[#10B981] dark:text-[#0B0F0D]">
            {profile.initials}
          </span>
          <span className="hidden sm:inline">{profile.name}</span>
        </a>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400 md:flex">
          <a href="#projects" className="transition-colors hover:text-slate-950 dark:hover:text-white">
            {lang === 'id' ? 'Proyek' : 'Projects'}
          </a>
          <a href="#skills" className="transition-colors hover:text-slate-950 dark:hover:text-white">
            {lang === 'id' ? 'Keahlian' : 'Skills'}
          </a>
          <a href="#certificates" className="transition-colors hover:text-slate-950 dark:hover:text-white">
            {lang === 'id' ? 'Sertifikat' : 'Certificates'}
          </a>
          <a href="#contact" className="transition-colors hover:text-slate-950 dark:hover:text-white">
            {lang === 'id' ? 'Kontak' : 'Contact'}
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            {(['id', 'en'] as Lang[]).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onToggleLang(code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition-all ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-zinc-800 dark:text-[#10B981]'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-slate-300 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
