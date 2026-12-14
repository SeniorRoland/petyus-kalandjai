// Petyus kalandjai – a promóvideó összevágása a timeline.js vágási listája szerint:
//   1. kártyák, osztott képek, névkártyák: cards.html → PNG (a játék betűtípusaival)
//   2. zene: score.js – zenekari zene valódi hangmintákkal (sf/MuseScore_General.sf3); a játék hangjai (apa pukija):
//      music.html – a játék hangmotorja, hamisított órával, OfflineAudioContext-be (audio-capture.js)
//   3. klipek ffmpeg-gel (lassú ráközelítés, színezés, villanás, becsúszó névkártya), összefűzés, hang
// Bemenet: out/stills/*.png (stills.js) · eredmény: out/petyus-kalandjai-promo.mp4
import { chromium } from 'playwright';
import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUT, FPS, W, H } from './timeline.js';
import { renderScore } from './score.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const OUT = path.join(HERE, 'out'), WORK = path.join(OUT, 'edit');
fs.rmSync(WORK, { recursive: true, force: true }); fs.mkdirSync(WORK, { recursive: true });
const ff = (args) => execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', ...args]);
const frames = CUT.map((c) => Math.max(1, Math.round(c.dur * FPS)));
const startF = []; frames.reduce((s, n, i) => { startF[i] = s; return s + n; }, 0);
const totalF = frames.reduce((a, b) => a + b, 0);
for (const c of CUT) for (const img of c.img ? [c.img] : c.imgs || []) if (!fs.existsSync(path.join(OUT, 'stills', img + '.png'))) throw new Error('hiányzó kép: ' + img + ' (node stills.js)');

const { createServer } = await import(new URL('file:///' + path.join(ROOT, 'node_modules/vite/dist/node/index.js').replace(/\\/g, '/')).href);
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5192, strictPort: true, hmr: false, watch: { ignored: ['**/*'] } } });
await server.listen();
const browser = await chromium.launch({ headless: true });
try {
  // ---------------------------------------------------------------- 1. the cards
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto('http://localhost:5192/tools/promo/cards.html');
  await page.waitForFunction(() => window.ready);
  const shot = async (spec, file, transparent = false) => { await page.evaluate((s) => window.render(s), spec); await page.screenshot({ path: file, omitBackground: transparent }); };
  for (let i = 0; i < CUT.length; i++) {
    const c = CUT[i], n = String(i).padStart(3, '0');
    if (c.kind === 'card' || c.kind === 'split') await shot(c, path.join(WORK, n + '.png'));
    if (c.name) await shot({ kind: 'name', name: c.name }, path.join(WORK, n + '-name.png'), true);
  }
  await page.close();
  console.log('kártyák kész');

  // ---------------------------------------------------------------- 2. the music
  const mp = await browser.newPage();
  await mp.addInitScript((s) => { window.__PROMO_AUDIO_S = s; }, totalF / FPS + 3);
  await mp.addInitScript({ path: path.join(HERE, 'audio-capture.js') });
  await mp.clock.install({ time: new Date('2026-09-14T09:00:00') });
  await mp.clock.pauseAt(new Date('2026-09-14T09:00:01'));
  await mp.goto('http://localhost:5192/tools/promo/music.html');
  for (let i = 0; i < 200 && !(await mp.evaluate(() => !!window.ready)); i++) await mp.clock.runFor(50);
  const t0 = await mp.evaluate(() => (performance.now() - window.__promoAudio.epoch) / 1000);
  let now = 0;
  for (let i = 0; i < CUT.length; i++) {
    if (!CUT[i].music || !CUT[i].music.fart) continue;   // (the music itself: score.js)
    const at = startF[i] / FPS; if (at > now) { await mp.clock.runFor((at - now) * 1000); now = at; }
    await mp.evaluate((m) => window.cue(m), CUT[i].music);
  }
  await mp.clock.runFor((totalF / FPS - now + 0.5) * 1000);
  const b64 = await mp.evaluate(([a, b]) => window.__promoRenderAudio(a, b), [t0, t0 + totalF / FPS]);
  const pcm = Buffer.from(b64, 'base64'), hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
  hdr.writeUInt32LE(48000, 24); hdr.writeUInt32LE(48000 * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(WORK, 'hangok.wav'), Buffer.concat([hdr, pcm]));
  await mp.close();
  const sc = await renderScore(CUT, frames, FPS, path.join(WORK, 'zenekar.wav'));
  console.log(`zenekar: ${sc.events} esemény, csúcs ${sc.peak.toFixed(2)}`);
  console.log('zene kész');
} finally {
  await browser.close(); await server.close();
}

// ---------------------------------------------------------------- 3. the clips
const list = [];
for (let i = 0; i < CUT.length; i++) {
  const c = CUT[i], n = String(i).padStart(3, '0'), N = frames[i];
  const src = c.kind === 'still' ? path.join(OUT, 'stills', c.img + '.png') : path.join(WORK, n + '.png');
  // the slow push-in (from a 2× picture: no jitter); every other one out instead, with a little sideways drift
  const k = c.kind === 'card' ? 0.035 : c.punch ? 0.14 : 0.075, inward = c.punch || i % 2 === 0, dx = c.kind === 'card' ? 0 : (i % 3 - 1) * 0.015;
  const z = inward ? `1+${k}*on/${N}` : `${1 + k}-${k}*on/${N}`;
  let vf = `scale=${W * 2}:${H * 2},zoompan=z='${z}':x='iw/2-iw/zoom/2+${dx}*iw*on/${N}':y='ih/2-ih/zoom/2':d=${N}:s=${W}x${H}:fps=${FPS}`;
  if (c.kind !== 'card') vf += ',eq=contrast=1.08:saturation=1.15,vignette=PI/5';
  if (c.flash) vf += `,fade=t=in:st=0:d=${c.dur < 0.4 ? 0.08 : 0.2}:color=${c.flash === 'red' ? '0xE3262A' : 'white'}`;
  const out = path.join(WORK, n + '.mp4'), args = ['-i', src];   // (one picture: zoompan makes its N frames)
  if (c.name) {
    args.push('-loop', '1', '-framerate', String(FPS), '-i', path.join(WORK, n + '-name.png'));
    args.push('-filter_complex', `[0:v]${vf}[v];[v][1:v]overlay=x='-W*pow(max(0,1-t/0.25),2)':y=0:eval=frame[o]`, '-map', '[o]');
  } else args.push('-vf', vf);
  ff([...args, '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), out]);
  list.push(`file '${out.replace(/\\/g, '/')}'`);
}
fs.writeFileSync(path.join(WORK, 'lista.txt'), list.join('\n'));
const mp4 = path.join(OUT, 'petyus-kalandjai-promo.mp4');
ff(['-f', 'concat', '-safe', '0', '-i', path.join(WORK, 'lista.txt'), '-i', path.join(WORK, 'zenekar.wav'), '-i', path.join(WORK, 'hangok.wav'),
  '-map', '0:v', '-filter_complex', '[1:a][2:a]amix=inputs=2:normalize=0:weights=1 0.8,loudnorm=I=-14:TP=-1.5:LRA=14[a]', '-map', '[a]', '-c:v', 'copy', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4]);
console.log(`kész: ${mp4} – ${(totalF / FPS).toFixed(1)} mp`);
