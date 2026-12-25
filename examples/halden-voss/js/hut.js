/* The stand-in patrol hut and the slope it stands on.
   To use the real building, replace buildHut() with a loaded glTF model and keep the site.
   Axes: x along the slope, y up, z downhill. The floor of the hut is y = 0. */
window.HV = window.HV || {};

HV.hut = function (THREE, kit) {
  const { C, V, Bag, fbm, ridged, smooth } = kit;

  /* ---------- the ground without snow ---------- */
  const softplus = (x, k) => (x / k > 30 ? x : k * Math.log1p(Math.exp(x / k)));
  function ground(x, z) {
    const down = softplus(z + 4.2, 0.9), up = softplus(-9.2 - z, 1.2), shelf = softplus(-4.2 - z, 0.6);
    let y = -2.62 - 0.42 * 330 * (1 - Math.exp(-down / 330)) + 0.05 * shelf + 0.5 * 170 * (1 - Math.exp(-up / 170));
    const r = Math.hypot(x, z), loose = smooth(6, 60, r);
    y += (fbm(x * 0.035 + 4, z * 0.035) - 0.5) * 15 * loose + (fbm(x * 0.3, z * 0.3, 3) - 0.5) * 0.7 * smooth(3, 12, r);
    // Valley sides and the range across the water
    const side = smooth(x < 0 ? 330 : 130, 900, Math.abs(x)), over = smooth(420, 1050, z), back = smooth(120, 700, -z);
    const m = Math.max(side * 0.85, over, back * 0.6);
    if (m > 0) y += m * (Math.pow(ridged(x * 0.00165 + 3.3, z * 0.00165 + 8.1), 1.15) * 600 - 50);
    return y;
  }
  /** How much of the measured depth lies at this spot: less under the floor, more where the roof lets go. */
  function drift(x, z) {
    const qx = Math.abs(x) - 2.4, qz = Math.abs(z) - 4.0;
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
    let d = 1 + (fbm(x * 0.12 + 9, z * 0.12, 3) - 0.5) * 0.35 * smooth(2, 9, Math.hypot(x, z));
    d *= 1 - 0.42 * smooth(0.5, -1.7, sd) * smooth(-4.4, -1.0, z);
    const along = smooth(5.2, 3.4, Math.abs(z));
    d += 0.34 * Math.exp(-Math.pow((Math.abs(x) - 4.1) / 0.85, 2)) * along;
    return d;
  }
  const surface = (x, z, depth) => ground(x, z) + depth * drift(x, z);

  /* ---------- the building ---------- */
  const A = (56 * Math.PI) / 180, T = Math.tan(A), cosA = Math.cos(A), sinA = Math.sin(A);
  const RIDGE = 5.3, INNER = RIDGE - 0.3 / cosA, WALL = 2.6, EAVE = 3.02, L = 4.2;   // L = half the length
  const outer = (x) => RIDGE - Math.abs(x) * T, lining = (x) => INNER - Math.abs(x) * T;
  const DOOR = 0.62, ZU = -2.8, ZD = 2.9;                                            // door centre, recessed end walls

  function buildHut(mat) {
    // Shade where the sky cannot reach, worked out once and stored in the corners of each piece
    const dim = (x, y, z) => {
      const ax = Math.abs(x);
      if (y < -0.05 && ax < 2.45 && Math.abs(z) < 4.3) return 0.52 + 0.1 * smooth(1.2, 2.45, ax);
      if (y > -0.05 && y < lining(x) + 0.03 && ax < 2.35) {
        const into = z < 0 ? smooth(-L, ZU, z) : smooth(L, ZD, z);
        return (1 - 0.26 * into) * (1 - 0.16 * smooth(2, 4.6, y));
      }
      return 1;
    };
    const warm = (x, y, z) => (0.62 + 0.42 * smooth(ZU, ZD, z)) * (0.86 + 0.22 * smooth(3.6, 0.4, y));
    const g = new THREE.Group(), out = new Bag(dim), room = new Bag(warm), plain = new Bag();
    const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1);

    for (const s of [1, -1]) {
      const slope = V(-s * cosA, sinA, 0), face = V(s * sinA, cosA, 0), across = s > 0 ? nZ : Z;
      // Roof: long boards running down the fall of the roof, every second one laid over its neighbours
      const len = EAVE / cosA, w = 0.21, n = Math.round((2 * L) / w);
      for (let i = 0; i < n; i++) {
        const z = -L + (i + 0.5) * w, lift = i % 2 ? 0.028 : 0;
        const c = V(s * EAVE / 2, outer(EAVE / 2), z).addScaledVector(face, -0.014 + lift);
        const cut = (i * 37) % 5 * 0.012;
        out.solid([[-0.125, -len / 2 - cut], [0.125, -len / 2 - cut], [0.125, len / 2], [-0.125, len / 2]], 0.028, across, slope, face, c, C.silver, { vary: 0.24 });
      }
      // Lining of the roof: one run of boards from porch, through the room, to the balcony
      const inLen = (INNER - 1.35) / sinA, k = Math.ceil(inLen / 0.19);
      for (let i = 0; i < k; i++) {
        const d = (i + 0.5) * 0.19, x = s * cosA * d, y = INNER - sinA * d;
        const at = V(x, y, 0).addScaledVector(face, 0.012);
        for (const [a, b, bag] of [[-L, ZU, out], [ZU, ZD, room], [ZD, L, out]]) {
          bag.solid([[-0.093, -0.012], [0.093, -0.012], [0.093, 0.012], [-0.093, 0.012]], b - a, s > 0 ? slope : slope.clone().negate(), face.clone().negate(), Z, V(at.x, at.y, (a + b) / 2), C.honey, { grain: 'z', vary: 0.12 });
        }
      }
      // Side wall: upright boards, with one low window
      const wn = Math.round((2 * L) / 0.17), top = outer(WALL) - 0.02;
      for (let i = 0; i < wn; i++) {
        const z = -L + (i + 0.5) * (2 * L) / wn, x = s * (WALL + (i % 2 ? 0.022 : 0));
        const win = z > 0.05 && z < 2.45, put = (a, b) => out.box(x, (a + b) / 2, z, 0.026, b - a, 0.2, C.silver, { vary: 0.24 });
        if (win) { put(-0.55, 0.5); put(1.16, top); } else put(-0.55, top);
      }
      room.box(s * 2.29, 0.25, (ZU + ZD) / 2, 0.02, 0.5, ZD - ZU, C.honey); room.box(s * 2.29, 1.25, (ZU + ZD) / 2, 0.02, 0.2, ZD - ZU, C.honey);
      room.box(s * 2.29, 0.83, -1.38, 0.02, 0.66, 2.84, C.honey); room.box(s * 2.29, 0.83, 2.68, 0.02, 0.66, 0.44, C.honey);
      for (const [a, b] of [[-L, ZU], [ZD, L]]) for (let i = 0; i < 7; i++) out.box(s * 2.3, 0.1 + i * 0.19, (a + b) / 2, 0.024, 0.18, b - a, C.honey);
      // Window lining
      for (const y of [0.5, 1.16]) out.box(s * 2.47, y, 1.25, 0.36, 0.035, 2.46, C.honey);
      for (const z of [0.03, 2.47]) out.box(s * 2.47, 0.83, z, 0.36, 0.66, 0.035, C.honey);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 0.64), mat.glass); pane.position.set(s * 2.5, 0.83, 1.25); pane.rotation.y = Math.PI / 2; g.add(pane);
      // Roof edge at both ends, and the eaves
      for (const e of [-1, 1]) {
        const a = V(0, RIDGE - 0.15 / cosA, e * L), b = V(s * EAVE, outer(EAVE) - 0.15 / cosA, e * L);
        out.beam(a, b, 0.05, 0.31, C.silver, face, { bevel: 0.006 });
      }
      out.beam(V(s * (EAVE - 0.13), outer(EAVE) - 0.13, -L), V(s * (EAVE - 0.13), outer(EAVE) - 0.13, L), 0.05, 0.24, C.silver, face, { bevel: 0.006 });
      out.solid([[-0.21, -0.012], [0.21, -0.012], [0.21, 0.012], [-0.21, 0.012]], 2 * L, X, Y, Z, V(s * (EAVE - 0.24), outer(EAVE) - 0.17, 0), C.honey, { grain: 'z' });
      // Edge beam under the floor
      out.beam(V(s * 2.36, -0.42, -L), V(s * 2.36, -0.42, L), 0.2, 0.44, C.honeyDeep);
    }
    out.box(0, RIDGE + 0.03, 0, 0.26, 0.05, 2 * L + 0.04, C.silver);

    // Frames: one bent shape repeated, seen inside and in both porches
    for (const z of [-4.02, ZU + 0.17, -1.38, 0.03, 1.47, ZD, 4.02]) {
      const bag = z > ZU && z < ZD ? room : out, col = C.honeyDeep;
      for (const s of [1, -1]) {
        const knee = V(s * 2.17, 1.2, z), head = V(0, INNER - 0.2, z);
        bag.beam(V(s * 2.17, 0, z), knee, 0.12, 0.22, col, X); bag.beam(knee, head, 0.12, 0.22, col, V(s * sinA, cosA, 0));
      }
      bag.beam(V(-1.05, 2.95, z), V(1.05, 2.95, z), 0.09, 0.2, col);
      out.beam(V(-2.5, -0.4, z), V(2.5, -0.4, z), 0.14, 0.3, C.honeyDeep);
    }
    // Floor and its underside, with a dark layer between so no daylight shows through the joints
    out.box(0, -0.12, (ZU + ZD) / 2, 4.6, 0.05, ZD - ZU, C.tar);
    const fn = 26;
    for (let i = 0; i < fn; i++) {
      const x = -2.55 + (i + 0.5) * (5.1 / fn);
      out.box(x, -0.03, (-L + ZU) / 2, 0.185, 0.05, ZU + L, C.honeyDeep); out.box(x, -0.03, (ZD + L) / 2, 0.185, 0.05, L - ZD, C.honeyDeep);
      room.box(x, -0.025, (ZU + ZD) / 2, 0.1955, 0.05, ZD - ZU, C.honeyDeep); out.box(x, -0.2, 0, 0.19, 0.03, 2 * L, C.honey);
    }

    // End walls, set back from the weather
    const endWall = (z, holes, bag, t) => {
      const w = 0.155, n = Math.ceil(2.3 / w);
      for (let i = -n; i < n; i++) {
        const a = Math.max(-2.3, i * w) + 0.003, b = Math.min(2.3, (i + 1) * w) - 0.003; if (b <= a) continue;
        const mid = (a + b) / 2, ya = lining(a), yb = lining(b), hole = holes.find((h) => mid > h[0] && mid < h[1]);
        const piece = (y0, y1a, y1b) => bag.solid([[a, y0], [b, y0], [b, y1b], [a, y1a]], t, X, Y, Z, V(0, 0, z + (i % 2 ? 0.008 : 0)), C.honey, { vary: 0.16 });
        if (!hole) piece(0, ya, yb); else { if (hole[2] > 0) piece(0, hole[2], hole[2]); piece(hole[3], ya, yb); }
      }
    };
    const holes = [[DOOR - 0.47, DOOR + 0.47, 0, 2.06], [-1.42, -0.92, 0.9, 2.06]];
    endWall(ZU - 0.05, holes, out, 0.03); endWall(ZU + 0.05, holes, room, 0.03);
    // Door frame, and the door standing open
    for (const x of [DOOR - 0.49, DOOR + 0.49]) out.box(x, 1.03, ZU, 0.05, 2.06, 0.2, C.honeyDeep);
    out.box(DOOR, 2.08, ZU, 1.03, 0.05, 0.2, C.honeyDeep);
    const swing = 1.78, hinge = V(DOOR + 0.46, 0, ZU - 0.1), dx = V(-Math.cos(swing), 0, -Math.sin(swing)), dz = dx.clone().cross(Y);
    for (let i = 0; i < 6; i++) out.solid([[i * 0.15 + 0.002, 0.02], [i * 0.15 + 0.148, 0.02], [i * 0.15 + 0.148, 2.03], [i * 0.15 + 0.002, 2.03]], 0.05, dx, Y, dz, hinge, C.honeyDeep, { vary: 0.1 });
    const grip = hinge.clone().addScaledVector(dx, 0.8);
    for (const s of [0.05, -0.05]) plain.rod(grip.clone().addScaledVector(dz, s).add(V(0, 0.85, 0)), grip.clone().addScaledVector(dz, s).add(V(0, 1.25, 0)), 0.014, C.steel);
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.16), mat.glass); slit.position.set(-1.17, 1.48, ZU); g.add(slit);
    for (const x of [-1.43, -0.91]) out.box(x, 1.48, ZU, 0.05, 1.24, 0.22, C.honeyDeep);
    for (const y of [0.88, 2.08]) out.box(-1.17, y, ZU, 0.57, 0.05, 0.22, C.honeyDeep);

    // The window end: glass from floor to ridge between the frames
    const y1 = lining(2.28) - 0.02, gable = new THREE.Shape([[-2.28, 0], [2.28, 0], [2.28, y1], [0, INNER - 0.05], [-2.28, y1]].map((p) => new THREE.Vector2(...p)));
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(gable), mat.glass); glass.position.z = ZD + 0.02; g.add(glass);
    for (const x of [-0.78, 0.78]) out.beam(V(x, 0, ZD), V(x, lining(x) - 0.1, ZD), 0.08, 0.16, C.honeyDeep, X);
    out.beam(V(-2.1, 2.12, ZD), V(2.1, 2.12, ZD), 0.13, 0.08, C.honeyDeep);
    // Balcony rail
    out.beam(V(-2.2, 1.02, 4.08), V(2.2, 1.02, 4.08), 0.09, 0.05, C.honeyDeep);
    for (const x of [-1.08, 0, 1.08]) out.beam(V(x, 0, 4.08), V(x, 1.0, 4.08), 0.045, 0.045, C.honeyDeep, X);
    for (const y of [0.2, 0.4, 0.6, 0.8]) plain.rod(V(-2.2, y, 4.08), V(2.2, y, 4.08), 0.006, C.steel, 5);

    // Legs: six feet, each spreading to two points of the floor
    for (const z of [-2.8, 0, 2.8]) {
      const feet = [];
      for (const s of [1, -1]) {
        const y = ground(s * 1.75, z);
        out.solid([[-0.3, -0.5], [0.3, -0.5], [0.24, 0.28], [-0.24, 0.28]], 0.52, X, Y, Z, V(s * 1.75, y, z), C.concrete, { vary: 0.05 });
        plain.box(s * 1.75, y + 0.34, z, 0.2, 0.14, 0.26, C.steel);
        const foot = V(s * 1.75, y + 0.38, z); feet.push(foot);
        for (const e of [-1.38, 1.38]) out.beam(foot, V(s * 2.36, -0.62, z + e), 0.17, 0.2, C.honeyDeep, X);
      }
      if (ground(0, z) < -3.6) for (const [a, s] of [[feet[0], -1], [feet[1], 1]]) plain.rod(a, V(s * 2.3, -0.62, z), 0.012, C.steel, 6);
    }

    // Steps up to the door: twelve of them in July
    const rise = 2.62 / 12, going = 0.27, z0 = -L - 0.02;
    for (let i = 1; i < 12; i++) out.box(DOOR, -i * rise - 0.025, z0 - (i - 0.5) * going, 1.05, 0.05, 0.25, C.honeyDeep);
    for (const s of [-1, 1]) {
      out.beam(V(DOOR + s * 0.56, -0.12, z0), V(DOOR + s * 0.56, -12 * rise - 0.1, z0 - 12 * going), 0.06, 0.26, C.honeyDeep);
      const p = V(DOOR + s * 0.56, 0.95, z0 - 0.1), q = V(DOOR + s * 0.56, -11 * rise + 0.95, z0 - 11 * going);
      out.beam(p, q, 0.05, 0.06, C.honeyDeep);
      for (const t of [0, 0.5, 1]) out.beam(p.clone().lerp(q, t).add(V(0, -1, 0)), p.clone().lerp(q, t), 0.05, 0.05, C.honeyDeep, X);
    }

    // Inside: benches along the light, a table, a stove
    for (const s of [1, -1]) {
      room.box(s * 1.86, 0.44, 1.05, 0.46, 0.05, 3.3, C.honeyDeep);
      for (const z of [-0.45, 1.05, 2.55]) room.box(s * 1.86, 0.21, z, 0.4, 0.42, 0.06, C.honeyDeep);
    }
    room.box(0, 0.74, 1.35, 0.78, 0.05, 1.7, C.honey);
    for (const z of [0.7, 2.0]) room.box(0, 0.36, z, 0.5, 0.72, 0.07, C.honeyDeep);
    plain.box(-1.62, 0.5, -1.75, 0.52, 0.72, 0.46, C.tar); plain.box(-1.62, 0.07, -1.75, 0.8, 0.05, 0.8, C.steel);
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.26), new THREE.MeshBasicMaterial({ color: '#ff9a3d' })); fire.position.set(-1.355, 0.55, -1.75); fire.rotation.y = Math.PI / 2; g.add(fire);
    plain.rod(V(-1.62, 0.8, -1.75), V(-1.62, 6.15, -1.75), 0.075, C.steel, 12); plain.rod(V(-1.62, 6.2, -1.75), V(-1.62, 6.26, -1.75), 0.15, C.steel, 12);
    plain.rod(V(0, 2.9, 1.35), V(0, 2.32, 1.35), 0.006, C.steel, 5);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mat.lamp); lamp.position.set(0, 2.24, 1.35); g.add(lamp);
    room.box(1.3, 1.75, ZU + 0.11, 0.9, 0.09, 0.03, C.honeyDeep);
    for (const x of [1.0, 1.2, 1.4, 1.6]) room.rod(V(x, 1.75, ZU + 0.12), V(x, 1.79, ZU + 0.24), 0.012, C.honeyDeep, 6);

    // Two pairs of skis leaning by the door
    for (const [x, c] of [[-0.42, C.red], [-0.31, C.red], [-1.72, C.steel], [-1.61, C.steel]]) {
      plain.beam(V(x, 0.02, ZU - 0.42), V(x, 1.62, ZU - 0.14), 0.085, 0.014, c, Z); plain.beam(V(x, 1.62, ZU - 0.14), V(x, 1.78, ZU - 0.17), 0.07, 0.012, c, Z);
    }
    g.add(out.mesh(mat.timber), room.mesh(mat.room, { cast: false }), plain.mesh(mat.plain));
    return g;
  }

  /* ---------- the slope ---------- */
  function buildSite(mat, depth, { trees = 120 } = {}) {
    const g = new THREE.Group();
    const near = kit.rings(0.01, 120, 112, 168, 1.9, ground, drift);
    const bare = Float32Array.from(near.attributes.position.array), dr = near.attributes.drift.array;
    const slope = new THREE.Mesh(near, kit.land(depth, { shade: new THREE.Vector4(0, 0, 2.6, 4.2), tracks: true })); slope.receiveShadow = true; slope.castShadow = false;
    const farY = (x, z) => ground(x, z) - 9 * smooth(125, 90, Math.hypot(x, z));
    const far = new THREE.Mesh(kit.rings(88, 1750, 74, 176, 1.7, farY), kit.land(depth, { near: false }));

    const plain = new Bag(), poles = new Bag();
    // The stake: a band every 20 cm, up to 3.6 m
    const sx = 3.6, sz = -6.6, sy = ground(sx, sz);
    for (let i = 0; i < 18; i++) plain.rod(V(sx, sy + i * 0.2, sz), V(sx, sy + (i + 1) * 0.2, sz), 0.05, i % 2 ? C.white : C.red, 12);
    // Marker poles down the edge of the run
    for (let i = 0; i < 9; i++) {
      const z = -20 + i * 9, x = 17.5 + Math.sin(i * 0.9) * 1.2 + i * 0.6, y = ground(x, z);
      poles.rod(V(x, y, z), V(x, y + 4.2, z), 0.035, C.steel, 7); poles.rod(V(x, y + 4.2, z), V(x, y + 4.75, z), 0.036, C.red, 7);
    }
    // The lake at the bottom, seen from the window
    const lake = new THREE.Mesh(new THREE.CircleGeometry(520, 40), new THREE.MeshStandardMaterial({ color: '#7e9bb4', roughness: 0.95 }));
    lake.rotation.x = -Math.PI / 2; lake.position.set(0, -101, 470); g.add(lake);
    const spots = [];
    for (let i = 0; spots.length < trees && i < 9000; i++) {
      const a = kit.rnd() * Math.PI * 2, r = 34 + Math.pow(kit.rnd(), 0.8) * 250, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z < (x < 0 ? 2 : 16) - Math.abs(x) * 0.08) continue;                                   // the hut stands at the tree line
      if (x > 4 && x < 34 + z * 0.12) continue;                                    // the run stays open
      if (Math.abs(x) < 10 + z * 0.16) continue;                                   // and so does the view
      if (fbm(x * 0.02 + 50, z * 0.02) < 0.47) continue;
      const y = r < 100 ? ground(x, z) : Math.min(ground(x, z), farY(x, z)) - 0.3;
      if (y < -99) continue;
      spots.push([x, y, z, 5 + kit.rnd() * 7 + smooth(30, 160, z) * 3]);
    }
    const wood = kit.spruces(spots, depth);
    g.add(slope, far, plain.mesh(mat.plain), poles.mesh(mat.plain, { cast: false }), wood);

    function setDepth(m) {
      depth.value = m;
      const p = near.attributes.position.array;
      for (let i = 0; i < dr.length; i++) p[i * 3 + 1] = bare[i * 3 + 1] + m * dr[i];
      near.attributes.position.needsUpdate = true; near.computeVertexNormals();
    }
    return { group: g, setDepth };
  }

  return { ground, drift, surface, buildHut, buildSite, DOOR, ZU };
};
