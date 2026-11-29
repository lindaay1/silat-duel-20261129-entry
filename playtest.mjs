// Silat Duel — playtest otomatis di headless Chrome (CDP, Node stdlib saja).
// Menjalankan:  node playtest.mjs
// Menguji alur nyata permainan: judul -> Enter -> intro -> bertarung;
// pukulan mengurangi nyawa; tendangan yang ditangkis hanya 1 damage;
// lompat terlihat; pertarungan scripted mencapai K.O. asli (banner,
// pose pemenang, pip ronde terisi); Enter lanjut ke ronde 2.
// Gagal (exit 1) kalau ada error console atau satu pun pemeriksaan gagal.

import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const HTTP_PORT = 8091;
const DEBUG_PORT = 9223;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const KEY_CODES = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 },
  KeyF: { key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70 },
  KeyG: { key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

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

async function waitForHttp(url, tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Belum siap.
    }
    await sleep(200);
  }
  throw new Error(`tidak bisa mencapai ${url}`);
}

function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description ?? ''}`);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ready = new Promise((resolve) => ws.addEventListener('open', resolve));
  return { ws, send, consoleErrors, ready };
}

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

async function main() {
  const server = await serve();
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
    const targetUrl = `http://127.0.0.1:${HTTP_PORT}/`;
    const target = await (
      await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' })
    ).json();
    const cdp = connectCdp(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
    });
    await cdp.send('Page.navigate', { url: targetUrl });

    const evaluate = async (expression) => {
      const res = await cdp.send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true,
      });
      if (res.exceptionDetails) throw new Error(`evaluate gagal: ${res.exceptionDetails.text}`);
      return res.result.value;
    };
    const keyDown = async (name) => {
      const k = KEY_CODES[name];
      await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...k });
    };
    const keyUp = async (name) => {
      const k = KEY_CODES[name];
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
    };
    const tap = async (name) => {
      await keyDown(name);
      await sleep(60);
      await keyUp(name);
    };
    const waitPhase = async (want, timeoutMs = 8000) => {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        if ((await evaluate('window.__silat && window.__silat.phase')) === want) return true;
        await sleep(100);
      }
      return false;
    };

    // 1. Layar judul muncul.
    let loaded = false;
    for (let i = 0; i < 50; i++) {
      if (await evaluate('!!window.__silat')) {
        loaded = true;
        break;
      }
      await sleep(100);
    }
    check('game termuat', loaded);
    check('judul muncul', await evaluate('window.__silat && window.__silat.phase') === 'title');

    // 2. Enter -> intro -> bertarung.
    await tap('Enter');
    check('intro setelah Enter', await waitPhase('intro', 3000));
    check('bertarung setelah intro', await waitPhase('fight', 8000));

    // 3. Pukulan mengurangi nyawa lawan (100 -> 94).
    await evaluate('window.__silat.setPositions(440, 510)');
    await tap('KeyF');
    await sleep(700);
    const hpAfterPunch = await evaluate('window.__silat.world.fighters[1].hp');
    check('pukulan mengurangi nyawa 6', hpAfterPunch === 94, `nyawa P2 = ${hpAfterPunch}`);

    // 4. Tendangan yang ditangkis hanya 1 damage.
    await evaluate('window.__silat.setPositions(440, 510)');
    await keyDown('ArrowDown');
    await sleep(120);
    await tap('KeyG');
    await sleep(800);
    await keyUp('ArrowDown');
    const hpAfterBlock = await evaluate('window.__silat.world.fighters[1].hp');
    check('tendangan ditangkis = 1 damage', hpAfterBlock === 93, `nyawa P2 = ${hpAfterBlock}`);

    // 5. Lompat terlihat (posisi naik dari lantai).
    await tap('ArrowUp');
    await sleep(180);
    const jumpY = await evaluate('window.__silat.world.fighters[1].y');
    const jumpState = await evaluate('window.__silat.world.fighters[1].state');
    check('lompat terlihat', jumpY < 440 || jumpState === 'jump', `y = ${jumpY}, state = ${jumpState}`);
    await sleep(1200);

    // 6. K.O. asli lewat pertarungan scripted.
    await evaluate('window.__silat.setHealth("p2", 6)');
    await evaluate('window.__silat.setPositions(440, 510)');
    await tap('KeyF');
    check('fase roundEnd setelah K.O.', await waitPhase('roundEnd', 5000));
    const loserState = await evaluate('window.__silat.world.fighters[1].state');
    const winnerWins = await evaluate('window.__silat.world.fighters[0].wins');
    const resultType = await evaluate('window.__silat.world.roundResult && window.__silat.world.roundResult.type');
    check('yang kalah terkapar', loserState === 'ko', `state P2 = ${loserState}`);
    check('pip ronde pemenang terisi', winnerWins === 1, `wins P1 = ${winnerWins}`);
    check('hasil ronde = ko', resultType === 'ko', `type = ${resultType}`);

    // 7. Enter lanjut ke ronde 2.
    await tap('Enter');
    check('intro ronde 2', await waitPhase('intro', 5000));
    check('bertarung ronde 2', await waitPhase('fight', 8000));
    const round = await evaluate('window.__silat.world.round');
    check('ronde = 2', round === 2, `round = ${round}`);

    // 8. Tidak ada error console.
    check('tanpa error console', cdp.consoleErrors.length === 0, cdp.consoleErrors.join(' | '));

    cdp.ws.close();
  } finally {
    chrome.kill();
    server.close();
  }

  if (failures.length > 0) {
    console.log(`\n${failures.length} pemeriksaan gagal.`);
    process.exit(1);
  }
  console.log('\nSemua pemeriksaan lolos.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
