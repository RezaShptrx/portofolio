import { NextResponse } from 'next/server';
import type { CertificateItem } from '@/data/portfolio';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  readCertificates,
  writeCertificates,
} from '@/lib/githubStorage';
import { sanitizeExternalUrl, sanitizeImageUrl } from '@/lib/sanitize';

function normalizeCertificate(input: Partial<CertificateItem>): CertificateItem | null {
  if (!input.title || !input.issuer || !input.year) return null;
  const slug = (input.id || input.title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const credId = input.credential?.id?.trim().slice(0, 160) || '';
  const credEn = input.credential?.en?.trim().slice(0, 160) || credId;
  const cleanUrl = sanitizeExternalUrl(input.credentialUrl);

  return {
    id: slug || `cert-${Date.now()}`,
    title: input.title.trim().slice(0, 160),
    issuer: input.issuer.trim().slice(0, 120),
    year: String(input.year).trim().slice(0, 16),
    ...(credId ? { credential: { id: credId, en: credEn } } : {}),
    ...(cleanUrl ? { credentialUrl: cleanUrl } : {}),
    ...(sanitizeImageUrl(input.imageUrl) ? { imageUrl: sanitizeImageUrl(input.imageUrl) } : {}),
  };
}

export async function GET() {
  try {
    const certificates = await readCertificates();
    return NextResponse.json({ certificates });
  } catch (err) {
    console.error('[api/certificates GET] error:', err);
    return NextResponse.json({ error: 'Gagal membaca sertifikat.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<CertificateItem>;
    const normalized = normalizeCertificate(body);
    if (!normalized) {
      return NextResponse.json(
        { error: 'Judul, penerbit, dan tahun wajib diisi.' },
        { status: 400 }
      );
    }

    const current = await readCertificates();
    if (current.some((c) => c.id === normalized.id)) {
      normalized.id = `${normalized.id}-${Date.now().toString().slice(-4)}`;
    }

    const updated = [normalized, ...current];
    const { mode } = await writeCertificates(
      updated,
      `feat(certificates): add ${normalized.title}`
    );

    return NextResponse.json({ certificates: updated, mode, created: normalized });
  } catch (err) {
    console.error('[api/certificates POST] error:', err);
    return NextResponse.json({ error: 'Gagal menambah sertifikat.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<CertificateItem>;
    if (!body.id) {
      return NextResponse.json({ error: 'ID sertifikat wajib ada.' }, { status: 400 });
    }

    const normalized = normalizeCertificate(body);
    if (!normalized) {
      return NextResponse.json(
        { error: 'Judul, penerbit, dan tahun wajib diisi.' },
        { status: 400 }
      );
    }
    normalized.id = body.id;

    const current = await readCertificates();
    const index = current.findIndex((c) => c.id === body.id);
    if (index === -1) {
      return NextResponse.json({ error: 'Sertifikat tidak ditemukan.' }, { status: 404 });
    }

    const updated = [...current];
    updated[index] = normalized;
    const { mode } = await writeCertificates(
      updated,
      `chore(certificates): update ${normalized.title}`
    );

    return NextResponse.json({ certificates: updated, mode });
  } catch (err) {
    console.error('[api/certificates PUT] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui sertifikat.' }, { status: 500 });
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

    const current = await readCertificates();
    const target = current.find((c) => c.id === id);
    if (!target) {
      return NextResponse.json({ error: 'Sertifikat tidak ditemukan.' }, { status: 404 });
    }

    const updated = current.filter((c) => c.id !== id);
    const { mode } = await writeCertificates(
      updated,
      `chore(certificates): remove ${target.title}`
    );

    return NextResponse.json({ certificates: updated, mode });
  } catch (err) {
    console.error('[api/certificates DELETE] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus sertifikat.' }, { status: 500 });
  }
}
