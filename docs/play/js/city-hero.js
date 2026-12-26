/* city-hero.js — 山形市中心部の主役の建物と、建物の外壁の絵。
   ・文翔館（2階建て。横に長い石張りの本館、寄棟のスレート屋根、細い時計塔、両端の棟、車寄せ、門と石塀）
   ・芋煮銀行 本店（架空）：交差点の向こう側の右の角。角の丸いガラスの低層棟と、奥のガラスの高層棟、大鍋のモニュメント
   ・実写に出てくる通りの建物を手本にした、名前のない建物（縦ルーバーの事務所、白いガラスの塔、黄土色の庁舎、黒い立体駐車場）
   ・外壁の絵（事務所・マンション・ガラス・れんが・店先）
   city.js から呼ばれる。寸法はドラレコ映像の見え方から決めたもので、実測ではない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !THREE) return;
  const JP = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, repeat) { const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
  function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }
  // 外壁のむら・雨だれ
  function weather(g, W, H, r, k, stain) {
    for (let i = 0; i < W * H / 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + (0.03 * k) + ')' : 'rgba(255,255,255,' + (0.05 * k) + ')'; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 4); }
    if (stain) for (let i = 0; i < W / 14; i++) { const x = r() * W, y = r() * H * 0.8, l = 14 + r() * H * 0.16; g.fillStyle = vgrad(g, y, y + l, [[0, 'rgba(60,54,44,' + (0.16 * k) + ')'], [1, 'rgba(60,54,44,0)']]); g.fillRect(x, y, 1 + r() * 3, l); }
  }
  // 窓ガラス：上が空の映り込みで明るく、下が暗い
  function pane(g, x, y, w, h, r, dark) {
    const k = r() * 18 - 9, b = dark ? 0.72 : 1, q = function (a) { return Math.round((a + k) * b); };
    g.fillStyle = vgrad(g, y, y + h, [[0, 'rgb(' + q(126) + ',' + q(142) + ',' + q(154) + ')'], [0.35, 'rgb(' + q(78) + ',' + q(92) + ',' + q(102) + ')'], [1, 'rgb(' + q(44) + ',' + q(52) + ',' + q(58) + ')']]); g.fillRect(x, y, w, h);
    if (r() < 0.35) { g.fillStyle = 'rgba(222,216,200,0.62)'; const cw = w * (0.25 + r() * 0.5); g.fillRect(r() < 0.5 ? x : x + w - cw, y, cw, h * (0.6 + r() * 0.4)); }            // カーテン・ブラインド
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.1, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * 0.4); g.fill();
  }
  // ================================================================ 外壁（横4スパン×縦4階。mask の白い所に建物ごとの色）
  const LITC = ['#ffdf9e', '#ffeccc', '#ffd48a', '#e8f0ff'];
  function facade(kind, mode) {
    const S = 128, W = S * 4, c = canvas(W, W), g = c.getContext('2d'), r = rng(kind.length * 131 + 17), rl = rng(kind.length * 71 + 3), lit = mode === 'lit', mask = mode === 'mask';
    const holes = [];                                       // ガラス・手すりなど、建物の色を掛けない所
    const each = function (fn) { for (let f = 0; f < 4; f++) for (let w = 0; w < 4; w++) fn(w * S, f * S, f, w); };
    if (kind === 'office') each(function (x, y) { holes.push([x + 22, y + 30, 84, 62]); });
    else if (kind === 'condo') each(function (x, y) { holes.push([x + 10, y + 14, 108, 62]); });
    else if (kind === 'ribbon') { for (let f = 0; f < 4; f++) holes.push([0, f * S + 28, W, 58]); }
    else if (kind === 'brace') each(function (x, y) { holes.push([x + 20, y + 28, 88, 66]); });
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, W, W); }
    else if (mask) { g.fillStyle = kind === 'glass' ? '#000' : '#fff'; g.fillRect(0, 0, W, W); }
    else { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, W, W); weather(g, W, W, r, 1, true); }
    const litWin = function (x, y, w, h) { if (rl() > 0.52) { g.fillStyle = LITC[Math.floor(rl() * 4)]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + h * 0.55, w, h * 0.45); } };
    if (kind === 'glass') {
      if (mask) { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.fillRect(i * S, 0, 5, W); g.fillRect(0, i * S, W, 9); } return tex(c, false, true); }
      each(function (x, y) {
        if (lit) { litWin(x + 6, y + 12, S - 12, S - 40); return; }
        const t = r() * 16 - 8, C = function (a, b, d) { return 'rgb(' + Math.round(a + t) + ',' + Math.round(b + t) + ',' + Math.round(d + t) + ')'; };
        g.fillStyle = vgrad(g, y, y + S, [[0, C(150, 168, 180)], [0.5, C(112, 130, 143)], [0.76, C(84, 99, 110)], [0.78, C(58, 66, 73)], [1, C(66, 75, 82)]]); g.fillRect(x, y, S, S);
        g.fillStyle = 'rgba(255,246,224,0.18)'; g.fillRect(x + 8, y + 18, S - 16, 4);
      });
      if (!lit) { g.fillStyle = 'rgba(255,255,255,0.09)'; g.beginPath(); g.moveTo(0, 360); g.lineTo(280, 0); g.lineTo(384, 0); g.lineTo(0, 496); g.fill(); g.fillStyle = '#aeb4b8'; for (let i = 0; i < 4; i++) { g.fillRect(i * S, 0, 5, W); g.fillRect(i * S + 62, 0, 3, W); g.fillRect(0, i * S, W, 5); } }
      return tex(c, true, true);
    }
    if (mask) {
      g.fillStyle = '#000'; holes.forEach(function (h) { g.fillRect(h[0], h[1], h[2], h[3]); });
      if (kind === 'brace') { g.strokeStyle = '#fff'; g.lineWidth = 22; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 256, 512); g.lineTo(k * 256 + 256, 0); g.moveTo(k * 256 + 256, 512); g.lineTo(k * 256, 0); g.stroke(); } }
      return tex(c, false, true);
    }
    if (kind === 'office') {
      each(function (x, y) {
        if (lit) { litWin(x + 24, y + 32, 80, 58); return; }
        if (r() < 0.3) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, y, S, S); }
        for (let j = 0; j < 8; j++) { g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(x, y + j * 16, S, 1); } for (let j = 0; j < 4; j++) g.fillRect(x + j * 32, y, 1, S);                      // タイルの目地
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 18, y + 25, 92, 70);                                                                                                          // 窓の奥まり
        pane(g, x + 23, y + 31, 40, 60, r); pane(g, x + 65, y + 31, 40, 60, r);
        g.fillStyle = '#7f8689'; g.fillRect(x + 62, y + 29, 4, 64); g.fillRect(x + 21, y + 28, 86, 3); g.fillStyle = '#d6d5cf'; g.fillRect(x + 16, y + 93, 96, 6); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 18, y + 99, 92, 5);
      });
    } else if (kind === 'condo') {
      each(function (x, y) {
        if (lit) { litWin(x + 14, y + 18, 60, 56); return; }
        g.fillStyle = '#6a6f72'; g.fillRect(x + 8, y + 10, 112, 68);                                                                                                                  // バルコニーの奥の陰
        pane(g, x + 14, y + 18, 34, 58, r, true); pane(g, x + 50, y + 18, 34, 58, r, true); g.fillStyle = '#b8bcbd'; g.fillRect(x + 47, y + 16, 4, 60);
        g.fillStyle = '#c9c9c4'; g.fillRect(x + 90, y + 26, 22, 50); if (r() > 0.45) { g.fillStyle = '#dfe1e1'; g.fillRect(x + 92, y + 52, 20, 18); g.fillStyle = '#8d9396'; g.beginPath(); g.arc(x + 102, y + 61, 7, 0, 6.3); g.fill(); }   // 室外機
        if (r() > 0.72) { ['#d8dfe8', '#e8d8d0', '#c8d6c8'].forEach(function (q, i) { g.fillStyle = q; g.fillRect(x + 20 + i * 18, y + 30, 14, 26); }); }                                   // 洗濯物
        g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x, y + 6, S, 6);
        g.fillStyle = vgrad(g, y + 76, y + 126, [[0, '#f2f1ec'], [1, '#d9d7d0']]); g.fillRect(x, y + 76, S, 50); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + 122, S, 6); g.fillStyle = '#aab0b2'; g.fillRect(x, y + 73, S, 4);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + S - 4, y, 4, 76);
      });
    } else if (kind === 'ribbon') {
      for (let f = 0; f < 4; f++) {
        const y = f * S;
        for (let i = 0; i < 8; i++) { if (lit) litWin(i * 64 + 3, y + 30, 58, 54); else pane(g, i * 64, y + 28, 64, 58, r); }
        if (lit) continue;
        g.fillStyle = '#8b9194'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 - 2, y + 28, 4, 58); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 26, W, 5); g.fillStyle = '#cfcec8'; g.fillRect(0, y + 86, W, 5);
        g.fillStyle = 'rgba(0,0,0,0.07)'; for (let x = 0; x < W; x += 16) g.fillRect(x, y + 92, 1, S - 66); for (let j = 0; j < 5; j++) g.fillRect(0, y + 94 + j * 12, W, 1);
      }
    } else {                                                                                                                                                                              // brace
      each(function (x, y) { if (lit) { litWin(x + 22, y + 30, 84, 62); return; } g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 16, y + 24, 96, 74); pane(g, x + 20, y + 28, 42, 66, r, true); pane(g, x + 66, y + 28, 42, 66, r, true); });
      const line = function (w, col, dx) { g.strokeStyle = col; g.lineWidth = w; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 256 + dx, 512); g.lineTo(k * 256 + 256 + dx, 0); g.moveTo(k * 256 + 256 + dx, 512); g.lineTo(k * 256 + dx, 0); g.stroke(); } };
      if (lit) line(22, '#000', 0); else { line(26, 'rgba(0,0,0,0.30)', 5); line(20, '#efece4', 0); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let f = 0; f < 4; f++) g.fillRect(0, f * S + 118, W, 10); }
    }
    return tex(c, true, true);
  }
  // 1階の店先（8区画）。上の帯は看板（建物ごとの色）。店の名前は架空
  function shops(mode) {
    const S = 256, W = S * 8, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(205), lit = mode === 'lit', mask = mode === 'mask', NM = ['もみじ堂', '七日や', '紅花亭', '喫茶まるく', '菓子 初雪', 'ほなみ書房', '器と道具 山茶', '花ざかり'];
    g.fillStyle = lit || mask ? '#000' : '#8d8a84'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) {
      const x = i * S;
      if (mask) { g.fillStyle = '#fff'; g.fillRect(x + 4, 16, S - 8, 50); g.fillStyle = '#000'; }
      else {
        g.fillStyle = lit ? '#8a8a8a' : '#f4f4f2'; if (!lit) g.fillRect(x + 4, 16, S - 8, 50);
        // 店の中：奥の明るい壁と棚・品物
        const ix = x + 14, iy = 78, iw = S - 28, ih = 160;
        g.fillStyle = lit ? vgrad(g, iy, iy + ih, [[0, '#ffe9c0'], [1, '#c98f4a']]) : vgrad(g, iy, iy + ih, [[0, '#c8b490'], [0.5, '#97825f'], [1, '#4c4336']]); g.fillRect(ix, iy, iw, ih);
        for (let q = 0; q < 3; q++) { g.fillStyle = lit ? 'rgba(90,50,20,0.55)' : 'rgba(50,36,24,0.7)'; g.fillRect(ix, iy + 48 + q * 34, iw, 4); for (let k = 0; k < 12; k++) { g.fillStyle = ['#a83a30', '#d8b04a', '#4a7a5a', '#e8e0d0', '#4a5a8a', '#c87a3a'][Math.floor(r() * 6)]; const bh = 10 + r() * 16; g.globalAlpha = lit ? 0.6 : 0.75; g.fillRect(ix + 6 + k * (iw - 12) / 12, iy + 48 + q * 34 - bh, 12, bh); g.globalAlpha = 1; } }
        if (!lit) {
          g.fillStyle = 'rgba(190,206,216,0.26)'; g.fillRect(ix, iy, iw, ih); g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(ix + 20, iy); g.lineTo(ix + 90, iy); g.lineTo(ix + 20, iy + ih); g.lineTo(ix, iy + ih); g.lineTo(ix, iy + 50); g.fill();
          g.fillStyle = i % 2 ? '#3c3632' : '#5b5f62'; [0, 0.34, 0.66, 1].forEach(function (t) { g.fillRect(ix + t * iw - 3, iy - 4, 6, ih + 8); }); g.fillRect(ix - 3, iy - 6, iw + 6, 6); g.fillRect(ix - 3, iy + ih - 2, iw + 6, 20);
          if (i === 2) { g.fillStyle = '#7a1f2a'; for (let q = 0; q < 5; q++) g.fillRect(ix + iw * 0.34 + 4 + q * 16, iy, 14, 46); g.fillStyle = '#f4ead6'; g.font = '800 15px ' + JP; g.textAlign = 'center'; g.fillText('そば', ix + iw * 0.5, iy + 28); }          // のれん
          if (i === 3 || i === 7) { for (let q = 0; q < 9; q++) { g.fillStyle = q % 2 ? '#f2efe6' : (i === 7 ? '#b84a6a' : '#2f6a4a'); g.beginPath(); g.moveTo(x + 8 + q * 27, 66); g.lineTo(x + 35 + q * 27, 66); g.lineTo(x + 33 + q * 27, 96); g.lineTo(x + 6 + q * 27, 96); g.fill(); } }                     // 日よけ
          if (i === 4) { g.fillStyle = '#27406a'; for (let q = 0; q < 6; q++) g.fillRect(ix + 8 + q * 36, iy, 34, 34); g.fillStyle = '#f4ead6'; g.font = '800 20px ' + JP; g.textAlign = 'center'; ['お', 'か', 'し'].forEach(function (t, q) { g.fillText(t, ix + 61 + q * 54, iy + 21); }); }          // のれん（菓子）
          if (i === 5) for (let q = 0; q < 3; q++) for (let k = 0; k < 26; k++) { g.fillStyle = ['#a83a30', '#2f5a8a', '#e8e0d0', '#3f7a52', '#d8b04a', '#6a4a7a'][Math.floor(r() * 6)]; const bh = 22 + r() * 8; g.fillRect(ix + 6 + k * (iw - 12) / 26, iy + 48 + q * 34 - bh, 6.5, bh); }                                                   // 本棚
          if (i === 7) for (let q = 0; q < 46; q++) { g.fillStyle = ['#e86a8a', '#f4c430', '#f6f0f4', '#c2407a', '#5a9a4a', '#4a8a3e'][Math.floor(r() * 6)]; g.beginPath(); g.arc(ix + 8 + r() * (iw - 16), iy + 92 + r() * 58, 5 + r() * 6, 0, 6.3); g.fill(); }                                                                              // 花
          if (i === 1) { g.fillStyle = '#a9adae'; g.fillRect(ix + iw * 0.67, iy, iw * 0.32, ih); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let q = 0; q < 20; q++) g.fillRect(ix + iw * 0.67, iy + q * 8, iw * 0.32, 2); }                                                 // シャッター
        } else { g.fillStyle = '#000'; [0, 0.34, 0.66, 1].forEach(function (t) { g.fillRect(ix + t * iw - 3, iy - 4, 6, ih + 8); }); }
      }
      g.fillStyle = mask ? '#000' : (lit ? '#fff' : '#ffffff'); let fz = 34; g.font = '900 34px ' + JP; while (fz > 20 && g.measureText(NM[i]).width > S - 34) { fz -= 2; g.font = '900 ' + fz + 'px ' + JP; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NM[i], x + S / 2, 42);
      if (!lit && !mask) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 4, 66, S - 8, 5); g.fillStyle = '#6f6c66'; g.fillRect(x, 0, 6, H); }
    }
    return tex(c, true && mode !== 'mask', true);
  }
  const origMaterials = R13.Renderer.prototype._materials;
  R13.Renderer.prototype._materials = function () {
    origMaterials.call(this);
    const M = this.mats;
    try {
      if (M.bldgI) { M.bldgI.map = facade('office', 'base'); M.bldgI.emissiveMap = facade('office', 'lit'); M.bldgI.alphaMap = facade('office', 'mask'); M.bldgI.roughness = 0.82; }
      if (M.shopI) { M.shopI.map = shops('base'); M.shopI.emissiveMap = shops('lit'); M.shopI.alphaMap = shops('mask'); }
    } catch (e) { /* 前の絵のまま */ }
  };

  // ================================================================ 部品をまとめる小道具
  function put(g, own) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    return function (geom, mat, x, y, z, sx, sy, sz, ry) { const m = new THREE.Mesh(geom || box, mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  }
  // 寄棟の屋根（底 w×d、上 tw×td、高さ h。中心が原点、底が y=0）。UV はスレートの段
  function hip(w, d, tw, td, h) {
    const b = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], t = [[-tw / 2, h, td / 2], [tw / 2, h, td / 2], [tw / 2, h, -td / 2], [-tw / 2, h, -td / 2]], pos = [], uv = [];
    for (let i = 0; i < 4; i++) { const a = b[i], c = b[(i + 1) % 4], e = t[(i + 1) % 4], f = t[i], L = Math.hypot(c[0] - a[0], c[2] - a[2]), q = [[a, 0, 0], [c, L, 0], [e, L * 0.8, h * 1.3], [a, 0, 0], [e, L * 0.8, h * 1.3], [f, L * 0.2, h * 1.3]]; q.forEach(function (p) { pos.push(p[0][0], p[0][1], p[0][2]); uv.push(p[1] / 4, p[2] / 4); }); }
    if (tw > 0.05) [[0, 1, 2], [0, 2, 3]].forEach(function (k) { k.forEach(function (i) { pos.push(t[i][0], t[i][1], t[i][2]); uv.push(t[i][0] / 4, t[i][2] / 4); }); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }

  // ================================================================ 文翔館（2階建て）
  const STONE = '#a99d7c', STONE_D = '#877c61', STONE_L = '#bdb190';
  // 石張りの壁：n スパン × 2階。w・h はメートル
  function bunshoFace(w, h, n, ctx, opt) { const a = arguments; return keep('face' + [a[0], a[1], a[2], !!a[3].winter, JSON.stringify(a[4] || 0)].join('|'), function () { return bunshoFace0.apply(null, a); }); }
  function bunshoFace0(w, h, n, ctx, opt) {
    opt = opt || {};
    const PX = 40, W = Math.round(w * PX), H = Math.round(h * PX), c = canvas(W, H), g = c.getContext('2d'), r = rng(Math.round(w * 97 + n)), m = function (v) { return v * PX; }, Y = function (v) { return H - v * PX; };
    g.fillStyle = STONE; g.fillRect(0, 0, W, H);
    // 石の目地とむら
    for (let y = 0; y < H; y += m(0.42)) { const off = Math.round(y / m(0.42)) % 2 ? 0 : m(0.5); for (let x = -m(1) + off; x < W; x += m(1.0)) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(255,246,214,' + (k - 0.5) * 0.24 + ')' : 'rgba(70,60,34,' + (0.5 - k) * 0.22 + ')'; g.fillRect(x, y, m(1.0) - 1, m(0.42) - 1); } g.fillStyle = 'rgba(70,60,38,0.20)'; g.fillRect(0, y, W, 1); }
    weather(g, W, H, r, 1.2, true);
    // 基壇・胴蛇腹（1階と2階のあいだ）・軒の蛇腹
    g.fillStyle = STONE_D; g.fillRect(0, Y(0.95), W, m(0.95)); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, Y(0.95), W, 2);
    g.fillStyle = STONE_L; g.fillRect(0, Y(5.45), W, m(0.36)); g.fillStyle = 'rgba(40,32,16,0.45)'; g.fillRect(0, Y(5.09), W, 3);
    g.fillStyle = STONE_L; g.fillRect(0, Y(h), W, m(0.55)); g.fillStyle = 'rgba(40,32,16,0.5)'; g.fillRect(0, Y(h - 0.55), W, 4); for (let x = 0; x < W; x += m(0.36)) { g.fillStyle = 'rgba(40,32,16,0.35)'; g.fillRect(x, Y(h - 0.60), m(0.18), m(0.16)); }
    const sp = w / n;
    for (let i = 0; i <= n; i++) if (!opt.noPil) { const x = Math.min(W - m(0.5), Math.max(0, m(i * sp) - m(0.25))); g.fillStyle = STONE_L; g.fillRect(x, Y(h - 0.55), m(0.5), m(h - 1.5)); g.fillStyle = 'rgba(50,42,22,0.32)'; g.fillRect(x + m(0.5), Y(h - 0.55), 3, m(h - 1.5)); g.fillStyle = 'rgba(255,248,220,0.35)'; g.fillRect(x, Y(h - 0.55), 2, m(h - 1.5)); }   // 付け柱
    const win = function (cx, y0, ww, hh, arch) {
      const x = m(cx - ww / 2), X = m(ww), y1 = Y(y0 + hh), HH = m(hh);
      g.fillStyle = STONE_L; g.fillRect(x - m(0.2), y1 - m(0.28), X + m(0.4), HH + m(0.44)); g.fillStyle = 'rgba(40,32,16,0.35)'; g.fillRect(x - m(0.2), y1 + HH + m(0.16), X + m(0.4), 3); g.fillRect(x - m(0.2), y1 - m(0.28), X + m(0.4), 2);          // 石の額縁
      g.fillStyle = STONE_L; g.beginPath(); g.moveTo(x + X / 2 - m(0.16), y1 - m(0.36)); g.lineTo(x + X / 2 + m(0.16), y1 - m(0.36)); g.lineTo(x + X / 2 + m(0.1), y1); g.lineTo(x + X / 2 - m(0.1), y1); g.fill();                                                                        // 要石
      g.fillStyle = '#20262b'; g.fillRect(x, y1, X, HH); g.fillStyle = vgrad(g, y1, y1 + HH, [[0, 'rgba(150,168,180,0.65)'], [0.5, 'rgba(80,96,108,0.4)'], [1, 'rgba(20,26,30,0.2)']]); g.fillRect(x, y1, X, HH);
      if (r() < 0.4) { g.fillStyle = 'rgba(232,226,208,0.85)'; g.fillRect(x + 3, y1 + 3, X - 6, HH * (0.3 + r() * 0.45)); }
      g.fillStyle = '#e8e2d0'; g.fillRect(x, y1, X, 3); g.fillRect(x, y1 + HH - 4, X, 4); g.fillRect(x, y1, 3, HH); g.fillRect(x + X - 3, y1, 3, HH); g.fillRect(x + X / 2 - 2, y1, 4, HH); [0.33, 0.62].forEach(function (t) { g.fillRect(x, y1 + HH * t - 1.5, X, 3); });
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y1, X, 4); void arch;
    };
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * sp, ww = Math.min(1.25, sp * 0.42) * (opt.wide || 1);
      if (opt.wide) { [-0.72, 0, 0.72].forEach(function (o) { win(cx + o * ww, 6.35, ww * 0.62, 2.35); if (!opt.noLow) win(cx + o * ww, 1.75, ww * 0.62, 2.35); }); }
      else { win(cx, 6.35, ww, 2.35); if (!opt.noLow || (opt.noLow !== true && !opt.noLow[i])) win(cx, 1.75, ww, 2.35); }
    }
    if (ctx.winter) { g.fillStyle = 'rgba(246,249,252,0.95)'; g.fillRect(0, Y(h), W, 5); g.fillRect(0, Y(5.45), W, 3); g.fillRect(0, Y(0.95), W, 3); }
    return tex(c, true, false);
  }
  // 同じ絵は1度だけ作って使い回す（区間を作り直すたびに増えないように）
  const KEEP = {}; function keep(key, make) { return KEEP[key] || (KEEP[key] = make()); }
  function slateTex(winter) { return keep('slate' + !!winter, function () { return slateTex0(winter); }); }
  function slateTex0(winter) {
    const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rng(66); g.fillStyle = '#50575c'; g.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += 16) for (let x = -16; x < W; x += 24) { const k = r(), o = (y / 16) % 2 ? 12 : 0; g.fillStyle = 'rgb(' + Math.round(70 + k * 26) + ',' + Math.round(77 + k * 26) + ',' + Math.round(82 + k * 26) + ')'; g.fillRect(x + o + 1, y + 1, 22, 14); }
    if (winter) { for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(244,248,252,' + (0.5 + r() * 0.5) + ')'; g.beginPath(); g.ellipse(r() * W, r() * W, 10 + r() * 30, 6 + r() * 16, 0, 0, 6.3); g.fill(); } }
    return tex(c, true, true);
  }
  function clockTex() { return keep('clock', clockTex0); }
  function clockTex0() {
    const c = canvas(128, 128), q = c.getContext('2d'); q.fillStyle = '#f7f4ea'; q.beginPath(); q.arc(64, 64, 60, 0, 6.283); q.fill(); q.strokeStyle = '#3a382f'; q.lineWidth = 8; q.stroke();
    for (let i = 0; i < 12; i++) { q.save(); q.translate(64, 64); q.rotate(i / 12 * 6.283); q.fillStyle = '#1c1c1c'; q.fillRect(-2.5, -52, 5, i % 3 ? 8 : 14); q.restore(); }
    q.strokeStyle = '#1c1c1c'; q.lineCap = 'round'; q.lineWidth = 7; q.beginPath(); q.moveTo(64, 64); q.lineTo(48, 36); q.stroke(); q.lineWidth = 5; q.beginPath(); q.moveTo(64, 64); q.lineTo(92, 34); q.stroke(); return tex(c, true, false);
  }
  /* 寸法（m）：全幅 62（中央棟 17・両端の棟 8.6・あいだの壁 13.9 が左右）、軒の高さ 10.6、中央の壁 12.4、屋根の上端 18、時計塔の先 27 */
  function bunshokan(g, ctx) {
    const winter = ctx.winter, own = ctx.own, std = function (o) { return own(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.88 }, o))); };
    const stone = std({ color: 0xa99d7c }), stoneL = std({ color: 0xbdb190 }), stoneD = std({ color: 0x776d55 }), gate = std({ color: 0x8b8474 }), gateL = std({ color: 0xa09886 }), slate = std({ map: slateTex(winter), roughness: 0.7, side: THREE.DoubleSide }), lead = std({ color: winter ? 0xdfe6ea : 0x5e6662, roughness: 0.55, metalness: 0.3 });
    const iron = std({ color: 0x1d2022, roughness: 0.55, metalness: 0.5 }), white = std({ color: 0xe9e2cc }), tower = std({ color: 0x7c7664 }), wood = std({ color: 0x3a2a20, roughness: 0.6 }), snow = std({ color: 0xf3f6f9 }), B = null, add = put(g, own);
    const face = function (t, w, h, x, y, z, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: t })); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; };
    const E = 10.6, D = 17, wW = 13.9, cW = 17, eW = 8.6, xW = cW / 2 + wW / 2, xE = cW / 2 + wW + eW / 2;
    // 壁（箱）と正面の絵
    add(B, stone, 0, E / 2, -D / 2 - 1.2, 2 * (cW / 2 + wW) + 1, E, D);
    const wing = bunshoFace(wW, E, 4, ctx); face(wing, wW, E, -xW, E / 2, -1.17); face(wing, wW, E, xW, E / 2, -1.17);
    const side = bunshoFace(D + 1.6, E, 4, ctx), end = bunshoFace(eW, E + 0.5, 1, ctx, { wide: 1.9 });
    [-1, 1].forEach(function (sd) {
      add(B, stone, sd * xE, (E + 0.5) / 2, -D / 2 - 0.4, eW, E + 0.5, D + 1.6);
      face(end, eW, E + 0.5, sd * xE, (E + 0.5) / 2, 0.43); face(side, D + 1.6, E, sd * (xE + eW / 2 + 0.03), E / 2, -D / 2 - 0.4, sd * Math.PI / 2);
      // 軒の蛇腹・弓形の破風・寄棟の屋根と先端の飾り
      add(B, stoneL, sd * xE, E + 0.45, -D / 2 - 0.3, eW + 0.7, 0.35, D + 2.2); add(B, stoneL, sd * xE, E + 0.75, -D / 2 - 0.3, eW + 0.3, 0.3, D + 1.8);
      const ped = new THREE.CylinderGeometry(2.3, 2.3, 0.5, 20, 1, false, Math.PI / 2 - 0.95, 1.9); ped.rotateX(Math.PI / 2); ped.rotateZ(Math.PI); add(ped, stoneL, sd * xE, E - 0.7, 0.35);
      const rf = add(hip(eW + 0.2, eW + 0.6, 0.2, 0.2, 4.6), slate, sd * xE, E + 0.9, -eW / 2 + 0.1); void rf; add(B, slate, sd * xE, E + 1.4, -D / 2 - 5, eW - 0.6, 1.2, D - eW);
      add(new THREE.SphereGeometry(0.2, 8, 6), lead, sd * xE, E + 5.6, -eW / 2 + 0.1); add(new THREE.ConeGeometry(0.07, 1.5, 5), iron, sd * xE, E + 6.4, -eW / 2 + 0.1);
      // 石の蛇腹、ゆるいスレート屋根、丸い屋根窓、煙突
      add(B, stoneL, sd * xW, E + 0.1, -0.95, wW, 0.34, 0.7); add(B, stoneL, sd * xW, 5.27, -1.08, wW, 0.24, 0.3); add(B, stoneL, sd * xE, 5.27, 0.5, eW + 0.2, 0.24, 0.3); add(B, stoneD, sd * xW, 0.5, -1.1, wW, 1.0, 0.24); add(B, stoneD, sd * xE, 0.5, 0.48, eW + 0.1, 1.0, 0.24);
      add(hip(wW + 1, D, wW + 1, D * 0.34, 3.0), slate, sd * xW, E + 0.25, -D / 2 - 1.2);
      for (let i = 0; i < 4; i++) {
        const x = sd * xW + (i - 1.5) * wW / 4, z = -3.0;
        add(B, stoneL, x, E + 1.15, z + 0.3, 1.15, 1.2, 1.2); const hd = new THREE.CylinderGeometry(0.62, 0.62, 1.3, 14, 1, false, -Math.PI / 2, Math.PI); hd.rotateX(Math.PI / 2); add(hd, lead, x, E + 1.72, z + 0.32, 1, 1, 1);
        const gl = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), std({ color: 0x2a3238, roughness: 0.2 })); gl.position.set(x, E + 1.42, z + 0.93); g.add(gl);
      }
      add(B, stoneD, sd * (xW + wW * 0.28), E + 3.4, -D / 2 - 1.2, 0.9, 2.4, 1.3); add(B, stoneL, sd * (xW + wW * 0.28), E + 4.65, -D / 2 - 1.2, 1.15, 0.25, 1.55);
    });
    // 中央棟：両わきが厚く、まん中の3スパンが車寄せの上
    const CZ = 1.6, CH = 12.4;
    add(B, stone, 0, CH / 2, CZ - (D + 3) / 2, cW, CH, D + 3);
    const mid = bunshoFace(9.4, E, 3, ctx, { noLow: true }), wn = bunshoFace(3.8, E, 1, ctx, { noPil: true }); face(mid, 9.4, E, 0, E / 2, CZ + 0.03);
    [-1, 1].forEach(function (sd) { add(B, stone, sd * 6.6, CH / 2, CZ + 0.1, 3.8, CH, 1.0); face(wn, 3.8, E, sd * 6.6, E / 2, CZ + 0.63); add(B, stoneL, sd * 4.75, E / 2, CZ + 0.25, 0.42, E, 0.5); add(B, stoneL, sd * 8.4, E / 2, CZ + 0.62, 0.36, E, 0.3); });
    add(B, stoneL, 0, E + 0.1, CZ + 0.2, cW + 0.7, 0.42, 1.8); add(B, stoneL, 0, CH + 0.05, CZ - 1.2, cW + 0.4, 0.3, 4.6); add(B, stoneL, 0, 5.27, CZ + 0.3, cW + 0.1, 0.26, 1.0);
    for (let i = -3; i <= 3; i++) add(B, stoneD, i * 1.5, E + 1.05, CZ + 0.06, 1.0, 0.8, 0.12);                                                                    // 屋根の下の額の羽目
    [-7.9, 7.9].forEach(function (x) { add(new THREE.CylinderGeometry(0.36, 0.2, 0.7, 10), stoneL, x, CH + 0.6, CZ + 0.1); add(new THREE.SphereGeometry(0.3, 10, 8), stoneL, x, CH + 1.1, CZ + 0.1); });
    // 中央の急な寄棟屋根・丸窓・両端のとがった飾り
    const RZ = CZ - 7.2; add(hip(14.2, 13.2, 5.6, 5.2, 5.6), slate, 0, CH + 0.15, RZ); add(B, lead, 0, CH + 5.85, RZ, 5.9, 0.24, 5.5);
    [-2.7, 2.7].forEach(function (x) { add(new THREE.ConeGeometry(0.09, 1.9, 5), iron, x, CH + 6.9, RZ + 2.5); });
    [-3.3, 0, 3.3].forEach(function (x) { const hd = new THREE.CylinderGeometry(0.66, 0.66, 1.5, 16); hd.rotateX(Math.PI / 2); add(hd, stoneL, x, CH + 1.55, RZ + 5.7); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), std({ color: 0x20282e, roughness: 0.2 })); gl.position.set(x, CH + 1.55, RZ + 6.47); g.add(gl); });
    // 時計塔：細い角柱、時計、段のついた笠、小さなドームと飾り
    const TY = CH + 5.9, TZ = RZ + 1.0; add(B, tower, 0, TY + 0.5, TZ, 4.0, 1.0, 4.0); add(B, tower, 0, TY + 2.6, TZ, 3.1, 4.4, 3.1); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { add(B, stoneL, a * 1.5, TY + 2.6, TZ + b * 1.5, 0.42, 4.4, 0.42); }); });
    add(B, stoneL, 0, TY + 4.85, TZ, 3.9, 0.3, 3.9); const cm = std({ map: clockTex(), roughness: 0.5, emissive: 0xfff0c8, emissiveIntensity: ctx.winter ? 0.04 : 0.02 });
    [[0, 1.6, 0], [1.6, 0, Math.PI / 2], [-1.6, 0, -Math.PI / 2]].forEach(function (q) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.06, 28), cm); m.position.set(q[0], TY + 3.35, TZ + q[1]); m.rotation.y = q[2]; g.add(m); });
    add(new THREE.CylinderGeometry(1.35, 1.75, 0.8, 8), lead, 0, TY + 5.4, TZ, 1, 1, 1, Math.PI / 8); add(new THREE.SphereGeometry(1.25, 14, 8, 0, 6.3, 0, Math.PI / 2), lead, 0, TY + 5.8, TZ); add(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 8), stoneL, 0, TY + 7.3, TZ); add(new THREE.SphereGeometry(0.42, 10, 6, 0, 6.3, 0, Math.PI / 2), lead, 0, TY + 7.7, TZ); add(new THREE.ConeGeometry(0.07, 1.8, 5), iron, 0, TY + 8.9, TZ);
    // 車寄せ：4本の柱、梁、手すりのあるバルコニー、奥の扉
    const PZ = CZ + 4.4; [-4.4, -1.55, 1.55, 4.4].forEach(function (x) { add(new THREE.CylinderGeometry(0.36, 0.42, 4.1, 14), stoneL, x, 2.75, PZ - 0.5); add(B, stoneL, x, 0.45, PZ - 0.5, 1.1, 0.7, 1.1); add(B, stoneL, x, 4.9, PZ - 0.5, 1.0, 0.24, 1.0); });
    add(B, stoneL, 0, 5.3, CZ + 2.4, 10.4, 0.62, 4.6); add(B, stoneD, 0, 0.14, CZ + 2.4, 10.8, 0.28, 5.0);
    for (let x = -4.9; x <= 4.9; x += 0.49) add(new THREE.CylinderGeometry(0.075, 0.11, 0.72, 6), stoneL, x, 5.98, PZ + 0.1); add(B, stoneL, 0, 6.42, PZ + 0.1, 10.4, 0.16, 0.34); [-5.0, 5.0].forEach(function (x) { add(B, stoneL, x, 6.1, PZ + 0.1, 0.5, 1.0, 0.5); });
    [-3, 0, 3].forEach(function (x) { add(B, wood, x, 2.0, CZ + 0.08, 1.9, 3.6, 0.12); add(B, stoneD, x, 4.05, CZ + 0.08, 2.3, 0.3, 0.2); });
    if (winter) { add(B, snow, 0, CH + 0.24, CZ - 0.2, cW, 0.12, 2.4); [-1, 1].forEach(function (sd) { add(B, snow, sd * xW, E + 0.32, -0.95, wW, 0.12, 0.6); }); add(B, snow, 0, 6.54, PZ + 0.1, 10.3, 0.1, 0.3); }
    // ---- 前庭：石畳、芝、石塀（腰の高さ）と鉄柵、門柱の灯り
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(74, 23), std({ color: winter ? 0xe9edf0 : 0xb9b2a2, map: ctx.paver || null })); if (plaza.material.map) { const p = plaza.geometry.attributes.uv; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) * 30, p.getY(i) * 9.6); }
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.10, 12); plaza.receiveShadow = true; g.add(plaza);
    const lawn = std({ color: winter ? 0xf2f5f8 : 0x74834a }), FZ = 23.4;
    [-1, 1].forEach(function (sd) {
      const l2 = new THREE.Mesh(new THREE.PlaneGeometry(23, 11), lawn); l2.rotation.x = -Math.PI / 2; l2.position.set(sd * 22.5, 0.15, 12); l2.receiveShadow = true; g.add(l2); add(B, stoneL, sd * 22.5, 0.12, 17.7, 23.3, 0.26, 0.24); add(B, stoneL, sd * 11, 0.12, 12, 0.24, 0.26, 11.4);
      add(B, gate, sd * 23.4, 0.62, FZ, 26.4, 1.24, 0.5); add(B, gateL, sd * 23.4, 1.3, FZ, 26.6, 0.14, 0.64); for (let x = 10.6; x <= 36.4; x += 0.42) add(B, iron, sd * x, 1.72, FZ, 0.035, 0.8, 0.035); add(B, iron, sd * 23.4, 2.0, FZ, 26, 0.05, 0.05);
      for (let x = 10.2; x <= 36.8; x += 5.3) { add(B, gate, sd * x, 1.15, FZ, 0.75, 2.3, 0.75); add(B, gateL, sd * x, 2.38, FZ, 0.95, 0.2, 0.95); }
      // 門：太い門柱（壺形の灯り）と、開いた鉄の扉
      add(B, gate, sd * 4.1, 1.9, FZ, 1.35, 3.8, 1.35); add(B, gateL, sd * 4.1, 3.9, FZ, 1.7, 0.3, 1.7); add(B, gate, sd * 4.1, 0.3, FZ, 1.6, 0.6, 1.6); add(new THREE.CylinderGeometry(0.34, 0.2, 0.75, 10), iron, sd * 4.1, 4.4, FZ); add(new THREE.SphereGeometry(0.3, 12, 8), ctx.globe || white, sd * 4.1, 4.9, FZ);
      add(B, gate, sd * 7.7, 1.55, FZ, 1.0, 3.1, 1.0); add(B, gateL, sd * 7.7, 3.2, FZ, 1.25, 0.22, 1.25);
      for (let x = 4.95; x <= 7.1; x += 0.24) add(B, iron, sd * x, 1.35, FZ + (sd > 0 ? 0 : 0), 0.035, 2.3, 0.035); add(B, iron, sd * 6.0, 2.4, FZ, 2.2, 0.05, 0.05); add(B, iron, sd * 6.0, 0.5, FZ, 2.2, 0.05, 0.05);
    });
    [[-33, 3], [33, 3], [-14, 15], [14, 15]].forEach(function (p, i) { if (ctx.shrub) ctx.shrub(g, p[0], p[1], i < 2 ? 3.4 : 1.5); });
  }

  // ================================================================ 芋煮銀行 本店（架空）
  function bankPod(mode) {
    // 横 12 m × 高さ 22 m
    const W = 768, H = 1408, c = canvas(W, H), g = c.getContext('2d'), r = rng(23), lit = mode === 'lit', m = 64, Y = function (v) { return H - v * m; };
    g.fillStyle = lit ? '#000' : '#15191c'; g.fillRect(0, 0, W, H);
    // 吹き抜けのロビー（0〜12.6 m）：奥の赤茶の縦ルーバーと組子、吊り下げの灯り
    g.fillStyle = vgrad(g, Y(12.6), Y(0), lit ? [[0, '#5a2c14'], [0.55, '#a85a26'], [1, '#e8a860']] : [[0, '#2e1c14'], [0.5, '#5a3320'], [0.8, '#7d4a2a'], [1, '#4a3426']]); g.fillRect(0, Y(12.6), W, 12.6 * m);
    for (let x = 0; x < W; x += 16) { const k = r(); g.fillStyle = lit ? 'rgba(' + (200 + k * 55 | 0) + ',' + (120 + k * 60 | 0) + ',' + (50 + k * 40 | 0) + ',0.7)' : 'rgba(' + (122 + k * 60 | 0) + ',' + (66 + k * 36 | 0) + ',' + (40 + k * 22 | 0) + ',0.85)'; g.fillRect(x + 3, Y(11.8), 8, (4.2 + k * 1.8) * m); }
    g.save(); g.beginPath(); g.rect(0, Y(12.6), W, 3.0 * m); g.clip(); g.strokeStyle = lit ? '#ffc88a' : '#c08a5c'; g.lineWidth = 4;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 20; x++) { const px = x * 40 + (y % 2) * 20, py = Y(12.6) + y * 40; g.strokeRect(px + 5, py + 5, 30, 30); g.beginPath(); g.moveTo(px + 5, py + 20); g.lineTo(px + 20, py + 5); g.lineTo(px + 35, py + 20); g.lineTo(px + 20, py + 35); g.closePath(); g.stroke(); } g.restore();                                          // 組子
    for (let i = 0; i < 9; i++) { const x = 40 + i * 84 + r() * 20, y = Y(7.2 + r() * 2.4); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, Y(9.6), 2, y - Y(9.6)); g.fillStyle = lit ? '#fff2cc' : '#ffdf9a'; g.fillRect(x - 5, y, 12, 46); g.fillStyle = 'rgba(255,220,150,0.25)'; g.beginPath(); g.arc(x + 1, y + 22, 44, 0, 6.3); g.fill(); }
    // 1階：窓口の明かりと人の影
    g.fillStyle = lit ? '#ffe6b4' : vgrad(g, Y(4.4), Y(0), [[0, '#d8b888'], [1, '#6a4e36']]); g.fillRect(0, Y(4.3), W, 2.4 * m); g.fillStyle = lit ? '#7a4a20' : '#4a3222'; g.fillRect(0, Y(1.9), W, 0.9 * m); g.fillStyle = 'rgba(20,16,14,0.8)'; for (let i = 0; i < 6; i++) { const x = 40 + r() * (W - 80); g.beginPath(); g.arc(x, Y(1.75), 8, 0, 6.3); g.fill(); g.fillRect(x - 10, Y(1.62), 20, 1.5 * m); }
    if (!lit) { g.fillStyle = 'rgba(150,172,186,0.20)'; g.fillRect(0, Y(12.6), W, 12.6 * m); g.fillStyle = 'rgba(205,220,230,0.16)'; g.beginPath(); g.moveTo(80, Y(12.6)); g.lineTo(360, Y(12.6)); g.lineTo(120, Y(0)); g.lineTo(-160, Y(0)); g.fill(); g.beginPath(); g.moveTo(560, Y(12.6)); g.lineTo(660, Y(12.6)); g.lineTo(420, Y(0)); g.lineTo(320, Y(0)); g.fill(); }
    // 4・5階：空を映すガラスと、天井の灯り
    for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) { const x = i * 96, y0 = Y(13.1 + f * 3.75 + 3.55), h = 3.4 * m, t = r() * 22 - 11; if (lit) { g.fillStyle = r() > 0.25 ? '#ffeec8' : '#a08a60'; g.fillRect(x + 5, y0 + 8, 88, h * 0.42); continue; }
      g.fillStyle = vgrad(g, y0, y0 + h, [[0, 'rgb(' + (190 + t | 0) + ',' + (206 + t | 0) + ',' + (216 + t | 0) + ')'], [0.6, 'rgb(' + (136 + t | 0) + ',' + (156 + t | 0) + ',' + (170 + t | 0) + ')'], [1, 'rgb(' + (98 + t | 0) + ',' + (116 + t | 0) + ',' + (130 + t | 0) + ')']]); g.fillRect(x, y0, 96, h); g.fillStyle = 'rgba(255,240,200,0.55)'; [0.25, 0.7].forEach(function (q) { g.fillRect(x + 96 * q, y0 + 26, 14, 5); }); }
    // 黒い枠：方立 1.5 m ごと、階の帯、1階の柱、笠木
    g.fillStyle = lit ? '#000' : '#0f1214'; for (let i = 0; i < 8; i++) g.fillRect(i * 96 - 3, 0, 7, H); [4.5, 8.5, 12.6, 16.7].forEach(function (v, i) { g.fillRect(0, Y(v + (i === 2 ? 0.55 : 0.25)), W, (i === 2 ? 0.55 : 0.28) * m); }); [6.5, 10.5].forEach(function (v) { g.fillRect(0, Y(v), W, 5); }); [0, 384].forEach(function (x) { g.fillRect(x - 22, Y(4.5), 44, 4.5 * m); }); g.fillRect(0, 0, W, 1.45 * m);
    if (!lit) { g.fillStyle = 'rgba(160,176,186,0.5)'; for (let i = 0; i < 8; i++) g.fillRect(i * 96 - 3, 0, 1.5, H); g.fillRect(0, 1.45 * m - 3, W, 3); }
    return tex(c, true, true);
  }
  function bankTower(mode) {
    const W = 256, H = 256, c = canvas(W, H), g = c.getContext('2d'), lit = mode === 'lit', r = rng(9); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2; i++) { const x = i * 128, t = i * 10; if (lit) { g.fillStyle = r() > 0.4 ? '#ffeec8' : '#5a5040'; g.fillRect(x + 4, 44, 120, 70); continue; }
      g.fillStyle = vgrad(g, 0, H, [[0, '#dfe5e8'], [0.09, '#dfe5e8'], [0.1, 'rgb(' + (196 - t) + ',' + (212 - t) + ',' + (222 - t) + ')'], [0.7, 'rgb(' + (124 - t) + ',' + (146 - t) + ',' + (162 - t) + ')'], [0.84, '#5f7080'], [0.85, '#46525c'], [1, '#525e68']]); g.fillRect(x, 0, 128, H); g.fillStyle = 'rgba(255,244,214,0.5)'; g.fillRect(x + 12, 46, 100, 5); }
    if (!lit) { g.fillStyle = '#c9d0d4'; g.fillRect(0, 0, 4, H); g.fillRect(127, 0, 3, H); g.fillStyle = '#f2f5f6'; g.fillRect(0, 0, W, 14); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 14, W, 8); }
    return tex(c, true, true);
  }
  // 芋煮の鍋のマーク
  function potMark(g, cx, cy, r) {
    g.fillStyle = '#f0a81e'; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.strokeStyle = '#fff3d0'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(cx, cy, r * 0.93, 0, 6.29); g.stroke();
    g.fillStyle = '#e9d8b8'; [[-0.28, 0.02], [0.02, -0.06], [0.30, 0.03]].forEach(function (q) { g.beginPath(); g.ellipse(cx + q[0] * r, cy + q[1] * r, r * 0.19, r * 0.15, 0, 0, 6.29); g.fill(); }); g.fillStyle = '#6fa04a'; [[-0.12, -0.05], [0.18, 0.0]].forEach(function (q) { g.fillRect(cx + q[0] * r, cy + q[1] * r, r * 0.16, r * 0.07); });
    g.fillStyle = '#241c18'; g.beginPath(); g.moveTo(cx - r * 0.68, cy + r * 0.10); g.lineTo(cx + r * 0.68, cy + r * 0.10); g.quadraticCurveTo(cx + r * 0.62, cy + r * 0.66, cx, cy + r * 0.66); g.quadraticCurveTo(cx - r * 0.62, cy + r * 0.66, cx - r * 0.68, cy + r * 0.10); g.fill(); g.fillRect(cx - r * 0.76, cy + r * 0.05, r * 1.52, r * 0.10);
    g.strokeStyle = '#fff'; g.lineWidth = r * 0.085; g.lineCap = 'round'; [-0.27, 0, 0.27].forEach(function (d) { g.beginPath(); g.moveTo(cx + d * r, cy - r * 0.24); g.bezierCurveTo(cx + (d - 0.15) * r, cy - r * 0.40, cx + (d + 0.15) * r, cy - r * 0.52, cx + d * r, cy - r * 0.70); g.stroke(); });
  }
  function bankSign(kind) {
    if (kind === 'mark') { const c = canvas(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256); potMark(g, 128, 128, 122); return tex(c, true, false); }
    if (kind === 'pylon') { const c = canvas(192, 896), g = c.getContext('2d'); g.fillStyle = '#0f1720'; g.fillRect(0, 0, 192, 896); g.fillStyle = '#f0a81e'; g.fillRect(0, 0, 192, 10); g.fillRect(0, 886, 192, 10); potMark(g, 96, 112, 78); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 140px ' + JP; ['芋', '煮', '銀', '行'].forEach(function (k, i) { g.fillText(k, 96, 288 + i * 156); }); return tex(c, true, false); }
    const W = 2048, H = 400, c = canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#0f1720'; g.fillRect(0, 0, W, H); g.fillStyle = '#f0a81e'; g.fillRect(0, H - 16, W, 16); potMark(g, 420, 192, 150);
    g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '900 232px ' + JP; g.fillText('芋煮銀行', 640, 178, 1000); g.fillStyle = '#f0c060'; g.font = '800 54px sans-serif'; g.fillText('IMONI BANK', 650, 330); return tex(c, true, false);
  }
  function steamTex() { const c = canvas(128, 256), g = c.getContext('2d'), r = rng(3); for (let i = 0; i < 60; i++) { const t = r(), x = 64 + (r() - 0.5) * (24 + (1 - t) * 70), y = 20 + t * 220, q = 14 + r() * 26, a = 0.16 * Math.min(1, t * 1.6) * (y > 200 ? 0.6 : 1), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); } return tex(c, true, false); }
  function mats(self) {
    const M = self.mats; if (M.heroBankPod) return M;
    M.heroBankPod = new THREE.MeshStandardMaterial({ map: bankPod('base'), emissiveMap: bankPod('lit'), emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.16, metalness: 0.25 }); M.heroBankPod.envMapIntensity = 0.8;
    M.heroBankTow = new THREE.MeshStandardMaterial({ map: bankTower('base'), emissiveMap: bankTower('lit'), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.14, metalness: 0.4 });
    M.heroSign = new THREE.MeshStandardMaterial({ map: bankSign('sign'), emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide }); M.heroSign.emissiveMap = M.heroSign.map;
    M.heroPylon = new THREE.MeshStandardMaterial({ map: bankSign('pylon'), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.5 }); M.heroPylon.emissiveMap = M.heroPylon.map;
    M.heroMark = new THREE.MeshStandardMaterial({ map: bankSign('mark'), emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }); M.heroMark.emissiveMap = M.heroMark.map;
    M.steam = new THREE.MeshBasicMaterial({ map: steamTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 });
    M.potIron = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.42, metalness: 0.65 }); M.potGold = new THREE.MeshStandardMaterial({ color: 0xd8a02c, roughness: 0.3, metalness: 0.8 }); M.potSoup = new THREE.MeshStandardMaterial({ color: 0x7a4418, roughness: 0.25 }); M.potImo = new THREE.MeshStandardMaterial({ color: 0xe6d8bc, roughness: 0.7 }); M.potGreen = new THREE.MeshStandardMaterial({ color: 0x6f9a44, roughness: 0.7 }); M.plinth = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.8 });
    ['fin', 'white', 'tan', 'dark'].forEach(function (k) { M['hero_' + k] = new THREE.MeshStandardMaterial({ map: hall(k, 'base'), emissiveMap: hall(k, 'lit'), emissive: 0xffffff, emissiveIntensity: 0, roughness: k === 'white' ? 0.3 : 0.75, metalness: k === 'white' ? 0.2 : 0.05 }); });
    M.heroEnd = {}; [['dark', 0x3a3f45], ['tan', 0xb48c50], ['fin', 0x9a9894], ['white', 0xdfe3e5]].forEach(function (q) { M.heroEnd[q[0]] = new THREE.MeshStandardMaterial({ color: q[1], map: endWall(), roughness: 0.85 }); });
    return M;
  }
  // 妻の壁：コンクリートのパネル、雨だれ、階段室の小窓
  let ENDT = null;
  function endWall() {
    if (ENDT) return ENDT; const W = 512, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = rng(88); g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, W, H); weather(g, W, H, r, 1.6, true);
    for (let f = 0; f < 8; f++) { g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(0, f * 128, W, 3); for (let i = 0; i < 4; i++) { if (r() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i * 128, f * 128, 128, 128); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i * 128, f * 128, 2, 128); } g.fillStyle = '#4a545c'; g.fillRect(216, f * 128 + 44, 80, 42); g.fillStyle = '#9aa8b2'; g.fillRect(219, f * 128 + 47, 36, 36); g.fillRect(258, f * 128 + 47, 35, 36); }
    ENDT = tex(c, true, true); return ENDT;
  }
  // 大きな鍋（モニュメントと、ゲームの「芋煮の鍋」で共用）。r＝半径
  function pot(M, r, steam) {
    const g = new THREE.Group(), prof = [[0, 0], [0.55, 0.02], [0.86, 0.16], [1.0, 0.42], [1.02, 0.62], [1.1, 0.66], [1.1, 0.72], [0.98, 0.72], [0.94, 0.6]].map(function (p) { return new THREE.Vector2(p[0] * r, p[1] * r); });
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), M.potIron)); const band = new THREE.Mesh(new THREE.TorusGeometry(1.03 * r, 0.03 * r, 8, 36), M.potGold); band.rotation.x = Math.PI / 2; band.position.y = 0.52 * r; g.add(band);
    const sp = new THREE.Mesh(new THREE.CircleGeometry(0.95 * r, 28), M.potSoup); sp.rotation.x = -Math.PI / 2; sp.position.y = 0.61 * r; g.add(sp); g.userData.soup = sp;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 9) * 0.76 * r, m = new THREE.Mesh(new THREE.SphereGeometry(0.15 * r, 10, 7), i % 3 === 2 ? M.potGreen : M.potImo); m.scale.set(1, 0.7, i % 3 === 2 ? 0.45 : 0.9); m.position.set(Math.cos(a) * d, 0.63 * r, Math.sin(a) * d); g.add(m); }
    [-1, 1].forEach(function (sd) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2 * r, 0.045 * r, 8, 16, Math.PI), M.potIron); h.position.set(sd * 1.06 * r, 0.66 * r, 0); h.rotation.y = Math.PI / 2; g.add(h); });
    if (steam) for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7 * r, 3.0 * r), M.steam); m.position.y = 2.1 * r; m.rotation.y = i * Math.PI / 2; m.renderOrder = 3; g.add(m); }
    g.traverse(function (o) { if (o.isMesh && o.material !== M.steam) o.castShadow = true; }); return g;
  }
  function geomOf(pos, uv, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // 点の並び（上から見て時計回りでも反時計回りでも）に沿って壁を立てる
  function wall(ring, closed, y0, y1, uw, uh, off, ustart) {
    let ar = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; ar += a.x * b.z - b.x * a.z; }
    const sgn = ar > 0 ? 1 : -1, pos = [], uv = [], idx = []; let acc = ustart || 0; const n = closed ? ring.length : ring.length - 1;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue; const nx = (b.z - a.z) / L * sgn, nz = -(b.x - a.x) / L * sgn, ox = nx * (off || 0), oz = nz * (off || 0), k = pos.length / 3;
      pos.push(a.x + ox, y0, a.z + oz, b.x + ox, y0, b.z + oz, b.x + ox, y1, b.z + oz, a.x + ox, y1, a.z + oz); const u0 = acc / uw, u1 = (acc + L) / uw; acc += L; uv.push(u0, 0, u1, 0, u1, (y1 - y0) / uh, u0, (y1 - y0) / uh);
      if (sgn > 0) idx.push(k, k + 2, k + 1, k, k + 3, k + 2); else idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    return geomOf(pos, uv, idx);
  }
  function lid(ring, y, mat) {
    const pts = ring.map(function (p) { return new THREE.Vector2(p.x, p.z); }), tris = THREE.ShapeUtils.triangulateShape(pts, []), pos = [], idx = []; ring.forEach(function (p) { pos.push(p.x, y, p.z); });
    tris.forEach(function (t) { const a = ring[t[0]], b = ring[t[1]], c = ring[t[2]], ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z); if (ny > 0) idx.push(t[0], t[1], t[2]); else idx.push(t[0], t[2], t[1]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  // B：{ s0（交差点側）, s1, depth, R, podH, tw{s0,s1,l0,l1}, towH }。s0 の角（通りと交差点の角）が丸い
  function bank(self, group, B, edgeOf) {
    const M = mats(self), winter = self.season === 'winter', sm = (B.s0 + B.s1) / 2, F = edgeOf(sm, 1) + 5.6, y0 = R13.Renderer.groundY(sm, F) - 0.05, W = function (s, lat) { const p = RT.pointAt(s, lat); return { x: p.x, z: p.z }; };
    const ring = [W(B.s1, F)]; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 - i / 14 * Math.PI / 2; ring.push(W(B.s0 + B.R + Math.cos(a) * B.R, F + B.R + Math.sin(a) * B.R)); } ring.push(W(B.s0, F + B.depth), W(B.s1, F + B.depth));
    const mesh = function (g, m) { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; group.add(o); return o; }, roof = new THREE.MeshStandardMaterial({ color: winter ? 0xeaeff2 : 0x74787c, roughness: 0.9 }), black = new THREE.MeshStandardMaterial({ color: 0x14181b, roughness: 0.4, metalness: 0.4 });
    mesh(wall(ring, true, y0, y0 + B.podH, 12, 22), M.heroBankPod); group.add(lid(ring, y0 + B.podH - 0.5, roof));
    const T = B.tw, tr = [W(T.s1, F + T.l0), W(T.s0, F + T.l0), W(T.s0, F + T.l1), W(T.s1, F + T.l1)]; mesh(wall(tr, true, y0 + B.podH - 0.6, y0 + B.towH, 3, 4), M.heroBankTow); group.add(lid(tr, y0 + B.towH - 0.3, roof));
    const h00 = RT.pointAt(B.s0, F).h;
    // 看板：丸い角にそって曲げて付ける（走ってくる車の正面を向く）。中央＝角
    const a0 = []; for (let i = 3; i <= 36; i++) { let s, l; const t = i / 14; if (t < 0) { s = B.s0 + B.R - t * 14 * 0.7; l = F; } else if (t > 1) { s = B.s0; l = F + B.R + (t - 1) * 14 * 0.7; } else { const a = -Math.PI / 2 - t * Math.PI / 2; s = B.s0 + B.R + Math.cos(a) * B.R; l = F + B.R + Math.sin(a) * B.R; } a0.push(W(s, l)); }
    let len = 0; for (let i = 0; i + 1 < a0.length; i++) len += Math.hypot(a0[i + 1].x - a0[i].x, a0[i + 1].z - a0[i].z);
    const c = W(sm, F + B.depth / 2), mk = function (y1, y2, off, mat, flip) { const pos = [], uv = [], idx = []; let acc = 0; a0.forEach(function (p, i) { const q = a0[Math.min(a0.length - 1, i + 1)], o = a0[Math.max(0, i - 1)], tx = q.x - o.x, tz = q.z - o.z, L = Math.hypot(tx, tz) || 1; let nx = tz / L, nz = -tx / L; if (nx * (p.x - c.x) + nz * (p.z - c.z) < 0) { nx = -nx; nz = -nz; } if (i > 0) acc += Math.hypot(p.x - o.x, p.z - o.z) / (i === a0.length - 1 ? 1 : 1); const u = Math.max(0.002, Math.min(0.998, 0.5 + (acc - len * 0.50) / ((y2 - y1) * 5.12))); pos.push(p.x + nx * off, y1, p.z + nz * off, p.x + nx * off, y2, p.z + nz * off); uv.push(flip ? 1 - u : u, 0, flip ? 1 - u : u, 1); }); for (let i = 0; i + 1 < a0.length; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } return new THREE.Mesh(geomOf(pos, uv, idx), mat); };
    // 上段：遠くから読める大きな看板。下段：ひさしの上の帯看板（交差点で止まったときも、画面の上の表示に隠れない高さ）
    group.add(mk(y0 + 11.4, y0 + 17.0, 0.35, M.heroSign, false)); group.add(mk(y0 + 4.5, y0 + 6.9, 0.55, M.heroSign, false)); void len;
    // 歩道ぎわの自立看板（縦書き）
    { const v = W(B.s0 + 0.4, F - 2.6), pl2 = mesh(new THREE.BoxGeometry(1.7, 7.4, 0.5), black); pl2.position.set(v.x, y0 + 3.75, v.z); pl2.rotation.y = -h00; const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 7.0), M.heroPylon); fr.position.set(v.x - Math.sin(h00) * 0.27, y0 + 3.8, v.z + Math.cos(h00) * 0.27); fr.rotation.y = -h00; group.add(fr); }
    // 高層棟の南の壁の大きなマーク
    const h0 = RT.pointAt(B.s0, F).h, fw = { x: Math.sin(h0), z: -Math.cos(h0) }, q = W(T.s0 - 0.35, F + (T.l0 + T.l1) / 2), mk2 = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), M.heroMark); mk2.position.set(q.x, y0 + B.towH - 6.4, q.z); mk2.rotation.y = Math.atan2(-fw.x, -fw.z); group.add(mk2);
    const mc = W((T.s0 + T.s1) / 2, F + (T.l0 + T.l1) / 2), me = mesh(new THREE.BoxGeometry(12, 3.4, 26), roof); me.position.set(mc.x, y0 + B.towH + 1.4, mc.z);
    // ひさしと、角の広場の大鍋（湯気）
    const pc = W(B.s0 + 1.9, F + 1.9), pl = mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.7, 28), M.plinth); pl.position.set(pc.x, y0 + 0.4, pc.z); const pt = pot(M, 1.55, true); pt.position.set(pc.x, y0 + 0.74, pc.z); group.add(pt);
    const can = mesh(new THREE.BoxGeometry(3.4, 0.22, 12), black), cp = W(B.s0 + B.R + 9, F - 1.2); can.position.set(cp.x, y0 + 4.6, cp.z); can.rotation.y = -h0;
  }

  // ================================================================ 実写の通りを手本にした建物（名前なし）
  // 1枚 = 12 m × 8 階（28 m）
  function hall(kind, mode) {
    const W = 512, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = rng(kind.length * 53 + 5), rl = rng(5), lit = mode === 'lit', F = H / 8; g.fillStyle = lit ? '#000' : { fin: '#8f8d8a', white: '#cfd6da', tan: '#c49a58', dark: '#2c3034' }[kind]; g.fillRect(0, 0, W, H); if (!lit) weather(g, W, H, r, 1, kind !== 'white');
    for (let f = 0; f < 8; f++) {
      const y = H - (f + 1) * F, gl = f === 0;
      if (kind === 'fin') { for (let i = 0; i < 6; i++) { const x = i * W / 6; if (lit) { if (rl() > 0.5) { g.fillStyle = '#ffe6b4'; g.fillRect(x + 10, y + 20, W / 6 - 20, F * 0.5); } } else pane(g, x + 4, y + 12, W / 6 - 8, F - 26, r, true); } }
      else if (kind === 'white') { for (let i = 0; i < 6; i++) { const x = i * W / 6; if (lit) { if (rl() > 0.45) { g.fillStyle = '#fff0d0'; g.fillRect(x + 8, y + 18, W / 6 - 16, F * 0.45); } } else { const t = r() * 14; g.fillStyle = vgrad(g, y, y + F, [[0, 'rgb(' + (186 + t | 0) + ',' + (204 + t | 0) + ',' + (210 + t | 0) + ')'], [1, 'rgb(' + (126 + t | 0) + ',' + (148 + t | 0) + ',' + (158 + t | 0) + ')']]); g.fillRect(x + 5, y + 6, W / 6 - 10, F - 12); } } }
      else if (kind === 'tan') { if (lit) { for (let i = 0; i < 6; i++) if (rl() > 0.5) { g.fillStyle = '#ffe2a8'; g.fillRect(i * W / 6 + 4, y + 26, W / 6 - 8, F * 0.4); } } else { g.fillStyle = '#23211f'; g.fillRect(0, y + 14, W, F * 0.66); for (let i = 0; i < 8; i++) pane(g, i * 64 + 3, y + 30, 58, F * 0.42, r, true); g.fillStyle = '#5a4a34'; g.fillRect(0, y + 8, W, 12); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, y + 20, W, 8); } }
      else { for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { if (lit) continue; const k = r(); g.fillStyle = k > 0.75 ? '#5a6066' : (k > 0.4 ? '#363b40' : '#22262a'); g.fillRect(i * 64 + 2, y + j * F / 3 + 2, 60, F / 3 - 4); } if (!lit && f % 2 && f > 0) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, y + F * 0.62, W, F * 0.3); g.fillStyle = '#6a7076'; for (let x = 0; x < W; x += 12) g.fillRect(x, y + F * 0.62, 2, F * 0.3); } }
      if (gl) { { g.fillStyle = lit ? '#000' : '#1b2024'; g.fillRect(0, y, W, F);      // 1階のロビー：夜も中の人かげ・植木・机が見えるように、昼と同じ絵を暖かい光で描く
         for (let i = 0; i < 4; i++) { const x = i * 128 + 6, w = 116, y1 = y + 20, h = F - 22; g.fillStyle = vgrad(g, y1, y1 + h, lit ? [[0, '#f2cf92'], [0.35, '#bd8a50'], [0.75, '#6e4a2a'], [1, '#2e2016']] : [[0, '#d9c49a'], [0.35, '#a5895f'], [0.75, '#6a5640'], [1, '#3b332b']]); g.fillRect(x, y1, w, h); g.fillStyle = '#fff4d6'; g.fillRect(x + 14, y1 + 6, 26, 4); g.fillRect(x + 72, y1 + 6, 26, 4);
        g.fillStyle = 'rgba(40,30,22,0.75)'; if (i % 2) { g.fillRect(x + 8, y1 + h * 0.62, 60, h * 0.38); g.beginPath(); g.arc(x + 88, y1 + h * 0.52, 7, 0, 6.3); g.fill(); g.fillRect(x + 80, y1 + h * 0.58, 17, h * 0.42); } else { g.fillStyle = 'rgba(52,84,48,0.85)'; g.beginPath(); g.ellipse(x + 24, y1 + h * 0.6, 14, 22, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(40,30,22,0.7)'; g.fillRect(x + 17, y1 + h * 0.8, 14, h * 0.2); g.fillRect(x + 54, y1 + h * 0.70, 52, 5); g.fillRect(x + 58, y1 + h * 0.72, 4, h * 0.28); g.fillRect(x + 98, y1 + h * 0.72, 4, h * 0.28); }
        if (!lit) { g.fillStyle = 'rgba(176,200,214,0.30)'; g.fillRect(x, y1, w, h); g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(x + 10, y1); g.lineTo(x + 46, y1); g.lineTo(x + 6, y1 + h); g.lineTo(x, y1 + h); g.lineTo(x, y1 + 30); g.fill(); } g.fillStyle = lit ? '#14100c' : '#7d858a'; g.fillRect(x + w / 2 - 2, y1, 4, h); g.fillRect(x, y1 + h * 0.24, w, 3); } } }
    }
    if (!lit && kind === 'fin') { for (let x = 0; x < W; x += 21) { const k = r(); if (k < 0.12) continue; const t = 140 + r() * 50 | 0; g.fillStyle = 'rgb(' + t + ',' + (t - 2) + ',' + (t - 6) + ')'; g.fillRect(x, 0, 8, H - F * 0.95); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 8, 0, 4, H - F * 0.95); } }
    if (!lit && kind === 'white') { g.fillStyle = '#eef2f3'; for (let i = 0; i <= 6; i++) g.fillRect(i * W / 6 - 5, 0, 10, H - F); }
    return tex(c, true, true);
  }
  // b：{ s0, s1, side, back, d, h, kind, end（妻の壁の色）}
  function building(self, group, b, edgeOf) {
    const M = mats(self), winter = self.season === 'winter', sm = (b.s0 + b.s1) / 2, F = edgeOf(sm, b.side) + 6.0 + (b.back || 0), y0 = R13.Renderer.groundY(sm, b.side * F) - 0.05, W = function (s, l) { const p = RT.pointAt(s, b.side * l); return { x: p.x, z: p.z }; };
    const A = W(b.s0, F), B2 = W(b.s1, F), C = W(b.s1, F + b.d), D = W(b.s0, F + b.d), mat = M['hero_' + b.kind], endM = M.heroEnd[b.kind], roof = new THREE.MeshStandardMaterial({ color: winter ? 0xeaeff2 : 0x74787c, roughness: 0.9 });
    const add = function (r, m, solid) { let ar = 0; const full = [A, B2, C, D]; for (let i = 0; i < 4; i++) { const p = full[i], q = full[(i + 1) % 4]; ar += p.x * q.z - q.x * p.z; } const p = r[0], q = r[1], L = Math.hypot(q.x - p.x, q.z - p.z), k = ar > 0; const g = geomOf([p.x, y0, p.z, q.x, y0, q.z, q.x, y0 + b.h, q.z, p.x, y0 + b.h, p.z], [0, 0, L / 12, 0, L / 12, b.h / 28, 0, b.h / 28], k ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); void solid; };
    add([A, B2], mat); add([C, D], mat); add([B2, C], b.endGlass ? mat : endM); add([D, A], b.endGlass ? mat : endM); group.add(lid([A, B2, C, D], y0 + b.h, roof));
    // 屋上の縁と機械室
    const c = W(sm, F + b.d / 2), m = new THREE.Mesh(new THREE.BoxGeometry(b.d * 0.4, 3, (b.s1 - b.s0) * 0.4), roof); m.position.set(c.x, y0 + b.h + 1.5, c.z); m.rotation.y = -RT.pointAt(sm, 0).h; m.castShadow = true; group.add(m);
  }
  R13.hero = { util: { rng: rng, canvas: canvas, tex: tex, vgrad: vgrad, weather: weather, pane: pane, lid: lid, JP: JP }, facade: facade, bunshokan: bunshokan, bank: bank, building: building, pot: pot, mats: mats, potMark: potMark };
})(typeof window !== 'undefined' ? window : globalThis);
