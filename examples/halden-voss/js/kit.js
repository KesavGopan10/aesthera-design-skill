/* Halden Voss: shared parts for every 3D picture on the site.
   Plain script on purpose, so the page also opens by double-clicking index.html.
   Everything is drawn in code: no model files, no picture textures. Units are metres. */
window.HV = window.HV || {};

HV.kit = function (THREE) {
  /* ---------- colours, matched to css/tokens.css ---------- */
  const C = {
    silver: '#a8a49c', honey: '#e4b27b', honeyDeep: '#cd995f', tar: '#2d2723', steel: '#2a2e33',
    concrete: '#9b9a96', red: '#b3261a', white: '#f2f2ee', sky: '#9fbfdd', haze: '#dbe6ef', zenith: '#6f9ac4',
  };

  /* ---------- repeatable noise ---------- */
  const hash = (x, y) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, n = 4) => {
    let s = 0, a = 0.5, t = 0;
    for (let i = 0; i < n; i++) { s += a * noise(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.4; }
    return s / t;
  };
  const ridged = (x, y, n = 6) => {
    let s = 0, a = 0.5, w = 1, t = 0;
    for (let i = 0; i < n; i++) {
      let r = 1 - Math.abs(noise(x, y) * 2 - 1); r *= r * w; w = Math.min(1, Math.max(0, r * 1.7));
      s += r * a; t += a; a *= 0.5; x = x * 2.07 + 31.7; y = y * 2.07 + 11.3;
    }
    return s / t;
  };
  let seed = 7;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- a bag of timber: many pieces, one draw call ---------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  class Bag {
    constructor(shade = null) { this.p = []; this.n = []; this.u = []; this.c = []; this.shade = shade; }
    /** Pushes a flat convex polygon out into a solid. poly is [[x, y], ...] anticlockwise. grain runs along 'y' or 'z'. */
    solid(poly, depth, X, Y, Z, at, color, { grain = 'y', vary = 0.13 } = {}) {
      const m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(at);
      const nm = new THREE.Matrix3().setFromMatrix4(m);
      const col = new THREE.Color(color).multiplyScalar(1 - vary / 2 + rnd() * vary);
      const ou = rnd() * 7, ov = rnd() * 7, h = depth / 2, v = new THREE.Vector3(), n = new THREE.Vector3();
      const put = (x, y, z, nx, ny, nz, uu, vv, k = 1) => {
        v.set(x, y, z).applyMatrix4(m); n.set(nx, ny, nz).applyMatrix3(nm).normalize();
        this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z);
        this.u.push(uu * 2 + ou, vv * 0.42 + ov); if (this.shade) k *= this.shade(v.x, v.y, v.z);
        this.c.push(col.r * k, col.g * k, col.b * k);
      };
      const face = (z, s) => {
        for (let i = 1; i < poly.length - 1; i++) {
          const tri = s > 0 ? [poly[0], poly[i], poly[i + 1]] : [poly[0], poly[i + 1], poly[i]];
          for (const [x, y] of tri) put(x, y, z, 0, 0, s, x, y, grain === 'z' ? 0.78 : 1);
        }
      };
      face(h, 1); face(-h, -1);
      let run = 0;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = dy / len, ny = -dx / len;
        const uv = grain === 'z'
          ? [[run, -h], [run + len, -h], [run + len, h], [run, h]]
          : [[-h, a[1]], [-h, b[1]], [h, b[1]], [h, a[1]]];
        const q = [[a[0], a[1], -h], [b[0], b[1], -h], [b[0], b[1], h], [a[0], a[1], h]];
        for (const k of [0, 1, 2, 0, 2, 3]) put(q[k][0], q[k][1], q[k][2], nx, ny, 0, uv[k][0], uv[k][1]);
        run += len;
      }
      return this;
    }
    /** An upright or lying box, its grain along its longest side. */
    box(x, y, z, w, h, d, color, o) {
      const at = V(x, y, z);
      const r = (a, b) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];
      if (d >= w && d >= h) return this.solid(r(w, h), d, V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), at, color, { grain: 'z', ...o });
      if (h >= w) return this.solid(r(w, h), d, V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), at, color, o);
      return this.solid(r(d, h), w, V(0, 0, -1), V(0, 1, 0), V(1, 0, 0), at, color, { grain: 'z', ...o });
    }
    /** A squared timber from a to b with its corners planed off. */
    beam(a, b, w, h, color, up = V(0, 1, 0), o = {}) {
      const Z = b.clone().sub(a), len = Z.length(); Z.normalize();
      if (Math.abs(Z.dot(up)) > 0.98) up = V(1, 0, 0);
      const X = up.clone().cross(Z).normalize(), Y = Z.clone().cross(X).normalize();
      const c = o.bevel ?? Math.min(w, h) * 0.09, x = w / 2, y = h / 2;
      const poly = [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]];
      return this.solid(poly, len, X, Y, Z, a.clone().add(b).multiplyScalar(0.5), color, { grain: 'z', vary: 0.08, ...o });
    }
    rod(a, b, r, color, sides = 8) {
      const Z = b.clone().sub(a), len = Z.length(); Z.normalize();
      const up = Math.abs(Z.y) > 0.98 ? V(1, 0, 0) : V(0, 1, 0);
      const X = up.clone().cross(Z).normalize(), Y = Z.clone().cross(X).normalize(), poly = [];
      for (let i = 0; i < sides; i++) { const t = (i / sides) * Math.PI * 2; poly.push([Math.cos(t) * r, Math.sin(t) * r]); }
      return this.solid(poly, len, X, Y, Z, a.clone().add(b).multiplyScalar(0.5), color, { grain: 'z', vary: 0 });
    }
    mesh(material, { cast = true, receive = true } = {}) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      return mesh;
    }
  }

  /* ---------- timber surface ---------- */
  function grain() {
    const w = 256, h = 512, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), im = cx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const wander = (noise(3.1, y * 0.012) - 0.5) * 7;
      for (let x = 0; x < w; x++) {
        const q = x + wander;
        const rings = 0.5 + 0.5 * Math.sin(q * 0.8 + noise(q * 0.035, y * 0.006) * 20);
        const fine = noise(q * 0.9, y * 0.03), patch = noise(q * 0.04 + 60, y * 0.012);
        const g = 255 * (0.80 + 0.055 * rings + 0.07 * fine + 0.075 * patch);
        const i = (y * w + x) * 4;
        im.data[i] = g; im.data[i + 1] = g * 0.992; im.data[i + 2] = g * 0.98; im.data[i + 3] = 255;
      }
    }
    cx.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function materials() {
    const map = grain();
    return {
      timber: new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.5, vertexColors: true, roughness: 0.86 }),
      // Rooms get little sky light, so they are lit mostly by their own warm wood.
      room: new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.8, envMapIntensity: 0.55, emissive: '#e8a860', emissiveMap: map, emissiveIntensity: 0.17 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }),
      glass: new THREE.MeshStandardMaterial({ color: '#0f1a22', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.11, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }),
      lamp: new THREE.MeshBasicMaterial({ color: '#ffd9a0' }),
    };
  }

  /* ---------- sky, which is also the soft light ---------- */
  function sky(sun) {
    return new THREE.Mesh(
      new THREE.SphereGeometry(1900, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
        uniforms: {
          low: { value: new THREE.Color(C.haze) }, mid: { value: new THREE.Color(C.sky) }, top: { value: new THREE.Color(C.zenith) },
          warm: { value: new THREE.Color('#fff0d8') }, sun: { value: sun.clone().normalize() },
        },
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 d; uniform vec3 low, mid, top, warm, sun;
          void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0);
            vec3 c = mix(low, mid, smoothstep(0.0, 0.34, h)); c = mix(c, top, smoothstep(0.3, 0.95, h));
            float s = max(dot(n, sun), 0.0); c = mix(c, warm, 0.55 * pow(s, 9.0) + 0.45 * pow(s, 160.0));
            c = mix(c, vec3(0.80, 0.86, 0.93), smoothstep(0.0, -0.25, n.y));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
  }

  /* ---------- snow over ground, decided per pixel ---------- */
  const NOISE = `
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;

  /** near: detailed ground with drift factor per vertex. far: mountains with a snow line. */
  function land(depth, { near = true, shade = null, tracks = false } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: near ? 0.82 : 0.95 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDepth = depth;
      s.uniforms.uBox = { value: shade ?? new THREE.Vector4(0, 0, 0, 0) };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n attribute float drift; varying float vDrift; varying vec3 vW; varying vec3 vN;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vDrift = drift; vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n varying float vDrift; varying vec3 vW; varying vec3 vN; uniform float uDepth; uniform vec4 uBox; float gSnow; ${NOISE}`)
        .replace('#include <color_fragment>', near ? `#include <color_fragment>
          float big = vn(vW.xz * 0.55), mid = vn(vW.xz * 2.3), fine = vn(vW.xz * 11.0);
          float thick = uDepth * vDrift;
          gSnow = smoothstep(0.0, 0.10, thick - 0.42 * big * big - 0.05 * mid);
          float stone = smoothstep(0.60, 0.70, vn(vW.xz * 0.75 + 41.0) * 0.7 + mid * 0.3);
          vec3 grass = mix(vec3(0.175, 0.165, 0.062), vec3(0.33, 0.265, 0.105), big * 0.6 + fine * 0.4);
          vec3 rock = mix(vec3(0.27, 0.255, 0.23), vec3(0.45, 0.425, 0.38), fine);
          vec3 soil = mix(grass, rock, stone);
          diffuseColor.rgb = mix(soil * (0.75 + 0.4 * fine), vec3(0.86, 0.905, 0.955) * (0.965 + 0.05 * vn(vW.xz * 0.16)), gSnow);
          ${tracks ? `
          float cx = 9.2 + 2.1 * sin(vW.z * 0.42) + vW.z * 0.10;
          float slopeFix = 1.0 / sqrt(1.0 + pow(2.1 * 0.42 * cos(vW.z * 0.42) + 0.10, 2.0));
          float off = (vW.x - cx) * slopeFix, wpx = fwidth(off) + 0.012;
          float cut = (1.0 - smoothstep(0.05, 0.05 + wpx, abs(off - 0.16))) + (1.0 - smoothstep(0.05, 0.05 + wpx, abs(off + 0.16)));
          diffuseColor.rgb *= 1.0 - vec3(0.24, 0.17, 0.10) * cut * gSnow * smoothstep(-13.0, -9.0, vW.z) * (1.0 - smoothstep(45.0, 90.0, vW.z));` : ''}
          if (uBox.z > 0.0) {
            vec2 q = abs(vW.xz - vec2(0.0, uBox.x)) - uBox.zw;
            float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
            float gap = clamp(1.0 - (-0.6 - vW.y) / 6.5, 0.25, 1.0);
            diffuseColor.rgb *= 1.0 - 0.62 * gap * (1.0 - smoothstep(-1.6, 1.5, sd));
          }` : `#include <color_fragment>
          float n1 = vn(vW.xz * 0.018), n2 = vn(vW.xz * 0.07), n3 = vn(vW.xz * 0.25);
          float line = mix(330.0, -260.0, smoothstep(0.0, 1.5, uDepth));
          float n4 = vn(vW.xz * 0.9 + vW.y * 0.3);
          float steep = smoothstep(0.72, 0.50, vN.y + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.18 + (n4 - 0.5) * 0.14);
          gSnow = smoothstep(line - 60.0, line + 60.0, vW.y + (n1 - 0.5) * 160.0) * (1.0 - 0.88 * steep);
          vec3 rockF = mix(vec3(0.13, 0.145, 0.17), vec3(0.25, 0.25, 0.26), n3);
          vec3 low = mix(vec3(0.075, 0.095, 0.05), vec3(0.17, 0.16, 0.08), n2);
          vec3 bare = mix(low, rockF, smoothstep(30.0, 190.0, vW.y + n1 * 90.0));
          bare = mix(bare, rockF, steep);
          diffuseColor.rgb = mix(bare, vec3(0.90, 0.93, 0.97), gSnow);`)
        .replace('#include <normal_fragment_maps>', near ? `#include <normal_fragment_maps>
          { float e = 0.05; vec2 w = vW.xz; vec2 wind = vec2(w.x * 0.9 + w.y * 0.35, w.y * 2.6 - w.x * 0.9);
            #define HF(p) (0.055 * vn((p) * 1.1) + 0.016 * vn((p) * 4.3))
            float h0 = HF(wind), hx = HF(wind + vec2(0.9, -0.9) * e), hz = HF(wind + vec2(0.35, 2.6) * e);
            float fade = 1.0 / (1.0 + 0.004 * dot(vViewPosition, vViewPosition));
            vec3 bump = vec3(-(hx - h0) / e, 0.0, -(hz - h0) / e) * fade * mix(3.2, 1.15, gSnow);
            normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz); }` : '#include <normal_fragment_maps>');
    };
    m.customProgramCacheKey = () => `land-${near}-${tracks}`;
    return m;
  }

  /* ---------- spruces ---------- */
  function spruces(spots, depth) {
    const p = [], n = [], c = [], up = [];
    const dark = new THREE.Color('#1d2b22'), mid = new THREE.Color('#33463a');
    const tiers = 8, sides = 9;
    for (let t = 0; t < tiers; t++) {
      const k = t / tiers, y0 = 0.09 + k * 0.80, r = 0.205 * Math.pow(1 - k, 0.85) + 0.012, y1 = y0 + 0.22 * (1 - k * 0.45);
      const rim = [];
      for (let i = 0; i < sides * 2; i++) {
        const a = (i / (sides * 2)) * Math.PI * 2 + t * 0.7, j = (i % 2 ? 0.56 : 1) * (0.86 + 0.28 * hash(i, t * 13));
        rim.push([Math.cos(a) * r * j, y0 - (i % 2 ? 0 : 0.035), Math.sin(a) * r * j]);
      }
      for (let i = 0; i < rim.length; i++) {
        const a = rim[i], b = rim[(i + 1) % rim.length], top = [0, y1, 0];
        const e1 = V(b[0] - top[0], b[1] - top[1], b[2] - top[2]), e2 = V(a[0] - top[0], a[1] - top[1], a[2] - top[2]);
        const nn = e1.cross(e2).normalize(); if (nn.y < 0) nn.negate();
        for (const [q, u] of [[top, 1], [b, 0], [a, 0]]) {
          p.push(...q); n.push(nn.x, nn.y, nn.z); const col = u ? mid : dark; c.push(col.r, col.g, col.b); up.push(u);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('load', new THREE.Float32BufferAttribute(up, 1));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDepth = depth;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float load; varying float vLoad;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLoad = load;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vLoad; uniform float uDepth;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.91, 0.95), smoothstep(0.62, 0.30, 1.0 - vLoad) * smoothstep(0.2, 1.6, uDepth) * 0.92);`);
    };
    const mesh = new THREE.InstancedMesh(g, m, spots.length), q = new THREE.Object3D();
    spots.forEach(([x, y, z, h], i) => {
      q.position.set(x, y, z); q.rotation.set((rnd() - 0.5) * 0.05, rnd() * 6.3, (rnd() - 0.5) * 0.05);
      q.scale.set(h * (0.85 + rnd() * 0.3), h, h * (0.85 + rnd() * 0.3)); q.updateMatrix(); mesh.setMatrixAt(i, q.matrix);
    });
    mesh.castShadow = true; mesh.receiveShadow = false;
    return mesh;
  }

  /** Grid in rings: fine by the building, coarse far away. */
  function rings(inner, outer, nr, na, power, height, drift) {
    const p = new Float32Array((nr + 1) * na * 3), d = new Float32Array((nr + 1) * na), ix = [];
    for (let i = 0; i <= nr; i++) {
      const r = inner + (outer - inner) * Math.pow(i / nr, power);
      for (let j = 0; j < na; j++) {
        const a = (j / na) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, k = i * na + j;
        p[k * 3] = x; p[k * 3 + 1] = height(x, z); p[k * 3 + 2] = z; d[k] = drift ? drift(x, z) : 1;
        if (i < nr) { const b = i * na + ((j + 1) % na), c = k + na, e = b + na; ix.push(k, b, c, b, e, c); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('drift', new THREE.BufferAttribute(d, 1));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  }

  function dispose(scene) {
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat().filter(Boolean)) { m.map?.dispose(); m.dispose(); }
    });
  }

  return { C, V, Bag, noise, fbm, ridged, rnd, smooth, lerp, materials, sky, land, spruces, rings, dispose };
};
