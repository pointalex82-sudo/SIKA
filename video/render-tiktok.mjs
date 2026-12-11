// Rend le Reel TikTok 9:16 (720×1280 @ 60 ips) avec Chrome + GSAP + voix & groove musical
// Chaque worker force et vérifie son viewport exact 720×1280 avant la capture.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WORKERS = Number(process.env.WORKERS || 6);
const timeline = JSON.parse(fs.readFileSync(path.join(OUT, 'timeline-tiktok.json'), 'utf8'));
const args = process.argv.slice(2);
const stillsMode = args[0] === '--stills';
const FPS = Number(process.env.FPS || 60);
const WIDTH = stillsMode ? 1080 : 720;
const HEIGHT = stillsMode ? 1920 : 1280;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--font-render-hinting=none',
    '--disable-lcd-text',
    `--window-size=${WIDTH},${HEIGHT}`,
  ],
  defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
});

async function openPage() {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[page error]', e.message));
  await page.goto('file://' + path.join(HERE, 'tiktok.html'), { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  if (WIDTH !== 1080) {
    const scale = WIDTH / 1080;
    await page.evaluate((s) => {
      document.documentElement.style.width = `${1080 * s}px`;
      document.documentElement.style.height = `${1920 * s}px`;
      document.body.style.width = `${1080 * s}px`;
      document.body.style.height = `${1920 * s}px`;
      const stage = document.querySelector('.stage');
      if (stage) {
        stage.style.transformOrigin = 'top left';
        stage.style.transform = `scale(${s})`;
      }
    }, scale);
  }

  // Vérifie strictement que le viewport est exactement WIDTH × HEIGHT
  const dims = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  if (dims.w !== WIDTH || dims.h !== HEIGHT) {
    throw new Error(`Viewport invalide (${dims.w}x${dims.h} au lieu de ${WIDTH}x${HEIGHT})`);
  }

  await page.evaluate((tl) => window.setup(tl), timeline);
  await new Promise((r) => setTimeout(r, 200));
  return page;
}

if (stillsMode) {
  const times = (args[1] || '1.5,5.5,11,16,22,29').split(',').map(Number);
  const dir = path.join(OUT, 'stills-tiktok');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const page = await openPage();
  for (const t of times) {
    await page.evaluate((x) => window.seek(x), t);
    await page.screenshot({ path: path.join(dir, `t_${String(t).replace('.', '_').padStart(5, '0')}.png`) });
    console.log('still', t);
  }
  await browser.close();
  process.exit(0);
}

const framesDir = path.join(OUT, 'frames-tiktok');
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const total = Math.ceil(timeline.total * FPS) + 1;
let done = 0;
const started = Date.now();

// Ouvre les pages séquentiellement pour éviter toute course sur setViewport dans Chromium
const pages = [];
for (let id = 0; id < WORKERS; id++) {
  pages.push(await openPage());
}

async function worker(id, page) {
  const cdp = await page.createCDPSession();
  for (let i = id; i < total; i += WORKERS) {
    await page.evaluate((t) => window.seek(t), i / FPS);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 90,
      optimizeForSpeed: true,
      clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
    });
    fs.writeFileSync(path.join(framesDir, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    done++;
    if (done % 240 === 0) {
      const el = (Date.now() - started) / 1000;
      console.log(`${done}/${total} images · ${(done / el).toFixed(1)} img/s · reste ~${Math.round((total - done) / (done / el))} s`);
    }
  }
  await page.close();
}

await Promise.all(pages.map((p, id) => worker(id, p)));
await browser.close();

const mp4 = path.join(OUT, 'sika-tiktok.mp4');
console.log('Encodage MP4 TikTok 9:16…');
execFileSync(
  ffmpegInstaller.path,
  [
    '-y', '-loglevel', 'error',
    '-framerate', String(FPS), '-i', path.join(framesDir, 'f_%05d.jpg'),
    '-i', path.join(OUT, 'narration-tiktok.wav'),
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4,
  ],
  { stdio: 'inherit' }
);
console.log('Terminé →', mp4);
