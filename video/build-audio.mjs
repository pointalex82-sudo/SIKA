// Génère la voix off (macOS `say`, voix française « Thomas »), mesure chaque phrase
// et produit out/timeline.json (minutage des scènes) + out/narration.wav (piste audio finale).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const FF = ffmpegInstaller.path;
const OUT = 'out';
const VOICE = process.env.VOICE || 'Thomas';
const RATE = process.env.RATE || '168';
const VO = 0.95; // délai avant la voix dans chaque scène (transition d'entrée)
const GAP = 0.32; // pause entre deux phrases
const TAIL = 1.1; // respiration en fin de scène
const LAST_TAIL = 3.4; // fin de vidéo

fs.rmSync(`${OUT}/audio`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/audio`, { recursive: true });

const scenes = JSON.parse(fs.readFileSync('narration.json', 'utf8'));
const split = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const dur = (f) => {
  const o = execFileSync('afinfo', [f]).toString();
  return parseFloat(o.match(/estimated duration:\s*([\d.]+)/)[1]);
};
const silence = (file, seconds) =>
  execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', seconds.toFixed(3), '-c:a', 'pcm_s16le', file]);

let cursor = 0;
let n = 0;
const pieces = [];
const timeline = { fps: 30, scenes: [] };

scenes.forEach((sc, si) => {
  const sents = split(sc.text);
  const disp = split(sc.display || sc.text);
  let rel = VO;
  const S = [];

  const s0 = `${OUT}/audio/sil_${n++}.wav`;
  silence(s0, VO);
  pieces.push(s0);

  sents.forEach((s, k) => {
    const f = `${OUT}/audio/s${si}_${k}.wav`;
    execFileSync('say', ['-v', VOICE, '-r', RATE, '--file-format=WAVE', '--data-format=LEI16@44100', '-o', f, s]);
    const d = dur(f);
    S.push({ text: s, display: disp[k] || s, start: rel, dur: d });
    pieces.push(f);
    rel += d;
    if (k < sents.length - 1) {
      const g = `${OUT}/audio/sil_${n++}.wav`;
      silence(g, GAP);
      pieces.push(g);
      rel += GAP;
    }
  });

  const tail = si === scenes.length - 1 ? LAST_TAIL : TAIL;
  const g = `${OUT}/audio/sil_${n++}.wav`;
  silence(g, tail);
  pieces.push(g);

  const total = rel + tail;
  timeline.scenes.push({ id: sc.id, start: cursor, dur: total, sentences: S, text: sc.text });
  cursor += total;
});

timeline.total = cursor;
fs.writeFileSync(`${OUT}/timeline.json`, JSON.stringify(timeline, null, 2));

const list = `${OUT}/audio/list.txt`;
fs.writeFileSync(list, pieces.map((p) => `file '${p.replace(`${OUT}/audio/`, '')}'`).join('\n'));
execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', `${OUT}/narration_raw.wav`]);
execFileSync(FF, [
  '-y', '-loglevel', 'error', '-i', `${OUT}/narration_raw.wav`,
  '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100', '-ac', '2', `${OUT}/narration.wav`,
]);

console.log(`Voix « ${VOICE} » · ${scenes.length} scènes · durée totale ${cursor.toFixed(1)} s`);
timeline.scenes.forEach((s) => console.log(`${s.id}  début ${s.start.toFixed(1)}s  durée ${s.dur.toFixed(1)}s`));

