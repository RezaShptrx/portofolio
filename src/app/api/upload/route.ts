import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { saveUploadedImage } from '@/lib/githubStorage';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { filename?: string; dataUrl?: string };
    if (!body.filename || !body.dataUrl) {
      return NextResponse.json(
        { error: 'Filename dan dataUrl wajib diisi.' },
        { status: 400 }
      );
    }

    const match = body.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' },
        { status: 400 }
      );
    }

    const base64Payload = match[2];
    const byteLength = Buffer.byteLength(base64Payload, 'base64');
    if (byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar maksimal 2 MB.' },
        { status: 400 }
      );
    }

    const { url, mode } = await saveUploadedImage(body.filename, base64Payload);
    return NextResponse.json({ url, mode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal upload gambar.' },
      { status: 500 }
    );
  }
}
