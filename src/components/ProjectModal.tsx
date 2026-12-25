'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { useEffect } from 'react';
import { portfolioData, type Lang, type ProjectItem } from '../data/portfolio';
import { GitHubIcon } from './BrandIcons';

interface ProjectModalProps {
  project: ProjectItem | null;
  lang: Lang;
  onClose: () => void;
}

export function ProjectModal({ project, lang, onClose }: ProjectModalProps) {
  const { ui } = portfolioData;

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto border-t border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#121815] sm:rounded-2xl sm:border sm:p-10"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-zinc-800">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                  <span>{project.year}</span>
                  <span>/</span>
                  <span>{project.client}</span>
                  <span>/</span>
                  <span>{project.category[lang]}</span>
                </div>
                <h3
                  id="project-modal-title"
                  className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100 sm:text-3xl"
                >
                  {project.title}
                </h3>
                <div className="mt-3 inline-flex items-center gap-2 font-mono text-xs font-medium text-[#047857] dark:text-[#10B981]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#047857] dark:bg-[#10B981]" />
                  {project.metric[lang]}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={ui.close[lang]}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-zinc-800">
              <div className="py-5">
                <div className="font-mono text-[11px] font-medium tracking-wider text-slate-600 uppercase dark:text-slate-400">
                  {ui.modalProblem[lang]}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {project.problem[lang]}
                </p>
              </div>

              <div className="py-5">
                <div className="font-mono text-[11px] font-medium tracking-wider text-slate-600 uppercase dark:text-slate-400">
                  {ui.modalSolution[lang]}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {project.solution[lang]}
                </p>
              </div>

              <div className="py-5">
                <div className="font-mono text-[11px] font-medium tracking-wider text-[#047857] uppercase dark:text-[#10B981]">
                  {ui.modalImpact[lang]}
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-slate-950 dark:text-slate-100">
                  {project.impact[lang]}
                </p>
              </div>

              <div className="py-5">
                <div className="font-mono text-[11px] font-medium tracking-wider text-slate-600 uppercase dark:text-slate-400">
                  {ui.modalStack[lang]}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  {project.stack.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-6 dark:border-zinc-800">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] dark:bg-[#10B981] dark:text-[#0B0F0D] dark:hover:bg-[#34D399]"
              >
                {ui.liveDemo[lang]}
                <ArrowUpRight className="h-4 w-4" />
              </a>

              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900 dark:border-zinc-700 dark:text-slate-100 dark:hover:border-slate-300"
              >
                <GitHubIcon className="h-4 w-4" />
                {ui.sourceCode[lang]}
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
