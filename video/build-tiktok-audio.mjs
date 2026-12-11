// Génère une piste audio TikTok dynamique : voix off française vive (Thomas, rythme rapide)
// + fond musical minimaliste chaleureux (accords doux + pulsation 104 BPM) mixé proprement sous la voix.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const FF = ffmpegInstaller.path;
const OUT = 'out';
const VOICE = process.env.VOICE || 'Thomas';
const RATE = process.env.RATE || '195';
const VO = 0.28;
const GAP = 0.14;
const TAIL = 0.42;
const LAST_TAIL = 2.0;

fs.rmSync(`${OUT}/audio_tt`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/audio_tt`, { recursive: true });

const scenes = JSON.parse(fs.readFileSync('narration-tiktok.json', 'utf8'));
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
  let rel = VO;
  const S = [];

  const s0 = `${OUT}/audio_tt/sil_${n++}.wav`;
  silence(s0, VO);
  pieces.push(s0);

  sents.forEach((s, k) => {
    const f = `${OUT}/audio_tt/s${si}_${k}.wav`;
    execFileSync('say', ['-v', VOICE, '-r', RATE, '--file-format=WAVE', '--data-format=LEI16@44100', '-o', f, s]);
    const d = dur(f);
    S.push({ text: s, start: rel, dur: d });
    pieces.push(f);
    rel += d;
    if (k < sents.length - 1) {
      const g = `${OUT}/audio_tt/sil_${n++}.wav`;
      silence(g, GAP);
      pieces.push(g);
      rel += GAP;
    }
  });

  const tail = si === scenes.length - 1 ? LAST_TAIL : TAIL;
  const g = `${OUT}/audio_tt/sil_${n++}.wav`;
  silence(g, tail);
  pieces.push(g);

  const total = rel + tail;
  timeline.scenes.push({ id: sc.id, start: cursor, dur: total, sentences: S, text: sc.text });
  cursor += total;
});

timeline.total = cursor;
fs.writeFileSync(`${OUT}/timeline-tiktok.json`, JSON.stringify(timeline, null, 2));

const list = `${OUT}/audio_tt/list.txt`;
fs.writeFileSync(list, pieces.map((p) => `file '${p.replace(`${OUT}/audio_tt/`, '')}'`).join('\n'));
execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', `${OUT}/voice_tt_raw.wav`]);
execFileSync(FF, [
  '-y', '-loglevel', 'error', '-i', `${OUT}/voice_tt_raw.wav`,
  '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9,aresample=44100', '-ac', '2', `${OUT}/voice_tt.wav`,
]);

// Génère un tapis musical chic et rythmé (104 BPM, accords chaleureux + kick doux + rimshot)
function generateGrooveWav(filePath, durationSec) {
  const sr = 44100;
  const totalSamples = Math.ceil(durationSec * sr);
  const data = Buffer.alloc(totalSamples * 4); // 16-bit stereo
  const bpm = 104;
  const beatDur = 60 / bpm;
  // Progression chic afro-lounge : Dm9 -> Bbmaj7 -> Gm7 -> Asus4
  const chords = [
    [146.83, 220.0, 261.63, 329.63],
    [116.54, 174.61, 220.0, 293.66],
    [196.0, 233.08, 293.66, 349.23],
    [110.0, 164.81, 220.0, 293.66],
  ];

  let noiseState = 1234567;
  const rand = () => {
    noiseState = (noiseState * 16807) % 2147483647;
    return (noiseState / 2147483647) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const beatPos = t / beatDur;
    const beatIdx = Math.floor(beatPos);
    const beatFrac = beatPos - beatIdx;
    const barIdx = Math.floor(beatIdx / 4);
    const chord = chords[barIdx % chords.length];

    // Warm electric piano pad with gentle rhythmic pulse
    const pulse = 0.65 + 0.35 * Math.exp(-beatFrac * 3.2);
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      const v = Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(4 * Math.PI * f * t) * 0.14;
      const pan = c % 2 === 0 ? 0.58 : 0.42;
      padL += v * pan;
      padR += v * (1 - pan);
    }
    padL *= 0.085 * pulse;
    padR *= 0.085 * pulse;

    // Soft deep kick on beats 0, 1.5, 2 (afro bounce!)
    const barBeat = beatPos % 4;
    let kick = 0;
    for (const hit of [0, 1.5, 2.5]) {
      const dt = barBeat - hit;
      if (dt >= 0 && dt < 0.22) {
        const dtSec = dt * beatDur;
        const env = Math.exp(-dtSec * 24);
        const freq = 48 + 85 * Math.exp(-dtSec * 38);
        kick += Math.sin(2 * Math.PI * freq * dtSec) * env * 0.28;
      }
    }

    // Subtle crisp shaker on off-beats
    const halfFrac = (beatPos * 2) % 1;
    const shaker = Math.exp(-halfFrac * 28) * rand() * 0.035;

    // Smooth fade in & fade out
    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 1.4));
    const gain = fadeIn * fadeOut;

    const L = Math.max(-1, Math.min(1, (padL + kick + shaker) * gain));
    const R = Math.max(-1, Math.min(1, (padR + kick - shaker * 0.7) * gain));

    data.writeInt16LE(Math.round(L * 32767), i * 4);
    data.writeInt16LE(Math.round(R * 32767), i * 4 + 2);
  }

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sr, 24);
  header.writeUInt32LE(sr * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(filePath, Buffer.concat([header, data]));
}

generateGrooveWav(`${OUT}/groove_tt.wav`, cursor + 0.5);

// Mix voix claire au premier plan + fond musical doux (-14 dB)
execFileSync(FF, [
  '-y', '-loglevel', 'error',
  '-i', `${OUT}/voice_tt.wav`,
  '-i', `${OUT}/groove_tt.wav`,
  '-filter_complex', '[0:a]volume=1.15[v];[1:a]volume=0.32[m];[v][m]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.95[out]',
  '-map', '[out]', '-ar', '44100', '-ac', '2', `${OUT}/narration-tiktok.wav`,
]);

console.log(`TikTok Audio prêt · ${scenes.length} séquences · durée ${cursor.toFixed(1)} s`);
timeline.scenes.forEach((s) => console.log(`${s.id}  début ${s.start.toFixed(2)}s  durée ${s.dur.toFixed(2)}s`));

