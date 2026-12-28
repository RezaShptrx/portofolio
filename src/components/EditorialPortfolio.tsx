'use client';

import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  portfolioData,
  type CertificateItem,
  type Lang,
  type ProjectItem,
} from '../data/portfolio';
import { GitHubIcon } from './BrandIcons';
import { CertificateModal } from './CertificateModal';
import { ProjectModal } from './ProjectModal';
import { TechLogo } from './TechLogos';

interface EditorialPortfolioProps {
  lang: Lang;
  projects: ProjectItem[];
  certificates: CertificateItem[];
}

function MagneticCta({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20 });
  const springY = useSpring(y, { stiffness: 260, damping: 20 });

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      ref={ref}
      href={href}
      target="_blank"
      rel="noreferrer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      className={className}
    >
      {children}
    </motion.a>
  );
}

function getWibTime() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

function ProjectPreview({ project }: { project: ProjectItem }) {
  if (project.imageUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-900">
        <img
          src={project.imageUrl}
          alt={project.title}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (project.id === 'kasirflow-pos') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0F1F18] p-6 text-emerald-50">
        <div className="flex items-center justify-between font-mono text-[11px] text-emerald-300">
          <span>POS • 12 OUTLETS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            LIVE SYNC
          </span>
        </div>
        <div className="my-auto flex items-end gap-2.5 pt-6">
          {[38, 62, 48, 84, 70, 96, 78].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}%` }}
              className={`w-full rounded-t-md transition-all duration-300 group-hover:opacity-100 ${
                i === 5 ? 'bg-emerald-400' : 'bg-emerald-500/35 opacity-85'
              }`}
            />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-emerald-400/20 pt-3 font-mono text-xs text-emerald-100">
          <span>Rp 48.2M / day</span>
          <span className="text-emerald-300">-38% Audit</span>
        </div>
      </div>
    );
  }

  if (project.id === 'nusantara-studio') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-200/80 p-6 text-slate-900 dark:bg-[#171C19] dark:text-slate-100">
        <div className="flex items-center justify-between font-mono text-[11px] text-slate-700 dark:text-slate-300">
          <span>ARCHITECTURE</span>
          <span>0.9S LCP</span>
        </div>
        <div className="my-auto grid grid-cols-12 gap-3 pt-4">
          <div className="col-span-7 h-24 rounded-lg bg-slate-900/12 dark:bg-white/10" />
          <div className="col-span-5 flex flex-col gap-3">
            <div className="h-10 rounded-lg bg-[#047857]/25 dark:bg-[#10B981]/25" />
            <div className="h-11 rounded-lg bg-slate-900/15 dark:bg-white/15" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-current/15 pt-3 font-mono text-xs">
          <span>Nusantara Studio</span>
          <span className="font-semibold text-[#047857] dark:text-[#10B981]">+64% Leads</span>
        </div>
      </div>
    );
  }

  if (project.id === 'edupay-billing') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-900 p-6 text-slate-100">
        <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
          <span>BILLING PORTAL</span>
          <span className="text-emerald-400">QRIS • VA</span>
        </div>
        <div className="my-auto space-y-2.5 pt-4">
          {[
            { label: 'INV-2025-0841', status: 'PAID' },
            { label: 'INV-2025-0842', status: 'PAID' },
            { label: 'INV-2025-0843', status: 'AUTO-SYNC' },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between border-b border-white/10 pb-2 font-mono text-xs"
            >
              <span className="text-slate-200">{row.label}</span>
              <span className="text-emerald-400">{row.status}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between font-mono text-xs text-slate-300">
          <span>2,400+ Parents</span>
          <span className="text-emerald-400">92% On-time</span>
        </div>
      </div>
    );
  }

  if (project.id === 'veloce-booking') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-emerald-50 p-6 text-slate-900 dark:bg-[#111C17] dark:text-slate-100">
        <div className="flex items-center justify-between font-mono text-[11px] text-slate-700 dark:text-slate-300">
          <span>APPOINTMENTS</span>
          <span>REAL-TIME SLOTS</span>
        </div>
        <div className="my-auto grid grid-cols-3 gap-2.5 pt-4 font-mono text-xs">
          {['09:00', '10:30', '13:00', '14:30', '16:00', '17:30'].map((slot, i) => (
            <div
              key={slot}
              className={`rounded-lg py-2 text-center ${
                i === 1 || i === 4
                  ? 'bg-[#047857] text-white dark:bg-[#10B981] dark:text-[#0B0F0D]'
                  : 'bg-slate-900/8 text-slate-800 dark:bg-white/10 dark:text-slate-200'
              }`}
            >
              {slot}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-current/15 pt-3 font-mono text-xs">
          <span>Veloce Clinic</span>
          <span className="font-semibold text-[#047857] dark:text-[#10B981]">-50% No-Show</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0F1F18] p-6 text-slate-100">
      <div className="flex items-center justify-between font-mono text-[11px] text-emerald-300">
        <span>{project.year}</span>
        <span>{project.client}</span>
      </div>
      <div className="my-auto pt-4">
        <div className="font-mono text-xs text-emerald-400">{project.category.en}</div>
        <div className="mt-1.5 text-xl font-bold tracking-tight text-white">
          {project.title}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs text-slate-300">
        <span>{project.stack.slice(0, 3).join(' • ')}</span>
        <span className="text-emerald-400">{project.metric.en}</span>
      </div>
    </div>
  );
}

export function EditorialPortfolio({
  lang,
  projects,
  certificates,
}: EditorialPortfolioProps) {
  const { profile, ui, skills } = portfolioData;
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<CertificateItem | null>(null);
  const [hoveredCert, setHoveredCert] = useState<CertificateItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [wibTime, setWibTime] = useState<string>(() => getWibTime());

  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const previewX = useSpring(cursorX, { stiffness: 320, damping: 28 });
  const previewY = useSpring(cursorY, { stiffness: 320, damping: 28 });

  const handleCertMouseMove = (e: React.MouseEvent) => {
    cursorX.set(e.clientX + 24);
    cursorY.set(e.clientY - 90);
  };

  useEffect(() => {
    const timer = setInterval(() => setWibTime(getWibTime()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  const whatsappHref = `https://wa.me/${profile.whatsappNumber}?text=${encodeURIComponent(
    profile.whatsappMessage[lang]
  )}`;

  const allSkills = skills.flatMap((group) => group.items);
  const rowOneSkills = allSkills.slice(0, Math.ceil(allSkills.length / 2));
  const rowTwoSkills = allSkills.slice(Math.ceil(allSkills.length / 2));

  return (
    <main id="top" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
      {/* 1. Open Editorial Hero */}
      <section className="border-b border-slate-200 pt-14 pb-16 dark:border-zinc-800 sm:pt-20 sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
            <p className="font-mono text-xs font-semibold tracking-wide text-[#047857] dark:text-[#10B981]">
              {profile.role[lang]}
            </p>

            <div className="flex items-center gap-3 font-mono tabular-nums">
              <span>{profile.location}</span>
              <span className="text-slate-300 dark:text-zinc-700">•</span>
              <span>{wibTime} WIB</span>
            </div>
          </div>

          <h1 className="mt-6 max-w-4xl text-4xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-slate-50 sm:text-6xl sm:leading-[1.06]">
            {profile.headline[lang]}
          </h1>

          <div className="mt-8 grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg lg:col-span-7">
              {profile.bio[lang]}
            </p>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
              <a
                href={profile.cvUrl}
                download={profile.cvFilename}
                className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#065F46] dark:bg-[#10B981] dark:text-[#0B0F0D] dark:hover:bg-[#34D399]"
              >
                <Download className="h-4 w-4" />
                {ui.downloadCv[lang]}
              </a>

              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900 dark:border-zinc-700 dark:text-slate-100 dark:hover:border-slate-300"
              >
                <GitHubIcon className="h-4 w-4" />
                {ui.visitGithub[lang]}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-2 py-2 text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-[#047857] hover:decoration-[#047857] dark:text-slate-100 dark:decoration-zinc-700 dark:hover:text-[#10B981] dark:hover:decoration-[#10B981]"
              >
                <MessageCircle className="h-4 w-4" />
                {ui.discussProject[lang]}
              </a>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. Selected Work — Visual Editorial Showcase */}
      <section
        id="projects"
        className="border-b border-slate-200 py-16 dark:border-zinc-800 sm:py-20"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-4xl">
              {ui.selectedWork[lang]}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              {ui.selectedWorkSub[lang]}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {projects.length} {lang === 'id' ? 'Studi Kasus' : 'Case Studies'}
          </span>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-2">
          {projects.map((project, idx) => (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              onClick={() => setSelectedProject(project)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedProject(project);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`${project.title} — ${project.summary[lang]}`}
              className="group cursor-pointer focus:outline-none"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl transition-transform duration-300 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-[#047857]">
                <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.02]">
                  <ProjectPreview project={project} />
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-slate-600 dark:text-slate-400">
                  <span>
                    {project.year} • {project.category[lang]}
                  </span>
                  <span className="font-semibold text-[#047857] dark:text-[#10B981]">
                    {project.metric[lang]}
                  </span>
                </div>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold tracking-tight text-slate-950 transition-colors group-hover:text-[#047857] dark:text-slate-50 dark:group-hover:text-[#10B981] sm:text-2xl">
                    {project.title}
                  </h3>

                  <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`${project.title} GitHub`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                      <GitHubIcon className="h-4 w-4" />
                    </a>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-slate-900 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#047857] dark:text-slate-100 dark:group-hover:text-[#10B981]">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {project.summary[lang]}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {project.stack.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* 3. Skills — Infinite Horizontal Scroll with SVG Logos */}
      <section
        id="skills"
        className="border-b border-slate-200 py-16 dark:border-zinc-800 sm:py-20"
      >
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
            {ui.skillsTitle[lang]}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            {ui.skillsSub[lang]}
          </p>
        </div>

        <div className="marquee-group relative mt-10 space-y-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          {/* Row 1: Scroll Left */}
          <div className="flex w-max animate-marquee-left gap-4">
            {[...rowOneSkills, ...rowOneSkills].map((skill, idx) => (
              <div
                key={`r1-${skill.name}-${idx}`}
                className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-2xs transition-colors hover:border-[#047857]/60 hover:text-[#047857] dark:border-zinc-800 dark:bg-[#121815] dark:text-slate-100 dark:hover:border-[#10B981]/60 dark:hover:text-[#10B981]"
              >
                <TechLogo
                  name={skill.name}
                  className="h-5 w-5 shrink-0 text-[#047857] dark:text-[#10B981]"
                />
                <span className="whitespace-nowrap">{skill.name}</span>
              </div>
            ))}
          </div>

          {/* Row 2: Scroll Right */}
          <div className="flex w-max animate-marquee-right gap-4">
            {[...rowTwoSkills, ...rowTwoSkills].map((skill, idx) => (
              <div
                key={`r2-${skill.name}-${idx}`}
                className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-2xs transition-colors hover:border-[#047857]/60 hover:text-[#047857] dark:border-zinc-800 dark:bg-[#121815] dark:text-slate-100 dark:hover:border-[#10B981]/60 dark:hover:text-[#10B981]"
              >
                <TechLogo
                  name={skill.name}
                  className="h-5 w-5 shrink-0 text-[#047857] dark:text-[#10B981]"
                />
                <span className="whitespace-nowrap">{skill.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Certificates & Awards */}
      <section
        id="certificates"
        className="border-b border-slate-200 py-16 dark:border-zinc-800 sm:py-20"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
              {ui.certificatesTitle[lang]}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              {ui.certificatesSub[lang]}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {certificates.length} {lang === 'id' ? 'Sertifikat' : 'Certificates'}
          </span>
        </div>

        <div
          onMouseMove={handleCertMouseMove}
          onMouseLeave={() => setHoveredCert(null)}
          className="mt-10 divide-y divide-slate-200 border-t border-b border-slate-200 dark:divide-zinc-800 dark:border-zinc-800"
        >
          {certificates.map((cert, idx) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              onClick={() => setSelectedCertificate(cert)}
              onMouseEnter={() => setHoveredCert(cert)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCertificate(cert);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`${cert.title} — ${cert.issuer}`}
              className="group flex cursor-pointer flex-col justify-between gap-4 py-6 transition-colors hover:bg-slate-900/[0.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] dark:hover:bg-white/[0.02] sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                  <span className="tabular-nums">{cert.year}</span>
                  <span>/</span>
                  <span>{cert.issuer}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold tracking-tight text-slate-950 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#047857] dark:text-slate-50 dark:group-hover:text-[#10B981] sm:text-xl">
                  {cert.title}
                </h3>
                {cert.credential?.[lang] && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#047857] dark:text-[#10B981]">
                    <Award className="h-4 w-4 shrink-0" />
                    {cert.credential[lang]}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-3">
                {cert.credentialUrl && (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#047857] hover:text-[#047857] dark:border-zinc-700 dark:text-slate-200 dark:hover:border-[#10B981] dark:hover:text-[#10B981]"
                  >
                    {ui.viewCredential[lang]}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 transition-all group-hover:border-[#047857] group-hover:bg-[#047857] group-hover:text-white dark:border-zinc-700 dark:text-slate-300 dark:group-hover:border-[#10B981] dark:group-hover:bg-[#10B981] dark:group-hover:text-[#0B0F0D]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Floating Foil Credential Preview (Desktop Hover) */}
        <AnimatePresence>
          {hoveredCert && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.18 }}
              style={{ left: previewX, top: previewY }}
              className="pointer-events-none fixed z-40 hidden w-72 overflow-hidden rounded-2xl border border-emerald-500/35 bg-[#0B0F0D] text-slate-100 shadow-2xl md:block"
            >
              {hoveredCert.imageUrl ? (
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={hoveredCert.imageUrl}
                    alt={hoveredCert.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#0B0F0D]/80 via-transparent to-emerald-400/20" />
                  <div className="absolute inset-x-0 bottom-0 p-3 font-mono text-[10px] text-emerald-300">
                    {hoveredCert.issuer} • {hoveredCert.year}
                  </div>
                </div>
              ) : (
                <div className="relative overflow-hidden bg-gradient-to-br from-[#0B0F0D] via-[#11241C] to-[#0B0F0D] p-5">
                  <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl" />
                  <div className="flex items-center justify-between font-mono text-[10px] text-emerald-400">
                    <span>VERIFIED CREDENTIAL</span>
                    <span>{hoveredCert.year}</span>
                  </div>
                  <div className="mt-3 text-sm font-bold leading-snug text-white">
                    {hoveredCert.title}
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] text-slate-400">
                    {hoveredCert.issuer}
                  </div>
                  {hoveredCert.credential?.[lang] && (
                    <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <Award className="h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-1">{hoveredCert.credential[lang]}</span>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 5. Contact — Minimalist Giant Email + Magnetic CTA */}
      <section id="contact" className="py-20 sm:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
            <span>{profile.replyExpectation[lang]}</span>
          </div>

          <h2 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-slate-50 sm:text-6xl sm:leading-[1.05]">
            {lang === 'id'
              ? 'Punya ide proyek? Mari kita bangun bersama.'
              : 'Got a project in mind? Let’s build it together.'}
          </h2>

          {/* Giant Interactive Email */}
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={`${ui.copyEmail[lang]}: ${profile.email}`}
              className="group relative inline-flex max-w-full flex-wrap items-center gap-3 text-left transition-colors"
            >
              <span className="break-all font-mono text-xl font-bold tracking-tight text-slate-950 underline decoration-[#047857]/45 decoration-2 underline-offset-8 transition-colors group-hover:text-[#047857] group-hover:decoration-[#047857] dark:text-slate-50 dark:decoration-[#10B981]/45 dark:group-hover:text-[#10B981] dark:group-hover:decoration-[#10B981] sm:text-3xl lg:text-4xl">
                {profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1 font-mono text-xs font-semibold text-[#047857] transition-colors group-hover:border-[#047857] dark:border-zinc-700 dark:text-[#10B981] dark:group-hover:border-[#10B981]">
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {ui.emailCopied[lang]}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {ui.copyEmail[lang]}
                  </>
                )}
              </span>
            </button>
          </div>

          {/* Magnetic Primary CTA + Secondary Actions */}
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <MagneticCta
              href={whatsappHref}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#047857] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] dark:bg-[#10B981] dark:text-[#0B0F0D] dark:hover:bg-[#34D399]"
            >
              <MessageCircle className="h-4 w-4" />
              {ui.chatWhatsapp[lang]}
              <ArrowUpRight className="h-4 w-4" />
            </MagneticCta>

            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-slate-300 px-6 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900 dark:border-zinc-700 dark:text-slate-100 dark:hover:border-slate-300"
            >
              <Mail className="h-4 w-4" />
              {lang === 'id' ? 'Kirim Email' : 'Send Email'}
            </a>

            <a
              href={profile.cvUrl}
              download={profile.cvFilename}
              className="inline-flex min-h-[48px] items-center gap-2 px-3 py-3 text-sm font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-950 dark:text-slate-300 dark:decoration-zinc-700 dark:hover:text-white"
            >
              <Download className="h-4 w-4" />
              {ui.downloadCv[lang]}
            </a>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 text-xs text-slate-600 dark:border-zinc-800 dark:text-slate-400 sm:flex-row">
        <p>
          © {new Date().getFullYear()} {profile.name} — {profile.role[lang]}
        </p>

        <div className="flex items-center gap-5">
          <a
            href={profile.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            GitHub
          </a>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        lang={lang}
        onClose={() => setSelectedProject(null)}
      />
      <CertificateModal
        certificate={selectedCertificate}
        lang={lang}
        onClose={() => setSelectedCertificate(null)}
      />
    </main>
  );
}
