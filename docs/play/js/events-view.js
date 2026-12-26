/* events-view.js — 道の出来事（events.js）の見た目。すべてコードで作った形で、実在の車種・団体の写しではない。
   ・救急車・パトカー・除雪車・トラクター・コンバイン・ロードバイク・故障車（開いたボンネットと三角表示板）
   ・赤色灯と黄色い回転灯、除雪車がはね上げる雪
   ・庄内町の風：清川だしのすじ・吹き流し・木や稲のなびき、冬の地吹雪（路面を流れる雪と、白くかすむ視界）、国道の防雪柵 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, NM = R13 && R13.npcmodels, EV = R13 && R13.events;
  if (!R13 || !R13.Renderer || !THREE || !NM || !EV) return;
  const RT = R13.route, P = R13.Renderer.prototype, PI = Math.PI, extrudeSide = R13.carmodel.extrudeSide, FONT = NM.FONT;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (srgb !== false) t.encoding = THREE.sRGBEncoding; return t; }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function text(g, t, x, y, size, col, weight, maxW) { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; if (maxW) NM.fitText(g, t, maxW, size, weight || '900'); else g.font = (weight || '900') + ' ' + size + 'px ' + FONT; g.fillText(t, x, y); }
  const DARK = 0x16181b, GREY = 0x5a5f64, SILVER = 0xc6cbd0, WHITE = 0xf2f2ee, BLACK = 0x0c0d0e;
  const box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); }, cyl = function (r0, r1, h, n) { return new THREE.CylinderGeometry(r0, r1, h, n || 12); };

  // ================================================================ 材質
  let M = null;
  function mats(base) {
    if (M) return M; const sh = NM.shared(base), std = function (o) { return new THREE.MeshStandardMaterial(o); };
    M = { sh: sh, gloss: std({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.12 }), trim: sh.trim, glass: sh.glass, wheel: sh.wheel, head: sh.head,
      clear: std({ color: 0x9fb6c0, transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), blob: sh.blob };
    M.gloss.envMapIntensity = 0.8; return M;
  }
  function lamp(color, em) { const m = new THREE.MeshStandardMaterial({ color: color, emissive: em, emissiveIntensity: 0.15, roughness: 0.3 }); m.toneMapped = false; return m; }
  // 光のにじみ（回転灯・赤色灯のまわり）
  let GLOW = null;
  function glowTex() { if (GLOW) return GLOW; const c = canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,0.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (GLOW = tex(c)); }
  function glow(color, size, x, y, z) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); s.userData.sharedGeo = true; s.userData.ownMat = true; s.renderOrder = 6; return s; }

  // 横から見た形（profile：[前後 z, 高さ y]）に、絵を貼った板を左右に立てる
  function sidePanel(pts, x, L, y0, y1, side) {
    const s = new THREE.Shape(); pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath();
    const g = new THREE.ShapeGeometry(s), A = g.attributes.position, U = g.attributes.uv, pos = [], uv = [], nor = []; const I = g.index;
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (side > 0) t.reverse(); t.forEach(function (k) { const z = A.getX(k), y = A.getY(k), u = (z + L / 2) / L; pos.push(x, y, z); nor.push(side, 0, 0); uv.push(side < 0 ? u : 1 - u, (y - y0) / (y1 - y0)); }); }
    void U; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return q;
  }
  // 前（後ろ）の輪郭に沿って絵を貼る
  function facePanel(pts, hw, y0, y1, off, back) {
    const pos = [], uv = [], nor = []; for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), nz = (back ? 1 : -1) * dy / l, ny = (back ? -1 : 1) * dz / l, A = [a[0] + nz * off, a[1] + ny * off], B = [b[0] + nz * off, b[1] + ny * off], va = (a[1] - y0) / (y1 - y0), vb = (b[1] - y0) / (y1 - y0), x0 = back ? -hw : hw;
      const q = [[x0, A, 0, va], [-x0, A, 1, va], [-x0, B, 1, vb], [x0, B, 0, vb]]; [0, 1, 2, 0, 2, 3].forEach(function (k) { const e = q[k]; pos.push(e[0], e[1][1], e[1][0]); uv.push(e[2], e[3]); nor.push(0, ny, nz); });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  }
  function glassRect(g, x, y, w, h, r) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#46545e'); q.addColorStop(0.5, '#1d262c'); q.addColorStop(1, '#10161a'); g.fillStyle = q; g.beginPath(); const k = r || 6; g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k); g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(210,228,238,0.13)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.4, y); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.3, y + h); g.fill(); g.restore(); }

  // ================================================================ 車の形：{ geo（材質ごと）, mat(k) }。1度だけ作る
  const TPL = {};
  function finish(C) { return C.build(); }

  // ---- 救急車（高い屋根のワゴン）
  function ambulance() {
    if (TPL.ambulance) return TPL.ambulance; const L = 5.6, W = 1.9, H = 2.42, zf = -L / 2, zr = L / 2, y0 = 0.34, C = new NM.Collector();
    const front = [[zf + 0.08, 0.36], [zf, 0.62], [zf + 0.02, 0.98], [zf + 0.22, 1.24], [zf + 0.92, 2.02], [zf + 1.12, 2.16]], top = [[zf + 1.5, H - 0.04], [zf + 2.1, H], [zr - 0.2, H - 0.01]], rear = [[zr - 0.03, H - 0.16], [zr, 1.5], [zr, 0.62], [zr - 0.05, 0.36]], pts = front.concat(top, rear);
    C.add('gloss', extrudeSide(pts, W * 0.995, 0.07, 3), null, null, 0xf6f7f6);
    // 横の絵：白い車体、赤い帯、窓、「救急車」
    const px = 150, w = Math.round(L * px), h = Math.round((H - y0) * px);
    const side = function (left) {
      const c = canvas(w, h), g = c.getContext('2d'), X = function (m) { return (left ? m : L - m) * px; }, Y = function (m) { return (H - m) * px; }, R = function (a, b, yb, yt, r) { glassRect(g, Math.min(X(a), X(b)), Y(yt), Math.abs(X(b) - X(a)), (yt - yb) * px, r); };
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff'); q.addColorStop(0.7, '#f1f3f3'); q.addColorStop(1, '#d5d8d8'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d01f28'; g.fillRect(0, Y(1.16), w, 0.17 * px); g.fillRect(0, Y(0.93), w, 0.035 * px);
      // 運転席の窓（前は斜め）・後ろの窓は目かくしの白いすじ入り
      g.fillStyle = '#20282e'; g.beginPath(); g.moveTo(X(0.62), Y(1.30)); g.lineTo(X(1.14), Y(1.92)); g.lineTo(X(2.0), Y(1.92)); g.lineTo(X(2.0), Y(1.30)); g.fill(); g.fillStyle = 'rgba(200,220,232,0.16)'; g.beginPath(); g.moveTo(X(1.0), Y(1.30)); g.lineTo(X(1.45), Y(1.92)); g.lineTo(X(1.62), Y(1.92)); g.lineTo(X(1.2), Y(1.30)); g.fill();
      [[2.18, 3.55], [3.72, 5.2]].forEach(function (e) { R(e[0], e[1], 1.34, 1.92, 8); g.fillStyle = 'rgba(232,240,244,0.80)'; g.fillRect(Math.min(X(e[0]), X(e[1])) + 5, Y(1.78), Math.abs(X(e[1]) - X(e[0])) - 10, 0.34 * px); });
      text(g, '救急車', X(4.3), Y(2.14), 44, '#d01f28', '900'); text(g, 'AMBULANCE', X(2.72), Y(2.15), 27, '#d01f28', '900');
      g.strokeStyle = 'rgba(70,76,80,0.55)'; g.lineWidth = 2; [0.72, 2.08, 3.64].forEach(function (m) { g.beginPath(); g.moveTo(X(m), Y(m < 1 ? 1.25 : 1.98)); g.lineTo(X(m), Y(0.5)); g.stroke(); }); g.fillStyle = 'rgba(60,66,70,0.8)'; [1.86, 3.44].forEach(function (m) { g.fillRect(X(m) - 13, Y(1.24), 26, 6); });
      [0.98, 4.55].forEach(function (m) { g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(X(m), Y(0.36), 0.40 * px, PI, 0); g.lineTo(X(m) + 0.40 * px, h); g.lineTo(X(m) - 0.40 * px, h); g.fill(); }); g.fillStyle = 'rgba(60,62,64,0.65)'; g.fillRect(0, Y(0.46), w, 0.2 * px); return tex(c);
    };
    const f = canvas(300, 330), g = f.getContext('2d'), Yf = function (m) { return (2.24 - m) / (2.24 - 0.34) * 330; }; g.fillStyle = '#f7f8f8'; g.fillRect(0, 0, 300, 330); glassRect(g, 16, Yf(2.06), 268, Yf(1.30) - Yf(2.06), 16); g.fillStyle = '#d01f28'; g.fillRect(0, Yf(1.17), 300, 20); text(g, '救 急', 150, Yf(2.145), 25, '#d01f28', '900');
    g.fillStyle = '#23282c'; g.fillRect(70, Yf(0.90), 160, 26); g.fillStyle = '#c9ced2'; for (let i = 0; i < 3; i++) g.fillRect(74, Yf(0.90) + 5 + i * 8, 152, 2); [38, 262].forEach(function (x) { g.fillStyle = '#2a3036'; g.fillRect(x - 32, Yf(0.96), 64, 40); g.fillStyle = '#eef4f8'; g.beginPath(); g.arc(x - 8, Yf(0.96) + 20, 14, 0, 7); g.arc(x + 14, Yf(0.96) + 20, 9, 0, 7); g.fill(); }); g.fillStyle = '#3a4046'; g.fillRect(0, Yf(0.60), 300, 60); g.fillStyle = '#f4f4ee'; g.fillRect(118, Yf(0.60) + 8, 64, 30);
    const r = canvas(300, 330), k = r.getContext('2d'), Yr = function (m) { return (H - m) / (H - y0) * 330; }; k.fillStyle = '#f7f8f8'; k.fillRect(0, 0, 300, 330); glassRect(k, 24, Yr(1.96), 252, Yr(1.38) - Yr(1.96), 10); k.fillStyle = 'rgba(232,240,244,0.8)'; k.fillRect(30, Yr(1.84), 240, 34); k.fillStyle = '#d01f28'; k.fillRect(0, Yr(1.17), 300, 24); text(k, '救急車', 150, Yr(2.17), 38, '#d01f28', '900'); k.strokeStyle = 'rgba(70,76,80,0.6)'; k.lineWidth = 2; k.beginPath(); k.moveTo(150, Yr(2.04)); k.lineTo(150, Yr(0.6)); k.stroke();
    [22, 278].forEach(function (x) { k.fillStyle = '#8c1016'; k.fillRect(x - 13, Yr(1.02), 26, 44); k.fillStyle = '#c87a14'; k.fillRect(x - 13, Yr(1.02) + 44, 26, 18); }); k.fillStyle = '#3a4046'; k.fillRect(0, Yr(0.56), 300, 60); k.fillStyle = '#f4f4ee'; k.fillRect(118, Yr(0.76), 64, 28);
    C.add('sideL', sidePanel(pts, -(W / 2 + 0.004), L, y0, H, -1)); C.add('sideR', sidePanel(pts, W / 2 + 0.004, L, y0, H, 1)); C.add('front', facePanel(front, W / 2 - 0.05, 0.34, 2.24, 0.062, false)); C.add('rear', facePanel(rear.slice().reverse(), W / 2 - 0.05, y0, H, 0.062, true));
    C.add('trim', box(W * 0.86, 0.16, L - 0.6), [0, 0.38, 0], null, DARK); [-1, 1].forEach(function (s) { C.add('trim', box(0.2, 0.26, 0.1), [s * (W / 2 + 0.11), 1.42, zf + 0.78], null, DARK); NM.addWheel(C, s * (W / 2 - 0.11), 0.34, zf + 0.98, 0.34, 0.22, false); NM.addWheel(C, s * (W / 2 - 0.11), 0.34, zf + 4.55, 0.34, 0.22, false); C.add('head', box(0.30, 0.14, 0.03), [s * 0.66, 0.84, zf - 0.075]); });
    // 屋根の赤色灯：前の横長と、後ろの左右
    C.add('trim', box(1.32, 0.06, 0.34), [0, H - 0.02, zf + 1.72], null, SILVER); C.add('redA', box(0.58, 0.15, 0.27), [-0.35, H + 0.08, zf + 1.72]); C.add('redB', box(0.58, 0.15, 0.27), [0.35, H + 0.08, zf + 1.72]); C.add('redB', box(0.3, 0.14, 0.2), [-0.72, H + 0.05, zr - 0.3]); C.add('redA', box(0.3, 0.14, 0.2), [0.72, H + 0.05, zr - 0.3]);
    const tl = new NM.Collector(); [-1, 1].forEach(function (s) { tl.add('tail', box(0.13, 0.24, 0.02), [s * 0.88 * 0.92, 0.90, zr + 0.068]); tl.add('blink', box(0.13, 0.10, 0.02), [s * 0.88 * 0.92, 0.72, zr + 0.068]); });
    const geo = finish(C); Object.assign(geo, tl.build()); const S = function (t) { return new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0.08 }); };
    return (TPL.ambulance = { geo: geo, mat: { sideL: S(side(true)), sideR: S(side(false)), front: S(tex(f)), rear: S(tex(r)) } });
  }

  // ---- 除雪車：黄色い大型トラック。前に斜めの排雪板、屋根に黄色い回転灯、後ろに「除雪作業中」
  function plow() {
    if (TPL.plow) return TPL.plow; const L = 7.4, W = 2.45, zf = -3.0, zr = L + zf, C = new NM.Collector(), YEL = 0xf2b018, YD = 0xc8860e;
    const cab = [[zf + 0.04, 0.72], [zf - 0.03, 1.10], [zf - 0.02, 1.78], [zf + 0.16, 2.60], [zf + 0.42, 2.86], [zf + 1.95, 2.88], [zf + 2.0, 0.72]]; C.add('gloss', extrudeSide(cab, W * 0.97, 0.08, 3), null, null, YEL);
    const fw = facePanel([[zf - 0.02, 1.82], [zf + 0.14, 2.56]], W * 0.41, 1.8, 2.6, 0.075, false); C.add('glass', fw); [-1, 1].forEach(function (s) { const sh = new THREE.Shape(); [[zf + 0.18, 1.80], [zf + 0.34, 2.56], [zf + 1.35, 2.56], [zf + 1.35, 1.72], [zf + 0.6, 1.72]].forEach(function (p, i) { if (i) sh.lineTo(-p[0], p[1]); else sh.moveTo(-p[0], p[1]); }); const q = new THREE.ShapeGeometry(sh); q.rotateY(PI / 2); C.add('glass', q, [s * (W * 0.485 + 0.012), 0, 0]); C.add('trim', box(0.05, 0.05, 0.5), [s * (W / 2 + 0.16), 2.35, zf + 0.02], null, DARK); C.add('trim', box(0.12, 0.5, 0.2), [s * (W / 2 + 0.34), 2.1, zf - 0.14], null, DARK); });
    C.add('trim', box(W * 0.8, 0.5, 0.05), [0, 1.38, zf - 0.10], null, DARK); for (let i = 0; i < 5; i++) C.add('trim', box(W * 0.76, 0.025, 0.06), [0, 1.2 + i * 0.09, zf - 0.11], null, GREY); C.add('gloss', box(W * 0.98, 0.34, 0.22), [0, 0.86, zf - 0.04], null, YD); [-1, 1].forEach(function (s) { C.add('head', box(0.34, 0.2, 0.03), [s * 0.86, 0.92, zf - 0.165]); C.add('head', box(0.22, 0.14, 0.03), [s * 0.7, 2.98, zf + 0.35]); });
    // 荷台：砂や凍結防止剤を積む箱（うしろへ少しすぼまる）
    const b0 = zf + 2.15, b1 = zr - 0.35, bz = (b0 + b1) / 2, bl = b1 - b0; const hop = extrudeSide([[b0, 1.15], [b0 - 0.02, 2.62], [b1, 2.62], [b1 - 0.35, 1.15]], W * 0.96, 0.05, 2); C.add('gloss', hop, null, null, YEL); for (let i = 0; i < 6; i++) [-1, 1].forEach(function (s) { C.add('gloss', box(0.07, 1.4, 0.09), [s * (W * 0.48 + 0.05), 1.9, b0 + 0.25 + i * (bl - 0.7) / 5], null, YD); }); C.add('trim', box(W * 0.98, 0.09, bl + 0.05), [0, 2.66, bz], null, YD); C.add('trim', box(W * 0.8, 0.02, bl - 0.2), [0, 2.65, bz], null, 0xb8b4aa);
    C.add('trim', box(W * 0.6, 0.42, L - 0.9), [0, 0.86, zf + L / 2], null, DARK);
    // 前の排雪板（プラウ）：左へ雪を寄せる角度。丸くそった板と、下の刃、赤白の目印
    const N = 9, A = 0.42, pl = [], cs = Math.cos(A), sn = Math.sin(A), at = function (u, k) { const t = k / N, y = 0.10 + 1.08 * t, dz = 0.30 * Math.sin(t * 2.5) - 0.12 * t, x = u * 1.62, z = -dz; return [x * cs - z * sn, y + (u < 0 ? 0.10 * t : 0), zf - 1.05 + x * sn + z * cs]; };
    const quad = function (a, b, c, d) { pl.push.apply(pl, a.concat(b, c, a, c, d)); }; for (let k = 0; k < N; k++) for (let i = 0; i < 6; i++) { const u0 = -1 + i / 3, u1 = u0 + 1 / 3; quad(at(u1, k), at(u0, k), at(u0, k + 1), at(u1, k + 1)); quad(at(u0, k), at(u1, k), at(u1, k + 1), at(u0, k + 1)); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pl, 3)); pg.computeVertexNormals(); C.add('gloss', pg, null, null, 0xe89a14);
    C.add('trim', box(3.24, 0.16, 0.05), [0, 0.12, zf - 1.05], [0, -A, 0], 0x2e3236); [-1, 1].forEach(function (s) { const q = at(s * 0.98, N); C.add('gloss', cyl(0.025, 0.025, 0.7, 6), [q[0], q[1] + 0.33, q[2]], null, 0xd22a22); C.add('gloss', cyl(0.027, 0.027, 0.2, 6), [q[0], q[1] + 0.33, q[2]], null, 0xffffff); C.add('trim', box(0.12, 0.12, 0.9), [s * 0.55, 0.56, zf - 0.55], null, DARK); });
    // 車輪：前1本、後ろ2軸
    [-1, 1].forEach(function (s) { NM.addWheel(C, s * (W / 2 - 0.18), 0.52, zf + 0.95, 0.52, 0.32, false); NM.addWheel(C, s * (W / 2 - 0.18), 0.52, zr - 2.25, 0.52, 0.3, true); NM.addWheel(C, s * (W / 2 - 0.18), 0.52, zr - 1.1, 0.52, 0.3, true); C.add('trim', box(0.5, 0.5, 0.03), [s * 0.95, 0.45, zr - 0.42], null, DARK); });
    // うしろ：「除雪作業中」の板と反射の縞
    const c = canvas(512, 384), g = c.getContext('2d'); g.fillStyle = '#f2b018'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#111'; g.fillRect(24, 24, 464, 196); text(g, '除雪作業中', 256, 86, 82, '#ffb62a', '900', 436); text(g, '車間距離をとってください', 256, 168, 34, '#7dff5a', '800', 436); for (let x = -40; x < 552; x += 64) { g.fillStyle = '#d22a22'; g.beginPath(); g.moveTo(x, 372); g.lineTo(x + 32, 372); g.lineTo(x + 72, 258); g.lineTo(x + 40, 258); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(4, 256, 504, 118);
    C.add('sheet', new THREE.PlaneGeometry(W * 0.86, 1.52), [0, 1.86, b1 + 0.065]); C.add('trim', box(W * 0.9, 0.16, 0.12), [0, 0.66, zr - 0.3], null, GREY);
    C.add('trim', cyl(0.13, 0.15, 0.06, 12), [-0.62, 2.95, zf + 1.05], null, DARK); C.add('trim', cyl(0.13, 0.15, 0.06, 12), [0.62, 2.95, zf + 1.05], null, DARK); C.add('beacon', cyl(0.11, 0.12, 0.2, 12), [-0.62, 3.08, zf + 1.05]); C.add('beacon', cyl(0.11, 0.12, 0.2, 12), [0.62, 3.08, zf + 1.05]); C.add('beacon', cyl(0.10, 0.11, 0.18, 12), [0, 2.82, b1 - 0.1]);
    const tl = new NM.Collector(); [-1, 1].forEach(function (s) { tl.add('tail', box(0.3, 0.14, 0.04), [s * 0.95, 0.86, zr - 0.26]); tl.add('blink', box(0.16, 0.14, 0.04), [s * 0.7, 0.86, zr - 0.26]); });
    const geo = finish(C); Object.assign(geo, tl.build()); const t = tex(c), sm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.5 }); return (TPL.plow = { geo: geo, mat: { sheet: sm }, nozzle: at(-0.9, 5), zoff: -0.35 });
  }

  // 低速車のしるし（オレンジの三角）と、農機の後ろの反射板
  function slowMark(C, y, z) { const s = new THREE.Shape(); s.moveTo(-0.19, 0); s.lineTo(0.19, 0); s.lineTo(0.03, 0.30); s.lineTo(-0.03, 0.30); s.closePath(); const g = new THREE.ShapeGeometry(s), h = new THREE.ShapeGeometry(s); h.scale(0.66, 0.66, 1); C.add('sign', g, [0, y, z], null, 0xd8201c); C.add('sign', h, [0, y + 0.035, z + 0.004], null, 0xff8a14); }
  function tire(C, x, y, z, r, w, lug, rim) { NM.addWheel(C, x, y, z, r, w, false); const s = x < 0 ? -1 : 1; C.add('gloss', cyl(r * 0.62, r * 0.62, 0.02, 16), [x + s * (w / 2 + 0.012), y, z], [0, 0, PI / 2], rim); C.add('trim', cyl(r * 0.2, r * 0.2, 0.06, 8), [x + s * (w / 2 + 0.03), y, z], [0, 0, PI / 2], GREY); if (lug) for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; C.add('trim', box(w * 0.56, 0.05, 0.10), [x + (i % 2 ? 1 : -1) * w * 0.22, y + Math.cos(a) * (r + 0.012), z + Math.sin(a) * (r + 0.012)], [a, (i % 2 ? 1 : -1) * 0.45, 0], 0x1b1b1b); } }

  // ---- トラクター：大きな後輪、窓のついたキャビン、うしろに耕うんの爪
  function tractor() {
    if (TPL.tractor) return TPL.tractor; const C = new NM.Collector(), RED = 0xd23a22, RD = 0xa82a18;
    [-1, 1].forEach(function (s) { tire(C, s * 0.72, 0.66, 0.50, 0.66, 0.38, true, 0xe8e2d0); tire(C, s * 0.60, 0.42, -1.08, 0.42, 0.24, true, 0xe8e2d0); });
    C.add('gloss', extrudeSide([[-1.72, 0.72], [-1.76, 1.02], [-1.62, 1.24], [-0.62, 1.38], [-0.50, 1.36], [-0.50, 0.66]], 0.66, 0.07, 3), null, null, RED); C.add('trim', box(0.5, 0.42, 0.04), [0, 0.96, -1.79], null, DARK); for (let i = 0; i < 4; i++) C.add('trim', box(0.46, 0.02, 0.05), [0, 0.82 + i * 0.09, -1.80], null, GREY); [-1, 1].forEach(function (s) { C.add('head', box(0.12, 0.09, 0.03), [s * 0.2, 1.17, -1.74]); C.add('trim', box(0.02, 0.22, 0.6), [s * 0.36, 1.05, -1.1], null, DARK); });
    C.add('trim', box(0.42, 0.34, 2.3), [0, 0.58, -0.4], null, DARK); C.add('trim', cyl(0.035, 0.035, 0.9, 8), [0.27, 1.75, -0.78], null, 0x2a2c2e); C.add('trim', cyl(0.05, 0.05, 0.4, 8), [0.27, 1.6, -0.78], null, GREY);
    // 後輪の上の泥よけ、床、キャビン
    [-1, 1].forEach(function (s) { const f = new THREE.CylinderGeometry(0.80, 0.80, 0.40, 14, 1, true, -0.2, PI * 0.72); f.rotateZ(PI / 2); C.add('gloss', f, [s * 0.70, 0.68, 0.50], [0.35, 0, 0], RED); C.add('gloss', box(0.30, 0.05, 0.5), [s * 0.62, 1.36, 0.42], null, RED); C.add('trim', box(0.26, 0.05, 0.3), [s * 0.62, 0.55, -0.42], null, DARK); C.add('trim', box(0.24, 0.05, 0.3), [s * 0.64, 0.88, -0.36], null, DARK); });
    const cab = [[-0.46, 1.05], [-0.36, 2.38], [0.78, 2.38], [0.92, 1.45], [0.80, 1.05]]; [-1, 1].forEach(function (s) { const pt = function (i) { return cab[i % 5]; }; for (let i = 0; i < 5; i++) { const a = pt(i), b = pt(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); C.add('trim', box(0.055, 0.055, l), [s * 0.62, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2], [-Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0], 0x1c1e20); } const q = sidePanel(cab, s * 0.60, 2, 0, 1, s); C.add('clear', q); });
    C.add('clear', new THREE.PlaneGeometry(1.2, 1.32), [0, 1.72, -0.41], [0.075, PI, 0]); C.add('clear', new THREE.PlaneGeometry(1.2, 0.95), [0, 1.92, 0.86], [-0.14, 0, 0]); C.add('gloss', extrudeSide([[-0.56, 2.40], [-0.52, 2.52], [-0.2, 2.60], [0.7, 2.60], [0.96, 2.52], [0.98, 2.40]], 1.42, 0.04, 2), null, null, RED);
    C.add('trim', box(0.5, 0.12, 0.45), [0, 1.18, 0.42], null, 0x26282a); C.add('trim', box(0.48, 0.5, 0.1), [0, 1.42, 0.66], [-0.15, 0, 0], 0x26282a); C.add('trim', cyl(0.17, 0.17, 0.03, 16), [0, 1.52, -0.1], [1.05, 0, 0], 0x1a1a1a); C.add('trim', box(0.4, 0.42, 0.2), [0, 1.28, -0.34], null, 0x303336);
    // 後ろの作業機
    C.add('gloss', extrudeSide([[1.18, 0.62], [1.22, 0.92], [1.62, 0.95], [1.92, 0.66], [1.94, 0.40], [1.86, 0.40]], 1.86, 0.04, 2), null, null, RD); C.add('trim', cyl(0.20, 0.20, 1.7, 10), [0, 0.36, 1.52], [0, 0, PI / 2], 0x3a3c3e); for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const a = k * 2.09 + i * 0.7; C.add('trim', box(0.05, 0.22, 0.03), [-0.76 + i * 0.19, 0.36 + Math.cos(a) * 0.2, 1.52 + Math.sin(a) * 0.2], [a, 0, 0], 0x6a6c6e); } [-1, 1].forEach(function (s) { C.add('trim', box(0.06, 0.08, 0.7), [s * 0.34, 0.76, 1.0], [0.25, 0, 0], DARK); }); C.add('trim', box(0.06, 0.06, 0.62), [0, 1.08, 1.05], [0.2, 0, 0], GREY);
    slowMark(C, 1.02, 1.30); [-1, 1].forEach(function (s) { C.add('sign', box(0.12, 0.12, 0.02), [s * 0.80, 0.80, 1.97], null, 0xd8201c); }); C.add('beacon', cyl(0.07, 0.08, 0.14, 10), [-0.5, 2.69, 0.75]); C.add('trim', cyl(0.09, 0.09, 0.04, 10), [-0.5, 2.62, 0.75], null, DARK);
    const tl = new NM.Collector(); [-1, 1].forEach(function (s) { tl.add('tail', box(0.10, 0.10, 0.03), [s * 0.66, 1.46, 0.98]); tl.add('blink', box(0.10, 0.08, 0.03), [s * 0.66, 1.56, 0.98]); tl.add('blink', box(0.08, 0.08, 0.03), [s * 0.62, 1.56, -0.52]); });
    const geo = finish(C); Object.assign(geo, tl.build()); return (TPL.tractor = { geo: geo, mat: {}, seat: [0, 1.24, 0.40] });
  }

  // ---- コンバイン：キャタピラ、前に稲を起こす爪、もみのタンクと、たたんだ排出の筒
  function combine() {
    if (TPL.combine) return TPL.combine; const C = new NM.Collector(), RED = 0xdc4428, IV = 0xf0ead8;
    [-1, 1].forEach(function (s) {      // キャタピラ：角の丸い帯と、転輪
      const t = extrudeSide([[-1.18, 0.30], [-1.30, 0.42], [-1.18, 0.62], [1.20, 0.64], [1.42, 0.44], [1.26, 0.10], [1.10, 0.04], [-0.92, 0.04]], 0.38, 0.05, 2); C.add('trim', t, [s * 0.62, 0, 0], null, 0x161616); for (let i = 0; i < 6; i++) C.add('trim', cyl(0.13, 0.13, 0.40, 10), [s * 0.62, 0.20, -0.86 + i * 0.36], [0, 0, PI / 2], 0x55585a); C.add('gloss', cyl(0.19, 0.19, 0.41, 12), [s * 0.62, 0.42, 1.18], [0, 0, PI / 2], RED);
      for (let i = 0; i < 14; i++) C.add('trim', box(0.40, 0.03, 0.05), [s * 0.62, 0.655, -1.1 + i * 0.17], null, 0x222222);
    });
    C.add('gloss', extrudeSide([[-0.55, 0.72], [-0.55, 1.55], [-0.45, 1.72], [1.75, 1.72], [1.85, 1.55], [1.85, 0.72]], 1.86, 0.06, 2), null, null, IV); C.add('gloss', box(1.9, 0.22, 2.42), [0, 1.02, 0.65], null, RED); [-1, 1].forEach(function (s) { C.add('trim', box(0.02, 0.36, 0.8), [s * 0.955, 1.4, 1.1], null, DARK); for (let i = 0; i < 5; i++) C.add('trim', box(0.03, 0.02, 0.76), [s * 0.96, 1.27 + i * 0.07, 1.1], null, GREY); });
    C.add('gloss', extrudeSide([[0.3, 1.70], [0.3, 2.28], [0.42, 2.36], [1.55, 2.36], [1.68, 2.22], [1.68, 1.70]], 1.0, 0.05, 2), [0.42, 0, 0], null, RED);      // もみのタンク
    // 排出の筒：うしろから前へ、上にたたんである
    C.add('gloss', cyl(0.10, 0.10, 0.9, 12), [-0.62, 1.95, 1.55], null, IV); C.add('gloss', cyl(0.10, 0.10, 3.1, 12), [-0.62, 2.42, 0.02], [PI / 2 - 0.02, 0, 0], IV); C.add('gloss', cyl(0.13, 0.13, 0.26, 12), [-0.62, 2.42, 1.55], [PI / 2, 0, 0], RED); C.add('trim', box(0.24, 0.26, 0.24), [-0.62, 2.34, -1.55], null, DARK);
    // 運転席：いす・ハンドル・日よけ
    C.add('trim', box(0.7, 0.08, 0.9), [0.48, 1.12, -0.95], null, DARK); C.add('trim', box(0.46, 0.12, 0.42), [0.48, 1.42, -0.62], null, 0x26282a); C.add('trim', box(0.44, 0.44, 0.1), [0.48, 1.66, -0.42], null, 0x26282a); C.add('gloss', box(0.78, 0.62, 0.22), [0.48, 1.36, -1.42], null, RED); C.add('trim', box(0.6, 0.06, 0.24), [0.48, 1.70, -1.40], [0.4, 0, 0], 0x303336); [[0.12, -1.35], [0.86, -1.35], [0.12, -0.30], [0.86, -0.30]].forEach(function (q) { C.add('trim', cyl(0.022, 0.022, 1.0, 6), [q[0], 2.18, q[1]], null, DARK); }); C.add('gloss', box(0.96, 0.06, 1.3), [0.48, 2.70, -0.82], null, IV);
    // 前の刈り取り部：とがった分草板と、稲を起こす爪のならび
    C.add('gloss', box(1.86, 0.5, 0.7), [0, 0.62, -1.62], [0.5, 0, 0], RED); for (let i = 0; i < 4; i++) { const x = -0.82 + i * 0.547, sh = new THREE.ConeGeometry(0.10, 0.62, 6); C.add('gloss', sh, [x, 0.30, -2.35], [-PI / 2 - 0.12, 0, 0], 0xf0c028); C.add('gloss', box(0.07, 1.12, 0.10), [x, 0.80, -1.96], [0.62, 0, 0], IV); for (let k = 0; k < 6; k++) C.add('trim', box(0.20, 0.03, 0.03), [x + 0.1, 0.46 + k * 0.15, -2.12 + k * 0.105], [0, 0, 0.35], 0x2a2c2e); }
    slowMark(C, 1.32, 1.93); C.add('beacon', cyl(0.07, 0.08, 0.14, 10), [0.86, 2.80, -0.30]); [-1, 1].forEach(function (s) { C.add('head', box(0.14, 0.1, 0.03), [0.48 + s * 0.26, 1.52, -1.545]); });
    const tl = new NM.Collector(); [-1, 1].forEach(function (s) { tl.add('tail', box(0.12, 0.10, 0.03), [s * 0.78, 1.12, 1.93]); tl.add('blink', box(0.12, 0.10, 0.03), [s * 0.78, 0.98, 1.93]); });
    const geo = finish(C); Object.assign(geo, tl.build()); return (TPL.combine = { geo: geo, mat: {}, seat: [0.48, 1.48, -0.62] });
  }

  // ---- ロードバイク（乗る人は city.js の人の形で描く）
  function bike(frame) {
    const key = 'bike' + frame; if (TPL[key]) return TPL[key]; const C = new NM.Collector(), rod = function (slot, a, b, r, c) { const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), D = B.clone().sub(A), l = D.length(), g = cyl(r, r, l, 6); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), e = new THREE.Euler().setFromQuaternion(q); const m = A.add(B).multiplyScalar(0.5); C.add(slot, g, [m.x, m.y, m.z], [e.x, e.y, e.z], c); };
    [0.50, -0.52].forEach(function (z) { const t = new THREE.TorusGeometry(0.325, 0.014, 5, 26); t.rotateY(PI / 2); C.add('trim', t, [0, 0.34, z], null, 0x161618); const r = new THREE.TorusGeometry(0.300, 0.018, 4, 26); r.rotateY(PI / 2); C.add('trim', r, [0, 0.34, z], null, 0x2c2e32); for (let i = 0; i < 6; i++) C.add('trim', box(0.003, 0.58, 0.003), [0, 0.34, z], [i * PI / 6, 0, 0], 0xa8acb0); });
    rod('gloss', [0, 0.80, -0.36], [0, 0.29, 0.05], 0.021, frame); rod('gloss', [0, 0.84, -0.34], [0, 0.78, 0.17], 0.017, frame); rod('gloss', [0, 0.29, 0.05], [0, 0.82, 0.19], 0.016, frame); [-1, 1].forEach(function (s) { rod('gloss', [s * 0.02, 0.29, 0.06], [s * 0.05, 0.34, 0.50], 0.010, frame); rod('gloss', [s * 0.015, 0.74, 0.18], [s * 0.05, 0.34, 0.50], 0.008, frame); rod('trim', [s * 0.03, 0.80, -0.37], [s * 0.05, 0.34, -0.52], 0.011, 0x222428); rod('trim', [0, 0.92, -0.44], [s * 0.2, 0.93, -0.44], 0.012, 0x1c1c1e); rod('trim', [s * 0.2, 0.93, -0.44], [s * 0.2, 0.90, -0.54], 0.013, 0x1c1c1e); rod('trim', [s * 0.2, 0.90, -0.54], [s * 0.2, 0.80, -0.46], 0.013, 0x1c1c1e); rod('trim', [s * 0.07, 0.29, 0.05], [s * 0.07, 0.29 - s * 0.16, 0.05 + s * 0.05], 0.009, 0x8a8e92); });
    rod('trim', [0, 0.82, 0.19], [0, 0.93, 0.215], 0.013, 0x2a2c30); C.add('trim', box(0.13, 0.035, 0.26), [0, 0.945, 0.20], null, 0x18181a); rod('trim', [0, 0.84, -0.36], [0, 0.92, -0.44], 0.013, 0x222428); C.add('gloss', cyl(0.036, 0.036, 0.17, 8), [0, 0.50, -0.13], [0.67, 0, 0], 0xf4f4f0); C.add('trim', box(0.12, 0.09, 0.16), [0, 0.86, 0.33], null, 0x26282c);
    const tl = new NM.Collector(); tl.add('tail', box(0.05, 0.05, 0.02), [0, 0.80, 0.42]); const geo = finish(C); Object.assign(geo, tl.build()); return (TPL[key] = { geo: geo, mat: {} });
  }
  // ヘルメット：頭の後ろが細くなった形
  let HEL = null; function helmet() { if (HEL) return HEL; const g = new THREE.SphereGeometry(0.135, 12, 7, 0, PI * 2, 0, PI * 0.56); g.scale(0.92, 0.92, 1.24); return (HEL = g); }

  // ================================================================ 車を組み立てる（npcmodels.js の buildNpc から）
  function group(T, base, n, blobL) {
    const m = mats(base), g = new THREE.Group(), own = {}; own.tail = new THREE.MeshStandardMaterial({ color: 0x4a0b0b, emissive: 0xff0000, emissiveIntensity: 0.05, roughness: 0.4 }); own.tail.toneMapped = false; own.blink = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xffa020, emissiveIntensity: 0 });
    own.redA = lamp(0x9a1216, 0xff1410); own.redB = lamp(0x9a1216, 0xff1410); own.beacon = lamp(0xc87a10, 0xffa018); own.sign = SIGNM || (SIGNM = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, emissive: 0x401004, side: THREE.DoubleSide }));
    Object.keys(T.geo).forEach(function (k) { const mat = T.mat[k] || own[k] || m[k]; if (!mat) return; const q = new THREE.Mesh(T.geo[k], mat); q.userData.sharedGeo = true; if (k === 'tail' || k === 'blink' || k === 'redA' || k === 'redB' || k === 'beacon') q.userData.ownMat = true; if (k === 'gloss' || k === 'trim') q.castShadow = true; if (k === 'clear') q.renderOrder = 3; if (T.zoff) q.position.z = T.zoff; g.add(q); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(n.wid * 1.5, (blobL || n.len) * 1.18), m.blob); b.rotation.x = -PI / 2; b.position.y = 0.03; g.add(b);
    g.userData.parts = { tail: own.tail, stop: null, blink: own.blink, blinkMesh: null, blinkGeo: null, wheels: [] }; g.userData.ev = own; return g;
  }
  let SIGNM = null;
  function build(n, base) {
    if (n.ev === 'ambulance') { const g = group(ambulance(), base, n), H = 2.42; g.userData.glow = [glow(0xff2a20, 2.6, -0.4, H + 0.15, -1.2), glow(0xff2a20, 2.6, 0.4, H + 0.15, -1.2), glow(0xff2a20, 1.8, -0.72, H + 0.1, 2.6), glow(0xff2a20, 1.8, 0.72, H + 0.1, 2.6)]; g.userData.glow.forEach(function (s) { g.add(s); }); return g; }
    if (n.ev === 'plow') { const g = group(plow(), base, n), z = -0.35; g.userData.glow = [glow(0xffb030, 2.2, -0.62, 3.1, -1.95 + z), glow(0xffb030, 2.2, 0.62, 3.1, -1.95 + z), glow(0xffb030, 1.8, 0, 2.85, 3.95 + z)]; g.userData.glow.forEach(function (s) { g.add(s); }); return g; }
    if (n.ev === 'tractor' || n.ev === 'combine') { const T = n.ev === 'tractor' ? tractor() : combine(), g = group(T, base, n), p = T === TPL.tractor ? [-0.5, 2.70, 0.75] : [0.86, 2.82, -0.30]; g.userData.glow = [glow(0xffb030, 1.3, p[0], p[1], p[2])]; g.add(g.userData.glow[0]); return g; }
    if (n.ev === 'cyclist') { const g = group(bike(n.evI % 2 ? 0xe8e4da : 0x1f5fa8), base, n, 1.9), h = new THREE.Mesh(helmet(), new THREE.MeshStandardMaterial({ color: n.evI % 2 ? 0xf2c81e : 0xf4f4f2, roughness: 0.4 })); h.userData.sharedGeo = true; h.userData.ownMat = true; h.castShadow = true; g.add(h); g.userData.helmet = h; return g; }
    if (n.ev === 'patrol') return patrol(n, base); if (n.ev === 'broken') return broken(n, base); return null;
  }
  // 白黒の車体と、屋根の赤色灯
  function patrol(n, base) {
    const g = NM.buildNpc(Object.assign({}, n, { ev: null, kind: 'sedan', color: '#ffffff' }), base), m = mats(base), paint = g.userData.parts.paint, prev = paint.onBeforeCompile;
    paint.onBeforeCompile = function (sh) { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float k = smoothstep(0.735, 0.725, vBk.y); diffuseColor.rgb = mix(diffuseColor.rgb * 1.02, vec3(0.012), k); }'); }; paint.customProgramCacheKey = function () { return 'patrol-paint'; };
    const C = new NM.Collector(), y = n.hgt; C.add('trim', box(1.12, 0.05, 0.26), [0, y + 0.03, -0.05], null, 0xd8dcde); C.add('trim', box(0.12, 0.08, 0.2), [0, y + 0.08, -0.05], null, 0x33373a); C.add('trim', cyl(0.008, 0.004, 0.55, 5), [0.42, y + 0.2, 1.2], null, DARK); C.add('redA', box(0.46, 0.13, 0.24), [-0.30, y + 0.11, -0.05], [0, 0.14, 0]); C.add('redB', box(0.46, 0.13, 0.24), [0.30, y + 0.11, -0.05], [0, -0.14, 0]);
    const geo = C.build(), own = { redA: lamp(0x9a1216, 0xff1410), redB: lamp(0x9a1216, 0xff1410) }; Object.keys(geo).forEach(function (k) { const q = new THREE.Mesh(geo[k], own[k] || m[k]); if (own[k]) q.userData.ownMat = true; g.add(q); });
    g.userData.ev = own; g.userData.glow = [glow(0xff2a20, 2.2, -0.35, y + 0.15, -0.05), glow(0xff2a20, 2.2, 0.35, y + 0.15, -0.05)]; g.userData.glow.forEach(function (s) { g.add(s); }); return g;
  }
  // 故障車：開いたボンネット、三角表示板、白い湯気
  function broken(n, base) {
    const g = NM.buildNpc(Object.assign({}, n, { ev: null, kind: 'sedan' }), base), m = mats(base), C = new NM.Collector(); C.add('gloss', box(1.36, 0.03, 1.05), [0, 1.26, -1.42], [-1.02, 0, 0], n.color); C.add('trim', box(1.22, 0.02, 0.9), [0, 1.245, -1.40], [-1.02, 0, 0], 0x2a2d30); C.add('trim', box(1.1, 0.06, 0.86), [0, 0.88, -1.66], null, 0x1c1e20); C.add('trim', box(0.4, 0.1, 0.34), [0.1, 0.93, -1.66], null, 0x4a4e52);
    // 三角表示板は、うしろ 16 m
    const tri = new THREE.Shape(); tri.moveTo(-0.27, 0); tri.lineTo(0.27, 0); tri.lineTo(0, 0.47); tri.closePath(); const hole = new THREE.Path(); hole.moveTo(-0.15, 0.07); hole.lineTo(0, 0.33); hole.lineTo(0.15, 0.07); hole.closePath(); tri.holes.push(hole); [0, PI].forEach(function (r) { C.add('sign', new THREE.ShapeGeometry(tri), [0.2, 0.08, 16 + (r ? -0.01 : 0.01)], [0, r, 0], 0xe8201a); }); C.add('trim', box(0.5, 0.05, 0.16), [0.2, 0.05, 16], null, DARK);
    const geo = C.build(), sg = SIGNM || (SIGNM = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, emissive: 0x401004, side: THREE.DoubleSide })); Object.keys(geo).forEach(function (k) { const q = new THREE.Mesh(geo[k], k === 'sign' ? sg : m[k]); q.castShadow = true; g.add(q); }); g.userData.steam = [0, 1, 2].map(function () { const s = glow(0xffffff, 0.7, 0, 1.2, -1.6); s.material.blending = THREE.NormalBlending; s.material.toneMapped = true; g.add(s); return s; }); return g;
  }

  // ================================================================ 毎フレーム：灯り・乗る人・湯気・はねた雪
  function people(self) { return self._people ? (self._people.extra = self._people.extra || []) : null; }
  function animate(self, sim, dt) {
    const X = people(self), t = self.time || 0, night = !!self._night; if (X) X.length = 0; let spray = null;
    if (sim._evN && sim.npcs) for (let i = 0; i < sim.npcs.length; i++) {
      const n = sim.npcs[i], g = self.npcMeshes[i]; if (!n.ev || n.hidden || !g || !g.userData.parts) continue;
      const E = g.userData.ev, GL = g.userData.glow, d = Math.abs(n.s - sim.st.s);
      if (n.ev === 'ambulance' || n.ev === 'patrol') {
        const on = n.ev === 'ambulance' || n.siren > 0, a = on ? Math.pow(Math.max(0, Math.sin(t * 9.4)), 1.5) : 0, b = on ? Math.pow(Math.max(0, -Math.sin(t * 9.4)), 1.5) : 0; E.redA.emissiveIntensity = 0.12 + a * 3.2; E.redB.emissiveIntensity = 0.12 + b * 3.2; GL.forEach(function (s, k) { s.material.opacity = (k % 2 ? b : a) * (night ? 0.95 : 0.62); });
      } else if (n.ev === 'plow' || n.ev === 'tractor' || n.ev === 'combine') {
        const k = Math.pow(Math.max(0, Math.sin(t * 6.2 + n.id)), 3); E.beacon.emissiveIntensity = 0.3 + k * 3; GL.forEach(function (s, j) { s.material.opacity = Math.pow(Math.max(0, Math.sin(t * 6.2 + n.id + j * 0.9)), 3) * (night ? 0.95 : 0.6); });
        if (n.ev === 'plow') { if (n.v > 1.5 && d < 260) spray = n; } else if (X && d < 200) { const S = n.ev === 'tractor' ? TPL.tractor.seat : TPL.combine.seat; X.push({ kind: 'act', s: n.s - S[2], lat: n.x + S[0], y: S[1] - 0.80, sit: 0.0001, ph: 0, v: 0, sc: 0.95, ct: 0x4a6a8a, cl: 0x3a4a5a, skin: 0xe8c4a8, arm: [0.95, 0.02, n.aside && Math.sin(t * 5) > -0.6 ? 2.6 + Math.sin(t * 7) * 0.3 : 0.95, 0.02] }); }
      } else if (n.ev === 'cyclist') {
        n._ph = (n._ph || 0) + dt * n.v * 0.92; const lean = 0.62, a = { kind: 'rider', s: n.s, lat: n.x, y: 0, ph: n._ph, v: Math.max(0.01, n.v), cv: n.v, sc: 0.98, ct: n.evI % 2 ? 0xe0563a : 0x2f8a5a, cl: 0x1c1e24, skin: 0xe8c4a8, tilt: lean }; if (X && d < 230) X.push(a);
        const h = g.userData.helmet; h.position.set(0, 0.93 + (1.66 - 0.84) * 0.98 * Math.cos(lean) + 0.02, 0.215 - (1.66 - 0.84) * 0.98 * Math.sin(lean)); h.rotation.x = -0.30; g.userData.ev.tail.emissiveIntensity = 0.4 + 1.6 * (Math.sin(t * 9) > 0 ? 1 : 0);
      } else if (n.ev === 'broken') {
        g.userData.steam.forEach(function (s, k) { const u = (t * 0.35 + k / 3) % 1; s.position.set(Math.sin(t + k) * 0.1, 1.15 + u * 1.5, -1.7 - u * 0.2); s.scale.setScalar(0.5 + u * 1.3); s.material.opacity = 0.34 * Math.sin(PI * u); });
        if (X && d < 220) X.push({ kind: 'act', s: n.s - 3.4, lat: n.x - 1.35, ph: 0, v: 0, sc: 1, ct: 0xe8e4da, cl: 0x2a3448, skin: 0xe8c4a8, yaw: PI * 0.92, arm: [0.1, 0.05, 2.5 + Math.sin(t * 5) * 0.35, 0.15] }, { kind: 'act', s: n.s - 5.0, lat: n.x - 1.5, ph: 0, v: 0, sc: 0.95, ct: 0xc85a5a, cl: 0x5a5a5e, skin: 0xf0d0b8, yaw: PI * 0.7, arm: [0.1, 0.05, 1.9, -0.1] });
      }
    }
    snowSpray(self, spray, dt);
  }
  // 除雪車が左へはね上げる雪
  let SPM = null;
  function snowSpray(self, n, dt) {
    let S = self._evSpray; if (!n && !S) return; const N = 150;
    if (!S) { const g = new THREE.BufferGeometry(); S = self._evSpray = { p: [], g: g, acc: 0 }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); SPM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uP: { value: 1 }, uC: { value: new THREE.Color(0.93, 0.96, 1.0) } }, vertexShader: 'attribute vec2 aS; varying float vA; uniform float uP; void main() { vA = aS.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uP * aS.x * 520.0 / max(1.0, -mv.z); }', fragmentShader: 'varying float vA; uniform vec3 uC; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(uC, vA * (1.0 - d) * 0.75)); }' }); S.m = new THREE.Points(g, SPM); S.m.frustumCulled = false; S.m.renderOrder = 4; self.scene.add(S.m); }
    if (n && dt > 0) { S.acc += dt * Math.min(70, n.v * 9); const q = RT.pointAt(n.s, n.x, {}), fx = Math.sin(q.h), fz = -Math.cos(q.h), rx = Math.cos(q.h), rz = Math.sin(q.h); while (S.acc >= 1) { S.acc -= 1; if (S.p.length >= N) S.p.shift(); const u = Math.random(), f = 3.6 + u * 0.8, l = -1.2 - u * 0.7; S.p.push({ x: q.x + fx * f + rx * l, y: q.y + 0.35 + Math.random() * 0.6, z: q.z + fz * f + rz * l, vx: fx * n.v * 0.6 - rx * (3.6 + Math.random() * 3.6), vy: 1.6 + Math.random() * 2.6, vz: fz * n.v * 0.6 - rz * (3.6 + Math.random() * 3.6), t: 0, s: 0.35 + Math.random() * 0.75 }); } }
    const A = S.g.attributes.position, B = S.g.attributes.aS; S.p = S.p.filter(function (o) { o.t += dt; o.vy -= 6.5 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vx *= 1 - dt * 0.8; o.vz *= 1 - dt * 0.8; return o.t < 1.5; }); S.p.forEach(function (o, i) { A.setXYZ(i, o.x, o.y, o.z); B.setXY(i, o.s * (0.5 + o.t * 1.6), Math.max(0, 1 - o.t / 1.5)); }); S.g.setDrawRange(0, S.p.length); A.needsUpdate = true; B.needsUpdate = true; S.m.visible = S.p.length > 0; SPM.uniforms.uP.value = self.r.getPixelRatio() * (self.r.domElement.clientHeight || 400) / 560; const f = self.base && self.base.hemiI ? 1 : 1; SPM.uniforms.uC.value.setRGB(0.93, 0.96, 1.0).multiplyScalar((self._night ? 0.4 : 1) * f);
  }

  R13.eventsView = { build: build, animate: animate, mats: mats, lamp: lamp, glow: glow, glowTex: glowTex, sidePanel: sidePanel, facePanel: facePanel, slowMark: slowMark, TPL: TPL,
    prepare: function (self, sim) { if (!sim || !sim._evN) return; self._ensureNpcs(sim.npcs); } };

  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    try { if (sim && sim.st && sim.npcs && !(opts && opts.replay)) { this._ensureNpcs(sim.npcs); animate(this, sim, Math.min(dt || 0, 0.1)); } } catch (e) { if (!this._evErr) { this._evErr = true; if (G.console) console.error(e); } }
    return origRender.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
