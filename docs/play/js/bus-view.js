/* bus-view.js — 芋煮交通（架空）のバスの形と絵、山形市内のバス停。
   ・路線バス：米色に柿色の帯、ねぎ色の線。中ほどと前に扉、前と横と後ろに行き先の LED
   ・長距離バス：えんじから夕焼け色へ変わる車体に、月山と鳥海山の稜線。床の高い観光バスの形
   ・バス停：丸い標識と時刻表、屋根のある停留所、待っている人が座るベンチ
   車体は側面の形を押し出した立体に、窓・扉・文字を描いた絵（つやの違う部分は粗さの絵）を重ねる。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.npcmodels || !THREE || !R13.bus) return;
  const NM = R13.npcmodels, RT = R13.route, P = R13.Renderer.prototype, FONT = NM.FONT, extrudeSide = R13.carmodel.extrudeSide;
  const CREAM = '#f1e4c4', KAKI = '#d8622a', NEGI = '#6f9f48', CHA = '#4a2c1e', ENJI = '#7a2420';
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tx(c, srgb) { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function text(g, t, x, y, size, col, align, weight, maxW) { g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; if (maxW) NM.fitText(g, t, maxW, size, weight || '900'); else g.font = (weight || '900') + ' ' + size + 'px ' + FONT; g.fillText(t, x, y); }

  // ---------------------------------------------------------------- 絵：g＝色、q＝粗さ・金属（窓ガラスはつやつや）
  function Sheet(w, h) { this.c = cv(w, h); this.r = cv(w, h); this.g = this.c.getContext('2d'); this.q = this.r.getContext('2d'); this.q.fillStyle = 'rgb(0,92,36)'; this.q.fillRect(0, 0, w, h); }
  // ガラス：空を映した明るいすじと、奥の座席の影
  Sheet.prototype.glass = function (x, y, w, h, r, seats) {
    const g = this.g, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3d4b54'); gr.addColorStop(0.45, '#1c252b'); gr.addColorStop(1, '#0e1418');
    g.save(); rr(g, x, y, w, h, r); g.fillStyle = gr; g.fill(); g.clip();
    if (seats) { g.fillStyle = 'rgba(88,70,58,0.55)'; for (let i = x + 8; i < x + w; i += seats) { rr(g, i, y + h * 0.62, seats * 0.52, h * 0.5, 5); g.fill(); } g.fillStyle = 'rgba(210,214,216,0.10)'; g.fillRect(x, y + h * 0.16, w, 3); }
    g.fillStyle = 'rgba(200,222,235,0.10)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.42, y); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.3, y + h); g.fill();
    g.restore(); g.strokeStyle = '#0a0c0e'; g.lineWidth = 3; rr(g, x, y, w, h, r); g.stroke();
    this.q.fillStyle = 'rgb(0,16,90)'; rr(this.q, x, y, w, h, r); this.q.fill();
  };
  Sheet.prototype.matte = function (x, y, w, h) { this.q.fillStyle = 'rgb(0,200,0)'; this.q.fillRect(x, y, w, h); };
  Sheet.prototype.dirt = function (h0) { const g = this.g, W = this.c.width, H = this.c.height, gr = g.createLinearGradient(0, h0, 0, H); gr.addColorStop(0, 'rgba(96,82,64,0)'); gr.addColorStop(1, 'rgba(96,82,64,0.42)'); g.fillStyle = gr; g.fillRect(0, h0, W, H - h0); };
  Sheet.prototype.mat = function () { const rm = tx(this.r, false), m = new THREE.MeshStandardMaterial({ map: tx(this.c, true), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 }); m.envMapIntensity = 0.95; return m; };
  function led(g, x, y, w, h, main, sub) {
    g.fillStyle = '#0b0b0a'; rr(g, x, y, w, h, 4); g.fill();
    if (sub) { text(g, sub, x + w * 0.16, y + h * 0.52, h * 0.52, '#ffd9a0', 'center', '800', w * 0.26); text(g, main, x + w * 0.64, y + h * 0.54, h * 0.8, '#ffa733', 'center', '900', w * 0.62); }
    else text(g, main, x + w / 2, y + h * 0.54, h * 0.82, '#ffa733', 'center', '900', w * 0.92);
    g.fillStyle = 'rgba(0,0,0,0.28)'; for (let i = x; i < x + w; i += 4) g.fillRect(i, y, 1, h); for (let j = y; j < y + h; j += 4) g.fillRect(x, j, w, 1);
  }
  function door(S, x, y, w, h, folds) {
    const g = S.g; g.fillStyle = '#2a2622'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
    for (let i = 0; i < folds; i++) { const fx = x + i * w / folds; S.glass(fx + 4, y + 4, w / folds - 8, h - 14, 6); g.fillStyle = '#d9b34a'; g.fillRect(fx + (i ? 9 : w / folds - 14), y + h * 0.36, 5, h * 0.36); }
  }
  function arch(S, x, y, r) { const g = S.g; g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, S.c.height); g.lineTo(x - r, S.c.height); g.fill(); g.strokeStyle = 'rgba(30,26,22,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r + 2, Math.PI, 0); g.stroke(); S.q.fillStyle = 'rgb(0,240,0)'; S.q.beginPath(); S.q.arc(x, y, r, 0, 7); S.q.fill(); }
  function potMark(g, x, y, r) { if (R13.hero && R13.hero.potMark) R13.hero.potMark(g, x, y, r); else { g.fillStyle = '#f0a81e'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }

  // 路線バスの横：1 m＝128 px、下端 0.30 m、上端 3.05 m。front は前（z の小さい側）が左に来るとき true
  const RB = { L: 9.0, W: 2.3, H: 3.05, y0: 0.30, px: 128, wz: [2.35, 6.7] };
  function routeSide(left, dest) {
    const px = RB.px, W = RB.L * px, H = (RB.H - RB.y0) * px, S = new Sheet(W, H), g = S.g, X = function (m) { return (left ? m : RB.L - m) * px; }, Y = function (m) { return (RB.H - m) * px; };
    g.fillStyle = CREAM; g.fillRect(0, 0, W, H); const hi = g.createLinearGradient(0, 0, 0, H); hi.addColorStop(0, 'rgba(255,255,255,0.35)'); hi.addColorStop(0.3, 'rgba(255,255,255,0)'); g.fillStyle = hi; g.fillRect(0, 0, W, H);
    // 柿色の帯：前から後ろへ、すくい上げるように広がる
    const curve = function (d) { g.beginPath(); g.moveTo(X(0), Y(0.98 + d)); g.bezierCurveTo(X(3.2), Y(1.02 + d), X(5.6), Y(1.05 + d), X(7.0), Y(1.42 + d)); g.bezierCurveTo(X(7.8), Y(1.78 + d), X(8.4), Y(2.5 + d), X(9.0), Y(3.3 + d)); };
    curve(0.16); g.lineTo(X(9), H); g.lineTo(X(0), H); g.closePath(); g.fillStyle = NEGI; g.fill();
    curve(0.09); g.lineTo(X(9), H); g.lineTo(X(0), H); g.closePath(); g.fillStyle = CREAM; g.fill();
    curve(0.03); g.lineTo(X(9), H); g.lineTo(X(0), H); g.closePath(); g.fillStyle = CHA; g.fill();
    curve(-0.05); g.lineTo(X(9), H); g.lineTo(X(0), H); g.closePath(); const kg = g.createLinearGradient(X(0), 0, X(9), 0); kg.addColorStop(0, '#c9521f'); kg.addColorStop(1, '#e8823a'); g.fillStyle = kg; g.fill();
    g.fillStyle = CHA; g.fillRect(0, Y(0.42), W, H);
    // 窓
    const win = function (a, b, seats) { const x0 = Math.min(X(a), X(b)); S.glass(x0, Y(2.6), Math.abs(X(b) - X(a)), 1.18 * px, 12, seats); };
    if (left) { win(1.5, 3.1, 52); win(4.75, 6.1, 52); win(6.2, 7.5, 52); door(S, X(0.32), Y(2.62), 1.0 * px, 2.24 * px, 2); door(S, X(3.25), Y(2.62), 1.36 * px, 2.24 * px, 2); }
    else { win(0.35, 1.35); win(1.5, 3.1, 52); win(3.2, 4.8, 52); win(4.9, 6.1, 52); win(6.2, 7.5, 52); g.strokeStyle = 'rgba(80,60,40,0.55)'; g.lineWidth = 2; g.strokeRect(Math.min(X(6.2), X(7.5)) - 6, Y(2.72), 1.4 * px, 1.42 * px); text(g, '非常口', X(6.85), Y(1.33), 17, '#c03020', 'center', '800'); }
    // 横の行き先（中扉のうしろの窓の上）
    led(g, Math.min(X(4.8), X(5.9)), Y(2.58), 1.1 * px, 0.27 * px, dest, null);
    // 会社の名前とマーク
    text(g, '芋煮交通', X(left ? 5.55 : 4.4), Y(0.76), 50, '#fff6e2', 'center', '900'); potMark(g, X(8.1), Y(1.78), 50);
    if (!left) text(g, 'IMONI BUS', X(1.55), Y(0.84), 24, '#ffe6b8', 'center', '800');
    // 屋根の下の線、車体の継ぎ目、給油口
    g.strokeStyle = 'rgba(70,50,30,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Y(2.72)); g.lineTo(W, Y(2.72)); g.stroke();
    [1.45, 3.15, 4.7, 7.6].forEach(function (m) { g.beginPath(); g.moveTo(X(m), Y(1.36)); g.lineTo(X(m), Y(0.42)); g.stroke(); });
    if (!left) { rr(g, X(7.4) - 24, Y(0.98), 48, 40, 4); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,18,10,0.55)'; g.fillRect(X(8.6) - 40, Y(1.0) + i * 9, 80, 4); } }
    RB.wz.forEach(function (m) { arch(S, X(m), Y(0.47), 0.56 * px); });
    S.dirt(Y(0.8)); return S;
  }
  function routeFront(dest) {
    const px = 150, W = RB.W * px, H = (RB.H - RB.y0) * px, S = new Sheet(W, H), g = S.g, Y = function (m) { return (RB.H - m) * px; };
    g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
    g.fillStyle = NEGI; g.fillRect(0, Y(1.14), W, 9); g.fillStyle = CHA; g.fillRect(0, Y(1.01), W, 8); const kg = g.createLinearGradient(0, Y(0.95), 0, H); kg.addColorStop(0, '#d9622a'); kg.addColorStop(1, '#b8481c'); g.fillStyle = kg; g.fillRect(0, Y(0.95), W, H);
    S.glass(0.09 * px, Y(2.98), W - 0.18 * px, 1.78 * px, 26);
    led(g, W * 0.17, Y(2.93), W * 0.66, 0.31 * px, dest, '寒河江線');
    g.fillStyle = 'rgba(14,14,14,0.9)'; g.fillRect(W * 0.06, Y(2.56), W * 0.88, 3);
    g.strokeStyle = '#15181a'; g.lineWidth = 5; [[0.34, 0.05], [0.72, 0.43]].forEach(function (q) { g.beginPath(); g.moveTo(W * q[0], Y(1.26)); g.lineTo(W * q[1] + 24, Y(1.62)); g.stroke(); });            // ワイパー
    // 運転士とハンドル
    g.fillStyle = 'rgba(40,52,66,0.95)'; rr(g, W * 0.60, Y(1.78), W * 0.2, 0.52 * px, 18); g.fill(); g.fillStyle = 'rgba(214,176,146,0.9)'; g.beginPath(); g.arc(W * 0.70, Y(1.9), 17, 0, 7); g.fill(); g.fillStyle = 'rgba(28,34,44,0.95)'; g.fillRect(W * 0.70 - 19, Y(2.06), 38, 13);
    potMark(g, W / 2, Y(0.86), 32);
    [0.17, 0.83].forEach(function (k) { g.fillStyle = '#22262a'; rr(g, W * k - 44, Y(0.98), 88, 50, 20); g.fill(); g.fillStyle = '#e8eef2'; [-1, 1].forEach(function (d) { g.beginPath(); g.arc(W * k + d * 21, Y(0.98) + 25, 18, 0, 7); g.fill(); }); });
    g.fillStyle = '#3a2418'; g.fillRect(0, Y(0.55), W, H); g.fillStyle = '#f5f5f0'; g.fillRect(W / 2 - 34, Y(0.57), 68, 32); text(g, '山形 230', W / 2, Y(0.57) + 9, 11, '#1f5a36', 'center', '700'); text(g, 'い・112', W / 2, Y(0.57) + 22, 17, '#1f5a36', 'center', '900');
    return S;
  }
  function routeRear(dest) {
    const px = 150, W = RB.W * px, H = (RB.H - RB.y0) * px, S = new Sheet(W, H), g = S.g, Y = function (m) { return (RB.H - m) * px; };
    const kg = g.createLinearGradient(0, 0, 0, H); kg.addColorStop(0, '#ea8a40'); kg.addColorStop(1, '#c9521f'); g.fillStyle = kg; g.fillRect(0, 0, W, H);
    S.glass(0.24 * px, Y(2.84), W - 0.48 * px, 0.92 * px, 18); led(g, W * 0.22, Y(2.8), W * 0.56, 0.25 * px, dest, null);
    text(g, '芋煮交通', W / 2, Y(1.72), 46, '#fff6e2', 'center', '900'); 
    g.fillStyle = '#fff6e2'; rr(g, W * 0.15, Y(1.54), W * 0.7, 0.44 * px, 8); g.fill(); g.strokeStyle = CHA; g.lineWidth = 3; g.stroke();
    text(g, '右の合図は 発車の合図', W / 2, Y(1.42), 22, '#b83a1a', 'center', '900', W * 0.66); text(g, 'ゆずってくれて ありがとう', W / 2, Y(1.23), 20, CHA, 'center', '800', W * 0.66);
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(40,20,10,0.6)'; g.fillRect(W * 0.2, Y(1.0) + i * 9, W * 0.6, 4); }
    [0.09, 0.91].forEach(function (k) { [['#8a1010', 1.52], ['#a86a10', 1.32], ['#d8d8d8', 1.12]].forEach(function (q) { g.fillStyle = '#16181a'; g.beginPath(); g.arc(W * k, Y(q[1]), 16, 0, 7); g.fill(); g.fillStyle = q[0]; g.beginPath(); g.arc(W * k, Y(q[1]), 13, 0, 7); g.fill(); }); });
    g.fillStyle = '#3a2418'; g.fillRect(0, Y(0.55), W, H); g.fillStyle = '#f5f5f0'; g.fillRect(W / 2 - 34, Y(0.66), 68, 32); text(g, '山形 230', W / 2, Y(0.66) + 9, 11, '#1f5a36', 'center', '700'); text(g, 'い・112', W / 2, Y(0.66) + 22, 17, '#1f5a36', 'center', '900');
    S.dirt(Y(1.2)); return S;
  }

  // 長距離バス（12 m）
  const CB = { L: 12.0, W: 2.49, H: 3.55, y0: 0.32, px: 112, wz: [2.55, 8.9] };
  function ridge(g, X, Y, pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(X(pts[0][0]), Y(0)); pts.forEach(function (p) { g.lineTo(X(p[0]), Y(p[1])); }); g.lineTo(X(pts[pts.length - 1][0]), Y(0)); g.fill(); }
  function coachSide(left) {
    const px = CB.px, W = CB.L * px, H = (CB.H - CB.y0) * px, S = new Sheet(W, H), g = S.g, X = function (m) { return (left ? m : CB.L - m) * px; }, Y = function (m) { return (CB.H - m) * px; };
    const bg = g.createLinearGradient(X(0), 0, X(12), 0); bg.addColorStop(0, '#4e1a1e'); bg.addColorStop(0.5, '#822a1e'); bg.addColorStop(1, '#d97f35'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    ridge(g, X, Y, [[5.2, 0.9], [6.4, 1.25], [7.6, 1.55], [8.3, 1.62], [9.2, 1.45], [10.2, 1.2], [12, 1.0]], 'rgba(255,226,176,0.35)');                       // 月山（なだらか）
    ridge(g, X, Y, [[8.6, 0.8], [9.8, 1.2], [10.6, 1.78], [10.9, 1.86], [11.2, 1.72], [12, 1.25]], 'rgba(255,240,214,0.55)');                                   // 鳥海山
    g.strokeStyle = '#ffdf9a'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(0), Y(1.72)); g.bezierCurveTo(X(4), Y(1.66), X(8), Y(1.72), X(12), Y(2.0)); g.stroke();
    S.glass(Math.min(X(1.5), X(11.55)), Y(3.2), 10.05 * px, 1.22 * px, 16, 62); g.fillStyle = 'rgba(6,8,10,0.85)'; for (let m = 2.95; m < 11.3; m += 1.45) g.fillRect(X(m) - 4, Y(3.19), 8, 1.2 * px);
    if (left) door(S, X(0.36), Y(2.86), 0.92 * px, 2.42 * px, 1); else S.glass(Math.min(X(0.35), X(1.35)), Y(2.9), 1.0 * px, 0.92 * px, 12);
    text(g, '芋煮交通', X(5.6), Y(1.18), 86, '#fff8ea', 'center', '900'); text(g, 'IMONI EXPRESS', X(5.6), Y(0.72), 28, '#ffd98f', 'center', '800'); potMark(g, X(3.55), Y(1.02), 46);
    g.strokeStyle = 'rgba(30,8,6,0.4)'; g.lineWidth = 2; [3.2, 4.75, 6.3, 7.85].forEach(function (m) { g.strokeRect(Math.min(X(m), X(m + 1.45)), Y(1.55), 1.45 * px, 1.0 * px); });
    CB.wz.forEach(function (m) { arch(S, X(m), Y(0.5), 0.6 * px); }); S.dirt(Y(0.95)); return S;
  }
  function coachFront(dest) {
    const px = 150, W = CB.W * px, H = (CB.H - CB.y0) * px, S = new Sheet(W, H), g = S.g, Y = function (m) { return (CB.H - m) * px; };
    g.fillStyle = '#5a1d1e'; g.fillRect(0, 0, W, H); S.glass(0.08 * px, Y(3.46), W - 0.16 * px, 2.02 * px, 34);
    led(g, W * 0.2, Y(3.40), W * 0.6, 0.32 * px, dest, '高速');
    g.strokeStyle = '#15181a'; g.lineWidth = 5; [[0.36, 0.08], [0.70, 0.42]].forEach(function (q) { g.beginPath(); g.moveTo(W * q[0], Y(1.5)); g.lineTo(W * q[1] + 26, Y(2.0)); g.stroke(); });
    g.fillStyle = 'rgba(30,40,58,0.95)'; rr(g, W * 0.60, Y(2.2), W * 0.19, 0.56 * px, 18); g.fill(); g.fillStyle = 'rgba(214,176,146,0.9)'; g.beginPath(); g.arc(W * 0.695, Y(2.33), 17, 0, 7); g.fill(); g.fillStyle = 'rgba(24,30,44,0.95)'; g.fillRect(W * 0.695 - 19, Y(2.49), 38, 13);
    g.fillStyle = '#ffdf9a'; g.fillRect(0, Y(1.4), W, 5); potMark(g, W / 2, Y(1.12), 32);
    [0.17, 0.83].forEach(function (k) { g.fillStyle = '#1c2024'; rr(g, W * k - 52, Y(1.12), 104, 46, 22); g.fill(); g.fillStyle = '#e8eef2'; [-1, 1].forEach(function (d) { g.beginPath(); g.arc(W * k + d * 25, Y(1.12) + 23, 17, 0, 7); g.fill(); }); });
    g.fillStyle = '#26282a'; g.fillRect(W * 0.2, Y(0.74), W * 0.6, 0.18 * px); g.fillStyle = '#f5f5f0'; g.fillRect(W / 2 - 34, Y(0.62), 68, 32); text(g, '山形 200', W / 2, Y(0.62) + 9, 11, '#1f5a36', 'center', '700'); text(g, 'も・・34', W / 2, Y(0.62) + 22, 17, '#1f5a36', 'center', '900');
    return S;
  }
  function coachRear(dest) {
    const px = 150, W = CB.W * px, H = (CB.H - CB.y0) * px, S = new Sheet(W, H), g = S.g, Y = function (m) { return (CB.H - m) * px; };
    const kg = g.createLinearGradient(0, 0, 0, H); kg.addColorStop(0, '#d9803a'); kg.addColorStop(1, '#7e2a1e'); g.fillStyle = kg; g.fillRect(0, 0, W, H);
    ridge(g, function (m) { return m / 2.49 * W; }, Y, [[0, 1.5], [0.6, 1.72], [1.15, 2.2], [1.3, 2.24], [1.5, 2.1], [2.0, 1.72], [2.49, 1.55]], 'rgba(255,236,204,0.5)');
    S.glass(0.2 * px, Y(3.3), W - 0.4 * px, 0.78 * px, 22); led(g, W * 0.24, Y(3.26), W * 0.52, 0.26 * px, dest, null);
    text(g, '芋煮交通', W / 2, Y(1.72), 60, '#fff8ea', 'center', '900'); text(g, 'IMONI EXPRESS', W / 2, Y(1.38), 22, '#fff0cc', 'center', '800');
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(40,14,8,0.55)'; g.fillRect(W * 0.18, Y(1.18) + i * 9, W * 0.64, 4); }
    g.fillStyle = '#26282a'; g.fillRect(0, Y(0.62), W, H); g.fillStyle = '#f5f5f0'; g.fillRect(W / 2 - 34, Y(0.78), 68, 32); text(g, '山形 200', W / 2, Y(0.78) + 9, 11, '#1f5a36', 'center', '700'); text(g, 'も・・34', W / 2, Y(0.78) + 22, 17, '#1f5a36', 'center', '900');
    S.dirt(Y(1.3)); return S;
  }

  // ---------------------------------------------------------------- 立体
  // 側面の輪郭（前から後ろへ）に沿って絵を貼る面。上端・下端の高さで v を決める
  function strip(pts, hw, y0, y1, off, flip) {
    const pos = [], uv = [], nor = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), nz = -dy / l * (flip ? -1 : 1), ny = dz / l * (flip ? -1 : 1), va = (a[1] - y0) / (y1 - y0), vb = (b[1] - y0) / (y1 - y0), A = [a[0] + nz * off, a[1] + ny * off], B = [b[0] + nz * off, b[1] + ny * off];
      const x0 = flip ? -hw : hw, q = [[x0, A, 0, va], [-x0, A, 1, va], [-x0, B, 1, vb], [x0, B, 0, vb]];
      [0, 1, 2, 0, 2, 3].forEach(function (k) { const e = q[k]; pos.push(e[0], e[1][1], e[1][0]); uv.push(e[2], e[3]); nor.push(0, ny, nz); });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  }
  function template(kind) {
    const D = kind === 'route' ? RB : CB, L = D.L, W = D.W, H = D.H, C = new NM.Collector(), tl = new NM.Collector(), box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); }, zf = -L / 2, zr = L / 2, coach = kind === 'coach';
    const front = coach ? [[zf + 0.10, 0.36], [zf, 0.8], [zf + 0.02, 1.4], [zf + 0.22, 2.6], [zf + 0.52, 3.3]] : [[zf + 0.07, 0.34], [zf, 0.75], [zf, 1.25], [zf + 0.06, 2.3], [zf + 0.2, 2.92]];
    const rear = [[zr - 0.05, 0.36], [zr, 0.8], [zr - 0.02, 2.0], [zr - 0.14, H - 0.16]];
    const top = coach ? [[zf + 0.95, H - 0.01], [zf + 2, H], [zr - 0.45, H], [zr - 0.2, H - 0.06]] : [[zf + 0.44, H - 0.02], [zf + 1.2, H], [zr - 0.4, H], [zr - 0.18, H - 0.06]];
    C.add('body', extrudeSide(front.concat(top, rear.slice().reverse()), W * 0.996, 0.11, 4));
    const sh = H - D.y0, sp = new THREE.PlaneGeometry(L - 0.34, sh - 0.24), cy = (H + D.y0) / 2;
    // 横の絵：両端は丸みのぶんだけ内側まで
    const uvIn = function (g, u0, u1, v0, v1) { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u0 + (u1 - u0) * U.getX(i), v0 + (v1 - v0) * U.getY(i)); return g; };
    const ku = 0.17 / L, kv = 0.12 / sh;
    C.add('sideL', uvIn(sp.clone(), ku, 1 - ku, kv, 1 - kv), [-(W / 2 + 0.004), cy, 0], [0, -Math.PI / 2, 0]); C.add('sideR', uvIn(sp.clone(), ku, 1 - ku, kv, 1 - kv), [W / 2 + 0.004, cy, 0], [0, Math.PI / 2, 0]);
    C.add('front', strip(front, W / 2 - 0.09, D.y0, H, 0.105, false)); C.add('rear', strip(rear, W / 2 - 0.09, D.y0, H, 0.105, true));
    const DARK = 0x17191b, GREY = 0x6a7074, LIGHT = 0xd8d4c8;
    // 屋根の空調・通気口
    if (coach) { C.add('trim', box(1.7, 0.16, 2.4), [0, H + 0.06, 0.6], null, 0xcfc8bc); C.add('trim', box(0.7, 0.08, 0.7), [0, H + 0.03, -3], null, GREY); }
    else { C.add('trim', box(1.7, 0.24, 2.1), [0, H + 0.1, -1.2], null, 0xe6dcc2); for (let i = 0; i < 5; i++) C.add('trim', box(1.5, 0.02, 0.2), [0, H + 0.225, -1.9 + i * 0.36], null, GREY); C.add('trim', box(0.7, 0.08, 0.7), [0, H + 0.03, 1.9], null, GREY); }
    // 下回り
    C.add('trim', box(W * 0.8, 0.22, L - 0.8), [0, 0.42, 0], null, DARK);
    // ミラー：前の上から腕が出る
    const my = coach ? 2.75 : 2.35, mz = zf + (coach ? 0.1 : -0.02);
    [-1, 1].forEach(function (sd) {
      C.add('trim', box(0.05, 0.05, 0.42), [sd * (W / 2 - 0.02), my + 0.28, mz - 0.2], [0, sd * 0.35, 0], DARK); C.add('trim', box(0.2, 0.42, 0.1), [sd * (W / 2 + 0.1), my + 0.05, mz - 0.36], null, DARK);
      C.add('head', box(0.44, 0.13, 0.03), [sd * W * 0.335, coach ? 0.96 : 0.8, zf - 0.115]);
      tl.add('blink', box(0.08, 0.14, 0.05), [sd * (W / 2 - 0.06), coach ? 0.98 : 0.8, zf - 0.07]); tl.add('blink', box(0.03, 0.09, 0.14), [sd * (W / 2 + 0.012), 1.12, zf + 1.62]);
      tl.add('blink', new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12), [sd * W * 0.41, 1.32, zr + 0.115], [Math.PI / 2, 0, 0]);
      tl.add('tail', new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12), [sd * W * 0.41, 1.52, zr + 0.112], [Math.PI / 2, 0, 0]); tl.add('tail', box(0.5, 0.05, 0.03), [sd * 0.4, H - (coach ? 0.2 : 0.17), zr - 0.02]);
      NMwheels(C, sd, D, coach);
    });
    const geo = C.build(); Object.assign(geo, tl.build());
    return { geo: geo, blink: [geo.blink, NM.halfGeo(geo.blink, -1), NM.halfGeo(geo.blink, 1)] };
  }
  function NMwheels(C, sd, D, coach) {
    const r = 0.46; NM.addWheel(C, sd * (D.W / 2 - 0.115), r, -D.L / 2 + D.wz[0], r, 0.27, false); NM.addWheel(C, sd * (D.W / 2 - 0.115), r, -D.L / 2 + D.wz[1], r, 0.27, true);
    if (coach) NM.addWheel(C, sd * (D.W / 2 - 0.115), r, -D.L / 2 + D.wz[1] + 1.18, r, 0.27, false);
  }

  const TPL = {}, SKIN = {};
  const DEST = { 'route1': '寒河江', 'route-1': '山形駅', 'coach1': '鶴岡・酒田', 'coach-1': '山形' };
  function skin(kind, dir) {
    const k = kind + dir; if (SKIN[k]) return SKIN[k];
    const d = DEST[k], o = kind === 'route' ? { sideL: routeSide(true, d), sideR: routeSide(false, d), front: routeFront(d), rear: routeRear(d) } : { sideL: coachSide(true), sideR: coachSide(false), front: coachFront(d), rear: coachRear(d) };
    const out = {}; Object.keys(o).forEach(function (q) { out[q] = o[q].mat(); });
    out.body = new THREE.MeshStandardMaterial({ color: kind === 'route' ? 0xe9d9b4 : 0x4e1a1c, roughness: 0.36, metalness: 0.14 }); out.body.envMapIntensity = 0.95;
    return (SKIN[k] = out);
  }
  function build(n, mats) {
    const sh = NM.shared(mats), T = TPL[n.bus] || (TPL[n.bus] = template(n.bus)), K = skin(n.bus, n.dir), g = new THREE.Group(); let blinkMesh = null;
    const tail = new THREE.MeshStandardMaterial({ color: 0x4a0b0b, emissive: 0xff0000, emissiveIntensity: 0.05, roughness: 0.4 }); tail.toneMapped = false;
    const blink = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xffa020, emissiveIntensity: 0 });
    const MAT = { body: K.body, sideL: K.sideL, sideR: K.sideR, front: K.front, rear: K.rear, trim: sh.trim, wheel: sh.wheel, head: sh.head, tail: tail, blink: blink };
    Object.keys(T.geo).forEach(function (k) { const m = new THREE.Mesh(T.geo[k], MAT[k]); m.userData.sharedGeo = true; if (k === 'tail' || k === 'blink') m.userData.ownMat = true; if (k === 'blink') blinkMesh = m; if (k === 'body') m.castShadow = true; g.add(m); });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(n.wid * 1.45, n.len * 1.12), sh.blob); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    g.userData.parts = { paint: K.body, tail: tail, stop: null, blink: blink, blinkMesh: blinkMesh, blinkGeo: T.blink, wheels: [] };
    return g;
  }

  // ---------------------------------------------------------------- バス停（山形市内）
  const STOPS = R13.bus.STOPS; let SA = null;
  function stopAssets() {
    if (SA) return SA;
    const n = STOPS.length, c = cv(n * 256, 512), g = c.getContext('2d');
    STOPS.forEach(function (q, i) {
      const x = i * 256;
      // 丸い標識（上 256）、停留所の名前（96）、時刻表（160）
      g.fillStyle = '#fbf6e6'; g.fillRect(x, 0, 256, 512); g.fillStyle = KAKI; g.beginPath(); g.arc(x + 128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(x + 128, 128, 108, 0, 7); g.fill();
      g.fillStyle = KAKI; g.fillRect(x + 22, 96, 212, 64); text(g, 'バスのりば', x + 128, 130, 38, '#fff', 'center', '900', 200); potMark(g, x + 128, 58, 28); text(g, '芋煮交通', x + 128, 194, 30, CHA, 'center', '900', 150);
      g.fillStyle = KAKI; g.fillRect(x, 256, 256, 96); text(g, q.name, x + 128, 306, 64, '#fff', 'center', '900', 232);
      g.fillStyle = '#ffffff'; g.fillRect(x + 4, 356, 248, 152); g.fillStyle = CHA; g.fillRect(x + 4, 356, 248, 24); text(g, q.side < 0 ? '寒河江方面' : '山形駅方面', x + 128, 369, 18, '#fff', 'center', '800');
      g.strokeStyle = '#b8a88c'; g.lineWidth = 1; for (let r = 0; r < 9; r++) { const y = 392 + r * 13; g.beginPath(); g.moveTo(x + 10, y + 6); g.lineTo(x + 246, y + 6); g.stroke(); text(g, String(6 + r * 2), x + 24, y, 11, '#333', 'center', '800'); for (let m = 0; m < 3; m++) if ((r * 7 + m * 5 + i) % 4) text(g, String((r * 13 + m * 21 + i * 7) % 6) + '' + ((r + m * 3) % 10), x + 70 + m * 58, y, 11, '#444', 'center', '600'); }
    });
    // 屋根のある停留所のポスターと、路面の「バス停」
    const pc = cv(256, 384), pg = pc.getContext('2d'), sk = pg.createLinearGradient(0, 0, 0, 384); sk.addColorStop(0, '#f6d9a0'); sk.addColorStop(1, '#e08a40'); pg.fillStyle = sk; pg.fillRect(0, 0, 256, 384);
    potMark(pg, 128, 150, 84); text(pg, '秋は 芋煮。', 128, 274, 40, '#5a2414', 'center', '900', 230); text(pg, '芋煮交通で 河原へ', 128, 322, 24, '#fff8ea', 'center', '800', 230); pg.strokeStyle = '#fff'; pg.lineWidth = 8; pg.strokeRect(6, 6, 244, 372);
    const rc = cv(128, 512), rg = rc.getContext('2d'); rg.clearRect(0, 0, 128, 512); rg.strokeStyle = 'rgba(245,245,240,0.95)'; rg.lineWidth = 7; rg.setLineDash([26, 16]); rg.strokeRect(5, 5, 118, 502); rg.setLineDash([]);
    rg.save(); rg.translate(64, 250); rg.scale(1, 2.6); text(rg, 'バス停', 0, 0, 34, 'rgba(248,248,244,0.96)', 'center', '900', 104); rg.restore();
    SA = { sign: new THREE.MeshStandardMaterial({ map: tx(c, true), roughness: 0.55, side: THREE.DoubleSide, alphaTest: 0.5 }), poster: new THREE.MeshStandardMaterial({ map: tx(pc, true), roughness: 0.3, emissive: 0xffffff, emissiveMap: tx(pc, true), emissiveIntensity: 0.12 }),
      mark: new THREE.MeshStandardMaterial({ map: tx(rc, true), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, depthWrite: false }),
      glass: new THREE.MeshStandardMaterial({ color: 0xbcd4dc, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }) };
    return SA;
  }
  function uvPlane(w, h, u0, v0, u1, v1) { const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u0 + (u1 - u0) * U.getX(i), v0 + (v1 - v0) * U.getY(i)); return g; }
  function stop(self, group, q, i) {
    const A = stopAssets(), C = new NM.Collector(), sd = q.side, p = RT.pointAt(q.s, 0, {}), e = RT.edgeW(q.s, sd) + RT.SHOULDER, y0 = R13.Renderer.groundY(q.s, sd * (e + 1)) - p.y, box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); }, n = STOPS.length;
    const X = function (o) { return sd * (e + o); }, Z = function (d) { return -sd * d; };        // d：バスの前の端から後ろへ何 m
    const DARK = 0x33373a, WOOD = 0x9a7248;
    // 標識柱：運転席から見える向き
    const px = X(0.55), pz = Z(0.35);
    C.add('trim', new THREE.CylinderGeometry(0.035, 0.035, 2.75, 8), [px, y0 + 1.37, pz], null, 0xc9ccd0); C.add('trim', new THREE.CylinderGeometry(0.24, 0.28, 0.1, 14), [px, y0 + 0.05, pz], null, DARK);
    const disc = new THREE.CircleGeometry(0.29, 26), DU = disc.attributes.uv; for (let k = 0; k < DU.count; k++) DU.setXY(k, (i + DU.getX(k)) / n, 0.5 + DU.getY(k) * 0.5);
    [0, Math.PI].forEach(function (ry) {
      C.add('sign', disc, [px, y0 + 2.5, pz + (ry ? -0.045 : 0.045)], [0, ry, 0]); C.add('sign', uvPlane(0.52, 0.2, i / n, 0.3125, (i + 1) / n, 0.5), [px, y0 + 2.06, pz + (ry ? -0.045 : 0.045)], [0, ry, 0]);
      C.add('sign', uvPlane(0.44, 0.62, i / n, 0, (i + 1) / n, 0.3105), [px, y0 + 1.5, pz + (ry ? -0.045 : 0.045)], [0, ry, 0]);
    });
    C.add('trim', box(0.56, 0.86, 0.05), [px, y0 + 1.72, pz], null, 0x6a4030);
    if (q.shelter) {
      const L = 5.0, zc = Z(6.6), xb = X(3.0);                                                        // 上屋：車道から離して、うしろに柱
      C.add('trim', box(1.9, 0.09, L + 0.5), [X(2.2), y0 + 2.62, zc], [0, 0, sd * 0.05], 0x4a5054); C.add('trim', box(1.94, 0.12, L + 0.54), [X(2.2), y0 + 2.53, zc], [0, 0, sd * 0.05], 0xd8622a);
      [-1, 0, 1].forEach(function (k) { C.add('trim', box(0.09, 2.55, 0.09), [xb, y0 + 1.27, zc + k * (L / 2 - 0.1)], null, DARK); });
      C.add('glass', box(0.02, 1.75, L - 0.3), [xb, y0 + 1.35, zc]); C.add('trim', box(0.06, 0.06, L), [xb, y0 + 0.45, zc], null, DARK); C.add('trim', box(0.06, 0.06, L), [xb, y0 + 2.25, zc], null, DARK);
      [0.0, 0.16, 0.32].forEach(function (o) { C.add('trim', box(0.13, 0.05, 3.2), [xb - sd * (0.3 + o), y0 + 0.46, zc], null, WOOD); }); [-1.2, 1.2].forEach(function (k) { C.add('trim', box(0.42, 0.44, 0.07), [xb - sd * 0.45, y0 + 0.22, zc + k], null, DARK); });
      const pe = zc - sd * (L / 2 + 0.02);                                                       // 手前の端のポスター
      C.add('trim', box(1.18, 1.86, 0.1), [X(2.35), y0 + 1.3, pe], null, DARK);
      [0, Math.PI].forEach(function (ry) { C.add('poster', new THREE.PlaneGeometry(1.06, 1.72), [X(2.35), y0 + 1.3, pe + (ry ? -0.056 : 0.056)], [0, ry, 0]); });
    }
    const road = new THREE.PlaneGeometry(1.9, 9.6); road.rotateX(-Math.PI / 2); if (sd > 0) road.rotateY(Math.PI); C.add('mark', road, [sd * (RT.edgeW(q.s, sd) + 1.24), 0.012, Z(4.7)]);
    const geo = C.build(), g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = -p.h;
    const MAT = { trim: NM.shared(self.mats).trim, sign: A.sign, poster: A.poster, mark: A.mark, glass: A.glass };
    Object.keys(geo).forEach(function (k) { const m = new THREE.Mesh(geo[k], MAT[k]); m.castShadow = k === 'trim' || k === 'sign'; m.receiveShadow = k === 'mark'; g.add(m); });
    group.add(g);
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const group = origChunk.call(this, k);
    try { for (let i = 0; i < STOPS.length; i++) if (Math.floor(STOPS[i].s / 100) === k) stop(this, group, STOPS[i], i); } catch (e) { if (G.console) console.error(e); }
    return group;
  };
  R13.busView = { build: build, prepare: function (mats) { NM.shared(mats); ['route', 'coach'].forEach(function (k) { TPL[k] = TPL[k] || template(k); [1, -1].forEach(function (d) { skin(k, d); }); }); } };
})(typeof window !== 'undefined' ? window : globalThis);
