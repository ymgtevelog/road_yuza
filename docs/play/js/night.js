/* night.js — 景観「星空の夜」。
   ・満天の星と天の川、月、ときどき流れ星。遠くの山は影絵になり、町の窓と看板、街路灯がともる
   ・自分の車の前照灯が、道路・標識・木を照らす（SpotLight 1つ。画質「軽量」では路面の光だけ）
   ・日本海には漁火（いさりび）、夏の田んぼには蛍、夏の赤川には花火（赤川花火をモデルにした、ゲームの花火）
   ほかの景観には影響しない（夜を選んだときだけ動く）。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE; if (!R13 || !R13.Renderer || !R13.renderer || !THREE) return;
  const RT = R13.route, P = R13.Renderer.prototype, SC = R13.renderer.SCENERY;
  SC.night = { name: '星空の夜', top: 0x040817, hor: 0x1a2748, fog: 0x0c1426, sun: 0xb4c6f4, sunI: 0.56, hemiSky: 0x465a96, hemiGround: 0x181a22, hemiI: 0.74, sunDir: [-0.40, 0.52, -0.50], road: 0x8a8a8f, rough: 0.86, rain: false, lights: true, litK: 1.0, exposure: 1.12, rainbow: false, cloud: 0x27325a, farGround: 0x0c110f, night: true };
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ================================================================ 空
  const origSky = P._sky;
  P._sky = function () {
    origSky.call(this); const m = this.skyMat, U = m.uniforms; U.uN = { value: 0 }; if (!U.gt) U.gt = { value: 0 };
    const src = m.fragmentShader, cloud = src.indexOf(' if (vP.y > 0.015) {') >= 0 ? ' if (vP.y > 0.015) {' : ' if (rainbow > 0.0)', decl = src.indexOf('uniform float gt;') >= 0 ? '' : ' uniform float gt;', tn = src.indexOf('sampler2D tN') >= 0;
    m.fragmentShader = src
      .replace('varying vec3 vP;', 'varying vec3 vP; uniform float uN;' + decl + '\nfloat h31(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }')
      .replace('c += sunCol * (pow(sd, 900.0)*2.2 + pow(sd, 12.0)*0.25);', 'c += sunCol * (uN > 0.5 ? pow(sd, 220.0) * 0.16 + pow(sd, 30.0) * 0.05 : pow(sd, 900.0)*2.2 + pow(sd, 12.0)*0.25);')
      .replace(cloud, [
        ' if (uN > 0.5 && vP.y > 0.0) { vec3 d = normalize(vP); float up = smoothstep(0.0, 0.16, d.y);',
        '   vec3 N = normalize(vec3(0.62, 0.42, -0.66)), A = normalize(cross(N, vec3(0.0, 1.0, 0.0))), B = cross(N, A); float b = dot(d, N), la = atan(dot(d, B), dot(d, A)) * 0.31831, w = exp(-b * b * 16.0), core = exp(-b * b * 70.0);',
        // 星：空を小さなます目に分け、ますごとに1つ
        '   for (int k = 0; k < 2; k++) { float s = k == 0 ? 58.0 : 112.0; vec3 g = d * s, id = floor(g), f = fract(g) - 0.5; float h = h31(id + float(k) * 17.0), cut = k == 0 ? 0.93 : 0.88 - 0.16 * w;',
        '     if (h > cut) { float mag = pow((h - cut) / (1.0 - cut), k == 0 ? 2.2 : 3.0); vec3 o = (vec3(h31(id + 1.7), h31(id + 5.3), h31(id + 9.1)) - 0.5) * 0.5; float r = length(f - o), tw = 0.78 + 0.22 * sin(gt * (1.5 + 4.0 * h31(id + 3.3)) + h * 90.0);',
        '       vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.68), h31(id + 7.7)); c += tint * up * tw * (k == 0 ? 2.6 : 1.15) * (0.30 + mag) * smoothstep(0.15 + 0.12 * mag, 0.0, r); } }',
        // 天の川
        '   { ' + (tn ? 'vec2 q = vec2(la * 1.9, b * 0.62); float n = texture2D(tN, q).r * 0.5 + texture2D(tN, q * 2.7 + 0.37).g * 0.3 + texture2D(tN, q * 6.1 + 0.11).r * 0.2; float dk = smoothstep(0.40, 0.72, texture2D(tN, vec2(la * 1.3 + 0.7, b * 1.6 + 0.2)).r * 0.7 + texture2D(tN, q * 4.0 + 0.6).g * 0.3) * exp(-b * b * 160.0);' : 'float n = 0.5, dk = 0.0;') + ' c += mix(vec3(0.24, 0.32, 0.54), vec3(0.42, 0.40, 0.46), core) * up * (w * 0.16 + core * 0.36) * (0.45 + 0.9 * smoothstep(0.25, 0.80, n)) * 0.62 * (1.0 - 0.72 * dk); }',
        // 月
        '   { float md = smoothstep(0.99972, 0.99982, sd); ' + (tn ? 'float n = texture2D(tN, d.xy * 7.0).r;' : 'float n = 0.5;') + ' c = mix(c, vec3(1.25, 1.18, 1.02) * (0.72 + 0.45 * n), md); }',
        // 流れ星：13 秒に1つ
        '   { float tt = gt / 13.0, sid = floor(tt), sf = fract(tt) * 13.0; if (sf < 0.7) { float a = h31(vec3(sid, 2.1, 7.0)), b = h31(vec3(sid, 8.3, 1.0)); vec3 p0 = normalize(vec3(a - 0.5, 0.30 + 0.35 * b, h31(vec3(sid, 5.0, 3.0)) - 0.5)), dr = normalize(cross(p0, vec3(b - 0.5, 0.4, a - 0.5))); vec3 rel = d - normalize(p0 + dr * sf * 0.55); float al = -dot(rel, dr), pp = length(rel + dr * al);',
        '     c += vec3(0.9, 0.95, 1.0) * step(0.0, al) * smoothstep(0.17, 0.0, al) * smoothstep(0.0030, 0.0, pp) * (1.0 - sf / 0.7) * 1.6; } }',
        ' }', cloud].join('\n'));
    m.needsUpdate = true;
  };

  // ================================================================ 光
  const origSet = P.setScenery;
  P.setScenery = function (id) {
    const was = !!(SC[this.sceneryId] || {}).night; const r = origSet.apply(this, arguments), now = !!(SC[this.sceneryId] || {}).night;
    if (was !== now && this.clearChunks && this.chunks) this.clearChunks();                 // 路面の明かりは区間ごとに置くので、作り直す
    return r;
  };
  const origApply = P.applyScenery;
  P.applyScenery = function () {
    const r = origApply.apply(this, arguments), on = !!(SC[this.sceneryId] || {}).night, U = this.skyMat.uniforms; this._night = on; if (U.uN) U.uN.value = on ? 1 : 0;
    if (on) {
      if (U.cc) { U.cc.value.set(this.season === 'winter' ? 0.42 : 0.33, 1.15, 0.86, 0.75); U.cCol.value.setHex(SC.night.cloud); }
      if (this.rings) this.rings.forEach(function (g) { const u = g.mat.uniforms; u.dim.value = 0.62; u.sunCol.value.multiplyScalar(0.20); u.amb.value.multiplyScalar(0.34); u.visKm.value *= 0.7; });
      const M = this.mats; if (M.guard) M.guard.emissiveIntensity = 0.12;
    } else if (this.mats.guard) this.mats.guard.emissiveIntensity = 1;
    // 水面：昼の青さをおさえる
    [this.mats.water, this.seaMat, this.mats.foam].forEach(function (m) { if (!m) return; if (!m.userData.day) m.userData.day = m.color.clone(); m.color.copy(m.userData.day); if (on) m.color.multiplyScalar(0.22); });
    this._headlight(on);
    return r;
  };
  // 前照灯：左へ少し振った、足もとが明るく先は淡い光
  P._headlight = function (on) {
    const use = on && this.quality !== 'light' && !!this.scene;      // 車の形を替えると車のグループは空になるので、灯りは場面に置いて毎フレーム車に合わせる
    if (use && !this.headL) { const L = this.headL = new THREE.SpotLight(0xffeed2, 2.7, 190, 0.52, 1.0, 1.1); this.headIn = false; }
    if (use && !this.headIn) { this.scene.add(this.headL); this.scene.add(this.headL.target); this.headIn = true; }
    if (!use && this.headIn) { this.scene.remove(this.headL); this.scene.remove(this.headL.target); this.headIn = false; }
  };
  const origWx = P._weatherFx, hv = new THREE.Vector3();
  P._weatherFx = function () {
    const r = origWx.apply(this, arguments);
    if (this.headIn && this.player) {
      const p = this.player; p.updateMatrixWorld(); hv.set(0, 7.6, 5.0).applyMatrix4(p.matrixWorld); this.headL.position.copy(hv); hv.set(-1.0, -0.4, -38).applyMatrix4(p.matrixWorld); this.headL.target.position.copy(hv); this.headL.updateMatrixWorld(); this.headL.target.updateMatrixWorld();
      this.mats.beam.opacity *= 0.42;
    }
    return r;
  };

  // ================================================================ 街路灯の下の明かり
  let POOL = null;
  function pool() {
    if (POOL) return POOL; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 2, 64, 64, 63); [[0, 1], [0.18, 0.80], [0.45, 0.36], [0.75, 0.09], [1, 0]].forEach(function (k) { q.addColorStop(k[0], 'rgba(255,255,255,' + k[1] + ')'); }); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    POOL = { geo: geo, mat: new THREE.MeshBasicMaterial({ map: t, color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }) }; return POOL;
  }
  // ライトアップ：文翔館の石の壁、十六羅漢岩（下からの暖かい光）
  function lightUp(root, y0, h, hex, k) {
    const done = new Map(); root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial || (o.material.emissiveMap)) return; let m = done.get(o.material);
      if (!m) { m = o.material.clone(); m.emissive.setHex(hex); m.emissiveIntensity = k; if (m.map) m.emissiveMap = m.map; m.onBeforeCompile = function (sh) { sh.vertexShader = 'varying float vLh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLh = (modelMatrix * vec4(position, 1.0)).y;'); sh.fragmentShader = 'varying float vLh;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb * (0.30 + 1.25 * exp(-max(0.0, vLh - ' + y0.toFixed(2) + ') / ' + h.toFixed(2) + '));'); }; m.customProgramCacheKey = function () { return 'up' + y0.toFixed(1) + h; }; done.set(o.material, m); }
      o.material = m; o.userData.ownMat = true;
    });
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const group = origChunk.call(this, k); if (!this._night) return group;
    group.children.forEach(function (g) { if (g.userData && g.userData.lightUp) lightUp(g, g.userData.lightUp[0], g.userData.lightUp[1], g.userData.lightUp[2], g.userData.lightUp[3]); });
    group.traverse(function (o) { if (o.userData.sign && o.material.map && !o.material.emissiveMap) { const m = o.material; m.emissive.setHex(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.34; m.needsUpdate = true; } });      // 標識は、前照灯の光をはね返して読める
    const L = (group.userData.lampPos || []); if (L.length) {
      const A = pool(), im = new THREE.InstancedMesh(A.geo, A.mat, L.length), d = new THREE.Object3D(), c = new THREE.Color(), city = k * 100 < 2200; L.forEach(function (q, i) { const s = 17 * q[3]; d.position.set(q[0], q[1] + 0.14, q[2]); d.scale.set(s, 1, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.setHex(city ? 0xffe0b0 : (hash(q[0]) < 0.35 ? 0xffc078 : 0xe8efff))); });
      im.renderOrder = 2; im.userData.sharedGeo = true; im.frustumCulled = false; group.add(im);
    }
    return group;
  };

  // ================================================================ 光の粒（漁火・蛍）
  function dots(n, vs, fsz) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = hash(i * 3.1); a[i * 4 + 1] = hash(i * 7.7 + 1); a[i * 4 + 2] = hash(i * 13.3 + 2); a[i * 4 + 3] = hash(i * 17.9 + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) } }, vertexShader: vs, fragmentShader: fsz }), p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; p.visible = false; return p;
  }
  const FS_SEA = 'varying float vB; uniform vec3 uC; void main() { vec2 q = gl_PointCoord - vec2(0.5, 0.26); float d = dot(q, q) * 34.0; float k = 0.35 * exp(-d * 2.0) + 1.6 * exp(-d * 16.0); float rf = exp(-q.x * q.x * 260.0) * smoothstep(0.0, 0.10, q.y) * exp(-q.y * 5.0) * (0.55 + 0.45 * sin(gl_PointCoord.y * 70.0)); gl_FragColor = linearToOutputTexel(vec4(uC * vB * (k * 1.7 + rf * 0.55), 1.0)); }';
  const FS_FLY = 'varying float vB; uniform vec3 uC; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0 || vB < 0.01) discard; gl_FragColor = linearToOutputTexel(vec4(uC * vB * (exp(-d * 6.0) + 0.9 * exp(-d * 40.0)), 1.0)); }';
  const VS_SEA = 'attribute vec4 aA; uniform float uT, uP; varying float vB; void main() { vB = 0.75 + 0.25 * sin(uT * (1.0 + aA.x * 2.0) + aA.y * 30.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uP * (17.0 + 12.0 * aA.z); }';
  const VS_FLY = 'attribute vec4 aA; uniform float uT, uP; varying float vB; void main() { float c = fract(uT / (3.2 + aA.x * 2.4) + aA.y); vB = smoothstep(0.0, 0.22, c) * (1.0 - smoothstep(0.34, 0.72, c)); vec4 mv = modelViewMatrix * vec4(position + vec3(sin(uT * 0.7 + aA.z * 40.0) * 0.5, sin(uT * 0.9 + aA.w * 30.0) * 0.28, cos(uT * 0.6 + aA.x * 50.0) * 0.5), 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uP * 95.0 / max(1.5, -mv.z); }';
  const FLY = { rice: 1, orchard: 1, cherry: 1, wind: 1, field: 1 }, tmp = {};

  // ================================================================ 赤川の花火（夏の夜）
  const RIVER = RT.RIVERS.find(function (q) { return q.name === '赤川'; });
  // [開く時刻, 横, 高さ, 奥, 半径, 色1, 色2, 形]
  const SHOW = [[1.2, -30, 95, 0, 36, 1, 2], [2.6, 34, 110, 20, 40, 4, 5], [3.4, -4, 128, 0, 46, 0, 1], [5.0, -62, 92, 10, 34, 6, 5], [5.4, 60, 92, 10, 34, 3, 1], [6.6, 0, 138, 0, 52, 5, 0], [8.0, -36, 112, 0, 40, 2, 1], [8.3, 36, 112, 0, 40, 2, 1], [9.8, 6, 120, 0, 42, 2, 3, 'cherry'], [11.6, -70, 100, 0, 38, 1, 5], [12.0, -24, 126, 0, 42, 4, 1], [12.4, 24, 126, 0, 42, 0, 6], [12.8, 70, 100, 0, 38, 1, 5], [14.2, 0, 150, 0, 62, 5, 1], [15.0, -44, 96, 0, 34, 3, 6], [15.2, 44, 96, 0, 34, 6, 3], [16.0, 0, 132, 0, 54, 1, 0]], LOOP = 21;
  function akagawa(self, sim, k) {
    const s = sim.st.s, on = RIVER && k && self.season === 'summer' && s > RIVER.s - 1300 && s < RIVER.s + 700;
    if (!on) { if (self._akaFw) self._akaFw.visible = false; return 0; }
    if (!self._akaFw) { const a = RT.pointAt(RIVER.s - 300, 0, {}), b = RT.pointAt(RIVER.s + 60, 250, {}), f = [Math.sin(a.h), -Math.cos(a.h)], r = [Math.cos(a.h), Math.sin(a.h)]; self._akaFw = R13.finale.fireworks(SHOW.map(function (q) { return [q[0], q[1] * 1.5, q[2] * 1.25, q[3], q[4] * 1.75, q[5], q[6], q[7]]; }), { x: b.x, y: a.y, z: b.z }, r, f); self.scene.add(self._akaFw); self._akaI = -1; }
    const fw = self._akaFw, U = fw.material.uniforms, t = (self.time || 0) % LOOP; fw.visible = true; U.uT.value = t; U.uP.value = self.r.getPixelRatio() * self.r.domElement.clientHeight / 250;
    let fl = 0; SHOW.forEach(function (q, i) { const d = t - q[0]; if (d > 0 && d < 1.2) fl += Math.exp(-d * 4) * 0.5; if (d >= 0 && d < 0.4 && self._akaI !== i && (i > self._akaI || i === 0)) { self._akaI = i; const g = G.R13Game, far = Math.hypot((RIVER.s - s), 300); if (g && g.audio && g.mode === 'drive') setTimeout(function () { g.audio.sfx('firework', Math.max(0.35, 1.1 - far / 1100) * q[4] / 46); }, Math.min(2200, far / 0.34)); } }); if (t < 0.5) self._akaI = -1;
    return fl;
  }

  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    const on = !!this._night, st = sim.st, k = this.r.getPixelRatio() * (this.r.domElement.clientHeight || 400) / 400;
    if (on || this._seaD) {
      if (!this._seaD) { this._seaD = dots(11, VS_SEA, FS_SEA); this._seaD.material.uniforms.uC.value.setRGB(0.95, 1.0, 0.86); this._flyD = dots(70, VS_FLY, FS_FLY); this._flyD.material.uniforms.uC.value.setRGB(0.72, 1.0, 0.25); this.scene.add(this._seaD); this.scene.add(this._flyD); }
      const T = this.time || 0, sea = this._seaD, fly = this._flyD; sea.visible = on && st.s > 28800 && !RT.inTunnel(st.s);
      if (sea.visible) { const cam = this.camera.position, p = sea.geometry.attributes.position, y = RT.seaInfo().y; for (let i = 0; i < 11; i++) { const d = R13.skyline.worldDirOfAzimuth(st.s, 258 + i * 6.3 + hash(i) * 4), D = 1500 + hash(i * 5.5) * 500; p.setXYZ(i, cam.x + d.x * D, Math.max(cam.y - 34, y) + 6, cam.z + d.z * D); } p.needsUpdate = true; sea.material.uniforms.uT.value = T; sea.material.uniforms.uP.value = k; }
      const land = RT.landAt(Math.min(RT.TOTAL - 1, Math.max(0, st.s + 30)), -1); fly.visible = on && this.season === 'summer' && !!FLY[land];
      if (fly.visible) { const p = fly.geometry.attributes.position, a = fly.geometry.attributes.aA, W = 130; for (let i = 0; i < 70; i++) { const b = a.getX(i) * W, s = b + W * Math.ceil((st.s - 8 - b) / W), side = a.getY(i) < 0.5 ? -1 : 1, lat = side * (RT.edgeW(Math.min(RT.TOTAL - 1, s), side) + 3 + a.getZ(i) * 26); if (!FLY[RT.landAt(Math.min(RT.TOTAL - 1, s), side)]) { p.setXYZ(i, 0, -999, 0); continue; } RT.pointAt(s, lat, tmp); p.setXYZ(i, tmp.x, tmp.y + 0.7 + a.getW(i) * 1.7, tmp.z); } p.needsUpdate = true; fly.material.uniforms.uT.value = T; fly.material.uniforms.uP.value = k; }
    }
    const fl = akagawa(this, sim, on), h = this.base ? this.base.hemiI : 0; if (fl && this.base) this.base.hemiI = h * (1 + fl * 1.6);
    const r = origRender.apply(this, arguments); if (fl && this.base) this.base.hemiI = h; return r;
  };
  R13.night = { SHOW: SHOW, LOOP: LOOP };
})(typeof window !== 'undefined' ? window : globalThis);
