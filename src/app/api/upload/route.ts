import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { saveUploadedImage } from '@/lib/githubStorage';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function matchesImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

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
    const base64Payload = match[2];
    const buffer = Buffer.from(base64Payload, 'base64');

    if (buffer.byteLength > MAX_BYTES) {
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
