/* finale.js — 人のにぎわいと、完走のエンディング。
   ・秋の最上川と赤川の河原で芋煮会。まちの入口では、沿道の人たちが手をふって迎える
   ・遊佐のゴール（十六羅漢岩の高台）に着くと、日が暮れて、日本海の上に花火が上がる（約12秒、タップでとばせる）
   記録と結果はゴールした瞬間に保存し、エンディングはそのあとに見せる（途中で閉じても記録は残る）。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !R13.renderer || !THREE) return;
  const P = R13.Renderer.prototype, SC = R13.renderer.SCENERY;
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  // ================================================================ 沿道のにぎわい
  const WALKED = { city: 1, strip: 1, industrial: 1, suburb: 1, town: 1 };
  function folk(self, group, k) {
    if (!R13.flora || !R13.floraData || !R13.floraData.people) return;
    const s0 = k * 100, s1 = s0 + 100, list = [], r = rng(k * 77 + 5), autumn = self.season === 'autumn', winter = self.season === 'winter', posts = R13.signplan ? R13.signplan.near(s0 - 40, s1 + 40) : [];
    const put = function (kind, s, lat, h, dy) { if (s < s0 || s >= s1) return; const p = RT.pointAt(s, lat, {}), y = R13.Renderer.groundY(Math.min(RT.TOTAL - 1, s), lat); list.push({ x: p.x, y: (s > RT.TOTAL - 45 ? p.y : y) + (dy || 0), z: p.z, h: h, kind: kind }); };
    // 秋：河原の芋煮会（最上川・赤川の、橋の手前と向こう）
    if (autumn) RT.RIVERS.forEach(function (rv, i) {
      if (i === 3) return; const near = rv.half + 12;
      [-1, 1].forEach(function (side) { for (let n = 0; n < (i === 1 ? 2 : 4); n++) { const u = rv.s + (n % 2 ? 1 : -1) * (near + 9 + (n >> 1) * 8 + (side > 0 ? 3 : 0)), lat = side * (RT.edgeW(Math.min(RT.TOTAL - 1, u), side) + RT.SHOULDER + 9 + (n >> 1) * 11 + (n % 2) * 4); put(n % 2 ? 'ringB' : 'ringA', u, lat, 2.2, -0.12); if (n < 2) put('folk', u + 6, lat + side * 3, 1.66, -0.02); } });
    });
    // 川岸：水ぎわのすすき・やなぎの低い木
    RT.RIVERS.forEach(function (rv, i) {
      if (s1 < rv.s - rv.half - 40 || s0 > rv.s + rv.half + 40) return; const q = rng(900 + i * 31), green = self.season === 'summer' ? [0x4f8a36, 0x5f9640] : (self.season === 'spring' ? [0x8fbf52, 0x7fb24a] : [0x9a9a48, 0xb09a4a]);
      for (let n = 0; n < (self.quality === 'light' ? 60 : 150); n++) { const sd = n % 2 ? 1 : -1, end = q() < 0.5 ? -1 : 1, s = rv.s + end * (rv.half + 5 + q() * 9), lat = sd * (RT.edgeW(clamp(s, 0, RT.TOTAL - 1), sd) + RT.SHOULDER + 4 + Math.pow(q(), 1.4) * 150), k2 = q(), c = green[n % 2], h = q(); if (s < s0 || s >= s1) continue;
        const kind = winter ? (k2 < 0.4 ? 'shrub' : 'small') : (k2 < 0.62 ? (autumn ? 'susuki' : 'shrub') : (k2 < 0.86 ? 'shrub' : 'small')); if (autumn && Math.abs(lat) < 50 && (kind !== 'susuki' || Math.abs(s - rv.s) > rv.half + 8.5)) continue;      // 芋煮会の場所はあけておく
        const p = RT.pointAt(s, lat, {}); list.push({ x: p.x, y: R13.Renderer.groundY(s, lat) - 0.12, z: p.z, h: kind === 'small' ? 3.2 + h * 2.6 : (kind === 'susuki' ? 1.5 + h * 0.7 : 0.9 + h * 0.9), kind: kind, c: c, f: 0.8 + h * 0.3 }); }
    });
    // まちの入口：手をふる家族（歩道の外側。標識のそばはあける）
    RT.REGIONS.forEach(function (g, i) {
      for (let n = 0; n < 3; n++) {
        const s = g.start + 62 + n * 17 + r() * 6, side = n === 1 ? 1 : -1; if (s < s0 || s >= s1 || g.start === 0 || winter && n) continue; const ss = Math.min(RT.TOTAL - 1, s);
        if (RT.inTunnel(s) || RT.riverClear(s) || (RT.inShed && RT.inShed(s, 4)) || (R13.sim.serviceDepth(s) > 0 && side < 0) || RT.turnAt(s) || (R13.crossroads && R13.crossroads.near(s, side, 1.5))) continue;
        const lat = side * (RT.edgeW(ss, side) + RT.SHOULDER + (WALKED[RT.landAt(ss, side)] ? 2.45 : 1.7)); if (posts.length && R13.signplan.keepOut(posts, s, lat, 0.7, false, false)) continue; let sg = false; RT.SIGNALS.forEach(function (q) { if (s > q.s - 12 && s < q.s + 34) sg = true; }); if (sg) continue;
        put(n === 2 ? 'cheer' : 'family', s, lat, n === 2 ? 1.72 : 1.92, -0.02); void i;
      }
    });
    // ゴール：門のまわりで迎える人たちと、テントの前で芋煮を配る人たち
    if (k === Math.floor((RT.TOTAL - 1) / 100)) {
      const T = RT.TOTAL; [[-26, -5.3, 'family', 1.92], [-20, 5.4, 'cheer', 1.95], [-14, -5.6, 'cheer', 1.9], [-9.5, 5.5, 'family', 1.92], [-5, -5.4, 'family', 1.92], [-1.5, -6.6, 'cheer', 1.95], [0.5, 6.7, 'cheer', 1.95]].forEach(function (q) { put(q[2], T + q[0], q[1], q[3]); });
      [[-9, -7.0], [-3.2, -7.1], [3.4, -7.0], [-7.6, 7.2]].forEach(function (q) { const p = RT.pointAt(Math.min(RT.ROAD_END, T + q[0]), q[1], {}); list.push({ x: p.x, y: p.y, z: p.z, h: 1.66, kind: 'folk' }); });
      [[-16.5, 12.5], [-24, -13]].forEach(function (q) { const p = RT.pointAt(T + q[0], q[1], {}); list.push({ x: p.x, y: p.y, z: p.z, h: 2.2, kind: 'ring' }); });
    }
    if (list.length) R13.flora.add(self, group, list, { shadow: true });
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) { const g = origChunk.call(this, k); try { folk(this, g, k); } catch (e) { if (G.console) console.error(e); } return g; };

  // ================================================================ 十六羅漢岩：波に削られた岩と、そこに刻まれた羅漢さま（ゲーム用の造形）
  function h3(x, y, z) { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); }
  function n3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, s = function (t) { return t * t * (3 - 2 * t); }, a = s(f), b = s(g), c = s(h), m = function (p, q, t) { return p + (q - p) * t; }; return m(m(m(h3(i, j, k), h3(i + 1, j, k), a), m(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), m(m(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), m(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c); }
  function rakan(self, g) {
    const winter = self.season === 'winter', light = self.quality === 'light', pos = [], col = [], idx = []; let base = 0;
    const paint = function (x, y, z, ny, k) { const n = n3(x * 0.55, y * 0.9, z * 0.55), m = n3(x * 2.3, y * 3.1, z * 2.3), wet = clamp((y - 0.4) / 1.8, 0, 1); let c = [0.50, 0.43, 0.345], q = (0.30 + 0.85 * n + 0.55 * m) * (0.42 + 0.58 * wet) * k; if (winter && ny > 0.55) return [2.6, 2.8, 3.1]; if (ny > 0.6) c = [0.56, 0.55, 0.36]; col.push(c[0] * q, c[1] * q, c[2] * q); return null; };
    const blob = function (cx, cy, cz, rx, ry, rz, det, amp, k, flat) {
      const geo = new THREE.IcosahedronGeometry(1, det), p = geo.attributes.position, map = {}, at = []; const v = [];
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500); if (map[key] == null) { map[key] = v.length; const a = 1 + amp * ((1 - Math.abs(2 * n3(x * 1.7 + cx, y * 1.7 + cy, z * 1.7 + cz) - 1)) * 0.9 - 0.45 + (n3(x * 4.2 + cz, y * 4.2, z * 4.2 + cx) - 0.5) * 0.55 + (n3(x * 9 + cx, y * 13, z * 9) - 0.5) * 0.46 + 0.12 * Math.sin((y * ry + cy) * 3.1 + n3(x * 2, y * 2, z * 2) * 5)); v.push([cx + x * rx * a, Math.max(-1.4, cy + y * ry * a), cz + z * rz * a, y]); } at.push(map[key]); }
      v.forEach(function (q) { pos.push(q[0], q[1], q[2]); const s = paint(q[0], q[1], q[2], flat ? 0 : q[3], k); if (s) col.push(s[0], s[1], s[2]); }); at.forEach(function (i) { idx.push(base + i); }); base += v.length; geo.dispose();
    };
    const D = light ? 7 : 14; [[0, 2.8, 0, 7.4, 6.4, 6.0], [-9.5, 1.7, 3, 5.4, 4.4, 5.0], [8.6, 2.2, -2, 6.2, 5.0, 5.4], [-3.5, 1.0, -8, 5.0, 3.4, 4.4], [13.4, 0.9, 5.6, 4.2, 2.8, 3.8], [-15.5, 0.3, -2.5, 3.4, 2.2, 3.2], [3.5, 0.6, 7.6, 3.8, 2.4, 3.0]].forEach(function (q) { blob(q[0], q[1], q[2], q[3], q[4], q[5], D, 0.34, 1, false); });
    // 羅漢さま：岩の面から半分浮き出た、座った姿と丸い頭、うしろの丸い光
    const fig = function (x, y, z, a, s) { const fx = Math.cos(a), fz = Math.sin(a); blob(x, y, z, 0.62 * s, 0.70 * s, 0.62 * s, 2, 0.12, 1.75, true); blob(x + fx * 0.10 * s, y - 0.42 * s, z + fz * 0.10 * s, 0.86 * s, 0.36 * s, 0.86 * s, 2, 0.14, 1.6, true); blob(x + fx * 0.12 * s, y + 0.92 * s, z + fz * 0.12 * s, 0.36 * s, 0.42 * s, 0.36 * s, 2, 0.06, 2.0, true); blob(x - fx * 0.16 * s, y + 0.92 * s, z - fz * 0.16 * s, Math.abs(fz) * 0.6 * s + 0.12, 0.66 * s, Math.abs(fx) * 0.6 * s + 0.12, 2, 0.08, 1.25, true); };
    const r = rng(1864); for (let i = 0; i < 16; i++) { const b = [[0, 2.8, 0, 7.4, 6.4, 6.0], [8.6, 2.2, -2, 6.2, 5.0, 5.4], [-9.5, 1.7, 3, 5.4, 4.4, 5.0]][i < 7 ? 0 : (i < 12 ? 1 : 2)], n = i < 7 ? 7 : (i < 12 ? 5 : 4), k = i < 7 ? i : (i < 12 ? i - 7 : i - 12), a = -0.95 + 1.9 * (k + 0.5) / n + (r() - 0.5) * 0.12, lift = 0.10 + (k % 2) * 0.32 + r() * 0.08, c = Math.cos(lift); fig(b[0] + Math.cos(a) * b[3] * c * 0.93, b[1] + b[4] * Math.sin(lift) * 0.95, b[2] + Math.sin(a) * b[5] * c * 0.93, a, 1.0 + r() * 0.25); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] * 0.8 + pos[i + 2] * 0.6) / 4.2, (pos[i + 1] * 1.25 + pos[i] * 0.2) / 4.2); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));      // 岩の細かい粒は、路面と同じ粒の絵で
    const R = self.mats.road, m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: R && R.map || null, normalMap: R && R.normalMap || null, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.93, metalness: 0 })); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }

  // ================================================================ 花火
  // 宵の空：日が沈んだすぐあと。海の上の低い所に、夕焼けが残る
  const GOAL = RT.pointAt(RT.TOTAL, 0, {}), F = [Math.sin(GOAL.h), -Math.cos(GOAL.h)], Rt = [Math.cos(GOAL.h), Math.sin(GOAL.h)];
  SC.dusk = Object.assign({}, SC.sunset, { name: '宵', top: 0x070c26, hor: 0x9a4a40, fog: 0x3f3450, sun: 0xff8248, sunI: 0.62, hemiSky: 0x7f8ad0, hemiGround: 0x4a4048, hemiI: 0.80, sunDir: [F[0], 0.045, F[1]], road: 0x55555e, lights: true, exposure: 0.98, cloud: 0x5a3a5c });
  const GOAL0 = GOAL, F1 = F, Rt1 = Rt;
  const COL = [[1.0, 0.42, 0.10], [1.0, 0.80, 0.30], [0.95, 0.16, 0.20], [0.35, 0.95, 0.45], [0.35, 0.62, 1.0], [1.0, 0.95, 0.85], [0.86, 0.40, 1.0]];
  // [開く時刻, 横, 高さ, 奥, 半径, 色1, 色2, 形]
  const SHOW = [[4.3, -34, 66, 190, 30, 0, 1], [5.0, 40, 74, 200, 34, 4, 5], [5.6, 4, 92, 210, 40, 1, 2], [6.3, -58, 58, 190, 28, 3, 1], [6.7, 62, 60, 190, 28, 6, 5], [7.3, -16, 78, 200, 34, 2, 5], [7.7, 26, 88, 205, 36, 0, 4], [8.5, 0, 96, 190, 34, 2, 3, 'cherry'], [9.7, -48, 74, 200, 36, 1, 0], [9.95, 48, 74, 200, 36, 1, 0], [10.3, 0, 104, 210, 50, 5, 1], [10.6, -26, 64, 190, 28, 4, 6], [10.8, 28, 64, 190, 28, 3, 1], [12.0, -40, 80, 200, 34, 0, 5], [13.0, 36, 84, 205, 36, 2, 1], [14.2, 0, 96, 210, 42, 1, 4], [15.6, -30, 70, 195, 30, 6, 5], [16.8, 34, 78, 200, 34, 0, 1], [18.2, 0, 90, 205, 40, 5, 2]];
  // list：打ち上げの順、G0・Rt・F：もとになる点と、右・奥の向き（night.js の赤川の花火でも使う）
  function fireworks(list, G0, Rt0, F0) {
    const SHOW1 = list || SHOW, GOAL = G0 || GOAL0, Rt = Rt0 || Rt1, F = F0 || F1; const r = rng(20261223), O = [], D = [], C = [], A = []; const add = function (o, d, c, t, k, sz) { O.push(o[0], o[1], o[2]); D.push(d[0], d[1], d[2]); C.push(c[0], c[1], c[2]); A.push(t, k, sz, r()); };
    SHOW1.forEach(function (q) {
      const o = [GOAL.x + Rt[0] * q[1] + F[0] * q[3], GOAL.y - 12 + q[2], GOAL.z + Rt[1] * q[1] + F[1] * q[3]], R = q[4], base = [o[0], GOAL.y - 14, o[2]];
      for (let i = 0; i < 10; i++) add(o, [base[0] - o[0], base[1] - o[1], base[2] - o[2]], [1.0, 0.8, 0.5], q[0], -1 - i * 0.05, 1.5);                       // のぼる光
      const star = function (d, c, sz) { for (let k = 0; k < 4; k++) add(o, [d[0] * R, d[1] * R, d[2] * R], c, q[0], k, sz * (1 - k * 0.17)); };
      if (q[7] === 'cherry') {                                                                          // さくらんぼ：赤い実がふたつと、緑の柄
        const flat = function (x, y) { return [Rt[0] * x, y, Rt[1] * x]; };
        for (let s = -1; s <= 1; s += 2) { for (let i = 0; i < 74; i++) { const a = i / 74 * 6.283, e = i % 2 ? 0.40 : 0.27; star(flat(s * 0.50 + Math.cos(a) * e, -0.42 + Math.sin(a) * e), COL[2], 1.35); } for (let i = 0; i < 26; i++) { const u = i / 25; star(flat(s * (0.50 * (1 - u * u) + 0.02), -0.02 + u * 0.98), COL[3], 1.15); } }
        for (let i = 0; i < 18; i++) { const u = i / 17; star(flat(u * 0.62, 0.94 + Math.sin(u * 3.1) * 0.20), COL[3], 1.15); star(flat(u * 0.62, 0.94 - Math.sin(u * 3.1) * 0.06), COL[3], 1.15); }
      } else for (let i = 0; i < 150; i++) {
        const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u), v = i < 96 ? 1 : 0.55 + r() * 0.08; star([w * Math.cos(a) * v, u * v, w * Math.sin(a) * v], i < 96 ? COL[q[5]] : COL[q[6]], 1.2);
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: 1 } },
      vertexShader: ['attribute vec3 aD; attribute vec3 aC; attribute vec4 aA; uniform float uT; uniform float uP; varying vec3 vC;', 'void main() {', ' float t = uT - aA.x - max(aA.y, 0.0) * 0.05; vec3 p = position; float b = 0.0, sz = aA.z;',
        ' if (aA.y < -0.5) { float u = (uT - aA.x + 1.15) / 1.15 + (aA.y + 1.0) * 0.9; if (u > 0.0 && u < 1.0) { p += aD * (1.0 - u) * (1.0 - u); b = 0.8 * (1.0 + (aA.y + 1.0) * 1.8); sz *= 0.9; } }',
        ' else if (t > 0.0 && t < 3.2) { p += aD * (1.0 - exp(-2.5 * t)) - vec3(0.0, 1.9 * t * t, 0.0); float life = 1.9 + aA.w * 0.9; b = (1.0 - smoothstep(life * 0.45, life, t)) * (1.0 - aA.y * 0.21); b *= t > 1.0 ? 0.55 + 0.45 * sin(t * 34.0 + aA.w * 60.0) : 1.0; b += exp(-t * 9.0) * 0.5; }',
        ' vC = aC * b; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = b > 0.003 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = uP * sz * 620.0 / max(1.0, -mv.z); }'].join('\n'),
      fragmentShader: 'varying vec3 vC; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; float k = exp(-d * 5.0) + 0.5 * exp(-d * 26.0); gl_FragColor = linearToOutputTexel(vec4(vC * k * 2.1, 1.0)); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; return pts;
  }

  // ================================================================ エンディングの進行
  const LEN = 12.6;
  function dom() {
    let el = document.getElementById('finale'); if (el) return el;
    const st = document.createElement('style'); st.textContent = '#finale{position:fixed;inset:0;z-index:60;display:none;color:#fff;font-family:inherit;overflow:hidden;touch-action:manipulation}#finale.on{display:block}#finale .b{position:absolute;left:0;right:0;height:9.5%;background:#05070d}#finale .b.t{top:0}#finale .b.m{bottom:0}#finale .fd{position:absolute;inset:0;background:#05070d;opacity:0}#finale .tx{position:absolute;left:0;right:0;bottom:15%;text-align:center;opacity:0;text-shadow:0 2px 14px rgba(0,0,0,.75)}#finale .tx b{display:block;font-size:min(8.6vh,5.2vw);letter-spacing:.06em;font-weight:900;line-height:1.25}#finale .tx span{display:block;font-size:min(4.4vh,2.6vw);margin-top:.35em;opacity:.95;font-weight:700}#finale .sk{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:1.4%;font-size:min(3.6vh,13px);opacity:.75}body.finale-on #hud,body.finale-on #ov-result{visibility:hidden!important}';
    document.head.appendChild(st); el = document.createElement('div'); el.id = 'finale'; el.innerHTML = JE('<div class="fd"></div><div class="b t"></div><div class="b m"></div><div class="tx"><b></b><span></span></div><div class="sk">画面をタップすると、とばします</div>', '<div class="fd"></div><div class="b t"></div><div class="b m"></div><div class="tx"><b></b><span></span></div><div class="sk">Tap the screen to skip</div>'); document.body.appendChild(el); return el;
  }
  // カメラ：[位置（s, 横, 高さ）, 見る所（s, 横, 高さ）, 画角]
  function camAt(t, st) {
    const at = function (s, lat, h, o) { const p = RT.pointAt(Math.min(RT.ROAD_END, s), lat, {}); const ex = Math.max(0, s - RT.ROAD_END); o.set(p.x + F[0] * ex, p.y + h, p.z + F[1] * ex); return o; }, pos = new THREE.Vector3(), look = new THREE.Vector3(), T = RT.TOTAL;
    if (t < 3.7) { const u = ease(t / 3.7); at(st.s + 8.5 - u * 1.6, 3.3 + u * 0.5, 1.15 + u * 0.35, pos); at(st.s - 1.5, st.x * 0.6, 1.05, look); return { pos: pos, look: look, fov: 44 }; }
    const u = ease((t - 3.7) / 8.5); at(T - 1.4 + u * 0.6, -3.0 + u * 2.6, 1.7 + u * 3.7, pos); at(T + 60, 0.6, 12 + u * 7, look); return { pos: pos, look: look, fov: 60 };
  }
  R13.rakan = rakan;
  R13.finale = { fireworks: fireworks,
    LEN: LEN, camAt: camAt,
    begin: function (game, done) {
      const r = game.renderer, st = game.sim.st, el = dom(), self = this, fake = Object.create(game.sim); fake.st = Object.create(st); fake.npcs = []; fake.weather = null; fake.st.s = st.s; fake.st.x = st.x; fake.st.speed = Math.min(12, Math.max(6, st.speed || 0));
      const v0 = fake.st.speed, q = this.on = { t: 0, a: v0 * v0 / 2 / Math.max(6, RT.TOTAL + 13.5 - fake.st.s), game: game, fake: fake, done: done, v: fake.st.speed, el: el, shot: false, boom: 0, prev: r.sceneryId, soup: st.pot ? st.pot.soup : null, left: st.pot && R13.cargo ? R13.cargo.of(st.pot).left : JE('残った汁', 'Broth left') };
      document.body.classList.add('finale-on'); el.classList.add('on'); el.querySelector('.fd').style.opacity = 1;
      r.setScenery(game.settings.scenery === 'night' ? 'night' : 'dusk'); r.clearChunks(); r.warm(RT.TOTAL - 1); if (!r._fw) { r._fw = fireworks(); } r.scene.add(r._fw); r._fw.material.uniforms.uT.value = 0; q.hemi = r.hemi.intensity; r.camInit = false;
      q.tap = function (e) { if (q.t > 0.8) { if (e && e.preventDefault) e.preventDefault(); self.end(); } }; el.addEventListener('pointerdown', q.tap);
    },
    // 毎フレーム：車を止め、カメラと文字を進める。描画に使う { sim, opts } を返す
    tick: function (dt) {
      const q = this.on; if (!q) return null; const g = q.game, r = g.renderer; q.t += Math.min(dt, 0.05); const t = q.t, st = q.fake.st;
      if (q.v > 0) { st.s = Math.min(RT.TOTAL + 13.5, st.s + q.v * dt); q.v = Math.max(0, q.v - q.a * dt); } st.speed = q.v; st.x += (-1.75 - st.x) * Math.min(1, dt * 1.5);
      const fw = r._fw, U = fw.material.uniforms; U.uT.value = t; U.uP.value = r.r.getPixelRatio() * r.r.domElement.clientHeight / 560;
      let fl = 0; SHOW.forEach(function (s, i) { const d = t - s[0]; if (d > 0 && d < 1.2) fl += Math.exp(-d * 4) * 0.55; if (d >= 0 && i >= q.boom) { q.boom = i + 1; if (g.audio) g.audio.sfx('firework', s[4] / 40); } }); r.hemi.intensity = q.hemi * (1 + fl * 0.8);
      const fd = q.el.querySelector('.fd'), tx = q.el.querySelector('.tx'), B = tx.querySelector('b'), S = tx.querySelector('span'); fd.style.opacity = t < 0.6 ? 1 - ease(t / 0.6) : (t > 3.45 && t < 3.95 ? 1 - Math.abs(t - 3.7) / 0.25 : 0);
      const cap = t < 3.7 ? [0.7, 3.4, JE('ゴール！', 'Goal!'), JE('遊佐町　十六羅漢岩', 'Juroku Rakan Rocks, Yuza Town')] : (t < 8.2 ? [4.5, 8.0, 'The Road to YUZA', JE('月山を越えて、日本海へ。', 'Over Mt. Gassan, to the Sea of Japan.')] : [8.5, LEN - 0.3, q.game.sim.course.full ? JE('山形市 → 遊佐町　34 km 完走', 'Yamagata City → Yuza Town · 34 km complete') : q.game.sim.course.name + JE('　完走', ': complete'), q.soup != null ? q.left + ' ' + Math.round(q.soup) + JE('％　おつかれさまでした！', '% · Great driving!') : JE('おつかれさまでした！', 'Great driving!')]);
      if (B.textContent !== cap[2]) { B.textContent = cap[2]; S.textContent = cap[3]; } tx.style.opacity = clamp((t - cap[0]) / 0.5, 0, 1) * clamp((cap[1] - t) / 0.4, 0, 1);
      if (t > 10.75 && !q.shot) { q.shot = true; if (g._cardData) try { g._cardData.shot = r.capture(q.fake, { brake: true, shakeOn: false, cine: camAt(t, st) }); g._cardUri = null; g._cardJpeg = null; } catch (e) { /* 写真はゴールの瞬間のまま */ } }
      if (t >= LEN) { this.end(); return null; }
      return { sim: q.fake, cine: camAt(t, st) };
    },
    end: function () {
      const q = this.on; if (!q) return; this.on = null; const r = q.game.renderer, g = q.game;
      if (!q.shot && q.done && g._cardData) try { const st = q.fake.st; st.s = RT.TOTAL + 13.5; st.x = -1.75; st.speed = 0; r._fw.material.uniforms.uT.value = 10.9; g._cardData.shot = r.capture(q.fake, { brake: true, shakeOn: false, cine: camAt(12.2, st) }); g._cardUri = null; g._cardJpeg = null; } catch (e) { /* 写真はゴールの瞬間のまま */ }      // とばしたときも、結果カードには会場の写真を使う
      q.el.removeEventListener('pointerdown', q.tap); q.el.classList.remove('on'); document.body.classList.remove('finale-on'); r.hemi.intensity = q.hemi; this.after = { t: q.t, sim: q.fake };
      if (q.done) q.done();
    },
    // 結果の画面のうしろで、花火をつづける
    rest: function (game, dt) { const a = this.after; if (!a || game.mode !== 'result') return null; a.t += dt; const fw = game.renderer._fw; if (fw) { let t = a.t; if (t > 21) t = 12.2 + ((a.t - 21) % 8.8); fw.material.uniforms.uT.value = t; } return { sim: a.sim, cine: camAt(12.2, a.sim.st) }; },
    clear: function (game) { const r = game.renderer; if (r && r._fw && r._fw.parent) r._fw.parent.remove(r._fw); if (this.on) { this.on.done = null; this.end(); } if (this.after || (r && r.sceneryId === 'dusk')) { this.after = null; if (r.sceneryId === 'dusk') { r.setScenery(game.settings.scenery); r.clearChunks(); } } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
