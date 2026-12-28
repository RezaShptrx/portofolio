'use client';

import { useEffect, useState } from 'react';
import { EditorialPortfolio } from '@/components/EditorialPortfolio';
import { TopBar } from '@/components/TopBar';
import type { CertificateItem, Lang, ProjectItem } from '@/data/portfolio';

export function PortfolioClient({
  initialProjects,
  initialCertificates,
}: {
  initialProjects: ProjectItem[];
  initialCertificates: CertificateItem[];
}) {
  const [lang, setLang] = useState<Lang>('id');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors duration-300 dark:bg-[#0B0F0D] dark:text-[#F1F5F9]">
      <TopBar
        lang={lang}
        onToggleLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />
      <EditorialPortfolio
        lang={lang}
        projects={initialProjects}
        certificates={initialCertificates}
      />
    </div>
  );
}
