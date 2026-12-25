import { NextResponse } from 'next/server';
import type { ProjectItem } from '@/data/portfolio';
import { isAdminAuthenticated } from '@/lib/auth';
import { isGitHubConfigured, readProjects, writeProjects } from '@/lib/githubStorage';

function sanitizeExternalUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Invalid URL falls back safely
  }
  return fallback;
}

function sanitizeImageUrl(raw: string | undefined): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/uploads/') && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Ignore invalid URL
  }
  return undefined;
}

function normalizeProject(input: Partial<ProjectItem>): ProjectItem | null {
  if (!input.title || !input.client || !input.year) return null;
  const slug = (input.id || input.title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return {
    id: slug || `project-${Date.now()}`,
    title: input.title.trim().slice(0, 140),
    client: input.client.trim().slice(0, 100),
    year: String(input.year).trim().slice(0, 16),
    category: {
      id: input.category?.id?.trim().slice(0, 60) || 'Web App',
      en: input.category?.en?.trim().slice(0, 60) || input.category?.id?.trim().slice(0, 60) || 'Web App',
    },
    metric: {
      id: input.metric?.id?.trim().slice(0, 80) || 'Live Production',
      en: input.metric?.en?.trim().slice(0, 80) || input.metric?.id?.trim().slice(0, 80) || 'Live Production',
    },
    summary: {
      id: input.summary?.id?.trim().slice(0, 300) || '',
      en: input.summary?.en?.trim().slice(0, 300) || input.summary?.id?.trim().slice(0, 300) || '',
    },
    problem: {
      id: input.problem?.id?.trim().slice(0, 1000) || '',
      en: input.problem?.en?.trim().slice(0, 1000) || input.problem?.id?.trim().slice(0, 1000) || '',
    },
    solution: {
      id: input.solution?.id?.trim().slice(0, 1000) || '',
      en: input.solution?.en?.trim().slice(0, 1000) || input.solution?.id?.trim().slice(0, 1000) || '',
    },
    impact: {
      id: input.impact?.id?.trim().slice(0, 1000) || '',
      en: input.impact?.en?.trim().slice(0, 1000) || input.impact?.id?.trim().slice(0, 1000) || '',
    },
    stack: Array.isArray(input.stack)
      ? input.stack.map((s) => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 12)
      : [],
    liveUrl: sanitizeExternalUrl(input.liveUrl, 'https://example.com'),
    githubUrl: sanitizeExternalUrl(input.githubUrl, 'https://github.com/RezaShptrx'),
    imageUrl: sanitizeImageUrl(input.imageUrl),
    accent: input.accent || 'emerald',
  };
}

export async function GET() {
  try {
    const projects = await readProjects();
    return NextResponse.json({
      projects,
      mode: isGitHubConfigured() ? 'github' : 'local',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membaca proyek.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ProjectItem>;
    const normalized = normalizeProject(body);
    if (!normalized) {
      return NextResponse.json(
        { error: 'Title, client, dan year wajib diisi.' },
        { status: 400 }
      );
    }

    const current = await readProjects();
    if (current.some((p) => p.id === normalized.id)) {
      normalized.id = `${normalized.id}-${Date.now().toString().slice(-4)}`;
    }

    const updated = [normalized, ...current];
    const { mode } = await writeProjects(
      updated,
      `feat(projects): add ${normalized.title}`
    );

    return NextResponse.json({ projects: updated, mode, created: normalized });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menambah proyek.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ProjectItem>;
    if (!body.id) {
      return NextResponse.json({ error: 'ID proyek wajib ada.' }, { status: 400 });
    }

    const normalized = normalizeProject(body);
    if (!normalized) {
      return NextResponse.json(
        { error: 'Title, client, dan year wajib diisi.' },
        { status: 400 }
      );
    }
    normalized.id = body.id;

    const current = await readProjects();
    const index = current.findIndex((p) => p.id === body.id);
    if (index === -1) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    const updated = [...current];
    updated[index] = normalized;
    const { mode } = await writeProjects(
      updated,
      `chore(projects): update ${normalized.title}`
    );

    return NextResponse.json({ projects: updated, mode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui proyek.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Parameter id wajib ada.' }, { status: 400 });
    }

    const current = await readProjects();
    const target = current.find((p) => p.id === id);
    if (!target) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    const updated = current.filter((p) => p.id !== id);
    const { mode } = await writeProjects(
      updated,
      `chore(projects): remove ${target.title}`
    );

    return NextResponse.json({ projects: updated, mode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus proyek.' },
      { status: 500 }
    );
  }
}
