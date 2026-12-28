'use client';

import {
  ArrowLeft,
  Award,
  CheckCircle2,
  FolderKanban,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react';
import type { CertificateItem, ProjectItem } from '@/data/portfolio';

interface AuthState {
  loading: boolean;
  authenticated: boolean;
  mode: 'github' | 'local';
  totpEnabled: boolean;
  usingDefaultPassword: boolean;
}

interface ProjectFormState {
  id: string;
  title: string;
  client: string;
  year: string;
  categoryId: string;
  categoryEn: string;
  metricId: string;
  metricEn: string;
  summaryId: string;
  summaryEn: string;
  problemId: string;
  problemEn: string;
  solutionId: string;
  solutionEn: string;
  impactId: string;
  impactEn: string;
  stack: string;
  liveUrl: string;
  githubUrl: string;
  imageUrl: string;
}

interface CertFormState {
  id: string;
  title: string;
  issuer: string;
  year: string;
  credentialId: string;
  credentialEn: string;
  credentialUrl: string;
  imageUrl: string;
}

const emptyProjectForm: ProjectFormState = {
  id: '',
  title: '',
  client: '',
  year: String(new Date().getFullYear()),
  categoryId: 'Web App',
  categoryEn: 'Web App',
  metricId: '',
  metricEn: '',
  summaryId: '',
  summaryEn: '',
  problemId: '',
  problemEn: '',
  solutionId: '',
  solutionEn: '',
  impactId: '',
  impactEn: '',
  stack: 'React, Next.js, Tailwind CSS',
  liveUrl: '',
  githubUrl: 'https://github.com/RezaShptrx',
  imageUrl: '',
};

const emptyCertForm: CertFormState = {
  id: '',
  title: '',
  issuer: '',
  year: String(new Date().getFullYear()),
  credentialId: '',
  credentialEn: '',
  credentialUrl: '',
  imageUrl: '',
};

function projectToForm(p: ProjectItem): ProjectFormState {
  return {
    id: p.id,
    title: p.title,
    client: p.client,
    year: p.year,
    categoryId: p.category.id,
    categoryEn: p.category.en,
    metricId: p.metric.id,
    metricEn: p.metric.en,
    summaryId: p.summary.id,
    summaryEn: p.summary.en,
    problemId: p.problem.id,
    problemEn: p.problem.en,
    solutionId: p.solution.id,
    solutionEn: p.solution.en,
    impactId: p.impact.id,
    impactEn: p.impact.en,
    stack: p.stack.join(', '),
    liveUrl: p.liveUrl,
    githubUrl: p.githubUrl,
    imageUrl: p.imageUrl || '',
  };
}

function certToForm(c: CertificateItem): CertFormState {
  return {
    id: c.id,
    title: c.title,
    issuer: c.issuer,
    year: c.year,
    credentialId: c.credential?.id || '',
    credentialEn: c.credential?.en || '',
    credentialUrl: c.credentialUrl || '',
    imageUrl: c.imageUrl || '',
  };
}

export function AdminDashboard() {
  const [auth, setAuth] = useState<AuthState>({
    loading: true,
    authenticated: false,
    mode: 'local',
    totpEnabled: false,
    usingDefaultPassword: false,
  });
  const [activeTab, setActiveTab] = useState<'projects' | 'certificates'>('projects');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [authError, setAuthError] = useState('');

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(emptyProjectForm);
  const [isEditingProject, setIsEditingProject] = useState(false);

  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [certForm, setCertForm] = useState<CertFormState>(emptyCertForm);
  const [isEditingCert, setIsEditingCert] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadSessionAndData = useCallback(async () => {
    try {
      const authRes = await fetch('/api/auth', { cache: 'no-store' });
      const authData = (await authRes.json()) as {
        authenticated: boolean;
        mode?: 'github' | 'local';
        totpEnabled?: boolean;
        usingDefaultPassword: boolean;
      };
      setAuth({
        loading: false,
        authenticated: authData.authenticated,
        mode: authData.mode || 'local',
        totpEnabled: Boolean(authData.totpEnabled),
        usingDefaultPassword: authData.usingDefaultPassword,
      });

      if (authData.authenticated) {
        const [projRes, certRes] = await Promise.all([
          fetch('/api/projects', { cache: 'no-store' }),
          fetch('/api/certificates', { cache: 'no-store' }),
        ]);
        const projData = (await projRes.json()) as { projects?: ProjectItem[] };
        const certData = (await certRes.json()) as { certificates?: CertificateItem[] };
        if (projData.projects) setProjects(projData.projects);
        if (certData.certificates) setCertificates(certData.certificates);
      }
    } catch {
      setAuth((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    void loadSessionAndData();
  }, [loadSessionAndData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, totpCode }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setAuthError(data.error || 'Login gagal.');
      return;
    }
    setPassword('');
    setTotpCode('');
    await loadSessionAndData();
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setAuth((prev) => ({ ...prev, authenticated: false }));
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'project' | 'certificate'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          setFeedback({ type: 'err', text: data.error || 'Upload gambar gagal.' });
        } else {
          if (target === 'project') {
            setProjectForm((prev) => ({ ...prev, imageUrl: data.url! }));
          } else {
            setCertForm((prev) => ({ ...prev, imageUrl: data.url! }));
          }
          setFeedback({ type: 'ok', text: `Gambar diunggah: ${data.url}` });
        }
      } catch {
        setFeedback({ type: 'err', text: 'Gagal upload gambar.' });
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProjectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: Partial<ProjectItem> = {
      ...(isEditingProject ? { id: projectForm.id } : {}),
      title: projectForm.title,
      client: projectForm.client,
      year: projectForm.year,
      category: {
        id: projectForm.categoryId,
        en: projectForm.categoryEn || projectForm.categoryId,
      },
      metric: {
        id: projectForm.metricId,
        en: projectForm.metricEn || projectForm.metricId,
      },
      summary: {
        id: projectForm.summaryId,
        en: projectForm.summaryEn || projectForm.summaryId,
      },
      problem: {
        id: projectForm.problemId,
        en: projectForm.problemEn || projectForm.problemId,
      },
      solution: {
        id: projectForm.solutionId,
        en: projectForm.solutionEn || projectForm.solutionId,
      },
      impact: {
        id: projectForm.impactId,
        en: projectForm.impactEn || projectForm.impactId,
      },
      stack: projectForm.stack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      liveUrl: projectForm.liveUrl,
      githubUrl: projectForm.githubUrl,
      imageUrl: projectForm.imageUrl || undefined,
      accent: 'emerald',
    };

    try {
      const res = await fetch('/api/projects', {
        method: isEditingProject ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        projects?: ProjectItem[];
        mode?: 'github' | 'local';
        error?: string;
      };
      if (!res.ok || !data.projects) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan proyek.' });
      } else {
        setProjects(data.projects);
        setProjectForm(emptyProjectForm);
        setIsEditingProject(false);
        setFeedback({
          type: 'ok',
          text:
            data.mode === 'github'
              ? 'Proyek tersimpan & di-commit ke GitHub (redeploy otomatis berjalan).'
              : 'Proyek tersimpan di src/data/projects.json (Mode Lokal).',
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSaving(false);
    }
  };

  const handleProjectDelete = async (project: ProjectItem) => {
    if (!window.confirm(`Hapus proyek "${project.title}"?`)) return;
    setFeedback(null);
    const res = await fetch(`/api/projects?id=${encodeURIComponent(project.id)}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as {
      projects?: ProjectItem[];
      mode?: 'github' | 'local';
      error?: string;
    };
    if (!res.ok || !data.projects) {
      setFeedback({ type: 'err', text: data.error || 'Gagal menghapus proyek.' });
      return;
    }
    setProjects(data.projects);
    if (isEditingProject && projectForm.id === project.id) {
      setProjectForm(emptyProjectForm);
      setIsEditingProject(false);
    }
    setFeedback({
      type: 'ok',
      text:
        data.mode === 'github'
          ? 'Proyek dihapus & di-commit ke GitHub.'
          : 'Proyek dihapus dari src/data/projects.json.',
    });
  };

  const handleCertSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: Partial<CertificateItem> = {
      ...(isEditingCert ? { id: certForm.id } : {}),
      title: certForm.title,
      issuer: certForm.issuer,
      year: certForm.year,
      ...(certForm.credentialId
        ? {
            credential: {
              id: certForm.credentialId,
              en: certForm.credentialEn || certForm.credentialId,
            },
          }
        : {}),
      credentialUrl: certForm.credentialUrl || undefined,
      imageUrl: certForm.imageUrl || undefined,
    };

    try {
      const res = await fetch('/api/certificates', {
        method: isEditingCert ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        certificates?: CertificateItem[];
        mode?: 'github' | 'local';
        error?: string;
      };
      if (!res.ok || !data.certificates) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan sertifikat.' });
      } else {
        setCertificates(data.certificates);
        setCertForm(emptyCertForm);
        setIsEditingCert(false);
        setFeedback({
          type: 'ok',
          text:
            data.mode === 'github'
              ? 'Sertifikat tersimpan & di-commit ke GitHub (redeploy otomatis berjalan).'
              : 'Sertifikat tersimpan di src/data/certificates.json (Mode Lokal).',
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCertDelete = async (cert: CertificateItem) => {
    if (!window.confirm(`Hapus sertifikat "${cert.title}"?`)) return;
    setFeedback(null);
    const res = await fetch(`/api/certificates?id=${encodeURIComponent(cert.id)}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as {
      certificates?: CertificateItem[];
      mode?: 'github' | 'local';
      error?: string;
    };
    if (!res.ok || !data.certificates) {
      setFeedback({ type: 'err', text: data.error || 'Gagal menghapus sertifikat.' });
      return;
    }
    setCertificates(data.certificates);
    if (isEditingCert && certForm.id === cert.id) {
      setCertForm(emptyCertForm);
      setIsEditingCert(false);
    }
    setFeedback({
      type: 'ok',
      text:
        data.mode === 'github'
          ? 'Sertifikat dihapus & di-commit ke GitHub.'
          : 'Sertifikat dihapus dari src/data/certificates.json.',
    });
  };

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
        Memuat sesi admin...
      </div>
    );
  }

  if (!auth.authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 text-slate-900">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <div className="flex items-center gap-2.5 text-[#047857]">
            <Lock className="h-5 w-5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              Portfolio Admin
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight">Masuk ke Dashboard</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Kelola daftar proyek dan sertifikat secara serverless.
          </p>

          {auth.usingDefaultPassword && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900">
              <code>ADMIN_PASSWORD</code> belum diatur di env. Password default lokal:{' '}
              <strong>admin123</strong>.
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase text-slate-600"
            >
              Password Admin
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
            />
          </div>

          {auth.totpEnabled && (
            <div className="mt-4">
              <label
                htmlFor="admin-totp"
                className="block text-xs font-semibold uppercase text-slate-600"
              >
                Kode 2FA Authenticator (6 Digit)
              </label>
              <input
                id="admin-totp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 font-mono text-sm tracking-widest focus:border-[#047857] focus:outline-none"
              />
            </div>
          )}

          {authError && <p className="mt-3 text-xs font-medium text-rose-600">{authError}</p>}

          <button
            type="submit"
            className="mt-6 w-full rounded-full bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            Masuk
          </button>

          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Portofolio
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
            >
              <ArrowLeft className="h-4 w-4" />
              Portofolio
            </Link>
            <span className="h-4 w-px bg-slate-200" />
            <h1 className="text-lg font-bold">Dashboard Admin</h1>
            <span className="rounded-full border border-[#047857]/25 bg-[#047857]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#047857]">
              {auth.mode === 'github' ? 'GitHub Auto-Commit' : 'Local Dev Mode'}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                auth.totpEnabled
                  ? 'border-[#047857]/25 bg-[#047857]/10 text-[#047857]'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-800'
              }`}
            >
              {auth.totpEnabled ? '2FA Aktif' : '2FA Belum Aktif'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('projects');
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === 'projects'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                Proyek
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('certificates');
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === 'certificates'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                Sertifikat
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-900 hover:text-slate-950"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {activeTab === 'projects' ? (
        <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Daftar Proyek ({projects.length})</h2>
              <button
                type="button"
                onClick={() => {
                  setProjectForm(emptyProjectForm);
                  setIsEditingProject(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <Plus className="h-3.5 w-3.5" />
                Baru
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 border-t border-b border-slate-200">
              {projects.map((p) => (
                <div key={p.id} className="flex items-start justify-between gap-3 py-4">
                  <div>
                    <div className="font-mono text-[11px] text-slate-600">
                      {p.year} • {p.category.id}
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-950">{p.title}</div>
                    <div className="text-xs text-slate-600">{p.client}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProjectForm(projectToForm(p));
                        setIsEditingProject(true);
                        setFeedback(null);
                      }}
                      aria-label={`Edit ${p.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-[#047857] hover:text-[#047857]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProjectDelete(p)}
                      aria-label={`Hapus ${p.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold">
              {isEditingProject ? `Edit: ${projectForm.title}` : 'Tambah Proyek Baru'}
            </h2>

            {feedback && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'border-[#047857]/30 bg-[#047857]/10 text-[#047857]'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleProjectSubmit} className="mt-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Judul Proyek *</label>
                  <input
                    required
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    placeholder="SkorKita — Sistem Poin Siswa"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Klien / Instansi *
                  </label>
                  <input
                    required
                    value={projectForm.client}
                    onChange={(e) => setProjectForm({ ...projectForm, client: e.target.value })}
                    placeholder="SMKN 12 Jakarta"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Tahun *</label>
                  <input
                    required
                    value={projectForm.year}
                    onChange={(e) => setProjectForm({ ...projectForm, year: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Kategori (ID)</label>
                  <input
                    value={projectForm.categoryId}
                    onChange={(e) => setProjectForm({ ...projectForm, categoryId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Metrik / Hasil</label>
                  <input
                    value={projectForm.metricId}
                    onChange={(e) => setProjectForm({ ...projectForm, metricId: e.target.value })}
                    placeholder="Dipakai 800+ Siswa"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Ringkasan Singkat (ID)
                </label>
                <input
                  value={projectForm.summaryId}
                  onChange={(e) => setProjectForm({ ...projectForm, summaryId: e.target.value })}
                  placeholder="Sistem pencatatan poin pelanggaran dan prestasi siswa berbasis web."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Masalah</label>
                  <textarea
                    rows={3}
                    value={projectForm.problemId}
                    onChange={(e) => setProjectForm({ ...projectForm, problemId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Solusi</label>
                  <textarea
                    rows={3}
                    value={projectForm.solutionId}
                    onChange={(e) => setProjectForm({ ...projectForm, solutionId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Dampak</label>
                  <textarea
                    rows={3}
                    value={projectForm.impactId}
                    onChange={(e) => setProjectForm({ ...projectForm, impactId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Tech Stack (pisahkan dengan koma)
                </label>
                <input
                  value={projectForm.stack}
                  onChange={(e) => setProjectForm({ ...projectForm, stack: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Live URL</label>
                  <input
                    value={projectForm.liveUrl}
                    onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">GitHub URL</label>
                  <input
                    value={projectForm.githubUrl}
                    onChange={(e) => setProjectForm({ ...projectForm, githubUrl: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Screenshot / Gambar Proyek (Opsional)
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <input
                    value={projectForm.imageUrl}
                    onChange={(e) => setProjectForm({ ...projectForm, imageUrl: e.target.value })}
                    placeholder="Paste URL gambar atau upload file..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#047857] focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:border-[#047857] hover:text-[#047857]">
                    <ImagePlus className="h-4 w-4" />
                    {uploading ? 'Mengunggah...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => handleImageUpload(e, 'project')}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#047857] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                >
                  {saving
                    ? 'Menyimpan...'
                    : isEditingProject
                      ? 'Simpan Perubahan'
                      : 'Tambah Proyek'}
                </button>
                {isEditingProject && (
                  <button
                    type="button"
                    onClick={() => {
                      setProjectForm(emptyProjectForm);
                      setIsEditingProject(false);
                    }}
                    className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>
        </main>
      ) : (
        <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Daftar Sertifikat ({certificates.length})</h2>
              <button
                type="button"
                onClick={() => {
                  setCertForm(emptyCertForm);
                  setIsEditingCert(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <Plus className="h-3.5 w-3.5" />
                Baru
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 border-t border-b border-slate-200">
              {certificates.map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-3 py-4">
                  <div>
                    <div className="font-mono text-[11px] text-slate-600">
                      {c.year} • {c.issuer}
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-950">{c.title}</div>
                    {c.credential?.id && (
                      <div className="text-xs text-[#047857]">{c.credential.id}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCertForm(certToForm(c));
                        setIsEditingCert(true);
                        setFeedback(null);
                      }}
                      aria-label={`Edit ${c.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-[#047857] hover:text-[#047857]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCertDelete(c)}
                      aria-label={`Hapus ${c.title}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold">
              {isEditingCert ? `Edit: ${certForm.title}` : 'Tambah Sertifikat Baru'}
            </h2>

            {feedback && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'border-[#047857]/30 bg-[#047857]/10 text-[#047857]'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleCertSubmit} className="mt-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Judul Sertifikat *
                </label>
                <input
                  required
                  value={certForm.title}
                  onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                  placeholder="Dicoding Full-Stack Web Developer"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Penerbit / Penyelenggara *
                  </label>
                  <input
                    required
                    value={certForm.issuer}
                    onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                    placeholder="Dicoding Indonesia"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Tahun *</label>
                  <input
                    required
                    value={certForm.year}
                    onChange={(e) => setCertForm({ ...certForm, year: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Keterangan / Predikat (ID)
                  </label>
                  <input
                    value={certForm.credentialId}
                    onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })}
                    placeholder="Juara Harapan 1 / Lulusan Terbaik"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Keterangan (EN - Opsional)
                  </label>
                  <input
                    value={certForm.credentialEn}
                    onChange={(e) => setCertForm({ ...certForm, credentialEn: e.target.value })}
                    placeholder="4th Place / Graduate"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Link Kredensial / Verifikasi (Opsional)
                </label>
                <input
                  value={certForm.credentialUrl}
                  onChange={(e) => setCertForm({ ...certForm, credentialUrl: e.target.value })}
                  placeholder="https://www.dicoding.com/certificates/..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Foto / Scan Sertifikat (Opsional)
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <input
                    value={certForm.imageUrl}
                    onChange={(e) => setCertForm({ ...certForm, imageUrl: e.target.value })}
                    placeholder="Paste URL gambar atau upload file..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#047857] focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:border-[#047857] hover:text-[#047857]">
                    <ImagePlus className="h-4 w-4" />
                    {uploading ? 'Mengunggah...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => handleImageUpload(e, 'certificate')}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#047857] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                >
                  {saving
                    ? 'Menyimpan...'
                    : isEditingCert
                      ? 'Simpan Perubahan'
                      : 'Tambah Sertifikat'}
                </button>
                {isEditingCert && (
                  <button
                    type="button"
                    onClick={() => {
                      setCertForm(emptyCertForm);
                      setIsEditingCert(false);
                    }}
                    className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>
        </main>
      )}
    </div>
  );
}
