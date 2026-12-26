/* nature.js — 木・杉・草・空を、葉の絵（切り抜き）と雲の質感で描き直す。
   ・広葉樹と植え込み：葉のかたまりの絵を貼った小さな板を球の表面に重ねる（冬は小枝と霧氷）。風でゆれる
   ・杉：枝の段まで描いた立ち姿の絵を、軸のまわりに5枚
   ・路肩の草：低い草むら。秋はススキの穂
   ・空：ノイズの雲（太陽の側が明るい積雲）。季節と天気で量が変わる
   ・道ばたの縁石・側溝のふた
   renderer.js / visuals.js / landscape.js の材質を、読み込み後に差しかえる。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype;
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, repeat) {
    const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t;
  }
  const GT = { value: 0 };
  const GW = { value: new THREE.Vector4(0, 0, 0, 0) };      // 風（庄内町の清川だし・地吹雪）：吹いていく向き x・z、なびく量、ふるえ（events-view の wind-view.js が決める）

  // ---------------------------------------------------------------- 葉のかたまり（2×2 の4種）
  function grey(v, a) { v = Math.max(0, Math.min(255, Math.round(v))); return 'rgba(' + v + ',' + v + ',' + Math.round(v * 0.93) + ',' + (a == null ? 1 : a) + ')'; }
  function leafAtlas() {
    const S = 256, c = canvas(S * 2, S * 2), g = c.getContext('2d');
    for (let q = 0; q < 4; q++) {
      const r = rng(901 + q * 37), ox = (q % 2) * S + S / 2, oy = Math.floor(q / 2) * S + S / 2, ph = r() * 6.28;
      const edge = function (a) { return 0.80 + 0.12 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 7 + ph * 2.3); };
      const R = S * 0.47;
      g.save(); g.beginPath(); g.rect(ox - S / 2 + 2, oy - S / 2 + 2, S - 4, S - 4); g.clip();
      // 奥の暗い葉 → 手前の明るい葉
      const lumps = []; for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.62; lumps.push([Math.cos(a) * d, Math.sin(a) * d, 0.24 + r() * 0.16]); }
      lumps.sort(function (a, b) { return a[1] - b[1]; });
      const leaf = function (x, y, sz, v) {
        g.save(); g.translate(ox + x * R, oy + y * R); g.rotate(r() * 6.28); g.fillStyle = grey(v);
        g.beginPath(); g.moveTo(-sz, 0); g.quadraticCurveTo(0, -sz * 0.62, sz, 0); g.quadraticCurveTo(0, sz * 0.62, -sz, 0); g.fill(); g.restore();
      };
      for (let i = 0; i < 700; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * edge(a) * 0.96; leaf(Math.cos(a) * d, Math.sin(a) * d, 5 + r() * 5, 104 + r() * 48); }
      lumps.forEach(function (l) {
        for (let i = 0; i < 95; i++) {
          const a = r() * 6.28, d = Math.sqrt(r()) * l[2], x = l[0] + Math.cos(a) * d, y = l[1] + Math.sin(a) * d * 0.85, k = (l[1] - y) / l[2];      // かたまりの上側ほど明るい
          if (Math.hypot(x, y) > edge(Math.atan2(y, x))) continue;
          leaf(x, y, 4 + r() * 5, 150 + k * 62 + (r() - 0.5) * 56);
        }
      });
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = edge(a) * (0.94 + r() * 0.16); leaf(Math.cos(a) * d, Math.sin(a) * d, 3 + r() * 4, 150 + r() * 70); }                       // 縁にこぼれる葉
      g.restore();
    }
    return tex(c, true);
  }
  // 冬の小枝（先のほうに雪・霧氷）
  function twigAtlas() {
    const S = 256, c = canvas(S * 2, S * 2), g = c.getContext('2d');
    for (let q = 0; q < 4; q++) {
      const r = rng(333 + q * 19), ox = (q % 2) * S + S / 2, oy = Math.floor(q / 2) * S + S / 2;
      g.save(); g.beginPath(); g.rect(ox - S / 2 + 1, oy - S / 2 + 1, S - 2, S - 2); g.clip(); g.lineCap = 'round';
      const br = function (x, y, a, len, w) {
        if (w < 0.7 || len < 5) return;
        const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
        g.strokeStyle = w > 2.2 ? 'rgb(104,92,84)' : 'rgb(140,128,120)'; g.lineWidth = w + 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(250,252,255,0.95)'; g.lineWidth = Math.max(0.9, w * 0.5); g.beginPath(); g.moveTo(x, y - w * 0.42); g.lineTo(x1, y1 - w * 0.42); g.stroke();
        const n = 2 + (r() < 0.45 ? 1 : 0); for (let i = 0; i < n; i++) br(x1, y1, a + (r() - 0.5) * 1.35, len * (0.66 + r() * 0.2), w * 0.66);
      };
      for (let i = 0; i < 7; i++) br(ox + (r() - 0.5) * 30, oy + (r() - 0.5) * 30, i / 7 * 6.28 + r() * 0.5, 34 + r() * 12, 4.4);
      g.restore();
    }
    return tex(c, true);
  }
  function crownGeo(cards, size, core) {
    const pos = [], nor = [], uv = [], col = [], r = rng(77), v = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
    const push = function (p, u, w, k) { pos.push(p.x, p.y, p.z); n.set(p.x, p.y + 0.35, p.z).normalize(); nor.push(n.x, n.y, n.z); uv.push(u, w); const a = (0.66 + 0.40 * Math.max(0, Math.min(1, p.y * 0.6 + 0.55))) * k; col.push(a, a, a); };
    if (core) {                                                                            // 芯：向こうが透けないように、暗い葉で埋める
      const ig = new THREE.IcosahedronGeometry(core, 1), ip = ig.attributes.position;
      for (let i = 0; i < ip.count; i++) { v.fromBufferAttribute(ip, i); v.y *= 0.9; push(v, 0.25 + v.x * 0.13, 0.75 + v.y * 0.13, 0.78); }
    }
    for (let i = 0; i < cards; i++) {
      const y = 1 - (i + 0.5) / cards * 1.62, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y));
      v.set(Math.cos(a) * q, y, Math.sin(a) * q);
      const nn = v.clone().add(new THREE.Vector3((r() - 0.5) * 0.9, (r() - 0.5) * 0.7, (r() - 0.5) * 0.9)).normalize();
      t1.crossVectors(Math.abs(nn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up, nn).normalize(); t2.crossVectors(nn, t1);
      const ro = r() * 0.9 - 0.45, c = Math.cos(ro), s = Math.sin(ro), h = size * (0.86 + r() * 0.3), ctr = v.clone().multiplyScalar(0.60);
      const ax = t1.clone().multiplyScalar(c).addScaledVector(t2, s), ay = t2.clone().multiplyScalar(c).addScaledVector(t1, -s);
      const tile = i % 4, u0 = (tile % 2) * 0.5 + 0.006, v0 = tile < 2 ? 0.506 : 0.006, d = 0.488;
      const C = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(function (k) { return { p: ctr.clone().addScaledVector(ax, k[0] * h).addScaledVector(ay, k[1] * h), u: u0 + k[2] * d, w: v0 + k[3] * d }; });
      [0, 1, 2, 0, 2, 3].forEach(function (k) { push(C[k].p, C[k].u, C[k].w, 1); });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere(); return g;
  }

  // ---------------------------------------------------------------- 杉（立ち姿の絵 2種）
  function cedarAtlas() {
    const W = 256, H = 512, c = canvas(W * 2, H), g = c.getContext('2d');
    for (let q = 0; q < 2; q++) {
      const r = rng(55 + q * 13), cx = q * W + W / 2;
      g.save(); g.beginPath(); g.rect(q * W + 2, 0, W - 4, H); g.clip();
      g.fillStyle = grey(70); g.beginPath(); g.moveTo(cx - 2, 10); g.lineTo(cx + 2, 10); g.lineTo(cx + 8, H); g.lineTo(cx - 8, H); g.fill();
      const prof = function (t) { return (0.05 + 0.95 * Math.pow(t, 0.78)) * (t > 0.86 ? 1 - (t - 0.86) * 1.6 : 1); };
      for (let lv = 0; lv < 46; lv++) {
        const t = lv / 45, y = 14 + t * (H - 60), hw = W * 0.46 * prof(t) * (0.82 + r() * 0.3), n = 2 + Math.floor(t * 6);
        for (let i = 0; i < n; i++) {
          const f = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * (0.86 + r() * 0.2), bx = cx + f * hw, sz = 11 + t * 19, m = 26;
          for (let j = 0; j < m; j++) {
            const a = (r() - 0.5) * 2.3, l = sz * (0.4 + r() * 0.8), x0 = bx + (r() - 0.5) * sz * 0.9, y0 = y + (r() - 0.5) * sz * 0.35, k = j / m;
            g.strokeStyle = grey(98 + k * 112 + (r() - 0.5) * 40 + (1 - Math.abs(f)) * -16); g.lineWidth = 2 + r() * 1.8; g.lineCap = 'round';
            g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.sin(a) * l * 0.6, y0 + l * 0.18, x0 + Math.sin(a) * l, y0 + Math.cos(a) * l * 0.62); g.stroke();
          }
        }
      }
      g.restore();
    }
    return tex(c, true);
  }
  function cedarCards() {
    const pos = [], nor = [], uv = [], col = [], N = 5, y0 = -0.10, y1 = 1.02;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI, dx = Math.cos(a), dz = Math.sin(a), q = i % 2, u0 = q * 0.5 + 0.004, u1 = q * 0.5 + 0.496;
      const V = function (sx, y, u, w) { pos.push(dx * sx * 1.12, y, dz * sx * 1.12); const nx = dx * sx * 0.8, nz = dz * sx * 0.8, l = Math.hypot(nx, 0.62, nz); nor.push(nx / l, 0.62 / l, nz / l); uv.push(u, w); const k = 0.62 + 0.42 * Math.max(0, y); col.push(k, k, k); };
      V(-1, y0, u0, 0); V(1, y0, u1, 0); V(1, y1, u1, 1); V(-1, y0, u0, 0); V(1, y1, u1, 1); V(-1, y1, u0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere(); return g;
  }
  // 幹と、樹冠の中へ広がる枝（y：0＝根元、1＝樹冠の下端あたり）
  function trunkGeo() {
    const gs = [], main = new THREE.CylinderGeometry(0.11, 0.24, 1.25, 6, 1, true); main.translate(0, 0.625, 0); gs.push(main);
    for (let i = 0; i < 5; i++) {
      const b = new THREE.CylinderGeometry(0.03, 0.08, 0.62, 4, 1, true); b.translate(0, 0.31, 0); b.scale(1, 1, 1);
      const p = b.attributes.position, a = i * 1.257 + 0.4, y0 = 0.78 + (i % 3) * 0.12;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); p.setXYZ(k, x + Math.cos(a) * y * 1.5, y0 + y * 0.85, z + Math.sin(a) * y * 1.5); }
      b.computeVertexNormals(); gs.push(b);
    }
    let n = 0; const pos = [], nor = [], idx = [];
    gs.forEach(function (g) { const p = g.attributes.position, m = g.attributes.normal, ix = g.index.array; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(m.getX(i), m.getY(i), m.getZ(i)); } for (let i = 0; i < ix.length; i++) idx.push(ix[i] + n); n += p.count; g.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }
  // 葉の材質：裏面も同じ向きの陰影、遠くで葉が痩せないように切り抜きの境目をゆるめる、風
  function foliageMat(map, opt) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, vertexColors: true, map: map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92, metalness: 0 }, opt || {}));
    m.envMapIntensity = 0.45;
    const sway = opt && opt.userData ? opt.userData.sway : 0.03;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.gTime = GT; sh.uniforms.gWind = GW;
      sh.vertexShader = 'uniform float gTime; uniform vec4 gWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n { float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23; float w = ' + sway.toFixed(3) + '; transformed.x += (sin(gTime * 1.7 + ph + position.y * 2.0) + 0.5 * sin(gTime * 3.9 + ph * 2.0 + position.z * 4.0)) * w * (position.y + 1.0); transformed.z += cos(gTime * 1.3 + ph + position.x * 3.0) * w * 0.7 * (position.y + 1.0); vec3 gv = vec3(gWind.x, 0.0, gWind.y); float gk = (position.y + 0.3) * (gWind.z * 2.6 + gWind.w * sin(gTime * 7.0 + ph * 3.0)) / max(0.01, length(instanceMatrix[0].xyz)); transformed.x += dot(instanceMatrix[0].xyz, gv) * gk; transformed.z += dot(instanceMatrix[2].xyz, gv) * gk; }\n#endif');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
        .replace('#include <alphatest_fragment>', '{ vec2 tx = vUv * 512.0; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))) + 1e-6)); diffuseColor.rgb /= mix(1.0, clamp(diffuseColor.a, 0.4, 1.0), 0.75); diffuseColor.a *= 1.0 + lod * 0.18; }\n#include <alphatest_fragment>');
    };
    m.customProgramCacheKey = function () { return 'foliage' + sway; };
    return m;
  }

  // ---------------------------------------------------------------- 路肩の草とススキ
  function tuftTex() {
    const c = canvas(256, 128), g = c.getContext('2d'), r = rng(12);
    for (let i = 0; i < 190; i++) {                                                         // 低く広がる草
      const x0 = 128 + (r() - 0.5) * 226, e = 1 - Math.pow(Math.abs(x0 - 128) / 122, 2), h = (22 + r() * 74) * (0.35 + 0.65 * Math.max(0, e)), lean = (r() - 0.5) * 34, w = 1.6 + r() * 2.2, k = r();
      const gr = g.createLinearGradient(0, 128, 0, 128 - h); gr.addColorStop(0, grey(96 + k * 40)); gr.addColorStop(1, grey(178 + k * 77)); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x0 - w, 129); g.quadraticCurveTo(x0 + lean * 0.25, 128 - h * 0.6, x0 + lean, 128 - h); g.quadraticCurveTo(x0 + lean * 0.25 + w * 0.6, 128 - h * 0.55, x0 + w, 129); g.fill();
    }
    return tex(c, true);
  }
  function susukiTex() {
    const c = canvas(128, 256), g = c.getContext('2d'), r = rng(31);
    for (let i = 0; i < 60; i++) { const x0 = 64 + (r() - 0.5) * 34, l = (r() - 0.5) * 104, h = 60 + r() * 100; g.strokeStyle = 'rgb(' + (128 + r() * 50 | 0) + ',' + (124 + r() * 46 | 0) + ',' + (66 + r() * 30 | 0) + ')'; g.lineWidth = 1.4 + r() * 1.6; g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x0 + l * 0.2, 256 - h * 0.9, x0 + l, 256 - h * 0.72); g.stroke(); }
    for (let i = 0; i < 13; i++) {                                                           // 穂
      const x0 = 64 + (r() - 0.5) * 26, l = (r() - 0.35) * 62, h = 150 + r() * 78, tx = x0 + l, ty = 256 - h;
      g.strokeStyle = 'rgb(186,166,104)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x0 + l * 0.15, 256 - h * 0.7, tx, ty + 22); g.stroke();
      for (let j = 0; j < 34; j++) { const t = j / 34, px = tx + (r() - 0.5) * 6 + t * 5 * Math.sign(l || 1), py = ty + 26 - t * 30, a = (r() - 0.5) * 1.5 + (l > 0 ? 0.5 : -0.5); g.strokeStyle = 'rgba(' + (232 + r() * 23 | 0) + ',' + (222 + r() * 24 | 0) + ',' + (196 + r() * 30 | 0) + ',0.95)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a) * 13, py + 5 - Math.cos(a) * 9); g.stroke(); }
    }
    return tex(c, true);
  }
  function crossGeo(w, h, n) {
    const pos = [], uv = [], nor = [], col = [];
    for (let k = 0; k < n; k++) {
      const a = k * Math.PI / n, cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2;
      [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 0, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(function (p) { pos.push(cx * p[0], p[1] * h, cz * p[0]); uv.push(p[2], p[3]); nor.push(0, 1, 0); col.push(1, 1, 1); });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  const SIDEWALK = { city: 1, strip: 1, industrial: 1, suburb: 1, town: 1, onsen: 1, kanetown: 1 };
  const GRASS_COL = { spring: [0x7fae52, 0x8ab85a, 0x6f9f46, 0x97bd66], summer: [0x568a34, 0x629a3a, 0x4a7c2e, 0x74a044], autumn: [0x9a9a4a, 0x8a9444, 0xa89c52, 0x7f8c42] };
  let GA = null;
  function grassAssets() {
    if (GA) return GA;
    const sway = function (k) { return { userData: { sway: k }, alphaTest: 0.38 }; };
    GA = { tuft: crossGeo(1.5, 0.42, 3), tuftM: foliageMat(tuftTex(), sway(0.05)), susuki: crossGeo(1.1, 1.75, 3), susukiM: foliageMat(susukiTex(), sway(0.07)) };
    return GA;
  }
  function addGrass(self, group, k) {
    const CH = 100, s0 = k * CH;
    if (self.season === 'winter' || self.quality === 'light' || s0 < 0 || s0 > RT.TOTAL) return;
    const A = grassAssets(), r = rng(k * 131 + 7), cols = GRASS_COL[self.season] || GRASS_COL.autumn, tl = [], sl = [], fl = [], PL = !!(R13.flora && R13.floraData.plants && R13.floraData.plants.cells.susuki), tmp = {}, per = self.quality === 'high' ? 230 : 130;
    const nearS = []; RT.STATIONS.forEach(function (st) { nearS.push([st.s, 140]); }); RT.SIGNALS.forEach(function (sg) { nearS.push([sg.s, 30]); });
    const posts = R13.signplan ? R13.signplan.near(s0 - 60, s0 + 160) : [];
    for (let side = -1; side <= 1; side += 2) for (let i = 0; i < per; i++) {
      const s = s0 + r() * CH, land = RT.landAt(s, side), u = r(), u2 = r(), u3 = r(), u4 = r(), u5 = r();
      if (SIDEWALK[land] || RT.riverClear(s) || (RT.inShed && RT.inShed(s, 1)) || RT.inTunnel(s - 60) || RT.inTunnel(s + 60) || RT.turnAt(s) || s > RT.TOTAL - 26) continue;
      if (nearS.some(function (q) { return Math.abs(s - q[0]) < q[1]; })) continue;
      const o = 0.75 + Math.pow(u, 1.5) * 6.2, base = RT.edgeW(s, side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0), lat = side * (base + o);
      if (!RT.ownCell(Math.max(0, Math.min(RT.TOTAL - 1, s)), lat, 2.5) || (R13.crossroads && R13.crossroads.hit(s, lat, 0.5))) continue;
      RT.pointAt(s, lat, tmp);
      const y = tmp.y - 0.14;
      // ススキ：秋、ところどころ群れて
      const patchy = Math.sin(s * 0.021 + side) + Math.sin(s * 0.0077 + side * 2.1);
      if (self.season === 'autumn' && o > 2.4 && patchy > 0.55 && u2 < 0.5) {
        if (posts.length && R13.signplan.keepOut(posts, s, lat, 1.0, true, false)) continue;
        (PL ? fl : sl).push({ x: tmp.x, y: y, z: tmp.z, sc: 0.75 + u3 * 0.5, rot: u4 * 6.28, c: 0xf4e6cc, f: 0.36 + u5 * 0.16, h: 1.55 + u3 * 0.65, kind: 'susuki' }); continue;
      }
      tl.push({ x: tmp.x, y: y, z: tmp.z, sc: 0.7 + u3 * 0.7, rot: u4 * 6.28, c: cols[Math.floor(u5 * cols.length)], f: 0.8 + u2 * 0.35 });
    }
    if (fl.length) R13.flora.add(self, group, fl, {});
    [[tl, A.tuft, A.tuftM], [sl, A.susuki, A.susukiM]].forEach(function (q) {
      if (!q[0].length) return;
      const im = new THREE.InstancedMesh(q[1], q[2], q[0].length), d = new THREE.Object3D(), c = new THREE.Color();
      q[0].forEach(function (o, i) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sc, o.sc, o.sc); d.updateMatrix(); im.setMatrixAt(i, d.matrix); c.setHex(o.c).multiplyScalar(o.f); im.setColorAt(i, c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.userData.sharedGeo = true; im.receiveShadow = true; group.add(im);
    });
  }
  R13.nature = { addGrass: addGrass, time: GT, wind: GW };

  // ---------------------------------------------------------------- 縁石と側溝のふた
  function kerbTex() {
    const c = canvas(64, 128), g = c.getContext('2d'), r = rng(8), img = g.createImageData(64, 128);
    for (let i = 0; i < 64 * 128; i++) { const n = (r() - 0.5) * 26; img.data[i * 4] = 176 + n; img.data[i * 4 + 1] = 175 + n; img.data[i * 4 + 2] = 168 + n; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(60,58,54,0.75)'; [0, 64].forEach(function (y) { g.fillRect(0, y, 64, 2); });
    g.fillStyle = 'rgba(40,40,38,0.8)'; [30, 94].forEach(function (y) { g.fillRect(22, y, 20, 5); });                       // ふたの手掛けの穴
    g.fillStyle = 'rgba(90,86,76,0.35)'; for (let i = 0; i < 26; i++) g.fillRect(r() * 64, r() * 128, 2 + r() * 9, 1 + r() * 3);
    g.fillStyle = 'rgba(60,58,54,0.5)'; g.fillRect(0, 0, 2, 128); g.fillRect(61, 0, 3, 128);
    return tex(c, true, true);
  }

  // ---------------------------------------------------------------- 材質と形の差しかえ
  const origMaterials = P._materials;
  P._materials = function () {
    origMaterials.call(this);
    const M = this.mats, GE = this.geo;
    try {
      GE.stook = GE.cedar;
      this._leafTex = leafAtlas(); this._twigTex = twigAtlas();
      M.leaf = foliageMat(this._leafTex, { userData: { sway: 0.022 } });
      M.leafEver = foliageMat(this._leafTex, { userData: { sway: 0.012 } });
      const col = M.cedar.color.clone();
      M.cedar = foliageMat(cedarAtlas(), { userData: { sway: 0.012 } }); M.cedar.color.copy(col);
      GE.canopy = crownGeo(17, 0.50, 0.66);
      GE.cedar = cedarCards();
      GE.treeTrunk = trunkGeo();
      GE.trunkLow = new THREE.CylinderGeometry(0.12, 0.22, 1.2, 5, 1, true); GE.trunkLow.translate(0, 0.6, 0);
      M.kerb = new THREE.MeshStandardMaterial({ map: kerbTex(), vertexColors: true, roughness: 0.92, metalness: 0 });
      if (M.road.normalScale) M.road.normalScale.set(0.28, 0.28);
    } catch (e) { if (typeof console !== 'undefined') console.error(e); }
  };
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const M = this.mats, map = this.season === 'winter' ? this._twigTex : this._leafTex;
    if (map && M.leaf.map !== map) { M.leaf.map = map; M.leaf.needsUpdate = true; }
    return origChunk.call(this, k);
  };
  const origPresent = P._present;
  P._present = function () { GT.value = this.time || 0; return origPresent.apply(this, arguments); };

  // ---------------------------------------------------------------- 空と雲
  function noiseTex() {
    const N = 256, oct = function (per, seed) {
      const r = rng(seed), gr = []; for (let i = 0; i < per * per; i++) gr.push(r());
      return function (x, y) { const fx = x / N * per, fy = y / N * per, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), at = function (a, b) { return gr[((b % per) + per) % per * per + ((a % per) + per) % per]; }; return (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy; };
    };
    const a = [[4, 0.5], [8, 0.27], [16, 0.14], [32, 0.09]].map(function (q, i) { return [oct(q[0], 5 + i * 7), q[1]]; }), b = [[8, 0.42], [16, 0.28], [32, 0.18], [64, 0.12]].map(function (q, i) { return [oct(q[0], 91 + i * 11), q[1]]; });
    const c = canvas(N, N), g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let va = 0, vb = 0; a.forEach(function (q) { va += q[0](x, y) * q[1]; }); b.forEach(function (q) { vb += (1 - Math.abs(q[0](x, y) * 2 - 1)) * q[1]; });      // b：もくもくした凹凸
      const i = (y * N + x) * 4; img.data[i] = va * 255; img.data[i + 1] = vb * 255; img.data[i + 2] = 0; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); const t = tex(c, false, true); return t;
  }
  // 量・大きさ・濃さ・陰の濃さ
  const CLOUD = { spring: [0.50, 1.0, 0.8, 0.5], summer: [0.52, 0.95, 1.0, 0.75], autumn: [0.455, 1.25, 0.9, 0.55], winter: [0.60, 0.85, 0.92, 0.6], rain: [0.70, 0.8, 0.95, 0.55], sunset: [0.55, 1.1, 0.95, 0.8] };
  const origSky = P._sky;
  P._sky = function () {
    origSky.call(this);
    try {
      const m = this.skyMat, U = m.uniforms;
      U.tN = { value: noiseTex() }; U.cc = { value: new THREE.Vector4(0.5, 1, 0.9, 0.6) }; U.cCol = { value: new THREE.Color(1, 1, 1) }; U.gt = GT;
      m.fragmentShader = m.fragmentShader
        .replace('varying vec3 vP;', 'varying vec3 vP; uniform sampler2D tN; uniform vec4 cc; uniform vec3 cCol; uniform float gt;\nfloat den(vec2 p){ float a = texture2D(tN, p).r; float b = texture2D(tN, p * 2.7 + 0.31).g; float d = texture2D(tN, p * 7.3 + 0.77).g; return a * 0.66 + b * 0.24 + d * 0.10; }')
        .replace(' if (rainbow > 0.0)', [
          ' if (vP.y > 0.015) {',
          '   vec2 uv = vP.xz / (vP.y + 0.16) * 0.085 * cc.y + vec2(gt * 0.00035, gt * 0.0002);',
          '   float th = 1.0 - cc.x; float d0 = den(uv); float cov = smoothstep(th, th + 0.13, d0);',
          '   vec2 sd2 = normalize(sunDir).xz * 0.016; float d1 = den(uv + sd2); float lit = clamp(0.62 + (d0 - d1) * 5.5 - max(0.0, d0 - th - 0.10) * 1.9, 0.0, 1.0);',
          '   vec3 shade = mix(hor * 0.62, top * 0.55, 0.35) + 0.10; vec3 cl = mix(mix(shade, cCol, 1.0 - cc.w), cCol * 1.06, lit) + sunCol * pow(sd, 24.0) * 0.45;',
          '   float hz = smoothstep(0.015, 0.17, vP.y); cl = mix(hor, cl, 0.35 + 0.65 * hz);',
          '   c = mix(c, cl, cov * cc.z * (0.25 + 0.75 * hz)); }',
          ' if (rainbow > 0.0)'].join('\n'));
      m.needsUpdate = true;
      this._newSky = true;
    } catch (e) { /* 前の空のまま */ }
  };
  const origApply = P.applyScenery;
  P.applyScenery = function () {
    const r = origApply.apply(this, arguments);
    if (this._newSky) {
      const S = this._S(), U = this.skyMat.uniforms, id = this.sceneryId === 'journey' ? (this.gradeId === 'sunset' ? 'sunset' : this.season) : (this.sceneryId === 'clear' ? this.season : this.sceneryId), c = CLOUD[id] || CLOUD.autumn;
      U.cc.value.set(c[0], c[1], c[2], c[3]); U.cCol.value.setHex(S.cloud);
      if (this.clouds) this.clouds.visible = false;
    }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
