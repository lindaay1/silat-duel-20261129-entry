// Silat Duel play-test over Chrome DevTools Protocol (Node 22+, no deps).
// 1. Opens the game, checks the title screen, starts with Enter.
// 2. Plays a scripted fight (walk in, punch/kick, block) and checks HP drops.
// 3. Records console errors and any non-localhost network request.
// 4. Screenshots the four ?shot= scenes as JPEGs into screenshots/.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 9223;
const BASE = 'http://localhost:8091';
const SHOTS = [
  ['1-start.jpg', '?shot=start&seed=7'],
  ['2-fight.jpg', '?shot=fight&seed=7'],
  ['3-special.jpg', '?shot=special&seed=7'],
  ['4-ko.jpg', '?shot=ko&seed=7'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function launchChrome() {
  return new Promise((resolve, reject) => {
    const p = execFile(CHROME, [
      '--headless=new', '--no-sandbox', '--disable-gpu',
      '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
      '--window-size=1280,720', 'about:blank',
    ], () => {});
    p.on('error', reject);
    setTimeout(resolve, 2500);
  });
}

async function getWsUrl() {
  for (let i = 0; i < 20; i += 1) {
    try {
      const res = await fetch(`http://localhost:${PORT}/json/version`);
      const j = await res.json();
      return j.webSocketDebuggerUrl;
    } catch { await sleep(500); }
  }
  throw new Error('chrome devtools not reachable');
}

let msgId = 0;
const pending = new Map();
let ws;
const consoleErrors = [];
const badRequests = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

async function key(type, code, keyName) {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: 0 });
}
async function tap(code, keyName) {
  await key('rawKeyDown', code, keyName);
  await key('keyUp', code, keyName);
}
async function hold(code, keyName, ms) {
  await key('rawKeyDown', code, keyName);
  await sleep(ms);
  await key('keyUp', code, keyName);
}

async function main() {
  await launchChrome();
  const wsUrl = await getWsUrl();
  ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id).resolve(m.result);
      pending.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown') {
      consoleErrors.push('exception: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 500));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      consoleErrors.push('console.error: ' + JSON.stringify(m.params.args).slice(0, 500));
    } else if (m.method === 'Network.requestWillBeSent') {
      const url = m.params.request.url;
      if (!url.startsWith('http://localhost:8091') && !url.startsWith('data:') && !url.startsWith('about:')) {
        badRequests.push(url);
      }
    }
  };

  const target = await send('Target.createTarget', { url: 'about:blank' });
  const session = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const sessionId = session.sessionId;
  // Rebind send() to the flattened session.
  const rawSend = send;
  const sendSession = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ sessionId, id, method, params }));
  });
  // Swap the closure used by helpers: simplest is to reassign via global.
  globalThis.__send = sendSession;
  const S = (m, p) => globalThis.__send(m, p);
  // Patch helpers to use session send.
  const eval2 = async (expr) => {
    const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
    return r.result.value;
  };
  const key2 = async (type, code, keyName) => S('Input.dispatchKeyEvent', { type, code, key: keyName });
  const tap2 = async (code, keyName) => { await key2('rawKeyDown', code, keyName); await key2('keyUp', code, keyName); };
  const hold2 = async (code, keyName, ms) => { await key2('rawKeyDown', code, keyName); await sleep(ms); await key2('keyUp', code, keyName); };

  await S('Runtime.enable');
  await S('Page.enable');
  await S('Network.enable');

  const state = async () => eval2('JSON.stringify({screen:__silat.screen,round:__silat.round,p1hp:__silat.p1hp,p2hp:__silat.p2hp,p1m:__silat.p1meter,p2m:__silat.p2meter,r1:__silat.p1rounds,r2:__silat.p2rounds,timer:Math.round(__silat.timer),p1pose:__silat.p1pose,p2pose:__silat.p2pose,banner:__silat.banner})').then(JSON.parse);

  // --- Interactive play-test ---
  await S('Page.navigate', { url: BASE + '/' });
  await sleep(1500);
  let st = await state();
  console.log('title:', JSON.stringify(st));
  if (st.screen !== 'title') throw new Error('expected title screen, got ' + st.screen);

  await tap2('Enter', 'Enter');
  await sleep(2200); // intro is 1.5s
  st = await state();
  console.log('after Enter:', JSON.stringify(st));
  if (st.screen !== 'play') throw new Error('expected play screen, got ' + st.screen);

  // P1 walks right toward P2, then punches.
  await hold2('KeyD', 'd', 1100);
  for (let i = 0; i < 6; i += 1) {
    await tap2('KeyF', 'f');
    await sleep(450);
  }
  st = await state();
  console.log('after punches:', JSON.stringify(st));
  if (st.p2hp >= 100) throw new Error('P2 took no damage from punches');

  // P2 blocks while P1 kicks: chip damage only.
  const hpBeforeBlock = st.p2hp;
  await key2('rawKeyDown', 'ArrowDown', 'ArrowDown');
  await hold2('KeyG', 'g', 100);
  await sleep(600);
  await hold2('KeyG', 'g', 100);
  await sleep(600);
  await key2('keyUp', 'ArrowDown', 'ArrowDown');
  st = await state();
  console.log('after blocked kicks:', JSON.stringify(st));
  if (hpBeforeBlock - st.p2hp > 3) throw new Error('block did not reduce damage (lost ' + (hpBeforeBlock - st.p2hp) + ')');

  // P1 jumps.
  await tap2('KeyW', 'w');
  await sleep(250);
  st = await state();
  console.log('jump pose:', JSON.stringify(st));
  if (st.p1pose !== 'jump') console.log('WARN: expected jump pose, got ' + st.p1pose);

  // Keep fighting with kicks until a round ends (cap ~100s of play).
  let roundsDone = false;
  for (let i = 0; i < 60; i += 1) {
    await hold2('KeyD', 'd', 250);
    await tap2('KeyG', 'g');
    await sleep(500);
    await tap2('KeyF', 'f');
    await sleep(400);
    st = await state();
    if (st.screen === 'roundEnd' || st.screen === 'matchEnd') { roundsDone = true; break; }
  }
  console.log('round end reached:', roundsDone, JSON.stringify(st));
  if (!roundsDone) throw new Error('no round ended after scripted fight');

  // Enter advances to the next round.
  await tap2('Enter', 'Enter');
  await sleep(2200);
  st = await state();
  console.log('next round:', JSON.stringify(st));
  if (st.screen !== 'play') throw new Error('expected play after Enter on round end, got ' + st.screen);

  // --- Screenshots ---
  mkdirSync('screenshots', { recursive: true });
  for (const [name, query] of SHOTS) {
    await S('Page.navigate', { url: BASE + '/' + query });
    await sleep(1200);
    const shot = await S('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    writeFileSync('screenshots/' + name, Buffer.from(shot.data, 'base64'));
    const stShot = await state().catch(() => null);
    console.log('shot', name, JSON.stringify(stShot));
  }

  console.log('console errors:', consoleErrors.length ? consoleErrors : 'none');
  console.log('non-local requests:', badRequests.length ? badRequests : 'none');
  if (consoleErrors.length) throw new Error('console errors found');
  if (badRequests.length) throw new Error('non-local requests found');
  console.log('PLAY-TEST PASSED');
  process.exit(0);
}

main().catch((e) => {
  console.error('PLAY-TEST FAILED:', e.message);
  console.error('console errors:', consoleErrors);
  process.exit(1);
});
