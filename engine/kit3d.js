// metaphor-reel, Act 1: a small bright toy world in three.js. Everything is built from primitives in code.
// A story builds its own scene with these helpers (see templates/starter/story.js).
export function makeKit(T, W, H, opts = {}) {
  const SS = opts.ss ?? 1.5; // supersample: draw bigger, scale down when compositing (on top of the canvas MSAA)
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * SS); canvas.height = Math.round(H * SS);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(canvas.width, canvas.height, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1.12;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, W / H, 0.1, 500);

  // sky: a vertical gradient, no haze
  const sk = document.createElement('canvas'); sk.width = 4; sk.height = 512;
  const sx = sk.getContext('2d'), g = sx.createLinearGradient(0, 0, 0, 512);
  for (const [p, c] of opts.sky ?? [[0, '#2f86e0'], [0.55, '#8cc6f4'], [1, '#e6f3fb']]) g.addColorStop(p, c);
  sx.fillStyle = g; sx.fillRect(0, 0, 4, 512);
  const skyTex = new T.CanvasTexture(sk); skyTex.colorSpace = T.SRGBColorSpace; scene.background = skyTex;

  scene.add(new T.HemisphereLight(0xdcecff, 0xa79a7c, 1.15));
  const fill = new T.DirectionalLight(0xfff6ea, opts.fill ?? 0.7); scene.add(fill, fill.target); // a soft light from the camera's side, no shadows
  const sun = new T.DirectionalLight(0xfff1da, 2.7);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // the sun follows a focus point so shadows stay sharp wherever the shot is
  function light(focus = [0, 0, 0], span = 14) {
    sun.target.position.set(...focus); sun.position.set(focus[0] - 7, focus[1] + 12, focus[2] + 8);
    const c = sun.shadow.camera; c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 0.5; c.far = 60; c.updateProjectionMatrix();
  }
  light();

  let kitMood = null;
  const mats = new Map();
  const mat = (color, rough = 0.82, metal = 0) => { const k = color + '/' + rough + '/' + metal; if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); return mats.get(k); };
  const grains = new Map();
  function grain(color, rep = 10, amp = 0.07) {
    const k = color + rep; if (grains.has(k)) return grains.get(k);
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), base = new T.Color(color), hex = (v) => '#' + base.clone().offsetHSL(0, 0, v).getHexString();
    x.fillStyle = hex(0); x.fillRect(0, 0, 512, 512); let sd = 11; const R = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 260; i++) { const px = R() * 512, py = R() * 512, pr = 10 + R() * 46, v = (R() - 0.5) * 2 * amp * 0.6; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const gg = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, pr); gg.addColorStop(0, hex(v) + '90'); gg.addColorStop(1, hex(v) + '00'); x.fillStyle = gg; x.fillRect(px + ox - pr, py + oy - pr, pr * 2, pr * 2); } }
    for (let i = 0; i < 5200; i++) { x.fillStyle = hex((R() - 0.5) * 2 * amp); x.globalAlpha = 0.5; x.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1.5 + R() * 4); } x.globalAlpha = 1;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(rep, rep); tex.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.92 }); grains.set(k, m); return m;
  }
  const mesh = (geo, color, parent = scene, o = {}) => { const m = new T.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color, o.rough, o.metal) : color); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; parent.add(m); return m; };
  const at = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
  const box = (w, h, d, color, parent, o) => mesh(new T.BoxGeometry(w, h, d), color, parent, o);
  const cyl = (r, h, color, parent, o = {}) => mesh(new T.CylinderGeometry(o.rTop ?? r, r, h, o.seg ?? 28), color, parent, o);
  const ball = (r, color, parent, o) => mesh(new T.SphereGeometry(r, 28, 20), color, parent, o);
  const cap = (r, len, color, parent, o) => mesh(new T.CapsuleGeometry(r, len, 8, 20), color, parent, o);
  const cone = (r, h, color, parent, o = {}) => mesh(new T.ConeGeometry(r, h, o.seg ?? 24), color, parent, o);
  const group = (parent = scene, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); parent.add(q); return q; };

  function ground(color = '#74c365', size = 240) { const m = mesh(new T.PlaneGeometry(size, size), grain(color, size / 5), scene, { cast: false }); m.rotation.x = -Math.PI / 2; return m; }
  function patch(w, d, color, x = 0, z = 0, y = 0.012) { const m = mesh(new T.PlaneGeometry(w, d), grain(color, 1), scene, { cast: false }); { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4); } m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; }
  function tree(x, z, s = 1, leaf = '#3fa34d') {
    const q = group(scene, x, 0, z); q.scale.setScalar(s);
    at(cyl(0.16, 1.3, '#8a5a3b', q), 0, 0.65, 0);
    at(ball(0.95, leaf, q), 0, 2.0, 0); at(ball(0.7, leaf, q), 0.55, 2.55, 0.1); at(ball(0.62, leaf, q), -0.5, 2.5, -0.2);
    return q;
  }
  function house(x, z, o = {}) {
    const q = group(scene, x, 0, z); q.rotation.y = o.yaw ?? 0; q.scale.setScalar(o.s ?? 1);
    at(box(3.2, 2.4, 2.8, o.wall ?? '#f2e6cf', q), 0, 1.2, 0);
    const roof = mesh(new T.CylinderGeometry(0.02, 2.35, 1.5, 4), o.roof ?? '#c2523c', q); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.92); roof.position.y = 3.15;
    at(box(0.7, 1.3, 0.08, o.door ?? '#7a4a2f', q), 0, 0.65, 1.42);
    for (const sxx of [-1, 1]) at(box(0.62, 0.62, 0.08, '#9fd3f0', q, { rough: 0.3 }), sxx * 0.95, 1.5, 1.42);
    return q;
  }
  function hill(x, z, r, color = '#63b257') { const m = ball(r, grain(color, 5), scene, { cast: false }); m.scale.set(1, 0.42, 1); m.position.set(x, -r * 0.12, z); return m; }
  function cloud(x, y, z, s = 1) { const q = group(scene, x, y, z); q.scale.setScalar(s); const c = new T.MeshBasicMaterial({ color: 0xffffff }); for (const [a, b, d, r] of [[0, 0, 0, 1.4], [1.5, 0.2, 0, 1.1], [-1.4, 0.1, 0.2, 1.0], [0.4, 0.6, -0.2, 1.0]]) { const m = new T.Mesh(new T.SphereGeometry(r, 20, 14), c); m.position.set(a, b, d); m.scale.y = 0.62; q.add(m); } return q; }

  // (kitMood: see setMood below)
  // A chunky original toy person, about 1.75 units tall, facing +z. Joints: hips, spine, head, arms (shoulder, elbow), legs (hip, knee).
  function person(o = {}) {
    const root = group(scene); const top = o.top ?? '#2f6fed', pants = o.pants ?? '#3a4350', skin = o.skin ?? '#e9b995';
    const hips = group(root, 0, 0.9, 0), spine = group(hips);
    const torso = at(cap(0.2, 0.4, top, spine), 0, 0.4, 0); torso.scale.set(1.18, 1, 0.82);
    const head = group(spine, 0, 0.9, 0);
    ball(0.175, skin, head); const hair = mesh(new T.SphereGeometry(0.185, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), o.hair ?? '#4a3326', head); hair.rotation.x = -0.25;
    const eyes = [], brows = [];
    for (const s of [-1, 1]) { const e = group(head, s * 0.062, 0.012, 0.158); const w = ball(0.034, '#fbfaf6', e, { cast: false, rough: 0.35 }); w.scale.set(0.85, 1, 0.4); const p = ball(0.021, '#1d1d24', e, { cast: false, rough: 0.2 }); p.position.set(0, -0.002, 0.011); p.scale.z = 0.6; const g = ball(0.006, '#ffffff', e, { cast: false, rough: 0.2 }); g.position.set(0.008, 0.009, 0.022); eyes.push(e);
      const bw = at(cap(0.008, 0.05, o.hair ?? '#4a3326', head, { cast: false }), s * 0.062, 0.062, 0.166); bw.rotation.set(0, 0, Math.PI / 2); brows.push(bw); }
    const mouthMat = new T.MeshStandardMaterial({ color: '#7a3b36', roughness: 0.6 }), lips = {};
    const smile = new T.Mesh(new T.TorusGeometry(0.04, 0.0085, 8, 18, Math.PI), mouthMat); smile.position.set(0, -0.052, 0.166); smile.rotation.z = Math.PI; smile.rotation.x = -0.25; head.add(smile); lips.smile = smile;
    const frown = new T.Mesh(new T.TorusGeometry(0.036, 0.0085, 8, 18, Math.PI), mouthMat); frown.position.set(0, -0.09, 0.158); frown.rotation.x = 0.25; head.add(frown); lips.frown = frown;
    const flat = new T.Mesh(new T.CapsuleGeometry(0.008, 0.05, 6, 10), mouthMat); flat.position.set(0, -0.066, 0.166); flat.rotation.z = Math.PI / 2; head.add(flat); lips.flat = flat;
    const open = new T.Mesh(new T.SphereGeometry(0.02, 16, 12), new T.MeshStandardMaterial({ color: '#4a1f1d', roughness: 0.7 })); open.scale.set(1, 1.15, 0.35); open.position.set(0, -0.066, 0.162); head.add(open); lips.open = open;
    const MOODS = { calm: ['smile', 0, 0, 0.6], happy: ['smile', 0.012, 0.06, 1.05], strain: ['flat', -0.008, 0.38, 1], tired: ['frown', 0.004, -0.3, 0.75], sad: ['frown', 0.012, -0.42, 1], wow: ['open', 0.028, 0, 1] };
    let shownMood = null; const face = (m) => { const v = MOODS[m] ?? MOODS.calm; if (shownMood === m) return; shownMood = m; for (const [k, L] of Object.entries(lips)) L.visible = k === v[0]; lips.smile.scale.setScalar(v[0] === 'smile' ? v[3] : 1); brows.forEach((b, i) => { b.position.y = 0.062 + v[1]; b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * v[2]; }); eyes.forEach((e) => { e.scale.y = m === 'tired' ? 0.6 : 1; }); };
    face('calm');
    const limb = (side, isArm) => {
      const a = group(isArm ? spine : hips, side * (isArm ? 0.29 : 0.115), isArm ? 0.62 : 0, 0);
      const r1 = isArm ? 0.075 : 0.098, l1 = isArm ? 0.2 : 0.26, r2 = isArm ? 0.068 : 0.088, l2 = isArm ? 0.2 : 0.26, c = isArm ? top : pants;
      at(cap(r1, l1, c, a), 0, -(l1 / 2 + r1 * 0.6), 0);
      const b = group(a, 0, -(l1 + r1 * 1.4), 0);
      at(cap(r2, l2, c, b), 0, -(l2 / 2 + r2 * 0.6), 0);
      const end = group(b, 0, -(l2 + r2 * 1.5), 0);
      if (isArm) ball(0.078, skin, end); else at(box(0.15, 0.1, 0.3, o.shoe ?? '#f5f5f2', end), 0, -0.02, 0.07);
      return { a, b, end };
    };
    const armL = limb(-1, true), armR = limb(1, true), legL = limb(-1, false), legR = limb(1, false);
    const api = {
      root, hips, spine, head, armL, armR, legL, legR,
      place(x, z, yaw = 0) { root.position.set(x, 0, z); root.rotation.y = yaw; return api; },
      // angles in radians: arms/legs [swing forward, bend]; lean tips the spine forward
      pose(p = {}) {
        const set = (L, v, bendSign) => { L.a.rotation.set(-(v?.[0] ?? 0), 0, v?.[2] ?? 0); L.b.rotation.x = bendSign * (v?.[1] ?? 0); };
        set(armL, p.armL, -1); set(armR, p.armR, -1); set(legL, p.legL, 1); set(legR, p.legR, 1);
        face(p.mood ?? api.mood ?? kitMood ?? 'calm'); spine.rotation.x = p.lean ?? 0; head.rotation.set(p.nod ?? 0, p.look ?? 0, 0); hips.position.y = 0.9 - (p.drop ?? 0);
        return api;
      },
      walk(phase, amt = 1) { const s = Math.sin(phase) * 0.55 * amt, c = Math.cos(phase); return api.pose({ legL: [s, Math.max(0, -c) * 0.7 * amt], legR: [-s, Math.max(0, c) * 0.7 * amt], armL: [-s * 0.8, 0.35], armR: [s * 0.8, 0.35], lean: 0.06, drop: Math.abs(Math.sin(phase)) * -0.02 }); }
    };
    return api.pose();
  }

  const lerp = (a, b, u) => a + (b - a) * u, ease = (u) => u * u * (3 - 2 * u);
  // the runtime sets the feeling of the beat: strain while the picture hurts, tired on the pivot; a pose can set its own mood
  // one camera move per shot: from -> to with a smooth ease. pos/look are [x,y,z].
  function shot(from, to, u, up) {
    const e = ease(Math.min(1, Math.max(0, u))), t = to ?? from;
    camera.up.set(...(up ?? [0, 1, 0]));
    camera.position.set(lerp(from.pos[0], t.pos[0], e), lerp(from.pos[1], t.pos[1], e), lerp(from.pos[2], t.pos[2], e));
    camera.fov = lerp(from.fov ?? 40, t.fov ?? from.fov ?? 40, e); camera.updateProjectionMatrix();
    const lx = lerp(from.look[0], t.look[0], e), ly = lerp(from.look[1], t.look[1], e), lz = lerp(from.look[2], t.look[2], e); camera.lookAt(lx, ly, lz);
    fill.target.position.set(lx, ly, lz); fill.position.set(lerp(camera.position.x, lx, 0.2), camera.position.y + 1.5, lerp(camera.position.z, lz, 0.2));
  }
  const render = () => renderer.render(scene, camera);
  return { T, canvas, renderer, scene, camera, sun, light, mat, mesh, at, box, cyl, ball, cap, cone, group, ground, patch, tree, house, hill, cloud, person, shot, render, lerp, ease, grain, setMood: (m) => { kitMood = m; } };
}
