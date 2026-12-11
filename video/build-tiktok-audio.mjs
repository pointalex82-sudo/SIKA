// Génère une piste audio TikTok naturelle et fluide :
// - Voix neuronale française fluide (Microsoft Edge Neural TTS : fr-FR-RemyMultilingualNeural)
// - Un seul souffle naturel par séquence (zéro coupure mécanique mot-à-mot)
// - Fond musical afro-lounge chaleureux (104 BPM) mixé doucement sous la voix.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const FF = ffmpegInstaller.path;
const OUT = 'out';
const VOICE = process.env.NEURAL_VOICE || 'fr-FR-RemyMultilingualNeural';
const VO = 0.20;
const TAIL = 0.30;
const LAST_TAIL = 1.8;

fs.rmSync(`${OUT}/audio_tt`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/audio_tt`, { recursive: true });

const scenes = JSON.parse(fs.readFileSync('narration-tiktok.json', 'utf8'));

const dur = (f) => {
  const o = execFileSync('afinfo', [f]).toString();
  return parseFloat(o.match(/estimated duration:\s*([\d.]+)/)[1]);
};

const silence = (file, seconds) =>
  execFileSync(FF, [
    '-y', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono',
    '-t', seconds.toFixed(3), '-c:a', 'pcm_s16le', file,
  ]);

async function synthesizeNeuralWav(text, wavPath) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const mp3Path = wavPath.replace(/\.wav$/, '.mp3');
  const { audioStream } = tts.toStream(text, { rate: '+6%' });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(mp3Path);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });
  // Convertit en WAV PCM 44.1kHz propre + supprime les silences excessifs au début/fin
  execFileSync(FF, [
    '-y', '-loglevel', 'error',
    '-i', mp3Path,
    '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.35:stop_threshold=-45dB,aresample=44100',
    '-ac', '1', '-c:a', 'pcm_s16le', wavPath,
  ]);
}

let cursor = 0;
let n = 0;
const pieces = [];
const timeline = { fps: 60, scenes: [] };

for (let si = 0; si < scenes.length; si++) {
  const sc = scenes[si];
  const s0 = `${OUT}/audio_tt/sil_${n++}.wav`;
  silence(s0, VO);
  pieces.push(s0);

  const wavFile = `${OUT}/audio_tt/s${si}.wav`;
  await synthesizeNeuralWav(sc.text, wavFile);
  const d = dur(wavFile);
  pieces.push(wavFile);

  const tail = si === scenes.length - 1 ? LAST_TAIL : TAIL;
  const g = `${OUT}/audio_tt/sil_${n++}.wav`;
  silence(g, tail);
  pieces.push(g);

  const total = VO + d + tail;
  timeline.scenes.push({
    id: sc.id,
    start: cursor,
    dur: total,
    sentences: [{ text: sc.text, start: VO, dur: d }],
    text: sc.text,
  });
  cursor += total;
}

timeline.total = cursor;
fs.writeFileSync(`${OUT}/timeline-tiktok.json`, JSON.stringify(timeline, null, 2));

const list = `${OUT}/audio_tt/list.txt`;
fs.writeFileSync(list, pieces.map((p) => `file '${p.replace(`${OUT}/audio_tt/`, '')}'`).join('\n'));
execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', `${OUT}/voice_tt_raw.wav`]);
execFileSync(FF, [
  '-y', '-loglevel', 'error', '-i', `${OUT}/voice_tt_raw.wav`,
  '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9,aresample=44100', '-ac', '2', `${OUT}/voice_tt.wav`,
]);

// Tapis musical chic afro-lounge (104 BPM)
function generateGrooveWav(filePath, durationSec) {
  const sr = 44100;
  const totalSamples = Math.ceil(durationSec * sr);
  const data = Buffer.alloc(totalSamples * 4);
  const bpm = 104;
  const beatDur = 60 / bpm;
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

    const pulse = 0.68 + 0.32 * Math.exp(-beatFrac * 3.0);
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      const v = Math.sin(2 * Math.PI * f * t) * 0.72 + Math.sin(4 * Math.PI * f * t) * 0.12;
      const pan = c % 2 === 0 ? 0.56 : 0.44;
      padL += v * pan;
      padR += v * (1 - pan);
    }
    padL *= 0.08 * pulse;
    padR *= 0.08 * pulse;

    const barBeat = beatPos % 4;
    let kick = 0;
    for (const hit of [0, 1.5, 2.5]) {
      const dt = barBeat - hit;
      if (dt >= 0 && dt < 0.22) {
        const dtSec = dt * beatDur;
        const env = Math.exp(-dtSec * 24);
        const freq = 48 + 82 * Math.exp(-dtSec * 38);
        kick += Math.sin(2 * Math.PI * freq * dtSec) * env * 0.24;
      }
    }

    const halfFrac = (beatPos * 2) % 1;
    const shaker = Math.exp(-halfFrac * 28) * rand() * 0.028;

    const fadeIn = Math.min(1, t / 0.5);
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

execFileSync(FF, [
  '-y', '-loglevel', 'error',
  '-i', `${OUT}/voice_tt.wav`,
  '-i', `${OUT}/groove_tt.wav`,
  '-filter_complex', '[0:a]volume=1.18[v];[1:a]volume=0.28[m];[v][m]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.95[out]',
  '-map', '[out]', '-ar', '44100', '-ac', '2', `${OUT}/narration-tiktok.wav`,
]);

console.log(`Voix neuronale « ${VOICE} » prête · ${scenes.length} séquences · durée ${cursor.toFixed(1)} s`);
timeline.scenes.forEach((s) => console.log(`${s.id}  début ${s.start.toFixed(2)}s  durée ${s.dur.toFixed(2)}s`));
