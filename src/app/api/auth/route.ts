import { NextResponse } from 'next/server';
import {
  createSessionToken,
  isAdminAuthenticated,
  isAuthConfiguredForProd,
  isTotpEnabled,
  isUsingDefaultPassword,
  SESSION_COOKIE_NAME,
  verifyAdminPassword,
  verifyAdminTotp,
} from '@/lib/auth';
import { isGitHubConfigured } from '@/lib/githubStorage';

// Bounded in-memory rate limiter for failed login attempts per IP
const failedAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_IPS = 1000;

function getClientIp(request: Request): string {
  // Prefer proxy-set single-IP headers before x-forwarded-for
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return 'unknown';
}

function pruneExpiredAttempts(now: number): void {
  if (failedAttempts.size < MAX_TRACKED_IPS) return;
  for (const [key, val] of failedAttempts.entries()) {
    if (val.resetAt <= now) failedAttempts.delete(key);
  }
  if (failedAttempts.size >= MAX_TRACKED_IPS) {
    failedAttempts.clear();
  }
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json({
      authenticated: false,
      totpEnabled: isTotpEnabled(),
      usingDefaultPassword:
        process.env.NODE_ENV !== 'production' ? isUsingDefaultPassword() : false,
    });
  }

  return NextResponse.json({
    authenticated: true,
    mode: isGitHubConfigured() ? 'github' : 'local',
    totpEnabled: isTotpEnabled(),
    usingDefaultPassword: isUsingDefaultPassword(),
  });
}

export async function POST(request: Request) {
  if (!isAuthConfiguredForProd()) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD dan SESSION_SECRET wajib diatur di environment production.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const now = Date.now();
  const record = failedAttempts.get(ip);
  if (record && record.resetAt > now && record.count >= MAX_FAILED_ATTEMPTS) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.' },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as { password?: string; totpCode?: string };
    const password = typeof body.password === 'string' ? body.password : '';
    const totpCode = typeof body.totpCode === 'string' ? body.totpCode : '';

    if (!verifyAdminPassword(password) || !verifyAdminTotp(totpCode)) {
      pruneExpiredAttempts(now);
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, { count: nextCount, resetAt: now + WINDOW_MS });
      return NextResponse.json(
        {
          error: isTotpEnabled()
            ? 'Password atau kode 2FA salah.'
            : 'Password salah.',
        },
        { status: 401 }
      );
    }

    failedAttempts.delete(ip);
    const token = createSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Konfigurasi sesi tidak valid.' }, { status: 500 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
