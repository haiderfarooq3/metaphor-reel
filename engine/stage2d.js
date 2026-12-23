// metaphor-reel, Act 2: a black stage, one spotlight, white glowing line art, big type that lands on the spoken word.
// Everything is Canvas 2D. A story can add its own line drawings in story.js (icons).
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%]/g, '');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

export const POSES = {
  stand: (t) => ({ armL: [0.1 + 0.02 * Math.sin(t * 1.7), 0.12], armR: [-0.1, 0.12], legL: [0.09, 0], legR: [-0.09, 0], lean: 0 }),
  hold: (t) => ({ armL: [0.55, 0.95 + 0.04 * Math.sin(t * 3)], armR: [0.5, 1.0], legL: [0.09, 0], legR: [-0.09, 0], lean: 0.04 }),
  type: (t) => ({ armL: [0.62 + 0.07 * Math.sin(t * 17), 0.9], armR: [0.56 + 0.07 * Math.sin(t * 17 + 2), 0.95], legL: [0.09, 0], legR: [-0.09, 0], lean: 0.1 }),
  phone: (t) => ({ armL: [0.1, 0.12], armR: [0.5, 1.75 + 0.03 * Math.sin(t * 2)], legL: [0.09, 0], legR: [-0.09, 0], lean: 0.03, nod: 0.2 }),
  look: (t) => ({ armL: [0.1, 0.12], armR: [-0.05, 0.1], legL: [0.09, 0], legR: [-0.09, 0], lean: -0.03, nod: -0.25 * Math.sin(Math.min(1, t) * 1.5) }),
  walk: (t) => { const p = t * 6.2, s = Math.sin(p) * 0.5, c = Math.cos(p); return { armL: [-s * 0.8, 0.3], armR: [s * 0.8, 0.3], legL: [s, Math.max(0, -c) * 0.6], legR: [-s, Math.max(0, c) * 0.6], lean: 0.08 }; },
  dig: (t) => { const s = Math.sin(t * 5.4); return { armL: [0.75 + 0.3 * s, 0.35], armR: [0.5 + 0.3 * s, 0.6], legL: [0.3, 0], legR: [-0.25, 0.1], lean: 0.32 + 0.12 * s }; },
  slump: (t) => ({ armL: [0.05, 0.04], armR: [0.02, 0.04], legL: [0.09, 0], legR: [-0.09, 0], lean: 0.24 + 0.02 * Math.sin(t * 1.4), nod: 0.4 }),
  cheer: (t) => ({ armL: [2.75 + 0.1 * Math.sin(t * 7), 0.15], armR: [-2.75 - 0.1 * Math.sin(t * 7 + 1), -0.15], legL: [0.12, 0], legR: [-0.12, 0], lean: -0.04 }),
  point: (t) => ({ armL: [0.1, 0.12], armR: [1.45, 0.05], legL: [0.09, 0], legR: [-0.09, 0], lean: 0.02 }),
  sit: (t) => ({ armL: [0.5, 0.9], armR: [0.45, 0.95], legL: [1.35, -1.35], legR: [1.25, -1.3], lean: 0.08 })
};

export function makeStage(ctx, W, H, P, story) {
  const U = W / 1080, FLOOR = H * (P.floor ?? 0.63), CX = W / 2;
  const ACCENT = P.accent ?? '#ff3355', WARM = P.warm ?? '#f6dfc2', INK = '#ffffff';
  const boxes = [];
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const stars = Array.from({ length: 70 }, () => [rnd() * W, rnd() * H, 0.6 + rnd() * 1.3, 0.12 + rnd() * 0.3, rnd() * 6]);

  function glow(color, lw, blur, fn) { ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = color; ctx.shadowBlur = blur; fn(); ctx.restore(); }
  const line = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };

  // a stick figure standing on y = floor at hip x. dir 1 faces right. Returns hand, head and hip points for props.
  function fig(x, pose, o = {}) {
    const s = (o.s ?? 1) * U, dir = o.dir ?? 1, col = o.color ?? INK, floor = o.floor ?? FLOOR;
    const thigh = 50 * s, shin = 50 * s, torso = 78 * s, up = 38 * s, fore = 36 * s, hr = 17 * s, lw = 10 * s;
    const leg = (v) => { const a = v?.[0] ?? 0, k = v?.[1] ?? 0; return [[Math.sin(a) * thigh * dir, Math.cos(a) * thigh], [Math.sin(a + k) * shin * dir, Math.cos(a + k) * shin]]; };
    const lL = leg(pose.legL), lR = leg(pose.legR);
    const reach = Math.max(lL[0][1] + lL[1][1], lR[0][1] + lR[1][1]);
    const hip = [x, floor - reach - lw / 2 - (o.lift ?? 0)];
    const lean = pose.lean ?? 0, neck = [hip[0] + Math.sin(lean) * torso * dir, hip[1] - Math.cos(lean) * torso];
    const hl = lean + (pose.nod ?? 0), head = [neck[0] + Math.sin(hl) * hr * 1.35 * dir, neck[1] - Math.cos(hl) * hr * 1.35];
    const sh = [hip[0] + Math.sin(lean) * torso * 0.88 * dir, hip[1] - Math.cos(lean) * torso * 0.88];
    const arm = (v) => { const a = v?.[0] ?? 0, b = v?.[1] ?? 0; const e = [sh[0] + Math.sin(a) * up * dir, sh[1] + Math.cos(a) * up]; return [e, [e[0] + Math.sin(a + b) * fore * dir, e[1] + Math.cos(a + b) * fore]]; };
    const aL = arm(pose.armL), aR = arm(pose.armR);
    glow(col, lw, 18 * s, () => {
      for (const l of [lL, lR]) { const k = [hip[0] + l[0][0], hip[1] + l[0][1]]; line([hip, k, [k[0] + l[1][0], k[1] + l[1][1]]]); }
      line([hip, neck]); line([sh, aL[0], aL[1]]); line([sh, aR[0], aR[1]]);
      ctx.beginPath(); ctx.arc(head[0], head[1], hr, 0, Math.PI * 2); ctx.fill();
    });
    return { handL: aL[1], handR: aR[1], head, hip, neck, s };
  }

  const font = (weight, px) => `${weight} ${Math.round(px)}px Poppins, Arial, sans-serif`;
  function wrap(words, weight, px, maxW) {
    ctx.font = font(weight, px); const lines = [[]]; let w = 0; const sp = ctx.measureText(' ').width;
    for (const wd of words) { const ww = ctx.measureText(wd.text).width; if (lines[lines.length - 1].length && w + sp + ww > maxW) { lines.push([]); w = 0; } const L = lines[lines.length - 1]; if (L.length) w += sp; L.push({ ...wd, x: w, w: ww }); w += ww; }
    return lines.map((L) => ({ words: L, width: L.length ? L[L.length - 1].x + L[L.length - 1].w : 0 }));
  }
  const STYLES = {
    head: { weight: 800, px: 82, color: INK, caps: true }, headAccent: { weight: 800, px: 82, color: 'accent', caps: true, glow: true },
    big: { weight: 800, px: 162, color: 'accent', caps: true, glow: true }, bigInk: { weight: 800, px: 132, color: INK, caps: true },
    sub: { weight: 700, px: 56, color: INK }, subAccent: { weight: 800, px: 60, color: 'accent', caps: true, glow: true }, small: { weight: 700, px: 44, color: INK, caps: true }
  };

  // when does a text element (or one of its words) appear? `at` names a spoken word of the line ("ping", "ping#2").
  function wordTime(L, key) {
    const [w, n] = String(key).split('#'); let k = Number(n || 1);
    for (const x of L.words) if (norm(x.w) === norm(w) && --k === 0) return x.t0;
    return null;
  }

  const motes = Array.from({ length: 34 }, () => [rnd(), rnd(), 0.7 + rnd() * 1.6, 0.05 + rnd() * 0.13, rnd() * 6]);
  function background(tone, warmK, spot, t) {
    ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H);
    if (tone === 'red') { const g = ctx.createRadialGradient(CX, H * 0.42, 0, CX, H * 0.42, H * 0.6); g.addColorStop(0, 'rgba(150,10,35,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (warmK > 0) { const g = ctx.createRadialGradient(CX, H * 0.45, 0, CX, H * 0.45, H * 0.62); g.addColorStop(0, `rgba(150,105,55,${0.3 * warmK})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    for (const [x, y, r, a, ph] of stars) { ctx.fillStyle = `rgba(255,255,255,${a * (0.7 + 0.3 * Math.sin(t * 1.3 + ph))})`; ctx.beginPath(); ctx.arc(x, y, r * U, 0, 6.3); ctx.fill(); }
    if (spot > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, `rgba(255,255,255,${0.2 * spot})`); g.addColorStop(1, `rgba(255,255,255,${0.035 * spot})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(CX - 95 * U, 0); ctx.lineTo(CX + 95 * U, 0); ctx.lineTo(CX + 400 * U, FLOOR); ctx.lineTo(CX - 400 * U, FLOOR); ctx.closePath(); ctx.fill();
      const p = ctx.createRadialGradient(CX, FLOOR, 0, CX, FLOOR, 420 * U); p.addColorStop(0, `rgba(255,255,255,${0.16 * spot})`); p.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save(); ctx.translate(0, FLOOR); ctx.scale(1, 0.22); ctx.translate(0, -FLOOR); ctx.fillStyle = p; ctx.beginPath(); ctx.arc(CX, FLOOR, 420 * U, 0, 6.3); ctx.fill(); ctx.restore();
      const fl = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 330 * U); fl.addColorStop(0, `rgba(255,255,255,${0.055 * spot})`); fl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = fl; ctx.fillRect(0, FLOOR, W, 330 * U);
      for (const [mx, my, r, a, ph] of motes) { const k = (my + t * 0.013) % 1, y = FLOOR * (1 - k), half = (95 + 305 * (y / FLOOR)) * U, x = CX + (mx - 0.5) * 2 * half * 0.92 + 9 * U * Math.sin(t * 0.7 + ph); ctx.fillStyle = `rgba(255,250,235,${a * spot * Math.sin(Math.PI * k)})`; ctx.beginPath(); ctx.arc(x, y, r * U, 0, 6.3); ctx.fill(); }
    }
  }

  let mirror = null;
  function reflect(k = 0.2, h = Math.round(H * 0.13)) {
    if (!mirror) { mirror = document.createElement('canvas'); mirror.width = W; mirror.height = h; }
    const g = mirror.getContext('2d'); g.globalCompositeOperation = 'copy'; g.save(); g.translate(0, h); g.scale(1, -1); g.drawImage(ctx.canvas, 0, FLOOR - h, W, h, 0, 0, W, h); g.restore();
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, W, h);
    ctx.save(); ctx.globalAlpha = k; ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${Math.round(4 * U)}px)`; ctx.drawImage(mirror, 0, FLOOR + 5 * U); ctx.restore();
  }

  // one Act 2 beat. b = piece beat, L = its voice line, t = seconds, prev = the beat before (for tone fades)
  function draw(b, L, t, prev) {
    boxes.length = 0;
    const local = t - b.t0, u = clamp(local / (b.t1 - b.t0));
    const fade = ease(local / 0.3);
    const warmNow = b.tone === 'warm' ? 1 : 0, warmPrev = prev && prev.tone === 'warm' ? 1 : 0, warmK = warmPrev + (warmNow - warmPrev) * fade;
    const ink = warmK > 0.5 ? WARM : INK, accent = warmK > 0.5 ? WARM : ACCENT;
    const spotNow = b.type === 'name' || b.spot === false ? 0 : 1, spotPrev = prev && prev.act === 2 ? (prev.type === 'name' || prev.spot === false ? 0 : 1) : 0;
    background(b.tone, warmK, spotPrev + (spotNow - spotPrev) * fade, t);
    if (spotNow) glow(ink, 3 * U, 14 * U, () => line([[W * 0.05, FLOOR], [W * 0.95, FLOOR]]));

    // ---- text
    const els = b.text ?? [];
    const anyBigShown = els.some((e) => /^big/.test(e.style ?? '') && e.at && (wordTime(L, e.at) ?? 1e9) <= t);
    if (b.type === 'name') {
      // the naming sentence: left aligned, sentence case, builds word by word, key words in the accent colour
      const px = (P.namePx ?? 112) * U, words = L.words.map((w) => ({ text: w.w, t0: w.t0, key: (b.key ?? []).some((k) => norm(k) === norm(w.w)) }));
      const lines = wrap(words, 800, px, W * 0.78); let y = H * 0.2;
      for (const ln of lines) { for (const w of ln.words) { if (w.t0 > t) continue; const a = ease((t - w.t0) / 0.12); ctx.save(); ctx.globalAlpha = a; ctx.font = font(800, px); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = w.key ? accent : ink; if (w.key) { ctx.shadowColor = accent; ctx.shadowBlur = 26 * U; } ctx.fillText(w.text, W * 0.1 + w.x, y + (1 - a) * 14 * U); ctx.restore(); }
        boxes.push({ kind: 'name', text: ln.words.map((w) => w.text).join(' '), x: W * 0.1, y: y - px, w: ln.width, h: px * 1.2 }); y += px * 1.32; }
    } else {
      let y = H * (b.textY ?? 0.125), seq = 0;
      for (const e of els) {
        const st = STYLES[e.style ?? 'head'], px = (e.px ?? st.px) * U, raw = st.caps ? e.t.toUpperCase() : e.t;
        const words = raw.split(/\s+/).map((text) => ({ text }));
        // timing: `at` shows the whole element on that spoken word; otherwise its words follow the voice words in order
        const tAt = e.at ? (wordTime(L, e.at) ?? L.t0) : null;
        words.forEach((w, i) => { w.t0 = tAt ?? (L.words[Math.min(L.words.length - 1, seq + i)]?.t0 ?? L.t0); });
        if (!e.at) seq += words.length;
        let size = px, lines = wrap(words, st.weight, size, W * 0.86);
        while (lines.length > (e.maxLines ?? 1) && size > px * 0.55) { size *= 0.94; lines = wrap(words, st.weight, size, W * 0.86); }
        const col = e.color ?? (st.color === 'accent' ? accent : ink);
        const dim = anyBigShown && /^head$|^small$/.test(e.style ?? 'head') && b.dimHead !== false ? 0.45 : 1;
        for (const ln of lines) {
          const x0 = CX - ln.width / 2; y += size * 1.02;
          for (const w of ln.words) { if (w.t0 > t) continue; const a = ease((t - w.t0) / 0.11), pop = /^big/.test(e.style ?? '') ? 1 + 0.16 * (1 - a) : 1 + 0.05 * (1 - a);
            ctx.save(); ctx.globalAlpha = a * dim; ctx.font = font(st.weight, size); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; if (st.glow) { ctx.shadowColor = col; ctx.shadowBlur = 30 * U; }
            ctx.translate(x0 + w.x + w.w / 2, y - size * 0.35); ctx.scale(pop, pop); ctx.fillText(w.text, -w.w / 2, size * 0.35); ctx.restore(); }
          boxes.push({ kind: e.style ?? 'head', text: ln.words.map((w) => w.text).join(' '), x: x0, y: y - size * 0.92, w: ln.width, h: size * 1.08 });
          y += size * 0.12;
        }
        y += (e.gap ?? 10) * U;
      }
    }

    // ---- the figure, its prop, and the story's own line drawings
    const env = { ctx, t, local, u, W, H, U, FLOOR, CX, ink, accent, glow, line, fig, POSES, ease, clamp, L, wordTime: (k) => wordTime(L, k), state: b.state, beat: b };
    const push = 1 + (b.push ?? 0.03) * ease(u); ctx.save(); ctx.translate(CX, FLOOR); ctx.scale(push, push); ctx.translate(-CX, -FLOOR);
    if (b.grid) {
      const { cols = 10, rows = 1, on = 0, size = 64 } = b.grid, s = size * U, gap = s * 0.34, gw = cols * s + (cols - 1) * gap, gy = FLOOR - (b.grid.lift ?? 250) * U - rows * (s + gap);
      const tOn = b.grid.at ? (wordTime(L, b.grid.at) ?? L.t0) : L.t0;
      for (let i = 0; i < cols * rows; i++) { const x = CX - gw / 2 + (i % cols) * (s + gap), y = gy + Math.floor(i / cols) * (s + gap), a = ease((local - 0.15 - i * 0.03) / 0.2), hot = i < on && t >= tOn + i * 0.07;
        ctx.save(); ctx.globalAlpha = a; glow(hot ? accent : ink, 4 * U, hot ? 24 * U : 8 * U, () => { ctx.beginPath(); ctx.roundRect(x, y, s, s, s * 0.22); if (hot) ctx.fill(); else ctx.stroke(); }); ctx.restore(); }
    }
    let F = null;
    if (b.fig) { const pose = (POSES[b.fig] ?? POSES.stand)(t); F = fig(CX + (b.figX ?? 0) * U, pose, { color: ink, s: b.figS ?? 1.9, dir: b.figDir ?? 1 }); env.F = F; }
    if (b.prop && story.icons?.[b.prop]) story.icons[b.prop](env);
    if (b.icon && story.icons?.[b.icon]) story.icons[b.icon](env);
    ctx.restore(); if (spotNow && b.reflect !== false && !b.cite) reflect(); ctx.save(); ctx.translate(CX, FLOOR); ctx.scale(push, push); ctx.translate(-CX, -FLOOR);
    if (b.bubbles && F) {
      b.bubbles.forEach((bb, i) => { const tb = bb.at ? (wordTime(L, bb.at) ?? L.t0) : L.t0 + i * 0.3; if (t < tb) return; const a = ease((t - tb) / 0.14), px = 40 * U; ctx.font = font(700, px); const tw = ctx.measureText(bb.t).width, bw = tw + 44 * U, bh = px * 1.7, x = F.head[0] + 105 * U, y = F.head[1] - 195 * U + i * bh * 1.25 - (1 - a) * 12 * U, c = bb.accent ? accent : ink;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#0a0a0d'; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, bh / 2); ctx.fill(); glow(c, 3.5 * U, 12 * U, () => { ctx.beginPath(); ctx.roundRect(x, y, bw, bh, bh / 2); ctx.stroke(); }); ctx.fillStyle = c; ctx.textBaseline = 'middle'; ctx.fillText(bb.t, x + 20 * U, y + bh / 2 + 2 * U); ctx.restore();
        boxes.push({ kind: 'bubble', text: bb.t, x: CX + (x - CX) * push, y: FLOOR + (y - FLOOR) * push, w: bw * push, h: bh * push }); });
    }
    ctx.restore();
    if (b.chip) { const n = b.chip.from != null ? Math.round(b.chip.from + (b.chip.to - b.chip.from) * ease(u * 1.15)) : null, label = b.chip.label, px = 30 * U, w = 150 * U, h = 150 * U, x = CX + (b.chip.x ?? 230) * U, y = FLOOR - (b.chip.lift ?? 420) * U;
      glow(ink, 4 * U, 12 * U, () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, 18 * U); ctx.stroke(); }); ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y, w, 44 * U, [18 * U, 18 * U, 0, 0]); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(800, px * 0.8); ctx.fillText(label.toUpperCase(), x + w / 2, y + 24 * U); ctx.font = font(800, px * 2.3); ctx.fillStyle = ink; if (n != null) ctx.fillText(String(n), x + w / 2, y + 100 * U); ctx.textAlign = 'left';
      boxes.push({ kind: 'chip', text: label, x, y, w, h }); }
    if (b.cite) { const a = ease((local - 0.5) / 0.3); ctx.save(); ctx.globalAlpha = a * 0.72; ctx.textAlign = 'center'; ctx.fillStyle = ink; const px = 30 * U; ctx.font = font(700, px); [].concat(b.cite).forEach((c, i) => { const y = H * 0.745 + i * px * 1.5; ctx.fillText(c.toUpperCase(), CX, y); const tw = ctx.measureText(c.toUpperCase()).width; boxes.push({ kind: 'cite', text: c, x: CX - tw / 2, y: y - px, w: tw, h: px * 1.2 }); }); ctx.restore(); }
    // a quick blur-less dip on the cut so beats read as new screens
    if (local < 0.1 && prev && prev.act === 2 && b.cut !== false) { ctx.fillStyle = `rgba(0,0,0,${0.5 * (1 - local / 0.1)})`; ctx.fillRect(0, 0, W, H); }
  }
  return { draw, boxes, fig, glow, line, FLOOR, U };
}
