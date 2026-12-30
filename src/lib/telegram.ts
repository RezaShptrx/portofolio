import crypto from 'node:crypto';
import dns from 'node:dns';
import type { ExtractedEntry } from './aiExtractor';
import { saveUploadedImage } from './githubStorage';
import { detectImageExtFromMagicBytes, MAX_IMAGE_BYTES } from './imageValidation';

dns.setDefaultResultOrder('ipv4first');

export interface PendingDraft {
  entry: ExtractedEntry;
  chatId: number;
  createdAt: number;
}

const DRAFT_TTL_MS = 15 * 60 * 1000;
const MAX_DRAFTS = 50;
const pendingDrafts = new Map<string, PendingDraft>();

function pruneDrafts(now: number): void {
  for (const [key, val] of pendingDrafts.entries()) {
    if (now - val.createdAt > DRAFT_TTL_MS) {
      pendingDrafts.delete(key);
    }
  }
  if (pendingDrafts.size >= MAX_DRAFTS) {
    const oldestKey = pendingDrafts.keys().next().value;
    if (oldestKey) pendingDrafts.delete(oldestKey);
  }
}

export function savePendingDraft(entry: ExtractedEntry, chatId: number): string {
  const now = Date.now();
  pruneDrafts(now);
  const id = crypto.randomBytes(6).toString('hex');
  pendingDrafts.set(id, { entry, chatId, createdAt: now });
  return id;
}

export function popPendingDraft(id: string, chatId: number): PendingDraft | null {
  const draft = pendingDrafts.get(id);
  if (!draft) return null;
  pendingDrafts.delete(id);
  if (draft.chatId !== chatId || Date.now() - draft.createdAt > DRAFT_TTL_MS) {
    return null;
  }
  return draft;
}

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN belum diatur.');
  return token;
}

async function telegramCall(method: string, payload: Record<string, unknown>): Promise<void> {
  const token = getBotToken();
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text();
    console.error(`[telegram:${method}] failed:`, errText);
  }
}

export type TelegramInlineButton =
  | { text: string; callback_data: string }
  | { text: string; web_app: { url: string } };

export async function sendTelegramMessage(
  chatId: number,
  text: string,
  inlineKeyboard?: Array<Array<TelegramInlineButton>>
): Promise<void> {
  await telegramCall('sendMessage', {
    chat_id: chatId,
    text,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  });
}

export async function editTelegramMessage(
  chatId: number,
  messageId: number,
  text: string
): Promise<void> {
  await telegramCall('editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text,
  });
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  await telegramCall('answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}

export async function downloadAndSaveTelegramPhoto(
  fileId: string
): Promise<{ url: string; dataUrl: string } | undefined> {
  const token = getBotToken();
  const fileRes = await fetch(
    `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
  );
  if (!fileRes.ok) return undefined;

  const fileData = (await fileRes.json()) as { ok?: boolean; result?: { file_path?: string } };
  const filePath = fileData.result?.file_path;
  if (!filePath) return undefined;

  const downloadRes = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
  if (!downloadRes.ok) return undefined;

  const arrayBuf = await downloadRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error('Ukuran foto dari Telegram melebihi 2 MB.');
  }

  const ext = detectImageExtFromMagicBytes(buffer);
  if (!ext) {
    throw new Error('Format foto tidak valid (harus PNG, JPG, WEBP, atau GIF).');
  }

  const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
  const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;
  const { url } = await saveUploadedImage(`telegram-${Date.now()}.${ext}`, buffer, ext);
  return { url, dataUrl };
}
