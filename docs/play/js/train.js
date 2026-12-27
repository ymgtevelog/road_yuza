/* train.js — 沿線の鉄道。寒河江から大江へは道の南側を左沢線のディーゼルカー、遊佐では鳥海山の側を羽越本線の特急が走る。
   車が近づくと、どちらかの向きに1本だけ走る。しばらく並んで走ると「並走ボーナス」。
   車両は実在の形式の写しではなく、このゲームの色（さくらんぼ色・稲穂色）。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, RT = R13.route; if (!RT) return;
  const CAR = 20.4, PTS = 200, NEED = 5;
  // a〜b：線路が道に沿う範囲。off：路肩からの距離。lead：並んで走るとき、車より前に見える距離（m）
  const LINES = [
    { id: 'aterazawa', name: JE('左沢線', 'Aterazawa Line'), a: 9040, b: 10480, side: -1, off: 36, lead: 85, v: 15.6, cars: 2, livery: 'cherry' },
    { id: 'uetsu', name: JE('羽越本線', 'Uetsu Main Line'), a: 30150, b: 32170, side: 1, off: 50, lead: 105, v: 19.0, cars: 5, livery: 'rice' }
  ];
  function latAt(L, s) { return L.side * (RT.edgeW(Math.max(0, Math.min(RT.TOTAL - 1, L.a + 200)), L.side) + RT.SHOULDER + L.off); }
  function near(s, lat, r) { for (const L of LINES) if (s > L.a - 14 && s < L.b + 14 && (lat < 0) === (L.side < 0) && Math.abs(lat - latAt(L, s)) < 3.6 + (r || 0)) return true; return false; }
  function blocks(side, s, w, f0, f1) { for (const L of LINES) if (L.side === side && s + w > L.a - 14 && s - w < L.b + 14) { const l = Math.abs(latAt(L, s)); if (f0 < l + 4.6 && f1 > l - 4.6) return true; } return false; }
  // sim ごとの列車。先頭の位置 h、向き dir
  function tick(sim, dt) {
    const st = sim.st, T = sim._trains || (sim._trains = {}); if (sim.practice) return;
    for (const L of LINES) {
      let t = T[L.id]; const len = L.cars * CAR;
      if (!t) { if (st.s > L.a - 60 && st.s < L.b - 320 && st.speed > 4) { const same = ((Math.floor(st.time) + L.a) % 10) < 7; t = T[L.id] = { L: L, dir: same ? 1 : -1, h: same ? Math.max(L.a + 8, st.s + L.lead - 40) : L.b - 6, v: L.v, near: 0, done: false }; sim.emit('train', { what: 'come', line: L }); } continue; }
      if (t.gone) continue; const mid = t.h - t.dir * len / 2;
      // 同じ向きのときは、車の速さにゆるく合わせる（制限速度のまま、並んで走れる）
      const want = t.dir > 0 ? Math.max(L.v * 0.72, Math.min(L.v * 1.18, st.speed + (st.s + L.lead - mid) * 0.05)) : L.v; t.v += (want - t.v) * Math.min(1, dt * 0.5); t.h += t.dir * t.v * dt;
      if (t.dir > 0 ? t.h - len > L.b : t.h + len < L.a) { t.gone = true; continue; }
      if (t.dir > 0 && !t.done && st.speed > 8 && mid - st.s > -40 && mid - st.s < L.lead + 45) { t.near += dt; if (t.near > NEED) { t.done = true; sim.addScore(PTS, 'vista'); sim.emit('train', { what: 'run', line: L, pts: PTS }); } }
    }
  }
  R13.train = { LINES: LINES, CAR: CAR, latAt: latAt, near: near, blocks: blocks, tick: tick };
  if (R13.Sim) { const step = R13.Sim.prototype.step; R13.Sim.prototype.step = function (input, dt) { const r = step.apply(this, arguments); if (!this.hold && !this.st.finished) tick(this, dt); return r; }; }

  // ================================================================ 線路と車両（描画）
  const THREE = G.THREE; if (!THREE || !R13.Renderer) return; const P = R13.Renderer.prototype;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function trackTex() { const c = canvas(128, 64), g = c.getContext('2d'); for (let i = 0; i < 2600; i++) { const v = 96 + Math.random() * 70 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 5) + ',' + (v - 14) + ')'; g.fillRect(Math.random() * 128, Math.random() * 64, 2.4, 2.4); } g.fillStyle = '#8d877c'; [4, 36].forEach(function (y) { g.fillStyle = '#a29d92'; g.fillRect(18, y, 92, 12); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(18, y + 12, 92, 3); }); [41, 83].forEach(function (x) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 1, 0, 7, 64); g.fillStyle = '#c9ccd0'; g.fillRect(x, 0, 4, 64); }); return tex(c, true); }
  // 車体の側面（1両 20 m × 2.9 m）
  function sideTex(kind) {
    const W = 1024, H = 150, c = canvas(W, H), g = c.getContext('2d'), rice = kind === 'rice', win = function (x, w, y, h) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#4a5a66'); q.addColorStop(0.5, '#1c262e'); q.addColorStop(1, '#2c3a44'); g.fillStyle = '#23292e'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(x + w * 0.2, y); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.2, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * 0.5); g.fill(); };
    if (rice) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#f3c24a'); q.addColorStop(0.45, '#eda436'); q.addColorStop(0.8, '#d9692a'); q.addColorStop(1, '#a8402a'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,240,190,0.85)'; g.fillRect(0, 100, W, 4); for (let i = 0; i < 9; i++) win(120 + i * 90, 66, 38, 42); [36, 948].forEach(function (x) { g.fillStyle = 'rgba(120,50,20,0.35)'; g.fillRect(x, 22, 44, 122); win(x + 11, 22, 38, 40); }); }
    else { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, W, H); g.fillStyle = '#c2283a'; g.fillRect(0, 98, W, 16); g.fillStyle = '#3f8a4a'; g.fillRect(0, 116, W, 7); g.fillStyle = '#c2283a'; g.fillRect(0, 14, W, 5); [52, 480, 908].forEach(function (x) { g.fillStyle = '#c9cdd0'; g.fillRect(x, 24, 64, 122); g.fillStyle = '#8f969a'; g.fillRect(x + 31, 24, 2, 122); win(x + 7, 20, 36, 46); win(x + 37, 20, 36, 46); }); for (let i = 0; i < 4; i++) { win(140 + i * 82, 68, 38, 44); win(570 + i * 82, 68, 38, 44); } }
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, H - 8, W, 8); return tex(c);
  }
  function faceTex(kind) { const c = canvas(128, 150), g = c.getContext('2d'), rice = kind === 'rice'; g.fillStyle = rice ? '#eda436' : '#f4f0e6'; g.fillRect(0, 0, 128, 150); g.fillStyle = '#141a1f'; g.fillRect(10, 26, 108, rice ? 44 : 50); g.fillStyle = 'rgba(180,205,220,0.35)'; g.fillRect(14, 30, 48, 36); g.fillRect(68, 30, 46, 36); g.fillStyle = rice ? '#a8402a' : '#c2283a'; g.fillRect(0, 98, 128, 18); g.fillStyle = '#fff6d8'; [22, 106].forEach(function (x) { g.beginPath(); g.arc(x, 88, 7, 0, 6.3); g.fill(); }); g.fillStyle = '#20252a'; g.fillRect(30, 8, 68, 13); g.fillStyle = '#ffb23a'; g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.fillText(rice ? '酒田・秋田' : '左沢', 64, 19); return tex(c); }
  let KIT = null;
  function kit() {
    if (KIT) return KIT; KIT = { track: new THREE.MeshStandardMaterial({ map: trackTex(), roughness: 0.95 }), bank: new THREE.MeshStandardMaterial({ color: 0x8a8470, roughness: 1 }), roof: new THREE.MeshStandardMaterial({ color: 0xa8adb0, roughness: 0.6, metalness: 0.2 }), under: new THREE.MeshStandardMaterial({ color: 0x2c2e30, roughness: 0.9 }), pole: new THREE.MeshStandardMaterial({ color: 0x9a9c98, roughness: 0.8 }), wire: new THREE.LineBasicMaterial({ color: 0x33363a, transparent: true, opacity: 0.8 }) };
    ['cherry', 'rice'].forEach(function (k) { const s = sideTex(k), f = faceTex(k); KIT[k] = { side: new THREE.MeshStandardMaterial({ map: s, roughness: 0.35, metalness: 0.15, emissive: 0xffffff, emissiveMap: s, emissiveIntensity: 0.06 }), face: new THREE.MeshStandardMaterial({ map: f, roughness: 0.35, emissive: 0xffffff, emissiveMap: f, emissiveIntensity: 0.10 }) }; }); return KIT;
  }
  function yAt(L, s) { const l = latAt(L, s); return R13.Renderer.groundY(Math.min(RT.TOTAL - 1, s), l) + 0.95; }
  // 線路：道床・レール・まくら木（電化されている羽越本線には架線柱）
  function track(self, group, k) {
    const s0 = k * 100, s1 = s0 + 100; for (const L of LINES) {
      const a = Math.max(L.a, s0), b = Math.min(L.b, s1); if (b <= a) continue; const K = kit(), pos = [], uv = [], bp = [], idx = [], bi = [], q = {}, n = Math.ceil((b - a) / 10);
      for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, l = latAt(L, s), y = yAt(L, s); [[-1.75, 0], [1.75, 0]].forEach(function (e, j) { RT.pointAt(s, l + e[0], q); pos.push(q.x, y, q.z); uv.push(j, s / 1.2); }); [[-3.4, -1.15], [-1.75, 0], [1.75, 0], [3.4, -1.15]].forEach(function (e) { RT.pointAt(s, l + e[0], q); bp.push(q.x, y + e[1] - 0.02, q.z); }); if (i < n) { const m = i * 2; idx.push(m, m + 1, m + 3, m, m + 3, m + 2); const w = i * 4; [0, 2].forEach(function (d) { bi.push(w + d, w + d + 1, w + d + 5, w + d, w + d + 5, w + d + 4); }); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, K.track); m.receiveShadow = true; group.add(m);
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); h.setIndex(bi); h.computeVertexNormals(); group.add(new THREE.Mesh(h, K.bank));
      if (L.id === 'uetsu') { const w = [], ps = []; for (let s = Math.ceil((a - 50) / 50) * 50; s <= b + 0.1; s += 50) { const l = latAt(L, s) + 2.9; RT.pointAt(s, l, q); ps.push([q.x, yAt(L, s), q.z, q.h, s]); } ps.forEach(function (p, i) { if (p[4] >= a && p[4] < b) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.26, 7.2, 0.26), K.pole); c.position.set(p[0], p[1] + 2.6, p[2]); group.add(c); const e = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), K.pole); e.position.set(p[0] - Math.cos(p[3]) * 1.6, p[1] + 5.2, p[2] - Math.sin(p[3]) * 1.6); e.rotation.y = -p[3]; group.add(e); } if (i) { const o = ps[i - 1]; [5.0, 5.9].forEach(function (y) { w.push(o[0] - Math.cos(o[3]) * 2.9, o[1] + y, o[2] - Math.sin(o[3]) * 2.9, p[0] - Math.cos(p[3]) * 2.9, p[1] + y, p[2] - Math.sin(p[3]) * 2.9); }); } }); if (w.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); group.add(new THREE.LineSegments(wg, K.wire)); } }
    }
  }
  function build(L) {
    const K = kit(), M = K[L.livery], g = new THREE.Group(), len = CAR - 0.7, flip = function (geo, u) { const a = geo.attributes.uv; if (u) for (let i = 0; i < a.count; i++) a.setX(i, 1 - a.getX(i)); return geo; };
    for (let i = 0; i < L.cars; i++) {
      const c = new THREE.Group(), end = i === 0 || i === L.cars - 1, add = function (geo, m, x, y, z, ry, sh) { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); if (ry) q.rotation.y = ry; q.castShadow = !!sh; c.add(q); return q; };
      add(new THREE.PlaneGeometry(len, 2.85), M.side, 1.42, 2.35, 0, Math.PI / 2); add(flip(new THREE.PlaneGeometry(len, 2.85), true), M.side, -1.42, 2.35, 0, -Math.PI / 2); add(new THREE.BoxGeometry(2.82, 0.34, len), K.roof, 0, 3.92, 0, 0, true); add(new THREE.BoxGeometry(2.5, 0.75, len - 1.4), K.under, 0, 0.62, 0); add(new THREE.BoxGeometry(1.7, 0.36, 4.2), K.roof, 0, 4.2, 2.6); add(new THREE.BoxGeometry(2.78, 2.8, len - 0.06), K.under, 0, 2.35, 0, 0, true);
      [[-1, Math.PI], [1, 0]].forEach(function (e) { const f = end && (i === 0 ? e[0] < 0 : e[0] > 0); add(new THREE.PlaneGeometry(2.84, 2.95), f ? M.face : K.under, 0, 2.4, e[0] * len / 2, e[1]); }); g.add(c);
    }
    g.visible = false; return g;
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) { const g = origChunk.call(this, k); try { track(this, g, k); } catch (e) { if (G.console) console.error(e); } return g; };
  const origRender = P.render, q = {};
  P.render = function (sim, dt, opts) {
    const T = sim && sim._trains; if (!this._trainG) this._trainG = {};
    for (const L of LINES) {
      const t = T && T[L.id], on = !!(t && !t.gone && Math.abs(t.h - sim.st.s) < 900); let g = this._trainG[L.id]; if (!on) { if (g) g.visible = false; continue; }
      if (!g) { g = this._trainG[L.id] = build(L); this.scene.add(g); } g.visible = true;
      g.children.forEach(function (c, i) { const s = t.h - t.dir * (i + 0.5) * CAR, vis = s > L.a - 6 && s < L.b + 6; c.visible = vis; if (!vis) return; const l = latAt(L, s); RT.pointAt(s, l, q); c.position.set(q.x, yAt(L, s) + 0.10, q.z); c.rotation.y = -q.h + (t.dir > 0 ? 0 : Math.PI); });
    }
    return origRender.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
