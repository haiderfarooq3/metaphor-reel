// metaphor-reel runtime: one timeline, two acts. Act 1 is a bright 3D picture with one-word captions.
// Act 2 is a black stage with line art and big type. Every beat starts on its voice line.
import * as T from 'three';
import { makeKit } from './kit3d.js';
import { makeStage } from './stage2d.js';

const P = await (await fetch('/piece/piece.json')).json();
const V = await (await fetch('/piece/voice.json')).json();
const story = await import('/piece/story.js');
const W = P.width ?? 1440, H = P.height ?? 2560, FPS = P.fps ?? 30, U = W / 1080;
const c = document.getElementById('c'); c.width = W; c.height = H;
const ctx = c.getContext('2d');
await Promise.all([document.fonts.load('700 40px Poppins'), document.fonts.load('800 40px Poppins')]);

const lineOf = (id) => { const L = V.lines.find((l) => l.id === id); if (!L) throw new Error('piece.json names voice line "' + id + '" but voice.json has no such line (run voice again)'); return L; };
const beats = [...P.act1.map((b) => ({ ...b, act: 1 })), ...P.act2.map((b) => ({ ...b, act: 2 }))];
beats.forEach((b, i) => { b.L = lineOf(b.line); b.t0 = i ? Math.max(0, b.L.t0 - (P.cutLead ?? 0.06)) : 0; });
beats.forEach((b, i) => { b.t1 = i + 1 < beats.length ? beats[i + 1].t0 : V.duration; b.i = i; });
const act2Start = beats.find((b) => b.act === 2).t0;

const kit = makeKit(T, W, H, { ss: P.ss ?? 1.5, sky: P.sky, exposure: P.exposure });
const act1 = story.act1(T, kit, { P, beats: beats.filter((b) => b.act === 1) });
const stage = makeStage(ctx, W, H, P, story);
const boxes = [];
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%]/g, '');
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

// the size that keeps a line inside maxW
const fit = (text, px, maxW) => { ctx.save(); ctx.font = `800 ${Math.round(px)}px Poppins, Arial, sans-serif`; const w = ctx.measureText(text).width; ctx.restore(); return w > maxW ? (px * maxW) / w : px; };

function outlined(text, x, y, px, fill, align = 'center') {
  ctx.save(); ctx.font = `800 ${Math.round(px)}px Poppins, Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14 * U; ctx.shadowOffsetY = 5 * U;
  ctx.strokeStyle = '#14141a'; ctx.lineWidth = px * 0.2; ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fillText(text, x, y);
  const w = ctx.measureText(text).width; ctx.restore(); return w;
}

function drawAct1(b, t) {
  const u = (t - b.t0) / (b.t1 - b.t0);
  kit.setMood(b.mood ?? (b.role === 'pivot' ? 'tired' : 'strain'));
  act1(t, b, Math.min(1, Math.max(0, u)));
  kit.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(kit.canvas, 0, 0, W, H);
  // the hook label: the viewer's own question, top left, for the whole act
  if (P.hook) { const px = fit(P.hook.toUpperCase(), (P.hookPx ?? 78) * U, W * 0.86), w = outlined(P.hook.toUpperCase(), W * 0.07, H * 0.115, px, '#ffffff', 'left'); boxes.push({ kind: 'hook', text: P.hook, x: W * 0.07, y: H * 0.115 - px, w, h: px * 1.2 }); }
  // captions: one word at a time, on its spoken time; the picture noun of the line in the accent colour
  let cur = null; for (const w of b.L.words) if (w.t0 <= t + 0.02) cur = w;
  if (cur) { const a = ease((t - cur.t0) / 0.09), px = fit(cur.w, (P.captionPx ?? 118) * U, W * 0.72) * (1 + 0.14 * (1 - a)), key = (b.key ?? []).some((k) => norm(k) === norm(cur.w));
    const text = cur.w.replace(/[.,]$/, (m) => m), w = outlined(text, W / 2, H * 0.735, px, key ? (P.accent ?? '#ff3355') : '#ffffff'); boxes.push({ kind: 'caption', text, x: W / 2 - w / 2, y: H * 0.735 - px, w, h: px * 1.2 }); }
}

window.renderFrame = (t) => {
  t = Math.min(V.duration - 1e-4, Math.max(0, t)); boxes.length = 0;
  let b = beats[0]; for (const q of beats) if (q.t0 <= t) b = q;
  if (b.act === 1) drawAct1(b, t);
  else { stage.draw(b, b.L, t, beats[b.i - 1]); boxes.push(...stage.boxes); }
};
window.textBoxes = (t) => { window.renderFrame(t); return boxes.map((b) => ({ ...b })); };
window.TIMELINE = { width: W, height: H, fps: FPS, duration: V.duration, frames: Math.ceil(V.duration * FPS), act2Start,
  shots: beats.map((b) => ({ key: b.line, act: b.act, t0: b.t0, t1: b.t1, type: b.type ?? b.shot ?? '' })), estimated: V.lines.flatMap((l) => l.words).filter((w) => w.est).length > V.lines.flatMap((l) => l.words).length * 0.15 };
const ts = (s) => { const ms = Math.round(s * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
window.captionsSrt = () => V.lines.map((l, i) => `${i + 1}\n${ts(l.t0)} --> ${ts(l.t1)}\n${l.text}\n`).join('\n');
window.renderFrame(0);
window.READY = true;
