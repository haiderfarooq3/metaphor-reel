#!/usr/bin/env node
// The bed: a soft synthesized pad with a slow pulse, written in code (no samples, no library).
// Act 1 is light and major, Act 2 goes low and minor, the bed stops dead on the "stop" beat, and the "turn" beat opens warm.
//   node tools/score.mjs <piece>   -> <piece>/renders/score.wav (48 kHz stereo)
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(process.argv[2]), P = JSON.parse(fs.readFileSync(path.join(ROOT, 'piece.json'), 'utf8')), V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice.json'), 'utf8'));
const SR = 48000, N = Math.ceil(V.duration * SR), Lb = new Float32Array(N), Rb = new Float32Array(N);
const line = (id) => V.lines.find((l) => l.id === id);
const beats = [...P.act1.map((b) => ({ ...b, act: 1 })), ...P.act2.map((b) => ({ ...b, act: 2 }))].map((b) => ({ ...b, t0: Math.max(0, line(b.line).t0 - 0.06) }));
beats[0].t0 = 0; beats.forEach((b, i) => (b.t1 = i + 1 < beats.length ? beats[i + 1].t0 : V.duration));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function tone(t0, dur, midi, amp, o = {}) { const a = o.attack ?? 0.02, r = o.release ?? 0.3, f = hz(midi), s0 = Math.floor(t0 * SR), n = Math.floor((dur + r) * SR), pan = o.pan ?? 0;
  for (let i = 0; i < n && s0 + i < N; i++) { const t = i / SR, env = Math.min(1, t / a) * (t > dur ? Math.max(0, 1 - (t - dur) / r) : 1) * (o.decay ? Math.exp(-t * o.decay) : 1);
    const v = (Math.sin(2 * Math.PI * f * t) + (o.h2 ?? 0.25) * Math.sin(4 * Math.PI * f * t + 0.3) + (o.h3 ?? 0.08) * Math.sin(6 * Math.PI * f * t)) * env * amp; if (s0 + i >= 0) { Lb[s0 + i] += v * (1 - pan) * 0.5; Rb[s0 + i] += v * (1 + pan) * 0.5; } } }
const root = P.scoreRoot ?? 57; // A3
for (const b of beats) {
  if (b.silence || b.role === 'stop' || b.type === 'stop') continue; // the one deliberate silence (pieces mark it with role)
  const dur = b.t1 - b.t0, warm = b.tone === 'warm', chord = b.act === 1 || warm ? [0, 4, 7, 11] : b.tone === 'red' ? [0, 3, 6, 10] : [0, 3, 7, 10], base = b.act === 1 ? root : warm ? root - 2 : root - 5;
  chord.forEach((c, i) => tone(b.t0, dur, base + c - 12, 0.09, { attack: 0.25, release: 0.5, pan: (i - 1.5) * 0.3, h2: 0.18 }));
  tone(b.t0, dur, base - 24, 0.14, { attack: 0.1, release: 0.4, h2: 0.4 });
  const step = b.act === 1 ? 0.3 : 0.6; // a light pluck pattern in the picture act, a slow pulse on the stage
  for (let k = 0, t = b.t0; t < b.t1 - 0.05; t += step, k++) tone(t, 0.05, base + chord[(k * (b.act === 1 ? 3 : 1)) % chord.length] + (b.act === 1 ? 12 : 0), b.act === 1 ? 0.07 : 0.05, { decay: b.act === 1 ? 9 : 5, release: 0.5, pan: k % 2 ? 0.4 : -0.4 });
}
// small ticks where a big word lands
for (const b of beats) for (const e of b.text ?? []) if (e.at && /^big/.test(e.style ?? '')) { const L = line(b.line), w = L.words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9%]/g, '') === String(e.at).split('#')[0].toLowerCase().replace(/[^a-z0-9%]/g, '')); if (w) { tone(w.t0, 0.03, root + 24, 0.16, { decay: 22, release: 0.25 }); tone(w.t0, 0.08, root - 12, 0.2, { decay: 14, release: 0.2 }); } }
const out = Buffer.alloc(44 + N * 4); out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Lb[i])) * 32000), 44 + i * 4); out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rb[i])) * 32000), 46 + i * 4); }
fs.mkdirSync(path.join(ROOT, 'renders'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'renders', 'score.wav'), out); console.log(`score: ${V.duration.toFixed(2)}s, ${beats.length} beats`);
