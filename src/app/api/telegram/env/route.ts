import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { verifyEnvEditorToken } from '@/lib/envEditorToken';
import { sendTelegramMessage } from '@/lib/telegram';

function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function getEnvPath(): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), '.env.local');
}

export async function GET(request: Request) {
  if (process.env.ENABLE_SELF_UPDATE !== 'true') {
    return NextResponse.json({ error: 'Disabled' }, { status: 403 });
  }

  const token = extractBearerToken(request);
  if (!verifyEnvEditorToken(token)) {
    return NextResponse.json({ error: 'Token tidak valid atau kedaluwarsa.' }, { status: 401 });
  }

  try {
    const envPath = getEnvPath();
    const content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    return NextResponse.json({ content });
  } catch {
    return NextResponse.json({ error: 'Gagal membaca .env.local.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (process.env.ENABLE_SELF_UPDATE !== 'true') {
    return NextResponse.json({ error: 'Disabled' }, { status: 403 });
  }

  const token = extractBearerToken(request);
  if (!verifyEnvEditorToken(token)) {
    return NextResponse.json({ error: 'Token tidak valid atau kedaluwarsa.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { content?: string };
    if (typeof body.content !== 'string' || body.content.length > 32_768) {
      return NextResponse.json({ error: 'Isi .env.local tidak valid.' }, { status: 400 });
    }

    const normalized = body.content.replace(/\r\n/g, '\n').trimEnd() + '\n';
    fs.writeFileSync(getEnvPath(), normalized, 'utf8');

    const allowedChatId = Number(process.env.TELEGRAM_ALLOWED_USER_ID);
    if (Number.isFinite(allowedChatId) && allowedChatId !== 0) {
      await sendTelegramMessage(
        allowedChatId,
        '✅ .env.local disimpan lewat Nano Editor. Me-restart PM2...'
      );
    }

    const child = spawn('pm2', ['restart', 'portofolio'], {
      cwd: process.cwd(),
      detached: true,
      stdio: 'ignore',
    });
    child.unref();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menyimpan .env.local.' }, { status: 500 });
  }
}
