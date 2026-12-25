'use client';

import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react';
import type { ProjectItem } from '@/data/portfolio';

interface AuthState {
  loading: boolean;
  authenticated: boolean;
  mode: 'github' | 'local';
  usingDefaultPassword: boolean;
}

interface FormState {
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

const emptyForm: FormState = {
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

function projectToForm(p: ProjectItem): FormState {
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

export function AdminDashboard() {
  const [auth, setAuth] = useState<AuthState>({
    loading: true,
    authenticated: false,
    mode: 'local',
    usingDefaultPassword: false,
  });
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadSessionAndProjects = useCallback(async () => {
    try {
      const authRes = await fetch('/api/auth', { cache: 'no-store' });
      const authData = (await authRes.json()) as {
        authenticated: boolean;
        mode: 'github' | 'local';
        usingDefaultPassword: boolean;
      };
      setAuth({
        loading: false,
        authenticated: authData.authenticated,
        mode: authData.mode,
        usingDefaultPassword: authData.usingDefaultPassword,
      });

      if (authData.authenticated) {
        const projRes = await fetch('/api/projects', { cache: 'no-store' });
        const projData = (await projRes.json()) as { projects?: ProjectItem[] };
        if (projData.projects) setProjects(projData.projects);
      }
    } catch {
      setAuth((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    void loadSessionAndProjects();
  }, [loadSessionAndProjects]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setAuthError(data.error || 'Login gagal.');
      return;
    }
    setPassword('');
    await loadSessionAndProjects();
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setAuth((prev) => ({ ...prev, authenticated: false }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
          setForm((prev) => ({ ...prev, imageUrl: data.url! }));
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: Partial<ProjectItem> = {
      ...(isEditing ? { id: form.id } : {}),
      title: form.title,
      client: form.client,
      year: form.year,
      category: { id: form.categoryId, en: form.categoryEn || form.categoryId },
      metric: { id: form.metricId, en: form.metricEn || form.metricId },
      summary: { id: form.summaryId, en: form.summaryEn || form.summaryId },
      problem: { id: form.problemId, en: form.problemEn || form.problemId },
      solution: { id: form.solutionId, en: form.solutionEn || form.solutionId },
      impact: { id: form.impactId, en: form.impactEn || form.impactId },
      stack: form.stack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      liveUrl: form.liveUrl,
      githubUrl: form.githubUrl,
      imageUrl: form.imageUrl || undefined,
      accent: 'emerald',
    };

    try {
      const res = await fetch('/api/projects', {
        method: isEditing ? 'PUT' : 'POST',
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
        setForm(emptyForm);
        setIsEditing(false);
        setFeedback({
          type: 'ok',
          text:
            data.mode === 'github'
              ? 'Tersimpan & di-commit ke GitHub (redeploy otomatis berjalan).'
              : 'Tersimpan di src/data/projects.json (Mode Lokal).',
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project: ProjectItem) => {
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
    if (isEditing && form.id === project.id) {
      setForm(emptyForm);
      setIsEditing(false);
    }
    setFeedback({
      type: 'ok',
      text:
        data.mode === 'github'
          ? 'Proyek dihapus & di-commit ke GitHub.'
          : 'Proyek dihapus dari src/data/projects.json.',
    });
  };

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] text-sm text-[#52524B]">
        Memuat sesi admin...
      </div>
    );
  }

  if (!auth.authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 text-[#18181B]">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-[#18181B]/12 bg-white p-8 shadow-sm"
        >
          <div className="flex items-center gap-2.5 text-[#059669]">
            <Lock className="h-5 w-5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              Portfolio Admin
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight">Masuk ke Dashboard</h1>
          <p className="mt-1.5 text-sm text-[#52524B]">
            Kelola daftar proyek portofolio secara serverless.
          </p>

          {auth.usingDefaultPassword && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900">
              <code>ADMIN_PASSWORD</code> belum diatur di env. Password default lokal:{' '}
              <strong>admin123</strong>.
            </div>
          )}

          <div className="mt-5">
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase text-[#52524B]">
              Password Admin
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              className="mt-1.5 w-full rounded-xl border border-[#18181B]/20 bg-[#F7F5F0] px-4 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
            />
          </div>

          {authError && <p className="mt-3 text-xs font-medium text-rose-600">{authError}</p>}

          <button
            type="submit"
            className="mt-6 w-full rounded-full bg-[#059669] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            Masuk
          </button>

          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#52524B] hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Portofolio
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#18181B]">
      <header className="border-b border-[#18181B]/12 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#52524B] hover:text-[#18181B]"
            >
              <ArrowLeft className="h-4 w-4" />
              Portofolio
            </Link>
            <span className="h-4 w-px bg-[#18181B]/15" />
            <h1 className="text-lg font-bold">Admin Proyek</h1>
            <span className="rounded-full border border-[#059669]/25 bg-[#059669]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#059669]">
              {auth.mode === 'github' ? 'GitHub Auto-Commit' : 'Local Dev Mode'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#18181B]/15 px-3.5 py-1.5 text-xs font-semibold text-[#52524B] hover:border-[#18181B] hover:text-[#18181B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12">
        {/* Left: Project List */}
        <section className="lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Daftar Proyek ({projects.length})</h2>
            <button
              type="button"
              onClick={() => {
                setForm(emptyForm);
                setIsEditing(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
            >
              <Plus className="h-3.5 w-3.5" />
              Baru
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#18181B]/12 border-t border-b border-[#18181B]/12">
            {projects.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-3 py-4">
                <div>
                  <div className="font-mono text-[11px] text-[#52524B]">
                    {p.year} • {p.category.id}
                  </div>
                  <div className="mt-0.5 font-semibold text-[#18181B]">{p.title}</div>
                  <div className="text-xs text-[#52524B]">{p.client}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setForm(projectToForm(p));
                      setIsEditing(true);
                      setFeedback(null);
                    }}
                    aria-label={`Edit ${p.title}`}
                    className="rounded-lg border border-[#18181B]/15 p-2 text-[#52524B] hover:border-[#059669] hover:text-[#059669]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    aria-label={`Hapus ${p.title}`}
                    className="rounded-lg border border-[#18181B]/15 p-2 text-[#52524B] hover:border-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Add / Edit Form */}
        <section className="rounded-2xl border border-[#18181B]/12 bg-white p-6 sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-bold">
            {isEditing ? `Edit: ${form.title}` : 'Tambah Proyek Baru'}
          </h2>

          {feedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'border-[#059669]/30 bg-[#059669]/10 text-[#047857]'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Judul Proyek *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="SkorKita — Sistem Poin Siswa"
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Klien / Instansi *</label>
                <input
                  required
                  value={form.client}
                  onChange={(e) => setForm({ ...form, client: e.target.value })}
                  placeholder="SMKN 12 Jakarta"
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Tahun *</label>
                <input
                  required
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Kategori (ID)</label>
                <input
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Metrik / Hasil</label>
                <input
                  value={form.metricId}
                  onChange={(e) => setForm({ ...form, metricId: e.target.value })}
                  placeholder="Dipakai 800+ Siswa"
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#52524B]">Ringkasan Singkat (ID)</label>
              <input
                value={form.summaryId}
                onChange={(e) => setForm({ ...form, summaryId: e.target.value })}
                placeholder="Sistem pencatatan poin pelanggaran dan prestasi siswa berbasis web."
                className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Masalah</label>
                <textarea
                  rows={3}
                  value={form.problemId}
                  onChange={(e) => setForm({ ...form, problemId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Solusi</label>
                <textarea
                  rows={3}
                  value={form.solutionId}
                  onChange={(e) => setForm({ ...form, solutionId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Dampak</label>
                <textarea
                  rows={3}
                  value={form.impactId}
                  onChange={(e) => setForm({ ...form, impactId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#52524B]">
                Tech Stack (pisahkan dengan koma)
              </label>
              <input
                value={form.stack}
                onChange={(e) => setForm({ ...form, stack: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 font-mono text-xs focus:border-[#059669] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">Live URL</label>
                <input
                  value={form.liveUrl}
                  onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#52524B]">GitHub URL</label>
                <input
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#18181B]/20 px-3.5 py-2 focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#52524B]">
                Screenshot / Gambar Proyek (Opsional)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="Paste URL gambar atau upload file..."
                  className="min-w-0 flex-1 rounded-xl border border-[#18181B]/20 px-3.5 py-2 text-xs focus:border-[#059669] focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#18181B]/20 px-3.5 py-2 text-xs font-semibold hover:border-[#059669] hover:text-[#059669]">
                  <ImagePlus className="h-4 w-4" />
                  {uploading ? 'Mengunggah...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageUpload}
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
                className="rounded-full bg-[#059669] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-50"
              >
                {saving
                  ? 'Menyimpan...'
                  : isEditing
                    ? 'Simpan Perubahan'
                    : 'Tambah Proyek'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setForm(emptyForm);
                    setIsEditing(false);
                  }}
                  className="rounded-full border border-[#18181B]/20 px-5 py-2.5 text-sm font-semibold text-[#52524B] hover:text-[#18181B]"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
