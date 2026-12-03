#!/usr/bin/env node
// Renders a concept animation page (default mockups/imessage-time-zone/animation.html) to an MP4, frame by frame, through
// headless Chrome's DevTools protocol. Node built-ins only (global WebSocket, Node 22+).
//
//   node scripts/render-imessage-video.js                 full render, 30 fps, encodes with ffmpeg
//   node scripts/render-imessage-video.js --only 1.5,6.3  a few PNG stills, no video
//   options: --page mockups/<concept>/animation.html  --fps 30  --scale 2  --out presentation/video/<name>.mp4  --frames <dir>  --no-encode
'use strict';
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
const has = name => args.includes('--' + name);
const FPS = Number(opt('fps', 30));
const OUT = path.resolve(opt('out', 'presentation/video/imessage-time-zone.mp4'));
const FRAMES = path.resolve(opt('frames', path.join(process.env.TMPDIR || '/tmp', 'imessage-frames')));
const ONLY = opt('only', '') ? opt('only').split(',').map(Number) : null;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGE = 'file://' + path.resolve(opt('page', 'mockups/imessage-time-zone/animation.html'));
const SCALE = Number(opt('scale', 1));   // device scale factor: 2 renders 2160 x 3840
const W = 1080, H = 1920;

async function main() {
  fs.mkdirSync(FRAMES, { recursive: true });
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
    '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
    chrome.on('exit', code => reject(new Error('Chrome exited early with code ' + code)));
    setTimeout(() => reject(new Error('Chrome did not start')), 15000);
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1; const pending = new Map(); const listeners = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); }
    else if (msg.method) listeners.forEach(fn => fn(msg));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = nextId++; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const once = (method, sessionId) => new Promise(resolve => {
    const fn = msg => { if (msg.method === method && msg.sessionId === sessionId) { listeners.splice(listeners.indexOf(fn), 1); resolve(msg.params); } };
    listeners.push(fn);
  });
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false }, sessionId);
    const loaded = once('Page.loadEventFired', sessionId);
    await send('Page.navigate', { url: PAGE + '?t=0' }, sessionId);
    await loaded;
    await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true }, sessionId);
    const duration = (await send('Runtime.evaluate', { expression: 'window.DURATION', returnByValue: true }, sessionId)).result.value;
    const times = ONLY || Array.from({ length: Math.round(duration * FPS) }, (_, i) => i / FPS);
    const t0 = Date.now();
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      await send('Runtime.evaluate', { expression: `seek(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`, awaitPromise: true }, sessionId);
      const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
      const name = ONLY ? `t${t.toFixed(2)}.png` : `f${String(i).padStart(5, '0')}.png`;
      fs.writeFileSync(path.join(FRAMES, name), Buffer.from(data, 'base64'));
      if (!ONLY && i % 60 === 0) process.stdout.write(`frame ${i}/${times.length} (${((Date.now() - t0) / 1000).toFixed(1)}s)\n`);
    }
    process.stdout.write(`rendered ${times.length} frames to ${FRAMES} in ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
  } finally {
    ws.close(); chrome.kill();
  }
  if (ONLY || has('no-encode')) return;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(FRAMES, 'f%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error('ffmpeg failed');
  process.stdout.write(`wrote ${OUT} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)\n`);
}
main().catch(e => { console.error(e.message || e); process.exit(1); });
