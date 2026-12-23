#!/usr/bin/env node
// metaphor-reel copy check. Run before the voice: node tools/lint.mjs <piece>
// It checks the script against the format's rules (hook, picture act, naming line, three proofs, one cited fact,
// stop, turn, question) and the piece against the visual rules (one text idea a beat, accent used once a beat).
import fs from 'node:fs'; import path from 'node:path';
import { checkWords, strings } from './words.mjs';
const ROOT = path.resolve(process.argv[2] || '.');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'piece.json'), 'utf8')), S = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice', 'script.json'), 'utf8'));
const src = fs.existsSync(path.join(ROOT, 'sources.md')) ? fs.readFileSync(path.join(ROOT, 'sources.md'), 'utf8') : '';
const fails = [], warns = []; const F = (m) => fails.push(m), Wn = (m) => warns.push(m);
const words = (t) => t.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)), norm = (w) => w.toLowerCase().replace(/[^a-z0-9%]/g, '');
const L = Object.fromEntries(S.lines.map((l) => [l.id, l])), all = S.lines.map((l) => l.text).join(' ');
const a1 = P.act1 ?? [], a2 = P.act2 ?? [], type = (t) => a2.filter((b) => b.role === t);
for (const b of [...a1, ...a2]) if (!L[b.line]) F(`beat names voice line "${b.line}" which is not in voice/script.json`);
const used = new Set([...a1, ...a2].map((b) => b.line)); for (const l of S.lines) if (!used.has(l.id)) F(`voice line "${l.id}" has no beat`);
if (fails.length) { report(); }
const total = words(all).length, sentences = all.split(/(?<=[.!?])\s+/).filter(Boolean);
// ---- copy
if (total < 90 || total > 135) F(`script is ${total} words; keep it 90 to 135 (30 to 42 s)`);
const avg = total / sentences.length; if (avg > 8.5) F(`average sentence is ${avg.toFixed(1)} words; keep it at 8.5 or under`);
const long = sentences.filter((s) => words(s).length > 16); if (long.length > 1) F(`${long.length} sentences are over 16 words; only the cited fact may be that long`);
if (/\b(I|I'm|I've|my|we|our)\b/.test(all)) F('first person found (I, my, we, our). The whole script speaks to "you"');
const youLines = S.lines.filter((l) => /\byou(r|'re)?\b/i.test(l.text)).length; if (youLines / S.lines.length < 0.45) F(`"you" is in ${youLines} of ${S.lines.length} lines; it should be in at least 45%`);
if (/\b(was|were|had|did)\b/i.test(a1.filter((b) => b.role !== 'pivot').map((b) => L[b.line].text).join(' '))) Wn('past tense in the picture act; keep Act 1 in the present');
const w = checkWords([...S.lines.map((l) => [`line ${l.id}`, l.text]), ...strings(P).map(([k, t]) => [`piece.json ${k}`, t])], P.allow); if (!w.ok) F(w.detail);
const ban = /\b(subscribe|follow me|link in bio|game.?changer|unlock|delve|journey)\b/i.exec(all); if (ban) F(`banned word or topic: "${ban[0]}"`);
if (/[\u2014\u2013]/.test(all + JSON.stringify(P))) F('em or en dash found; use a full stop or a comma');
// hook
const h = L[a1[0]?.line]?.text ?? '', hw = words(h);
if (hw.length > 9) F(`hook line is ${hw.length} words; 9 or fewer`);
if (!/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|hundred|thousand|every|no|without|alone|empty)\b/i.test(h)) F('hook has no number and no absurd condition (a count, "alone", "without", "every", "empty")');
if (/^(the|a|an|there|it|this|in|on|when|have|did|do you)\b/i.test(h.trim())) F('hook starts soft. Start on a verb (an order to the viewer) or on "You"');
if (!P.hook || !/\?$/.test(P.hook) || words(P.hook).length > 4) F('piece.hook must be a question of 4 words or fewer (the viewer\'s own question, shown top left through Act 1)');
// picture act
if (a1.length < 4 || a1.length > 6) F(`Act 1 has ${a1.length} beats; use 4 to 6 (one shot a line)`);
for (const b of a1) { const n = words(L[b.line].text).length; if (n > 11) F(`Act 1 line "${b.line}" is ${n} words; 11 or fewer`); if (!b.shot) F(`Act 1 beat "${b.line}" has no shot`); if (!(b.key ?? []).length) F(`Act 1 beat "${b.line}" has no key word (the picture noun shown in the accent colour)`); else for (const k of b.key) if (!words(L[b.line].text).some((w) => norm(w) === norm(k))) F(`key word "${k}" is not in line "${b.line}"`); }
const shots = a1.map((b) => b.shot); for (let i = 1; i < shots.length; i++) if (shots[i] === shots[i - 1]) F(`Act 1 beats ${i} and ${i + 1} use the same shot "${shots[i]}"; change the angle on every line`);
const a1w = a1.reduce((s, b) => s + words(L[b.line].text).length, 0), share = a1w / total; if (share < 0.22 || share > 0.36) F(`Act 1 is ${(share * 100).toFixed(0)}% of the words; keep it 22% to 36%`);
if (a1[a1.length - 1]?.role !== 'pivot') F('the last Act 1 beat must have role "pivot" (the line that says the picture was never the point)');
// stage act: the required roles, in order
const order = ['name', 'proof', 'proof', 'proof', 'tie', 'fact', 'push', 'stop', 'result', 'turn', 'ask'], got = a2.map((b) => b.role);
let k = 0; for (const r of got) { while (k < order.length && order[k] !== r) k++; if (k === order.length) { F(`Act 2 roles are out of order or unknown: ${got.join(', ')}. Needed order: ${order.join(', ')}`); break; } k++; }
for (const r of ['name', 'tie', 'fact', 'stop', 'result', 'turn', 'ask']) if (type(r).length !== 1) F(`Act 2 needs exactly one "${r}" beat (found ${type(r).length})`);
if (type('proof').length !== 3) F(`Act 2 needs exactly three "proof" beats with the same refrain (found ${type('proof').length})`);
const nm = type('name')[0]; if (nm) { const n = words(L[nm.line].text).length; if (n > 10) F(`naming line is ${n} words; 10 or fewer`); if (nm.type !== 'name') F('the "name" beat must have type "name"'); if (!(nm.key ?? []).length) F('the naming line needs a key word in the accent colour'); if (!nm.icon) F('the naming beat must show the Act 1 object again as line art (icon)'); }
const pr = type('proof'); if (pr.length === 3) { const last = pr.map((b) => norm(words(L[b.line].text.replace(/\.\s*Again\.?$/i, '.')).pop())); if (new Set(last).size !== 1) F(`the three proofs must end on the same refrain word; got ${last.join(' / ')}`); for (const b of pr) { if (words(L[b.line].text).length > 7) F(`proof "${b.line}" is over 7 words`); if (!b.fig) F(`proof "${b.line}" has no figure pose`); if (!(b.text ?? []).some((e) => /^big/.test(e.style ?? ''))) F(`proof "${b.line}" does not show the refrain as a big word`); } }
const fact = type('fact')[0]; if (fact) { if (!fact.cite) F('the fact beat has no on-screen citation (cite)'); if (!/\b(about|around|up to|roughly|nearly|estimate|estimates|estimated|found|suggests?)\b/i.test(L[fact.line].text)) F('the fact line states a number with no hedge (about, up to, estimates, found)'); if ((src.match(/https?:\/\//g) ?? []).length < 2) F('sources.md must list at least 2 links for the fact'); }
const st = type('stop')[0], rs = type('result')[0]; if (st && rs) { if (words(L[rs.line].text).length > 7) F('the result line must be 7 words or fewer (the shortest beat is the biggest)'); }
const tn = type('turn')[0]; if (tn && tn.tone !== 'warm') F('the turn beat must switch the stage to tone "warm"');
const ask = type('ask')[0]; if (ask) { const t = L[ask.line].text; if (!/\?$/.test(t.trim())) F('the last line must be a question to the viewer'); if (words(t).length > 9) F('the closing question is over 9 words'); }
// visual rules on every stage beat
for (const b of a2) { const els = b.text ?? []; if (b.type !== 'name' && !els.length) F(`stage beat "${b.line}" shows no text`); if (els.length > 3) F(`stage beat "${b.line}" has ${els.length} text elements; 3 at most`);
  const acc = els.filter((e) => /Accent$|^big$/.test(e.style ?? '')).length; if (acc > 1) F(`stage beat "${b.line}" uses the accent colour ${acc} times; once a beat`);
  const shown = words(els.map((e) => e.t).join(' ')).length; if (shown > 10) F(`stage beat "${b.line}" shows ${shown} words; 10 at most`);
  for (const e of els) { if (e.at && !words(L[b.line].text).some((w) => norm(w) === norm(String(e.at).split('#')[0]))) F(`"${e.t}" cues on "${e.at}", which is not spoken in line "${b.line}"`); for (const w of words(e.t)) if (!/^[.\u2026]/.test(w) && !words(L[b.line].text).some((x) => norm(x) === norm(w)) && !/^\d/.test(w)) Wn(`"${w}" is on screen in "${b.line}" but not spoken`); } }
report();
function report() { console.log(`metaphor-reel lint: ${S.lines.length} lines, ${words(all).length} words`); for (const w of warns) console.log('  warn:', w); for (const f of fails) console.log('  FAIL:', f); console.log(fails.length ? `${fails.length} FAIL` : '0 FAIL'); process.exit(fails.length ? 1 : 0); }
