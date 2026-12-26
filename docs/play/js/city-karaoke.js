/* city-karaoke.js — 「カラオケ こまいぬ」の入ったマンション（架空の店）。
   七日町通りをはさんで、芋煮銀行 本店の向かい（交差点を越えた左の角）に建つ。
   ・角を切り落とした2階建ての店舗棟：角は吹き抜けの大きなガラス（狛犬の線画）、通り沿いは2階の連続窓と小さな店
   ・屋上の縁を3面で回る看板、入口わきの「あ・うん」の狛犬の像、文字の流れる電光板
   ・奥に、バルコニーのならぶ10階建ての住戸と階段塔
   店の名前・看板・狛犬の絵は、このゲームのためのオリジナル。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route; if (!R13 || !R13.hero || !R13.hero.util || !THREE) return;
  const U = R13.hero.util, canvas = U.canvas, tex = U.tex, vgrad = U.vgrad, weather = U.weather, pane = U.pane, rng = U.rng, JP = U.JP;
  const POD = 10.2, CH = 7, SIDE = 16, MAIN = 14, FAS = '#b89181';      // 低層棟の高さ、角の切り落とし、角の絵の横の道側と通り側の長さ、上の帯の色

  // ================================================================ 狛犬の絵（中心 x, y、頭の半径 k）
  // o.line：白い線だけ（ガラスに描く絵）。o.un：口を閉じた「うん」。o.mic：マイクを持つ
  function komainu(g, x, y, k, o) {
    o = o || {}; const L = !!o.line, C = { mane: '#1f7f86', mane2: '#3aa6a8', face: '#fff6e4', ink: '#1d2530', red: '#d8372c', pink: '#f6a08c', gold: '#f2b51d' };
    g.save(); g.translate(x, y); g.scale(k * (o.flip ? -1 : 1), k); g.lineJoin = g.lineCap = 'round'; const lw = L ? 0.055 : 0.05;
    const path = function (fn, fill, w) { g.beginPath(); fn(); if (!L && fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = L ? '#ffffff' : C.ink; g.lineWidth = w || lw; g.stroke(); };
    const curl = function (cx, cy, r, a0, dir) { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + dir * t * 8.2, q = r * (0.86 - t * 0.72); if (i) g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); else g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.strokeStyle = L ? '#ffffff' : '#e8fbf4'; g.lineWidth = L ? 0.045 : 0.05; g.stroke(); };
    // 体としっぽ（座った姿）
    if (o.body) {
      path(function () { g.moveTo(0.92, 1.9); g.bezierCurveTo(1.75, 1.75, 1.35, 1.0, 1.72, 0.62); g.bezierCurveTo(2.15, 1.2, 2.05, 2.2, 1.05, 2.5); g.closePath(); }, C.mane); curl(1.5, 1.55, 0.36, 2.4, 1);
      path(function () { g.moveTo(-0.72, 0.8); g.bezierCurveTo(-1.0, 1.7, -0.95, 2.4, -0.98, 2.92); g.lineTo(1.12, 2.92); g.bezierCurveTo(1.3, 2.2, 1.1, 1.3, 0.72, 0.8); g.closePath(); }, C.face);
      [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 0.20, 1.5); g.bezierCurveTo(s * 0.18, 2.1, s * 0.16, 2.5, s * 0.14, 2.72); g.bezierCurveTo(s * 0.12, 3.0, s * 0.84, 3.0, s * 0.84, 2.74); g.bezierCurveTo(s * 0.76, 2.3, s * 0.74, 1.9, s * 0.76, 1.4); }, C.face); [0.34, 0.52].forEach(function (q) { path(function () { g.moveTo(s * q, 2.78); g.lineTo(s * q, 2.92); }); }); });
      if (!L) path(function () { g.moveTo(-0.7, 0.95); g.quadraticCurveTo(0, 1.55, 0.7, 0.95); g.lineTo(0.66, 1.2); g.quadraticCurveTo(0, 1.8, -0.66, 1.2); g.closePath(); }, C.red); else path(function () { g.moveTo(-0.66, 1.15); g.quadraticCurveTo(0, 1.7, 0.66, 1.15); });
      path(function () { g.arc(0, 1.52, 0.17, 0, 6.29); }, C.gold);
    }
    // 耳
    [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 0.52, -0.86); g.bezierCurveTo(s * 0.74, -1.14, s * 1.10, -1.26, s * 1.44, -1.20); g.bezierCurveTo(s * 1.30, -1.02, s * 1.34, -0.78, s * 1.22, -0.58); g.bezierCurveTo(s * 1.12, -0.42, s * 1.0, -0.34, s * 0.90, -0.30); g.closePath(); }, C.mane2); });
    // たてがみの渦
    const N = 11; for (let i = 0; i < N; i++) { const a = Math.PI * (0.02 + i / (N - 1) * 0.96) + Math.PI, cx = Math.cos(a) * 0.98, cy = Math.sin(a) * 0.80 + 0.10; path(function () { g.arc(cx, cy, 0.29, 0, 6.29); }, i % 2 ? C.mane2 : C.mane); curl(cx, cy, 0.25, a, i % 2 ? 1 : -1); }
    [-1, 1].forEach(function (s) { [[0.98, 0.42, 0.28], [0.78, 0.80, 0.27]].forEach(function (q, i) { path(function () { g.arc(s * q[0], q[1], q[2], 0, 6.29); }, i ? C.mane : C.mane2); curl(s * q[0], q[1], q[2] * 0.86, s > 0 ? 0 : 3.1, s); }); });
    // 顔
    path(function () { g.moveTo(-0.80, -0.12); g.bezierCurveTo(-0.82, -0.62, -0.42, -0.80, 0, -0.80); g.bezierCurveTo(0.42, -0.80, 0.82, -0.62, 0.80, -0.12); g.bezierCurveTo(0.86, 0.42, 0.62, 0.92, 0, 0.92); g.bezierCurveTo(-0.62, 0.92, -0.86, 0.42, -0.80, -0.12); g.closePath(); }, C.face);
    // 炎のまゆ
    [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 0.14, -0.34); g.bezierCurveTo(s * 0.26, -0.62, s * 0.56, -0.64, s * 0.76, -0.50); g.bezierCurveTo(s * 0.60, -0.46, s * 0.58, -0.38, s * 0.66, -0.30); g.bezierCurveTo(s * 0.44, -0.38, s * 0.30, -0.34, s * 0.14, -0.34); }, C.mane); });
    // 目
    if (o.wink) { path(function () { g.arc(-0.36, -0.02, 0.15, Math.PI * 1.1, Math.PI * 1.9); }, null, 0.075); } [-1, 1].forEach(function (s) { if (o.wink && s < 0) return; g.beginPath(); g.ellipse(s * 0.36, -0.06, 0.125, 0.16, 0, 0, 6.29); g.fillStyle = L ? '#ffffff' : C.ink; g.fill(); if (!L) { g.beginPath(); g.arc(s * 0.36 + 0.04, -0.12, 0.05, 0, 6.29); g.fillStyle = '#fff'; g.fill(); } });
    if (!L) [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(s * 0.60, 0.20, 0.13, 0.09, 0, 0, 6.29); g.fillStyle = C.pink; g.fill(); });
    // 鼻
    path(function () { g.moveTo(-0.19, 0.12); g.bezierCurveTo(-0.24, -0.02, 0.24, -0.02, 0.19, 0.12); g.bezierCurveTo(0.16, 0.26, -0.16, 0.26, -0.19, 0.12); }, L ? null : C.ink);
    // 口
    if (o.un) { path(function () { g.moveTo(-0.46, 0.44); g.quadraticCurveTo(-0.23, 0.60, 0, 0.40); g.quadraticCurveTo(0.23, 0.60, 0.46, 0.44); }, null, 0.06); [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 0.32, 0.52); g.lineTo(s * 0.27, 0.40); g.lineTo(s * 0.21, 0.52); }, '#ffffff', 0.035); }); }
    else {
      path(function () { g.moveTo(-0.46, 0.34); g.quadraticCurveTo(0, 0.26, 0.46, 0.34); g.bezierCurveTo(0.46, 0.86, -0.46, 0.86, -0.46, 0.34); g.closePath(); }, '#8a1d1a'); if (!L) { g.beginPath(); g.ellipse(0, 0.68, 0.22, 0.10, 0, 0, 6.29); g.fillStyle = '#f07a6a'; g.fill(); }
      [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 0.36, 0.32); g.lineTo(s * 0.28, 0.48); g.lineTo(s * 0.20, 0.31); }, '#ffffff', 0.035); });
    }
    // マイク
    if (o.mic) { g.save(); g.translate(-0.92, 0.98); g.rotate(-0.55); path(function () { g.rect(-0.09, 0, 0.18, 0.62); }, '#2a3038'); path(function () { g.arc(0, -0.10, 0.21, 0, 6.29); }, '#c9d0d6'); if (!L) { g.strokeStyle = 'rgba(40,48,56,0.55)'; g.lineWidth = 0.02; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-0.19, -0.10 + i * 0.07); g.lineTo(0.19, -0.10 + i * 0.07); g.moveTo(i * 0.07, -0.29); g.lineTo(i * 0.07, 0.09); g.stroke(); } } g.restore(); path(function () { g.arc(-0.80, 1.22, 0.24, 0, 6.29); }, C.face); }
    g.restore();
  }
  function note(g, x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.14; g.beginPath(); g.ellipse(-0.3, 0.62, 0.26, 0.19, -0.35, 0, 6.29); g.fill(); g.beginPath(); g.ellipse(0.5, 0.46, 0.26, 0.19, -0.35, 0, 6.29); g.fill(); g.beginPath(); g.moveTo(-0.08, 0.58); g.lineTo(-0.08, -0.62); g.lineTo(0.72, -0.80); g.lineTo(0.72, 0.42); g.stroke(); g.lineWidth = 0.26; g.beginPath(); g.moveTo(-0.08, -0.54); g.lineTo(0.72, -0.72); g.stroke(); g.restore(); }
  // 雲の渦（社寺の絵の雲）
  function cloud(g, x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = col; g.lineWidth = 0.09; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, a = 3.3 + t * 8, r = 0.62 * (1 - t * 0.85); if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.beginPath(); g.moveTo(-0.6, 0.1); g.bezierCurveTo(-1.0, 0.5, -1.6, 0.1, -2.1, 0.45); g.moveTo(0.1, 0.62); g.bezierCurveTo(-0.5, 0.95, -1.1, 0.6, -1.7, 0.85); g.stroke(); g.restore(); }
  // 看板の文字：1字ずつ少し弾ませる
  function bounce(g, str, cx, cy, size, gap, fill, line, lw, shade) {
    g.save(); g.font = '900 ' + size + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const n = str.length, w = size * gap, tilt = [-0.07, 0.05, -0.04, 0.08, -0.05, 0.04], up = [0, -0.07, 0.04, -0.04, 0.03, -0.06];
    [0, 1, 2].forEach(function (pass) { for (let i = 0; i < n; i++) { g.save(); g.translate(cx + (i - (n - 1) / 2) * w, cy + up[i % 6] * size); g.rotate(tilt[i % 6]); if (pass === 0 && shade) { g.fillStyle = shade; g.strokeStyle = shade; g.lineWidth = lw; g.strokeText(str[i], size * 0.045, size * 0.055); } else if (pass === 1) { g.strokeStyle = line; g.lineWidth = lw; g.strokeText(str[i], 0, 0); } else if (pass === 2) { g.fillStyle = fill; g.fillText(str[i], 0, 0); } g.restore(); } }); g.restore();
  }

  // ================================================================ 屋上の看板（3面。南 9 m・角 9.9 m・七日町通り側 9 m × 高さ 4.7 m）
  const SW = [9, 9.9, 9], SL = SW[0] + SW[1] + SW[2], SH = 4.7;
  function boardTex() {
    const W = 2048, H = 344, c = canvas(W, H), g = c.getContext('2d'), m = W / SL, X1 = SW[0] * m, X2 = (SW[0] + SW[1]) * m;
    g.fillStyle = '#ffd21f'; g.fillRect(0, 0, W, H);
    // 地：黄色に、うすい雲と放射
    g.save(); g.globalAlpha = 0.5; [[0, X1], [X1, X2]].forEach(function (q) { g.save(); g.beginPath(); g.rect(q[0], 0, q[1] - q[0], H); g.clip(); const cx = (q[0] + q[1]) / 2; g.fillStyle = '#ffe36a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(cx, H * 0.55); g.lineTo(cx + Math.cos(a) * 700, H * 0.55 + Math.sin(a) * 700); g.lineTo(cx + Math.cos(a + 0.26) * 700, H * 0.55 + Math.sin(a + 0.26) * 700); g.fill(); } g.restore(); }); g.restore();
    // 南面：走ってくる車から正面に見える。店の名前を大きく
    bounce(g, 'カラオケ', X1 * 0.5, 66, 92, 1.10, '#20408c', '#ffffff', 16, null); note(g, 62, 62, 40, '#d8372c'); note(g, X1 - 62, 62, 40, '#d8372c'); bounce(g, 'こまいぬ', X1 * 0.5, 214, 168, 0.93, '#d8281e', '#ffffff', 30, '#8f1712');
    // 角：狛犬2頭と店の名前
    { const cx = (X1 + X2) / 2, w = X2 - X1; komainu(g, X1 + 112, 172, 76, { mic: true }); komainu(g, X2 - 112, 172, 76, { un: true, flip: true }); g.fillStyle = '#20408c'; g.beginPath(); const rx = cx - 150, ry = 12, rw = 300, rh = 60, r = 30; g.moveTo(rx + r, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, r); g.arcTo(rx + rw, ry + rh, rx, ry + rh, r); g.arcTo(rx, ry + rh, rx, ry, r); g.arcTo(rx, ry, rx + rw, ry, r); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 52px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('カラオケ', cx, ry + rh / 2 + 3); void w;
      bounce(g, 'こま', cx, 150, 112, 1.04, '#d8281e', '#ffffff', 22, '#8f1712'); bounce(g, 'いぬ', cx, 270, 112, 1.04, '#d8281e', '#ffffff', 24, '#8f1712'); }
    // 通り側：赤い面に、ご当地ソング
    g.fillStyle = '#cf2a20'; g.fillRect(X2, 0, W - X2, H); g.save(); g.beginPath(); g.rect(X2, 0, W - X2, H); g.clip(); [[X2 + 70, 296, 46], [W - 60, 60, 44], [X2 + 300, 320, 40]].forEach(function (q) { cloud(g, q[0], q[1], q[2], 'rgba(255,214,120,0.55)'); }); g.restore();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const cx3 = (X2 + W) / 2; g.font = '900 78px ' + JP; g.fillText('山形ご当地', cx3, 84); g.fillStyle = '#ffd94a'; g.font = '900 104px ' + JP; g.fillText('ソング', cx3, 186); g.fillStyle = '#ffffff'; g.font = '800 56px ' + JP; g.fillText('あ から うん まで', cx3, 284);
    // 面の境目
    g.fillStyle = 'rgba(0,0,0,0.25)'; [X1, X2].forEach(function (x) { g.fillRect(x - 3, 0, 6, H); }); return tex(c, true, false);
  }

  // ================================================================ 角の店（横 39.9 m × 高さ 10.2 m）：0〜16 m 横の道側、〜25.9 m 角、〜39.9 m 七日町通り側
  function cornerTex(mode) {
    const lit = mode === 'lit', m = lit ? 25.6 : 51.2, W = lit ? 1024 : 2048, H = lit ? 256 : 512, c = canvas(W, H), g = c.getContext('2d'), r = rng(77), Y = function (v) { return H - v * H / POD; }, X = function (v) { return v * W / 39.9; }, rect = function (x, y0, w, h, col) { g.fillStyle = col; g.fillRect(X(x), Y(y0 + h), X(w), h * H / POD + 0.5); };
    const C0 = SIDE, C1 = SIDE + CH * Math.SQRT2;
    g.fillStyle = lit ? '#000' : '#ab8c7d'; g.fillRect(0, 0, W, H);
    // 吹き抜けのガラス：奥はうす暗い受付とソファ、上のほうに空の映り込み
    const G0 = 5.0, G1 = C1 + 1.6;
    if (lit) { g.fillStyle = vgrad(g, Y(7.2), Y(0.4), [[0, '#5a3a6a'], [0.5, '#c07a4a'], [1, '#ffe0a0']]); g.fillRect(X(G0), Y(7.2), X(G1 - G0), (7.2 - 1.95) * H / POD); }
    else { g.fillStyle = vgrad(g, Y(7.2), Y(0.4), [[0, '#6a7780'], [0.28, '#3d474e'], [0.62, '#2a2f34'], [1, '#3b332c']]); g.fillRect(X(G0), Y(7.2), X(G1 - G0), 7.0 * H / POD); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,214,140,' + (0.25 + r() * 0.3) + ')'; g.beginPath(); g.arc(X(G0 + 1 + r() * (G1 - G0 - 2)), Y(3.2 + r() * 2.6), 5 + r() * 4, 0, 6.3); g.fill(); } g.fillStyle = 'rgba(190,210,222,0.16)'; for (let i = 0; i < 5; i++) { const x = X(G0 + 1 + i * 4.4); g.beginPath(); g.moveTo(x + 60, Y(7.2)); g.lineTo(x + 130, Y(7.2)); g.lineTo(x + 20, Y(1.9)); g.lineTo(x - 50, Y(1.9)); g.fill(); } }
    // ガラスに描いた白い線画
    if (!lit) { g.save(); g.beginPath(); g.rect(X(G0), Y(7.1), X(G1 - G0), 5.1 * H / POD); g.clip(); komainu(g, X(8.0), Y(5.45), 52, { line: true, body: true }); komainu(g, X(C0 + 3.0), Y(5.45), 54, { line: true, body: true, mic: true }); komainu(g, X(C0 + 7.3), Y(5.45), 54, { line: true, body: true, un: true, flip: true });
      [[11.2, 5.9, 26], [12.4, 4.0, 22], [C0 + 5.1, 6.3, 24], [C0 + 5.2, 3.6, 20], [C1 + 0.9, 5.6, 18]].forEach(function (q) { note(g, X(q[0]), Y(q[1]), q[2], '#ffffff'); }); [[13.6, 5.9, 24], [10.6, 2.8, 20], [C0 + 0.9, 6.5, 20]].forEach(function (q) { cloud(g, X(q[0]), Y(q[1]), q[2], '#ffffff'); }); g.restore(); }
    // 窓の下の帯：黄色と紺、青海波の模様
    if (!lit) { rect(G0, 0.35, G1 - G0, 0.95, '#25407f'); g.save(); g.beginPath(); g.rect(X(G0), Y(1.3), X(G1 - G0), 0.95 * H / POD); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; for (let j = 0; j < 4; j++) for (let i = 0; i < 80; i++) [17, 11, 5].forEach(function (q) { g.beginPath(); g.arc(X(G0) + i * 34 + (j % 2) * 17, Y(1.3) + 12 + j * 14, q, Math.PI, 0); g.stroke(); }); g.restore(); rect(G0, 1.3, G1 - G0, 0.65, '#ffd21f'); rect(G0, 1.27, G1 - G0, 0.06, '#d8281e'); }
    // 黒い枠
    const fr = lit ? '#000' : '#1d2023'; for (let x = G0; x <= G1 + 0.01; x += (G1 - G0) / 15) rect(x - 0.05, 0.35, 0.10, 6.9, fr); [1.95, 5.25, 7.15].forEach(function (y) { rect(G0, y - 0.05, G1 - G0, 0.12, fr); }); [C0, C1].forEach(function (x) { rect(x - 0.32, 0, 0.64, 7.3, lit ? '#000' : '#b4978a'); if (!lit) rect(x + 0.26, 0, 0.06, 7.3, 'rgba(0,0,0,0.3)'); });
    // 横の道側の奥：住戸の駐輪場と通用口、2階の窓
    if (!lit) { rect(0, 0, G0, 7.3, '#b89a8d'); rect(0.5, 0.2, 2.2, 2.6, '#3a3f43'); for (let i = 0; i < 9; i++) rect(0.6 + i * 0.24, 0.2, 0.05, 2.5, '#7a8085'); rect(3.2, 0.1, 1.1, 2.3, '#8a9296'); rect(3.28, 0.2, 0.94, 1.0, '#a8b0b4'); pane(g, X(0.6), Y(6.8), X(1.8), 1.5 * H / POD, r, false); pane(g, X(2.7), Y(6.8), X(1.8), 1.5 * H / POD, r, false); } else { rect(0.6, 5.3, 1.8, 1.5, '#ffe2a8'); }
    // 七日町通り側：入口（自動ドア）と小さい看板、奥は証明写真機と店の窓
    const E = C1 + 2.0; if (!lit) { rect(E, 0, 39.9 - E, 7.3, '#b4978a'); rect(E + 0.2, 0.05, 3.6, 3.0, '#22262a'); g.fillStyle = vgrad(g, Y(3.0), Y(0.1), [[0, '#7a6a52'], [1, '#c79a5e']]); g.fillRect(X(E + 0.35), Y(2.9), X(3.3), 2.8 * H / POD); rect(E + 1.95, 0.1, 0.09, 2.8, '#dfe4e6'); rect(E + 0.35, 1.2, 3.3, 0.05, '#dfe4e6'); }
    else { rect(E + 0.35, 0.1, 3.3, 2.8, '#ffe8b8'); }
    { const x = X(E + 0.1), y = Y(4.35), w = X(4.6), h = 1.0 * H / POD; g.fillStyle = '#d8281e'; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; g.fillRect(x + w * 0.30, y + h * 0.09, w * 0.68, h * 0.82); g.fillStyle = '#ffffff'; g.font = '900 ' + (h * 0.36) + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('カラオケ', x + w * 0.15, y + h * 0.52, w * 0.27); g.fillStyle = '#d8281e'; g.font = '900 ' + (h * 0.72) + 'px ' + JP; g.fillText('こまいぬ', x + w * 0.64, y + h * 0.55, w * 0.62); }
    // 2階の窓と、となりの店（クリーニング）
    const F0 = E + 5.2, F1 = 39.7; if (!lit) { rect(F0, 4.95, F1 - F0, 2.1, '#2a2f33'); for (let x = F0 + 0.1; x < F1 - 0.6; x += 1.72) pane(g, X(x), Y(6.95), X(1.6), 1.9 * H / POD, r, false); rect(F0, 3.7, F1 - F0, 1.2, '#e9e2d2'); rect(F0 + 0.2, 0.1, F1 - F0 - 0.4, 2.9, '#20262b'); g.fillStyle = vgrad(g, Y(2.9), Y(0.2), [[0, '#e8dfc8'], [1, '#a89a80']]); g.fillRect(X(F0 + 0.35), Y(2.85), X(F1 - F0 - 0.7), 2.6 * H / POD); for (let i = 0; i < 12; i++) rect(F0 + 0.6 + i * 0.42, 1.2, 0.30, 1.3, ['#f4f6f8', '#8aa4c8', '#e8c8c0', '#d8dce0', '#4a5a78'][i % 5]); rect(F0 + 0.35, 0.15, F1 - F0 - 0.7, 0.95, '#d8cdb8'); }
    else { rect(F0 + 0.35, 1.1, F1 - F0 - 0.7, 1.7, '#fff0cc'); for (let x = F0 + 0.1; x < F1 - 0.6; x += 1.72) if (r() > 0.4) rect(x, 5.1, 1.6, 1.8, '#ffe6b0'); }
    { const x = X(F0 + 0.15), y = Y(3.68), w = X(F1 - F0 - 0.3), h = 0.72 * H / POD; g.fillStyle = '#eaf4f8'; g.fillRect(x, y, w, h); g.fillStyle = '#1a7f9c'; g.fillRect(x, y + h * 0.86, w, h * 0.14); g.fillStyle = '#1a5f86'; g.font = '800 ' + (h * 0.62) + 'px ' + JP; g.textAlign = 'center'; g.fillText('クリーニング しらゆき', x + w / 2, y + h * 0.48, w * 0.92); }
    // 上の帯（桃色がかった壁）と影
    if (!lit) { rect(0, 7.3, 39.9, 0.72, '#4a4140'); rect(0, 7.95, 39.9, POD - 7.95, FAS); for (let x = 0; x < 39.9; x += 2.4) rect(x, 7.95, 0.05, POD, 'rgba(0,0,0,0.13)'); g.fillStyle = vgrad(g, Y(8.6), Y(7.95), [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.18)']]); g.fillRect(0, Y(8.6), W, 0.65 * H / POD); rect(0, POD - 0.18, 39.9, 0.18, '#d6beb2'); weather(g, W, H, r, 0.6, false); for (let i = 0; i < 26; i++) { const x = r() * W, l = 20 + r() * 50; g.fillStyle = vgrad(g, Y(POD), Y(POD) + l, [[0, 'rgba(60,46,40,0.22)'], [1, 'rgba(60,46,40,0)']]); g.fillRect(x, Y(POD), 2 + r() * 3, l); } rect(0, 0, 39.9, 0.35, '#5a5552'); }
    return tex(c, true, false);
  }

  // ================================================================ 通り沿いの店（横 24 m × 高さ 10.2 m のくり返しなし）
  function rowTex(mode, LEN) {
    const lit = mode === 'lit', W = lit ? 768 : 1536, H = lit ? 256 : 512, c = canvas(W, H), g = c.getContext('2d'), r = rng(31), Y = function (v) { return H - v * H / POD; }, X = function (v) { return v * W / LEN; }, rect = function (x, y0, w, h, col) { g.fillStyle = col; g.fillRect(X(x), Y(y0 + h), X(w), h * H / POD + 0.5); };
    g.fillStyle = lit ? '#000' : '#b4978a'; g.fillRect(0, 0, W, H);
    // 2階：続き窓（ブラインドと緑がかったガラス）
    if (!lit) { rect(0, 4.95, LEN, 2.15, '#262b2f'); for (let x = 0.06; x < LEN - 0.3; x += 2.05) { const t = r(); g.fillStyle = vgrad(g, Y(7.0), Y(5.05), [[0, t > 0.5 ? '#9db8bb' : '#8a9aa2'], [0.4, t > 0.5 ? '#6f9598' : '#5a6a72'], [1, '#3f4d52']]); g.fillRect(X(x), Y(7.0), X(1.95), 1.95 * H / POD); if (r() < 0.45) { g.fillStyle = 'rgba(226,228,222,0.75)'; g.fillRect(X(x), Y(7.0), X(1.95), (0.5 + r() * 1.2) * H / POD); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let q = 0; q < 14; q++) g.fillRect(X(x), Y(7.0) + q * 5, X(1.95), 1); } g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(X(x + 0.3), Y(7.0), X(0.35), 1.95 * H / POD); } rect(0, 3.62, LEN, 1.33, '#e9e2d2'); for (let x = 0; x < LEN; x += 2.05) rect(x, 3.62, 0.04, 1.33, 'rgba(0,0,0,0.16)'); }
    else for (let x = 0.06; x < LEN - 0.3; x += 2.05) if (r() > 0.45) rect(x, 5.05, 1.95, 1.95, '#ffe2a4');
    // 1階：4つの店とマンションの玄関
    const SH2 = [
      { w: 0.25, name: '写真の もみじ堂', bg: '#1f63b8', fg: '#ffffff', wall: '#ffe04a', kind: 'photo' }, { w: 0.18, name: 'BARBER なな', bg: '#17191b', fg: '#f4f4f2', wall: '#17191b', kind: 'dark' },
      { w: 0.22, name: '御菓子司 ふじ乃', bg: '#f4efe2', fg: '#5a2a22', wall: '#7a5a40', kind: 'wagashi' }, { w: 0.17, name: 'べにばなコート', bg: '#8c2f2c', fg: '#fff4dc', wall: '#a88a7c', kind: 'entry' }, { w: 0.18, name: '花笠不動産', bg: '#2f7a4a', fg: '#ffffff', wall: '#e8e6de', kind: 'glass' }];
    let x = 0; SH2.forEach(function (s) {
      const w = s.w * LEN, a = x + 0.12, b = x + w - 0.12, ww = b - a; x += w;
      if (!lit) { rect(a - 0.12, 0, 0.24, 3.62, '#8f7a6e'); rect(a, 0.05, ww, 3.0, s.wall); }
      if (s.kind === 'photo') { if (lit) rect(a + 0.3, 0.9, ww - 0.6, 1.9, '#fff2c8'); else { rect(a + 0.3, 0.1, ww - 0.6, 2.75, '#fff6cf'); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const q = ['#c8462e', '#4a7a3c', '#3a6aa8', '#e8b45a', '#8a5a8a'][Math.floor(r() * 5)]; rect(a + 0.45 + i * (ww - 0.9) / 8, 0.95 + j * 0.6, (ww - 0.9) / 8 - 0.12, 0.46, q); } rect(a + 0.3, 0.1, ww - 0.6, 0.7, '#e8c21a'); g.fillStyle = '#c8201a'; g.font = '900 ' + (0.5 * H / POD) + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('プリント', X(a + ww / 2), Y(0.45), X(ww - 1)); } }
      else if (s.kind === 'dark') { if (lit) rect(a + 0.4, 0.4, ww - 0.8, 2.3, '#ffe2b0'); else { g.fillStyle = vgrad(g, Y(2.7), Y(0.2), [[0, '#c9b48c'], [1, '#6a5840']]); g.fillRect(X(a + 0.4), Y(2.75), X(ww - 0.8), 2.5 * H / POD); rect(a + ww / 2 - 0.04, 0.2, 0.08, 2.55, '#17191b'); rect(a + 0.7, 0.3, 0.9, 1.1, '#3a3028'); ['#d8372c', '#f4f4f4', '#2a5aa8'].forEach(function (q, i) { for (let k = 0; k < 4; k++) rect(b - 0.32, 0.6 + (k * 3 + i) * 0.14, 0.18, 0.14, q); }); } }
      else if (s.kind === 'wagashi') { if (lit) rect(a + 0.3, 0.6, ww - 0.6, 1.5, '#ffdfa0'); else { g.fillStyle = vgrad(g, Y(2.3), Y(0.3), [[0, '#d8b27a'], [1, '#7a5636']]); g.fillRect(X(a + 0.3), Y(2.35), X(ww - 0.6), 2.1 * H / POD); for (let q = a + 0.3; q < b - 0.3; q += 0.22) rect(q, 0.2, 0.05, 2.2, '#5a3f2a'); for (let i = 0; i < 4; i++) { rect(a + 0.35 + i * (ww - 0.7) / 4, 1.9, (ww - 0.7) / 4 - 0.05, 1.05, '#4a2430'); } g.fillStyle = '#f4e8d0'; g.font = '800 ' + (0.6 * H / POD) + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; ['菓', '子', '処'].forEach(function (t, i) { g.fillText(t, X(a + 0.35 + (i + 0.5) * (ww - 0.7) / 4), Y(2.42)); }); } }
      else if (s.kind === 'entry') { if (lit) rect(a + 0.5, 0.1, ww - 1, 2.6, '#ffeccb'); else { rect(a, 0.05, ww, 3.0, '#a5847a'); for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) rect(a + i * ww / 12, 0.05 + j * 0.5, ww / 12 - 0.03, 0.47, j % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'); rect(a + 0.5, 0.1, ww - 1, 2.6, '#3a2f2a'); g.fillStyle = vgrad(g, Y(2.6), Y(0.2), [[0, '#f0dcb0'], [1, '#9a7e58']]); g.fillRect(X(a + 0.65), Y(2.6), X(ww - 1.3), 2.45 * H / POD); rect(a + ww / 2 - 0.05, 0.15, 0.1, 2.45, '#c8b078'); } }
      else { if (lit) rect(a + 0.2, 0.3, ww - 0.4, 2.5, '#fff4dc'); else { g.fillStyle = vgrad(g, Y(2.9), Y(0.2), [[0, '#e8ecea'], [1, '#9aa49e']]); g.fillRect(X(a + 0.2), Y(2.9), X(ww - 0.4), 2.7 * H / POD); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) rect(a + 0.4 + i * (ww - 0.8) / 5, 0.6 + j * 0.72, (ww - 0.8) / 5 - 0.1, 0.6, r() < 0.5 ? '#fdfdf8' : '#e8f2d8'); rect(a + ww * 0.64, 0.1, 0.06, 2.8, '#5a6468'); } }
      { const sx = X(a), sy = Y(3.98), sw = X(ww), sh = 0.86 * H / POD; g.fillStyle = s.bg; g.fillRect(sx, sy, sw, sh); g.fillStyle = s.fg; g.font = '800 ' + (sh * 0.62) + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, sx + sw / 2, sy + sh * 0.54, sw * 0.9); }
    });
    if (!lit) { rect(0, 7.1, LEN, 0.92, '#4a4140'); rect(0, 7.95, LEN, POD - 7.95, FAS); for (let q = 0; q < LEN; q += 2.4) rect(q, 7.95, 0.05, POD, 'rgba(0,0,0,0.13)'); rect(0, POD - 0.18, LEN, 0.18, '#d6beb2'); weather(g, W, H, r, 0.6, false); for (let i = 0; i < 16; i++) { const q = r() * W, l = 20 + r() * 50; g.fillStyle = vgrad(g, Y(POD), Y(POD) + l, [[0, 'rgba(60,46,40,0.22)'], [1, 'rgba(60,46,40,0)']]); g.fillRect(q, Y(POD), 2 + r() * 3, l); } rect(0, 0, LEN, 0.2, '#5a5552'); }
    return tex(c, true, false);
  }

  // 住戸の窓（横 12.8 m＝2戸 × 2階 5.8 m のくり返し）
  function flatTex(mode) {
    const lit = mode === 'lit', S = lit ? 0.5 : 1, W = 1024 * S, H = 464 * S, c = canvas(W, H), g = c.getContext('2d'), r = rng(53), m = 80 * S; g.fillStyle = lit ? '#000' : '#b08d7d'; g.fillRect(0, 0, W, H); if (!lit) weather(g, W, H, r, 0.7, false);
    for (let f = 0; f < 2; f++) for (let u = 0; u < 2; u++) { const x0 = u * 6.4 * m, y0 = H - (f + 1) * 2.9 * m;
      [[0.35, 2.5], [3.35, 1.75]].forEach(function (q, i) { const x = x0 + q[0] * m, y = y0 + 0.55 * m, w = q[1] * m, h = 2.0 * m; if (lit) { if (r() > 0.38) { g.fillStyle = r() > 0.3 ? '#ffe3a6' : '#fff0d4'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(120,80,40,0.35)'; g.fillRect(x, y, w * 0.3, h); } return; }
        g.fillStyle = '#e4ded6'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = vgrad(g, y, y + h, [[0, '#8fa0aa'], [0.45, '#56646d'], [1, '#353f45']]); g.fillRect(x, y, w, h); const k = r(); if (k < 0.75) { g.fillStyle = ['rgba(240,234,220,0.85)', 'rgba(214,224,220,0.8)', 'rgba(232,206,190,0.8)'][Math.floor(r() * 3)]; g.fillRect(x, y, w * (0.2 + r() * 0.3), h); g.fillRect(x + w * 0.74, y, w * 0.26, h); } g.fillStyle = '#d4d8da'; g.fillRect(x + w / 2 - 3, y, 6, h); void i; });
      if (!lit) { g.fillStyle = '#dfe2e2'; g.fillRect(x0 + 5.35 * m, y0 + 1.75 * m, 0.75 * m, 0.62 * m); g.fillStyle = '#9aa0a2'; g.beginPath(); g.arc(x0 + 5.66 * m, y0 + 2.06 * m, 0.23 * m, 0, 6.3); g.fill(); g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x0, y0, 6.4 * m, 0.34 * m); g.fillStyle = '#a98777'; g.fillRect(x0 + 6.28 * m, y0, 0.12 * m, 2.9 * m); if (r() < 0.6) { ['#f4f4f0', '#a8c4dc', '#e8b0a8', '#f0e0a0'].forEach(function (q, i) { if (r() < 0.75) { g.fillStyle = q; g.fillRect(x0 + (1.0 + i * 0.5) * m, y0 + 0.72 * m, 0.4 * m, (0.5 + r() * 0.4) * m); } }); } } }
    return tex(c, true, true);
  }
  function tickerTex() {
    const c = canvas(1024, 48), g = c.getContext('2d'); g.fillStyle = '#140504'; g.fillRect(0, 0, 1024, 48); g.font = '800 34px ' + JP; g.textBaseline = 'middle'; g.fillStyle = '#ff5a2c'; g.fillText('♪ただいま花笠音頭 97点！  ♪ドリンク飲み放題  ♪芋煮のあとの一曲に  ', 0, 26); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.55)'; for (let x = 0; x < 1024; x += 3) g.fillRect(x, 0, 1, 48); for (let y = 0; y < 48; y += 3) g.fillRect(0, y, 1024, 1); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#140504'; g.fillRect(0, 0, 1024, 48); return tex(c, true, true);
  }
  let KM = null;
  function kmats(LEN) {
    if (KM) return KM; const std = function (o) { return new THREE.MeshStandardMaterial(o); };
    const lit = function (a, b, r2, m2) { return std({ map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 0, roughness: r2, metalness: m2 }); };
    KM = { corner: lit(cornerTex('base'), cornerTex('lit'), 0.42, 0.08), row: lit(rowTex('base', LEN), rowTex('lit', LEN), 0.5, 0.06), flat: lit(flatTex('base'), flatTex('lit'), 0.8, 0.02), board: std({ color: 0xd6d6d6, map: boardTex(), roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.06 }), ticker: new THREE.MeshBasicMaterial({ map: tickerTex() }) };
    KM.board.emissiveMap = KM.board.map; return KM;
  }

  // ================================================================ 組み立て。K：{ s0（交差点側）, s1, depth }（道路の左側）
  function build(self, group, K, edgeOf) {
    const M = self.mats, LS = R13.landscape; if (!LS || !LS.Merger || !M.cityFurn) return; const LEN = K.s1 - K.s0 - CH - MAIN, Q = kmats(LEN), winter = self.season === 'winter', sm = (K.s0 + K.s1) / 2, F = edgeOf(sm, -1) + 6.0, y0 = R13.Renderer.groundY(sm, -F) - 0.05, h = RT.pointAt(sm, 0).h;
    const W = function (s, l) { const p = RT.pointAt(s, -l); return { x: p.x, z: p.z }; }, C = W(sm, F + K.depth / 2), mg = new LS.Merger(), f = { x: Math.sin(h), z: -Math.cos(h) }, out = { x: Math.cos(h), z: Math.sin(h) };      // f：進む向き、out：道路の方
    // 壁：p→q（外から見て左→右）。off：外へ出す距離
    const face = function (parts, p, q, a, b, u0, u1, v0, v1, off) { const L = Math.hypot(q.x - p.x, q.z - p.z), n = { x: -(q.z - p.z) / L, z: (q.x - p.x) / L }; if (n.x * (p.x - C.x) + n.z * (p.z - C.z) < 0) { n.x = -n.x; n.z = -n.z; } const o = off || 0, k = parts.p.length / 3; parts.p.push(p.x + n.x * o, a, p.z + n.z * o, q.x + n.x * o, a, q.z + n.z * o, q.x + n.x * o, b, q.z + n.z * o, p.x + n.x * o, b, p.z + n.z * o); parts.u.push(u0, v0, u1, v0, u1, v1, u0, v1); const cr = (q.x - p.x) * n.z - (q.z - p.z) * n.x; if (cr > 0) parts.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else parts.i.push(k, k + 2, k + 1, k, k + 3, k + 2); };
    const make = function (parts, mat, noShadow) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(parts.u, 2)); g.setIndex(parts.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = !noShadow; m.receiveShadow = true; group.add(m); return m; }, P = function () { return { p: [], u: [], i: [] }; };
    const A0 = W(K.s0, F + CH + SIDE), A1 = W(K.s0, F + CH), A2 = W(K.s0 + CH, F), A3 = W(K.s0 + CH + MAIN, F), A4 = W(K.s1, F), B1 = W(K.s1, F + K.depth), B0 = W(K.s0, F + K.depth), T = 39.9, yT = y0 + POD;
    // 低層棟
    let g = P(); face(g, A0, A1, y0, yT, 0, SIDE / T, 0, 1); face(g, A1, A2, y0, yT, SIDE / T, (SIDE + CH * Math.SQRT2) / T, 0, 1); face(g, A2, A3, y0, yT, (SIDE + CH * Math.SQRT2) / T, 1, 0, 1); make(g, Q.corner);
    g = P(); face(g, A3, A4, y0, yT, 0, 1, 0, 1); make(g, Q.row);
    const plain = new THREE.MeshStandardMaterial({ color: 0xb0907f, roughness: 0.9 }), roof = new THREE.MeshStandardMaterial({ color: winter ? 0xeaeff2 : 0x8a8683, roughness: 0.92 });
    g = P(); face(g, A4, B1, y0, yT, 0, 1, 0, 1); face(g, B1, B0, y0, yT, 0, 1, 0, 1); face(g, B0, A0, y0, yT, 0, 1, 0, 1); make(g, plain); group.add(U.lid([A0, A1, A2, A4, B1, B0], yT - 0.25, roof));
    // 看板：3面＋上の梁（鳥居の笠木のような赤い横木）、裏の骨組み
    const S0 = W(K.s0, F + CH + SW[0]), S3 = W(K.s0 + CH + SW[2], F), sb = yT + 0.15; g = P(); face(g, S0, A1, sb, sb + SH, 0, SW[0] / SL, 0, 1, 0.12); face(g, A1, A2, sb, sb + SH, SW[0] / SL, (SW[0] + SW[1]) / SL, 0, 1, 0.12); face(g, A2, S3, sb, sb + SH, (SW[0] + SW[1]) / SL, 1, 0, 1, 0.12); make(g, Q.board);
    const M4 = function (x, y, z, yaw, sx, sy, sz, pitch, roll) { const e = new THREE.Euler(pitch || 0, yaw || 0, roll || 0, 'YXZ'); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(sx, sy, sz)); }, box = new THREE.BoxGeometry(1, 1, 1);
    const beam = function (p, q, y, hh, d, col, ext, inn) { const L = Math.hypot(q.x - p.x, q.z - p.z), yaw = Math.atan2(-(q.z - p.z), q.x - p.x); let nx = -(q.z - p.z) / L, nz = (q.x - p.x) / L; if (nx * (p.x - C.x) + nz * (p.z - C.z) < 0) { nx = -nx; nz = -nz; } mg.add(box, M4((p.x + q.x) / 2 - nx * (inn || 0), y, (p.z + q.z) / 2 - nz * (inn || 0), yaw, L + (ext || 0), hh, d), col); };
    [[S0, A1], [A1, A2], [A2, S3]].forEach(function (e) { beam(e[0], e[1], sb + SH + 0.16, 0.34, 0.66, 0xc8281e, 0.5); beam(e[0], e[1], sb + SH + 0.40, 0.14, 0.86, 0x2a2422, 0.7); beam(e[0], e[1], sb - 0.10, 0.18, 0.4, 0xe8e2da, 0.2); beam(e[0], e[1], sb + SH / 2, SH, 0.06, 0x9aa0a4, 0, 0.14); });
    [[K.s0 + 0.2, F + CH + SW[0]], [K.s0 + CH + SW[2], F + 0.2], [K.s0 + 0.6, F + CH + 4], [K.s0 + CH + 4, F + 0.6]].forEach(function (q) { const a = W(q[0], q[1]), b = W(q[0] + 1.6, q[1] + 1.6); mg.add(box, M4((a.x + b.x) / 2, yT + 1.6, (a.z + b.z) / 2, 0, 0.12, 3.2, 0.12), 0x7a8084); });
    // 袖看板（通りの先から読める縦の看板）は、入口の上の小さな板
    // 入口のひさしと、流れる電光板
    { const c = W(K.s0 + CH + 3.9, F - 0.55); mg.add(box, M4(c.x, y0 + 3.18, c.z, -h, 1.5, 0.16, 4.4), 0x24282c); const t = W(K.s0 + CH + 3.9, F - 1.33), m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.36), Q.ticker), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.42); m.position.set(t.x, y0 + 3.42, t.z); m.rotation.y = Math.atan2(out.x, out.z); group.add(m); const b2 = W(K.s0 + CH + 3.9, F - 1.28); mg.add(box, M4(b2.x, y0 + 3.42, b2.z, -h, 0.08, 0.46, 4.4), 0x15181a); }
    // 高層の住戸：バルコニーが10階まで
    const ts = K.s0 + 8.5, te = K.s0 + 44, tl = F + 13.5, td = 11.5, N = 8, FH = 2.9, tB = yT - 0.3, tT = tB + N * FH + 0.6, t0 = W(ts, tl), t1 = W(te, tl), t2 = W(te, tl + td), t3 = W(ts, tl + td); g = P(); const UU = (te - ts) / 12.8, VV = (tT - tB) / 5.8; face(g, t0, t1, tB, tT, 0, UU, 0, VV); face(g, t2, t3, tB, tT, 0, UU, 0, VV); make(g, Q.flat); g = P(); face(g, t1, t2, tB, tT, 0, 1, 0, 1); face(g, t3, t0, tB, tT, 0, 1, 0, 1); make(g, plain); group.add(U.lid([t0, t1, t2, t3], tT - 0.1, roof));
    const L = te - ts, mid = (ts + te) / 2, wall = 0xb9988a, slab = 0xa0847a; for (let i = 0; i <= N; i++) { const c = W(mid, tl - 0.72), y = tB + i * FH; mg.add(box, M4(c.x, y + 0.02, c.z, -h, 1.5, 0.18, L + 0.2), slab); if (i < N) { const b = W(mid, tl - 1.42); mg.add(box, M4(b.x, y + 0.62, b.z, -h, 0.12, 1.08, L + 0.2), wall); } } for (let q = 0; q <= L + 0.1; q += 6.4) { const c = W(ts + Math.min(q, L), tl - 0.72); mg.add(box, M4(c.x, (tB + tT) / 2, c.z, -h, 1.4, tT - tB, 0.12), 0xa88878); }
    // 階段塔（交差点側の端。少し高い）と、屋上の水槽
    { const a = W(K.s0 + 5.2, tl + 5.2), H2 = tT - tB + 3.0; mg.add(box, M4(a.x, tB + H2 / 2, a.z, -h, 11.6, H2, 6.8), 0xb39080); for (let i = 0; i < N; i++) { const w = W(K.s0 + 1.74, tl + 3.0), w2 = W(K.s0 + 5.2, tl - 0.62); mg.add(box, M4(w.x, tB + i * FH + 1.7, w.z, -h, 1.5, 1.0, 0.1), 0x46525a); mg.add(box, M4(w2.x, tB + i * FH + 1.7, w2.z, -h, 0.1, 1.0, 1.7), 0x46525a); } const r2 = W(mid + 6, tl + 6); mg.add(box, M4(r2.x, tT + 1.2, r2.z, -h, 5, 2.6, 7), 0xad8e80); const r3 = W(mid - 8, tl + 6); mg.add(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12), M4(r3.x, tT + 1.3, r3.z, 0, 1, 1, 1), 0xd8dcdc); }
    // 「あ・うん」の狛犬の像（角の入口の両わき）
    const st = function (s, l, un) { const p = W(s, l), a = Math.atan2(out.x - f.x, out.z - f.z); statue(mg, p.x, y0 + 0.05, p.z, a, un, winter, M4); }; st(K.s0 - 0.1, F + CH - 1.9, false); st(K.s0 + CH - 1.9, F - 0.1, true);
    // のぼり旗と植え込みの鉢
    [[K.s0 + CH + 7.0, 0xd8281e], [K.s0 + CH + 8.6, 0xffd21f]].forEach(function (q) { const p = W(q[0], F - 0.7); mg.add(box, M4(p.x, y0 + 1.4, p.z, -h, 0.04, 2.8, 0.04), 0xd8dcde); mg.add(box, M4(p.x - f.x * 0.0, y0 + 1.75, p.z, -h, 0.62, 1.9, 0.02), q[1]); });
    const m = mg.mesh(M.cityFurn); m.castShadow = true; m.receiveShadow = true; group.add(m); group.userData.karaoke = true;
  }
  // 石の狛犬（高さ 1.5 m＋台座 0.9 m）。a＝向き、un＝口を閉じた方
  function statue(mg, x, y, z, a, un, winter, M4) {
    const st = 0xb4b2aa, dk = 0x8f8d86, sp = new THREE.SphereGeometry(1, 9, 7), cy = new THREE.CylinderGeometry(1, 1, 1, 8), bx = new THREE.BoxGeometry(1, 1, 1), c = Math.cos(a), s = Math.sin(a), at = function (px, py, pz) { return [x + c * px + s * pz, y + py, z - s * px + c * pz]; };
    const add = function (g, px, py, pz, sx, sy, sz, col, pitch, roll, yaw) { const q = at(px, py, pz); mg.add(g, M4(q[0], q[1], q[2], a + (yaw || 0), sx, sy, sz, pitch || 0, roll || 0), col); };
    add(bx, 0, 0.12, 0, 1.25, 0.24, 1.55, dk); add(bx, 0, 0.50, 0, 1.0, 0.56, 1.3, st); add(bx, 0, 0.84, 0, 1.15, 0.14, 1.45, dk);
    add(sp, 0, 1.32, -0.28, 0.40, 0.46, 0.46, st); add(sp, 0, 1.52, 0.06, 0.36, 0.52, 0.36, st, -0.35);                                        // 腰・胸
    [-1, 1].forEach(function (k) { add(cy, k * 0.20, 1.22, 0.30, 0.10, 0.66, 0.10, st, -0.10); add(sp, k * 0.20, 0.97, 0.40, 0.13, 0.09, 0.17, st); add(sp, k * 0.33, 1.05, -0.18, 0.17, 0.16, 0.30, st); add(sp, k * 0.30, 2.24, 0.02, 0.10, 0.17, 0.08, dk, 0, k * 0.5); });      // 前足・後足・耳
    add(sp, 0, 2.02, 0.24, 0.34, 0.33, 0.33, st); add(sp, 0, 1.93, 0.50, 0.23, 0.16, 0.18, st); if (!un) { add(bx, 0, 1.86, 0.62, 0.26, 0.10, 0.10, 0x4a2a26); add(sp, 0, 1.79, 0.50, 0.20, 0.07, 0.17, st); } add(sp, 0, 2.04, 0.66, 0.08, 0.06, 0.05, dk);         // 頭・口・鼻
    for (let i = 0; i < 9; i++) { const t = i / 8 * Math.PI * 1.2 - 0.3; add(sp, Math.cos(t) * 0.36, 1.98 + Math.sin(t) * 0.30, 0.02 - Math.abs(Math.sin(t)) * 0.06, 0.14, 0.14, 0.14, i % 2 ? dk : st); } add(sp, 0, 1.72, -0.14, 0.30, 0.34, 0.24, dk);              // たてがみ
    [[0, 1.78, -0.62, 0.17], [0, 2.02, -0.66, 0.14], [0, 2.22, -0.60, 0.10], [0.14, 1.66, -0.60, 0.13], [-0.14, 1.66, -0.60, 0.13]].forEach(function (q) { add(sp, q[0], q[1], q[2], q[3], q[3] * 1.3, q[3], dk); });                                    // しっぽ
    [-1, 1].forEach(function (k) { add(sp, k * 0.13, 2.10, 0.53, 0.045, 0.055, 0.03, 0x3a3834); }); if (winter) { add(sp, 0, 2.32, 0.18, 0.28, 0.09, 0.28, 0xf4f7fa); add(bx, 0, 0.93, 0, 1.12, 0.06, 1.42, 0xf4f7fa); }
  }
  // 夕方・雨の日は明かりがつく。k＝0〜1
  function light(k) { if (!KM) return; KM.corner.emissiveIntensity = k * 1.1; KM.row.emissiveIntensity = k; KM.flat.emissiveIntensity = k * 0.8; KM.board.emissiveIntensity = 0.06 + k * 0.95; }
  const P0 = R13.Renderer.prototype, origRender = P0.render; P0.render = function (sim, dt, o) { if (KM && sim.st.s < 1500) KM.ticker.map.offset.x = (sim.st.time * 0.055) % 1; return origRender.apply(this, arguments); };
  R13.karaoke = { build: build, light: light, komainu: komainu, boardTex: boardTex, cornerTex: cornerTex, rowTex: rowTex, flatTex: flatTex };
})(typeof window !== 'undefined' ? window : globalThis);
