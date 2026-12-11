// Rend la vidéo image par image avec Chrome (animation GSAP pilotée par le temps),
// puis encode en MP4 (H.264 + AAC) avec la voix off.
//   node render.mjs --stills 3,12,25   → PNG de contrôle dans out/stills
//   node render.mjs                    → vidéo complète dans out/sika-presentation.mp4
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
const timeline = JSON.parse(fs.readFileSync(path.join(OUT, 'timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const stillsMode = args[0] === '--stills';
const FPS = Number(process.env.FPS || 24);
const WIDTH = stillsMode ? 1920 : 1280;
const HEIGHT = stillsMode ? 1080 : 720;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--font-render-hinting=none', '--disable-lcd-text'],
  defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
});

async function openPage() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('[page error]', e.message));
  await page.goto('file://' + path.join(HERE, 'index.html'), { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  if (WIDTH !== 1920) {
    const scale = WIDTH / 1920;
    await page.evaluate((s) => {
      document.documentElement.style.width = `${1920 * s}px`;
      document.documentElement.style.height = `${1080 * s}px`;
      document.body.style.width = `${1920 * s}px`;
      document.body.style.height = `${1080 * s}px`;
      const stage = document.querySelector('.stage');
      if (stage) {
        stage.style.transformOrigin = 'top left';
        stage.style.transform = `scale(${s})`;
      }
    }, scale);
  }
  await page.evaluate((tl) => window.setup(tl), timeline);
  await new Promise((r) => setTimeout(r, 250));
  return page;
}

if (stillsMode) {
  const times = (args[1] || '2,10,20').split(',').map(Number);
  const dir = path.join(OUT, 'stills');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const page = await openPage();
  for (const t of times) {
    await page.evaluate((x) => window.seek(x), t);
    await page.screenshot({ path: path.join(dir, `t_${String(t).replace('.', '_').padStart(6, '0')}.png`) });
    console.log('still', t);
  }
  await browser.close();
  process.exit(0);
}

const framesDir = path.join(OUT, 'frames');
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const total = Math.ceil(timeline.total * FPS) + 1;
let done = 0;
const started = Date.now();

async function worker(id) {
  const page = await openPage();
  const cdp = await page.createCDPSession();
  for (let i = id; i < total; i += WORKERS) {
    await page.evaluate((t) => window.seek(t), i / FPS);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 88,
      optimizeForSpeed: true,
    });
    fs.writeFileSync(path.join(framesDir, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    done++;
    if (done % 250 === 0) {
      const el = (Date.now() - started) / 1000;
      console.log(`${done}/${total} images · ${(done / el).toFixed(1)} img/s · reste ~${Math.round((total - done) / (done / el))} s`);
    }
  }
  await page.close();
}

await Promise.all(Array.from({ length: WORKERS }, (_, i) => worker(i)));
await browser.close();

const mp4 = path.join(OUT, 'sika-presentation.mp4');
console.log('Encodage MP4…');
execFileSync(
  ffmpegInstaller.path,
  [
    '-y', '-loglevel', 'error',
    '-framerate', String(FPS), '-i', path.join(framesDir, 'f_%05d.jpg'),
    '-i', path.join(OUT, 'narration.wav'),
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4,
  ],
  { stdio: 'inherit' }
);
console.log('Terminé →', mp4);
