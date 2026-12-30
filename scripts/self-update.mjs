import { execFileSync } from 'node:child_process';
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';

dns.setDefaultResultOrder('ipv4first');

const chatId = process.argv[2];
const token = process.env.TELEGRAM_BOT_TOKEN;
const lockFile = path.join(process.cwd(), '.update.lock');

async function notify(text) {
  if (!token || !chatId || !/^-?\d+$/.test(chatId)) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: Number(chatId), text }),
    });
  } catch {
    // Ignore notification failure
  }
}

function run(cmd, args) {
  return execFileSync(cmd, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function main() {
  try {
    fs.writeFileSync(lockFile, String(Date.now()), 'utf8');

    run('git', ['pull', '--ff-only', 'origin', 'main']);
    run('npm', ['ci']);
    run('npm', ['run', 'build']);
    run('pm2', ['restart', 'portofolio']);

    const latestCommit = run('git', ['log', '-1', '--oneline']).trim();
    await notify(`✅ Update web selesai & PM2 di-restart!\nCommit: ${latestCommit}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await notify(`❌ Update gagal:\n${msg.slice(0, 400)}`);
  } finally {
    try {
      fs.unlinkSync(lockFile);
    } catch {
      // Ignore cleanup error
    }
  }
}

void main();
