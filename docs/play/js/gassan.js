/* gassan.js — 大江〜月山道路〜鶴岡区間の道路まわりを、走行映像で見た実景に近づける。
   ・こげ茶のガードパイプ（3段）、紅白のスノーポール、曲がった腕の道路灯
   ・山側のコンクリート擁壁と、その上の雪崩予防の柵・落石防護網、斜面の柵の列、ルーバーの防雪柵
   ・スノーシェッド（谷側が柱の列、山側が壁。屋根の縁に白い板）
   ・トンネル坑口の白い扇形のフード、手前の電光情報板
   ・道路ぎわまで迫る森（季節で色が変わる。冬は葉を落とした木）
   ・カーブ手前の減速マーク、大江の山を越える送電鉄塔、道の駅の多層民家
   映像は形と色の観察にだけ使い、画像そのものは使っていない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype, JP = '"Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  const FROM = 11300, TO = 20100, CH = 100;
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
  const hash = function (n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const edge = function (s, side) { return RT.edgeW(s, side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0); };

  // ---------------------------------------------------------------- 道なりに置く面（頂点色つき・1枚ずつ平らな法線）
  const _p = {};
  function pt(s, lat, y) { RT.pointAt(s, lat, _p); return [_p.x, _p.y + y, _p.z]; }
  function Mesher() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  const _c = new THREE.Color(), CC = {};
  function rgb(hex) { if (!CC[hex]) { _c.setHex(hex); CC[hex] = [_c.r, _c.g, _c.b]; } return CC[hex]; }
  // a→b→c→d が表から見て反時計回り。k は明るさ（数または4つの配列）
  Mesher.prototype.quad = function (a, b, c, d, hex, uv, k, nrm) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nrm) { nx = nrm[0]; ny = nrm[1]; nz = nrm[2]; }
    const q = rgb(hex), V = [a, b, c, a, c, d], I = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) {
      const v = V[i], m = k == null ? 1 : (typeof k === 'number' ? k : k[I[i]]);
      this.pos.push(v[0], v[1], v[2]); this.nor.push(nx, ny, nz); this.col.push(q[0] * m, q[1] * m, q[2] * m);
      if (uv) this.uv.push(uv[I[i]][0], uv[I[i]][1]); else this.uv.push(0, 0);
    }
  };
  // 道に沿った箱：s0〜s1、横 l0〜l1（l0 < l1）、高さ y0〜y1。faces：'t' 上 'l' 左 'r' 右 'f' 手前 'b' 奥 'u' 下
  Mesher.prototype.box = function (s0, s1, l0, l1, y0, y1, hex, faces, dy) {
    faces = faces || 'tlrf'; dy = dy || 0;
    const A = pt(s0, l0, y0), B = pt(s0, l1, y0), C = pt(s1, l1, y0 + dy), D = pt(s1, l0, y0 + dy), h = y1 - y0;
    const up = function (p) { return [p[0], p[1] + h, p[2]]; }, A2 = up(A), B2 = up(B), C2 = up(C), D2 = up(D);
    if (faces.indexOf('t') >= 0) this.quad(A2, B2, C2, D2, hex);
    if (faces.indexOf('l') >= 0) this.quad(D, A, A2, D2, hex);
    if (faces.indexOf('r') >= 0) this.quad(B, C, C2, B2, hex);
    if (faces.indexOf('f') >= 0) this.quad(A, B, B2, A2, hex);
    if (faces.indexOf('b') >= 0) this.quad(C, D, D2, C2, hex);
    if (faces.indexOf('u') >= 0) this.quad(D, C, B, A, hex);
  };
  Mesher.prototype.mesh = function (mat, cast) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.userData.ownGeo = true; m.receiveShadow = true; m.castShadow = !!cast; return m;
  };

  // ---------------------------------------------------------------- 絵
  // コンクリート擁壁：型枠の目地、雨だれ、足もとのコケ（横 8 m・縦 4 m）
  function concreteTex() {
    const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(23), img = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const n = (r() - 0.5) * 20; img.data[i * 4] = 170 + n; img.data[i * 4 + 1] = 168 + n; img.data[i * 4 + 2] = 160 + n; img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0);
    for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, w = 30 + r() * 90, q = g.createRadialGradient(x, y, 2, x, y, w); q.addColorStop(0, r() < 0.5 ? 'rgba(96,92,84,0.16)' : 'rgba(214,212,204,0.16)'); q.addColorStop(1, 'rgba(128,124,116,0)'); g.fillStyle = q; [0, -W, W].forEach(function (o) { g.save(); g.translate(o, 0); g.fillRect(x - w, y - w, w * 2, w * 2); g.restore(); }); }
    for (let i = 0; i < 70; i++) { const x = r() * W, w = 3 + r() * 16, l = 40 + r() * 190, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(48,46,40,' + (0.2 + r() * 0.3) + ')'); q.addColorStop(1, 'rgba(48,46,40,0)'); g.fillStyle = q; g.fillRect(x, 0, w, l); }
    g.fillStyle = 'rgba(40,38,34,0.42)'; [0, 256].forEach(function (x) { g.fillRect(x, 0, 3, H); }); g.fillStyle = 'rgba(40,38,34,0.16)'; for (let x = 64; x < W; x += 64) g.fillRect(x, 0, 1.5, H); [86, 172].forEach(function (y) { g.fillRect(0, y, W, 2); });
    g.fillStyle = 'rgba(30,28,26,0.5)'; for (let x = 32; x < W; x += 64) [43, 129, 215].forEach(function (y) { g.beginPath(); g.arc(x, y, 2.2, 0, 6.3); g.fill(); });
    for (let i = 0; i < 700; i++) { const x = r() * W, y = H - Math.pow(r(), 2.6) * 64, s = 1.2 + r() * 4; g.fillStyle = 'rgba(' + (70 + r() * 34 | 0) + ',' + (84 + r() * 34 | 0) + ',' + (44 + r() * 20 | 0) + ',' + (0.10 + r() * 0.22) + ')'; g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, 0, 6.3); g.fill(); }
    return tex(c, true, true);
  }
  // 柵（上：擁壁の上の防護柵＝横桟と金網、下：斜面の雪崩予防柵＝太い横桟）横 4 m。上下 0〜0.5／0.5〜1
  function fenceTex() {
    const W = 256, H = 256, c = canvas(W, H), g = c.getContext('2d'); g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(150,154,156,0.62)'; g.lineWidth = 1.6; for (let x = -128; x < W + 128; x += 9) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 120, 124); g.moveTo(x + 120, 4); g.lineTo(x, 124); g.stroke(); }
    [6, 34, 64, 94, 120].forEach(function (y) { g.fillStyle = '#9ea2a4'; g.fillRect(0, y - 3, W, 6); g.fillStyle = 'rgba(40,40,40,0.45)'; g.fillRect(0, y + 2, W, 2); });
    g.clearRect(0, 126, W, 4);
    [138, 162, 186, 210, 236].forEach(function (y) { g.fillStyle = '#8c8f8f'; g.fillRect(0, y - 6, W, 12); g.fillStyle = 'rgba(30,30,30,0.5)'; g.fillRect(0, y + 3, W, 3); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y - 6, W, 2); });
    [0, 128].forEach(function (x) { g.fillStyle = '#7b7f80'; g.fillRect(x, 130, 9, 126); });
    return tex(c, true, true);
  }
  // 防雪柵：横のルーバー（横 4 m・縦 3.6 m）
  function louverTex() {
    const c = canvas(256, 256), g = c.getContext('2d'), r = rng(5); g.fillStyle = '#5c6062'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) { const v = 128 + r() * 16 | 0; g.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 4) + ')'; g.fillRect(0, y + 2, 256, 9); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, y + 2, 256, 2); g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(0, y + 11, 256, 5); }
    [0, 128].forEach(function (x) { g.fillStyle = '#8f9496'; g.fillRect(x, 0, 12, 256); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 12, 0, 4, 256); }); return tex(c, true, true);
  }
  // 白いフードの板（1枚分）
  function hoodTex() { const c = canvas(64, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fbfcfc'); q.addColorStop(1, '#d9dedf'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(70,74,78,0.9)'; g.fillRect(0, 0, 3, 128); g.fillRect(61, 0, 3, 128); g.fillStyle = 'rgba(90,86,76,0.16)'; for (let i = 0; i < 6; i++) g.fillRect(6 + i * 9, 60 + (i * 37) % 50, 4, 70); g.fillStyle = 'rgba(60,64,68,0.55)'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 122, 64, 6); return tex(c, true, false); }

  // 送電鉄塔（青灰色の山形鋼。透けて見える）
  function towerTex() {
    const c = canvas(256, 512), g = c.getContext('2d'); g.strokeStyle = '#8d969c'; g.lineCap = 'round'; const wAt = function (y) { return y < 170 ? 9 + y * 0.035 : 15 + (y - 170) * 0.17; };
    g.lineWidth = 5; [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(128 + d * 6, 8); for (let y = 8; y <= 512; y += 12) g.lineTo(128 + d * wAt(y), y); g.stroke(); });
    g.lineWidth = 2.6; let y = 14; while (y < 500) { const h = 14 + wAt(y) * 1.05, a = wAt(y), b = wAt(y + h); g.beginPath(); g.moveTo(128 - a, y); g.lineTo(128 + b, y + h); g.moveTo(128 + a, y); g.lineTo(128 - b, y + h); g.moveTo(128 - b, y + h); g.lineTo(128 + b, y + h); g.stroke(); y += h; }
    [46, 92, 138].forEach(function (y2, i) { const w = [78, 92, 84][i]; g.lineWidth = 4; g.beginPath(); g.moveTo(128 - w, y2); g.lineTo(128 + w, y2); g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(128 - w, y2); g.lineTo(128, y2 - 17); g.lineTo(128 + w, y2); g.stroke(); g.fillStyle = '#b9c0c4'; [-w + 3, w - 3].forEach(function (x) { g.fillRect(126 + x, y2, 5, 17); }); });
    return tex(c, true);
  }
  // 電光の情報板
  function ledTex(t) {
    const c = canvas(512, 256), g = c.getContext('2d'); g.fillStyle = '#17191b'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#565b60'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb12a'; g.font = '900 78px ' + JP; g.fillText(t.name, 256, 82, 460); g.fillStyle = '#7dff5a'; g.font = '900 58px ' + JP; g.fillText('ライト点灯 速度注意', 256, 178, 460);
    g.fillStyle = 'rgba(0,0,0,0.42)'; for (let x = 12; x < 500; x += 5) g.fillRect(x, 12, 1.4, 232); for (let y = 12; y < 244; y += 5) g.fillRect(12, y, 488, 1.4); return tex(c, true);
  }
  function plateTex(t) {
    const c = canvas(512, 150), g = c.getContext('2d'); g.fillStyle = '#2b2f30'; g.fillRect(0, 0, 512, 150); g.strokeStyle = '#b9a56a'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 134); g.fillStyle = '#efe6cc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 72px "Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Yu Mincho",serif'; g.fillText(t.name, 256, 62, 470); g.font = '700 26px ' + JP; g.fillText('延長 ' + (t.end - t.start).toLocaleString('en-US') + ' m', 256, 120); return tex(c, true);
  }

  let MT = null;
  function mats(self) {
    if (MT && MT.key === self.season) return MT;
    const std = function (o) { return new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.8, metalness: 0 }, o)); };
    if (!MT) {
      MT = {
        solid: std({ roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide }), conc: std({ map: concreteTex(), roughness: 0.95, side: THREE.DoubleSide }),
        fence: std({ map: fenceTex(), alphaTest: 0.32, side: THREE.DoubleSide, metalness: 0.3, roughness: 0.55 }), louver: std({ map: louverTex(), side: THREE.DoubleSide, metalness: 0.3, roughness: 0.55 }),
        hood: std({ map: hoodTex(), side: THREE.DoubleSide, roughness: 0.45, emissive: 0x22262a }), tower: std({ map: towerTex(), alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.2 }),
        wire: new THREE.LineBasicMaterial({ color: 0x4a5258, transparent: true, opacity: 0.55 }), led: {}, plate: {}
      };
    }
    MT.key = self.season; return MT;
  }

  // ---------------------------------------------------------------- 置けない所
  function open(s, side, pad) {                                // 道路ぎわの工作物を置ける所
    pad = pad || 0;
    for (const t of RT.TUNNELS) if (s > t.start - 6 - pad && s < t.end + 6 + pad) return false;
    for (const sg of RT.SIGNALS) if (s > sg.s - 14 - pad && s < sg.s + 36 + pad) return false;
    if (RT.riverClear(s)) return false;
    if (side < 0) { if (R13.sim.serviceDepth(s) > 0 || R13.sim.serviceDepth(s + 6) > 0) return false; for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 150 + pad) return false; }
    return true;
  }
  function serowSpots() { return R13.wildlife ? R13.wildlife.SEROW_A.concat(R13.wildlife.SEROW_B) : []; }
  // 雪崩予防の柵（斜面の上のほうの列）：[はじまり, おわり]
  const RACKS = [[12910, 13010], [13555, 13600], [13820, 13900], [14760, 14880], [15105, 15160], [16900, 16936], [17440, 17496], [18050, 18150], [18620, 18680], [18832, 18896]];
  const LOUVERS = [[11960, 12060], [19670, 19790]];           // 左側の防雪柵
  const LAMPS = [12960, 13340, 13800, 14340, 14640, 15330, 15410, 16675, 16750, 17160, 17320, 17700, 18340, 18670, 18840, 18900, 19080, 19400, 19660];

  const FOREST = {
    spring: [0x86b04a, 0x9cc258, 0x77a444, 0xb0cc66, 0x8ab652, 0xe6c2cc], summer: [0x4e7a34, 0x5c8a3c, 0x436e2e, 0x6a9644, 0x4a7638, 0x587f36],
    autumn: [0xc07a30, 0xd29a38, 0xb4542c, 0xa89440, 0xc8882e, 0x8c8a40], winter: [0x9c9894, 0x8e8a88, 0xa8a6a6, 0x949292, 0xa29e9c, 0x888482]
  };

  // 防雪柵（ルーバー）：道路の左に、風をやわらげる板のならび
  function louvers(list, s0, s1, LV, S, posts) {
    list.forEach(function (w) {
      for (let s = Math.max(s0, w[0]); s < Math.min(s1, w[1]); s += 4) {
        if (!open(s, -1) || !open(s + 4, -1)) continue; const la = -(edge(s, -1) + 3.0), lb = -(edge(s + 4, -1) + 3.0); if (posts.length && R13.signplan.keepOut(posts, s + 2, la, 2, false, true)) continue;
        LV.quad(pt(s + 4, lb, -0.2), pt(s, la, -0.2), pt(s, la - 0.3, 3.8), pt(s + 4, lb - 0.3, 3.8), 0xffffff, [[(s + 4) / 4, 0], [s / 4, 0], [s / 4, 1], [(s + 4) / 4, 1]], 0.72); S.box(s - 0.12, s + 0.12, la - 1.5, la - 0.2, -0.2, 0.3, 0x8a8d8c, 'tlrf'); S.quad(pt(s - 0.06, la - 0.2, 3.4), pt(s + 0.06, la - 0.2, 3.4), pt(s + 0.06, la - 1.5, 0), pt(s - 0.06, la - 1.5, 0), 0x84888a);
      }
    });
  }
  // ================================================================ 1区画（100 m）
  function build(self, group, k) {
    const s0 = k * CH, s1 = s0 + CH; if (s1 <= FROM - 1000 || s0 >= TO) return;
    const M = mats(self), winter = self.season === 'winter', q = self.quality, light = q === 'light';
    if (s0 >= 10300 && s0 < 12200) towers(self, group, s0, s1, M);
    if (s0 < FROM) return;
    const S = new Mesher(), C = new Mesher(), F = new Mesher(), V = new Mesher(), W = new Mesher(), B = new Mesher(), LM = new Mesher(), LV = new Mesher();
    const posts = R13.signplan ? R13.signplan.near(s0 - 140, s1 + 140) : [], LS = R13.landscape && R13.landscape.seasonMats(self.season);
    const PIPE = 0x3b2d25, PIPE2 = 0x4c3b30, STEEL = 0x9a9ea0, SNOW = 0xf0f4f8;

    [-1, 1].forEach(function (side) {
      const guard = function (s) {                               // ガードパイプのある所
        if (s < FROM || s >= TO || !open(s, side) || RT.inShed(s, 1.5)) return false; if (side > 0 && RT.wallAt(s) > 0) return false;
        const l = RT.landAt(s, side); return (s > 12700 && s < 19640) || l === 'lake' || l === 'mountain' || Math.abs(RT.curvature(Math.max(0, s))) > 0.0018;
      };
      const D = 4;
      for (let s = s0; s < s1; s += D) {
        if (!guard(s) || !guard(s + D - 0.1)) continue;
        const l = side * (edge(s, side) + 0.32), l2 = side * (edge(s + D, side) + 0.32), a = Math.min(l, l2), w = 0.05;
        void a;
        // 横のパイプ3本（いちばん上が太い）
        [[0.34, 0.045, PIPE], [0.62, 0.045, PIPE], [0.94, 0.065, PIPE2]].forEach(function (r) {
          const y = r[0], h = r[1], A = pt(s, l - side * w, y), A2 = pt(s + D, l2 - side * w, y), T0 = pt(s, l, y + h), T1 = pt(s + D, l2, y + h), B0 = pt(s, l, y - h), B1 = pt(s + D, l2, y - h), O0 = pt(s, l + side * w, y), O1 = pt(s + D, l2 + side * w, y);
          S.quad(B0, B1, A2, A, r[2]); S.quad(A, A2, T1, T0, r[2]); S.quad(T0, T1, O1, O0, r[2]);
        });
        for (let j = 0; j < 2; j++) { const sp = s + j * 2, lp = side * (edge(sp, side) + 0.43); S.box(sp, sp + 0.11, lp - 0.055, lp + 0.055, -0.2, 0.96, PIPE, 'tlrf'); }
        if (winter) { const A = pt(s, l - side * 0.05, 1.01), A2 = pt(s + D, l2 - side * 0.05, 1.01), O0 = pt(s, l + side * 0.06, 1.03), O1 = pt(s + D, l2 + side * 0.06, 1.03); S.quad(A, A2, O1, O0, SNOW, null, 1, [0, 1, 0]); }
      }
      // スノーポール（紅白のしま。高さ 3.6 m。少しずつ傾いている）
      for (let s = s0 + (side < 0 ? 6 : 18); s < s1; s += 25) {
        if (s < FROM || s >= TO || !open(s, side, 4) || RT.inShed(s, 3)) continue;
        if (side > 0 && serowSpots().some(function (q) { return s > q - 34 && s < q + 6; })) continue;      // カモシカの手前に立てない
        const lat = side * (edge(s, side) + (side > 0 && RT.wallAt(s) > 0 ? 1.9 : 0.62));
        if (posts.length && R13.signplan.keepOut(posts, s, lat, 0.1, false, true)) continue;
        const tx = (hash(s * 1.7 + side) - 0.5) * 0.36, ts = (hash(s * 2.9 + side) - 0.5) * 0.5, N = 9, H = 3.7, r = 0.042;
        for (let i = 0; i < N; i++) {
          const y0 = -0.1 + H * i / N, y1 = -0.1 + H * (i + 1) / N, f0 = i / N, f1 = (i + 1) / N, c = i % 2 ? 0xf4f4f0 : 0xc8261e;
          const L0 = lat + tx * f0, L1 = lat + tx * f1, a = s + ts * f0, b = s + ts * f1;
          S.quad(pt(a, L0 - r, y0), pt(a, L0 + r, y0), pt(b, L1 + r, y1), pt(b, L1 - r, y1), c); S.quad(pt(a - r, L0, y0), pt(a + r, L0, y0), pt(b + r, L1, y1), pt(b - r, L1, y1), c);
        }
      }
      // 曲がった腕の道路灯
      LAMPS.forEach(function (s, i) {
        if (s < s0 || s >= s1 || (i % 3 === 2 ? 1 : -1) !== side || !open(s, side)) return; const wl = side > 0 && RT.wallAt(s) > 0 ? 1.9 : 0.9, lat = side * (edge(s, side) + wl);
        if (posts.length && R13.signplan.keepOut(posts, s, lat, 0.3, false, true)) return;
        S.box(s - 0.08, s + 0.08, lat - 0.08, lat + 0.08, -0.2, 7.2, STEEL, 'lrfb'); let px = lat, py = 7.2;
        [[0.12, 0.8], [0.5, 1.45], [1.15, 1.85], [2.0, 2.0]].forEach(function (d) { const nx = lat - side * d[0], ny = 7.2 + d[1]; S.quad(pt(s - 0.06, px, py), pt(s + 0.06, px, py), pt(s + 0.06, nx, ny), pt(s - 0.06, nx, ny), STEEL); S.quad(pt(s, px - 0.06, py - 0.05), pt(s, px + 0.06, py + 0.05), pt(s, nx + 0.06, ny + 0.05), pt(s, nx - 0.06, ny - 0.05), STEEL); px = nx; py = ny; });
        const h0 = Math.min(px, px - side * 0.9), h1 = Math.max(px, px - side * 0.9); S.box(s - 0.17, s + 0.17, h0, h1, 9.12, 9.26, 0x7f8486, 'tlrfb'); LM.box(s - 0.14, s + 0.14, h0 + 0.06, h1 - 0.06, 9.07, 9.12, 0xffffff, 'ulrf'); { const q = RT.pointAt(s, (h0 + h1) / 2, {}); (group.userData.lampPos || (group.userData.lampPos = [])).push([q.x, q.y, q.z, 1.25]); }
      });
    });

    // ---- 山側の擁壁（右）：前面・天端・裏の土、その上の柵
    const E = function (s) { return edge(s, 1); }, OW = 2.35, sheds = RT.SHEDS;
    const slopeO = function (h) { return h < 5.9 ? 6 + (h + 0.12) / 0.504 : 18.1; };                                  // 斜面の高さが h になる位置
    for (let s = s0; s < s1; s += 5) {
      const e = s + 5, ha = RT.wallAt(s), hb = RT.wallAt(e); if (ha <= 0.02 && hb <= 0.02) continue; if (RT.inShed(s + 2.5, 0)) continue;      // シェッドの壁は別に描く
      const h = function (x) { return Math.max(x, 0.02); }, a = h(ha), b = h(hb), top = 0.16;
      const p0 = pt(s, E(s) + OW, -0.2), p1 = pt(e, E(e) + OW, -0.2), p2 = pt(e, E(e) + OW + b * top, b), p3 = pt(s, E(s) + OW + a * top, a);
      const tone = 0.62 + 0.14 * hash(Math.floor(s / 20) * 3.1);
      C.quad(p0, p1, p2, p3, 0xffffff, [[s / 8, 0], [e / 8, 0], [e / 8, (b + 0.2) / 4], [s / 8, (a + 0.2) / 4]], tone);
      const c0 = pt(s, E(s) + OW + a * top + 0.45, a), c1 = pt(e, E(e) + OW + b * top + 0.45, b); C.quad(p3, p2, c1, c0, winter ? SNOW : 0xffffff, [[0, 0], [0.6, 0], [0.6, 0.1], [0, 0.1]], winter ? 1 : 0.8);
      if (winter) { const s2 = pt(e, E(e) + OW + b * top, b + 0.28), s3 = pt(s, E(s) + OW + a * top, a + 0.28); S.quad(p3, p2, s2, s3, SNOW); S.quad(s3, s2, [c1[0], c1[1] + 0.3, c1[2]], [c0[0], c0[1] + 0.3, c0[2]], SNOW, null, 1, [0, 1, 0]); }
      const lift = winter ? 0.3 : 0.05, g0 = pt(s, E(s) + Math.max(OW + 1, slopeO(a)), a + lift), g1 = pt(e, E(e) + Math.max(OW + 1, slopeO(b)), b + lift), d0 = [c0[0], c0[1] + lift, c0[2]], d1 = [c1[0], c1[1] + lift, c1[2]];
      B.quad(d0, d1, g1, g0, 0xffffff, [[0, s / 9], [0, e / 9], [1.1, e / 9], [1.1, s / 9]], winter ? 0.8 : 0.24, [0, 1, 0]);
    }
    RT.WALLS.forEach(function (w) {
      if (!w[3] || w[1] < s0 || w[0] > s1) return; const FH = 1.75;
      for (let s = Math.max(s0, w[0] + 10); s < Math.min(s1, w[1] - 10); s += 4) {
        const e = Math.min(s + 4, w[1] - 10), a = RT.wallAt(s), b = RT.wallAt(e), la = E(s) + OW + a * 0.16 + 0.22, lb = E(e) + OW + b * 0.16 + 0.22;
        F.quad(pt(s, la, a), pt(e, lb, b), pt(e, lb - 0.28, b + FH), pt(s, la - 0.28, a + FH), 0xffffff, [[s / 4, 0.52], [e / 4, 0.52], [e / 4, 0.995], [s / 4, 0.995]], 0.62);
        [0, 2].forEach(function (d) { const sp = s + d; if (sp > w[1] - 10) return; const h = RT.wallAt(sp), l = E(sp) + OW + h * 0.16 + 0.24; S.quad(pt(sp - 0.07, l, h), pt(sp + 0.07, l, h), pt(sp + 0.07, l - 0.28, h + FH + 0.1), pt(sp - 0.07, l - 0.28, h + FH + 0.1), 0x74787a); S.quad(pt(sp, l, h), pt(sp, l + 0.16, h), pt(sp, l - 0.12, h + FH + 0.1), pt(sp, l - 0.28, h + FH + 0.1), 0x6a6e70); });
      }
    });
    // ---- 斜面の雪崩予防柵（2〜3段）
    RACKS.forEach(function (w) {
      if (w[1] < s0 || w[0] > s1) return;
      [15, 22, 29].forEach(function (o, i) {
        const a0 = w[0] + i * 7, b0 = w[1] - i * 9; for (let s = Math.max(s0, a0); s < Math.min(s1, b0) - 0.5; s += 4) { const e = Math.min(s + 4, b0, s1), ya = R13.Renderer.groundY(s, E(s) + o), yb = R13.Renderer.groundY(e, E(e) + o), pa = pt(s, E(s) + o, 0), pb = pt(e, E(e) + o, 0); pa[1] = ya - 0.3; pb[1] = yb - 0.3; const qa = pt(s, E(s) + o - 0.7, 0), qb = pt(e, E(e) + o - 0.7, 0); qa[1] = ya + 2.4; qb[1] = yb + 2.4; F.quad(pa, pb, qb, qa, winter ? 0xffffff : 0xe8e8e8, [[s / 4, 0.0], [e / 4, 0.0], [e / 4, 0.48], [s / 4, 0.48]], 0.7); }
      });
    });
    // ---- 左側の防雪柵（ルーバー）
    louvers(LOUVERS, s0, s1, LV, S, posts);
    sheds.forEach(function (d) { shed(d, s0, s1, S, C, B, V, winter); });
    portals(self, group, s0, s1, C, V, S, M);
    decel(self, group, s0, s1, W);
    if (R13.signplan) R13.signplan.near(s0 - 0.01, s1).forEach(function (p) { if (p.kind === 'tunnelInfo' && p.s >= s0 && p.s < s1) infoBoard(group, p, S, M); });
    forest(self, group, s0, s1, posts, M, light);
    RT.STATIONS.forEach(function (st) { if (st.id === 'eki-gassan' && st.s - 42 >= s0 && st.s - 42 < s1) minka(group, st.s - 42, M, winter); });

    const add = function (m) { if (m) group.add(m); };
    add(S.mesh(M.solid, true)); add(C.mesh(M.conc, true)); add(F.mesh(M.fence, false)); add(LV.mesh(M.louver, true)); add(V.mesh(M.hood, true));
    if (LS && B.pos.length) add(B.mesh(LS.scrub, false));
    const lm = LM.mesh(self.mats.lamp, false); if (lm) add(lm);
    const wm = W.mesh(self.mats.white, false); if (wm) add(wm);
  }

  // ---------------------------------------------------------------- スノーシェッド
  function shed(d, s0, s1, S, C, B, V, winter) {
    if (d.end < s0 || d.start > s1) return;
    const a0 = Math.max(s0, d.start), b0 = Math.min(s1, d.end), L = function (s) { return -(edge(s, -1) + 1.25); }, Rr = function (s) { return edge(s, 1) + 1.25; }, YR = 5.75, YL = 5.35, uv = function (x0, x1, y0, y1) { return [[x0 / 8, y0 / 4], [x1 / 8, y0 / 4], [x1 / 8, y1 / 4], [x0 / 8, y1 / 4]]; };
    for (let s = a0; s < b0 - 0.01; s += 5) {
      const e = Math.min(s + 5, b0);
      // 山側の壁：まっすぐ立ち上がって、天井へ丸くつながる
      const prof = [[0, -0.1], [0, 3.6], [-0.35, 4.7], [-1.05, 5.4], [-2.1, YR]]; let acc = 0;
      for (let i = 0; i + 1 < prof.length; i++) {
        const p = prof[i], n = prof[i + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]); C.quad(pt(s, Rr(s) + p[0], p[1]), pt(e, Rr(e) + p[0], p[1]), pt(e, Rr(e) + n[0], n[1]), pt(s, Rr(s) + n[0], n[1]), 0xffffff, uv(s, e, acc, acc + l), [0.8, 0.8, 0.74, 0.74].map(function (x) { return x - i * 0.05; })); acc += l;
      }
      C.quad(pt(s, Rr(s) - 2.1, YR), pt(e, Rr(e) - 2.1, YR), pt(e, L(e), YL), pt(s, L(s), YL), 0xf2dcf0, [[s / 8, 0], [e / 8, 0], [e / 8, 2.2], [s / 8, 2.2]], [0.46, 0.46, 0.66, 0.66]);        // 天井：谷側ほど明るい
      C.quad(pt(s, edge(s, 1) + 0.3, 0.03), pt(e, edge(e, 1) + 0.3, 0.03), pt(e, Rr(e), 0.03), pt(s, Rr(s), 0.03), 0xffffff, uv(s, e, 0, 0.4), 0.6); C.quad(pt(s, L(s), 0.03), pt(e, L(e), 0.03), pt(e, -edge(e, -1) - 0.3, 0.03), pt(s, -edge(s, -1) - 0.3, 0.03), 0xffffff, uv(s, e, 0, 0.4), 0.6);
      // 屋根の上と、谷側の縁（白い板）
      const top = function (x, r) { return pt(x, r ? Rr(x) + 0.6 : L(x) - 0.55, r ? 7.0 : 6.15); };
      (winter ? S : C).quad(top(s, 0), top(e, 0), top(e, 1), top(s, 1), winter ? 0xf0f4f8 : 0xffffff, uv(s, e, 0, 8), winter ? 1 : 0.55);
      for (let x = s; x < e - 0.01; x += 1.25) V.quad(pt(x, L(x) - 0.45, 5.0), pt(x + 1.25, L(x + 1.25) - 0.45, 5.0), pt(x + 1.25, L(x + 1.25) - 1.0, 6.5), pt(x, L(x) - 1.0, 6.5), 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]], 0.86);
      C.quad(pt(s, L(s) + 0.45, YL - 0.75), pt(e, L(e) + 0.45, YL - 0.75), pt(e, L(e) + 0.45, YL), pt(s, L(s) + 0.45, YL), 0xffffff, uv(s, e, 0, 0.7), 0.42);      // 梁
      // 谷側の腰壁
      C.quad(pt(s, L(s) + 0.4, -0.2), pt(e, L(e) + 0.4, -0.2), pt(e, L(e) + 0.4, 0.85), pt(s, L(s) + 0.4, 0.85), 0xffffff, uv(s, e, 0, 1), 0.6); C.quad(pt(s, L(s) + 0.4, 0.85), pt(e, L(e) + 0.4, 0.85), pt(e, L(e) - 0.4, 0.85), pt(s, L(s) - 0.4, 0.85), 0xffffff, uv(s, e, 0, 0.8), 0.85);
      // 屋根の山側：斜面までの土
      B.quad(pt(s, Rr(s) + 0.6, 7.0), pt(e, Rr(e) + 0.6, 7.0), pt(e, edge(e, 1) + 21, 7.3), pt(s, edge(s, 1) + 21, 7.3), 0xffffff, [[0, s / 9], [0, e / 9], [2, e / 9], [2, s / 9]], winter ? 0.8 : 0.24, [0, 1, 0]);
      // 右の壁の黄色い視線誘導標と、壁ぎわの配管
      S.box(s + 1, s + 1.08, Rr(s) - 0.12, Rr(s) - 0.02, 0.75, 1.0, 0xffc21e, 'tlfb');
    }
    // 谷側の柱：2.5 m おき（光が縞になって入る）
    for (let s = Math.ceil((a0 - d.start) / 2.5) * 2.5 + d.start; s < b0; s += 2.5) {
      const l = L(s), A = [[s, l - 0.42], [s, l + 0.42], [s + 0.42, l + 0.42], [s + 0.42, l - 0.42]], u = [[0, 0], [0.1, 0], [0.1, 1.2], [0, 1.2]], y0 = 0.85, y1 = YL;
      const f = function (i, j, k) { C.quad(pt(A[i][0], A[i][1], y0), pt(A[j][0], A[j][1], y0), pt(A[j][0], A[j][1] - 0.0, y1), pt(A[i][0], A[i][1], y1), 0xffffff, u, k); }; f(0, 1, 0.74); f(1, 2, 0.6); f(3, 0, 0.8); f(2, 3, 0.7);
    }
    // 出入口：梁の面と、せり出した白い板
    [[d.start, -1], [d.end, 1]].forEach(function (q) {
      const s = q[0], dir = q[1]; if (s < s0 || s > s1 || (s === s1 && dir > 0 && s1 !== d.end)) return; const l = L(s) - 0.55, r = Rr(s) + 0.6, n = 12;
      if (dir < 0 ? s >= s1 : s <= s0) return;
      C.quad(pt(s, l, YL - 0.7), pt(s, r, YR - 0.7), pt(s, r, 7.0), pt(s, l, 6.15), 0xffffff, [[0, 0], [1.6, 0], [1.6, 0.6], [0, 0.6]], 0.7);
      C.quad(pt(s, Rr(s), -0.2), pt(s, r + 1.2, -0.2), pt(s, r + 1.2, 7.0), pt(s, Rr(s), 7.0), 0xffffff, [[0, 0], [0.25, 0], [0.25, 1.8], [0, 1.8]], 0.72); C.quad(pt(s, l, -0.2), pt(s, L(s) + 0.45, -0.2), pt(s, L(s) + 0.45, 6.15), pt(s, l, 6.15), 0xffffff, [[0, 0], [0.14, 0], [0.14, 1.6], [0, 1.6]], 0.78);
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = l + (r + 1.2 - l) * t0, x1 = l + (r + 1.2 - l) * t1, y0 = 5.75 + 0.85 * t0, y1 = 5.75 + 0.85 * t1; V.quad(pt(s + dir * 0.05, x0, y0), pt(s + dir * 0.05, x1, y1), pt(s + dir * 0.75, x1, y1 + 1.5), pt(s + dir * 0.75, x0, y0 + 1.5), 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]], 0.92); }
    });
  }

  // ---------------------------------------------------------------- 坑口：扇形に開いた白いフード
  function portals(self, group, s0, s1, C, V, S, M) {
    RT.TUNNELS.forEach(function (t) {
      [[t.start, -1], [t.end, 1]].forEach(function (q) {
        const s = q[0], dir = q[1]; if (s < s0 || s >= s1) return;
        const w = Math.max(RT.halfWidth(s), RT.halfWidthR(s)) + RT.SHOULDER + 0.5, N = 14, TOP = 11.2, WD = w + 9, f = s + dir * 0.04;
        const arc = function (i, g) { const a = Math.PI - i * Math.PI / N; return [(w + g) * Math.cos(a), 3.9 + (3.4 + g) * Math.sin(a)]; };
        const wall = function (x0, y0, x1, y1, x2, y2, x3, y3, k) { C.quad(pt(f, x0, y0), pt(f, x1, y1), pt(f, x2, y2), pt(f, x3, y3), 0xffffff, [[x0 / 8, y0 / 4], [x1 / 8, y1 / 4], [x2 / 8, y2 / 4], [x3 / 8, y3 / 4]], k); };
        // コンクリートの面壁（まん中はアーチの形にあける）
        wall(-WD, -0.3, -w, -0.3, -w, TOP, -WD, TOP - 1.6, 0.66); wall(w, -0.3, WD, -0.3, WD, TOP - 1.6, w, TOP, 0.66);
        for (let i = 0; i < N; i++) { const a = arc(i, 0), b = arc(i + 1, 0); wall(a[0], a[1], b[0], b[1], b[0], TOP, a[0], TOP, 0.66); }
        C.quad(pt(f, -WD, TOP - 1.6), pt(f, -w, TOP), pt(f - dir * 2.5, -w, TOP), pt(f - dir * 2.5, -WD, TOP - 1.6), 0xffffff, [[0, 0], [1, 0], [1, 0.3], [0, 0.3]], 0.8); C.quad(pt(f, -w, TOP), pt(f, w, TOP), pt(f - dir * 2.5, w, TOP), pt(f - dir * 2.5, -w, TOP), 0xffffff, [[0, 0], [1, 0], [1, 0.3], [0, 0.3]], 0.8); C.quad(pt(f, w, TOP), pt(f, WD, TOP - 1.6), pt(f - dir * 2.5, WD, TOP - 1.6), pt(f - dir * 2.5, w, TOP), 0xffffff, [[0, 0], [1, 0], [1, 0.3], [0, 0.3]], 0.8);
        // アーチを延ばした短い筒（内側はコンクリート）、両わきの台座、白い板
        const f1 = s + dir * 2.6;
        for (let i = 0; i < N; i++) {
          const a = arc(i, 0), b = arc(i + 1, 0), a2 = arc(i, 0.35), b2 = arc(i + 1, 0.35), a3 = arc(i, 2.7), b3 = arc(i + 1, 2.7);
          C.quad(pt(f, a[0], a[1]), pt(f1, a[0], a[1]), pt(f1, b[0], b[1]), pt(f, b[0], b[1]), 0xffffff, [[0, i / 6], [0.3, i / 6], [0.3, (i + 1) / 6], [0, (i + 1) / 6]], 0.5);
          C.quad(pt(f1, a[0], a[1]), pt(f1, b[0], b[1]), pt(f1, b2[0], b2[1]), pt(f1, a2[0], a2[1]), 0xffffff, [[0, 0], [0.2, 0], [0.2, 0.1], [0, 0.1]], 0.8);
          V.quad(pt(f1, a2[0], a2[1]), pt(f1, b2[0], b2[1]), pt(f1 + dir * 1.5, b3[0], b3[1]), pt(f1 + dir * 1.5, a3[0], a3[1]), 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]], 1.15);
          C.quad(pt(f, a2[0], a2[1]), pt(f, b2[0], b2[1]), pt(f1, b2[0], b2[1]), pt(f1, a2[0], a2[1]), 0xffffff, [[0, 0], [0.2, 0], [0.2, 0.3], [0, 0.3]], 0.7);
        }
        const sa = Math.min(f, f1), sb = Math.max(f, f1) + 0.2; [-1, 1].forEach(function (d) { const l0 = d < 0 ? -w - 1.7 : w, l1 = d < 0 ? -w : w + 1.7, A = pt(sa, l0, -0.3), B0 = pt(sa, l1, -0.3), C0 = pt(sb, l1, -0.3), D0 = pt(sb, l0, -0.3), up = function (p) { return [p[0], p[1] + 4.2, p[2]]; }, u = [[0, 0], [0.4, 0], [0.4, 1], [0, 1]]; C.quad(A, B0, up(B0), up(A), 0xffffff, u, 0.74); C.quad(B0, C0, up(C0), up(B0), 0xffffff, u, 0.6); C.quad(C0, D0, up(D0), up(C0), 0xffffff, u, 0.74); C.quad(D0, A, up(A), up(D0), 0xffffff, u, 0.7); C.quad(up(A), up(B0), up(C0), up(D0), 0xffffff, u, 0.85); });
        // 銘板（面壁の左）
        if (!M.plate[t.name]) M.plate[t.name] = new THREE.MeshStandardMaterial({ map: plateTex(t), roughness: 0.6 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.35), M.plate[t.name]); const lp = -dir * -1 * (w + 5.2), p = RT.pointAt(s + dir * 0.12, dir < 0 ? -(w + 5.2) : w + 5.2); void lp;
        m.position.set(p.x, p.y + 5.4, p.z); m.rotation.y = -p.h + (dir > 0 ? Math.PI : 0); group.add(m);
      });
    });
    void S; void self;
  }
  // 電光の情報板：左の柱から車線の上へ腕を伸ばす
  function infoBoard(group, p, S, M) {
    const s = p.s, lat = R13.signplan.latOf(p), hw = RT.halfWidth(s), x1 = -Math.max(0.4, hw - RT.LANE_W - 0.4);
    S.box(s - 0.14, s + 0.14, lat - 0.14, lat + 0.14, -0.2, 6.9, 0x8f9496, 'tlrfb'); [5.6, 6.6].forEach(function (y) { S.box(s - 0.08, s + 0.08, lat, x1, y, y + 0.16, 0x8f9496, 'tufb'); });
    const w = 3.7, c = x1 - w / 2 - 0.1, key = p.data.t.name; if (!M.led[key]) { const tx = ledTex(p.data.t); M.led[key] = new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.9, roughness: 0.5 }); }
    S.box(s - 0.1, s + 0.24, c - w / 2 - 0.08, c + w / 2 + 0.08, 5.1, 7.12, 0x3a3e41, 'tlrub'); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.86), M.led[key]), q = RT.pointAt(s - 0.12, c); m.position.set(q.x, q.y + 6.11, q.z); m.rotation.y = -q.h; group.add(m);
  }
  // ---------------------------------------------------------------- カーブ手前の減速マーク（車線の両端の白い点線。自分の車線だけ）
  function decel(self, group, s0, s1, W) {
    RT.CURVES.forEach(function (cv) {
      if (cv.turn || !cv.adv || cv.start < FROM || cv.start > TO) return;
      for (let s = Math.ceil((cv.start - 60) / 2.4) * 2.4; s < cv.start + 12; s += 2.4) {
        if (s < s0 || s >= s1 || RT.inTunnel(s)) continue; const hw = RT.halfWidth(s);
        [-hw + 0.42, -0.45].forEach(function (l) { W.quad(pt(s, l - 0.15, 0.016), pt(s, l + 0.15, 0.016), pt(s + 1.2, l + 0.15, 0.016), pt(s + 1.2, l - 0.15, 0.016), 0xffffff, null, 1, [0, 1, 0]); });
      }
    });
    void self; void group;
  }
  // ---------------------------------------------------------------- 道路ぎわの森（1本＝十字に組んだ2枚の絵）
  let TG = null;
  function treeGeo() {
    if (TG) return TG; TG = [];
    for (let t = 0; t < 4; t++) {
      const pos = [], nor = [], uv = [], col = [], u0 = (t % 2) * 0.5 + 0.004, v0 = t < 2 ? 0.503 : 0.003, d = 0.492;
      [0.12, Math.PI / 2 + 0.2].forEach(function (a) { const cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (p) { pos.push(cx * p[0], p[1], cz * p[0]); uv.push(u0 + (p[0] + 1) / 2 * d, v0 + p[1] * d); const l = Math.hypot(cx * p[0] * 0.4, 0.8, cz * p[0] * 0.4); nor.push(cx * p[0] * 0.4 / l, 0.8 / l, cz * p[0] * 0.4 / l); const k = 0.62 + 0.38 * p[1]; col.push(k, k, k); }); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); TG.push(g);
    }
    return TG;
  }
  function forest(self, group, s0, s1, posts, M, light) {
    const lists = [[], [], [], []], deep = [[], [], [], []], r = rng(s0 * 7 + 5), pal = FOREST[self.season] || FOREST.summer, tmp = {}, spring = self.season === 'spring';
    const vista = RT.VISTAS.concat(R13.sights && R13.sights.PHOTO ? R13.sights.PHOTO : []);
    const put = function (s, side, o, w, h, type, far) {
      if (s < 0 || s > RT.TOTAL || RT.riverClear(s) || RT.inTunnel(s)) return;
      for (const sg of RT.SIGNALS) if (s > sg.s - 20 && s < sg.s + 45 && o < 95) return;
      if (side < 0) for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 150) { if (o < 52) return; }
      if (side > 0 && o < 15 && SEROW.some(function (q) { return s > q - 42 && s < q + 7; })) return;      // カモシカの出る所は開けておく
      if (RT.inShed(s, 3) && o < 9) return; const lat = side * (edge(s, side) + o); if (!RT.ownCell(s, lat, w * 0.5 + 1)) return;
      if (posts.length && R13.signplan.keepOut(posts, s, lat, w * 0.42, true, false)) { if (side > 0 || type === 3 || o < 9 || RT.valleyHead(s) < 0.2 || R13.signplan.keepOut(posts, s, lat, 1.4, false, false)) return; type = 3; w = 3.4 + r() * 1.8; h = 1.5 + r() * 1.1; far = false; }      // 看板のうしろの斜面は、低い茂みだけにする
      RT.pointAt(s, lat, tmp); let y = R13.Renderer.groundY(s, lat); const wh = side > 0 ? RT.wallAt(s) : 0; if (wh > 0) y = Math.max(y, tmp.y + (RT.inShed(s, 0) ? 7 : wh));
      for (const t of RT.TUNNELS) { const m = Math.min(1, (s - (t.start - 60)) / 60, ((t.end + 60) - s) / 60); if (m > 0) y = Math.max(y, tmp.y + m * (9.5 + (o - 6) * 0.55)); }
      (far ? deep : lists)[type].push({ x: tmp.x, y: y - 0.35, z: tmp.z, w: w, h: h, rot: -tmp.h + (r() - 0.5) * 0.7, c: pal[Math.floor(r() * (spring && r() > 0.25 ? 5 : pal.length))], f: 0.78 + r() * 0.4 });
    };
    // 奥の森：少しずらした格子で、すき間なく樹冠を並べる（低い角度から見下ろしても、地面の絵が横に流れて見えないように）
    const sheet = function (side, o0, o1, step, h0, hv, skip) {
      const q = light ? step * 1.6 : (self.quality === 'high' ? step : step * 1.2), n = Math.round(CH / q), m = Math.round((o1 - o0) / q);
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = s0 + (i + 0.5 + (r() - 0.5) * 0.8) * CH / n, o = o0 + (j + 0.5 + (r() - 0.5) * 0.8) * (o1 - o0) / m; if (skip && skip(s, o)) continue; put(s, side, o, 10, h0 + r() * hv, Math.floor(r() * 3), true); }
    };
    const SEROW = serowSpots(); const K = light ? 0.45 : (self.quality === 'high' ? 1 : 0.75);
    [-1, 1].forEach(function (side) {
      let land = RT.landAt(s0 + 50, side); if (side < 0 && land === 'valley' && RT.valleyHead(s0 + 50) > 0.35) land = 'mountain'; const many = function (n, fn) { for (let i = 0; i < Math.round(n * K); i++) fn(s0 + r() * CH, i); };
      const rack = function (s) { return side > 0 && RACKS.some(function (w) { return s > w[0] - 4 && s < w[1] + 4; }); };
      if (land === 'mountain') {
        const bare = side > 0 && s0 < 12700;                                                    // 大江：法枠の斜面の上に森
        many(bare ? 0 : 44, function (s) { const wh = RT.wallAt(s), o = (wh > 0 ? 7.5 : 8.5) + Math.pow(r(), 1.2) * 15, near = Math.min(1, 0.55 + o / 40); if (rack(s) && o > 11) return; put(s, side, o, (7.5 + r() * 3) * near, (7 + r() * 3.5) * near, Math.floor(r() * 3)); });
        many(bare ? 0 : 26, function (s) { if (rack(s)) return; put(s, side, 5.4 + r() * 3.2, 4.2 + r() * 2.4, 2.0 + r() * 1.6, 3); });                  // すそのやぶ
        sheet(side, bare ? 40 : 22, bare ? 96 : 92, 10, 9, 5, function (s, o) { return rack(s) && o < 33; });
      } else if (land === 'valley' || land === 'lake') {
        const v = vista.some(function (x) { const q = typeof x === 'number' ? x : x.s; return s0 + 50 > q - 170 && s0 + 50 < q + 260; }), wave = 0.5 + 0.5 * Math.sin(s0 * 0.0113 + 1.1);
        if (land === 'valley') {
          if (!v) many(8 + wave * 30, function (s) { put(s, side, 13 + r() * 14, 8 + r() * 3, 8 + r() * 3, Math.floor(r() * 3)); });
          many(v ? 10 : 22, function (s) { put(s, side, 6.5 + r() * 7, 3.6 + r() * 2, 1.4 + r() * 1.3, 3); }); sheet(side, 27, 158, 9.6, 9.5, 4.5);
        } else many(14, function (s) { put(s, side, 5.5 + r() * 9, 3.4 + r() * 2, 1.3 + r() * 1.2, 3); });
      } else if (land === 'forest' || land === 'hill') {
        const near = land === 'forest' ? 11 : (s0 < 12000 ? 13 : 20);
        many(land === 'forest' ? 30 : (s0 < 12000 ? 20 : 12), function (s) { put(s, side, near + Math.pow(r(), 1.3) * 26, 8 + r() * 3.5, 8 + r() * 4, Math.floor(r() * 3)); }); many(land === 'forest' ? 26 : 10, function (s) { put(s, side, near - 3.5 + r() * 4, 4.4 + r() * 2.4, 1.9 + r() * 1.6, 3); }); sheet(side, 42, 126, 11, 10, 5);
      }
    });
    plant(self, group, lists, light); plant(self, group, deep, true);
  }
  // lists：0〜2＝高い木、3＝低い茂み。絵は flora.js
  const KINDS = [['buna', 'nara', 'buna', 'keyaki'], ['nara', 'buna', 'small', 'buna'], ['keyaki', 'buna', 'nara', 'sakura'], ['shrub']];
  function plant(self, group, lists, light) {
    const L = []; lists.forEach(function (list, t) { list.forEach(function (o) { const K = KINDS[t], r1 = hash(o.x * 0.17 + o.z * 0.61); L.push({ x: o.x, y: o.y, z: o.z, h: o.h * (t < 3 ? 1.12 : 0.85), wk: t < 3 ? 1.12 : 1, kind: K[Math.floor(r1 * K.length)], c: o.c, f: o.f }); }); });
    R13.flora.add(self, group, L, { shadow: !light });
  }
  // ---------------------------------------------------------------- 道の駅のそばの多層民家（かやぶき・兜造りの大きな屋根）
  function minkaTex(kind) {
    const c = canvas(256, 256), g = c.getContext('2d'), r = rng(kind === 'thatch' ? 61 : 62);
    if (kind === 'thatch') { g.fillStyle = '#6f6250'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 70 + r() * 90, x = r() * 256, y = r() * 256; g.strokeStyle = 'rgba(' + (v * 1.1 | 0) + ',' + (v | 0) + ',' + (v * 0.8 | 0) + ',0.5)'; g.lineWidth = 0.8 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y + 14 + r() * 26); g.stroke(); } for (let y = 40; y < 256; y += 52) { g.fillStyle = 'rgba(30,24,18,0.22)'; g.fillRect(0, y, 256, 5); } return tex(c, true, true); }
    g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a372a'; g.fillRect(0, 150, 256, 106); for (let x = 0; x < 256; x += 8) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.3 + ')'; g.fillRect(x, 150, 1.5, 106); }
    [0, 62, 126, 190, 250].forEach(function (x) { g.fillStyle = '#3a2a20'; g.fillRect(x, 0, 7, 256); }); [0, 72, 146, 248].forEach(function (y) { g.fillStyle = '#3a2a20'; g.fillRect(0, y, 256, 8); });
    [[70, 84], [134, 84], [198, 10], [8, 10], [134, 10]].forEach(function (p) { g.fillStyle = '#f7f1df'; g.fillRect(p[0], p[1], 52, 58); g.strokeStyle = '#4a372a'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(p[0] + k * 13, p[1]); g.lineTo(p[0] + k * 13, p[1] + 58); g.stroke(); } for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(p[0], p[1] + k * 14.5); g.lineTo(p[0] + 52, p[1] + k * 14.5); g.stroke(); } });
    g.fillStyle = '#1f1712'; g.fillRect(72, 168, 46, 80); return tex(c, true, true);
  }
  function minka(group, s, M, winter) {
    if (!M.thatch) { M.thatch = new THREE.MeshStandardMaterial({ vertexColors: true, map: minkaTex('thatch'), roughness: 1, side: THREE.DoubleSide }); M.minkaWall = new THREE.MeshStandardMaterial({ vertexColors: true, map: minkaTex('wall'), roughness: 0.9, side: THREE.DoubleSide }); }
    const w = new Mesher(), t = new Mesher(), c = -(RT.halfWidth(s) + RT.SHOULDER + 26), hx = 5, hz = 8, at = function (x, y, z) { return pt(s + z, c + x, y); }, snow = winter ? 0xf2f6fa : 0xffffff, k = winter ? 1 : 0.85;
    // 壁：1・2階と、妻側の3階（兜の口）
    const U = function (a, b, y0, y1) { return [[a, y0], [b, y0], [b, y1], [a, y1]]; };
    w.quad(at(hx, 0, -hz), at(hx, 0, hz), at(hx, 5.2, hz), at(hx, 5.2, -hz), 0xffffff, U(0, 2, 0, 1), 0.9); w.quad(at(-hx, 0, hz), at(-hx, 0, -hz), at(-hx, 5.2, -hz), at(-hx, 5.2, hz), 0xffffff, U(0, 2, 0, 1), 0.8);
    [-1, 1].forEach(function (d) { w.quad(at(-hx, 0, d * hz), at(hx, 0, d * hz), at(hx, 5.2, d * hz), at(-hx, 5.2, d * hz), 0xffffff, U(0, 1.25, 0, 1), 0.85); w.quad(at(-hx * 0.74, 5.2, d * hz * 0.98), at(hx * 0.74, 5.2, d * hz * 0.98), at(hx * 0.5, 7.6, d * hz * 0.98), at(-hx * 0.5, 7.6, d * hz * 0.98), 0xffffff, U(0.2, 1.05, 0.55, 1), 0.85); });
    // 屋根：軒 y 4.9、棟 y 11.6。平側は急な斜面、妻側は上半分だけが寄棟
    const ex = hx + 1.3, ez = hz + 1.1, RY = 11.6, rz = hz * 0.62, my = 7.5, mx = ex * (1 - (my - 4.9) / (RY - 4.9)) + 0.15;
    [-1, 1].forEach(function (d) {
      t.quad(at(d * ex, 4.9, -ez), at(d * ex, 4.9, ez), at(d * mx, my, ez), at(d * mx, my, -ez), snow, U(0, 4, 0, 0.8), k); t.quad(at(d * mx, my, -ez), at(d * mx, my, ez), at(0, RY, rz), at(0, RY, -rz), snow, [[0, 0.8], [4, 0.8], [3.2, 2], [0.8, 2]], k);
      t.quad(at(d * ex, 4.55, -ez), at(d * ex, 4.55, ez), at(d * ex, 4.9, ez), at(d * ex, 4.9, -ez), 0xffffff, U(0, 4, 0, 0.1), 0.45);
      t.quad(at(-mx, my, d * ez), at(mx, my, d * ez), at(0, RY, d * rz), at(0, RY, d * rz), snow, [[0, 0], [2, 0], [1, 1.4], [1, 1.4]], k * 0.9); t.quad(at(-ex, 4.9, d * ez), at(ex, 4.9, d * ez), at(ex, 5.3, d * (hz + 0.1)), at(-ex, 5.3, d * (hz + 0.1)), snow, U(0, 2, 0, 0.3), k * 0.9);
      [-1, 1].forEach(function (e) { t.quad(at(e * ex, 4.7, d * ez), at(e * mx, my - 0.3, d * ez), at(e * mx, my, d * ez), at(e * ex, 5.05, d * ez), 0xffffff, U(0, 0.8, 0, 0.1), 0.5); });
    });
    for (let z = -rz; z <= rz + 0.1; z += rz / 3) { const a = [at(-0.9, RY - 0.75, z - 0.12), at(0, RY + 0.35, z - 0.12), at(0.9, RY - 0.75, z - 0.12)], b = [at(-0.9, RY - 0.75, z + 0.12), at(0, RY + 0.35, z + 0.12), at(0.9, RY - 0.75, z + 0.12)]; t.quad(a[0], b[0], b[1], a[1], 0x6a5848, null, 1); t.quad(a[1], b[1], b[2], a[2], 0x6a5848, null, 1); }      // 棟の押さえ木
    [[w, M.minkaWall], [t, M.thatch]].forEach(function (q) { const m = q[0].mesh(q[1], true); if (m) group.add(m); });
  }
  // ---------------------------------------------------------------- 大江の山を越える送電鉄塔
  const TOWERS = [10350, 10700, 11050, 11400, 11750, 12100];
  const towerAt = function (s) { const lat = 112 + 14 * Math.sin(s * 0.004); const p = RT.pointAt(s, lat); return { x: p.x, z: p.z, h: p.h, y: R13.Renderer.groundY(s, lat) - 0.5 }; };
  function towers(self, group, s0, s1, M) {
    const T = new Mesher(), line = [];
    TOWERS.forEach(function (s, i) {
      if (s < s0 || s >= s1) return; const a = towerAt(s), H = 42, W = 21;
      [[Math.cos(a.h), Math.sin(a.h)], [Math.sin(a.h), -Math.cos(a.h)]].forEach(function (d, j) { const w = W / 2 * (j ? 0.42 : 1), u = j ? 0.29 : 0; T.quad([a.x - d[0] * w, a.y, a.z - d[1] * w], [a.x + d[0] * w, a.y, a.z + d[1] * w], [a.x + d[0] * w, a.y + H, a.z + d[1] * w], [a.x - d[0] * w, a.y + H, a.z - d[1] * w], 0xffffff, [[u, 0], [1 - u, 0], [1 - u, 1], [u, 1]], 0.8); });
      if (i + 1 < TOWERS.length) { const b = towerAt(TOWERS[i + 1]); [[0.61, 0.90], [0.72, 0.81], [0.66, 0.72]].forEach(function (q) { [-1, 1].forEach(function (d) { const o = d * q[0] * W / 2, y = q[1] * H; let px = null; for (let k = 0; k <= 12; k++) { const t = k / 12, sag = 4 * t * (1 - t) * 9, x = a.x + Math.cos(a.h) * o + (b.x + Math.cos(b.h) * o - a.x - Math.cos(a.h) * o) * t, z = a.z + Math.sin(a.h) * o + (b.z + Math.sin(b.h) * o - a.z - Math.sin(a.h) * o) * t, yy = a.y + y + (b.y - a.y) * t - sag; if (px) line.push(px[0], px[1], px[2], x, yy, z); px = [x, yy, z]; } }); }); }
    });
    const m = T.mesh(M.tower, false); if (m) group.add(m);
    if (line.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); g.computeBoundingSphere(); const l = new THREE.LineSegments(g, M.wire); l.userData.ownGeo = true; group.add(l); }
    void self;
  }

  // ================================================================ 組み込み
  const origTunnel = P._tunnel;
  P._tunnel = function (group, s0, s1) {
    const n = group.children.length; origTunnel.call(this, group, s0, s1);
    if (s0 < FROM || s0 >= TO) return;
    group.children.slice(n).forEach(function (o) { if (o.type === 'Group') { group.remove(o); o.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material && x.userData.ownMat) x.material.dispose(); }); } });      // 元の四角い坑口は使わない
  };
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) { const group = origChunk.call(this, k); try { build(this, group, k); } catch (e) { if (G.console) console.error(e); } return group; };
  // ---------------------------------------------------------------- 谷の向こう岸と、道路の地形の外側に続く山
  // 道路からの距離で高さを決めた大きな起伏（60 m 格子）。道路の近くでは地面の下に隠れる
  let HL = null;
  function vnoise(x, z) { const h = function (i, j) { return hash(i * 1.37 + j * 57.31); }, i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }
  function hillData() {
    if (HL) return HL; const road = [], sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = 9300; s <= 22500; s += 40) { const p = RT.pointAt(s, 0); road.push([p.x, p.z, p.y, p.h, s]); if (s >= 12000 && s <= 20100) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } }
    const C = 60, R = 860, nx = Math.ceil((x1 - x0 + 2 * R) / C), nz = Math.ceil((z1 - z0 + 2 * R) / C), H = []; x0 -= R; z0 -= R;
    const base = {}; const bs = function (s, side) { const k = Math.round(s / 200) * 200 * side; if (base[k] == null) { const q = Math.abs(k) || 200, e = RT.edgeW(q, side) + RT.SHOULDER; base[k] = R13.Renderer.groundY(q, side * (e + 229)) - RT.pointAt(q, side * (e + 229)).y; } return base[k]; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * C, z = z0 + j * C; let bd = 1e18, b = null; for (const p of road) { const d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (d < bd) { bd = d; b = p; } } const d = Math.sqrt(bd);
      if (d > R || b[4] < 12000 || b[4] > 20100) { H.push(null); continue; }
      const side = (x - b[0]) * Math.cos(b[3]) + (z - b[1]) * Math.sin(b[3]) > 0 ? 1 : -1, land = RT.landAt(b[4], side), low = land === 'valley' ? -64 : -14, bb = bs(b[4], side), fade = sm((b[4] - 12000) / 900) * (1 - sm((b[4] - 19040) / 1000));
      const rise = (side < 0 ? 104 : 66) * sm((d - 225) / 430) * (0.62 + 0.76 * vnoise(x / 330, z / 330)) + 16 * (vnoise(x / 110 + 9, z / 110) - 0.5) * sm((d - 260) / 160);
      H.push({ x: x, z: z, d: d, y: b[2] + (d < 222 ? low : bb - 3 + (rise - 6) * fade), s: b[4] });
    }
    for (let n = 0; n < 3; n++) { const Y = H.map(function (p, k) { if (!p || p.d < 235) return p ? p.y : 0; let a = p.y * 2, w = 2; [1, -1, nx + 1, -nx - 1].forEach(function (o) { const q = H[k + o]; if (q && q.d > 200) { a += q.y; w++; } }); return a / w; }); H.forEach(function (p, k) { if (p) p.y = Y[k]; }); }      // 尾根をなめらかに
    return (HL = { nx: nx, nz: nz, H: H, C: C });
  }
  // 谷の向こうの山の木：目の高さに近い低い角度で見える所（道路から 230〜540 m）に、樹冠を並べて植える
  function hillForest(self, g, at, ti, tj, T, D) {
    if (self.quality === 'light') return;
    const L = [], pal = FOREST[self.season] || FOREST.summer, K = ['buna', 'nara', 'keyaki', 'buna', 'nara', 'buna', 'cedar'], N = self.quality === 'high' ? 4 : 3;
    for (let j = tj; j < Math.min(tj + T, D.nz); j++) for (let i = ti; i < Math.min(ti + T, D.nx); i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (!a || !b || !c || !d) continue;
      if (Math.max(a.d, b.d, c.d, d.d) < 232 || Math.min(a.d, b.d, c.d, d.d) > 540) continue;
      for (let n = 0; n < N * N; n++) {
        const h0 = hash(i * 3.17 + j * 41.3 + n * 7.77), h1 = hash(i * 5.31 + j * 17.9 + n * 3.41), h2 = hash(i * 1.93 + j * 29.7 + n * 11.3), u = (n % N + 0.12 + h0 * 0.76) / N, v = (Math.floor(n / N) + 0.12 + h1 * 0.76) / N;
        const mix = function (k) { return v >= u ? a[k] + v * (d[k] - a[k]) + u * (c[k] - d[k]) : a[k] + u * (b[k] - a[k]) + v * (c[k] - b[k]); }, ds = mix('d'); if (ds < 233 || ds > 470 + 90 * h2) continue;
        const x = mix('x'), z = mix('z'), kind = K[Math.floor(h2 * 7)], ced = kind === 'cedar', big = 0.70 + 0.52 * vnoise(x / 70 + 5, z / 70);
        L.push({ x: x, y: mix('y') - 0.9, z: z, h: (ced ? 15.5 : 13) + 4 * h0, wk: ced ? 1.2 : 1.36, kind: kind, c: ced ? 0x3f5538 : pal[Math.floor(hash(h1 * 91 + n) * pal.length)], f: big * (0.80 + 0.22 * h1) });
      }
    }
    if (L.length) R13.flora.add(self, g, L, { shadow: false, far: true });
  }
  function hills(self, s) {
    const on = s > 10800 && s < 20400, LS = R13.landscape; if (!on || !LS) { if (self._hills) self._hills.visible = false; return; }
    const key = self.season + '|' + self.quality;
    if (self._hills && self._hillsKey !== key) { self.scene.remove(self._hills); self._hills.children.forEach(function (m) { m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); self._hills = null; }
    if (!self._hills) {
      const D = hillData(), g = new THREE.Group(), mat = LS.seasonMats(self.season).canopyFar, T = 10, winter = self.season === 'winter', k0 = winter ? 0.8 : (self.season === 'autumn' ? 0.27 : 0.32), at = function (i, j) { return D.H[j * (D.nx + 1) + i]; };
      for (let tj = 0; tj < D.nz; tj += T) for (let ti = 0; ti < D.nx; ti += T) {
        const pos = [], uv = [], col = []; for (let j = tj; j < Math.min(tj + T, D.nz); j++) for (let i = ti; i < Math.min(ti + T, D.nx); i++) {
          const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (!a || !b || !c || !d || (a.d < 222 && b.d < 222 && c.d < 222 && d.d < 222)) continue;
          [a, d, c, a, c, b].forEach(function (p) { pos.push(p.x, p.y, p.z); uv.push((p.x + p.y * 0.4) / 46, (p.z + p.y * 0.4) / 46); const n = k0 * (0.62 + 0.76 * vnoise(p.x / 95 + 3, p.z / 95)); col.push(n, n, n); });
        }
        hillForest(self, g, at, ti, tj, T, D);
        if (!pos.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); q.computeBoundingSphere(); g.add(new THREE.Mesh(q, mat));
      }
      self._hills = g; self._hillsKey = key; self.scene.add(g);
    }
    self._hills.visible = true;
  }

  // 山あいのかすみ：谷の向こうの森が、白い水面のように見えないよう、霞の色を森の色に寄せる
  const FOG = { spring: 0x66895f, summer: 0x426a56, autumn: 0x7e684c, winter: 0xb8c4d0, rain: 0x687a78, sunset: 0x8c6456, night: 0x0e1828 };
  const HAZE = { spring: 0x93b494, summer: 0x789f90, autumn: 0xb3a08a, winter: 0xcfd8e0, rain: 0x8b9c9a, sunset: 0xb98a72, night: 0x18264a };
  const tint = new THREE.Color(), tint2 = new THREE.Color(), near = function (s) { const q = function (a, b) { const t = Math.max(0, Math.min(1, (s - a) / (b - a))); return t * t * (3 - 2 * t); }; return q(12300, 13400) * (1 - q(19340, 20200)); };
  const origPaint = P._paintMountains;
  P._paintMountains = function () { const r = origPaint.apply(this, arguments); if (this.rings) this.rings.forEach(function (g) { g.haze0 = g.mat.uniforms.haze.value.clone(); }); return r; };
  const origWx = P._weatherFx;
  P._weatherFx = function (dt, sim) {
    const r = origWx.apply(this, arguments); if (!sim || !this.rings) return r;
    const k = near(sim.st.s), id = this._night ? 'night' : this.sceneryId === 'rain' ? 'rain' : (this.sceneryId === 'sunset' || this.gradeId === 'sunset' ? 'sunset' : this.season), wx = Math.max(this.weatherW || 0, 0); tint.setHex(HAZE[id] || HAZE.summer);
    if (k > 0) { tint2.setHex(FOG[id] || FOG.summer); this.scene.fog.color.lerp(tint2, k * 0.85 * (1 - wx * 0.8)); this.scene.fog.far *= 1 + 1.25 * k * Math.max(0, 1 - wx * 1.5); }      // 山の中では霞を薄く（遠い区間の山の端が、灰色の板のように浮かないように）
    hills(this, sim.st.s);
    this.rings.forEach(function (g) { if (g.haze0) g.mat.uniforms.haze.value.copy(g.haze0).lerp(tint, k * 0.72); });
    return r;
  };
  // 里山（楯山公園など）の木：y(半径の割合, 角度) の面に植える
  function hillTrees(self, group, l, surf) {
    const lists = [[], [], [], []], r = rng(l.s + 3), pal = l.col === 'sakura' && self.season === 'spring' ? [0xf0b8cc, 0xf6cede, 0xe8a4bc, 0x9cc258, 0x86b04a] : (FOREST[self.season] || FOREST.summer), n = Math.round(Math.min(1800, l.r * l.r * 0.0150) * (self.quality === 'light' ? 0.4 : 1)), dir = l.lat < 0 ? 0.9 : Math.PI - 0.9;      // 近づくときと通りすぎるときに見える側（手前と道路の側）だけに植える
    for (let i = 0; i < n; i++) { const p = surf(Math.sqrt(0.004 + 0.996 * r()) * 0.88, dir + (r() - 0.5) * 4.4); lists[Math.floor(r() * 3)].push({ x: p[0], y: p[1] - 0.6, z: p[2], w: 8 + r() * 4, h: (l.r > 200 ? 11 : 8) + r() * 4, rot: r() * 1.2 - 0.6, c: pal[Math.floor(r() * pal.length)], f: 0.8 + r() * 0.4 }); }
    plant(self, group, lists, true);
  }
  R13.gassan = { hillTrees: hillTrees, louvers: louvers, mats: mats, Mesher: Mesher, pt: pt, RACKS: RACKS, LOUVERS: LOUVERS, LAMPS: LAMPS, TOWERS: TOWERS, prepare: function (self, sim) { mats(self); hillData(); const c = sim && sim.course; if (!c || (c.start < 20400 && c.end > 10800)) hills(self, 12000); } };
})(typeof window !== 'undefined' ? window : globalThis);
