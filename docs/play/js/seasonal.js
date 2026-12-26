/* seasonal.js — 四季の飾り（すべてコードで作った形。写真や既存の素材は使っていない）
   ・春：農家の庭先の鯉のぼりと、最上川の上に張った鯉のぼりの列
   ・夏：七日町の歩道にぼんぼり、街路灯に花笠
   ・秋：田んぼに かかし（杭掛けは renderer.js）
   ・冬：雪だるま・かまくら、七日町の街路樹のイルミネーション、月山道路の道の駅のそばの雪灯り
   置き場所は、city.js（街路灯・街路樹）と townscape.js（家の庭）が区間を作るときに this._deco へ書きこむ。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE; if (!R13 || !R13.Renderer || !R13.renderer || !THREE) return;
  const RT = R13.route, P = R13.Renderer.prototype, X = R13.crossroads, JP = '"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans","Yu Gothic","Meiryo",sans-serif';
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function lin(hex) { return new THREE.Color().setHex(hex).convertSRGBToLinear(); }
  const gy = function (s, lat) { return R13.Renderer.groundY(s, lat); };
  const edge = function (s, side) { return RT.edgeW(Math.max(0, Math.min(RT.TOTAL - 1, s)), side) + RT.SHOULDER; };

  // ================================================================ 絵（1枚にまとめる）
  const AW = 512, REG = {}; let AT = null;
  function atlas() {
    if (AT) return AT; const c = document.createElement('canvas'); c.width = c.height = AW; const g = c.getContext('2d'); g.clearRect(0, 0, AW, AW);
    const reg = function (id, x, y, w, h) { REG[id] = [(x + 1) / AW, 1 - (y + h - 1) / AW, (w - 2) / AW, (h - 2) / AW]; }; g.textAlign = 'center'; g.textBaseline = 'middle';
    reg('white', 0, 0, 16, 16); g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16);
    // 鯉：頭が左。黒・赤・青
    [['kuro', '#23262e', '#5d6472', '#d8dce2'], ['aka', '#c81e2a', '#ee7a74', '#fbe6e0'], ['ao', '#1b57b4', '#6ca4e4', '#dfeaf8']].forEach(function (k, i) {
      const y = 20 + i * 68, w = 300, h = 64; reg(k[0], 0, y, w, h); g.save(); g.beginPath(); g.rect(0, y, w, h); g.clip(); g.fillStyle = k[1]; g.fillRect(0, y, w, h); g.fillStyle = k[3]; g.fillRect(0, y + 50, w, 14); g.fillRect(0, y, 7, h);
      for (let q = 0; q < 12; q++) for (let r = 0; r < 4; r++) { g.strokeStyle = k[2]; g.lineWidth = 3; g.beginPath(); g.arc(78 + q * 15 + (r % 2) * 7, y + 7 + r * 12, 9, -1.2, 1.2); g.stroke(); }
      g.fillStyle = k[3]; g.beginPath(); g.moveTo(66, y); g.quadraticCurveTo(80, y + 32, 66, y + 64); g.lineTo(60, y + 64); g.quadraticCurveTo(74, y + 32, 60, y); g.fill();      // えら
      [18, 46].forEach(function (v) { g.fillStyle = '#fff'; g.beginPath(); g.arc(34, y + v, 13, 0, 6.3); g.fill(); g.fillStyle = '#e8b21c'; g.beginPath(); g.arc(34, y + v, 9.5, 0, 6.3); g.fill(); g.fillStyle = '#101216'; g.beginPath(); g.arc(33, y + v, 6.5, 0, 6.3); g.fill(); });
      g.fillStyle = k[3]; for (let q = 0; q < 6; q++) g.fillRect(262, y + 4 + q * 10, 38, 4); g.restore();
    });
    // 吹き流し：5色
    reg('fuki', 0, 226, 200, 60); ['#2f9a58', '#e6b81e', '#d42c34', '#f6f6f4', '#5a3a94'].forEach(function (q, i) { g.fillStyle = q; g.fillRect(0, 226 + i * 12, 200, 12); });
    // 花笠：編んだ笠に紅い花
    reg('kasa', 308, 0, 200, 200); g.save(); g.translate(408, 100); g.fillStyle = '#e2c78c'; g.beginPath(); g.arc(0, 0, 97, 0, 6.3); g.fill();
    for (let i = 0; i < 60; i++) { g.strokeStyle = i % 2 ? 'rgba(120,86,40,.55)' : 'rgba(250,236,200,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 0.1047) * 97, Math.sin(i * 0.1047) * 97); g.stroke(); }
    [40, 66, 92].forEach(function (r) { g.strokeStyle = 'rgba(110,78,36,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.stroke(); });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4, x = Math.cos(a) * 58, y = Math.sin(a) * 58; g.fillStyle = '#2e7a40'; g.beginPath(); g.ellipse(x + 17, y + 8, 15, 7, 0.5, 0, 6.3); g.fill(); g.fillStyle = '#d3202e'; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.047) * 11, y + Math.sin(q * 1.047) * 11, 9, 0, 6.3); g.fill(); } g.fillStyle = '#f29a92'; g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill(); }
    g.fillStyle = '#d3202e'; g.beginPath(); g.arc(0, 0, 15, 0, 6.3); g.fill(); g.restore();
    // ぼんぼりの紙（花・まつりの字）
    reg('bon', 308, 206, 96, 128); { const q = g.createLinearGradient(0, 206, 0, 334); q.addColorStop(0, '#f8e2c0'); q.addColorStop(0.5, '#fff6e2'); q.addColorStop(1, '#f6d8b4'); g.fillStyle = q; g.fillRect(308, 206, 96, 128); g.fillStyle = '#c81e2a'; g.fillRect(308, 206, 96, 10); g.fillRect(308, 324, 96, 10); g.font = '900 34px ' + JP; g.fillText('花', 356, 240); g.fillText('笠', 356, 274); g.font = '800 18px ' + JP; g.fillText('まつり', 356, 306); }
    // かかしの顔（へのへのもへじ）
    reg('kao', 410, 206, 96, 96); g.fillStyle = '#f2ead8'; g.fillRect(410, 206, 96, 96); g.fillStyle = '#2a2420'; g.font = '700 26px ' + JP; [['へ', -20, -26], ['へ', 20, -26], ['の', -20, -8], ['の', 20, -8], ['も', 0, 8], ['へ', 0, 28]].forEach(function (q) { g.fillText(q[0], 458 + q[1], 254 + q[2]); });
    // かすり・格子の着物
    reg('gara', 410, 306, 96, 64); g.fillStyle = '#ffffff'; g.fillRect(410, 306, 96, 64); g.fillStyle = 'rgba(40,50,80,.55)'; for (let i = 0; i < 6; i++) { g.fillRect(410 + i * 16, 306, 5, 64); g.fillRect(410, 306 + i * 16, 96, 5); }
    // かまくらの入口：奥のろうそく
    reg('kama', 0, 292, 128, 160); { const q = g.createRadialGradient(64, 418, 4, 64, 400, 120); q.addColorStop(0, '#ffd890'); q.addColorStop(0.3, '#d8883a'); q.addColorStop(0.75, '#5a3420'); q.addColorStop(1, '#2c2a34'); g.save(); g.beginPath(); g.moveTo(0, 452); g.lineTo(0, 356); g.arc(64, 356, 64, Math.PI, 0); g.lineTo(128, 452); g.closePath(); g.clip(); g.fillStyle = q; g.fillRect(0, 292, 128, 160); g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(64, 412, 5, 11, 0, 0, 6.3); g.fill(); g.fillStyle = '#e8dcc8'; g.fillRect(60, 422, 8, 16); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; AT = t; return t;
  }

  // ================================================================ 部品をまとめて1つの形に
  function Merge() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; }
  Merge.prototype.add = function (geo, m, hex, reg, wave) {      // reg：絵の名前（なければ色だけ）、wave：[付け根の x, 長さ, 位相]
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes, N = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), R = REG[reg || 'white'], col = lin(hex);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); if (wave) this.w.push(Math.max(0, (Math.abs(v.x - wave[0])) / wave[1]), wave[2] || 0); else this.w.push(0, 0);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b);
      this.u.push(R[0] + (reg ? a.uv.getX(i) : 0.5) * R[2], R[1] + (reg ? a.uv.getY(i) : 0.5) * R[3]);
    } return this;
  };
  Merge.prototype.geo = function (wave) { const g = new THREE.BufferGeometry(), f = function (a, n) { return new THREE.Float32BufferAttribute(a, n); }; g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); if (wave) g.setAttribute('aW', f(this.w, 2)); return g; };
  const E = new THREE.Euler(), Q = new THREE.Quaternion();
  function T(x, y, z, sx, sy, sz, rx, ry, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)).clone(), new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); }
  let BASE = null; const SHAPE = {};
  function base() { if (!BASE) BASE = { ball: new THREE.SphereGeometry(1, 14, 10), dot: new THREE.SphereGeometry(1, 6, 5), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 14, 1, true), hat: new THREE.CylinderGeometry(0.8, 1, 1, 12), box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, 0.22, 6, 14), quad: new THREE.PlaneGeometry(1, 1) }; return BASE; }
  // 笠：浅い円すい。絵は真上から貼る
  function kasaGeo(r, h) { const g = new THREE.BufferGeometry(), p = [], u = [], n = [], N = 18; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; [[0, 0, h], [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0]].forEach(function (q) { p.push(q[0], q[1], q[2]); u.push(0.5 + q[0] / r * 0.49, 0.5 + q[1] / r * 0.49); n.push(q[0] * h / r, q[1] * h / r, 1); }); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g; }
  // 鯉：口の輪から尾びれまで、筒を細くしていく（+x が尾）
  function carpGeo(L, r) {
    const g = new THREE.BufferGeometry(), p = [], u = [], n = [], idx = [], NX = 9, NA = 8, prof = [[0, 0.86], [0.10, 1], [0.32, 1.02], [0.55, 0.84], [0.74, 0.55], [0.84, 0.36], [0.90, 0.44], [0.96, 0.62], [1, 0.74]];
    for (let i = 0; i < NX; i++) for (let j = 0; j <= NA; j++) { const a = j / NA * 6.2832, q = prof[i], flat = q[0] > 0.8 ? 0.22 : (q[0] > 0.5 ? 0.62 : 0.86); p.push(q[0] * L, Math.sin(a) * r * q[1], Math.cos(a) * r * q[1] * flat); n.push(0, Math.sin(a), Math.cos(a)); u.push(q[0], 0.5 + 0.5 * Math.sin(a)); }
    for (let i = 0; i + 1 < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); return g;
  }
  function shape(id) {
    if (SHAPE[id]) return SHAPE[id]; atlas(); const B = base(), M = new Merge(); let wave = false;
    if (id === 'daruma0' || id === 'daruma1') {      // 雪だるま（2段）。バケツの帽子・炭の目・にんじんの鼻・マフラー・枝の手。正面は +z
      M.add(B.ball, T(0, 0.36, 0, 0.48, 0.44, 0.48), 0xf4f7fc).add(B.ball, T(0, 0.98, 0, 0.34, 0.32, 0.34), 0xf8fafe);
      M.add(B.hat, T(0.02, 1.36, -0.02, 0.21, 0.26, 0.21, 0, 0, 0.12), id === 'daruma0' ? 0xd03a30 : 0x2f6fc0).add(B.cyl, T(0.03, 1.50, -0.02, 0.17, 0.02, 0.17, 0, 0, 0.12), id === 'daruma0' ? 0xa82a22 : 0x24569a);
      [-0.12, 0.12].forEach(function (x) { M.add(B.dot, T(x, 1.06, 0.31, 0.04, 0.045, 0.03), 0x1a1a1e); }); M.add(B.cone, T(0, 0.98, 0.42, 0.045, 0.24, 0.045, Math.PI / 2, 0, 0), 0xf07a1c);
      [-0.11, -0.04, 0.04, 0.11].forEach(function (x) { M.add(B.dot, T(x, 0.86 + x * x * 3.4, 0.325, 0.018, 0.018, 0.015), 0x1a1a1e); }); M.add(B.ring, T(0, 0.735, 0, 0.27, 0.27, 0.42, Math.PI / 2, 0, 0), id === 'daruma0' ? 0x2e8a5a : 0xe0a820).add(B.box, T(0.17, 0.55, 0.40, 0.10, 0.34, 0.04, 0.25, 0, 0.06), id === 'daruma0' ? 0x2e8a5a : 0xe0a820);
      [0.48, 0.30].forEach(function (y) { M.add(B.dot, T(0, y, 0.465, 0.03, 0.03, 0.02), 0x1a1a1e); }); [-1, 1].forEach(function (d) { M.add(B.cyl, T(d * 0.62, 0.66, 0.02, 0.016, 0.52, 0.016, 0, 0, -d * 1.0), 0x5a4230).add(B.cyl, T(d * 0.80, 0.84, 0.02, 0.011, 0.2, 0.011, 0, 0, -d * 0.3), 0x5a4230); });
    } else if (id === 'kamakura') {      // かまくら：正面は +z
      const g = new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, 0, Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + (hash(Math.round(a.getX(i) * 9) + Math.round(a.getZ(i) * 9) * 7 + Math.round(a.getY(i) * 9) * 3) - 0.5) * 0.07; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } g.computeVertexNormals();
      M.add(g, T(0, -0.05, 0, 1.62, 1.72, 1.62), 0xeef3fa).add(B.box, T(-0.50, 0.55, 1.40, 0.20, 1.15, 0.5, 0, 0.1, 0), 0xe6edf6).add(B.box, T(0.50, 0.55, 1.40, 0.20, 1.15, 0.5, 0, -0.1, 0), 0xe6edf6).add(B.box, T(0, 1.18, 1.36, 1.16, 0.26, 0.5), 0xeaf0f8);
    } else if (id === 'kakashi') {      // かかし：正面は +z
      M.add(B.cyl, T(0, 0.95, 0, 0.03, 1.9, 0.03), 0x8a6a42).add(B.cyl, T(0, 1.32, 0, 0.026, 1.5, 0.026, 0, 0, Math.PI / 2), 0x8a6a42);
      M.add(B.box, T(0, 1.10, 0, 0.44, 0.66, 0.20), 0xffffff, 'gara').add(B.box, T(-0.40, 1.32, 0, 0.44, 0.22, 0.16), 0xffffff, 'gara').add(B.box, T(0.40, 1.32, 0, 0.44, 0.22, 0.16), 0xffffff, 'gara').add(B.box, T(0, 0.74, 0, 0.50, 0.14, 0.22), 0x3c4a78);
      M.add(B.ball, T(0, 1.66, 0, 0.19, 0.21, 0.18), 0xe8dfca).add(B.quad, T(0, 1.655, 0.185, 0.30, 0.32, 1), 0xffffff, 'kao').add(kasaGeo(0.40, 0.17), T(0, 1.78, 0, 1, 1, 1, -Math.PI / 2 + 0.10, 0, 0), 0xe0c48a, null);
      [-0.70, 0.70].forEach(function (x) { M.add(B.cone, T(x, 1.32, 0, 0.055, 0.2, 0.055, 0, 0, x < 0 ? -Math.PI / 2 : Math.PI / 2), 0xd8bc78); });
    } else if (id === 'hat') {          // 街路灯の花笠：2枚とリボン。+z が正面（裏からも見える）
      [-0.42, 0.42].forEach(function (x) { M.add(kasaGeo(0.40, 0.15), T(x, 5.72, 0.06), 0xffffff, 'kasa').add(kasaGeo(0.40, 0.15), T(x, 5.72, -0.06, 1, 1, 1, 0, Math.PI, 0), 0xffffff, 'kasa'); [-0.05, 0.05].forEach(function (o) { M.add(B.quad, T(x + o, 5.13, 0, 0.05, 0.42, 1, 0, 0, o * 1.6), 0xd3202e); }); });
    } else if (id === 'bonPost') {      // ぼんぼりの柱と屋根
      M.add(B.box, T(0, 0.62, 0, 0.07, 1.24, 0.07), 0x7a3a26).add(B.box, T(0, 0.03, 0, 0.34, 0.06, 0.34), 0x5a3422).add(B.box, T(0, 1.26, 0, 0.36, 0.05, 0.36), 0x9a2c22).add(B.box, T(0, 1.82, 0, 0.40, 0.04, 0.40), 0x9a2c22).add(new THREE.ConeGeometry(0.30, 0.15, 4, 1), T(0, 1.91, 0, 1, 1, 1, 0, Math.PI / 4, 0), 0x4a4e56).add(kasaGeo(0.135, 0.05), T(0, 1.90, 0.20, 1, 1, 1, -0.5, 0, 0), 0xffffff, 'kasa').add(kasaGeo(0.135, 0.05), T(0, 1.90, -0.20, 1, 1, 1, 0.5, Math.PI, 0), 0xffffff, 'kasa');
    } else if (id === 'bonLamp') {
      [0, 1, 2, 3].forEach(function (i) { const a = i * Math.PI / 2; M.add(B.quad, T(Math.sin(a) * 0.155, 1.545, Math.cos(a) * 0.155, 0.31, 0.52, 1, 0, a, 0), 0xffffff, 'bon'); });
    } else if (id === 'kamaDoor') { M.add(B.quad, T(0, 0.55, 1.60, 0.82, 1.10, 1), 0xffffff, 'kama'); } else if (id === 'nobori') {      // 鯉のぼり：竿・矢車・吹き流し・3匹。+x が風下
      wave = true; M.add(B.cyl, T(0, 4.3, 0, 0.05, 8.6, 0.05), 0xb8bcc0).add(B.dot, T(0, 8.7, 0, 0.13, 0.13, 0.13), 0xe0b030); for (let i = 0; i < 8; i++) { const a = i * 0.7854; M.add(B.quad, T(Math.cos(a) * 0.22, 8.42 + Math.sin(a) * 0.22, 0.07, 0.30, 0.09, 1, 0, 0, a), 0xe0b030); }
      const s = new THREE.CylinderGeometry(0.20, 0.17, 1, 8, 6, true); s.rotateZ(Math.PI / 2); M.add(s, T(1.36, 7.95, 0, 2.5, 1, 1), 0xffffff, 'fuki', [0.1, 2.5, 0]);
      [['kuro', 7.15, 3.6, 0.34], ['aka', 6.25, 3.0, 0.29], ['ao', 5.5, 2.4, 0.24]].forEach(function (q, i) { M.add(carpGeo(q[2], q[3]), T(0.12, q[1], 0), 0xffffff, q[0], [0.1, q[2], 1 + i]); });
    } else if (id === 'carps') {      // 川を渡る鯉：張った綱に、18匹（+z の向きに並ぶ）
      wave = true; const N = 18, D = 2.6; for (let i = 0; i < N; i++) { const z = (i - (N - 1) / 2) * D, t = z / (N * D / 2), y = 1.9 * t * t, L = 2.5 + 0.6 * hash(i * 3.7); M.add(carpGeo(L, 0.27), T(0.1, y - 0.42, z), 0xffffff, ['kuro', 'aka', 'ao'][(i * 2 + (i >> 2)) % 3], [0.1, L, i * 0.9]).add(B.cyl, T(0, y - 0.1, z, 0.012, 0.42, 0.012), 0xd8dce0); if (i < N - 1) { const z2 = z + D, t2 = z2 / (N * D / 2), y2 = 1.9 * t2 * t2, len = Math.hypot(D, y2 - y); M.add(B.cyl, T(0, (y + y2) / 2 + 0.1, (z + z2) / 2, 0.016, len, 0.016, Math.PI / 2 - Math.atan2(y2 - y, D), 0, 0), 0x3a4048); } }
    }
    return (SHAPE[id] = M.geo(wave));
  }

  // ================================================================ 材質
  let MT = null; const U = { t: { value: 0 }, lit: { value: 0 }, px: { value: 1 } };
  function mats() {
    if (MT) return MT; const map = atlas(); MT = {};
    MT.solid = new THREE.MeshStandardMaterial({ map: map, vertexColors: true, alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide });
    MT.glow = new THREE.MeshStandardMaterial({ map: map, vertexColors: true, alphaTest: 0.4, roughness: 0.9, emissive: 0xffc27a, emissiveMap: map, emissiveIntensity: 0, side: THREE.DoubleSide });
    MT.cloth = new THREE.MeshStandardMaterial({ map: map, vertexColors: true, alphaTest: 0.4, roughness: 0.75, side: THREE.DoubleSide });
    MT.cloth.onBeforeCompile = function (sh) { sh.uniforms.uT = U.t; sh.vertexShader = 'attribute vec2 aW; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float w = aW.x, ph = aW.y * 1.7 + (instanceMatrix[3].x + instanceMatrix[3].z) * 0.05; if (w > 0.0) { transformed.y += sin(w * 5.0 - uT * 4.2 + ph) * 0.26 * w - w * w * 0.34; transformed.z += sin(w * 4.0 - uT * 3.1 + ph * 1.3) * 0.34 * w; } }'); }; MT.cloth.customProgramCacheKey = function () { return 'koi'; };
    // 光の粒：イルミネーションと雪灯り（aA：x＝またたきの位相、y＝大きさ、z＝ろうそくなら1）
    MT.dots = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.t, uL: U.lit, uP: U.px }, vertexShader: 'attribute vec3 aA; attribute vec3 aC; uniform float uT, uP; varying vec3 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float tw = aA.z > 0.5 ? 0.82 + 0.18 * sin(uT * (7.0 + aA.x * 5.0) + aA.x * 40.0) : 0.55 + 0.45 * sin(uT * (1.2 + aA.x * 1.8) + aA.x * 60.0); float d = max(1.0, -mv.z), k = uP * aA.y / d, m = max(k, 1.6); gl_PointSize = min(m, 90.0); vC = aC * tw * min(1.0, k * k / (m * m) + 0.12) * smoothstep(210.0, 150.0, d); }', fragmentShader: 'varying vec3 vC; uniform float uL; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(vC * uL * (0.55 * exp(-d * 5.0) + 1.5 * exp(-d * 46.0)) * (1.0 - d), 1.0)); }' });
    return MT;
  }
  function inst(group, id, mat, list, shadow) {      // list：[x, y, z, 向き, 大きさ]
    if (!list.length) return; const im = new THREE.InstancedMesh(shape(id), mats()[mat], list.length), d = new THREE.Object3D(); list.forEach(function (q, i) { d.position.set(q[0], q[1], q[2]); d.rotation.set(0, q[3], 0); d.scale.setScalar(q[4] || 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.userData.sharedGeo = true; im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = true; group.add(im); return im;
  }
  function points(group, L) {      // L：[x, y, z, 位相, 大きさ, ろうそく, r, g, b]
    if (!L.length) return; const g = new THREE.BufferGeometry(), p = [], a = [], c = []; L.forEach(function (q) { p.push(q[0], q[1], q[2]); a.push(q[3], q[4], q[5]); c.push(q[6], q[7], q[8]); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere();
    const m = new THREE.Points(g, mats().dots); m.renderOrder = 4; group.add(m);
  }

  // ================================================================ 置く
  const FARM = { rice: 1, wind: 1 };
  function decorate(self, group, k, D) {
    const s0 = k * 100, s1 = s0 + 100, se = self.season, light = self.quality === 'light', at = function (s, lat) { const p = RT.pointAt(s, lat, {}); p.y = gy(s, lat); return p; }, clear = function (s, lat) { return !D.clearOf || D.clearOf(s, lat); };
    // 道路の側（と、こちらへ来る車）を向く角度：正面（+z）を、道路の内側・手前に
    const face = function (p, side, t) { return Math.atan2(-Math.cos(p.h) * side * (1 - t) - Math.sin(p.h) * t, -Math.sin(p.h) * side * (1 - t) + Math.cos(p.h) * t); };
    if (se === 'spring') {
      const L = []; D.yards.concat(D.farms).forEach(function (y) { if (y.farm ? hash(y.s * 0.71) > 0.7 : hash(y.s * 1.37 + 2) > 0.16) return; const p = at(y.s, y.lat); L.push([p.x, p.y - 0.1, p.z, -p.h + (y.lat < 0 ? Math.PI : 0) + 0.25, y.farm ? 1.15 : 0.86]); }); inst(group, 'nobori', 'cloth', L, true);
      RT.RIVERS.forEach(function (rv) { if (rv.name !== '最上川' || rv.s > 10000 || !(rv.s >= s0 && rv.s < s1)) return; const p = RT.pointAt(rv.s, -27, {}); inst(group, 'carps', 'cloth', [[p.x, p.y + 5.6, p.z, -p.h + Math.PI, 1.9]], false); });      // 最上川：橋の左手
    } else if (se === 'summer') {
      const H = [], B = []; D.lamps.forEach(function (q) { if (q[5]) H.push([q[0], q[1], q[2], -q[3], 1]); });
      if (R13.city && s0 < 1330) for (let s = s0; s < s1; s += 1) { const m = s % 15; if (m !== 2 && m !== 11 || s < 20 || s > 1316) continue; [-1, 1].forEach(function (side) { const lat = side * (edge(s, side) + 0.62); if ((X && X.near(s, side, 5)) || (R13.bus && R13.bus.STOPS.some(function (b) { return b.side === side && Math.abs(b.s - s) < 17; }))) return; const p = at(s, lat); B.push([p.x, p.y, p.z, -p.h, 1]); }); }
      inst(group, 'hat', 'solid', H, false); inst(group, 'bonPost', 'solid', B, false); inst(group, 'bonLamp', 'glow', B, false); if (!light) points(group, B.map(function (q) { return [q[0], q[1] + 1.55, q[2], hash(q[0]), 3.2, 1, 0.42, 0.22, 0.09]; }));
    } else if (se === 'autumn') {
      const L = []; for (let s = s0 + 12; s < s1; s += 25) [-1, 1].forEach(function (side) { if (hash(s * 0.31 + side * 5.3) > 0.13 || !FARM[RT.landAt(Math.min(RT.TOTAL - 1, s), side)]) return; const q = s + hash(s) * 8, lat = side * (edge(q, side) + 6.6 + hash(s * 3.3) * 5); if (q > RT.TOTAL - 60 || !clear(q, lat) || (X && X.near(q, side, 8)) || (R13.train && R13.train.near(q, lat, 4))) return; const p = at(q, lat); L.push([p.x, p.y + 0.28, p.z, face(p, side, 0.45) + (hash(s * 7) - 0.5) * 0.5, 1.02 + hash(s * 5) * 0.12]); }); inst(group, 'kakashi', 'solid', L, true);
    } else if (se === 'winter') {
      const A = [], B = [], K = [], L = [];
      D.yards.forEach(function (y) { const h = hash(y.s * 1.91 + 3); if (h > 0.34) return; const p = at(y.s, y.lat), side = y.lat < 0 ? -1 : 1; if (h < 0.05 && y.gap > 4.4) K.push([p.x, p.y - 0.05, p.z, face(p, side, 0.4), 0.9]); else (h < 0.2 ? A : B).push([p.x, p.y - 0.03, p.z, face(p, side, 0.5), 0.85 + h * 0.8]); });
      D.trees.forEach(function (t, i) { if (hash(t[0] * 0.7 + i) < 0.22) (i % 2 ? A : B).push([t[0] + 0.55, t[1] - 0.02, t[2] + 0.9, t[4] + (i % 3 - 1) * 0.5, 0.72]); });
      RT.STATIONS.forEach(function (st) { if (st.type !== 'eki') return; const q = st.s + 88; if (q < s0 || q >= s1) return; const lat = -(edge(q, -1) + 6.4); if (X && X.near(q, -1, 7)) return; const p = at(q, lat); K.push([p.x, p.y - 0.05, p.z, face(p, -1, 0.55), 1.05]); const p2 = at(q - 4.2, lat + 1.2), p3 = at(q - 5.6, lat + 0.4); A.push([p2.x, p2.y, p2.z, face(p2, -1, 0.6), 1.0]); B.push([p3.x, p3.y, p3.z, face(p3, -1, 0.5), 0.78]); });
      inst(group, 'daruma0', 'solid', A, true); inst(group, 'daruma1', 'solid', B, true); inst(group, 'kamakura', 'solid', K, true); inst(group, 'kamaDoor', 'glow', K, false);
      K.forEach(function (q) { const f = [Math.sin(q[3]), Math.cos(q[3])]; L.push([q[0] + f[0] * 1.7 * q[4], q[1] + 0.42, q[2] + f[1] * 1.7 * q[4], hash(q[0]), 7, 1, 0.55, 0.26, 0.08]); });
      // 七日町の街路樹のイルミネーション：幹から枝先まで、シャンパン色の光
      if (!light) D.trees.forEach(function (t, i) { const h = t[3], N = self.quality === 'high' ? 92 : 62, R = h * 0.30, blue = i % 5 === 4; for (let j = 0; j < N; j++) { const u = hash(i * 7.7 + j * 1.37 + t[0]), v = hash(i * 3.1 + j * 2.91 + 5), a = v * 6.2832 + j; let x, y, z; if (j < N * 0.18) { y = 0.7 + j / (N * 0.18) * h * 0.30; x = Math.cos(j * 1.3) * 0.15; z = Math.sin(j * 1.3) * 0.15; } else { const q = Math.pow(u, 0.42), el = Math.asin(2 * hash(j * 5.3 + i) - 0.86 > 1 ? 1 : Math.max(-0.7, 2 * hash(j * 5.3 + i) - 0.86)); x = Math.cos(a) * Math.cos(el) * R * q; z = Math.sin(a) * Math.cos(el) * R * q; y = h * 0.66 + Math.sin(el) * h * 0.32 * q; } L.push([t[0] + x, t[1] + y, t[2] + z, hash(j * 9.1 + i * 3), 0.85, 0, blue ? 0.25 : 1.0, blue ? 0.52 : 0.74, blue ? 1.15 : 0.36]); } });
      // 雪灯り：雪の壁に掘った くぼみの ろうそく（道の駅 月山の銘水・六十里越街道のまわり）
      if (X && X.snowAt) [[12130, 12690], [18990, 19520]].forEach(function (z) { for (let s = Math.max(s0, z[0]); s < Math.min(s1, z[1]); s += 3.4) [-1, 1].forEach(function (side) { const H = X.snowAt(s, side); if (H < 0.42 || X.near(s, side, 3) || RT.riverAt(s) > 0) return; const e = edge(s, side) + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0), p = RT.pointAt(s, side * (e + 0.10), {}); L.push([p.x, p.y + Math.min(0.95, H * 0.66), p.z, hash(s * 1.7 + side), 2.6, 1, 0.95, 0.46, 0.14]); }); });
      points(group, L);
    }
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const D = this._deco = { lamps: [], trees: [], yards: [], farms: [], clearOf: null }; let g;
    try { g = origChunk.apply(this, arguments); } finally { this._deco = null; }
    try { decorate(this, g, k, D); } catch (e) { if (G.console) G.console.error(e); } return g;
  };
  const origRender = P.render;
  P.render = function () {
    if (MT) { const b = this.mats && this.mats.bldg, lit = b ? Math.min(1, b.emissiveIntensity / 0.9) : 0; U.t.value = (this.time || 0) % 3600; U.lit.value = lit * (this._night ? 1.5 : 0.8); U.px.value = this.r.getPixelRatio() * (this.r.domElement.clientHeight || 400) * 0.62; MT.dots.visible = lit > 0.05; MT.glow.emissiveIntensity = lit * (this._night ? 1.05 : 0.6); }
    return origRender.apply(this, arguments);
  };
  R13.seasonal = { shape: shape, atlas: atlas };
})(typeof window !== 'undefined' ? window : globalThis);
