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
  const sun = new T.DirectionalLight(0xfff1da, 2.7);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // the sun follows a focus point so shadows stay sharp wherever the shot is
  function light(focus = [0, 0, 0], span = 14) {
    sun.target.position.set(...focus); sun.position.set(focus[0] - 7, focus[1] + 12, focus[2] + 8);
    const c = sun.shadow.camera; c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 0.5; c.far = 60; c.updateProjectionMatrix();
  }
  light();

  const mats = new Map();
  const mat = (color, rough = 0.82, metal = 0) => { const k = color + '/' + rough + '/' + metal; if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); return mats.get(k); };
  const mesh = (geo, color, parent = scene, o = {}) => { const m = new T.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color, o.rough, o.metal) : color); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; parent.add(m); return m; };
  const at = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
  const box = (w, h, d, color, parent, o) => mesh(new T.BoxGeometry(w, h, d), color, parent, o);
  const cyl = (r, h, color, parent, o = {}) => mesh(new T.CylinderGeometry(o.rTop ?? r, r, h, o.seg ?? 28), color, parent, o);
  const ball = (r, color, parent, o) => mesh(new T.SphereGeometry(r, 28, 20), color, parent, o);
  const cap = (r, len, color, parent, o) => mesh(new T.CapsuleGeometry(r, len, 8, 20), color, parent, o);
  const cone = (r, h, color, parent, o = {}) => mesh(new T.ConeGeometry(r, h, o.seg ?? 24), color, parent, o);
  const group = (parent = scene, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); parent.add(q); return q; };

  function ground(color = '#74c365', size = 240) { const m = mesh(new T.PlaneGeometry(size, size), color, scene, { cast: false }); m.rotation.x = -Math.PI / 2; return m; }
  function patch(w, d, color, x = 0, z = 0, y = 0.012) { const m = mesh(new T.PlaneGeometry(w, d), color, scene, { cast: false }); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; }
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
  function hill(x, z, r, color = '#63b257') { const m = ball(r, color, scene, { cast: false }); m.scale.set(1, 0.42, 1); m.position.set(x, -r * 0.12, z); return m; }
  function cloud(x, y, z, s = 1) { const q = group(scene, x, y, z); q.scale.setScalar(s); const c = new T.MeshBasicMaterial({ color: 0xffffff }); for (const [a, b, d, r] of [[0, 0, 0, 1.4], [1.5, 0.2, 0, 1.1], [-1.4, 0.1, 0.2, 1.0], [0.4, 0.6, -0.2, 1.0]]) { const m = new T.Mesh(new T.SphereGeometry(r, 20, 14), c); m.position.set(a, b, d); m.scale.y = 0.62; q.add(m); } return q; }

  // A chunky original toy person, about 1.75 units tall, facing +z. Joints: hips, spine, head, arms (shoulder, elbow), legs (hip, knee).
  function person(o = {}) {
    const root = group(scene); const top = o.top ?? '#2f6fed', pants = o.pants ?? '#3a4350', skin = o.skin ?? '#e9b995';
    const hips = group(root, 0, 0.9, 0), spine = group(hips);
    const torso = at(cap(0.2, 0.4, top, spine), 0, 0.4, 0); torso.scale.set(1.18, 1, 0.82);
    const head = group(spine, 0, 0.9, 0);
    ball(0.175, skin, head); const hair = mesh(new T.SphereGeometry(0.185, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), o.hair ?? '#4a3326', head); hair.rotation.x = -0.25;
    for (const s of [-1, 1]) at(ball(0.022, '#1d1d24', head, { cast: false, rough: 0.3 }), s * 0.062, 0.01, 0.165);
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
        spine.rotation.x = p.lean ?? 0; head.rotation.set(p.nod ?? 0, p.look ?? 0, 0); hips.position.y = 0.9 - (p.drop ?? 0);
        return api;
      },
      walk(phase, amt = 1) { const s = Math.sin(phase) * 0.55 * amt, c = Math.cos(phase); return api.pose({ legL: [s, Math.max(0, -c) * 0.7 * amt], legR: [-s, Math.max(0, c) * 0.7 * amt], armL: [-s * 0.8, 0.35], armR: [s * 0.8, 0.35], lean: 0.06, drop: Math.abs(Math.sin(phase)) * -0.02 }); }
    };
    return api.pose();
  }

  const lerp = (a, b, u) => a + (b - a) * u, ease = (u) => u * u * (3 - 2 * u);
  // one camera move per shot: from -> to with a smooth ease. pos/look are [x,y,z].
  function shot(from, to, u, up) {
    const e = ease(Math.min(1, Math.max(0, u))), t = to ?? from;
    camera.up.set(...(up ?? [0, 1, 0]));
    camera.position.set(lerp(from.pos[0], t.pos[0], e), lerp(from.pos[1], t.pos[1], e), lerp(from.pos[2], t.pos[2], e));
    camera.fov = lerp(from.fov ?? 40, t.fov ?? from.fov ?? 40, e); camera.updateProjectionMatrix();
    camera.lookAt(lerp(from.look[0], t.look[0], e), lerp(from.look[1], t.look[1], e), lerp(from.look[2], t.look[2], e));
  }
  const render = () => renderer.render(scene, camera);
  return { T, canvas, renderer, scene, camera, sun, light, mat, mesh, at, box, cyl, ball, cap, cone, group, ground, patch, tree, house, hill, cloud, person, shot, render, lerp, ease };
}
