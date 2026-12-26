/* roadwork-view.js — 片側交互通行の工事（roadwork.js）の見た目。月山道路の下り、まっすぐな所に1か所。
   ・300 m・100 m 手前の予告の看板、停止線と「停止位置」、残り秒数の出る工事用信号機、旗を持つ誘導員
   ・コーンとバーの列（当たると倒れる）、点滅灯、矢印の電光板、さくらんぼ形のバリケード
   ・ふさいだ車線の中：春〜秋は舗装の打ちかえ（油圧ショベル・ダンプトラック・作業員）、冬は道幅を広げる除雪（ロータリー除雪車・ダンプトラック）
   区画（100 m）ごとに作る。色や形は工事現場でよく見るもの。会社名・商品名は使わない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RW = R13 && R13.roadwork, VW = R13 && R13.eventsView, NM = R13 && R13.npcmodels;
  if (!R13 || !R13.Renderer || !THREE || !RW || !VW || !NM) return;
  const RT = R13.route, P = R13.Renderer.prototype, W = RT.WORK, CH = 100, PI = Math.PI, extrudeSide = R13.carmodel.extrudeSide, FONT = NM.FONT;
  const DARK = 0x17191b, GREY = 0x5c6165, STEEL = 0xaab0b4, YEL = 0xf2b41a, ORG = 0xf0501c, WHITE = 0xf4f4f0, BLACK = 0x0e0f10;
  const box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); }, cyl = function (r0, r1, h, n) { return new THREE.CylinderGeometry(r0, r1, h, n || 12); };
  const edge = function (s, side) { return RT.edgeW(s, side) + RT.SHOULDER; };
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ================================================================ 看板の絵
  const TX = {};
  function tex(key, w, h, draw) {
    if (TX[key]) return TX[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (TX[key] = t);
  }
  function T(g, t, x, y, size, col, maxW, wt) { NM.fitText(g, t, maxW || 9999, size, wt || '900'); g.fillStyle = col; g.fillText(t, x, y); }
  function worker(g, x, y, k) {      // おじぎをする作業員（ヘルメットと紺の作業着）
    g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.strokeStyle = '#24407a'; g.lineWidth = 30; g.beginPath(); g.moveTo(-10, 118); g.lineTo(-10, 62); g.moveTo(18, 118); g.lineTo(16, 62); g.stroke();
    g.fillStyle = '#2f55a0'; g.beginPath(); g.moveTo(-28, 70); g.quadraticCurveTo(-34, 20, -14, -4); g.lineTo(30, 0); g.quadraticCurveTo(42, 36, 36, 70); g.closePath(); g.fill(); g.fillStyle = '#f6d23a'; g.fillRect(-31, 36, 68, 10); g.strokeStyle = '#2f55a0'; g.lineWidth = 18; g.beginPath(); g.moveTo(-16, 10); g.lineTo(-22, 52); g.moveTo(28, 12); g.lineTo(34, 52); g.stroke();
    g.fillStyle = '#f2c8a4'; g.beginPath(); g.ellipse(6, -22, 25, 23, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(6, -32, 31, 25, 0, PI, 0); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff'; g.fillRect(-32, -34, 76, 8); g.strokeRect(-32, -34, 76, 8); g.fillStyle = '#1f9a4a'; g.fillRect(3, -48, 6, 14); g.fillRect(-1, -44, 14, 6);
    g.strokeStyle = '#2a2020'; g.lineWidth = 3; g.beginPath(); g.arc(-3, -17, 5, PI, 0); g.stroke(); g.beginPath(); g.arc(16, -17, 5, PI, 0); g.stroke(); g.beginPath(); g.arc(7, -10, 6, 0.2, PI - 0.2); g.stroke(); g.restore();
  }
  function noticeTex(d, winter) {
    return tex('notice' + d + winter, 384, 512, function (g, w, h) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8231c'; g.fillRect(0, 0, w, 118); T(g, 'この先 ' + d + ' m', w / 2, 62, 66, '#fff', w - 30); T(g, '片側', w / 2, 188, 104, '#d8231c', w - 40); T(g, '交互通行', w / 2, 300, 88, '#d8231c', w - 30);
      g.fillStyle = '#f6c516'; g.fillRect(0, 368, w, 144); for (let x = -40; x < w + 40; x += 48) { g.fillStyle = '#111'; g.beginPath(); g.moveTo(x, 392); g.lineTo(x + 24, 392); g.lineTo(x + 48, 368); g.lineTo(x + 24, 368); g.fill(); } T(g, winter ? '道幅を広げる除雪中' : '舗装の工事中', w / 2, 432, 42, '#111', w - 24); T(g, '徐行にご協力ください', w / 2, 482, 32, '#111', w - 24, '800'); g.strokeStyle = '#8a8d90'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    });
  }
  function stopTex() { return tex('stop', 320, 448, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8231c'; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24); T(g, '停 止', w / 2, 98, 104, '#d8231c', w - 60); T(g, '位 置', w / 2, 212, 104, '#d8231c', w - 60); T(g, '赤のときは', w / 2, 316, 44, '#1a1a1a', w - 60); T(g, 'ここで止まろう', w / 2, 374, 38, '#1a1a1a', w - 52); }); }
  function greetTex(winter) { return tex('greet' + winter, 384, 512, function (g, w, h) { g.fillStyle = '#fdf7e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f7a48'; g.fillRect(0, 0, w, 92); T(g, 'ご迷惑をおかけします', w / 2, 48, 40, '#fff', w - 24); worker(g, w / 2 - 8, 238, 1.28); g.fillStyle = '#fff'; g.fillRect(16, 404, w - 32, 92); g.strokeStyle = '#1f7a48'; g.lineWidth = 5; g.strokeRect(16, 404, w - 32, 92); T(g, winter ? '雪で狭くなった道を' : '傷んだ舗装を', w / 2, 432, 32, '#222', w - 50); T(g, winter ? '広げています' : '直しています', w / 2, 470, 34, '#222', w - 50); }); }
  function endTex() { return tex('end', 384, 384, function (g, w, h) { g.fillStyle = '#1f7a48'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); T(g, '工事 終わり', w / 2, 110, 66, '#fff', w - 60); T(g, 'ご協力', w / 2, 216, 58, '#fff', w - 60); T(g, 'ありがとうございました', w / 2, 292, 36, '#fff', w - 48); }); }
  function arrowTex() {      // 電光の矢印板：右へ
    return tex('arrow', 384, 224, function (g, w, h) { g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h); for (let j = 0; j < 13; j++) for (let i = 0; i < 23; i++) { const x = 16 + i * 16, y = 16 + j * 16, u = i % 11 - Math.abs(j - 6) * 0.9, on = u >= -4.6 + 4.8 && u < 4.2 + 0.6 || false; void u; const a = (i + 0.0) - (11 - Math.abs(j - 6) * 1.35), arrow = (j >= 4 && j <= 8 && i >= 3 && i <= 13) || (i >= 11 && i <= 11 + (6 - Math.abs(j - 6)) * 1.5 && Math.abs(j - 6) <= 6); void a; void on; g.fillStyle = arrow ? '#ffb020' : '#241c10'; g.beginPath(); g.arc(x, y, 6.2, 0, 7); g.fill(); } });
  }
  function stripeTex() { return tex('stripe', 128, 32, function (g, w, h) { g.fillStyle = '#f6c516'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; for (let x = -32; x < w + 32; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } }); }

  // 掘った土・黒い舗装：粒の見える絵
  function grain(key, base, spots, n) { const t = tex('grain-' + key, 256, 256, function (g, w, h) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.25 + 0.6 * hash(i * 1.7); const r = 0.7 + 2.6 * Math.pow(hash(i * 2.3), 3); g.beginPath(); g.arc(hash(i * 3.1) * w, hash(i * 5.7) * h, r, 0, 7); g.fill(); } g.globalAlpha = 1; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

  // ================================================================ 材質
  let M = null;
  function mats(self) {
    if (M) return M; const V = VW.mats(self.mats), std = function (o) { return new THREE.MeshStandardMaterial(o); };
    M = { V: V, gloss: V.gloss, trim: V.trim, glass: V.glass, wheel: V.wheel, head: V.head, clear: V.clear, steel: std({ color: STEEL, roughness: 0.42, metalness: 0.55 }), stripe: std({ map: stripeTex(), roughness: 0.5, emissive: 0x181408 }), paint: std({ color: 0xf6f6f2, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
      fresh: std({ map: grain('fresh', '#26272a', ['#34363a', '#1a1b1d', '#45484c', '#202124'], 5200), roughness: 0.84, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), soil: std({ map: grain('soil', '#564b3e', ['#786c5e', '#3f362c', '#8d8478', '#4a4035', '#645a4e'], 4600), roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), snow: std({ color: 0xeef3f8, roughness: 0.9 }), balloon: std({ color: 0xfffdf4, emissive: 0xfff4d8, emissiveIntensity: 0.25, roughness: 0.6 }) };
    return M;
  }
  function put(self, group, C, flat) { const m = mats(self), geo = C.build(); Object.keys(geo).forEach(function (k) { const mt = m[k]; if (!mt) return; const q = new THREE.Mesh(geo[k], mt); q.castShadow = k !== 'clear' && !flat; q.receiveShadow = true; group.add(q); }); return group; }
  function node(s, lat, turn) { const p = RT.pointAt(s, lat, {}), g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.order = 'YXZ'; g.rotation.set(Math.atan(RT.gradeAt(s)) * Math.cos(turn || 0), -p.h + (turn || 0), 0); return g; }
  // 立て看板：鋼の枠の脚と、土のう
  function board(self, s, lat, w, h, t, y, turn) {
    const g = node(s, lat, turn), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: self._night ? 0.42 : 0.10 })); m.position.y = y + h / 2; m.userData.ownMat = true; g.add(m); const C = new NM.Collector();
    C.add('trim', box(w, h, 0.03), [0, y + h / 2, -0.022], null, 0x8c9094); [-1, 1].forEach(function (k) { C.add('trim', box(0.045, y + h + 0.05, 0.045), [k * (w / 2 - 0.06), (y + h) / 2, -0.06], null, 0xd0d4d6); C.add('trim', box(0.045, 0.045, 0.95), [k * (w / 2 - 0.06), 0.05, -0.12], null, 0xd0d4d6); C.add('trim', box(0.04, 0.95, 0.04), [k * (w / 2 - 0.06), 0.47, -0.32], [-0.62, 0, 0], 0xd0d4d6); C.add('gloss', extrudeSide([[-0.22, 0.0], [-0.24, 0.10], [-0.12, 0.17], [0.12, 0.17], [0.24, 0.10], [0.22, 0.0]], 0.30, 0.05, 2), [k * (w / 2 - 0.10), 0.05, -0.34], null, 0x4a5a48); }); return put(self, g, C, true);
  }

  // ================================================================ コーン・バー・点滅灯
  let CONE = null, BAR = null;
  function coneGeo() { if (CONE) return CONE; const C = new NM.Collector(); C.add('a', box(0.38, 0.035, 0.38), [0, 0.018, 0], null, 0x24272a); [[0.140, 0.118, 0.03, 0.17, ORG], [0.118, 0.094, 0.20, 0.17, WHITE], [0.094, 0.073, 0.37, 0.12, ORG], [0.073, 0.052, 0.49, 0.13, WHITE], [0.052, 0.026, 0.62, 0.12, ORG]].forEach(function (q) { C.add('a', new THREE.CylinderGeometry(q[1], q[0], q[3], 12, 1, true), [0, q[2] + q[3] / 2, 0], null, q[4]); }); C.add('a', cyl(0.026, 0.026, 0.01, 10), [0, 0.745, 0], null, ORG); return (CONE = C.build().a); }
  function barGeo() { if (BAR) return BAR; const C = new NM.Collector(); for (let i = 0; i < 10; i++) C.add('a', cyl(0.019, 0.019, 0.1, 6), [0, 0, -0.45 + i * 0.1], [PI / 2, 0, 0], i % 2 ? 0x141414 : 0xf6c516); return (BAR = C.build().a); }
  function coneList() { const L = []; for (let s = W.t0 + 1.5; s < W.t1 - 0.5;) { L.push({ s: s, lat: RW.coneX(s) - 0.16 }); s += s < W.a - 2 || s > W.b ? 3.1 : 4.8; } return L; }
  const _d = new THREE.Object3D(), CL = coneList();
  function setCone(im, i, c, t) {      // t：当たって倒れてからの時間（なければ立っている）
    const u = t == null ? 0 : Math.min(1, t / 0.75), e = 1 - (1 - u) * (1 - u), p = RT.pointAt(c.s + e * 1.7, c.lat - e * 1.15, {}); _d.position.set(p.x, p.y + 0.02 + Math.sin(PI * u) * 0.55 + e * 0.13, p.z); _d.rotation.order = 'YXZ'; _d.rotation.set(u * (PI / 2 + 2 * PI) * -1, -p.h + e * 1.3, 0); _d.scale.set(1, 1, 1); _d.updateMatrix(); im.setMatrixAt(i, _d.matrix);
  }
  function cones(self, g, s0, s1) {
    const L = CL.filter(function (c) { return c.s >= s0 && c.s < s1; }); if (!L.length) return; const m = mats(self), im = new THREE.InstancedMesh(coneGeo(), m.gloss, L.length); L.forEach(function (c, i) { setCone(im, i, c, null); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.sharedGeo = true; im.userData.cones = L; g.add(im); g.userData.cones = im;
    const B = []; CL.forEach(function (c, i) { const n = CL[i + 1]; if (n && c.s >= s0 && c.s < s1 && c.s > W.a - 3 && n.s < W.b + 3) B.push([c, n]); }); if (B.length) { const bm = new THREE.InstancedMesh(barGeo(), m.gloss, B.length); B.forEach(function (q, i) { const a = RT.pointAt(q[0].s, q[0].lat, {}), b = RT.pointAt(q[1].s, q[1].lat, {}), l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); _d.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.60, (a.z + b.z) / 2); _d.rotation.order = 'YXZ'; _d.rotation.set(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), Math.atan2(-(b.x - a.x), -(b.z - a.z)), 0); _d.scale.set(1, 1, l - 0.08); _d.updateMatrix(); bm.setMatrixAt(i, _d.matrix); }); bm.castShadow = true; bm.frustumCulled = false; bm.userData.sharedGeo = true; g.add(bm); }
    // 点滅灯：順ぐりに流れて、右へ寄る向きを知らせる
    const F = []; CL.forEach(function (c, i) { if (c.s >= s0 && c.s < s1 && (c.s < W.a ? true : i % 2 === 0)) F.push([c, i]); }); if (F.length) g.add(flashers(F));
  }
  let FM = null;
  function flashers(F) {
    if (!FM) FM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: 1 }, uK: { value: 1 } }, vertexShader: 'attribute float aI; uniform float uT; uniform float uP; varying float vB; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float f = fract(uT * 1.15 - aI * 0.105); vB = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.16, 0.42, f)); gl_PointSize = clamp(uP * 0.62 / max(1.0, -mv.z), 3.0, 60.0); }',
      fragmentShader: 'varying float vB; uniform float uK; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; float k = exp(-d * 5.0) * 0.9 + exp(-d * 46.0) * 1.8; gl_FragColor = linearToOutputTexel(vec4(vec3(1.0, 0.16, 0.06) * k * (0.10 + vB) * uK + vec3(1.0, 0.8, 0.6) * exp(-d * 90.0) * vB, 1.0)); }' });
    const pos = [], ix = []; F.forEach(function (q) { const p = RT.pointAt(q[0].s, q[0].lat, {}); pos.push(p.x, p.y + 0.83, p.z); ix.push(q[1]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(ix, 1)); const o = new THREE.Points(g, FM); o.frustumCulled = false; o.renderOrder = 6; o.userData.sharedMat = true; return o;
  }

  // さくらんぼ形のバリケード：2つの実の顔が、しま模様の棒を2本ささえる
  function cherryStand(C, x, flip) {
    [-1, 1].forEach(function (k) { const f = new THREE.SphereGeometry(0.17, 14, 10); f.scale(1, 0.98, 0.42); C.add('gloss', f, [x + k * 0.135, 0.62 + (k > 0 ? 0.05 : 0), 0], null, 0xd81e2c); [-1, 1].forEach(function (e) { C.add('gloss', new THREE.SphereGeometry(0.022, 6, 5), [x + k * 0.135 + e * 0.052, 0.665 + (k > 0 ? 0.05 : 0), 0.066], null, BLACK); C.add('gloss', new THREE.SphereGeometry(0.026, 6, 5), [x + k * 0.135 + e * 0.088, 0.615 + (k > 0 ? 0.05 : 0), 0.056], null, 0xf890a0); }); C.add('gloss', box(0.05, 0.013, 0.012), [x + k * 0.135, 0.60 + (k > 0 ? 0.05 : 0), 0.073], null, BLACK); C.add('gloss', cyl(0.012, 0.012, 0.30, 6), [x + k * 0.075, 0.90, 0], [0, 0, k * 0.42], 0x4e8a34); });
    const l = new THREE.SphereGeometry(0.11, 10, 6); l.scale(1.25, 0.5, 0.22); C.add('gloss', l, [x + 0.12, 1.05, 0], [0, 0, 0.35], 0x58a03c); [-1, 1].forEach(function (k) { C.add('gloss', box(0.06, 0.52, 0.05), [x + k * 0.12, 0.27, k * 0.16], [k * 0.42 * -1, 0, 0], 0xd81e2c); }); void flip;
  }
  function barricade(self, s, l0, l1, turn) {
    const c = (l0 + l1) / 2, w = l1 - l0, n = Math.max(1, Math.round(w / 1.6)), g = node(s, c, turn), C = new NM.Collector(), m = mats(self); for (let i = 0; i <= n; i++) cherryStand(C, -w / 2 + w * i / n); put(self, g, C);
    [0.42, 0.82].forEach(function (y) { const q = new THREE.BoxGeometry(w + 0.3, 0.10, 0.035), U = q.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) * w * 1.6); const b = new THREE.Mesh(q, m.stripe); m.stripe.map.wrapS = THREE.RepeatWrapping; b.position.set(0, y, 0.03); b.castShadow = true; g.add(b); }); return g;
  }

  // ================================================================ 工事用信号機：赤と青の2灯、残り秒数、太陽電池
  const COUNT = {};
  function countTex(id) { if (COUNT[id]) { COUNT[id].key = ''; return COUNT[id]; } return (COUNT[id] = newCount()); }
  function newCount() { const c = document.createElement('canvas'); c.width = 224; c.height = 112; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return { c: c, t: t, key: '' }; }
  function drawCount(q, key, a, b, col) { if (q.key === key) return; q.key = key; const g = q.c.getContext('2d'); g.fillStyle = '#080909'; g.fillRect(0, 0, 224, 112); g.textAlign = 'center'; g.textBaseline = 'middle'; if (b) { T(g, a, 54, 58, 34, col, 96); T(g, b, 160, 60, 88, col, 116); } else T(g, a, 112, 58, 48, col, 204); q.t.needsUpdate = true; }
  function signal(self, s, lat, turn) {
    const g = node(s, lat, turn), C = new NM.Collector(), H = 2.35, q = countTex(turn ? 'b' : 'a'); C.add('gloss', box(0.62, 0.55, 0.46), [0, 0.32, -0.05], null, 0xe8eaea); C.add('gloss', box(0.64, 0.10, 0.48), [0, 0.60, -0.05], null, YEL); C.add('trim', cyl(0.045, 0.045, H, 8), [0, H / 2 + 0.3, -0.05], null, 0xd8dcde); [-1, 1].forEach(function (k) { C.add('trim', box(0.05, 0.05, 1.0), [k * 0.32, 0.05, -0.02], null, 0xd8dcde); C.add('gloss', extrudeSide([[-0.2, 0], [-0.22, 0.1], [-0.1, 0.16], [0.1, 0.16], [0.22, 0.1], [0.2, 0]], 0.28, 0.05, 2), [k * 0.32, 0.06, 0.34], null, 0x4a5a48); });
    C.add('trim', box(0.92, 0.03, 0.62), [0, H + 0.95, -0.10], [0.5, 0, 0], 0x14233c); C.add('trim', box(0.96, 0.02, 0.66), [0, H + 0.935, -0.105], [0.5, 0, 0], 0xc8ccd0); C.add('gloss', box(0.44, 0.92, 0.18), [0, H + 0.22, 0.02], null, BLACK); C.add('gloss', box(0.70, 0.37, 0.10), [0, H - 0.50, 0.04], null, BLACK); [0.23, -0.23].forEach(function (y) { const v = new THREE.CylinderGeometry(0.185, 0.185, 0.20, 14, 1, true, PI * 0.5, PI); v.rotateX(PI / 2); C.add('trim', v, [0, H + 0.22 + y, 0.20], null, DARK); }); put(self, g, C);
    const lamp = function (c, e, y) { const m = VW.lamp(c, e), o = new THREE.Mesh(new THREE.CircleGeometry(0.165, 20), m); o.position.set(0, H + 0.22 + y, 0.116); o.userData.ownMat = true; g.add(o); return m; }, R = lamp(0x5a1012, 0xff1c14, 0.23), B = lamp(0x0c4a3a, 0x18ffb0, -0.23), gr = VW.glow(0xff3020, 1.3, 0, H + 0.45, 0.3), gb = VW.glow(0x30ffb8, 1.3, 0, H, 0.3); g.add(gr, gb);
    const pm = new THREE.MeshBasicMaterial({ map: q.t, toneMapped: false }), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.32), pm); pl.position.set(0, H - 0.50, 0.095); pl.userData.ownMat = true; g.add(pl); g.userData.sig = { R: R, B: B, gr: gr, gb: gb, q: q, dir: turn ? -1 : 1 }; return g;
  }

  // ================================================================ 機械
  function crawler(C, L, r, w, x, c) { [-1, 1].forEach(function (s) { const z = L / 2; C.add('trim', extrudeSide([[-z, r * 0.9], [-z + r * 0.25, r * 1.75], [z - r * 0.25, r * 1.75], [z, r * 0.9], [z - r * 0.3, 0.08], [z - r * 0.7, 0.03], [-z + r * 0.7, 0.03], [-z + r * 0.3, 0.08]], w, 0.04, 2), [s * x, 0, 0], null, 0x1a1b1c); for (let i = 0; i < 5; i++) C.add('trim', cyl(r * 0.42, r * 0.42, w + 0.03, 10), [s * x, r * 0.46, -z * 0.62 + i * z * 0.31], [0, 0, PI / 2], 0x54585c); [-1, 1].forEach(function (k) { C.add('gloss', cyl(r * 0.62, r * 0.62, w + 0.04, 12), [s * x, r * 0.92, k * (z - r * 0.72)], [0, 0, PI / 2], c); }); for (let i = 0; i < 16; i++) C.add('trim', box(w + 0.03, 0.035, 0.06), [s * x, r * 1.80, -z * 0.82 + i * z * 0.109], null, 0x2a2b2c); }); }
  // 油圧ショベル：上の部分が左右に少しまわり、腕が土をすくっては、うしろの荷台へ
  function backhoe(self, s, lat, turn) {
    const g = node(s, lat, turn), Y = 0xf0ae1c, C = new NM.Collector(); crawler(C, 2.7, 0.34, 0.40, 0.72, Y); C.add('trim', box(1.1, 0.24, 1.7), [0, 0.50, 0], null, DARK); C.add('gloss', new THREE.BoxGeometry(1.86, 0.34, 0.08), [0, 0.32, -1.62], [0.2, 0, 0], Y); put(self, g, C);
    const up = new THREE.Group(); up.position.y = 0.70; g.add(up); const U = new NM.Collector(); U.add('trim', cyl(0.52, 0.55, 0.14, 18), [0, 0, 0], null, DARK); U.add('gloss', extrudeSide([[-0.35, 0.12], [-0.35, 0.72], [0.2, 0.86], [1.05, 0.84], [1.28, 0.62], [1.30, 0.12]], 1.72, 0.08, 3), null, null, Y); U.add('trim', box(1.76, 0.16, 1.2), [0, 0.16, 0.55], null, 0x2a2d30); for (let i = 0; i < 4; i++) [-1, 1].forEach(function (k) { U.add('trim', box(0.02, 0.03, 0.5), [k * 0.905, 0.42 + i * 0.09, 0.75], null, DARK); }); U.add('trim', cyl(0.045, 0.045, 0.4, 8), [0.55, 1.0, 0.75], null, DARK);
    // 運転室（左前）：柱と窓
    const cx = -0.44, cw = 0.84; [[-1.12, -0.35], [-1.12, 0.35], [0.05, -0.35], [0.05, 0.35]].forEach(function (q, i) { U.add('gloss', box(0.07, 1.42, 0.07), [cx + q[1] * 1.1, 0.86, q[0] + (i < 2 ? 0.05 : 0)], [i < 2 ? 0.05 : 0, 0, 0], Y); }); U.add('gloss', extrudeSide([[-1.14, 1.55], [-1.06, 1.64], [0.02, 1.64], [0.12, 1.55]], cw + 0.08, 0.04, 2), [cx, 0, 0], null, Y); U.add('gloss', box(cw, 0.40, 1.2), [cx, 0.30, -0.54], null, Y); U.add('trim', box(0.42, 0.5, 0.12), [cx, 0.86, -0.28], null, 0x26282a); U.add('trim', box(0.44, 0.10, 0.42), [cx, 0.62, -0.48], null, 0x26282a); U.add('clear', new THREE.PlaneGeometry(cw - 0.06, 1.02), [cx, 1.03, -1.13], [0, PI, 0]); [-1, 1].forEach(function (k) { U.add('clear', new THREE.PlaneGeometry(1.08, 1.0), [cx + k * (cw / 2 - 0.02), 1.04, -0.54], [0, k * PI / 2, 0]); }); put(self, up, U);
    const joint = function (par, y, z, x) { const j = new THREE.Group(); j.position.set(x || 0, y, z); par.add(j); return j; }, arm = function (j, pts, w, c) { const Q = new NM.Collector(); Q.add('gloss', extrudeSide(pts, w, 0.03, 2), null, null, c); return [Q, j]; };
    const bm = joint(up, 0.42, -0.55, 0.26), b = arm(bm, [[0.10, -0.12], [0.06, 0.16], [-1.15, 1.02], [-2.25, 0.60], [-2.32, 0.46], [-1.15, 0.74], [-0.10, -0.10]], 0.26, Y); b[0].add('trim', cyl(0.05, 0.05, 1.05, 8), [0, 0.20, -0.72], [PI / 2 - 0.75, 0, 0], 0xc8ccd0); b[0].add('trim', cyl(0.075, 0.075, 0.7, 8), [0, 0.02, -0.52], [PI / 2 - 0.75, 0, 0], 0x33373a); put(self, bm, b[0]);
    const am = joint(bm, 0.53, -2.26), a = arm(am, [[-0.12, 0.42], [0.16, 0.38], [0.12, -0.2], [0.02, -1.55], [-0.12, -1.55], [-0.16, -0.1]], 0.20, Y); a[0].add('trim', cyl(0.045, 0.045, 0.95, 8), [0, 0.42, 0.55], [PI / 2 + 0.1, 0, 0], 0xc8ccd0); put(self, am, a[0]);
    const bk = joint(am, -1.52, -0.05), k = new NM.Collector(); k.add('gloss', extrudeSide([[-0.10, 0.10], [0.14, 0.08], [0.42, -0.26], [0.36, -0.58], [0.02, -0.70], [-0.02, -0.64], [0.26, -0.50], [0.30, -0.26], [0.06, 0.0]], 0.72, 0.02, 1), null, null, 0x3a3d40); [-1, 1].forEach(function (q) { k.add('gloss', extrudeSide([[-0.10, 0.10], [0.14, 0.08], [0.42, -0.26], [0.36, -0.58], [0.02, -0.68]], 0.03, 0.01, 1), [q * 0.36, 0, 0], null, 0x33363a); }); for (let i = 0; i < 4; i++) k.add('trim', box(0.06, 0.05, 0.16), [-0.27 + i * 0.18, -0.70, -0.04], [0.3, 0, 0], 0xb8bcc0); put(self, bk, k);
    g.userData.work = function (t) { const c = (t * 0.11 + 0.1) % 1, sm = function (a0, a1) { const u = Math.max(0, Math.min(1, (c - a0) / (a1 - a0))); return u * u * (3 - 2 * u); }, dig = sm(0, 0.22) - sm(0.30, 0.46), swing = sm(0.44, 0.60) - sm(0.80, 0.98); up.rotation.y = 0.10 + 0.24 * swing; bm.rotation.x = -0.30 * dig + 0.26 * swing; am.rotation.x = 0.62 * dig - 0.25 * swing + 0.10; bk.rotation.x = -0.9 * sm(0.20, 0.36) + 0.9 * sm(0.64, 0.74) + 0.1 + 0.5 * dig; }; g.userData.work(0); return g;
  }
  // ダンプトラック：荷台に土（冬は雪）
  function dump(self, s, lat, turn, winter) {
    const g = node(s, lat, turn), C = new NM.Collector(), BL = 0x1f4c80, L = 5.6, z0 = -L / 2; C.add('gloss', extrudeSide([[z0 + 0.03, 0.55], [z0 - 0.02, 1.0], [z0 + 0.02, 1.42], [z0 + 0.22, 2.12], [z0 + 0.42, 2.30], [z0 + 1.42, 2.32], [z0 + 1.48, 0.55]], 1.94, 0.08, 3), null, null, BL); const f = VW.facePanel([[z0 + 0.02, 1.44], [z0 + 0.20, 2.06]], 0.86, 1.4, 2.1, 0.07, false); C.add('glass', f); [-1, 1].forEach(function (k) { C.add('glass', VW.sidePanel([[z0 + 0.22, 1.42], [z0 + 0.38, 2.06], [z0 + 1.18, 2.06], [z0 + 1.18, 1.36], [z0 + 0.5, 1.36]], k * 0.985, 3, 0, 1, k)); C.add('head', box(0.26, 0.16, 0.03), [k * 0.72, 0.80, z0 - 0.05]); C.add('trim', box(0.08, 0.34, 0.14), [k * 1.10, 1.78, z0 + 0.1], null, DARK); });
    C.add('trim', box(1.5, 0.10, 0.04), [0, 1.12, z0 - 0.07], null, DARK); C.add('trim', box(1.94, 0.2, 0.14), [0, 0.52, z0 + 0.02], null, 0xd8dcde); C.add('trim', box(0.9, 0.30, L - 0.4), [0, 0.66, 0.1], null, DARK);
    const b0 = z0 + 1.62, b1 = L / 2, bl = b1 - b0; [-1, 1].forEach(function (k) { C.add('gloss', box(0.07, 0.62, bl), [k * 0.98, 1.30, (b0 + b1) / 2], null, BL); for (let i = 0; i < 5; i++) C.add('gloss', box(0.05, 0.58, 0.08), [k * 1.03, 1.28, b0 + 0.2 + i * (bl - 0.4) / 4], null, 0x1a4270); }); C.add('gloss', box(1.96, 1.05, 0.07), [0, 1.50, b0], null, BL); C.add('gloss', box(1.96, 0.62, 0.07), [0, 1.30, b1 - 0.02], null, BL); C.add('gloss', box(1.92, 0.08, bl), [0, 1.0, (b0 + b1) / 2], null, 0x1a4270);
    const heap = new THREE.SphereGeometry(1, 14, 7, 0, PI * 2, 0, PI / 2), A = heap.attributes.position; for (let i = 0; i < A.count; i++) { const r = 0.86 + 0.2 * hash(i * 3.1); A.setXYZ(i, A.getX(i) * 0.93, A.getY(i) * 0.52 * r, A.getZ(i) * bl * 0.48); } heap.computeVertexNormals(); C.add('gloss', heap, [0, 1.32, (b0 + b1) / 2], null, winter ? 0xf2f6fa : 0x4a3c2e);
    [-1, 1].forEach(function (k) { NM.addWheel(C, k * 0.80, 0.42, z0 + 0.88, 0.42, 0.26, false); NM.addWheel(C, k * 0.80, 0.42, L / 2 - 1.05, 0.42, 0.30, true); C.add('gloss', box(0.22, 0.12, 0.03), [k * 0.8, 0.72, L / 2 + 0.03], null, 0xb01818); }); C.add('trim', box(1.9, 0.10, 0.08), [0, 0.52, L / 2 - 0.05], null, 0xd8dcde); C.add('beacon', cyl(0.10, 0.11, 0.17, 10), [0, 2.44, z0 + 0.9]); put(self, g, C); beacon(self, g, 0, 2.44, z0 + 0.9); return g;
  }
  function beacon(self, g, x, y, z) { const m = VW.lamp(0xc87a10, 0xffa018), o = new THREE.Mesh(cyl(0.10, 0.11, 0.17, 10), m), s = VW.glow(0xffb030, 1.7, x, y + 0.05, z); o.position.set(x, y, z); o.userData.ownMat = true; g.add(o, s); (g.userData.beacons = g.userData.beacons || []).push([m, s, hash(x * 7 + z) * 6]); }
  // ロータリー除雪車（冬）：赤い羽根で雪をかきこみ、筒から谷側へ飛ばす
  function rotary(self, s, lat, turn) {
    const g = node(s, lat, turn), C = new NM.Collector(), O = 0xf09a18, R = 0xd42a20, z0 = -2.5; C.add('gloss', extrudeSide([[z0 + 1.3, 0.7], [z0 + 1.25, 1.55], [z0 + 1.4, 2.62], [z0 + 1.6, 2.78], [z0 + 2.9, 2.78], [z0 + 3.0, 1.62], [z0 + 5.0, 1.56], [z0 + 5.1, 0.7]], 1.95, 0.08, 3), null, null, O); C.add('glass', VW.facePanel([[z0 + 1.26, 1.62], [z0 + 1.38, 2.52]], 0.86, 1.6, 2.6, 0.075, false)); [-1, 1].forEach(function (k) { C.add('glass', VW.sidePanel([[z0 + 1.5, 1.62], [z0 + 1.6, 2.5], [z0 + 2.7, 2.5], [z0 + 2.78, 1.62]], k * 0.99, 4, 0, 1, k)); tireAt(C, k * 0.86, 0.55, z0 + 1.95); tireAt(C, k * 0.86, 0.55, z0 + 4.2); for (let i = 0; i < 4; i++) C.add('trim', box(0.02, 0.03, 0.9), [k * 1.0, 1.0 + i * 0.12, z0 + 4.2], null, DARK); });
    C.add('gloss', extrudeSide([[z0 - 0.25, 0.10], [z0 - 0.35, 1.18], [z0 - 0.1, 1.34], [z0 + 0.62, 1.30], [z0 + 0.72, 0.10]], 2.36, 0.03, 1), null, null, O); C.add('trim', box(2.26, 1.02, 0.02), [0, 0.66, z0 - 0.33], null, 0x1c1010); for (let j = 0; j < 2; j++) { C.add('trim', cyl(0.05, 0.05, 2.2, 8), [0, 0.38 + j * 0.52, z0 - 0.38], [0, 0, PI / 2], 0x50545a); for (let i = 0; i < 9; i++) { const t = new THREE.TorusGeometry(0.21, 0.035, 5, 14); C.add('gloss', t, [-1.0 + i * 0.25, 0.38 + j * 0.52, z0 - 0.38], [0, PI / 2 + (i < 4.5 ? 0.42 : -0.42), 0], R); } } C.add('trim', box(2.36, 0.12, 0.06), [0, 0.10, z0 - 0.30], null, 0x55595d);
    C.add('gloss', cyl(0.20, 0.24, 0.9, 12), [0, 1.72, z0 + 0.42], null, O); C.add('gloss', cyl(0.17, 0.20, 0.8, 12), [-0.26, 2.30, z0 + 0.42], [0, 0, 0.75], O); C.add('gloss', box(0.5, 0.26, 0.36), [-0.66, 2.62, z0 + 0.42], [0, 0, 0.25], R); C.add('trim', box(1.4, 0.55, 0.05), [0, 1.10, z0 + 5.12], null, DARK); put(self, g, C); beacon(self, g, -0.6, 2.90, z0 + 2.2); beacon(self, g, 0.6, 2.90, z0 + 2.2); g.userData.plume = [-0.85, 2.72, z0 + 0.42]; return g;
  }
  function tireAt(C, x, y, z) { NM.addWheel(C, x, y, z, 0.55, 0.36, false); const s = x < 0 ? -1 : 1; C.add('gloss', cyl(0.30, 0.30, 0.02, 14), [x + s * 0.19, y, z], [0, 0, PI / 2], 0xf0e8d8); }
  let PL = null;
  function plume(g, at) {      // 谷へ弧をえがいて飛ぶ雪
    const N = 170, q = new THREE.BufferGeometry(), a = new Float32Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = hash(i * 7.7 + k * 3.1); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); q.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    if (!PL) PL = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uP: { value: 1 }, uC: { value: 1 } }, vertexShader: 'attribute vec4 aS; uniform float uT; uniform float uP; varying float vA; void main() { float t = fract(aS.x + uT * 0.62) * 1.75; vec3 v = vec3(-(8.4 + aS.y * 3.0), 6.2 + aS.z * 2.0, (aS.w - 0.5) * 2.4 + 0.8); vec3 p = v * t + vec3(0.0, -5.4 * t * t, 0.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vA = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.9, 1.7, t)); gl_PointSize = clamp(uP * (0.30 + 0.95 * t) * (0.6 + 0.8 * aS.y) / max(1.0, -mv.z), 1.0, 90.0); }', fragmentShader: 'varying float vA; uniform float uC; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(vec3(0.93, 0.96, 1.0) * uC, vA * (1.0 - d) * 0.62)); }' });
    const o = new THREE.Points(q, PL); o.position.set(at[0], at[1], at[2]); o.frustumCulled = false; o.renderOrder = 4; o.userData.sharedMat = true; g.add(o);
  }
  // 投光器：三脚の上の丸い灯り
  function lightTower(self, s, lat) { const g = node(s, lat, 0), C = new NM.Collector(), H = 3.5; C.add('trim', cyl(0.035, 0.05, H, 8), [0, H / 2, 0], null, 0xd8dcde); for (let i = 0; i < 3; i++) { const a = i * 2.094; C.add('trim', cyl(0.025, 0.025, 1.3, 6), [Math.cos(a) * 0.36, 0.5, Math.sin(a) * 0.36], [Math.sin(a) * -0.62, 0, Math.cos(a) * 0.62], 0xd8dcde); } C.add('gloss', box(0.6, 0.5, 0.9), [0.9, 0.25, 0.2], null, ORG); put(self, g, C); const b = new THREE.SphereGeometry(0.42, 16, 12); b.scale(1, 0.8, 1); const m = new THREE.Mesh(b, mats(self).balloon); m.position.y = H + 0.3; g.add(m); const s1 = VW.glow(0xfff0d0, 7.5, 0, H + 0.3, 0); g.add(s1); g.userData.tower = s1; return g; }

  // 路面：車線の中の帯（s0〜s1、横 l0〜l1）
  function strip(g, a, b, l0, l1, mat, y) { const pos = [], uv = [], idx = []; let r = 0; const st = (b - a) / Math.ceil((b - a) / 5); for (let s = a; s <= b + 0.01; s += st) { const p = RT.pointAt(s, l0, {}), q = RT.pointAt(s, l1, {}); pos.push(p.x, p.y + y, p.z, q.x, q.y + y, q.z); uv.push(l0 / 1.6, s / 1.6, l1 / 1.6, s / 1.6); if (r) { const i = r * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); } r++; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; g.add(m); return m; }
  function mound(self, s, lat, w, h, d, mat) { const q = new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), A = q.attributes.position; for (let i = 0; i < A.count; i++) { const r = 0.84 + 0.3 * hash(i * 5.3 + s); A.setXYZ(i, A.getX(i) * w * r, A.getY(i) * h * r, A.getZ(i) * d * r); } q.computeVertexNormals(); const g = node(s, lat, 0), m = new THREE.Mesh(q, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return g; }

  // ================================================================ 1区画（100 m）
  function build(self, group, k) {
    const s0 = k * CH, s1 = s0 + CH; if (s1 < W.notice[0] - 10 || s0 > W.t1 + 40) return; const winter = self.season === 'winter', m = mats(self), g = new THREE.Group(); g.userData.roadwork = true; group.add(g);
    const at = function (s, fn) { if (s >= s0 && s < s1) { const o = fn(); if (o && o.isObject3D && o.parent !== g) g.add(o); } };
    W.notice.forEach(function (s, i) { at(s, function () { return board(self, s, -(edge(s, -1) + 0.75), 1.2, 1.6, noticeTex(i ? 100 : 300, winter), 1.0); }); });
    at(W.sA - 12, function () { return board(self, W.sA - 12, -(edge(W.sA, -1) + 0.62), 1.0, 1.34, greetTex(winter), 1.0); });
    at(W.sA, function () { strip(g, W.sA - 0.45, W.sA, -edge(W.sA, -1) + 0.3, -0.12, m.paint, 0.022); return board(self, W.sA - 1.4, -(edge(W.sA, -1) - (winter ? 0.58 : 0.22)), 0.62, 0.87, stopTex(), 0.30); });
    at(W.sA + 1, function () { return signal(self, W.sA + 1, -(edge(W.sA, -1) - (winter ? 0.50 : 0.12)), 0); });
    at(W.sB, function () { strip(g, W.sB, W.sB + 0.45, 0.12, edge(W.sB, 1) - 0.3, m.paint, 0.022); return signal(self, W.sB - 1, edge(W.sB, 1) + 0.5, PI); });
    at(W.t1 + 16, function () { return board(self, W.t1 + 16, -(edge(W.t1, -1) + 0.75), 1.1, 1.1, endTex(), 1.0); });
    cones(self, g, s0, s1);
    // 右へ寄る向きを知らせる、電光の矢印板（車線の中）
    [W.t0 + 11, W.a - 4].forEach(function (s, i) { at(s, function () { const lat = (RW.coneX(s) - edge(s, -1)) / 2 - (i ? 0.25 : 0.1), q = node(s, lat, 0), t = arrowTex(), mt = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1, roughness: 0.5 }), w = i ? 1.5 : 1.1, h = w * 0.583, o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); mt.toneMapped = false; o.position.y = 0.72 + h / 2; o.userData.ownMat = true; q.add(o); const C = new NM.Collector(); C.add('trim', box(w + 0.08, h + 0.08, 0.06), [0, 0.72 + h / 2, -0.035], null, YEL); [-1, 1].forEach(function (k2) { C.add('trim', box(0.05, 0.75, 0.05), [k2 * w * 0.4, 0.37, -0.04], null, 0xd0d4d6); C.add('trim', box(0.05, 0.05, 0.8), [k2 * w * 0.4, 0.04, -0.04], null, 0xd0d4d6); }); put(self, q, C); q.userData.arrow = mt; return q; }); });
    const e = edge(W.a, -1); at(W.a + 1.5, function () { return barricade(self, W.a + 1.5, -e + 0.35, -0.62, 0); }); at(W.b + 1, function () { return barricade(self, W.b + 1, -e + 0.35, -0.62, PI); });
    const mid = (-e - 0.12) / 2;
    if (!winter) {
      const p0 = W.a + 14, p1 = W.b - 10, a = Math.max(s0, p0), b = Math.min(s1, p1); if (b > a) strip(g, a, b, -e + 0.55, -0.62, m.fresh, 0.016);      // 打ちかえた黒い舗装
      const q0 = W.a + 36, q1 = W.a + 46, qa = Math.max(s0, q0), qb = Math.min(s1, q1); if (qb > qa) strip(g, qa, qb, -e + 0.75, -0.85, m.soil, 0.020);      // 掘ったところ
      at(W.a + 21, function () { return dump(self, W.a + 21, mid - 0.05, PI, false); }); at(W.a + 30, function () { return backhoe(self, W.a + 30, mid - 0.1, PI); }); at(W.a + 48.5, function () { return mound(self, W.a + 48.5, -e + 0.95, 0.75, 0.62, 1.3, m.soil); }); at(W.b - 7, function () { return lightTower(self, W.b - 7, -e + 0.7); });
    } else {
      at(W.a + 30, function () { const o = rotary(self, W.a + 30, mid - 0.05, 0); plume(o, o.userData.plume); return o; }); at(W.a + 17, function () { return dump(self, W.a + 17, mid - 0.05, 0, true); });
      for (let s = W.a + 25; s < W.a + 40; s += 1.9) at(s, function () { return mound(self, s, -e - 0.55, 0.9 + 0.2 * hash(s), 1.15 + 0.35 * hash(s + 2), 1.5, m.snow); }); [W.a + 37, W.a + 38.5].forEach(function (s, i) { at(s, function () { return mound(self, s, mid + (i ? 0.5 : -0.7), 1.1, 0.75, 1.2, m.snow); }); }); at(W.b - 7, function () { return lightTower(self, W.b - 7, -e + 0.7); });
    }
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) { const group = origChunk.call(this, k); try { build(this, group, k); } catch (e) { if (G.console) console.error(e); } return group; };

  // ================================================================ 毎フレーム
  let FLAG = null;
  function flag(self) {
    if (FLAG) { if (!FLAG.parent) self.scene.add(FLAG); return FLAG; } FLAG = new THREE.Group(); FLAG.rotation.order = 'YXZ'; const rod = new THREE.Mesh(cyl(0.012, 0.012, 0.85, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.6 })); rod.position.y = -0.86; FLAG.add(rod);
    const cl = new THREE.PlaneGeometry(0.58, 0.46, 6, 1); cl.translate(0.30, -1.04, 0); const mt = new THREE.MeshStandardMaterial({ color: 0xe0231c, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x200404 }), m = new THREE.Mesh(cl, mt); m.castShadow = true; FLAG.add(m); FLAG.userData = { mat: mt, geo: cl }; self.scene.add(FLAG); return FLAG;
  }
  function animate(self, sim, dt) {
    const st = sim.st, d = W.sA - st.s, near = d < 620 && st.s < W.t1 + 160, t = self.time || 0, night = !!self._night, on = !sim.practice; let F = FLAG;
    if (!near || !on) { if (F) F.visible = false; if (self._people) self._people.extra2 = null; if (on || !near) return; }
    if (FM) { FM.uniforms.uT.value = t; FM.uniforms.uP.value = self.r.getPixelRatio() * (self.r.domElement.clientHeight || 400); FM.uniforms.uK.value = night ? 1.1 : 0.75; } if (PL) { PL.uniforms.uT.value = t; PL.uniforms.uP.value = self.r.getPixelRatio() * (self.r.domElement.clientHeight || 400); PL.uniforms.uC.value = night ? 0.42 : 1; }
    const w = sim._work, s1 = RW.state(sim, 1), s2 = RW.state(sim, -1); let knock = false; if (w) { if (w.hit > (w.seen || 0)) knock = true; w.seen = w.hit; }
    if (M && M.balloon) M.balloon.emissiveIntensity = night ? 3.2 : 0.25;
    self.chunks.forEach(function (grp) { grp.children.forEach(function (g) {
      if (!g.userData.roadwork) return; g.visible = on; if (!on) return;
      g.children.forEach(function (o) {
        const u = o.userData;
        if (u.sig) { const q = u.sig, s = q.dir > 0 ? s1 : s2, red = s === 2, yel = s === 1; q.R.emissiveIntensity = red || (yel && t % 0.6 < 0.3) ? 3 : 0.05; q.B.emissiveIntensity = s === 0 ? 2.6 : 0.05; q.gr.material.opacity = red ? (night ? 0.8 : 0.5) : 0; q.gb.material.opacity = s === 0 ? (night ? 0.8 : 0.5) : 0; const n = Math.max(1, Math.ceil(w ? w.est : 1)); if (q.dir > 0 && red) drawCount(q.q, 'r' + n, 'あと', String(n), '#ff4a30'); else drawCount(q.q, 's' + s, s === 0 ? '通行できます' : (s === 1 ? '止まれ' : '待機中'), null, s === 0 ? '#38ffb8' : '#ff4a30'); }
        else if (u.arrow) u.arrow.emissiveIntensity = t % 1.1 < 0.66 ? 1.35 : 0.18;
        else if (u.work) u.work(t);
        else if (u.tower) u.tower.material.opacity = night ? 0.5 : 0;
        if (u.beacons) u.beacons.forEach(function (b) { const k = Math.pow(Math.max(0, Math.sin(t * 6 + b[2])), 3); b[0].emissiveIntensity = 0.3 + 3 * k; b[1].material.opacity = k * (night ? 0.95 : 0.55); });
        if (u.cones) { let dirty = false; if (knock) { let best = null, bd = 6; u.cones.forEach(function (c) { const q = Math.abs(c.s - (st.s + 1.6)); if (c.t == null && q < bd) { bd = q; best = c; } }); if (best) best.t = 0; } u.cones.forEach(function (c, i) { if (c.t != null && c.t < 0.8) { c.t += dt; setCone(o, i, c, c.t); dirty = true; } else if (c.t != null && d > 200) { c.t = null; setCone(o, i, c, null); dirty = true; } }); if (dirty) o.instanceMatrix.needsUpdate = true; }
      });
    }); });
    // 人：停止線のわきの誘導員と、車線の中の作業員
    const X = self._people ? (self._people.extra2 = []) : null; if (!X || d > 260) { if (F) F.visible = false; return; } const winter = self.season === 'winter', e = edge(W.sA, -1), go = s1 === 0;
    const gd = { kind: 'act', s: W.sA + 3.4, lat: -(e - (winter ? 0.62 : 0.02)), ph: 0, v: 0, sc: 1, ct: 0x2f4a86, cl: 0x24324e, skin: 0xe8c4a8, yaw: PI, hat: 0xf8f8f4, vest: 0xf2e02a, bow: go ? 0.06 + 0.04 * Math.sin(t * 3) : 0, arm: go ? [1.25 + 0.25 * Math.sin(t * 5), 0.35 + 0.55 * Math.sin(t * 5), 0.05, 0.05] : [0.10, 1.42 + 0.05 * Math.sin(t * 2.2), 0.05, 0.05] }; X.push(gd);
    if (!winter) X.push({ kind: 'act', s: W.a + 40 + Math.sin(t * 0.35) * 1.6, lat: -e + 1.05, ph: t * 2, v: 0, sc: 0.98, ct: 0x7a8a6a, cl: 0x4a5a48, skin: 0xd8b090, yaw: 1.1, hat: 0xf6c81e, vest: 0xf27a1e, bow: 0.42 + 0.06 * Math.sin(t * 2.6), arm: [0.95 + 0.22 * Math.sin(t * 2.6), 0.0, 0.7 + 0.3 * Math.sin(t * 2.6), 0.0] }, { kind: 'act', s: W.a + 44.5, lat: -e + 0.7, ph: 0, v: 0, sc: 1.02, ct: 0x5a7a9a, cl: 0x2e3a4e, skin: 0xe8c4a8, yaw: 0.5, hat: 0xf8f8f4, vest: 0xf2e02a, arm: [0.9, -0.25, 0.9, -0.25] }, { kind: 'act', s: W.b - 13, lat: -e + 1.3, ph: 0, v: 0, sc: 0.96, ct: 0x8a7a5a, cl: 0x4a4438, skin: 0xd8b090, yaw: 2.2, hat: 0xf6c81e, vest: 0xf27a1e, bow: 0.25, arm: [0.6 + 0.2 * Math.sin(t * 1.7), 0.1, 1.0 + 0.2 * Math.sin(t * 1.7 + 1), 0.05] });
    else X.push({ kind: 'act', s: W.a + 47, lat: -e + 1.2, ph: 0, v: 0, sc: 1, ct: 0x7a2e2e, cl: 0x2e3a4e, skin: 0xe8c4a8, yaw: PI * 0.96, hat: 0xf6c81e, vest: 0xf27a1e, arm: [2.6 + 0.25 * Math.sin(t * 4), 0.3, 2.6 - 0.25 * Math.sin(t * 4), 0.3] });
    // 誘導員の旗：赤（止まれ）は横に出して下げ、白（進め）は大きく振る
    F = flag(self); F.visible = true; const p = RT.pointAt(gd.s, gd.lat, {}), yaw = -p.h + PI, cy = Math.cos(yaw), sy = Math.sin(yaw), lx = -0.225, ly = 0.84 + 0.53 * Math.cos(gd.bow), lz = -0.53 * Math.sin(gd.bow); F.position.set(p.x + lx * cy + lz * sy, p.y + ly, p.z - lx * sy + lz * cy); F.rotation.set(gd.arm[0], yaw, -(0.06 + gd.arm[1]), 'YXZ'); F.userData.mat.color.setHex(go ? 0xf6f6f2 : 0xe0231c); F.userData.mat.emissive.setHex(go ? 0x101010 : 0x300505);
    const A = F.userData.geo.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i); A.setZ(i, Math.sin(t * (go ? 9 : 3) - x * 6) * 0.10 * x * (go ? 1.4 : 0.7)); } A.needsUpdate = true;
  }
  const origRender = P.render;
  P.render = function (sim, dt, opts) { try { if (sim && sim.st) animate(this, sim, Math.min(dt || 0, 0.1)); } catch (e) { if (!this._rwErr) { this._rwErr = true; if (G.console) console.error(e); } } return origRender.apply(this, arguments); };
  // 出発前の用意：初めて見えるときに引っかからないよう、光の粒と雪煙の材質だけ先に場面へ入れて組み立てる（置いたものはすぐ片づける）
  function prepare(self, sim) {
    mats(self); if (!sim || !RW.active(sim) || !self.r.compile) return; const g = new THREE.Group(); g.visible = false; g.add(flashers([[CL[0], 0]])); if (sim.st.season === 'winter') plume(g, [0, 0, 0]); self.scene.add(g); try { self.r.compile(self.scene, self.camera); } finally { self.scene.remove(g); g.children.forEach(function (o) { o.geometry.dispose(); }); }
  }
  R13.roadworkView = { build: build, animate: animate, prepare: prepare };
})(typeof window !== 'undefined' ? window : globalThis);
