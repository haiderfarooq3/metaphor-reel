#!/usr/bin/env node
// metaphor-reel renderer (headless Chromium, one page, one render at a time).
//   node tools/render.mjs still  <piece> <t1,t2,..|shots> <out.jpg> [--scale 0.25] [--cols 8]
//   node tools/render.mjs check  <piece>
//   node tools/render.mjs export <piece> [out.mp4] [--keep-frames]
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(SKILL, 'package.json'));
const { chromium } = require('playwright');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const GPU = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'];
const argv = process.argv.slice(2), cmd = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);
const VAL = new Set(['--scale', '--cols']); const pos = [];
for (let i = 0; i < argv.length; i++) { if (VAL.has(argv[i])) { i++; continue; } if (!argv[i].startsWith('--')) pos.push(argv[i]); }
const PIECE_DIR = path.resolve(pos[1] || '.');
if (!fs.existsSync(path.join(PIECE_DIR, 'piece.json'))) { console.error(`no piece.json in ${PIECE_DIR}`); process.exit(2); }
const PIECE = JSON.parse(fs.readFileSync(path.join(PIECE_DIR, 'piece.json'), 'utf8'));

async function start() {
  const srv = await serve({ '/engine/': path.join(SKILL, 'engine'), '/piece/': PIECE_DIR, '/three/': path.join(SKILL, 'node_modules', 'three') });
  const browser = await chromium.launch({ args: flag('cpu') ? [] : GPU });
  const open = async () => {
    const page = await (await browser.newContext({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 })).newPage();
    page.on('console', (m) => { if (m.type() === 'error') console.log(`  [page error] ${m.text()}`); });
    page.on('pageerror', (e) => console.log('  [page error]', e.message));
    await page.goto(`http://127.0.0.1:${srv.port}/engine/page.html`);
    await page.waitForFunction(() => window.READY || window.LOAD_ERROR, null, { timeout: 120000 });
    const err = await page.evaluate(() => window.LOAD_ERROR || null); if (err) throw new Error('page failed to load: ' + err);
    return page;
  };
  return { open, done: async () => { await browser.close(); await srv.close(); } };
}
const gpuName = (page) => page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'none'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); });
const frameB64 = (page, t, q = 0.95) => page.evaluate(([tt, qq]) => { window.renderFrame(tt); return document.getElementById('c').toDataURL('image/jpeg', qq).split(',')[1]; }, [t, q]);

if (cmd === 'still') {
  const E = await start(), page = await E.open(), meta = await page.evaluate(() => window.TIMELINE);
  const spec = String(pos[2] || 'shots'), out = path.resolve(pos[3] || path.join(PIECE_DIR, 'sheet.jpg')), scale = Number(opt('scale', '0.25')), cols0 = Number(opt('cols', '0'));
  const times = spec === 'shots' ? meta.shots.map((s) => +(s.t0 + (s.t1 - s.t0) * 0.72).toFixed(2)) : spec.split(',').map(Number);
  const labels = times.map((t) => { const s = meta.shots.filter((q) => q.t0 <= t).pop(); return `${t.toFixed(2)}s ${s ? s.key : ''}`; });
  console.log(`gpu: ${await gpuName(page)} | ${meta.width}x${meta.height} ${meta.duration.toFixed(2)}s, ${meta.shots.length} beats, act 2 at ${meta.act2Start.toFixed(2)}s`);
  const b64 = await page.evaluate(([ts, sc, cols, labels]) => {
    const src = document.getElementById('c'), w = Math.round(src.width * sc), h = Math.round(src.height * sc), pad = 8, rows = Math.ceil(ts.length / cols);
    const strip = document.createElement('canvas'); strip.width = cols * (w + pad) + pad; strip.height = rows * (h + pad + 30) + pad; const x = strip.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, strip.width, strip.height); x.font = '600 18px Arial'; x.fillStyle = '#222'; x.imageSmoothingQuality = 'high';
    ts.forEach((t, i) => { const cx = pad + (i % cols) * (w + pad), cy = pad + Math.floor(i / cols) * (h + pad + 30); window.renderFrame(t); x.drawImage(src, cx, cy, w, h); x.fillText(labels[i], cx + 4, cy + h + 21); });
    return strip.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [times, scale, cols0 || times.length, labels]);
  fs.writeFileSync(out, Buffer.from(b64, 'base64')); console.log('wrote', out); await E.done();
} else if (cmd === 'check') {
  const E = await start(), page = await E.open(), meta = await page.evaluate(() => window.TIMELINE);
  const W = meta.width, H = meta.height, issues = new Set(); let n = 0;
  // Shorts safe zone: top 8%, bottom 20%, 5% sides, and the button column on the right of the lower half
  for (let t = 0.05; t < meta.duration; t += 0.2) { const bx = await page.evaluate((tt) => window.textBoxes(tt), t); n++;
    for (const b of bx) { const x1 = b.y + b.h > H * 0.45 ? W * 0.88 : W * 0.95; if (b.x < W * 0.05 || b.x + b.w > x1 || b.y < H * 0.07 || b.y + b.h > H * 0.8) issues.add(`${b.kind} "${b.text}" outside the safe zone`); }
    for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], b = bx[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) issues.add(`"${a.text}" overlaps "${b.text}"`); } }
  // sharpness and haze on real frames: every beat must have crisp edges and a full tonal range
  const soft = [];
  for (const s of meta.shots) { const t = s.t0 + (s.t1 - s.t0) * 0.7; const r = await page.evaluate((tt) => { window.renderFrame(tt); const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, Math.round(c.height * 0.08), c.width, Math.round(c.height * 0.6)).data, w = c.width, h = Math.round(c.height * 0.6); let mx = 0, lo = 255, hi = 0; const hist = new Uint32Array(256); for (let y = 0; y < h; y += 2) for (let x = 0; x < w - 1; x += 2) { const i = (y * w + x) * 4, a = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], b = 0.2126 * d[i + 4] + 0.7152 * d[i + 5] + 0.0722 * d[i + 6]; hist[Math.min(255, Math.round(Math.abs(a - b)))]++; if (a < lo) lo = a; if (a > hi) hi = a; } let tot = 0, cnt = hist.reduce((p, q) => p + q, 0); for (let k = 255; k >= 0; k--) { tot += hist[k]; if (tot > cnt * 0.0008) { mx = k; break; } } return { edge: mx, range: hi - lo }; }, t);
    if (r.edge < 40 || r.range < 170) soft.push(`${s.key} at ${t.toFixed(2)}s: edge ${r.edge}, tonal range ${Math.round(r.range)} (need edge >= 40, range >= 170)`); }
  const sizeOk = W >= 1440 && H >= 2560;
  console.log(`gpu: ${await gpuName(page)} | ${W}x${H} ${meta.duration.toFixed(2)}s, ${meta.shots.length} beats${meta.estimated ? ' (voice word times ESTIMATED: run voice)' : ''}`);
  console.log(`size: ${sizeOk ? 'PASS' : 'FAIL (need 1440x2560)'}`);
  console.log(`text: ${issues.size ? 'FAIL' : 'PASS'} (${n} samples)`); for (const u of [...issues].slice(0, 25)) console.log('  -', u);
  console.log(`crisp: ${soft.length ? 'FAIL' : 'PASS'} (${meta.shots.length} beats)`); for (const u of soft) console.log('  -', u);
  const share = meta.act2Start / meta.duration; console.log(`act 1 share: ${(share * 100).toFixed(0)}% ${share >= 0.22 && share <= 0.36 ? 'PASS' : 'FAIL (keep the picture act between 22% and 36% of the runtime)'}`);
  await E.done(); process.exit(issues.size || soft.length || !sizeOk || share < 0.22 || share > 0.36 ? 1 : 0);
} else if (cmd === 'export') {
  const RENDERS = path.join(PIECE_DIR, 'renders'), FR = path.join(PIECE_DIR, 'frames');
  fs.mkdirSync(RENDERS, { recursive: true }); fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
  const E = await start(), page = await E.open(), meta = await page.evaluate(() => window.TIMELINE), N = meta.frames, t0 = Date.now();
  console.log(`gpu: ${await gpuName(page)} | ${meta.width}x${meta.height}, ${N} frames @ ${meta.fps}fps (${meta.duration.toFixed(2)}s)`);
  for (let i = 0; i < N; i++) { fs.writeFileSync(path.join(FR, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(await frameB64(page, i / meta.fps), 'base64')); if ((i + 1) % 90 === 0) console.log(`  ${i + 1}/${N} frames, ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms/frame`); }
  const srt = await page.evaluate(() => window.captionsSrt()); await E.done();
  console.log(`frames written in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  // audio: the synthesized bed ducks under the voice, then the mix is set to about -14 LUFS under -1 dBTP
  const voice = path.join(PIECE_DIR, 'voice', 'voice.wav'), score = path.join(RENDERS, 'score.wav'), wav = path.join(RENDERS, 'audio.wav'), dur = (N / meta.fps).toFixed(3);
  const sc = spawnSync(process.execPath, [path.join(SKILL, 'tools', 'score.mjs'), PIECE_DIR], { stdio: 'inherit' }); if (sc.status !== 0) process.exit(1);
  const mus = PIECE.musicDb ?? -15;
  const mix = (gain) => spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', score, '-i', voice, '-filter_complex', `[1:a]aresample=48000,aformat=channel_layouts=stereo,apad,asplit=2[v][k];[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=${mus}dB[s];[s][k]sidechaincompress=threshold=0.03:ratio=3:attack=30:release=400[d];[d][v]amix=inputs=2:normalize=0:duration=first,volume=${gain}dB,alimiter=limit=0.8:attack=2:release=40:level=0[o]`, '-map', '[o]', '-ar', '48000', '-t', dur, wav], { stdio: 'inherit' }).status;
  const lufsOf = (f) => { const r = spawnSync(FFMPEG, ['-nostats', '-hide_banner', '-i', f, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }); const I = /I:\s+(-?[\d.]+) LUFS/.exec(r.stderr || ''), Pk = /Peak:\s+(-?[\d.]+) dBFS/.exec(r.stderr || ''); return { I: I ? +I[1] : NaN, tp: Pk ? +Pk[1] : NaN }; };
  let gain = 9; for (let k = 0; k < 5; k++) { if (mix(gain.toFixed(2)) !== 0) { console.error('audio mix failed'); process.exit(1); } const m = lufsOf(wav); console.log(`  audio gain ${gain.toFixed(2)} dB -> ${m.I} LUFS, peak ${m.tp} dB`); if (Math.abs(m.I + 14) <= 0.4) break; gain += Math.max(-3, Math.min(3, (-14 - m.I) * 1.3)); }
  const final = path.join(RENDERS, 'final-9x16.mp4');
  const r = spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(meta.fps), '-i', path.join(FR, 'f%05d.jpg'), '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(PIECE.crf ?? 14), '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(meta.fps), '-frames:v', String(N), '-movflags', '+faststart', final], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('encode failed'); process.exit(1); }
  fs.writeFileSync(path.join(RENDERS, 'captions.srt'), srt); if (!flag('keep-frames')) fs.rmSync(FR, { recursive: true, force: true });
  const m = lufsOf(final); console.log(`wrote ${final} (${(fs.statSync(final).size / 1e6).toFixed(1)} MB, ${m.I} LUFS, peak ${m.tp} dB) + captions.srt in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (pos[2]) { fs.copyFileSync(final, path.resolve(pos[2])); console.log('->', path.resolve(pos[2])); }
} else console.log('usage: render.mjs still|check|export <piece> ...');
