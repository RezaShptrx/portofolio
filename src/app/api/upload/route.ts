import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { saveUploadedImage } from '@/lib/githubStorage';
import {
  MAX_IMAGE_BYTES,
  MIME_TO_EXT,
  matchesImageMagicBytes,
} from '@/lib/imageValidation';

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

    const mime = match[1];
    const ext = MIME_TO_EXT[mime];
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar maksimal 2 MB.' },
        { status: 400 }
      );
    }

    if (!ext || !matchesImageMagicBytes(buffer, mime)) {
      return NextResponse.json(
        { error: 'Isi file tidak cocok dengan format gambar yang diizinkan.' },
        { status: 400 }
      );
    }

    const { url, mode } = await saveUploadedImage(body.filename, buffer, ext);
    return NextResponse.json({ url, mode });
  } catch (err) {
    console.error('[api/upload] error:', err);
    return NextResponse.json({ error: 'Gagal upload gambar.' }, { status: 500 });
  }
}
