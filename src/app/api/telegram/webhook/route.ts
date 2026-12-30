import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { extractPortfolioEntry } from '@/lib/aiExtractor';
import { isTotpEnabled, verifyAdminTotp } from '@/lib/auth';
import { createEnvEditorToken } from '@/lib/envEditorToken';
import {
  extractGitHubRepoSlug,
  fetchGitHubRepoContext,
} from '@/lib/githubRepoReader';
import {
  readCertificates,
  readProjects,
  writeCertificates,
  writeProjects,
} from '@/lib/githubStorage';
import {
  answerCallbackQuery,
  downloadAndSaveTelegramPhoto,
  editTelegramMessage,
  popPendingDraft,
  savePendingDraft,
  sendTelegramMessage,
} from '@/lib/telegram';

interface TelegramPhoto {
  file_id: string;
}

interface TelegramMessage {
  message_id: number;
  from?: { id: number };
  chat: { id: number };
  text?: string;
  caption?: string;
  photo?: TelegramPhoto[];
}

interface TelegramCallbackQuery {
  id: string;
  from: { id: number };
  message?: TelegramMessage;
  data?: string;
}

interface TelegramUpdate {
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

function verifyWebhookSecret(request: Request): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const actual = request.headers.get('x-telegram-bot-api-secret-token');
  if (!expected || !actual) return false;
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(actual, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function isAllowedUser(userId: number | undefined): boolean {
  const allowed = process.env.TELEGRAM_ALLOWED_USER_ID;
  if (!allowed || !userId) return false;
  return String(userId) === allowed.trim();
}

function formatPreview(draftEntry: Awaited<ReturnType<typeof extractPortfolioEntry>>): string {
  if (draftEntry.kind === 'certificate') {
    const c = draftEntry.item;
    return [
      '📜 PREVIEW SERTIFIKAT BARU',
      `Judul: ${c.title}`,
      `Penerbit: ${c.issuer}`,
      `Tahun: ${c.year}`,
      c.credential?.id ? `Keterangan: ${c.credential.id}` : null,
      c.credentialUrl ? `Link: ${c.credentialUrl}` : null,
      c.imageUrl ? `Foto: ${c.imageUrl}` : null,
      '',
      'Simpan ke portofolio?',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const p = draftEntry.item;
  return [
    '🚀 PREVIEW PROYEK BARU',
    `Judul: ${p.title}`,
    `Klien: ${p.client} (${p.year})`,
    `Kategori: ${p.category.id}`,
    `Metrik: ${p.metric.id}`,
    `Ringkasan: ${p.summary.id}`,
    `Stack: ${p.stack.join(', ')}`,
    p.imageUrl ? `Gambar: ${p.imageUrl}` : null,
    '',
    'Simpan ke portofolio?',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function POST(request: Request) {
  if (!verifyWebhookSecret(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const update = (await request.json()) as TelegramUpdate;

    // Handle inline button confirmation (Simpan / Batal)
    if (update.callback_query) {
      const cq = update.callback_query;
      if (!isAllowedUser(cq.from.id)) {
        await answerCallbackQuery(cq.id, 'Tidak diizinkan.');
        return NextResponse.json({ ok: true });
      }

      const chatId = cq.message?.chat.id;
      const messageId = cq.message?.message_id;
      const data = cq.data || '';

      if (!chatId || !messageId) {
        await answerCallbackQuery(cq.id);
        return NextResponse.json({ ok: true });
      }

      const [action, draftId] = data.split(':');
      if (!draftId) {
        await answerCallbackQuery(cq.id);
        return NextResponse.json({ ok: true });
      }

      const draft = popPendingDraft(draftId, chatId);
      if (!draft) {
        await answerCallbackQuery(cq.id, 'Draft kedaluwarsa atau sudah diproses.');
        await editTelegramMessage(chatId, messageId, '⌛ Draft sudah kedaluwarsa. Kirim ulang pesan.');
        return NextResponse.json({ ok: true });
      }

      if (action === 'cancel') {
        await answerCallbackQuery(cq.id, 'Dibatalkan.');
        await editTelegramMessage(chatId, messageId, '❌ Penambahan dibatalkan.');
        return NextResponse.json({ ok: true });
      }

      if (action === 'save') {
        if (draft.entry.kind === 'certificate') {
          const current = await readCertificates();
          const item = draft.entry.item;
          if (current.some((c) => c.id === item.id)) {
            item.id = `${item.id}-${Date.now().toString().slice(-4)}`;
          }
          await writeCertificates([item, ...current], `feat(telegram): add certificate ${item.title}`);
          await answerCallbackQuery(cq.id, 'Sertifikat disimpan!');
          await editTelegramMessage(
            chatId,
            messageId,
            `✅ Sertifikat "${item.title}" berhasil ditayangkan di rezashptrx.my.id!`
          );
        } else {
          const current = await readProjects();
          const item = draft.entry.item;
          if (current.some((p) => p.id === item.id)) {
            item.id = `${item.id}-${Date.now().toString().slice(-4)}`;
          }
          await writeProjects([item, ...current], `feat(telegram): add project ${item.title}`);
          await answerCallbackQuery(cq.id, 'Proyek disimpan!');
          await editTelegramMessage(
            chatId,
            messageId,
            `✅ Proyek "${item.title}" berhasil ditayangkan di rezashptrx.my.id!`
          );
        }
      }

      return NextResponse.json({ ok: true });
    }

    const msg = update.message;
    if (!msg) return NextResponse.json({ ok: true });

    const chatId = msg.chat.id;
    if (!isAllowedUser(msg.from?.id)) {
      return NextResponse.json({ ok: true });
    }

    const rawText = (msg.text || msg.caption || '').trim();

    if (rawText === '/start' || rawText === '/help') {
      await sendTelegramMessage(
        chatId,
        [
          '🤖 Portfolio AI Assistant siap!',
          '',
          'Cara pakai:',
          '• Kirim cerita proyek atau info sertifikat (boleh lampirkan foto + caption).',
          '• AI akan merapikan datanya & kirim preview untuk kamu konfirmasi.',
          '',
          'Perintah:',
          '/list — lihat semua proyek & sertifikat',
          '/hapus <id> — hapus proyek/sertifikat berdasarkan ID',
          '/update — tarik kode terbaru dari GitHub, build, & restart VPS',
          '/env — lihat key .env.local (disensor)',
          '/env <kode_2fa> — buka Nano Editor .env.local di Telegram',
          '/status — cek RAM, disk, uptime VPS, & PM2',
          '/logs — cek 15 baris terakhir log aplikasi',
        ].join('\n')
      );
      return NextResponse.json({ ok: true });
    }

    if (rawText === '/list') {
      const [projects, certificates] = await Promise.all([
        readProjects(),
        readCertificates(),
      ]);

      const lines = [
        `📁 PROYEK (${projects.length}):`,
        ...projects.map((p) => `• ${p.title}\n  ID: ${p.id}`),
        '',
        `📜 SERTIFIKAT (${certificates.length}):`,
        ...certificates.map((c) => `• ${c.title}\n  ID: ${c.id}`),
      ];
      await sendTelegramMessage(chatId, lines.join('\n'));
      return NextResponse.json({ ok: true });
    }

    if (rawText.startsWith('/hapus')) {
      const targetId = rawText.replace(/^\/hapus\s*/, '').trim();
      if (!targetId) {
        await sendTelegramMessage(
          chatId,
          'Format: /hapus <id>\nKetik /list untuk melihat ID proyek atau sertifikat.'
        );
        return NextResponse.json({ ok: true });
      }

      const [projects, certificates] = await Promise.all([
        readProjects(),
        readCertificates(),
      ]);

      const projMatch = projects.find((p) => p.id === targetId);
      if (projMatch) {
        await writeProjects(
          projects.filter((p) => p.id !== targetId),
          `chore(telegram): remove project ${projMatch.title}`
        );
        await sendTelegramMessage(chatId, `🗑️ Proyek "${projMatch.title}" dihapus.`);
        return NextResponse.json({ ok: true });
      }

      const certMatch = certificates.find((c) => c.id === targetId);
      if (certMatch) {
        await writeCertificates(
          certificates.filter((c) => c.id !== targetId),
          `chore(telegram): remove certificate ${certMatch.title}`
        );
        await sendTelegramMessage(chatId, `🗑️ Sertifikat "${certMatch.title}" dihapus.`);
        return NextResponse.json({ ok: true });
      }

      await sendTelegramMessage(chatId, `ID "${targetId}" tidak ditemukan. Cek pakai /list.`);
      return NextResponse.json({ ok: true });
    }

    if (rawText === '/update') {
      if (process.env.ENABLE_SELF_UPDATE !== 'true') {
        await sendTelegramMessage(
          chatId,
          'Fitur /update belum diaktifkan. Tambahkan ENABLE_SELF_UPDATE=true di .env.local VPS.'
        );
        return NextResponse.json({ ok: true });
      }

      const lockFile = path.join(process.cwd(), '.update.lock');
      if (fs.existsSync(lockFile)) {
        const lockAge = Date.now() - fs.statSync(lockFile).mtimeMs;
        if (lockAge < 5 * 60 * 1000) {
          await sendTelegramMessage(chatId, '⏳ Proses update masih berjalan, tunggu sebentar...');
          return NextResponse.json({ ok: true });
        }
      }

      await sendTelegramMessage(
        chatId,
        '⏳ Memulai update web (git pull → npm ci → build → pm2 restart)...'
      );

      const scriptPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'scripts', 'self-update.mjs');
      const child = spawn(process.execPath, [scriptPath, String(chatId)], {
        cwd: process.cwd(),
        detached: true,
        stdio: 'ignore',
      });
      child.unref();

      return NextResponse.json({ ok: true });
    }

    if (rawText === '/status') {
      if (process.env.ENABLE_SELF_UPDATE !== 'true') {
        await sendTelegramMessage(
          chatId,
          'Fitur /status hanya aktif di VPS (ENABLE_SELF_UPDATE=true).'
        );
        return NextResponse.json({ ok: true });
      }

      const [projects, certificates] = await Promise.all([
        readProjects(),
        readCertificates(),
      ]);

      const totalMemMb = Math.round(os.totalmem() / 1024 / 1024);
      const freeMemMb = Math.round(os.freemem() / 1024 / 1024);
      const usedMemMb = totalMemMb - freeMemMb;
      const uptimeHours = (os.uptime() / 3600).toFixed(1);
      const load = os.loadavg().map((n) => n.toFixed(2)).join(', ');

      let diskLine = '-';
      try {
        const dfOut = execFileSync('df', ['-h', '/'], { encoding: 'utf8' });
        const rows = dfOut.trim().split('\n');
        if (rows[1]) {
          const cols = rows[1].trim().split(/\s+/);
          diskLine = `${cols[2]} / ${cols[1]} (${cols[4]})`;
        }
      } catch {
        // Ignore on non-POSIX
      }

      let pm2Line = 'Tidak terbaca';
      try {
        const jlist = execFileSync('pm2', ['jlist'], { encoding: 'utf8' });
        const procs = JSON.parse(jlist) as Array<{
          name?: string;
          pm2_env?: { status?: string; restart_time?: number };
          monit?: { memory?: number; cpu?: number };
        }>;
        const app = procs.find((p) => p.name === 'portofolio');
        if (app) {
          const memMb = Math.round((app.monit?.memory || 0) / 1024 / 1024);
          pm2Line = `${app.pm2_env?.status || 'unknown'} | RAM ${memMb}MB | Restart ${app.pm2_env?.restart_time ?? 0}x`;
        }
      } catch {
        // Ignore if pm2 unavailable
      }

      await sendTelegramMessage(
        chatId,
        [
          '📊 STATUS VPS & PORTOFOLIO',
          `RAM VPS: ${usedMemMb}MB / ${totalMemMb}MB`,
          `Disk (/): ${diskLine}`,
          `Load Avg: ${load}`,
          `Uptime: ${uptimeHours} jam`,
          `PM2 (portofolio): ${pm2Line}`,
          `Konten: ${projects.length} Proyek • ${certificates.length} Sertifikat`,
        ].join('\n')
      );
      return NextResponse.json({ ok: true });
    }

    if (rawText === '/logs') {
      if (process.env.ENABLE_SELF_UPDATE !== 'true') {
        await sendTelegramMessage(
          chatId,
          'Fitur /logs hanya aktif di VPS (ENABLE_SELF_UPDATE=true).'
        );
        return NextResponse.json({ ok: true });
      }

      try {
        const out = execFileSync('pm2', ['logs', 'portofolio', '--lines', '15', '--nostream'], {
          encoding: 'utf8',
          timeout: 5000,
        });
        const trimmed = out.trim().slice(-3500) || '(Log kosong)';
        await sendTelegramMessage(chatId, `📜 PM2 LOGS (15 baris terakhir):\n\n${trimmed}`);
      } catch (err) {
        const msgText = err instanceof Error ? err.message : String(err);
        await sendTelegramMessage(chatId, `❌ Gagal membaca log:\n${msgText.slice(0, 400)}`);
      }
      return NextResponse.json({ ok: true });
    }

    if (rawText === '/env' || rawText.startsWith('/env ')) {
      if (process.env.ENABLE_SELF_UPDATE !== 'true') {
        await sendTelegramMessage(
          chatId,
          'Fitur /env belum diaktifkan. Tambahkan ENABLE_SELF_UPDATE=true di .env.local VPS.'
        );
        return NextResponse.json({ ok: true });
      }

      const envPath = path.join(/*turbopackIgnore: true*/ process.cwd(), '.env.local');
      const arg = rawText.replace(/^\/env\s*/, '').trim();

      if (!arg) {
        let existingLines: string[] = [];
        try {
          existingLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
        } catch {
          // .env.local may not exist yet
        }

        const parsedEntries = existingLines
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#') && l.includes('='))
          .map((l) => {
            const idx = l.indexOf('=');
            const k = l.slice(0, idx).trim();
            const v = l.slice(idx + 1).trim();
            const masked = !v ? '(kosong)' : v.length <= 4 ? '****' : `****${v.slice(-4)}`;
            return `• ${k}: ${masked}`;
          });

        await sendTelegramMessage(
          chatId,
          [
            '🔐 Isi .env.local saat ini:',
            ...(parsedEntries.length > 0 ? parsedEntries : ['(Belum ada variabel)']),
            '',
            'Buka Nano Editor (wajib 2FA):',
            '/env <kode_6_digit>',
          ].join('\n')
        );
        return NextResponse.json({ ok: true });
      }

      if (!isTotpEnabled()) {
        await sendTelegramMessage(
          chatId,
          '❌ Edit .env.local via Telegram mewajibkan 2FA. Set ADMIN_TOTP_SECRET dulu di VPS agar aman.'
        );
        return NextResponse.json({ ok: true });
      }

      // Case 1: /env <6-digit-TOTP> -> open Nano-style WebApp Editor
      if (/^\d{6}$/.test(arg)) {
        if (!verifyAdminTotp(arg)) {
          await sendTelegramMessage(chatId, '❌ Kode 2FA Google Authenticator salah.');
          return NextResponse.json({ ok: true });
        }

        const token = createEnvEditorToken();
        if (!token) {
          await sendTelegramMessage(
            chatId,
            '❌ SESSION_SECRET belum diatur dengan benar di .env.local.'
          );
          return NextResponse.json({ ok: true });
        }

        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://rezashptrx.my.id').replace(
          /\/+$/,
          ''
        );
        const editorUrl = `${siteUrl}/tg-env?token=${encodeURIComponent(token)}`;

        await sendTelegramMessage(
          chatId,
          '✅ 2FA terverifikasi. Klik tombol di bawah untuk membuka Nano Editor (.env.local). Link berlaku 10 menit.',
          [[{ text: '📝 Buka Nano Editor (.env.local)', web_app: { url: editorUrl } }]]
        );
        return NextResponse.json({ ok: true });
      }

      // Case 2: /env <6-digit-TOTP> KEY=VALUE (quick inline edit fallback)
      const match = arg.match(/^(\d{6})\s+([A-Z][A-Z0-9_]{1,63})=(.*)$/);
      if (!match) {
        await sendTelegramMessage(
          chatId,
          'Format salah. Gunakan:\n/env <kode_6_digit> (buka editor)\natau /env <kode_6_digit> KEY=VALUE'
        );
        return NextResponse.json({ ok: true });
      }

      const [, totpCode, key, rawVal] = match;
      if (!verifyAdminTotp(totpCode)) {
        await sendTelegramMessage(chatId, '❌ Kode 2FA Google Authenticator salah.');
        return NextResponse.json({ ok: true });
      }

      const value = rawVal.trim();
      if (/[\r\n]/.test(value)) {
        await sendTelegramMessage(chatId, 'Nilai env tidak boleh mengandung baris baru.');
        return NextResponse.json({ ok: true });
      }

      let content = '';
      try {
        content = fs.readFileSync(envPath, 'utf8');
      } catch {
        content = '';
      }

      const lines = content ? content.split(/\r?\n/) : [];
      const newLine = `${key}=${value}`;
      const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
      if (idx >= 0) {
        lines[idx] = newLine;
      } else {
        lines.push(newLine);
      }

      fs.writeFileSync(
        envPath,
        lines.filter((l, i) => i < lines.length - 1 || l !== '').join('\n') + '\n',
        'utf8'
      );

      await sendTelegramMessage(
        chatId,
        `✅ ${key} diperbarui di .env.local. Me-restart PM2 agar langsung aktif...`
      );

      const child = spawn('pm2', ['restart', 'portofolio'], {
        cwd: process.cwd(),
        detached: true,
        stdio: 'ignore',
      });
      child.unref();

      return NextResponse.json({ ok: true });
    }

    const hasPhoto = Boolean(msg.photo && msg.photo.length > 0);
    if (!rawText && !hasPhoto) {
      await sendTelegramMessage(
        chatId,
        'Kirim foto sertifikat/proyek atau ketik deskripsi proyek untuk ditambahkan ke portofolio.'
      );
      return NextResponse.json({ ok: true });
    }

    let photoResult: { url: string; dataUrl: string } | undefined;
    if (msg.photo && msg.photo.length > 0) {
      const largest = msg.photo[msg.photo.length - 1];
      photoResult = await downloadAndSaveTelegramPhoto(largest.file_id);
    }

    let enrichedText = rawText;
    const ghSlug = rawText ? extractGitHubRepoSlug(rawText) : null;
    if (ghSlug) {
      const repoContext = await fetchGitHubRepoContext(ghSlug.owner, ghSlug.repo);
      if (repoContext) {
        enrichedText = `${rawText}\n\n[DATA REPOSITORY GITHUB]\n${repoContext}`;
      }
    }

    const extracted = await extractPortfolioEntry(enrichedText, photoResult?.dataUrl);
    if (photoResult?.url) {
      extracted.item.imageUrl = photoResult.url;
    }

    const draftId = savePendingDraft(extracted, chatId);
    await sendTelegramMessage(chatId, formatPreview(extracted), [
      [
        { text: '✅ Simpan ke Web', callback_data: `save:${draftId}` },
        { text: '❌ Batal', callback_data: `cancel:${draftId}` },
      ],
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/telegram/webhook] error:', err);
    return NextResponse.json({ ok: true });
  }
}
