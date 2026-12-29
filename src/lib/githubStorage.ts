import fs from 'node:fs/promises';
import path from 'node:path';
import type { CertificateItem, ProjectItem } from '@/data/portfolio';

export function isGitHubConfigured(): boolean {
  const repo = process.env.GITHUB_REPO || '';
  return Boolean(process.env.GITHUB_TOKEN && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo));
}

function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN!;
  const repo = process.env.GITHUB_REPO!;
  const branch = process.env.GITHUB_BRANCH || 'main';
  return { token, repo, branch };
}

async function githubGetFile(filePath: string): Promise<{ sha: string; content: string } | null> {
  const { token, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    cache: 'no-store',
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub GET failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { sha: string; content: string };
  const decoded = Buffer.from(data.content, 'base64').toString('utf8');
  return { sha: data.sha, content: decoded };
}

async function githubPutFile(
  filePath: string,
  base64Content: string,
  message: string,
  sha?: string
): Promise<void> {
  const { token, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      message,
      content: base64Content,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub PUT failed (${res.status}): ${errText}`);
  }
}

async function readJsonArray<T>(fileName: 'projects.json' | 'certificates.json'): Promise<T[]> {
  const relPath = `src/data/${fileName}`;
  if (isGitHubConfigured()) {
    try {
      const file = await githubGetFile(relPath);
      if (file) {
        return JSON.parse(file.content) as T[];
      }
    } catch {
      // Fallback to bundled local file if GitHub API is temporarily unreachable
    }
  }

  const absPath = path.join(process.cwd(), 'src', 'data', fileName);
  const raw = await fs.readFile(absPath, 'utf8');
  return JSON.parse(raw) as T[];
}

async function writeJsonArray<T>(
  fileName: 'projects.json' | 'certificates.json',
  items: T[],
  commitMessage: string
): Promise<{ mode: 'github' | 'local' }> {
  const relPath = `src/data/${fileName}`;
  const formatted = JSON.stringify(items, null, 2) + '\n';

  if (isGitHubConfigured()) {
    const existing = await githubGetFile(relPath);
    const base64 = Buffer.from(formatted, 'utf8').toString('base64');
    await githubPutFile(relPath, base64, commitMessage, existing?.sha);
    return { mode: 'github' };
  }

  const absPath = path.join(process.cwd(), 'src', 'data', fileName);
  await fs.writeFile(absPath, formatted, 'utf8');
  return { mode: 'local' };
}

export async function readProjects(): Promise<ProjectItem[]> {
  return readJsonArray<ProjectItem>('projects.json');
}

export async function writeProjects(
  projects: ProjectItem[],
  commitMessage: string
): Promise<{ mode: 'github' | 'local' }> {
  return writeJsonArray<ProjectItem>('projects.json', projects, commitMessage);
}

export async function readCertificates(): Promise<CertificateItem[]> {
  return readJsonArray<CertificateItem>('certificates.json');
}

export async function writeCertificates(
  certificates: CertificateItem[],
  commitMessage: string
): Promise<{ mode: 'github' | 'local' }> {
  return writeJsonArray<CertificateItem>('certificates.json', certificates, commitMessage);
}

export async function saveUploadedImage(
  filename: string,
  buffer: Buffer,
  forcedExt: string
): Promise<{ url: string; mode: 'github' | 'local' }> {
  const rawStem = path.basename(filename, path.extname(filename))
    .replace(/\.\./g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 48);
  const safeName = `${Date.now()}-${rawStem || 'image'}.${forcedExt}`;
  const relPath = `public/uploads/${safeName}`;

  if (isGitHubConfigured()) {
    const existing = await githubGetFile(relPath);
    await githubPutFile(
      relPath,
      buffer.toString('base64'),
      `chore(admin): upload image ${safeName}`,
      existing?.sha
    );
    return { url: `/api/uploads/${safeName}`, mode: 'github' };
  }

  const absDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(absDir, { recursive: true });
  await fs.writeFile(path.join(absDir, safeName), buffer);
  return { url: `/api/uploads/${safeName}`, mode: 'local' };
}
