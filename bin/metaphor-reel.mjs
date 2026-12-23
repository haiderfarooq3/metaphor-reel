#!/usr/bin/env node
// metaphor-reel: one idea told twice. A bright 3D picture first, then the idea named and proven on a black stage.
// Free and local (three.js + Canvas 2D in Chromium, Phonon or Kokoro, whisper.cpp, ffmpeg).
//   metaphor-reel doctor                       check every dependency
//   metaphor-reel new <piece-dir> [--from six-wells]   copy the starter (or the example) into <piece-dir>
//   metaphor-reel lint <piece>                 copy and beat rules (run before the voice; must say 0 FAIL)
//   metaphor-reel voice <piece> [--voice Preston] [--speed 1.12] [--only id1,id2] [--seed 1] [--engine kokoro]
//                                              one take per line (Phonon), then word times; voice --setup installs Phonon
//   metaphor-reel still <piece> <t1,t2|shots> <out.jpg> [--scale 0.25] [--cols 8]
//   metaphor-reel check <piece> [video.mp4]    ends in CHECK: PASS or CHECK: FAIL (exit code 0 or 1); with a video, the file too
//   metaphor-reel export <piece> [out.mp4]     check, then 1440x2560 H.264 + AAC at -14 LUFS, .srt, contact sheet, check of the file
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { speak, setup, voiceDoctor } from '../tools/narrator.mjs';
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = path.join(SKILL, 'tools'), HOME = os.homedir(), WIN = process.platform === 'win32';
const argv = process.argv.slice(2), cmd = argv[0] || 'help', rest = argv.slice(1);
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; };
const exists = (p) => { try { return fs.existsSync(p); } catch { return false; } }, first = (...ps) => ps.find((p) => p && exists(p));
const whisperDir = path.join(HOME, '.cache', 'whisper');
const WHISPER_CLI = process.env.WHISPER_CLI || first(path.join(whisperDir, WIN ? 'whisper-cli.exe' : 'whisper-cli')) || 'whisper-cli';
const WHISPER_MODEL = process.env.WHISPER_MODEL || path.join(whisperDir, 'ggml-base.en.bin');
const KOKORO_DIR = process.env.KOKORO_DIR || first(path.join(HOME, '.cache', 'kokoro'), path.join(HOME, '.cache', 'hyperframes', 'tts')) || path.join(HOME, '.cache', 'kokoro');
const KOKORO_PY = process.env.KOKORO_PY || (WIN ? 'python' : 'python3');
const env = { ...process.env, WHISPER_CLI, WHISPER_MODEL, KOKORO_DIR, PYTHONUTF8: '1' }; delete env.PYTHONHOME;
const run = (bin, args) => { const r = spawnSync(bin, args, { stdio: 'inherit', env }); if (r.error) { console.error(`${bin}: ${r.error.message}`); return 1; } return r.status ?? 1; };
const node = (script, args) => run(process.execPath, [path.join(T, script), ...args]);
switch (cmd) {
  case 'doctor': { let ok = true; const line = (g, what, fix) => { console.log(`  ${g ? 'ok     ' : 'MISSING'} ${what}${g ? '' : '  ->  ' + fix}`); if (!g) ok = false; };
    line(+process.versions.node.split('.')[0] >= 18, `node ${process.versions.node}`, 'install Node 18+');
    line(spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0, 'ffmpeg', 'install ffmpeg or set FFMPEG');
    line(exists(path.join(SKILL, 'node_modules', 'playwright')), 'playwright', `cd "${SKILL}" && npm install && npx playwright install chromium`);
    line(exists(path.join(SKILL, 'node_modules', 'three', 'build', 'three.module.js')), 'three', `cd "${SKILL}" && npm install`);
    line(spawnSync(WHISPER_CLI, ['-h'], { stdio: 'ignore' }).status === 0, `whisper-cli (${WHISPER_CLI})`, 'put whisper.cpp\'s whisper-cli on PATH or set WHISPER_CLI');
    line(exists(WHISPER_MODEL), `whisper model (${WHISPER_MODEL})`, 'download ggml-base.en.bin into ~/.cache/whisper/');
    if (!voiceDoctor({ cli: fileURLToPath(import.meta.url), kokoroPy: KOKORO_PY, kokoro: [
      [spawnSync(KOKORO_PY, ['-c', 'import kokoro_onnx, soundfile'], { stdio: 'ignore', env }).status === 0, `kokoro python (${KOKORO_PY})`, 'pip install kokoro-onnx soundfile, or set KOKORO_PY'],
      [exists(path.join(KOKORO_DIR, 'models', 'kokoro-v1.0.onnx')), `kokoro model files (${KOKORO_DIR})`, 'download kokoro-v1.0.onnx and voices-v1.0.bin into <KOKORO_DIR>/models and /voices'],
    ] })) ok = false;
    console.log(ok ? 'all good' : 'fix the MISSING lines above'); process.exit(ok ? 0 : 1); }
  case 'new': { const dest = path.resolve(rest[0] || ''), from = opt('from', null), srcDir = path.join(SKILL, 'examples', from ?? 'six-wells');
    if (!rest[0] || exists(dest)) { console.error('usage: metaphor-reel new <new-piece-dir> [--from six-wells]  (the folder must not exist yet)'); process.exit(2); }
    fs.cpSync(srcDir, dest, { recursive: true, filter: (p) => !/renders|frames|voice\.json$|\.wav$/.test(path.relative(srcDir, p)) }); console.log('created', dest); process.exit(0); }
  case 'lint': process.exit(node('lint.mjs', rest));
  case 'voice': { if (rest.includes('--setup')) process.exit(setup(KOKORO_PY)); if (!rest[0] || rest[0].startsWith('--')) { console.error('usage: metaphor-reel voice <piece> [--voice Preston] [--speed 1.12] [--only ids] [--engine kokoro], or metaphor-reel voice --setup'); process.exit(2); }
    const piece = path.resolve(rest[0]); let s = speak({ piece, opt, cli: fileURLToPath(import.meta.url), kokoroPy: KOKORO_PY, kokoroEnv: env, phonon: { voice: 'Preston', speed: 1.12 }, kokoro: { voice: 'am_michael', speed: 1.12 } }); if (s) process.exit(s);
    s = node('voice.mjs', [piece]); if (s) process.exit(s); process.exit(node('align.mjs', [piece])); }
  case 'still': case 'check': case 'export': process.exit(node('render.mjs', [cmd, ...rest]));
  default: console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 11).join('\n'));
}
