// six-wells: the picture act (one person, one shovel, six shallow holes) and the line drawings for the stage act.
// A story exports act1(T, kit, info) -> frame(t, beat, u) and icons { name(env) }.
const TAU = Math.PI * 2;

export function act1(T, kit) {
  const { box, cyl, ball, at, group, mesh } = kit;
  kit.ground('#7ccf6a'); kit.patch(3.0, 17, '#d2ad74', 0.15, -5);
  for (const [x, z, r] of [[-26, -22, 13], [24, -30, 16], [0, -42, 20], [-30, 12, 14], [28, 16, 15], [4, 34, 18]]) kit.hill(x, z, r);
  for (const [x, z, s] of [[-4.6, -1.5, 1.1], [-6.2, -6, 1.35], [-4.2, -10.5, 1], [5.2, -3.4, 1.2], [6.4, -8.2, 1.05], [4.6, -12.6, 1.3], [-7, 3.5, 1.2], [6.5, 3, 1.1], [-3.8, 7.5, 1.25], [3.4, 9, 1.0], [-9, -13, 1.4], [9.5, -15, 1.2]]) kit.tree(x, z, s);
  kit.house(-9.5, -3.5, { yaw: 0.9, wall: '#f6e7c8', roof: '#d2573f' }); kit.house(9.5, -6.5, { yaw: -1.0, wall: '#dbeaf5', roof: '#3f6fa8' }); kit.house(-6, 12, { yaw: 2.6, wall: '#f3d9d2', roof: '#8a5a44' });
  for (const [x, y, z, s] of [[-14, 15, -30, 1.6], [10, 18, -36, 2], [20, 14, -10, 1.4], [-18, 16, 10, 1.7], [6, 17, 26, 1.8]]) kit.cloud(x, y, z, s);

  // six shallow holes in a row, each with its small pile of dirt
  const HZ = (i) => -2 * i;
  for (let i = 0; i < 6; i++) {
    const disc = (r, color, y) => { const m = mesh(new T.CircleGeometry(r, 40), color, kit.scene, { cast: false }); m.rotation.x = -Math.PI / 2; m.position.set(0, y, HZ(i)); return m; };
    disc(0.6, '#6b4a30', 0.02); disc(0.44, '#3f2b1b', 0.026);
    const rim = mesh(new T.TorusGeometry(0.62, 0.11, 12, 40), '#b3875a', kit.scene); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.55; rim.position.set(0, 0.03, HZ(i));
    const pile = ball(0.42, '#b3875a', kit.scene); pile.scale.set(1.15, 0.5, 1); pile.position.set(1.15, 0.03, HZ(i) + 0.1);
  }
  const me = kit.person({ top: '#f0892b', pants: '#2f4a6b', hair: '#3b2a20' });
  // the shovel rides in the right hand
  const shovel = group(me.armR.end); shovel.rotation.x = 0.8;
  at(cyl(0.024, 1.2, '#9a6a3c', shovel), 0, -0.42, 0); at(box(0.24, 0.3, 0.03, '#c3cad3', shovel, { rough: 0.35, metal: 0.6 }), 0, -1.12, 0); at(box(0.16, 0.05, 0.05, '#9a6a3c', shovel), 0, 0.18, 0);
  const bits = Array.from({ length: 10 }, () => box(0.1, 0.08, 0.1, '#8f6a43', kit.scene));

  function dig(t, rate, z) {
    const s = Math.sin(t * TAU * rate);
    me.place(-0.78, z, Math.PI / 2).pose({ armL: [0.7 + 0.32 * s, 0.55, -0.25], armR: [0.55 + 0.32 * s, 0.35], legL: [0.28, 0.05], legR: [-0.22, 0.2], lean: 0.36 + 0.16 * s, nod: 0.15 });
    bits.forEach((b, i) => { const q = (t * rate + i * 0.1) % 1, live = q < 0.62; b.visible = live; const k = q / 0.62; b.position.set(0.05 + k * 1.1 + 0.08 * Math.sin(i * 7), 0.15 + 1.15 * 4 * k * (1 - k) * (0.7 + 0.3 * Math.sin(i * 3)), z + 0.25 * Math.sin(i * 5)); b.rotation.set(k * 5 + i, k * 3, i); });
  }
  const hideBits = () => bits.forEach((b) => (b.visible = false));

  return function frame(t, beat, u) {
    if (beat.shot === 'wide') { dig(t, 1.0, HZ(0)); kit.light([0, 0, -1]); kit.shot({ pos: [5.4, 1.9, 5.0], look: [0.0, 0.75, -0.9], fov: 44 }, { pos: [4.7, 1.7, 4.4], look: [0.0, 0.75, -0.8], fov: 44 }, u); }
    else if (beat.shot === 'close') {
      if (u < 0.46) { dig(t, 1.0, HZ(0)); kit.light([0, 0, 0], 8); kit.shot({ pos: [1.9, 0.62, 1.5], look: [0.1, 0.4, 0], fov: 34 }, { pos: [1.75, 0.58, 1.35], look: [0.1, 0.4, 0], fov: 34 }, u / 0.46); }
      else { const k = (u - 0.46) / 0.54, z = -2 * kit.ease(k); hideBits(); me.place(-0.78, z, Math.PI).walk(t * 9); kit.light([0, 0, z], 9); kit.shot({ pos: [4.3, 1.2, z + 2.0], look: [-0.5, 0.85, z - 0.5], fov: 36 }, null, 0); }
    }
    else if (beat.shot === 'top') { const z = -4 - 3.6 * u; hideBits(); me.place(-0.78, z, Math.PI).walk(t * 9); kit.light([0, 0, -5], 12); kit.shot({ pos: [0.4, 22, -4.4], look: [0.2, 0, -5.2], fov: 38 }, { pos: [0.4, 19.5, -4.4], look: [0.2, 0, -5.2], fov: 38 }, u, [0, 0, -1]); }
    else if (beat.shot === 'medium') { dig(t, 1.7, HZ(4)); kit.light([0, 0, -8], 8); kit.shot({ pos: [4.3, 1.5, -5.2], look: [-0.25, 0.85, -8], fov: 36 }, { pos: [3.8, 1.4, -5.5], look: [-0.25, 0.85, -8], fov: 36 }, u); }
    else { hideBits(); me.place(-0.78, -11.2, 0).pose({ armL: [0.05, 0.1], armR: [0.35, 0.5], legL: [0.06, 0], legR: [-0.06, 0], lean: 0.2 + 0.02 * Math.sin(t * 2.2), nod: 0.35 }); kit.light([0, 0, -8], 12); kit.shot({ pos: [-2.9, 3.4, -16.4], look: [0.1, 0.5, -7], fov: 44 }, { pos: [-2.5, 3.1, -15.6], look: [0.1, 0.5, -7], fov: 44 }, u); }
  };
}

export const icons = {
  // a desk and a laptop in front of the figure (the three "proof" beats)
  desk(env) {
    const { U, FLOOR, glow, line, F, ink } = env, y = F.handL[1] + 16 * U, x0 = F.handL[0] - 30 * U, x1 = x0 + 250 * U;
    glow(ink, 7 * U, 14 * U, () => { line([[x0, y], [x1, y]]); line([[x0 + 22 * U, y], [x0 + 22 * U, FLOOR]]); line([[x1 - 22 * U, y], [x1 - 22 * U, FLOOR]]);
      line([[x0 + 40 * U, y - 8 * U], [x0 + 130 * U, y - 8 * U]]); line([[x0 + 130 * U, y - 8 * U], [x0 + 165 * U, y - 90 * U]]); });
  },
  // the Act 1 object as line art: six dents on the floor line. States: walk, stay, water, done.
  row(env) {
    const { ctx, W, FLOOR, glow, line, fig, POSES, t, u, ink, state, beat, ease } = env, U = env.U * 1.55; // drawn 1.55x so it reads on a phone
    const xs = Array.from({ length: 6 }, (_, i) => W * (0.12 + 0.152 * i)), pick = 3, s = 1.12;
    if (beat.type === 'name') glow(ink, 3 * U, 12 * U, () => line([[W * 0.06, FLOOR], [W * 0.94, FLOOR]]));
    const deep = state === 'stay' ? 16 + 150 * ease(u) : state === 'water' || state === 'done' ? 166 : 16;
    xs.forEach((x, i) => {
      const d = (i === pick ? deep : state === 'done' ? 0 : 16) * U, w = 26 * U;
      if (d > 0) { ctx.fillStyle = '#050506'; ctx.fillRect(x - w, FLOOR - 4 * U, w * 2, 8 * U); glow(ink, 4 * U, 10 * U, () => line([[x - w, FLOOR], [x - w, FLOOR + d], [x + w, FLOOR + d], [x + w, FLOOR]])); }
      if (state !== 'done' || i === pick) glow(ink, 4 * U, 8 * U, () => { ctx.beginPath(); ctx.arc(x + w + 22 * U, FLOOR, (i === pick ? 14 + deep * 0.1 : 13) * U, Math.PI, 0); ctx.stroke(); });
    });
    const shovel = (F, dir) => glow(ink, 5 * U, 8 * U, () => { const h = F.handR; line([[h[0] - 16 * U * dir, h[1] - 34 * U], [h[0] + 22 * U * dir, h[1] + 48 * U]]); });
    if (state === 'walk') { const span = xs[5] - xs[0], p = (t * 0.28) % 2, k = p < 1 ? p : 2 - p, x = xs[0] + span * k - 46 * U, dir = p < 1 ? 1 : -1; const F = fig(x, POSES.walk(t), { s, dir, color: ink }); shovel(F, dir); }
    else if (state === 'stay') { const F = fig(xs[pick] - 62 * U, POSES.dig(t), { s, color: ink }); shovel(F, 1); }
    else if (state === 'water') { fig(xs[pick] - 78 * U, POSES.cheer(t), { s, color: ink });
      // the spray: short glowing arcs rising out of the well
      const x = xs[pick], k = ease(u * 2.5); glow(ink, 5 * U, 16 * U, () => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.17, h = (170 + 40 * Math.sin(t * 9 + i)) * U * k; ctx.beginPath(); ctx.moveTo(x + (i - 3) * 5 * U, FLOOR - 6 * U); ctx.quadraticCurveTo(x + Math.cos(a) * h * 0.6, FLOOR - h, x + Math.cos(a) * h * 1.25, FLOOR - h * 0.55); ctx.stroke(); } }); }
    else if (state === 'done') { const x = xs[pick]; fig(x - 96 * U, POSES.stand(t), { s, color: ink });
      // a finished well: two posts, a roof and a bucket on a rope
      glow(ink, 5 * U, 12 * U, () => { line([[x - 30 * U, FLOOR], [x - 30 * U, FLOOR - 120 * U]]); line([[x + 30 * U, FLOOR], [x + 30 * U, FLOOR - 120 * U]]); line([[x - 52 * U, FLOOR - 112 * U], [x, FLOOR - 152 * U], [x + 52 * U, FLOOR - 112 * U]]); const by = FLOOR - 62 * U + 8 * U * Math.sin(t * 1.6); line([[x, FLOOR - 122 * U], [x, by]]); ctx.strokeRect(x - 11 * U, by, 22 * U, 20 * U); }); }
  }
};
