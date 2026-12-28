'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Award, X } from 'lucide-react';
import { useEffect } from 'react';
import { portfolioData, type CertificateItem, type Lang } from '../data/portfolio';

interface CertificateModalProps {
  certificate: CertificateItem | null;
  lang: Lang;
  onClose: () => void;
}

export function CertificateModal({ certificate, lang, onClose }: CertificateModalProps) {
  const { ui } = portfolioData;

  useEffect(() => {
    if (!certificate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [certificate, onClose]);

  return (
    <AnimatePresence>
      {certificate && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto border-t border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#121815] sm:rounded-2xl sm:border sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-zinc-800">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                  <span>{certificate.year}</span>
                  <span>/</span>
                  <span>{certificate.issuer}</span>
                </div>
                <h3
                  id="certificate-modal-title"
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100"
                >
                  {certificate.title}
                </h3>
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

            {/* Lightbox Image or Foil Credential Plaque */}
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 dark:border-zinc-800">
              {certificate.imageUrl ? (
                <img
                  src={certificate.imageUrl}
                  alt={certificate.title}
                  className="max-h-[55vh] w-full bg-slate-950 object-contain"
                />
              ) : (
                <div className="relative overflow-hidden bg-gradient-to-br from-[#0B0F0D] via-[#102019] to-[#0B0F0D] p-8 text-slate-100">
                  <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#10B981]/15 blur-3xl" />
                  <div className="flex items-center justify-between font-mono text-[11px] text-emerald-400">
                    <span>VERIFIED CREDENTIAL</span>
                    <span>{certificate.year}</span>
                  </div>
                  <div className="mt-6 text-xl font-bold tracking-tight text-white sm:text-2xl">
                    {certificate.title}
                  </div>
                  <div className="mt-2 text-sm text-slate-300">{certificate.issuer}</div>
                  {certificate.credential?.[lang] && (
                    <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                      <Award className="h-3.5 w-3.5" />
                      {certificate.credential[lang]}
                    </div>
                  )}
                </div>
              )}
            </div>

            {certificate.imageUrl && certificate.credential?.[lang] && (
              <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#047857] dark:text-[#10B981]">
                <Award className="h-4 w-4 shrink-0" />
                {certificate.credential[lang]}
              </p>
            )}

            {certificate.credentialUrl && (
              <div className="mt-6 flex items-center gap-4 border-t border-slate-200 pt-5 dark:border-zinc-800">
                <a
                  href={certificate.credentialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] dark:bg-[#10B981] dark:text-[#0B0F0D] dark:hover:bg-[#34D399]"
                >
                  {ui.viewCredential[lang]}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
