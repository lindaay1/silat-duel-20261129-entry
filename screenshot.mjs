// Silat Duel — mengambil 4 screenshot dari kode game sendiri.
// Menjalankan:  node screenshot.mjs
// Caranya: menyajikan game/ lewat HTTP lokal, membuka tiap adegan ?shot=
// di headless Chrome (Playwright Chromium), menunggu window.__shotReady,
// lalu menyimpan tangkapan JPEG ke screenshots/.

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8')).shots;
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const HTTP_PORT = 8092;
const DEBUG_PORT = 9224;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function serve() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let path = decodeURIComponent(url.pathname);
      if (path === '/') path = '/index.html';
      const file = join(root, path);
      if (!file.startsWith(root) || !existsSync(file)) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(readFileSync(file));
    });
    server.listen(HTTP_PORT, () => resolve(server));
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForHttp(url, tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Belum siap, coba lagi.
    }
    await sleep(200);
  }
  throw new Error(`tidak bisa mencapai ${url}`);
}

// Klien CDP minimal lewat WebSocket bawaan Node.
function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) {
      events.push(msg);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ready = new Promise((resolve) => ws.addEventListener('open', resolve));
  return { ws, send, events, ready };
}

async function main() {
  const server = await serve();
  mkdirSync(join(here, 'screenshots'), { recursive: true });

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--window-size=1280,720',
    '--hide-scrollbars',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    await waitForHttp(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
    for (const shot of shots) {
      const targetUrl = `http://127.0.0.1:${HTTP_PORT}/${shot.url}`;
      const target = await (
        await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' })
      ).json();
      const cdp = connectCdp(target.webSocketDebuggerUrl);
      await cdp.ready;
      await cdp.send('Page.enable');
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
      });
      await cdp.send('Page.navigate', { url: targetUrl });

      // Tunggu adegan selesai digambar.
      let ready = false;
      for (let i = 0; i < 100; i++) {
        const res = await cdp.send('Runtime.evaluate', {
          expression: 'window.__shotReady === true',
          returnByValue: true,
        });
        if (res.result && res.result.value === true) {
          ready = true;
          break;
        }
        await sleep(100);
      }
      if (!ready) throw new Error(`adegan ${shot.id} tidak siap`);

      const shotResult = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      const bytes = Buffer.from(shotResult.data, 'base64');
      const outPath = join(here, 'screenshots', shot.file);
      writeFileSync(outPath, bytes);
      console.log(`${shot.file}: ${bytes.length} byte${bytes.length > 262144 ? ' — TERLALU BESAR (>256 KiB)' : ''}`);
      cdp.ws.close();
      // Tutup tab supaya tab berikutnya bersih.
      await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/close/${target.id}`);
    }
    console.log('Semua screenshot selesai.');
  } finally {
    chrome.kill();
    server.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
