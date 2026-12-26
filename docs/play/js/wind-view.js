/* wind-view.js — 庄内町の風（events.js の windAt）の見た目。
   ・清川だし（春〜秋）：右から左へ流れる風のすじと、飛ばされる葉。木・稲・ススキがなびき、吹き流しが横になる
   ・地吹雪（冬）：路面を左から右へ流れる雪、横なぐりの雪、白くかすむ視界。国道の左には防雪柵
   風のすじ・葉・雪の粒の動きは、すべて頂点シェーダーで計算する（毎フレームの配列の書きかえなし）。
   標識（横風注意）と吹き流しの位置は signplan.js。gassan.js・night.js のあとに読みこむ。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, EV = R13 && R13.events, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !THREE || !EV || !RT.WIND) return;
  const P = R13.Renderer.prototype, W = RT.WIND, CH = 100, FONT = '"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans",sans-serif';
  // 吹いていく向き（北＝−z、東＝＋x）：清川だしは東南東から、冬の季節風は北西から
  const DIR = { wind: 292 * Math.PI / 180, blizzard: 128 * Math.PI / 180 };
  const T = { value: 0 }, U = { uT: T, uDir: { value: new THREE.Vector2(-1, 0) }, uO: { value: new THREE.Vector3() }, uG: { value: 0 }, uP: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Vector2(100, 600) } };
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ================================================================ 風のすじ（細い帯）と、葉・雪の粒
  const BASE = 'uniform float uT; uniform vec2 uDir; uniform vec3 uO; uniform float uG; uniform float uP; uniform vec3 uBox; uniform vec3 uK; varying float vA; varying float vS;\n' +
    'vec3 at(vec4 sd, float along, out float fade) { vec2 N = vec2(-uDir.y, uDir.x); float L = uBox.x, M = uBox.y;' +
    ' float a = mod(sd.x * L + uT * uK.x * (0.72 + 0.56 * sd.w) - dot(uO.xz, uDir), L) - 0.5 * L, b = mod(sd.y * M - dot(uO.xz, N), M) - 0.5 * M;' +
    ' fade = smoothstep(0.5, 0.36, abs(a) / L) * smoothstep(0.5, 0.40, abs(b) / M); a += along; return uO + vec3(uDir.x * a + N.x * b, 0.0, uDir.y * a + N.y * b); }\n';
  function seeds(n, per) { const a = new Float32Array(n * per * 4); for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) { const j = (i * per + k) * 4; a[j] = hash(i * 3.17 + 1); a[j + 1] = hash(i * 7.31 + 2); a[j + 2] = hash(i * 11.9 + 3); a[j + 3] = hash(i * 17.3 + 4); } return new THREE.BufferAttribute(a, 4); }
  // box：[風の向きの長さ, 横の長さ, 高さ]、k：[速さ m/s, すじの長さ, すじの太さ]
  function streaks(n, box, k, low, alpha) {
    const SEG = 6, per = (SEG + 1) * 2, g = new THREE.BufferGeometry(), q = new Float32Array(n * per * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= SEG; j++) { const b = i * per + j * 2; q[b * 2] = j / SEG; q[b * 2 + 1] = -1; q[b * 2 + 2] = j / SEG; q[b * 2 + 3] = 1; if (j < SEG) idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * per * 3), 3)); g.setAttribute('aS', seeds(n, per)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ uBox: { value: new THREE.Vector3(box[0], box[1], box[2]) }, uK: { value: new THREE.Vector3(k[0], k[1], k[2]) }, uA: { value: alpha } }, U),
      vertexShader: BASE + 'attribute vec4 aS; attribute vec2 aQ; void main() { float f; float len = uK.y * (0.6 + 0.8 * aS.w); vec3 p = at(aS, (aQ.x - 0.5) * len, f); float h = aS.z * ' + (low ? 'aS.z * aS.z' : '1.0') + '; float wv = sin(aQ.x * 3.4 + aS.x * 40.0 + uT * 1.1);' +
        ' p.y += ' + (low ? '0.06' : '0.5') + ' + h * uBox.z + wv * ' + (low ? '0.05' : '0.22') + ' * (0.4 + h); p.xz += vec2(-uDir.y, uDir.x) * wv * 0.35; vec4 mv = viewMatrix * vec4(p, 1.0); float w = uK.z * (0.5 + aS.w) * (0.35 + 0.65 * sin(3.14159 * aQ.x)); w = max(w, -mv.z * 0.0017); mv.y += aQ.y * w; gl_Position = projectionMatrix * mv; vS = aQ.y;' +
        ' vA = f * sin(3.14159 * aQ.x) * smoothstep(0.12, 0.75, uG) * smoothstep(2.0, 6.0, -mv.z) * (0.45 + 0.55 * aS.w); }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vA; varying float vS; void main() { gl_FragColor = linearToOutputTexel(vec4(uC, vA * uA * (1.0 - vS * vS))); }' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; return o;
  }
  // 粒：leaf＝葉（くるくる回る）、そうでなければ雪
  function grains(n, box, k, leaf) {
    const g = new THREE.BufferGeometry(), col = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', seeds(n, 1)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ uBox: { value: new THREE.Vector3(box[0], box[1], box[2]) }, uK: { value: new THREE.Vector3(k[0], k[1], 0) } }, U),
      vertexShader: BASE + 'attribute vec4 aS; attribute vec3 aC; varying vec3 vC; void main() { float f; vec3 p = at(aS, 0.0, f); float q = uT * (1.6 + aS.w * 2.0) + aS.x * 40.0; ' +
        (leaf ? 'p.y += 0.25 + aS.z * uBox.z + sin(q) * 0.45; p.xz += vec2(-uDir.y, uDir.x) * cos(q * 0.8) * 0.6;' : 'p.y += 0.05 + mod(aS.z * uBox.z * 3.0 - uT * (0.8 + aS.w), uBox.z); p.y += sin(q) * 0.12;') +
        ' vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float z = max(0.5, -mv.z); gl_PointSize = clamp(uP * uK.y * (0.6 + 0.8 * aS.w) / z, 1.2, uP * ' + (leaf ? '0.030' : '0.012') + '); vS = q * 2.3; vC = aC; vA = f * smoothstep(0.10, 0.6, uG) * smoothstep(1.6, 4.0, z); }',
      fragmentShader: 'varying float vA; varying float vS; varying vec3 vC; void main() { vec2 q = gl_PointCoord - 0.5; ' + (leaf ? 'float c = cos(vS), s = sin(vS); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y); if (abs(q.y) > 0.20 * (1.0 - 4.0 * q.x * q.x)) discard; gl_FragColor = linearToOutputTexel(vec4(vC, vA)); }' : 'float d = dot(q, q) * 4.0; if (d > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(vC, vA * (1.0 - d) * 0.9)); }') });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; return o;
  }
  const LEAF = { spring: [0x8fbf4a, 0xf2c4d2, 0xa8cc62, 0xf6dbe4], summer: [0x5c8f36, 0x7aa848, 0x4c7a2c, 0x9cb85a], autumn: [0xc98a2c, 0xb4602a, 0xd8b050, 0x9c7a34] };
  function paint(o, list) { const a = o.geometry.attributes.aC, c = new THREE.Color(); for (let i = 0; i < a.count; i++) { c.setHex(list[i % list.length]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; }

  // 路面を流れる雪：道路に沿った帯に、風の向きに流れるまだら模様
  let DRIFT = null;
  function driftMat() {
    if (DRIFT) return DRIFT; return (DRIFT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: U,
      vertexShader: 'varying vec3 vW; varying float vE; attribute float aE; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vE = aE; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uT; uniform vec2 uDir; uniform float uG; uniform vec3 uC; varying vec3 vW; varying float vE;\n' +
        'float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.0); }\n' +
        'float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
        'void main() { vec2 N = vec2(-uDir.y, uDir.x); float a = dot(vW.xz, uDir), b = dot(vW.xz, N); float w = ns(vec2(a * 0.10 - uT * 0.5, b * 0.10)) * 2.2; float n = ns(vec2(a * 0.16 - uT * 1.9, (b + w) * 0.85)) * 0.62 + ns(vec2(a * 0.42 - uT * 3.6, (b + w) * 2.1)) * 0.38;' +
        ' float k = smoothstep(0.66 - 0.34 * uG, 0.98 - 0.26 * uG, n), d = distance(vW, cameraPosition); gl_FragColor = linearToOutputTexel(vec4(uC, k * vE * smoothstep(0.05, 0.45, uG) * 0.86 * smoothstep(120.0, 40.0, d))); }' }));
  }
  function driftStrip(s0, s1) {
    const L = [-1.0, -0.72, 0, 0.72, 1.0], E = [0, 1, 1, 1, 0], pos = [], e = [], idx = []; let r = 0;
    for (let s = s0; s <= s1 + 0.01; s += 10) { const w = Math.min(RT.TOTAL, s), hl = RT.edgeW(w, -1) + 3.4, hr = RT.edgeW(w, 1) + 3.4; L.forEach(function (k, i) { const lat = k * (k < 0 ? hl : hr), p = RT.pointAt(w, lat, {}); pos.push(p.x, p.y + 0.055, p.z); e.push(E[i]); if (r && i) { const b = r * 5 + i; idx.push(b - 6, b - 5, b - 1, b - 5, b, b - 1); } }); r++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(idx); const m = new THREE.Mesh(g, driftMat()); m.renderOrder = 3; m.userData.sharedMat = true; return m;
  }

  // ================================================================ 吹き流し：支柱と、5つにわかれた赤白の筒
  function sock(group, s, lat) {
    const p = RT.pointAt(s, lat, {}), y = R13.Renderer.groundY(s, lat), g = new THREE.Group(); g.position.set(p.x, y, p.z);
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8bec2, roughness: 0.4, metalness: 0.5 }), H = 5.2, pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, H, 8), steel); pole.position.y = H / 2; pole.castShadow = true; g.add(pole); const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.95 })); base.position.y = 0.05; g.add(base);
    const mats = [0xf05a1e, 0xf6f4ee].map(function (c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide }); }), head = new THREE.Group(); head.position.y = H - 0.05; g.add(head); const joint = []; let par = head, R = 0.30; const SL = 0.46;
    for (let i = 0; i < 5; i++) { const j = new THREE.Group(); j.position.z = i ? -SL : -0.10; par.add(j); const r1 = R * (1 - 0.095 * (i + 1)), r0 = R * (1 - 0.095 * i), c = new THREE.CylinderGeometry(r1, r0, SL, 12, 1, true); c.rotateX(-Math.PI / 2); c.translate(0, 0, -SL / 2); const m = new THREE.Mesh(c, mats[i % 2]); m.castShadow = true; j.add(m); joint.push(j); par = j; }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.02, 6, 16), steel); ring.position.z = -0.10; head.add(ring); const seed = s;
    g.userData.anim = function (t) { const w = P._windNow || { g: 0.12, k: 'wind' }, a = DIR[w.k] || DIR.wind, k = Math.max(0.10, Math.min(1, w.g * 1.25)); head.rotation.y = -a + Math.sin(t * 1.1 + seed) * 0.16 * (1.2 - k); const hang = 1.36 * Math.pow(1 - k, 1.5); joint.forEach(function (j, i) { j.rotation.x = -(i ? hang * 0.16 + Math.sin(t * (5 + 6 * k) - i * 1.1) * 0.10 * (0.4 + k) : hang * 0.6 + Math.sin(t * 3) * 0.04); j.rotation.y = i ? Math.sin(t * (4 + 5 * k) - i * 1.3 + 2) * 0.07 * (0.4 + k) : 0; }); };
    g.userData.anim(0); g.traverse(function (o) { if (o.isMesh) o.userData.ownMat = true; }); return g;
  }
  // 横風注意（警戒標識）：黄色いひし形に吹き流しの絵と、補助の板
  function warnTex(winter) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d'), dia = function (r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(128, 130 - r); g.lineTo(128 + r, 130); g.lineTo(128, 130 + r); g.lineTo(128 - r, 130); g.closePath(); g.fill(); };
    g.lineJoin = 'round'; dia(124, '#111'); dia(118, '#f6c516'); dia(108, '#111'); dia(103, '#f6c516'); g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(96, 74); g.lineTo(96, 190); g.stroke();
    for (let i = 0; i < 5; i++) { const x0 = 98 + i * 19, r0 = 24 - i * 2.6, r1 = 24 - (i + 1) * 2.6, y0 = 92 + i * 3, y1 = 92 + (i + 1) * 3; g.beginPath(); g.moveTo(x0, y0 - r0); g.lineTo(x0 + 19, y1 - r1); g.lineTo(x0 + 19, y1 + r1); g.lineTo(x0, y0 + r0); g.closePath(); if (i % 2 === 0) g.fill(); else { g.lineWidth = 4; g.stroke(); } }
    g.fillStyle = '#fff'; g.fillRect(14, 268, 228, 72); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(18, 272, 220, 64); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + (winter ? 41 : 46) + 'px ' + FONT; g.fillText(winter ? '地吹雪注意' : '横風注意', 128, 306, 206);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const WT = {};
  function warn(group, s, lat, winter) {
    const k = winter ? 'w' : 's', tx = WT[k] || (WT[k] = warnTex(winter)), p = RT.pointAt(s, lat, {}), g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = -p.h; const w = 1.24, h = w * 1.5, y = 1.75 + h / 2;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, roughness: 0.55 })); b.position.y = y; b.userData.sign = true; g.add(b); const bk = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x8c9296, alphaMap: null, map: tx, alphaTest: 0.5, roughness: 0.7 })); bk.material.color.setHex(0x55595c); bk.rotation.y = Math.PI; bk.position.set(0, y, -0.02); g.add(bk);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0xb8bec2, roughness: 0.4, metalness: 0.5 })); pole.position.set(0, 1.4, -0.07); pole.castShadow = true; g.add(pole); g.traverse(function (o) { if (o.isMesh) o.userData.ownMat = true; }); group.add(g);
  }

  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const group = origChunk.call(this, k), s0 = k * CH, s1 = s0 + CH; if (s1 < W.a - 400 || s0 > W.b + 400) return group;
    try {
      const self = this, winter = this.season === 'winter', posts = R13.signplan.near(s0 - 140, s1 + 140);
      posts.forEach(function (p) { if (p.s < s0 || p.s >= s1) return; if (p.kind === 'crosswind') warn(group, p.s, R13.signplan.latOf(p), winter); else if (p.kind === 'sock') { const o = sock(group, p.s, R13.signplan.latOf(p)); group.add(o); self.anims.add(o); } });
      if (winter && s1 > W.a - W.ramp && s0 < W.b + W.ramp) {
        const GS = R13.gassan; if (GS && GS.louvers) { const M = GS.mats(this), LV = new GS.Mesher(), S = new GS.Mesher(); GS.louvers(W.fences, s0, s1, LV, S, []); [LV.mesh(M.louver, true), S.mesh(M.solid, true)].forEach(function (m) { if (m) group.add(m); }); }
        if (this.quality !== 'light') group.add(driftStrip(s0, s1));
      }
    } catch (e) { if (G.console) console.error(e); }
    return group;
  };

  // ================================================================ 毎フレーム
  function ensure(self) {
    if (self._wind) return self._wind; const L = self.quality === 'light', H = self.quality === 'high', q = self._wind = { quality: self.quality };
    q.air = streaks(H ? 54 : (L ? 18 : 34), [64, 58, 6.5], [21, 9.5, 0.030], false, 0.85); q.low = streaks(H ? 240 : (L ? 60 : 130), [60, 54, 2.2], [15, 7.0, 0.055], true, 0.62); q.leaf = grains(H ? 120 : (L ? 30 : 64), [60, 56, 5.5], [15, 0.17], true); q.snow = grains(H ? 1300 : (L ? 300 : 700), [60, 54, 9], [17, 0.07], false); paint(q.snow, [0xffffff, 0xeef4fa]);
    [q.air, q.low, q.leaf, q.snow].forEach(function (o) { self.scene.add(o); }); return q;
  }
  function drop(self) { const q = self._wind; if (!q) return; [q.air, q.low, q.leaf, q.snow].forEach(function (o) { self.scene.remove(o); o.geometry.dispose(); o.material.dispose(); }); self._wind = null; }
  // 遠くの山と雲も、雪の中では見えなくなる（k＝0 で、もとの値にもどす）
  function veil(self, k) {
    const c = self.skyMat && self.skyMat.uniforms.cc; if (c) { if (c.value.z !== self._ccNow) self._cc0 = c.value.z; c.value.z = self._ccNow = self._cc0 * (1 - k); }
    if (self.rings) self.rings.forEach(function (g) { const u = g.mat.uniforms.veil; if (u) u.value = k; });
  }
  const NOFOG = new THREE.Color(), WHITE = new THREE.Color(0xe4eaef), origWx = P._weatherFx, GW = R13.nature && R13.nature.wind;
  P._weatherFx = function (dt, sim, opts) {
    const w = sim && sim.st && sim.wind && sim.wind.e > 0 ? sim.wind : null, bz = !!(w && w.k === 'blizzard'); this._bz = (this._bz || 0) + ((bz ? w.vis : 0) - (this._bz || 0)) * Math.min(1, (dt || 0) * 2.2); const vis = this._bz < 0.004 ? 0 : this._bz;
    let r; if (vis > 0 && sim) { const wx = sim.weather, own = wx && wx.w > 0; sim.weather = { type: own ? wx.type : 'snow', w: Math.max(own ? wx.w : 0, vis), grip: wx ? wx.grip : 1 }; try { r = origWx.apply(this, arguments); } finally { sim.weather = wx; } } else r = origWx.apply(this, arguments);
    P._windNow = w; T.value = this.time || 0;
    // 草木：強さに合わせて傾き、突風で大きくなびく
    if (GW) { const k = w ? w.g : 0, a = w ? DIR[w.k] : DIR.wind, v = GW.value; this._lean = (this._lean || 0) + (k - (this._lean || 0)) * Math.min(1, (dt || 0) * 3.5); v.set(Math.sin(a), -Math.cos(a), this._lean * 0.105, this._lean * 0.030); }
    this._windRoll = w ? -w.push * 0.030 : 0; if (w && w.g > 0.62 && sim.st.speed > 8 && !(opts && opts.cine)) this.shake = Math.max(this.shake || 0, (w.g - 0.62) * 0.16);
    if (!w) { if (this._wind) [this._wind.air, this._wind.low, this._wind.leaf, this._wind.snow].forEach(function (o) { o.visible = false; }); U.uG.value = 0; veil(this, 0); return r; }
    if (this._wind && this._wind.quality !== this.quality) drop(this); const q = ensure(this), a = DIR[w.k], cam = this.camera.position, night = !!this._night;
    U.uDir.value.set(Math.sin(a), -Math.cos(a)); U.uO.value.set(cam.x, RT.pointAt(sim.st.s, sim.st.x, {}).y, cam.z); U.uG.value = w.g; U.uP.value = this.r.getPixelRatio() * (this.r.domElement.clientHeight || 400) / 1.0;
    if (bz) U.uC.value.setRGB(0.95, 0.97, 1.0).multiplyScalar(night ? 0.34 : 1); else U.uC.value.setRGB(1, 1, 1).multiplyScalar(night ? 0.45 : 1);
    if (!bz && q.season !== this.season) { q.season = this.season; paint(q.leaf, LEAF[this.season] || LEAF.summer); }
    q.air.visible = !bz; q.leaf.visible = !bz; q.low.visible = bz; q.snow.visible = bz;
    if (bz && vis > 0) {                                                     // 白くかすむ視界：ふだんは 120 m くらい、突風では 50 m ほど先まで
      const f = this.scene.fog; NOFOG.copy(WHITE); if (night) NOFOG.setRGB(0.16, 0.20, 0.27); else if (this.sceneryId === 'sunset' || this.gradeId === 'sunset') NOFOG.setRGB(0.80, 0.70, 0.66);
      const k = Math.min(1, vis * 1.15); f.color.lerp(NOFOG, k); f.near += (3 - f.near) * k; f.far += (Math.max(56, 200 - 160 * vis) - f.far) * k; this.scene.background.copy(f.color); const u = this.skyMat.uniforms; u.top.value.lerp(NOFOG, k); u.hor.value.lerp(NOFOG, k);
      if (this.rings) this.rings.forEach(function (g) { g.mat.uniforms.haze.value.lerp(NOFOG, k); });
    }
    veil(this, bz ? Math.min(1, vis * 1.15) : 0); return r;
  };
  R13.windView = { DIR: DIR, ensure: ensure, prepare: function (self, sim) { const c = sim && sim.course; if (c && (c.start > W.b || c.end < W.a)) return; const q = ensure(self); [q.air, q.low, q.leaf, q.snow].forEach(function (o) { o.visible = false; }); } };
})(typeof window !== 'undefined' ? window : globalThis);
