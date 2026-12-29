import type { CertificateItem, ProjectItem } from '@/data/portfolio';
import { sanitizeExternalUrl } from './sanitize';

export type ExtractedEntry =
  | { kind: 'project'; item: ProjectItem }
  | { kind: 'certificate'; item: CertificateItem };

function slugify(text: string, prefix: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || `${prefix}-${Date.now()}`;
}

export async function extractPortfolioEntry(
  userText: string,
  imageDataUrl?: string
): Promise<ExtractedEntry> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error('AI_API_KEY belum diatur di environment.');
  }

  const baseUrl = (process.env.AI_BASE_URL || 'https://ai.sumopod.com/v1').replace(/\/+$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const currentYear = String(new Date().getFullYear());

  const systemPrompt = `Kamu adalah asisten portofolio untuk Reza Aditya Shaputra (siswa RPL SMKN 12 Jakarta, Fullstack Web Developer & UI/UX Designer).
Tugasmu: baca pesan user dan tentukan apakah itu "project" (proyek web/aplikasi/desain) atau "certificate" (sertifikat/lomba/bootcamp/penghargaan).
Kembalikan HANYA JSON valid (tanpa markdown \`\`\`json atau teks lain) dengan salah satu format berikut:

Jika sertifikat:
{
  "kind": "certificate",
  "title": "Nama Sertifikat atau Lomba",
  "issuer": "Nama Penyelenggara / Penerbit",
  "year": "${currentYear}",
  "credential_id": "Predikat/Keterangan singkat dalam Bahasa Indonesia (opsional, misal Juara 1 / Lulusan Full-Stack)",
  "credential_en": "Terjemahan Bahasa Inggris singkat (opsional)",
  "credentialUrl": "URL verifikasi jika ada di pesan, else kosong"
}

Jika proyek:
{
  "kind": "project",
  "title": "Nama Proyek — Subjudul Singkat",
  "client": "Nama Klien / Sekolah / Personal",
  "year": "${currentYear}",
  "category_id": "Kategori singkat ID (misal Web App)",
  "category_en": "Kategori singkat EN (misal Web App)",
  "metric_id": "Dampak/hasil singkat ID (misal Dipakai 500+ Siswa)",
  "metric_en": "Dampak/hasil singkat EN (misal Used by 500+ Students)",
  "summary_id": "Ringkasan 1 kalimat dalam Bahasa Indonesia",
  "summary_en": "Ringkasan 1 kalimat dalam Bahasa Inggris",
  "problem_id": "Masalah yang diselesaikan (ID)",
  "problem_en": "Problem solved (EN)",
  "solution_id": "Solusi teknis yang dibangun (ID)",
  "solution_en": "Technical solution built (EN)",
  "impact_id": "Hasil atau manfaat proyek (ID)",
  "impact_en": "Outcome or impact (EN)",
  "stack": ["Tech1", "Tech2"],
  "liveUrl": "URL demo jika ada di pesan, else https://example.com",
  "githubUrl": "URL GitHub jika ada di pesan, else https://github.com/RezaShptrx"
}

Jangan mengarang metrik angka komersial palsu jika tidak disebutkan user; gunakan deskripsi jujur.${
    imageDataUrl
      ? ' User melampirkan gambar/foto; baca seluruh teks dan detail visual di dalam gambar tersebut dengan teliti.'
      : ''
  }`;

  const userContent = imageDataUrl
    ? [
        {
          type: 'text',
          text:
            userText ||
            'Baca gambar ini dan ekstrak menjadi data sertifikat atau proyek portofolio yang akurat.',
        },
        {
          type: 'image_url',
          image_url: { url: imageDataUrl },
        },
      ]
    : userText;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawContent = data.choices?.[0]?.message?.content?.trim() || '';
  const cleaned = rawContent
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  if (parsed.kind === 'certificate') {
    const title = String(parsed.title || 'Sertifikat Baru').trim().slice(0, 160);
    const issuer = String(parsed.issuer || 'Penyelenggara').trim().slice(0, 120);
    const year = String(parsed.year || currentYear).trim().slice(0, 16);
    const credId = String(parsed.credential_id || '').trim().slice(0, 160);
    const credEn = String(parsed.credential_en || credId).trim().slice(0, 160);
    const credUrl = sanitizeExternalUrl(String(parsed.credentialUrl || ''));

    return {
      kind: 'certificate',
      item: {
        id: slugify(`${title}-${year}`, 'cert'),
        title,
        issuer,
        year,
        ...(credId ? { credential: { id: credId, en: credEn } } : {}),
        ...(credUrl ? { credentialUrl: credUrl } : {}),
      },
    };
  }

  const title = String(parsed.title || 'Proyek Baru').trim().slice(0, 140);
  const stack = Array.isArray(parsed.stack)
    ? parsed.stack.map((s) => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 12)
    : ['Next.js', 'Tailwind CSS'];

  return {
    kind: 'project',
    item: {
      id: slugify(title, 'project'),
      title,
      client: String(parsed.client || 'Personal / Sekolah').trim().slice(0, 100),
      year: String(parsed.year || currentYear).trim().slice(0, 16),
      category: {
        id: String(parsed.category_id || 'Web App').trim().slice(0, 60),
        en: String(parsed.category_en || 'Web App').trim().slice(0, 60),
      },
      metric: {
        id: String(parsed.metric_id || 'Live Production').trim().slice(0, 80),
        en: String(parsed.metric_en || 'Live Production').trim().slice(0, 80),
      },
      summary: {
        id: String(parsed.summary_id || userText).trim().slice(0, 300),
        en: String(parsed.summary_en || userText).trim().slice(0, 300),
      },
      problem: {
        id: String(parsed.problem_id || '').trim().slice(0, 1000),
        en: String(parsed.problem_en || '').trim().slice(0, 1000),
      },
      solution: {
        id: String(parsed.solution_id || '').trim().slice(0, 1000),
        en: String(parsed.solution_en || '').trim().slice(0, 1000),
      },
      impact: {
        id: String(parsed.impact_id || '').trim().slice(0, 1000),
        en: String(parsed.impact_en || '').trim().slice(0, 1000),
      },
      stack,
      liveUrl: sanitizeExternalUrl(String(parsed.liveUrl || ''), 'https://example.com'),
      githubUrl: sanitizeExternalUrl(
        String(parsed.githubUrl || ''),
        'https://github.com/RezaShptrx'
      ),
      accent: 'emerald',
    },
  };
}
