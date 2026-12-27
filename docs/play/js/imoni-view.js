/* imoni-view.js — 「芋煮をとどけよう」の見た目：車の屋根の大鍋（汁の揺れ・湯気・しぶき）、道の上の具材、
   HUD の芋煮ゲージと具材、章のはじまりと★、ゴールの芋煮会（テント・大鍋・集まった人）、結果画面の芋煮会カード。
   計算は imoni.js。鍋の形は city-hero.js と共用。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13, THREE = G.THREE, IM = R13 && R13.imoni;
  if (!R13 || !R13.Renderer || !THREE || !IM || !R13.hero) return;
  const RT = R13.route, P = R13.Renderer.prototype, $ = function (id) { return document.getElementById(id); };
  const JP = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (srgb !== false) t.encoding = THREE.sRGBEncoding; return t; }

  // ================================================================ 具材の絵（128×128）
  function rad(g, x, y, r, a, b) { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  const DRAW = {
    satoimo: function (g) { [[44, 74, 30], [84, 78, 28], [64, 48, 27]].forEach(function (p) { g.fillStyle = rad(g, p[0], p[1], p[2] * 1.15, '#fffaf0', '#cbb491'); g.beginPath(); g.ellipse(p[0], p[1], p[2], p[2] * 0.86, 0.2, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(120,96,62,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1] - 2, p[2] * 0.55, 3.5, 5.6); g.stroke(); }); },
    gyu: function (g) { [[-0.15, 40], [0.1, 74]].forEach(function (q) { g.save(); g.translate(64, q[1]); g.rotate(q[0]); g.fillStyle = '#a8322c'; g.beginPath(); g.moveTo(-46, 4); g.bezierCurveTo(-40, -26, -8, -14, 8, -20); g.bezierCurveTo(34, -28, 52, -8, 44, 10); g.bezierCurveTo(30, 28, -2, 14, -18, 22); g.bezierCurveTo(-36, 28, -48, 18, -46, 4); g.fill(); g.strokeStyle = '#f6ddd2'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, 10); g.bezierCurveTo(-20, -8, 6, 10, 40, -8); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-26, -8); g.quadraticCurveTo(-8, -4, 4, -12); g.moveTo(8, 12); g.quadraticCurveTo(20, 6, 32, 10); g.stroke(); g.restore(); }); },
    konnyaku: function (g) { [[40, 78, 0.2], [84, 82, -0.3], [62, 46, 0.1]].forEach(function (p) { g.save(); g.translate(p[0], p[1]); g.rotate(p[2]); g.fillStyle = rad(g, 0, 0, 34, '#a49c98', '#5d5553'); g.beginPath(); g.moveTo(-26, 10); g.bezierCurveTo(-30, -14, -8, -24, 10, -20); g.bezierCurveTo(30, -16, 30, 8, 20, 18); g.bezierCurveTo(4, 26, -20, 24, -26, 10); g.fill(); g.fillStyle = 'rgba(30,26,26,0.6)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.sin(i * 2.4) * 16, Math.cos(i * 3.1) * 12, 1.6, 0, 6.3); g.fill(); } g.restore(); }); },
    negi: function (g) { for (let i = 0; i < 4; i++) { g.save(); g.translate(38 + (i % 2) * 48, 46 + (i >> 1) * 40); g.rotate(i * 0.7); const c = i % 2 ? ['#dff0c8', '#8dbf62', '#5f9a3a'] : ['#ffffff', '#e6efd2', '#b9cf94']; [22, 16, 10].forEach(function (r, k) { g.fillStyle = c[2 - k]; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, 6.3); g.fill(); }); g.fillStyle = '#4c7a30'; g.beginPath(); g.ellipse(0, 0, 4.5, 3.6, 0, 0, 6.3); g.fill(); g.restore(); } },
    kinoko: function (g) { [[40, 60, 22], [84, 56, 25], [62, 84, 19]].forEach(function (p) { g.fillStyle = '#efe4d0'; g.beginPath(); g.moveTo(p[0] - 9, p[1]); g.lineTo(p[0] - 6, p[1] + 36); g.quadraticCurveTo(p[0], p[1] + 42, p[0] + 7, p[1] + 36); g.lineTo(p[0] + 9, p[1]); g.fill(); g.fillStyle = rad(g, p[0], p[1] - 4, p[2] * 1.2, '#b98e64', '#5c3b22'); g.beginPath(); g.moveTo(p[0] - p[2], p[1] + 4); g.bezierCurveTo(p[0] - p[2], p[1] - p[2] * 1.1, p[0] + p[2], p[1] - p[2] * 1.1, p[0] + p[2], p[1] + 4); g.quadraticCurveTo(p[0], p[1] + 11, p[0] - p[2], p[1] + 4); g.fill(); }); },
    buta: function (g) { [[-0.12, 42], [0.12, 78]].forEach(function (q) { g.save(); g.translate(64, q[1]); g.rotate(q[0]); g.fillStyle = '#eaa9a0'; g.beginPath(); g.moveTo(-46, 2); g.bezierCurveTo(-38, -22, -6, -12, 10, -18); g.bezierCurveTo(36, -24, 52, -6, 44, 10); g.bezierCurveTo(28, 24, -4, 12, -20, 20); g.bezierCurveTo(-38, 26, -48, 14, -46, 2); g.fill(); g.strokeStyle = '#fff4ee'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-38, 12); g.bezierCurveTo(-18, 0, 8, 14, 38, 2); g.stroke(); g.strokeStyle = '#d4867c'; g.lineWidth = 4; g.beginPath(); g.moveTo(-34, -4); g.bezierCurveTo(-14, -10, 8, -2, 34, -10); g.stroke(); g.restore(); }); },
    atsuage: function (g) { [[34, 66, 0], [66, 44, 1]].forEach(function (p) { const x = p[0], y = p[1]; g.fillStyle = '#e2b25a'; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 16, y - 16); g.lineTo(x + 48, y - 4); g.lineTo(x + 18, y + 14); g.fill(); g.fillStyle = '#fbf6ea'; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 18, y + 14); g.lineTo(x + 18, y + 42); g.lineTo(x - 14, y + 26); g.fill(); g.fillStyle = '#c98f38'; g.beginPath(); g.moveTo(x + 18, y + 14); g.lineTo(x + 48, y - 4); g.lineTo(x + 48, y + 24); g.lineTo(x + 18, y + 42); g.fill(); g.fillStyle = 'rgba(160,100,30,0.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + 6 + (i * 7) % 28, y - 6 + (i * 5) % 12, 2.4, 0, 6.3); g.fill(); } }); },
    miso: function (g) { g.fillStyle = '#8a5a34'; g.beginPath(); g.moveTo(22, 56); g.lineTo(106, 56); g.lineTo(98, 108); g.lineTo(30, 108); g.fill(); g.strokeStyle = '#e2bf6c'; g.lineWidth = 5; [68, 98].forEach(function (y) { g.beginPath(); g.moveTo(24, y); g.lineTo(104, y); g.stroke(); }); g.fillStyle = rad(g, 64, 44, 44, '#d99a52', '#9a5c22'); g.beginPath(); g.moveTo(20, 56); g.bezierCurveTo(26, 32, 50, 36, 60, 20); g.bezierCurveTo(74, 34, 104, 32, 108, 56); g.fill(); }
  };
  const CV = R13.cargoView, CG = R13.cargo; if (CV) Object.assign(DRAW, CV.DRAW);      // さくらんぼ・雪・米俵で集める物（cargo-view.js）
  const ICON = {}, URLS = {};
  function icon(k) { if (ICON[k]) return ICON[k]; const c = canvas(128, 128), g = c.getContext('2d'); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3; DRAW[k](g); ICON[k] = c; return c; }
  function iconUrl(k) { return URLS[k] || (URLS[k] = icon(k).toDataURL('image/png')); }

  // ================================================================ 道の上の具材
  function badgeTex(k) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = rad(g, 128, 128, 122, '#fffdf4', '#ffe3a0'); g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.fill(); g.strokeStyle = '#e8a324'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 108, 0, 6.3); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 98, 0, 6.3); g.stroke(); g.drawImage(icon(k), 48, 48, 160, 160); return tex(c);
  }
  function glowTex() { const c = canvas(64, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,220,130,0)'); q.addColorStop(1, 'rgba(255,214,110,0.55)'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); return tex(c); }
  function ringTex() { const c = canvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 30, 64, 64, 63); q.addColorStop(0, 'rgba(255,214,110,0)'); q.addColorStop(0.62, 'rgba(255,206,90,0.15)'); q.addColorStop(0.82, 'rgba(255,196,60,0.95)'); q.addColorStop(1, 'rgba(255,196,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c); }
  function assets(self) {
    if (self._imA) return self._imA;
    const A = { badge: {}, disc: new THREE.CircleGeometry(0.78, 28), ring: new THREE.PlaneGeometry(3.0, 3.0), shaft: new THREE.CylinderGeometry(0.85, 1.05, 3.2, 20, 1, true), drop: new THREE.SphereGeometry(0.05, 6, 4) };
    A.ring.rotateX(-Math.PI / 2); A.shaft.translate(0, 1.6, 0);
    Object.keys(DRAW).forEach(function (k) { A.badge[k] = new THREE.MeshBasicMaterial({ map: badgeTex(k), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false, fog: true }); });
    A.ringM = new THREE.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false });
    A.shaftM = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    A.dropM = new THREE.MeshStandardMaterial({ color: 0x8a5220, roughness: 0.25 });
    self._imA = A; return A;
  }
  const POOL = 5;
  function items(self, sim, dt) {
    const A = assets(self), p = sim.st.pot; let pool = self._imPool;
    if (!pool) {
      pool = self._imPool = [];
      for (let i = 0; i < POOL; i++) { const g = new THREE.Group(), d = new THREE.Mesh(A.disc, A.badge.satoimo), r = new THREE.Mesh(A.ring, A.ringM), sh = new THREE.Mesh(A.shaft, A.shaftM); d.renderOrder = 4; r.position.y = 0.03; sh.renderOrder = 3; g.add(d); g.add(r); g.add(sh); g.visible = false; self.scene.add(g); pool.push({ g: g, d: d, r: r, sh: sh, it: null, t: 0 }); }
    }
    const s = sim.st.s, near = p.items.filter(function (it) { return !it.miss && !it.got && it.s > s - 6 && it.s < s + 330; }).slice(0, POOL);
    pool.forEach(function (o) { if (o.it && o.it.got && o.t < 0.45) { o.t += dt; return; } if (!o.it || near.indexOf(o.it) < 0) { o.it = null; o.g.visible = false; } });
    near.forEach(function (it) { if (pool.some(function (o) { return o.it === it; })) return; const o = pool.filter(function (q) { return !q.it; })[0]; if (!o) return; o.it = it; o.t = 0; o.d.material = A.badge[it.k]; const lat = RT.lateralOfLane(Math.min(it.lane, RT.lanesAt(it.s) - 1), 1), q = RT.pointAt(it.s, lat); o.g.position.set(q.x, q.y, q.z); o.g.rotation.y = -q.h; o.g.visible = true; });
    const tm = self.time || 0, cam = self.camera.position;
    pool.forEach(function (o) {
      if (!o.it) return; const got = o.it.got, k = got ? o.t / 0.45 : 0, dst = Math.hypot(cam.x - o.g.position.x, cam.z - o.g.position.z), sc = 1 + Math.min(1.1, dst / 260);
      o.d.position.y = 1.55 * sc + Math.sin(tm * 2.4 + o.it.s) * 0.12 + k * 1.8; o.d.scale.setScalar(sc * (1 + k * 0.7) * (got ? 1 - k * k : 1)); o.d.rotation.y = Math.sin(tm * 1.4 + o.it.s) * 0.35 + k * 6;
      o.r.scale.setScalar((1 + Math.sin(tm * 3 + o.it.s) * 0.06) * (1 + k)); o.sh.visible = !got; if (got && o.t >= 0.45) { o.it = null; o.g.visible = false; }
    });
  }

  // ================================================================ 車の屋根の大鍋
  // 屋根の形（車体ごとの高さ・前後の位置）
  function seat(sim, g) { const H = sim.dims.hgt, id = sim.car && sim.car.id; g.position.set(0, H - (id === 'sport' ? 0.02 : 0.0) + 0.01, id === 'sport' ? 0.22 : (id === 'compact' ? 0.12 : 0.18)); }
  function roofPot(self, sim, dt) {
    const mesh = self.playerMesh, cargo = sim.st.pot.cargo || 'imoni'; if (!mesh) return;
    let r = self._imRoof; if (r && r.cargo !== cargo) { if (r.g.parent) r.g.parent.remove(r.g); r = self._imRoof = null; }
    if (cargo !== 'imoni' && CV) {                                       // さくらんぼ・月山の雪・米俵
      if (!r || r.owner !== mesh) { const g = new THREE.Group(), up = CV.LOAD[cargo](g); seat(sim, g); mesh.add(g); r = self._imRoof = { owner: mesh, g: g, up: up, cargo: cargo }; }
      r.g.visible = self.camMode !== 'bonnet'; r.up(sim.st.pot, sim.slosh || { x: 0, z: 0 }, dt, self.time || 0); drops(self, sim, dt, r, cargo === 'snow' ? 0 : (sim.potRate || 0), CV.DROP[cargo]); return;
    }
    if (!r || r.owner !== mesh) {
      const M = R13.hero.mats(self), g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.8 }), rope = new THREE.MeshStandardMaterial({ color: 0xd8c08a, roughness: 0.9 });
      const bx = function (w, h, d, x, y, z, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
      [-0.32, 0, 0.32].forEach(function (z) { bx(1.02, 0.045, 0.12, 0, 0, z, wood); }); [-0.42, 0.42].forEach(function (x) { bx(0.05, 0.05, 0.86, x, -0.045, 0, M.potIron); });
      const pot = R13.hero.pot(M, 0.33, false); pot.position.y = 0.03; g.add(pot);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.016, 6, 28), M.potGold); lip.rotation.x = Math.PI / 2; lip.position.y = 0.03 + 0.236; g.add(lip);
      [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), rope); o.position.set(a * 0.38, 0.12, b * 0.20); o.rotation.set(b * -0.35, 0, a * 0.42); g.add(o); }); });
      const soupParts = pot.children.filter(function (c) { return c.material === M.potSoup || c.material === M.potImo || c.material === M.potGreen; }); soupParts.forEach(function (c) { pot.remove(c); }); if (R13.city && R13.city.merge) R13.city.merge(g);      // 動かない部品は材質ごとに1つへ
      const steam = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.15), M.steam.clone()); m.renderOrder = 5; g.add(m); steam.push(m); }
      const soup = new THREE.Group(); soupParts.forEach(function (c) { c.position.y -= 0.61 * 0.33; soup.add(c); }); if (R13.city && R13.city.merge) R13.city.merge(soup);
      const sg = new THREE.Group(); sg.position.y = 0.03; g.add(sg); soup.position.y = 0.61 * 0.33; sg.add(soup);
      seat(sim, g); mesh.add(g); r = self._imRoof = { owner: mesh, g: g, soup: soup, steam: steam, mat: null, cargo: cargo };
    }
    r.g.visible = self.camMode !== 'bonnet';
    const q = sim.slosh || { x: 0, z: 0 }, p = sim.st.pot, lv = 0.20 + 0.42 * p.soup / 100;
    r.soup.position.y = lv * 0.33; const w = 0.62 + 0.38 * Math.min(1, p.soup / 70); r.soup.scale.set(w, 1, w);
    r.soup.rotation.z = Math.max(-0.42, Math.min(0.42, q.x * 0.55)); r.soup.rotation.x = Math.max(-0.42, Math.min(0.42, q.z * 0.55));
    const tm = self.time || 0, v = Math.min(1, sim.st.speed / 18);
    r.steam.forEach(function (m, i) { const t = (tm * 0.55 + i / 3) % 1; m.position.set(Math.sin(tm * 0.9 + i * 2) * 0.06, 0.45 + t * 0.75 * (1 - v * 0.55), 0.1 + t * v * 1.5); m.rotation.y = Math.sin(i * 9) * 0.4; m.scale.set(0.6 + t * 0.8, 0.7 + t * 0.5, 1); m.material.opacity = (0.55 * Math.sin(Math.PI * t)) * (p.soup > 3 ? 1 : 0) * (1 - v * 0.35); });
    drops(self, sim, dt, r, IM.spillRate(sim.potTilt || 0, p.soup), 0x8a5220);
  }
  // しぶき（汁・こぼれた実・米つぶ）
  function drops(self, sim, dt, r, rate, color) {
    const q = sim.slosh || { x: 0, z: 0 }, p = sim.st.pot; let D = self._imDrops; assets(self).dropM.color.setHex(color);
    if (!D) { const A = assets(self); D = self._imDrops = { im: new THREE.InstancedMesh(A.drop, A.dropM, 48), l: [], acc: 0 }; D.im.frustumCulled = false; D.im.count = 0; self.scene.add(D.im); }
    if (rate > 0 && p.soup > 0.5 && dt > 0) {
      D.acc += dt * Math.min(46, 8 + rate * 7); const wp = new THREE.Vector3(); r.g.getWorldPosition(wp); const h = RT.pointAt(sim.st.s, 0).h, l = Math.hypot(q.x, q.z) || 1, ux = q.x / l, uz = q.z / l, rx = Math.cos(h), rz = Math.sin(h), fx = Math.sin(h), fz = -Math.cos(h), sp = sim.st.speed * 0.72;
      while (D.acc >= 1) { D.acc -= 1; if (D.l.length >= 48) D.l.shift(); const j = (Math.random() - 0.5) * 1.6, a = ux * Math.cos(j) - uz * Math.sin(j), b = ux * Math.sin(j) + uz * Math.cos(j), k = 0.7 + Math.random() * 1.3; D.l.push({ x: wp.x + (rx * a + fx * b) * 0.4, y: wp.y + 0.30, z: wp.z + (rz * a + fz * b) * 0.4, vx: (rx * a + fx * b) * k + fx * sp, vy: 1.0 + Math.random() * 1.4, vz: (rz * a + fz * b) * k + fz * sp, t: 0, s: 0.7 + Math.random() * 1.0 }); }
    }
    const d = self._imD || (self._imD = new THREE.Object3D()); D.l = D.l.filter(function (o) { o.t += dt; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; return o.t < 0.9; });
    D.l.forEach(function (o, i) { d.position.set(o.x, o.y, o.z); d.scale.setScalar(o.s); d.rotation.set(0, 0, 0); d.updateMatrix(); D.im.setMatrixAt(i, d.matrix); }); D.im.count = D.l.length; D.im.instanceMatrix.needsUpdate = true;
  }
  function clearView(self) {
    if (self._imPool) self._imPool.forEach(function (o) { o.it = null; o.g.visible = false; });
    if (self._imRoof) { if (self._imRoof.g.parent) self._imRoof.g.parent.remove(self._imRoof.g); self._imRoof = null; }
    if (self._imDrops) { self._imDrops.l = []; self._imDrops.im.count = 0; }
  }
  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    try {
      const on = sim && sim.st && sim.st.pot && sim.dims && !(opts && opts.replay);
      if (on) { roofPot(this, sim, Math.min(dt || 0, 0.1)); items(this, sim, Math.min(dt || 0, 0.1)); this._imOn = true; } else if (this._imOn) { clearView(this); this._imOn = false; }
    } catch (e) { if (!this._imErr) { this._imErr = true; if (G.console) console.error(e); } }
    return origRender.apply(this, arguments);
  };
  const origShow = P.renderShowcase;
  if (origShow) P.renderShowcase = function () { if (this._imOn) { clearView(this); this._imOn = false; } return origShow.apply(this, arguments); };

  // ================================================================ HUD
  let hud = null;
  function buildHud() {
    const bars = document.querySelector('.m-bars'), sub = document.querySelector('.prog-sub'); if (!bars || !sub) return null;
    const row = document.createElement('div'); row.className = 'bar-row pot'; row.id = 'h-pot-row'; row.innerHTML = JE('<label id="h-pot-n">芋煮</label><div class="bar soup"><div id="h-pot"></div></div><span id="h-pot-t">100 %</span>', '<label id="h-pot-n">Imoni</label><div class="bar soup"><div id="h-pot"></div></div><span id="h-pot-t">100 %</span>'); bars.appendChild(row);
    const sl = document.createElement('span'); sl.className = 'pot-slots'; sl.id = 'h-slots'; sub.insertBefore(sl, sub.lastElementChild);
    const ch = document.createElement('div'); ch.className = 'hud-chapter'; ch.id = 'h-chapter'; $('hud').appendChild(ch);
    return { row: row, bar: $('h-pot'), tx: $('h-pot-t'), slots: sl, key: '', ch: ch };
  }
  function updateHud(game, sim) {
    if (!hud && !(hud = buildHud())) return;
    const p = sim.st.pot; hud.row.style.display = p ? '' : 'none'; hud.slots.style.display = p ? '' : 'none'; if (!p) return;
    const DF = CG.of(p); if (hud.cargo !== DF.id) { hud.cargo = DF.id; $('h-pot-n').textContent = DF.bar; hud.row.dataset.cargo = DF.id; }
    const v = Math.max(0, p.soup); hud.bar.style.width = v.toFixed(1) + '%'; hud.bar.className = v < 30 ? 'crit' : (v < 55 ? 'warn' : ''); hud.tx.textContent = Math.round(v) + ' %';
    const wob = DF.id === 'imoni' ? Math.min(1, (sim.potTilt || 0) / IM.limitOf(p.soup)) : (DF.id === 'snow' ? 0 : Math.min(1, (sim.potRate || 0) * 4)); hud.row.classList.toggle('shake', wob > 0.85);
    const have = IM.have(p), done = +p.sets[p.style] || 0, key = p.style + have.map(Number).join('') + ':' + done;
    if (hud.key !== key) { hud.key = key; const S = IM.STYLES[p.style]; hud.slots.innerHTML = '<b>' + (DF.id === 'imoni' ? S.name : S.sub) + (done ? '<i>×' + done + '</i>' : '') + '</b>' + S.set.map(function (k, i) { return '<img class="' + (have[i] ? 'on' : '') + '" src="' + iconUrl(k) + '" alt="' + IM.KINDS[k].name + '">'; }).join(''); }
  }
  // 章のはじまり
  function chapterStart(game, c) {
    if (!hud && !(hud = buildHud())) return;
    game._stageAdd('chapter', hud.ch, JE('<span class="ck">第 ', '<span class="ck">Chapter ') + c.n + JE(' 章</span><span class="cn">', '</span><span class="cn">') + c.name + '</span><span class="cs">' + c.sub + '</span><span class="ct">💡 ' + c.tip + '</span>', 4.0, 0.9);
  }
  function starStr(b) { return b.map(function (x) { return x ? '<i class="st on">★</i>' : '<i class="st">★</i>'; }).join(''); }
  function chapterCard(e) {
    const ck = IM.CHECKS(e.pot, e.ch.id, e.season);
    return JE('<div class="segcard chap"><h4>第 ', '<div class="segcard chap"><h4>Ch. ') + e.ch.n + JE(' 章　', ' · ') + e.ch.name + '</h4><div class="stars">' + starStr(e.stars) + '</div>' + e.stars.map(function (x, i) { return '<div class="line ' + (x ? '' : 'off') + '"><span>' + (x ? '✓' : JE('－', '–')) + ' ' + ck[i] + '</span></div>'; }).join('') + JE('<div class="line tot"><span>章ボーナス</span><span>+', '<div class="line tot"><span>Chapter bonus</span><span>+') + e.pts + '</span></div></div>';
  }
  function chapterEnd(game, e) {
    const el = $('h-seg'), now = Date.now(), join = el.classList.contains('on') && now - (game._segAt || 0) < 1500;
    if (join) el.innerHTML += chapterCard(e); else el.innerHTML = chapterCard(e);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(game._segTO); game._segTO = setTimeout(function () { el.classList.remove('on'); }, join ? 8000 : 6000);
  }
  const WHY = { brake: JE('急ブレーキ', 'hard braking'), accel: JE('急発進', 'fast start'), side: JE('横揺れ', 'sideways sway'), crash: JE('衝撃', 'impact'), corner: JE('カーブが速い', 'bend taken too fast'), speed: JE('70 km/h をこえる振動', 'vibration above 70 km/h'), rough: JE('道の端のでこぼこ', 'bumps at the road’s edge'), shift: JE('横揺れ', 'sideways sway') };
  function onEvent(game, e) {
    const A = game.audio, IMG = function (k) { return IM.KINDS[k].name; }, DF = CG.of(game.sim && game.sim.st.pot);
    switch (e.type) {
      case 'potPick': { game._toast('+' + e.pts + JE('　', ' ') + IMG(e.k) + JE('をゲット（', ' collected (') + e.have + JE('/5）', '/5)') + (e.soup > 0.4 ? JE('　', ' · ') + DF.gain + ' +' + Math.round(e.soup) + '%' : ''), 'plus'); A.sfx('ingredient'); game.vibrate(25); return true; }
      case 'potSet': game._toast(DF.icon + ' ' + (DF.id === 'imoni' ? e.name : '') + DF.setWord + (e.soup > 0.4 ? ' ' + DF.gain + ' +' + Math.round(e.soup) + '%' : '') + JE('　+', ' · +') + e.pts, 'plus big', 2600); A.sfx('mission'); game.vibrate(80); return true;
      case 'potSpill': if (e.amount >= 1.2) { game._toast(DF.lost + ' −' + Math.round(e.amount) + JE('%　', '% · ') + (WHY[e.why] || ''), 'minus'); A.sfx(DF.id === 'imoni' ? 'splash' : 'thud'); game.vibrate(50); } return true;
      case 'potStyle': game._toast(JE('🍲 トンネルを抜けて ', '🍲 Out of the tunnel, now it’s ') + e.name + JE('に！　', ': ') + e.sub, 'plus big', 3600); A.sfx('vista'); return true;
      case 'chapterStart': chapterStart(game, e.ch); return true;
      case 'chapterEnd': chapterEnd(game, e); A.sfx(e.n === 3 ? 'mission' : 'segment'); if (e.fresh) game._toast(JE('★ 新しい★ ', '★ New stars: ') + e.fresh + JE(' こ', ''), 'plus'); return true;
    }
    return false;
  }

  // ================================================================ 結果・ドライバー画面
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function starsOf(bits) { return [1, 2, 4].map(function (b) { return !!((bits || 0) & b); }); }
  function resultHtml(st, course) {
    const p = st.pot, r = p && p.result, list = IM.chaptersOf(course), DF = CG.of(p); let h = '';
    if (r) h += '<div class="imoni-res"><canvas id="im-res-cv" width="360" height="230"></canvas><div class="im-tx"><div class="im-t">' + DF.icon + ' ' + (course.end >= RT.TOTAL ? JE('十六羅漢岩の' + DF.goal, DF.goal + ' at Juroku Rakan') : JE('ゴールの' + DF.goal, DF.goal + ' at the goal')) + '</div><div class="im-n"><b>' + r.servings + '</b> ' + (R13.en && r.servings === 1 ? { bowls: 'bowl', packs: 'pack', people: 'person', 'rice balls': 'rice ball' }[DF.unit] || DF.unit : DF.unit) + ' ' + DF.done + '</div><p>' + esc(r.rank) + '</p><div class="im-s"><span>' + DF.left + ' ' + r.soup + '%</span><span>' + DF.item + ' ' + r.n + ' / ' + r.total + '</span><span>' + JE('5つそろえた ' + r.sets + ' 回', 'Sets of five: ' + r.sets) + '</span><b>+' + r.pts.toLocaleString('ja-JP') + JE(' 点', ' pts') + '</b></div></div></div>';
    if (list.length) h += '<div class="chap-row">' + list.map(function (c) { const b = st.stars && st.stars[c.id]; return JE('<div class="chap-chip"><small>第 ', '<div class="chap-chip"><small>Chapter ') + c.n + JE(' 章</small><b>', '</small><b>') + c.name + '</b><span>' + starStr(starsOf(b)) + '</span></div>'; }).join('') + '</div>';
    return h;
  }
  function drawResult(st) {
    const cv = $('im-res-cv'); if (!cv || !st.pot) return; if (st.pot.cargo && st.pot.cargo !== 'imoni' && CV) { CV.drawResult(cv, st); return; } const g = cv.getContext('2d'), W = cv.width, H = cv.height, v = st.pot.soup / 100, set = IM.STYLES[st.pot.style].set, cx = W / 2, top = 82, bot = 204;
    g.clearRect(0, 0, W, H); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffe9c4'); q.addColorStop(1, '#f3c98e'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 9; g.lineCap = 'round'; [-70, 0, 70].forEach(function (d, i) { g.beginPath(); g.moveTo(cx + d, 66); g.bezierCurveTo(cx + d - 18, 48, cx + d + 18, 34, cx + d + (i - 1) * 6, 12); g.stroke(); });
    const wall = function (k) { g.beginPath(); g.moveTo(cx - 128 * k, top); g.lineTo(cx + 128 * k, top); g.bezierCurveTo(cx + 126 * k, bot - 16, cx + 70 * k, bot, cx, bot); g.bezierCurveTo(cx - 70 * k, bot, cx - 126 * k, bot - 16, cx - 128 * k, top); };
    g.fillStyle = '#221c18'; wall(1.08); g.fill(); g.save(); wall(1.0); g.clip(); g.fillStyle = '#4a4038'; g.fillRect(0, 0, W, H); const y = bot - 8 - (bot - top - 16) * v, c = st.pot.style === 'shonai' ? ['#c98a48', '#8a5624'] : ['#a8642a', '#6a3a14']; const s2 = g.createLinearGradient(0, y, 0, bot); s2.addColorStop(0, c[0]); s2.addColorStop(1, c[1]); g.fillStyle = s2; g.fillRect(0, y, W, H); g.fillStyle = 'rgba(255,240,210,0.5)'; g.fillRect(0, y, W, 4);
    if (v > 0.1) for (let i = 0; i < Math.min(10, st.pot.n); i++) { const x = cx - 96 + (i % 5) * 48 + (i > 4 ? 22 : 0), yy = Math.min(bot - 44, y - 12 + (i > 4 ? 26 : 0)); g.drawImage(icon(set[i % 5]), x - 22, yy, 44, 44); } g.restore();
    g.fillStyle = '#221c18'; g.fillRect(cx - 146, top - 8, 292, 11); g.lineWidth = 10; g.strokeStyle = '#221c18'; [-1, 1].forEach(function (d) { g.beginPath(); g.arc(cx + d * 148, top + 16, 17, -1.57, 1.57, d < 0); g.stroke(); });
  }
  function driverHtml(name, course) {
    const dr = R13.records.getDriver(name), st = dr && dr.stars || {}, list = IM.CHAPTERS, n = R13.records.starCount(name);
    return JE('<div class="chap-map"><div class="cm-h">章の★ <b>', '<div class="chap-map"><div class="cm-h">Chapter ★ <b>') + n + '</b> / ' + list.length * 3 + JE('<small>　走破・無事故無違反・荷を守る</small></div>', '<small> reach the end · no accidents or violations · protect the load</small></div>') + list.map(function (c) { const inC = IM.chaptersOf(course).indexOf(c) >= 0; return '<div class="chap-chip' + (inC ? '' : ' dim') + JE('"><small>第 ', '"><small>Chapter ') + c.n + JE(' 章</small><b>', '</small><b>') + c.name + '</b><span>' + starStr(starsOf(st[c.id])) + '</span></div>'; }).join('') + '</div>';
  }
  function introChip(sim) { const p = sim.st.pot, DF = CG.of(p); return p ? '<div class="mchip pot"><b>' + DF.icon + ' ' + DF.title + '</b>' + DF.intro(sim.course.full ? JE('遊佐の芋煮会', 'the imoni party in Yuza') : JE('ゴール', 'the goal')) + '</div>' : ''; }
  // 旅で運んでいる荷と残り（途中の旅・一時停止の画面）
  function carrying(pot) { if (!pot) return { icon: '🚗', name: JE('荷なし', 'No load'), left: '', img: '' }; const D = CG.of(pot); return { icon: D.icon, name: D.name, left: JE('のこり ' + Math.round(pot.soup) + '%', Math.round(pot.soup) + '% left'), img: CV.emblemUrl(D.id) }; }
  // 荷を選ぶ（新しく出発するとき）：4つの荷と「荷なし」。now は選んでいる荷（null は荷なし）
  function pickerHtml(name, now) {
    const dl = (R13.records.getDriver(name) || {}).deliver || {}, tile = function (id, img, nm, tag, best) { return '<button class="cargo' + ((now || 'none') === id ? ' on' : '') + '" data-cargo="' + id + '">' + img + '<b>' + nm + '</b><small>' + tag + '</small>' + (best ? '<i>' + best + '</i>' : '') + '</button>'; };
    const cur = now ? CG.def(now) : null;
    return JE('<div class="cargo-box"><div class="cm-h">運ぶ荷を選ぶ</div><div class="cargo-row">', '<div class="cargo-box"><div class="cm-h">Choose a load</div><div class="cargo-row">') + CG.LIST.map(function (id) { const d = CG.def(id), q = dl[id]; return tile(id, '<img src="' + CV.emblemUrl(id) + '" alt="">', d.name, d.tag, q ? JE('最高 ', 'Best ') + q.best + '%' : ''); }).join('') + tile('none', '<span class="nocargo">🚗</span>', JE('荷なし', 'No load'), JE('気ままに', 'Just drive'), '') + '</div><div class="cargo-tip">' + (cur ? cur.icon + ' ' + cur.tip : JE('🚗 荷を積まずに走ります。', '🚗 Drive without a load.')) + '</div></div>';
  }

  // 追い越しガイドの図に具材の位置を出す
  function radarDots(g, sim, xs, ys, ahead, behind) { const p = sim.st.pot; if (!p) return; p.items.forEach(function (it) { if (it.got || it.miss) return; const d = it.s - sim.st.s; if (d < -behind || d > ahead) return; const x = xs(RT.lateralOfLane(Math.min(it.lane, RT.lanesAt(it.s) - 1), 1)), y = ys(d); g.fillStyle = '#ffd34a'; g.strokeStyle = '#7a4a00'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 8, 0, 6.3); g.fill(); g.stroke(); }); }

  // ================================================================ ゴールの芋煮会（十六羅漢岩の高台の駐車場）
  const BANNERS = {};
  function bannerTex(w, h, bg, fg, t1, t2, vert) {
    const key = [w, h, bg, t1, t2, vert].join('|'); if (BANNERS[key]) return BANNERS[key];
    const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)'; if (!vert) { g.fillRect(0, 8, w, 5); g.fillRect(0, h - 13, w, 5); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vert) { const ch = Array.from(t1), fs = Math.min(w * 0.72, h * 0.84 / ch.length); g.font = '900 ' + fs + 'px ' + JP; ch.forEach(function (k, i) { g.fillText(k, w / 2, h / 2 - (ch.length - 1) * fs / 2 + i * fs); }); }
    else { g.font = '900 ' + h * 0.44 + 'px ' + JP; g.fillText(t1, w / 2, h * (t2 ? 0.42 : 0.52), w * 0.94); if (t2) { g.font = '800 ' + h * 0.16 + 'px ' + JP; g.fillText(t2, w / 2, h * 0.78, w * 0.9); } } return (BANNERS[key] = tex(c));
  }
  function festival(self, group) {
    const M = R13.hero.mats(self), winter = self.season === 'winter', S0 = RT.TOTAL, o = Object.assign({}, RT.pointAt(S0, 0)), g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = -o.h;
    const yAt = function (z) { return RT.pointAt(Math.min(RT.ROAD_END, S0 - z), 0).y - o.y; }, std = function (c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.8 : r }); }, box = new THREE.BoxGeometry(1, 1, 1);
    const metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.4, metalness: 0.6 }), white = std(0xf4f4f0), wood = std(0xa07a4c), cloth = [std(0xf6f6f2), std(0xc8322c), std(0x2f6aa8), std(0xf0b428)]; cloth.forEach(function (m) { m.side = THREE.DoubleSide; });
    const add = function (geo, m, x, y, z, sx, sy, sz, ry) { const q = new THREE.Mesh(geo, m); q.position.set(x, y + yAt(z), z); if (sx) q.scale.set(sx, sy, sz); if (ry) q.rotation.y = ry; q.castShadow = true; q.receiveShadow = true; g.add(q); return q; };
    // 駐車場の舗装と区画の白線（道の両わき。道の傾きに沿わせる）
    const lotM = new THREE.MeshStandardMaterial({ color: winter ? 0xdfe4e8 : 0x6a6b6c, roughness: 0.95, map: M.urbanGround ? M.urbanGround.map : null, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), pos = [], uv = [], idx = [], z0 = 20, z1 = S0 - RT.ROAD_END;
    [-1, 1].forEach(function (sd) { for (let z = z0; z > z1; z -= 5) { const zb = Math.max(z1, z - 5), k = pos.length / 3, a = sd * 3.4, b = sd * 21; [[a, z], [b, z], [b, zb], [a, zb]].forEach(function (q) { pos.push(q[0], yAt(q[1]) + 0.05, q[1]); uv.push(q[0] / 12, q[1] / 12); }); if (sd > 0) idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lg.setIndex(idx); lg.computeVertexNormals(); const lot = new THREE.Mesh(lg, lotM); lot.receiveShadow = true; g.add(lot);
    const lineM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.7 }); [-1, 1].forEach(function (sd) { for (let i = 0; i < 7; i++) add(box, lineM, sd * 18, 0.065, 17 - i * 2.7, 5, 0.012, 0.13).castShadow = false; });
    // 運動会テント：白いパイプ、色の屋根、長机と寸胴
    const tent = function (x, z, m) { const w = 3.6, d = 5.4, h = 2.35; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { add(new THREE.CylinderGeometry(0.03, 0.03, h, 6), metal, x + q[0] * w / 2, h / 2, z + q[1] * d / 2); });
      const roof = new THREE.BufferGeometry(), R = [[-w / 2 - 0.1, h, d / 2 + 0.1], [w / 2 + 0.1, h, d / 2 + 0.1], [w / 2 + 0.1, h, -d / 2 - 0.1], [-w / 2 - 0.1, h, -d / 2 - 0.1], [0, h + 0.85, d / 2 + 0.1], [0, h + 0.85, -d / 2 - 0.1]], F = [[0, 4, 5], [0, 5, 3], [1, 2, 5], [1, 5, 4], [0, 1, 4], [2, 3, 5]], pp = []; F.forEach(function (f) { f.forEach(function (i) { pp.push(R[i][0], R[i][1], R[i][2]); }); }); roof.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); roof.computeVertexNormals(); add(roof, m, x, 0, z);
      [[0, d / 2 + 0.1, w + 0.2, 0.02], [0, -d / 2 - 0.1, w + 0.2, 0.02], [w / 2 + 0.1, 0, 0.02, d + 0.2], [-w / 2 - 0.1, 0, 0.02, d + 0.2]].forEach(function (q) { add(box, m, x + q[0], h - 0.14, z + q[1], q[2], 0.28, q[3]); });
      add(box, wood, x, 0.72, z, 0.7, 0.05, 4.2); [-1.7, 1.7].forEach(function (k) { add(box, metal, x, 0.35, z + k, 0.5, 0.7, 0.05); }); for (let i = 0; i < 4; i++) { add(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 14), metal, x, 0.92, z - 1.5 + i); } for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(0.085, 0.055, 0.075, 10), i % 3 ? white : cloth[1], x + (i % 2 ? 0.22 : -0.22), 0.785, z - 1.9 + i * 0.46); };
    tent(-9.2, 9, cloth[0]); tent(-9.2, 2.4, cloth[1]); tent(-9.2, -4.2, cloth[0]); tent(9.6, 8.6, cloth[2]); tent(9.6, -5.6, cloth[3]);
    // 大鍋とかまど
    const kx = 9.4, kz = 1.6, stone = std(0x6f6a62, 0.95); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(new THREE.DodecahedronGeometry(0.42, 0), stone, kx + Math.cos(a) * 1.7, 0.3, kz + Math.sin(a) * 1.7, 1, 0.9, 1, a); } const fire = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0xff6a18, emissiveIntensity: 1.3 })); fire.position.set(kx, 0.2 + yAt(kz), kz); g.add(fire);
    const big = R13.hero.pot(M, 1.75, true); big.position.set(kx, 0.55 + yAt(kz), kz); g.add(big);
    // ゴールの門と、のぼり旗
    [-5.6, 5.6].forEach(function (x) { add(new THREE.CylinderGeometry(0.11, 0.13, 5.9, 10), metal, x, 2.95, 2.5); }); const bm = new THREE.MeshStandardMaterial({ map: bannerTex(1536, 224, '#b8302a', '#fff8e8', 'ようこそ遊佐へ　ゴール！', '十六羅漢岩 芋煮会　The Road to YUZA'), roughness: 0.7 }); const bn = add(new THREE.PlaneGeometry(11.0, 1.62), bm, 0, 5.05, 2.52); bn.castShadow = true; add(new THREE.PlaneGeometry(11.0, 1.62), bm, 0, 5.05, 2.48, 1, 1, 1, Math.PI);
    const nob = [bannerTex(96, 384, '#c8322c', '#fff', '芋煮会', null, true), bannerTex(96, 384, '#1f5f9a', '#fff', '庄内風', null, true), bannerTex(96, 384, '#f0b428', '#3a1c08', '芋煮', null, true)].map(function (t) { return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }); });
    for (let i = 0; i < 8; i++) [-1, 1].forEach(function (sd) { const z = 34 - i * 4.2, x = sd * 6.6; if (z < 4) return; add(new THREE.CylinderGeometry(0.022, 0.022, 3.1, 5), metal, x, 1.55, z); add(new THREE.PlaneGeometry(0.62, 2.4), nob[(i + (sd > 0 ? 1 : 0)) % 3], x + sd * 0.34, 1.78, z); });
    // 夜：テントは中の明かりで光り、軒先に電球、地面に明かりの輪（night.js）
    if (self._night) {
      cloth.forEach(function (m) { m.emissive.copy(m.color); m.emissiveIntensity = 0.38; }); [bm].concat(nob).forEach(function (m) { m.emissive.setHex(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.42; });
      const bulb = new THREE.MeshBasicMaterial({ color: 0xffffff }), bg = new THREE.SphereGeometry(0.055, 8, 6), L = group.userData.lampPos = group.userData.lampPos || []; bulb.color.setRGB(2.4, 1.8, 1.0); g.updateMatrixWorld();
      const lamp = function (x, z, k) { const v = new THREE.Vector3(x, yAt(z), z).applyMatrix4(g.matrixWorld); L.push([v.x, v.y, v.z, k]); }; [[-9.2, 9], [-9.2, 2.4], [-9.2, -4.2], [9.6, 8.6], [9.6, -5.6]].forEach(function (t) { const sd = t[0] < 0 ? 1 : -1; for (let i = 0; i < 7; i++) add(bg, bulb, t[0] + sd * 1.95, 2.12 - 0.06 * Math.sin(i / 6 * Math.PI), t[1] - 2.5 + i * 0.83).castShadow = false; lamp(t[0] + sd * 1.2, t[1], 0.72); });
      for (let i = 0; i < 13; i++) add(bg, bulb, -5.4 + i * 0.9, 4.12 - 0.22 * Math.sin(i / 12 * Math.PI), 2.5).castShadow = false; lamp(0, 2.5, 0.9); lamp(kx, kz, 0.5);
    }
    g.userData.fest = true; if (R13.city && R13.city.merge) R13.city.merge(g); group.add(g);
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) { const group = origChunk.call(this, k); if (k === Math.floor((RT.TOTAL - 1) / 100)) { try { festival(this, group); } catch (e) { if (G.console) console.error(e); } } return group; };

  R13.imoniView = { icon: icon, iconUrl: iconUrl, updateHud: updateHud, onEvent: onEvent, resultHtml: resultHtml, drawResult: drawResult, driverHtml: driverHtml, introChip: introChip, pickerHtml: pickerHtml, carrying: carrying, radarDots: radarDots, clearView: clearView };
})(typeof window !== 'undefined' ? window : globalThis);
