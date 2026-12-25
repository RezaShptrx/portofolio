import fs from 'node:fs/promises';
import path from 'node:path';
import type { ProjectItem } from '@/data/portfolio';

const PROJECTS_FILE_REL = 'src/data/projects.json';
const PROJECTS_FILE_ABS = path.join(process.cwd(), PROJECTS_FILE_REL);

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

export async function readProjects(): Promise<ProjectItem[]> {
  if (isGitHubConfigured()) {
    try {
      const file = await githubGetFile(PROJECTS_FILE_REL);
      if (file) {
        return JSON.parse(file.content) as ProjectItem[];
      }
    } catch {
      // Fallback to bundled local file if GitHub API is temporarily unreachable
    }
  }

  const raw = await fs.readFile(PROJECTS_FILE_ABS, 'utf8');
  return JSON.parse(raw) as ProjectItem[];
}

export async function writeProjects(
  projects: ProjectItem[],
  commitMessage: string
): Promise<{ mode: 'github' | 'local' }> {
  const formatted = JSON.stringify(projects, null, 2) + '\n';

  if (isGitHubConfigured()) {
    const existing = await githubGetFile(PROJECTS_FILE_REL);
    const base64 = Buffer.from(formatted, 'utf8').toString('base64');
    await githubPutFile(PROJECTS_FILE_REL, base64, commitMessage, existing?.sha);
    return { mode: 'github' };
  }

  await fs.writeFile(PROJECTS_FILE_ABS, formatted, 'utf8');
  return { mode: 'local' };
}

export async function saveUploadedImage(
  filename: string,
  base64Payload: string
): Promise<{ url: string; mode: 'github' | 'local' }> {
  const baseName = path.basename(filename).replace(/\.\./g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeName = `${Date.now()}-${baseName || 'image.png'}`;
  const relPath = `public/uploads/${safeName}`;

  if (isGitHubConfigured()) {
    const existing = await githubGetFile(relPath);
    await githubPutFile(
      relPath,
      base64Payload,
      `chore(admin): upload project image ${safeName}`,
      existing?.sha
    );
    return { url: `/uploads/${safeName}`, mode: 'github' };
  }

  const absDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(absDir, { recursive: true });
  await fs.writeFile(path.join(absDir, safeName), Buffer.from(base64Payload, 'base64'));
  return { url: `/uploads/${safeName}`, mode: 'local' };
}
