// Generates the app's small UI sound effects as 16-bit mono WAV files (original synthesized tones,
// so there is no third-party licensing). Run: node scripts/generate-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 22050;
const OUT = new URL('../assets/sounds/', import.meta.url);

function tone(notes) {
  const samples = [];
  for (const { freq, ms, gain = 0.4 } of notes) {
    const n = Math.floor((RATE * ms) / 1000);
    for (let i = 0; i < n; i += 1) {
      const t = i / RATE;
      const attack = Math.min(1, i / (RATE * 0.008));
      const release = Math.min(1, (n - i) / (RATE * 0.03));
      const env = Math.min(attack, release) * Math.exp(-3 * (i / n));
      const v = Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t);
      samples.push(Math.round(v * env * gain * 32767 * 0.75));
    }
  }
  return samples;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-32768, Math.min(32767, s)), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const sounds = {
  tap: [{ freq: 660, ms: 70 }],
  correct: [
    { freq: 523, ms: 110 },
    { freq: 659, ms: 110 },
    { freq: 784, ms: 200 },
  ],
  wrong: [
    { freq: 330, ms: 130, gain: 0.3 },
    { freq: 262, ms: 220, gain: 0.3 },
  ],
  reward: [
    { freq: 523, ms: 100 },
    { freq: 659, ms: 100 },
    { freq: 784, ms: 100 },
    { freq: 1047, ms: 320 },
  ],
};

mkdirSync(OUT, { recursive: true });
for (const [name, notes] of Object.entries(sounds)) {
  writeFileSync(new URL(`${name}.wav`, OUT), wav(tone(notes)));
}
console.log('wrote', Object.keys(sounds).join(', '));
