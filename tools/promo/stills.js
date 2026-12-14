// Petyus kalandjai – a promóvideó képei a játékból. A játék saját fejlesztői szerverén (külön port, újratöltés nélkül),
// fej nélküli Chromiumban, hamisított órával fut: a src/promo/act-<rész>.js pillanatai sorban lejátszódnak, és ahol a rendező
// megállítja a játékot (`__promo.want`), lefotózzuk → out/stills/<rész>-<kép>.png
//   node stills.js            (minden rész)
//   node stills.js aug oct    (csak ezek)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const OUT = path.join(HERE, 'out', 'stills'); fs.mkdirSync(OUT, { recursive: true });
// rész → [URL-paraméterek, a 2. rész napszaka (a mentésbe írva, mintha onnan folytatnánk)]
const ACTS = { aug: ['', ''], sep1: ['resz=2&nyitany=1', ''], sep2: ['resz=2', 'school'], sep3: ['resz=2', 'evening'], oct: ['resz=3', ''], nov: ['resz=4', ''] };
const want = process.argv.slice(2).filter((a) => ACTS[a]);
const todo = want.length ? want : Object.keys(ACTS);

const { createServer } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js').replace(/\\/g, '/').replace(/^([A-Z]):/, 'file:///$1:'));
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5191, strictPort: true, hmr: false, watch: { ignored: ['**/*'] } } });
await server.listen();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
let failed = 0;
try {
  for (const act of todo) {
    const t0 = Date.now(); let pics = 0;
    const [q, phase] = ACTS[act];
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.startsWith('[promo]')) console.log('  ' + t); });
    page.on('pageerror', (e) => console.log('  HIBA:', e.message));
    await page.addInitScript((ph) => { localStorage.clear(); if (ph) localStorage.setItem('petyus.r2.allapot', JSON.stringify({ v: 1, phase: ph, day: 0, min: ph === 'school' ? 480 : 960, fresh: true, late: 0, top: 0 })); }, phase);
    await page.clock.install({ time: new Date('2026-09-14T09:00:00') });
    await page.clock.pauseAt(new Date('2026-09-14T09:00:01'));
    await page.goto(`http://localhost:5191/?${q ? q + '&' : ''}promo=${act}&quality=high`);
    console.log(`== ${act}`);
    let ok = false;
    for (let i = 0; i < 1200 && !ok; i++) { await page.clock.runFor(100); ok = await page.evaluate(() => !!(window.__promo && window.__promo.ready)); }
    if (!ok) { console.log('  HIBA: a rendező nem állt készen'); failed++; await page.close(); continue; }
    await page.evaluate(() => window.__promo.go());
    for (let step = 0; step < 40000; step++) {
      const st = await page.evaluate(() => [window.__promo.want, window.__promo.done, window.__promo.drawing()]);
      if (st[1]) break;
      if (st[0]) {
        await page.clock.runFor(34);   // (two frames drawn while the game stands: the camera and the bubbles settle)
        await page.screenshot({ path: path.join(OUT, st[0] + '.png'), timeout: 120000 });
        pics++; await page.evaluate(() => window.__promo.took());
        continue;
      }
      await page.clock.runFor(st[2] ? 50 : 200);   // (nothing drawn between pictures: bigger steps)
    }
    console.log(`  ${act}: ${pics} kép, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await page.close();
  }
} finally {
  await browser.close(); await server.close();
}
process.exit(failed ? 1 : 0);
