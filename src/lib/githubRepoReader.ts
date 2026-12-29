export function extractGitHubRepoSlug(
  text: string
): { owner: string; repo: string } | null {
  const match = text.match(
    /https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i
  );
  if (!match) return null;
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!owner || !repo) return null;
  return { owner, repo };
}

export async function fetchGitHubRepoContext(
  owner: string,
  repo: string
): Promise<string | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portofolio-telegram-bot',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      cache: 'no-store',
    });
    if (!repoRes.ok) return null;

    const meta = (await repoRes.json()) as {
      full_name?: string;
      description?: string | null;
      homepage?: string | null;
      language?: string | null;
      topics?: string[];
      pushed_at?: string;
      html_url?: string;
    };

    const [langRes, readmeRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, {
        headers,
        cache: 'no-store',
      }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
        headers,
        cache: 'no-store',
      }),
    ]);

    let languages: string[] = [];
    if (langRes.ok) {
      const langJson = (await langRes.json()) as Record<string, number>;
      languages = Object.keys(langJson).slice(0, 6);
    }

    let readmeSnippet = '';
    if (readmeRes.ok) {
      const readmeJson = (await readmeRes.json()) as { content?: string };
      if (readmeJson.content) {
        readmeSnippet = Buffer.from(readmeJson.content, 'base64')
          .toString('utf8')
          .slice(0, 3500);
      }
    }

    const year = meta.pushed_at ? meta.pushed_at.slice(0, 4) : String(new Date().getFullYear());

    return [
      `Repository: ${meta.full_name || `${owner}/${repo}`}`,
      `GitHub URL: ${meta.html_url || `https://github.com/${owner}/${repo}`}`,
      meta.homepage ? `Live/Homepage URL: ${meta.homepage}` : null,
      `Tahun: ${year}`,
      meta.description ? `Deskripsi: ${meta.description}` : null,
      languages.length > 0 ? `Bahasa: ${languages.join(', ')}` : null,
      meta.topics && meta.topics.length > 0 ? `Topics: ${meta.topics.join(', ')}` : null,
      readmeSnippet ? `\nIsi README.md:\n${readmeSnippet}` : null,
    ]
      .filter(Boolean)
      .join('\n');
  } catch {
    return null;
  }
}
