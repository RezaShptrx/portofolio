'use client';

import Script from 'next/script';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready?: () => void;
        expand?: () => void;
        close?: () => void;
      };
    };
  }
}

function NanoEnvEditorInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [content, setContent] = useState('');
  const [original, setOriginal] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'info' | 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    window.Telegram?.WebApp?.ready?.();
    window.Telegram?.WebApp?.expand?.();
  }, []);

  useEffect(() => {
    if (!token) {
      setStatus({ type: 'err', text: '[ Error: Token tidak ditemukan. Jalankan /env <kode_2fa> di Telegram ]' });
      setLoading(false);
      return;
    }

    fetch('/api/telegram/env', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then(async (res) => {
        const data = (await res.json()) as { content?: string; error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat .env.local');
        }
        setContent(data.content || '');
        setOriginal(data.content || '');
        setStatus({
          type: 'info',
          text: `[ Read ${(data.content || '').split('\n').length} lines ]`,
        });
      })
      .catch((err: unknown) => {
        setStatus({
          type: 'err',
          text: `[ ${err instanceof Error ? err.message : 'Gagal memuat'} ]`,
        });
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = useCallback(async () => {
    if (!token || saving) return;
    setSaving(true);
    setStatus({ type: 'info', text: '[ Saving & restarting PM2... ]' });

    try {
      const res = await fetch('/api/telegram/env', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan');
      }
      setOriginal(content);
      const lineCount = content.split('\n').length;
      setStatus({
        type: 'ok',
        text: `[ Wrote ${lineCount} lines — PM2 restarting ]`,
      });
    } catch (err: unknown) {
      setStatus({
        type: 'err',
        text: `[ Error: ${err instanceof Error ? err.message : 'Gagal menyimpan'} ]`,
      });
    } finally {
      setSaving(false);
    }
  }, [content, saving, token]);

  const handleClose = useCallback(() => {
    if (window.Telegram?.WebApp?.close) {
      window.Telegram.WebApp.close();
    } else {
      window.close();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'o' || e.key.toLowerCase() === 's')) {
        e.preventDefault();
        void handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, handleClose]);

  const isModified = content !== original;

  return (
    <>
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="afterInteractive"
        onLoad={() => {
          window.Telegram?.WebApp?.ready?.();
          window.Telegram?.WebApp?.expand?.();
        }}
      />
      <div className="flex h-dvh flex-col bg-[#0d1117] font-mono text-xs text-[#e6edf3] sm:text-sm">
      {/* Top GNU nano bar */}
      <div className="flex items-center justify-between bg-[#e6edf3] px-3 py-1.5 font-semibold text-[#0d1117]">
        <span>GNU nano 7.2</span>
        <span className="truncate px-2">.env.local</span>
        <span>{isModified ? 'Modified' : ''}</span>
      </div>

      {/* Main Editor Area */}
      <div className="relative flex-1 overflow-hidden">
        {loading ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            Loading .env.local...
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label=".env.local editor"
            className="h-full w-full resize-none bg-[#0d1117] p-3 leading-relaxed text-[#e6edf3] focus:outline-none sm:p-4"
          />
        )}
      </div>

      {/* Status Bar */}
      {status && (
        <div
          className={`px-3 py-1 text-center text-xs font-medium ${
            status.type === 'err'
              ? 'bg-rose-600 text-white'
              : status.type === 'ok'
                ? 'bg-[#047857] text-white'
                : 'bg-[#161b22] text-slate-300'
          }`}
        >
          {status.text}
        </div>
      )}

      {/* Bottom nano Shortcuts Bar */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-800 bg-[#0d1117] px-3 py-2.5">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={loading || saving}
          className="flex items-center justify-center gap-2 rounded bg-[#047857] px-3 py-2 font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
        >
          <span className="bg-white px-1 text-[#047857]">^O</span>
          <span>{saving ? 'Saving...' : 'Save & Restart'}</span>
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="flex items-center justify-center gap-2 rounded bg-[#161b22] px-3 py-2 font-semibold text-slate-200 transition-colors hover:bg-slate-800"
        >
          <span className="bg-[#e6edf3] px-1 text-[#0d1117]">^X</span>
          <span>Exit</span>
        </button>
      </div>
    </div>
    </>
  );
}

export default function TelegramEnvEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-[#0d1117] font-mono text-xs text-slate-400">
          Loading editor...
        </div>
      }
    >
      <NanoEnvEditorInner />
    </Suspense>
  );
}
