import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { extractPortfolioEntry } from '@/lib/aiExtractor';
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
