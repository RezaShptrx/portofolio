import { NextResponse } from 'next/server';
import {
  createSessionToken,
  isAdminAuthenticated,
  isAuthConfiguredForProd,
  isUsingDefaultPassword,
  SESSION_COOKIE_NAME,
  verifyAdminPassword,
} from '@/lib/auth';
import { isGitHubConfigured } from '@/lib/githubStorage';

// Simple in-memory rate limiter for failed login attempts per IP
const failedAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    mode: isGitHubConfigured() ? 'github' : 'local',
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
    const body = (await request.json()) as { password?: string };
    const password = typeof body.password === 'string' ? body.password : '';

    if (!verifyAdminPassword(password)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, { count: nextCount, resetAt: now + WINDOW_MS });
      return NextResponse.json({ error: 'Password salah.' }, { status: 401 });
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
