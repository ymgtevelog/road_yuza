/* city.js — 山形市の中心部を、実際に走ったドラレコ動画をもとに作り込む（1.0.0）
   ・七日町大通り（スタート〜文翔館前）：一方通行の2車線。左に赤茶色の自転車レーン（白い自転車マークと赤い矢印）、右に細い赤茶の帯、
     車道と歩道の境に白黒のボラード、タイル張りの広い歩道と点字ブロック、街路樹、2灯の装飾街路灯と花笠まつりのフラッグ。電線はない。
     沿道は3〜9階の店舗ビル（タイル・れんが色・ガラス張り）に20階を超えるマンションが混じり、1階は店、袖看板が並ぶ。
   ・文翔館前：正面に文翔館（旧山形県庁舎）。交差点の左の角に大きなヒマラヤスギと植え込み。左折の矢印。
   ・文翔館の西（官庁街）：左に斜め格子の庁舎とガラス張りのビル、右に文翔館の敷地の杉並木と生け垣。路面に青い自転車の矢羽根。
   ・歩道を歩く人、自転車レーンを走る自転車、赤信号で横断歩道を渡る人（見た目だけ。運転の判定には関わらない）。
   建物の名前・看板の文字はゲーム用の架空のものです。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE || !R13.route) return;
  const RT = R13.route, P = R13.Renderer.prototype, LS = R13.landscape;
  const JP = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  const T0 = RT.TURNS[0];                                   // 文翔館前の左折
  const NANOKA = { a: -620, b: T0.start - 1 };              // 七日町大通り（作り込む範囲）
  const CIVIC = { a: T0.end + 1, b: 2150 };                 // 文翔館の西の官庁街
  // 芋煮銀行 本店（架空）：文翔館の一つ手前の交差点を越えた右の角。角の丸いガラスの低層棟が、走ってくる車の正面を向く
  const BSIG = (function () { let q = null; RT.SIGNALS.forEach(function (g) { if (!g.turn && g.s < T0.start && (!q || g.s > q.s)) q = g; }); return q.s; })();
  const BANK = { s0: BSIG + 25, s1: BSIG + 97, depth: 36, R: 10, podH: 22, tw: { s0: BSIG + 36, s1: BSIG + 88, l0: 9, l1: 33 }, towH: 56 };
  // カラオケ こまいぬ（架空）の入ったマンション：芋煮銀行の向かい、交差点を越えた左の角（city-karaoke.js）
  const KARA = { s0: BSIG + 21.5, s1: BSIG + 74, depth: 30 };
  // 実写の通りにある建物を手本にした、名前のない建物（city-hero.js が描く）
  const STREET = [
    { side: -1, s0: BSIG + 78, s1: BSIG + 106, d: 24, h: 17, kind: 'dark', end: 0x2f3338, endGlass: true },
    { side: -1, s0: BSIG + 111, s1: BSIG + 147, d: 20, h: 35, back: 6, kind: 'tan', end: 0xb48c50 },
    { side: 1, s0: BSIG + 102, s1: BSIG + 134, d: 22, h: 28, kind: 'fin', end: 0x8f8d8a },
    { side: 1, s0: BSIG + 139, s1: BSIG + 162, d: 20, h: 39, kind: 'white', end: 0xdfe3e5, endGlass: true }
  ];
  const SIG = RT.SIGNALS.filter(function (g) { return !g.turn && g.s > NANOKA.a - 30 && g.s < CIVIC.b; });   // 交差点（横の道）
  function zone(s) { return (s >= NANOKA.a && s < NANOKA.b) ? 'nanoka' : ((s >= CIVIC.a && s < CIVIC.b) ? 'civic' : null); }
  // 七日町〜官庁街：沿道の建物・街路樹・街路灯はこのファイルで描く（renderer の汎用の街並みは置かない）
  function core(s) { return s >= NANOKA.a && s < CIVIC.b; }
  // 中心市街地は電線を地中化（電柱なし）
  function noWires(s) { return s > -1900 && s < CIVIC.b; }
  function crossStreet(s, pad) { pad = pad || 0; for (const g of SIG) if (s > g.s + 2 - pad && s < g.s + 21 + pad) return g; return null; }
  // 芋煮交通のバス停のまわり（バスが寄って止まり、人が乗り降りする所）には、ボラード・木・街路灯・ベンチを置かない
  function busBay(s, side, pad) { const L = R13.bus ? R13.bus.STOPS : []; pad = pad || 0; for (const q of L) { const d = q.side < 0 ? q.s - s : s - q.s; if (q.side === side && d > -2.5 - pad && d < 10.5 + pad) return true; } return false; }
  function crossOverlap(a, b) { for (const g of SIG) if (a < g.s + 21 && b > g.s + 2) return g; return null; }
  // 文翔館前の交差点（T字路）。x7：七日町の右端（道路の基準線）、zEW：東西の道の中心、y：路面の高さ
  const J = (function () {
    const a = RT.pointAt(T0.start, 0), ax = a.x, az = a.z, ay = a.y;
    const b = RT.pointAt(T0.end + 0.01, 0);
    return { x7: ax, zS: az, zEW: b.z, xW: b.x, y: (ay + b.y) / 2, hw: 7, sh: RT.SHOULDER };
  })();
  // 文翔館の前庭の正面（七日町大通りの中心線の正面、交差点から少し奥）
  function bunshokanAt() { return { x: J.x7 - 3.5, y: J.y - 0.1, z: J.zS - 62 }; }
  // 交差点の外側（右）の地面は city.js の路面と歩道に置きかえる
  function freeClip(s, side) { return (side > 0 && s > T0.start - 1 && s < T0.end + 6) ? 0.6 : null; }

  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, repeat) {
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // ================================================================ 質感（キャンバス）
  // 歩道：30 cm 角のタイル（2.4 m で 8 枚）。ところどころ色違い
  function paverTex() {
    const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rng(31);
    g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, W, W);
    const n = 8, q = W / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = r(), v = 168 + Math.floor(r() * 26), warm = k > 0.86 ? 14 : (k > 0.78 ? -14 : 0);
      g.fillStyle = 'rgb(' + (v + warm) + ',' + (v + warm * 0.6) + ',' + (v - 6) + ')';
      g.fillRect(x * q + 1.5, y * q + 1.5, q - 3, q - 3);
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(80,76,70,' + (0.05 + r() * 0.08) + ')'; g.fillRect(x * q + 2 + r() * (q - 4), y * q + 2 + r() * (q - 4), 1.5, 1.5); }
    }
    g.fillStyle = 'rgba(60,58,54,0.35)';
    for (let i = 0; i <= n; i++) { g.fillRect(i * q - 0.8, 0, 1.6, W); g.fillRect(0, i * q - 0.8, W, 1.6); }
    return tex(c, true, true);
  }
  // 街区の舗装（駐車場・建物の足もと）：灰色のアスファルトとコンクリートの目地
  function urbanTex() {
    const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rng(52), img = g.createImageData(W, W);
    for (let i = 0; i < W * W; i++) { const n = (r() - 0.5) * 22; img.data[i * 4] = 118 + n; img.data[i * 4 + 1] = 118 + n; img.data[i * 4 + 2] = 116 + n; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(70,70,68,0.35)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1, 0, 2, W); g.fillRect(0, i * 64 - 1, W, 2); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(60,60,58,' + (0.08 + r() * 0.1) + ')'; g.beginPath(); g.ellipse(r() * W, r() * W, 6 + r() * 20, 4 + r() * 12, r() * 3, 0, 6.3); g.fill(); }
    return tex(c, true, true);
  }
  // 自転車レーンのカラー舗装：赤茶色、骨材のつぶつぶ
  function bikeLaneTex() {
    const W = 128, c = canvas(W, W), g = c.getContext('2d'), r = rng(44), img = g.createImageData(W, W);
    for (let i = 0; i < W * W; i++) {
      const n = (r() - 0.5) * 26, sp = r() < 0.05 ? 24 : 0;
      img.data[i * 4] = 128 + n + sp; img.data[i * 4 + 1] = 62 + n * 0.6 + sp * 0.7; img.data[i * 4 + 2] = 52 + n * 0.5 + sp * 0.6; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return tex(c, true, true);
  }
  // 路面の標示（透過）：自転車マーク／赤い矢印／青い矢羽根／白い左折矢印
  function decalTex() {
    const S = 128, c = canvas(S * 4, S), g = c.getContext('2d');
    g.clearRect(0, 0, S * 4, S);
    // 0：自転車マーク（白）。上が進行方向
    g.save(); g.translate(64, 64); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.arc(-24, 14, 17, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(26, 14, 17, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-24, 14); g.lineTo(-6, -14); g.lineTo(18, -14); g.lineTo(26, 14); g.moveTo(-6, -14); g.lineTo(4, 14); g.lineTo(18, -14); g.stroke();
    g.beginPath(); g.moveTo(-10, -22); g.lineTo(2, -22); g.moveTo(14, -24); g.lineTo(24, -20); g.stroke();
    g.restore();
    // 1：赤い矢印（自転車の進行方向）
    g.save(); g.translate(S + 64, 64); g.fillStyle = '#d8382c';
    g.beginPath(); g.moveTo(0, -56); g.lineTo(34, -8); g.lineTo(12, -8); g.lineTo(12, 56); g.lineTo(-12, 56); g.lineTo(-12, -8); g.lineTo(-34, -8); g.closePath(); g.fill(); g.restore();
    // 2：青い矢羽根（自転車ナビマーク）
    g.save(); g.translate(S * 2 + 64, 64); g.fillStyle = '#2f8fd8';
    g.beginPath(); g.moveTo(0, -54); g.lineTo(40, 20); g.lineTo(40, 54); g.lineTo(0, -14); g.lineTo(-40, 54); g.lineTo(-40, 20); g.closePath(); g.fill(); g.restore();
    // 3：白い左折矢印（上が進行方向）
    g.save(); g.translate(S * 3 + 64, 64); g.fillStyle = '#f4f4f2';
    g.beginPath(); g.moveTo(6, 60); g.lineTo(6, -6); g.quadraticCurveTo(6, -24, -12, -24); g.lineTo(-24, -24); g.lineTo(-24, -42); g.lineTo(-56, -14); g.lineTo(-24, 14); g.lineTo(-24, -4); g.lineTo(-14, -4); g.quadraticCurveTo(-10, -4, -10, 2); g.lineTo(-10, 60); g.closePath(); g.fill(); g.restore();
    const t = tex(c, true, false); return t;
  }
  // 袖看板（縦長の看板）：架空の店。両面に同じ文字。夜は光る
  const SLEEVES = [['カフェ', '#2f4a3a', '#f4ead8'], ['薬局', '#ffffff', '#1d6fb8'], ['ホテル', '#1e2a44', '#f2d68a'], ['歯科', '#ffffff', '#2f8a4a'],
    ['そば処', '#1d1d1d', '#f4f0e6'], ['メガネ', '#f6d23a', '#1d1d1d'], ['書店', '#ffffff', '#8a2a2a'], ['呉服', '#6a2030', '#f6efe2'],
    ['カラオケ', '#c02a6a', '#ffffff'], ['ラーメン', '#c0281e', '#ffffff'], ['美容室', '#ffffff', '#6a4aa0'], ['整骨院', '#1f5fa8', '#ffffff'],
    ['居酒屋', '#2a1a14', '#f2c46a'], ['学習塾', '#ffffff', '#c0281e'], ['洋菓子', '#f6e6ea', '#a03a5a'], ['銀行', '#14508a', '#ffffff']];
  const SL_W = 64, SL_H = 256, SL_COLS = 8;
  function sleeveTex(lit) {
    const rows = Math.ceil(SLEEVES.length / SL_COLS), c = canvas(SL_COLS * SL_W, rows * SL_H), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    SLEEVES.forEach(function (sv, i) {
      const x = (i % SL_COLS) * SL_W, y = Math.floor(i / SL_COLS) * SL_H;
      g.fillStyle = lit ? 'rgba(255,255,255,0.35)' : sv[1]; if (!lit) g.fillRect(x, y, SL_W, SL_H); else g.fillRect(x + 3, y + 3, SL_W - 6, SL_H - 6);
      if (!lit) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, SL_W - 4, SL_H - 4); }
      const ch = Array.from(sv[0]), fs = Math.min(46, Math.floor(220 / ch.length));
      g.fillStyle = lit ? '#fff4d8' : sv[2]; g.font = '900 ' + fs + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle';
      ch.forEach(function (k, j) {
        const cy = y + SL_H / 2 - (ch.length - 1) * fs / 2 + j * fs;
        if (k === 'ー') { g.save(); g.translate(x + SL_W / 2, cy); g.rotate(Math.PI / 2); g.fillText(k, 0, 0); g.restore(); } else g.fillText(k, x + SL_W / 2, cy);
      });
    });
    return tex(c, true, false);
  }
  // 街路灯のフラッグ：七日町は山形花笠まつりのパレードの通り
  const BANNERS = [['花笠まつり', '#d23a5a', '#fff'], ['七日町', '#1d4f8a', '#fff'], ['べにばな', '#e8872a', '#fff'], ['やまがた', '#2f8a4a', '#fff']];
  function bannerTex() {
    const W = 64, H = 192, c = canvas(W * BANNERS.length, H), g = c.getContext('2d');
    BANNERS.forEach(function (b, i) {
      const x = i * W; g.fillStyle = b[1]; g.fillRect(x, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, 0, W, 10); g.fillRect(x, H - 10, W, 10);
      const ch = Array.from(b[0]), fs = Math.min(34, Math.floor(150 / ch.length));
      g.fillStyle = b[2]; g.font = '900 ' + fs + 'px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle';
      ch.forEach(function (k, j) { g.fillText(k, x + W / 2, H / 2 - (ch.length - 1) * fs / 2 + j * fs); });
    });
    return tex(c, true, false);
  }

  // ================================================================ 形
  const Mg = LS ? LS.Merger : null;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function M4(x, y, z, yaw, sx, sy, sz, pitch, roll) { _e.set(pitch || 0, yaw || 0, roll || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx || 1, sy || 1, sz || 1); return _m.clone().compose(_p, _q, _s); }
  let GEO = null;
  function geo() {
    if (GEO) return GEO;
    const cyl = function (r0, r1, h, n, open) { const g = new THREE.CylinderGeometry(r0, r1, h, n || 8, 1, !!open); g.translate(0, h / 2, 0); return g; };
    GEO = {
      box: (function () { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })(),
      boxC: new THREE.BoxGeometry(1, 1, 1),
      bol: cyl(0.075, 0.075, 1, 6, true), bolCap: new THREE.SphereGeometry(0.078, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2),
      pole: cyl(0.06, 0.095, 1, 6, true), base: cyl(0.2, 0.2, 1, 6),
      globe: new THREE.SphereGeometry(0.26, 9, 6), cap: new THREE.ConeGeometry(0.2, 0.16, 8),
      cone: new THREE.ConeGeometry(1, 1, 8), branch: cyl(0.5, 1, 1, 5, true), tank: cyl(1, 1, 1, 8)
    };
    GEO.cone.translate(0, 0.5, 0);
    return GEO;
  }
  // ================================================================ 沿道の建物の並び（道路全体で1回だけ決める）
  function frontage(side, a, b, seed, opt) {
    opt = opt || {};
    const r = rng(seed), out = [];
    let s = a;
    while (s < b - 5) {
      let w = 8 + r() * 15; if (s + w > b) w = b - s;
      const cs = crossOverlap(s - 1, s + w + 1);
      if (cs) { s = Math.max(s + 0.5, cs.s + 22.5); continue; }
      const sk = (opt.skip || []).filter(function (q) { return s < q[1] && s + w > q[0]; })[0];
      if (sk) { if (sk[0] - s > 6) { w = sk[0] - s - 0.5; } else { s = sk[1] + 0.5; continue; } }
      if (r() < 0.08) { out.push({ gap: true, s0: s, s1: s + 8 }); s += 8 + r() * 6; continue; }       // 時間貸しの駐車場
      const u = r();
      let kind, fl;
      if (u < (opt.office || 0.26)) { kind = 'office'; fl = 3 + Math.floor(r() * 6); }
      else if (u < 0.44) { kind = 'ribbon'; fl = 3 + Math.floor(r() * 6); }
      else if (u < 0.58) { kind = 'office'; fl = 2 + Math.floor(r() * 2); }
      else if (u < 0.78) { kind = 'condo'; fl = 7 + Math.floor(r() * 7); if (r() < 0.4) fl = 17 + Math.floor(r() * 9); }
      else if (u < 0.9) { kind = 'glass'; fl = 4 + Math.floor(r() * 6); }
      else { kind = 'brick'; fl = 3 + Math.floor(r() * 4); }
      const tall = fl >= 15;
      const d = tall ? 20 + r() * 6 : 13 + r() * 10;
      const cols = { ribbon: [0xd2c4a8, 0xb9b2a4, 0xc8b8a0, 0xa89a88, 0xd8d4cc], office: [0xc9b48e, 0xd9c2ae, 0xb8bcbe, 0xe6e2d8, 0xd8c49a, 0x9c8a74, 0x7a6a5a, 0xc8a890, 0xa9b0b2], brick: [0x96543e, 0x7e4a3a, 0xa86a50, 0x8a5c48], condo: [0xe9e4da, 0xd6cbb8, 0xc4bfb6, 0xb9a890, 0xd8d2c8], glass: [0x8a9096, 0xb8bcbe, 0x5a6066] };
      out.push({ s0: s, s1: s + w - 0.35, kind: kind, fl: fl, d: d, back: (tall ? 2.5 + r() * 3 : 0) + (opt.back || 0),
        col: cols[kind][Math.floor(r() * cols[kind].length)], sleeve: (kind === 'office' || kind === 'brick' || kind === 'ribbon') && fl >= 3 && r() < 0.6 ? Math.floor(r() * SLEEVES.length) : -1,
        sleeveAt: r() < 0.5 ? 0 : 1, front: kind !== 'glass' || r() < 0.4, roof: r() < 0.55, fcol: Math.floor(r() * 10), k: r() });
      s += w;
    }
    return out;
  }
  let LAYOUT = null;
  function layout() {
    if (LAYOUT) return LAYOUT;
    const L = { '-1': [], '1': [] };
    // 七日町大通り：両側に店舗ビルとマンションが途切れずに並ぶ。文翔館前の左の角は植え込みと大きなヒマラヤスギ
    L['-1'] = frontage(-1, NANOKA.a, BSIG - 28, 7001).concat([
      { s0: BSIG - 27, s1: BSIG + 0.5, kind: 'ribbon', fl: 2, d: 18, back: 0, col: 0xd8d2c4, sleeve: -1, front: true, roof: true, fcol: 5, k: 0.5 }]);
    L['1'] = frontage(1, NANOKA.a, BSIG - 40, 7002);                    // 交差点の手前の右は平面駐車場（向こうの芋煮銀行がよく見える）
    // 官庁街：左は大きな庁舎（斜め格子）とガラス張りのビル、右は文翔館の敷地の杉並木のあと街並み
    L['-1'] = L['-1'].concat([
      { s0: 1502, s1: 1594, kind: 'brace', fl: 8, d: 26, back: 9, col: 0xeeede8, sleeve: -1, front: false, roof: true, k: 0.3 },
      { s0: 1606, s1: 1688, kind: 'glass', fl: 9, d: 24, back: 8, col: 0x9aa2a8, sleeve: -1, front: false, roof: true, k: 0.6 }
    ], frontage(-1, 1700, CIVIC.b, 7003, { back: 3, office: 0.5 }));
    L['1'] = L['1'].concat(frontage(1, 1632, CIVIC.b, 7004, { back: 2 }));
    LAYOUT = L;
    return L;
  }

  // ================================================================ 材質
  const origMaterials = P._materials;
  P._materials = function () {
    origMaterials.call(this);
    const M = this.mats;
    try {
      const sUV = LS && LS.scaledUV;
      const mk = function (kind, perW, perH, rough, metal) {
        const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: R13.hero.facade(kind, 'base'), emissive: 0xffffff, emissiveMap: R13.hero.facade(kind, 'lit'), alphaMap: R13.hero.facade(kind, 'mask'), emissiveIntensity: 0, roughness: rough, metalness: metal });
        return sUV ? sUV(m, perW, perH, 4, 4, 'city-' + kind) : m;
      };
      M.condoI = mk('condo', 3.2, 3.0, 0.7, 0.02);
      M.glassI = mk('glass', 3.0, 3.6, 0.22, 0.45);
      M.braceI = mk('brace', 3.0, 3.6, 0.7, 0.03);
      M.ribbonI = mk('ribbon', 3.0, 3.5, 0.75, 0.03);
      M.paver = new THREE.MeshStandardMaterial({ vertexColors: true, map: paverTex(), roughness: 0.9, metalness: 0 });
      M.paverPlain = new THREE.MeshStandardMaterial({ color: 0xdedbd2, map: M.paver.map, roughness: 0.9, metalness: 0 });
      M.urbanGround = new THREE.MeshStandardMaterial({ vertexColors: true, map: urbanTex(), roughness: 0.92, metalness: 0 });
      M.urbanFlat = new THREE.MeshStandardMaterial({ color: 0xc8c8c4, map: M.urbanGround.map, roughness: 0.92, metalness: 0 });
      M.bikeLane = new THREE.MeshStandardMaterial({ map: bikeLaneTex(), roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      M.tactile = new THREE.MeshStandardMaterial({ color: 0xe2b81e, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      M.decal = new THREE.MeshStandardMaterial({ map: decalTex(), transparent: false, alphaTest: 0.45, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      M.cityFurn = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.15 });
      M.globe = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, emissive: 0xffe6b0, emissiveIntensity: 0, roughness: 0.3 });
      M.sleeve = new THREE.MeshStandardMaterial({ map: sleeveTex(false), emissive: 0xffffff, emissiveMap: sleeveTex(true), emissiveIntensity: 0, roughness: 0.5 });
      M.banner = new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.8, side: THREE.DoubleSide });
    } catch (e) { /* 失敗したら汎用の街並みのまま */ }
  };
  const origApply = P.applyScenery;
  P.applyScenery = function () {
    const r = origApply.apply(this, arguments);
    const M = this.mats, k = M.bldg ? M.bldg.emissiveIntensity : 0;
    ['condoI', 'glassI', 'braceI', 'ribbonI', 'heroBankTow', 'hero_fin', 'hero_white', 'hero_tan', 'hero_dark'].forEach(function (n) { if (M[n]) M[n].emissiveIntensity = k; });
    if (M.heroBankPod) M.heroBankPod.emissiveIntensity = 0.22 + k * 1.1;
    if (M.heroSign) M.heroSign.emissiveIntensity = M.heroMark.emissiveIntensity = M.heroPylon.emissiveIntensity = 0.32 + k * 1.1;
    if (R13.karaoke) R13.karaoke.light(k);
    if (M.globe) M.globe.emissiveIntensity = k * 2.4;
    if (M.sleeve) M.sleeve.emissiveIntensity = 0.15 + k * 1.3;
    return r;
  };

  // ================================================================ 区間ごとの作り込み
  function Strip() { this.pos = []; this.uv = []; this.idx = []; this.n = 0; }
  Strip.prototype.quad = function (a, b, c, d, ua, ub, uc, ud) {
    const i = this.n;
    [a, b, c, d].forEach(function (p) { this.pos.push(p.x, p.y, p.z); }, this);
    this.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1], ud[0], ud[1]);
    this.idx.push(i, i + 2, i + 1, i, i + 3, i + 2); this.n += 4;
  };
  Strip.prototype.mesh = function (mat) {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  };
  // 路面に沿った帯（lat0..lat1、s0..s1）。dy＝路面からの高さ
  function band(st, s0, s1, lat0, lat1, dy, uScale, step) {
    step = step || 4;
    for (let s = s0; s < s1 - 0.01; s += step) {
      const sb = Math.min(s1, s + step);
      const a = Object.assign({}, RT.pointAt(s, lat0)), b = Object.assign({}, RT.pointAt(sb, lat0)), c = Object.assign({}, RT.pointAt(sb, lat1)), d = Object.assign({}, RT.pointAt(s, lat1));
      a.y += dy; b.y += dy; c.y += dy; d.y += dy;
      if (lat0 < lat1) st.quad(a, b, c, d, [lat0 / uScale, s / uScale], [lat0 / uScale, sb / uScale], [lat1 / uScale, sb / uScale], [lat1 / uScale, s / uScale]);
      else st.quad(d, c, b, a, [lat1 / uScale, s / uScale], [lat1 / uScale, sb / uScale], [lat0 / uScale, sb / uScale], [lat0 / uScale, s / uScale]);
    }
  }
  // 路面標示（デカール）：atlas の cell 番号、s 方向の長さ、横幅、向き（0＝進行方向、π＝逆、±π/2＝横）
  function decal(st, s, lat, cell, len, wid, rot) {
    const p = RT.pointAt(s, lat), h = p.h - (rot || 0), fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h), y = p.y + 0.012;
    const L = len / 2, W = wid / 2;
    const A = { x: p.x - rx * W - fx * L, y: y, z: p.z - rz * W - fz * L }, B = { x: p.x - rx * W + fx * L, y: y, z: p.z - rz * W + fz * L };
    const C = { x: p.x + rx * W + fx * L, y: y, z: p.z + rz * W + fz * L }, D = { x: p.x + rx * W - fx * L, y: y, z: p.z + rz * W - fz * L };
    const u0 = cell / 4, u1 = (cell + 1) / 4;
    st.quad(A, B, C, D, [u0, 0], [u0, 1], [u1, 1], [u1, 0]);
  }
  function edgeOf(s, side) { return RT.edgeW(s, side) + RT.SHOULDER; }

  // 軸に沿った長方形（world 座標）
  function rect(st, x0, z0, x1, z1, y, us) {
    st.quad({ x: x0, y: y, z: z0 }, { x: x1, y: y, z: z0 }, { x: x1, y: y, z: z1 }, { x: x0, y: y, z: z1 }, [x0 / us, z0 / us], [x1 / us, z0 / us], [x1 / us, z1 / us], [x0 / us, z1 / us]);
  }
  function junction(self, group, furn, globes, leafy, bldg, streetTree, lamp, hedge, flor) {
    const M = self.mats, G = geo(), y = J.y, zc = J.zEW, N = zc - J.hw - J.sh, S = zc + J.hw + J.sh, xE = J.x7 + J.sh, X1 = xE + 150;
    const winter = self.season === 'winter';
    const road = new Strip(), walk = new Strip(), wht = new Strip(), yel = new Strip();
    rect(road, J.xW - 2, N, X1, S, y - 0.008, 6);                      // 東西の道（交差点〜東側）
    rect(road, J.x7 - J.hw - J.sh, S - 0.5, xE, J.zS + 1, y - 0.008, 6);   // 七日町の突き当たり
    rect(walk, J.xW - 6, N - 8, X1, N, y + 0.1, 2.4);                  // 北側の歩道（文翔館の前）
    const blk = new Strip(); rect(blk, J.x7 + 34, N - 70, X1 + 40, N - 8, y + 0.06, 12); const bm0 = blk.mesh(M.urbanFlat || M.paverPlain); if (bm0) group.add(bm0);   // 東側の街区
    rect(walk, xE, S, X1, J.zS + 2, y + 0.1, 2.4);                     // 南東の角
    furn.add(G.box, M4((J.xW - 6 + X1) / 2, y - 0.02, N - 0.15, 0, X1 - J.xW + 6, 0.14, 0.3), 0x9c9a94);   // 縁石
    furn.add(G.box, M4((xE + X1) / 2, y - 0.02, S + 0.15, 0, X1 - xE, 0.14, 0.3), 0x9c9a94);
    furn.add(G.box, M4(xE + 0.15, y - 0.02, (S + J.zS + 2) / 2, 0, 0.3, 0.14, J.zS + 2 - S), 0x9c9a94);
    // 区画線：東側は中央線（黄色）、車線境界（白の破線）、外側線、停止線
    rect(yel, xE + 12, zc - 0.08, X1, zc + 0.08, y + 0.004, 1);
    for (let x = xE + 12; x < X1; x += 10) { rect(wht, x, zc - 3.5 - 0.07, x + 5, zc - 3.5 + 0.07, y + 0.004, 1); rect(wht, x, zc + 3.5 - 0.07, x + 5, zc + 3.5 + 0.07, y + 0.004, 1); }
    rect(wht, xE + 12, zc - 7.08, X1, zc - 6.92, y + 0.004, 1); rect(wht, xE + 12, zc + 6.92, X1, zc + 7.08, y + 0.004, 1);
    rect(wht, xE + 11.4, zc + 0.1, xE + 11.9, zc + 7, y + 0.004, 1);
    // 横断歩道：東側の入口と、左折した先（西側）の入口
    for (let z = N + 0.8; z < S - 0.6; z += 0.95) { rect(wht, xE + 5.5, z, xE + 9.5, z + 0.45, y + 0.004, 1); rect(wht, J.xW - 7.5, z, J.xW - 3.5, z + 0.45, y + 0.004, 1); }
    [[road, M.road], [walk, M.paverPlain], [wht, M.white], [yel, M.yellow]].forEach(function (p) { const m = p[0].mesh(p[1]); if (m) group.add(m); });
    // 東側：北は文翔館の前庭の東の植え込みのあと建物、南は工事の仮囲いのあと店舗ビル
    const box = function (list, x, z, w, d, h, c) { list.push({ x: x, y: y + 0.05, z: z, rot: 0, sx: w, sy: h, sz: d, c: c }); };
    hedge0(furn, xE + 22, N - 9, 26, 1.0, 1.4, winter, leafy);
    box(bldg.office, xE + 62, N - 6 - 12, 30, 22, 13, 0xd8cbb0); box(bldg.front, xE + 62, N - 6 - 12, 30.3, 22.3, 3.4, 0x1f5fa8);
    box(bldg.condo, xE + 108, N - 6 - 14, 26, 26, 3.0 * 8 + 0.8, 0xe6dccc);
    box(bldg.glass, xE + 132, N - 6 - 11, 24, 20, 3.6 * 7 + 0.8, 0x8a9096);
    furn.add(G.box, M4(xE + 22, y + 0.1, S + 6, 0, 34, 2.2, 0.3), 0xf0f0ee);                 // 仮囲い（南東の角）
    box(bldg.office, xE + 64, S + 6 + 11, 26, 20, 3.5 * 6 + 0.8, 0xc9b48e); box(bldg.front, xE + 64, S + 6 + 11, 26.3, 20.3, 3.4, 0xe8872a);
    box(bldg.brick, xE + 96, S + 6 + 10, 22, 18, 3.5 * 4 + 0.8, 0x96543e); box(bldg.front, xE + 96, S + 6 + 10, 22.3, 18.3, 3.4, 0x2f8a4a);
    box(bldg.condo, xE + 128, S + 6 + 12, 26, 22, 3.0 * 12 + 0.8, 0xddd6c8);
    for (let x = xE + 20; x < X1; x += 16) {
      tree0(x, N - 2.0); if (x > xE + 40) tree0(x + 8, S + 2.0);
    }
    for (let x = xE + 14; x < X1; x += 32) { lampW(x, N - 0.8); lampW(x + 16, S + 0.8); }
    lampW(J.x7 - J.hw - J.sh - 0.8, N - 0.8); lampW(J.xW - 10, N - 0.8);
    function tree0(x, z) {
      const r = rng(Math.floor(x * 13)), h = 6.5 + r() * 2;
      furn.add(G.box, M4(x, y + 0.11, z, 0, 1.2, 0.03, 1.2), 0x4a4640);
      flor.push({ x: x, y: y + 0.1, z: z, h: h * 1.06, kind: 'keyaki', c: self.season === 'autumn' ? 0xd49a2a : (self.season === 'spring' ? 0x8cc152 : 0x4f7f3a), f: 0.9 + r() * 0.2 });
    }
    function lampW(x, z) {
      furn.add(G.base, M4(x, y + 0.1, z, 0, 1, 0.55, 1), 0x2a2c2e); furn.add(G.pole, M4(x, y + 0.1, z, 0, 1, 6.4, 1), 0x2a2c2e);
      furn.add(G.boxC, M4(x, y + 6.35, z, 0, 0.06, 0.06, 1.3), 0x2a2c2e);
      [-0.62, 0.62].forEach(function (o) { furn.add(G.cap, M4(x, y + 6.72, z + o, 0, 1, 1, 1), 0x2a2c2e); globes.push({ x: x, y: y + 6.5, z: z + o }); });
    }
    void streetTree; void lamp; void hedge;
  }
  function hedge0(furn, x, z, len, h, wid, winter, leafy) {
    furn.add(geo().box, M4(x, J.y + 0.1, z, 0, len + 0.3, 0.22, wid + 0.3), 0x9a968c);
    const n = Math.round(len / 1.3); for (let i = 0; i < n; i++) leafy.push({ x: x - len / 2 + (i + 0.5) * len / n, y: J.y + 0.3 + h * 0.45, z: z, sx: len / n * 0.75, sy: h * 0.5, sz: wid * 0.62, rot: i, c: winter ? 0xc8d4cc : 0x2e5429 });
  }

  function build(self, group, k, s0, s1) {
    const M = self.mats, G = geo();
    if (!M.cityFurn || !Mg) return;
    const season = self.season, winter = season === 'winter', light = self.quality === 'light';
    const furn = new Mg(), signs = new Mg(), flags = new Mg();
    const decals = new Strip(), bike = new Strip(), tact = new Strip();
    const globes = [], leafy = [], flor = [], bldg = { office: [], brick: [], condo: [], glass: [], brace: [], ribbon: [], front: [] };
    const sideOk = function (s) { return s >= s0 && s < s1; };
    const gy = function (s, lat) { return R13.Renderer.groundY(s, lat); };
    const leafCol = season === 'autumn' ? [0xd49a2a, 0xc8782a, 0xb8a03a] : (season === 'spring' ? [0x8cc152, 0x7cb648] : [0x4f7f3a, 0x5d8a40, 0x456f34]);
    // 街路樹（夏は葉、冬は枝だけ）
    // 交差点の手前の並木は、信号が木に隠れないようにあける（左は交差点の奥の信号、右は手前の信号）
    const hidesSignal = function (s, lat) { const o = Math.abs(lat) - edgeOf(s, lat < 0 ? -1 : 1); if (o > 6) return false; for (const g of RT.SIGNALS) { const d = g.s - s; if (d > -24 && d < (lat < 0 ? 26 : 34)) return true; } return false; };
    const streetTree = function (s, lat, h) {
      if (hidesSignal(s, lat)) return;
      const y = gy(s, lat), p = RT.pointAt(s, lat);
      furn.add(G.box, M4(p.x, y + 0.01, p.z, -p.h, 1.2, 0.03, 1.2), 0x4a4640);                 // 植えますの鉄のふた
      if (self._deco) self._deco.trees.push([p.x, y, p.z, h * 1.06, Math.PI - p.h]);
      flor.push({ x: p.x, y: y, z: p.z, h: h * 1.06, kind: 'keyaki', c: leafCol[Math.floor(hash(s * 0.37 + lat) * leafCol.length)], f: 0.88 + hash(s * 0.91) * 0.24 });
    };
    const conifer = function (x, y, z, h) { flor.push({ x: x, y: y, z: z, h: h, kind: 'cedar', c: 0x425740, f: 0.85 + hash(x + z) * 0.25 }); };
    // 2灯の装飾街路灯（黒い支柱、丸い灯具が2つ）。フラッグ付き
    const lamp = function (s, lat, side, flag) {
      const p = RT.pointAt(s, lat), y = gy(s, lat), rx = Math.cos(p.h), rz = Math.sin(p.h), fx = Math.sin(p.h), fz = -Math.cos(p.h);
      if (self._deco) self._deco.lamps.push([p.x, y, p.z, p.h, side, flag]);      // 季節の飾り（seasonal.js）
      furn.add(G.base, M4(p.x, y, p.z, 0, 1, 0.55, 1), 0x2a2c2e);
      furn.add(G.pole, M4(p.x, y, p.z, 0, 1, 6.4, 1), 0x2a2c2e);
      furn.add(G.boxC, M4(p.x, y + 6.25, p.z, -p.h, 1.3, 0.06, 0.06), 0x2a2c2e);
      [-0.62, 0.62].forEach(function (o) {
        const gx = p.x + rx * o, gz = p.z + rz * o;
        furn.add(G.cap, M4(gx, y + 6.62, gz, 0, 1, 1, 1), 0x2a2c2e);
        globes.push({ x: gx, y: y + 6.4, z: gz });
      });
      if (flag && !light) {                                                                      // フラッグ（道路の向きに直角）
        const bi = Math.floor(hash(s * 0.13) * BANNERS.length), u0 = bi / BANNERS.length, u1 = (bi + 1) / BANNERS.length;
        const off = -side * 0.12, cx = p.x + rx * off, cz = p.z + rz * off, w = 0.55;
        const A = new THREE.Vector3(cx, y + 3.0, cz), B = new THREE.Vector3(cx - rx * side * w, y + 3.0, cz - rz * side * w);
        const C = new THREE.Vector3(cx - rx * side * w, y + 4.7, cz - rz * side * w), D = new THREE.Vector3(cx, y + 4.7, cz);
        flags.quad(A, B, C, D, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], 0xffffff);
        furn.add(G.boxC, M4(cx - rx * side * w / 2, y + 4.72, cz - rz * side * w / 2, -p.h, 0.6, 0.03, 0.03), 0x2a2c2e);
      }
    };
    // 白黒のボラード
    const bollard = function (s, lat) {
      const p = RT.pointAt(s, lat), y = p.y;
      furn.add(G.bol, M4(p.x, y, p.z, 0, 1, 0.52, 1), 0x1c1c1c);
      furn.add(G.bol, M4(p.x, y + 0.52, p.z, 0, 1.02, 0.06, 1.02), 0xf2f2f0);
      furn.add(G.bol, M4(p.x, y + 0.58, p.z, 0, 1, 0.1, 1), 0x1c1c1c);
      furn.add(G.bol, M4(p.x, y + 0.68, p.z, 0, 1.02, 0.06, 1.02), 0xf2f2f0);
      furn.add(G.bol, M4(p.x, y + 0.74, p.z, 0, 1, 0.08, 1), 0x1c1c1c);
      furn.add(G.bolCap, M4(p.x, y + 0.82, p.z, 0, 1, 1, 1), 0x1c1c1c);
    };
    const bench = function (s, lat) {
      const p = RT.pointAt(s, lat), y = gy(s, lat);
      furn.add(G.box, M4(p.x, y + 0.42, p.z, -p.h, 0.45, 0.06, 1.8), 0x8a6a48);
      [-0.7, 0.7].forEach(function (o) { const fx = Math.sin(p.h) * o, fz = -Math.cos(p.h) * o; furn.add(G.box, M4(p.x + fx, y, p.z + fz, -p.h, 0.4, 0.42, 0.06), 0x3a3c3e); });
    };
    // 植え込み：低い土台の上に、こんもりした低木を並べる
    const hedge = function (s, lat, len, h, wid) {
      const p = RT.pointAt(s, lat), y = gy(s, lat);
      furn.add(G.box, M4(p.x, y, p.z, -p.h, (wid || 1.0) + 0.3, 0.22, len + 0.3), 0x9a968c);
      const n = Math.max(2, Math.round(len / 1.3)), fx = Math.sin(p.h), fz = -Math.cos(p.h);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5, x = p.x + fx * t * len, z = p.z + fz * t * len, r = (wid || 1) * 0.62;
        leafy.push({ x: x, y: y + 0.2 + h * 0.45, z: z, sx: r, sy: h * 0.5, sz: Math.max(r, len / n * 0.75), rot: s + i, c: winter ? 0xc8d4cc : (i % 3 === 0 ? 0x355e2e : 0x2c5228) });
      }
    };

    // ---- 七日町大通り：自転車レーン、ボラード、点字ブロック、街路樹、街路灯
    const na = Math.max(s0, NANOKA.a), nb = Math.min(s1, NANOKA.b - 20);
    if (na < nb) {
      const L = -edgeOf(na, -1), R = edgeOf(na, 1), eL = RT.edgeW(na, -1);
      // 自転車レーン（交差点では切る）
      let a = na;
      const cut = function (x) { const c = crossStreet(x, 0); return c; };
      while (a < nb) {
        const c = cut(a + 0.5);
        if (c) { a = c.s + 21 + 0.5; continue; }
        let b = a; while (b < nb && !cut(b + 2)) b += 2; b = Math.min(b, nb);
        if (b - a > 1) {
          band(bike, a, b, -(eL + 0.16), -(eL + 1.95), 0.006, 3, 4);
          band(bike, a, b, 0.16, 1.95, 0.006, 3, 4);                  // 右の自転車レーン（手前へ向かってくる）
          band(tact, a, b, -(-L + 1.05), -(-L + 1.35), 0.11, 1, 4);
          band(tact, a, b, R + 1.05, R + 1.35, 0.11, 1, 4);
        }
        a = b + 0.1;
      }
      for (let s = Math.ceil(na / 30) * 30; s < nb; s += 30) {
        if (crossStreet(s, 4)) continue;
        decal(decals, s, -(eL + 1.05), 0, 1.6, 1.4, 0);                 // 自転車マーク
        decal(decals, s + 3.2, -(eL + 1.05), 1, 1.6, 0.9, 0);            // 赤い矢印
        decal(decals, s + 15, 1.05, 0, 1.6, 1.4, Math.PI); decal(decals, s + 11.8, 1.05, 1, 1.6, 0.9, Math.PI);      // 右側は、こちらへ向かってくる向き
      }
      for (let s = Math.ceil(na / 5.5) * 5.5; s < nb; s += 5.5) {
        if (crossStreet(s, 1)) continue;
        if (!busBay(s, -1)) bollard(s, L + 0.3); if (!light || s % 11 < 5.5) bollard(s, R - 0.3);
      }
      for (let s = Math.ceil((na - 7) / 15) * 15 + 7; s < nb; s += 15) {
        if (crossStreet(s, 3)) continue;
        if (!busBay(s, -1, 1.5)) streetTree(s, L - 1.5, 6.5 + hash(s) * 2); if (!(s + 7.5 > BSIG - 62 && s + 7.5 < BSIG + 48)) streetTree(s + 7.5, R + 1.5, 6 + hash(s + 1) * 2);      // 芋煮銀行の前は木を置かず、よく見えるように
      }
      for (let s = Math.ceil(na / 30) * 30 + 14; s < nb; s += 30) {
        if (crossStreet(s, 3)) continue;
        if (!busBay(s, -1, 0.5)) lamp(s, L - 0.75, -1, true); if (!(s + 15 > BSIG - 50 && s + 15 < BSIG + 40)) lamp(s + 15, R + 0.75, 1, true);
        if (hash(s * 0.71) < 0.35 && !busBay(s + 6, -1, 2)) bench(s + 6, L - 4.6);
      }
    }
    // 文翔館前の交差点：左の角の植え込みと大きなヒマラヤスギ、右の白い塀
    if (s0 <= 1390 && s1 > 1300) {
      const L = -edgeOf(1350, -1), R = edgeOf(1350, 1);
      if (sideOk(1350)) {
        // 左の角：卵形にこんもりしたヒマラヤスギの大木と、丸く刈り込んだ植え込み、石の縁、木の杭と鎖
        hedge(1341, L - 1.9, 40, 0.75, 1.1);
        for (let i = 0; i < 13; i++) { const s2 = 1322 + i * 4.3, lat = L - 4.6 - (i % 3) * 1.7, p = RT.pointAt(s2, lat), q = 1.0 + hash(i * 3.3) * 0.7; leafy.push({ x: p.x, y: gy(s2, lat) + q * 0.62, z: p.z, sx: q, sy: q * 0.8, sz: q, rot: i, c: winter ? 0x5c7658 : 0x40693a }); }
        const p = RT.pointAt(1374, L - 11.5), y = gy(1374, L - 11.5);
        flor.push({ x: p.x, y: y, z: p.z, h: 18.5, kind: 'himalaya', c: 0x4a6052, f: 1.0, id: 1 });
        const p2 = RT.pointAt(1346, L - 15); flor.push({ x: p2.x, y: gy(1346, L - 15), z: p2.z, h: 13, kind: 'himalaya', c: 0x485e4e, f: 0.95, id: 2 });
        for (let s2 = 1322; s2 < 1384; s2 += 3) { const q = RT.pointAt(s2, L - 0.95), y2 = gy(s2, L - 0.95); furn.add(G.box, M4(q.x, y2, q.z, 0, 0.16, 0.75, 0.16), 0x5c4a38); if (s2 + 3 < 1384) { const q2 = RT.pointAt(s2 + 1.5, L - 0.95); furn.add(G.boxC, M4(q2.x, y2 + 0.55, q2.z, -q2.h, 0.04, 0.04, 3), 0x2a2c2e); } }
        lamp(1366, L - 0.75, -1, false); lamp(1334, L - 0.75, -1, false);
        lamp(1372, R + 0.75, 1, false); lamp(1340, R + 0.75, 1, false);
      }
      // 左折の矢印（両車線）
      [1336, 1358].forEach(function (s) { if (sideOk(s)) { decal(decals, s, -RT.LANE_W * 0.5, 3, 5, 1.8, 0); decal(decals, s, -RT.LANE_W * 1.5, 3, 5, 1.8, 0); } });
    }
    // 芋煮銀行の先〜文翔館前の右：工事の白い仮囲い（幅 1.8 m のパネル。緑の帯）と、まだ若い街路樹
    { const R = edgeOf(1340, 1), a0 = Math.max(s0, BSIG + 166), a1 = Math.min(s1, 1383);
      for (let s = Math.ceil(a0 / 1.8) * 1.8; s < a1; s += 1.8) { const q = RT.pointAt(s, R + 5), y = gy(s, R + 5); furn.add(G.box, M4(q.x, y, q.z, -q.h, 0.10, 2.9, 1.77), 0xeeefec); furn.add(G.box, M4(q.x - 0.06, y + 2.45, q.z, -q.h, 0.03, 0.26, 1.77), 0x3f8a5a); furn.add(G.box, M4(q.x - 0.07, y, q.z + 0.88, -q.h, 0.05, 2.9, 0.05), 0xb9bcbc); }
    }
    // 芋煮銀行の先〜文翔館前の左：木立ちのある広場（冬は枝だけの大きな木が並ぶ）
    for (let s = Math.max(Math.ceil(s0 / 9) * 9, BSIG + 153); s < Math.min(s1, 1332); s += 9) { const L = -edgeOf(s, -1), n = hash(s * 1.7); streetTree(s, L - 7.5 - n * 2, 9 + n * 3); streetTree(s + 4, L - 14 - n * 3, 10 + n * 3); if (n > 0.5) hedge(s + 2, L - 4.4, 5, 0.6, 1.2); }
    // 交差点の手前の右：平面駐車場（低い生け垣と「P」の看板）
    if (sideOk(BSIG - 20)) { const R = edgeOf(BSIG - 20, 1); hedge(BSIG - 20, R + 5.6, 32, 0.7, 0.9); const q = RT.pointAt(BSIG - 34, R + 5.2), y = gy(BSIG - 34, R + 5.2); furn.add(G.box, M4(q.x, y, q.z, -q.h, 0.12, 3.0, 0.12), 0x6a6e72); furn.add(G.boxC, M4(q.x, y + 3.2, q.z, -q.h, 0.9, 0.9, 0.2), 0x1f5fa8); }
    // 道路の上のアーチ：速度40の標識
    [BSIG + 64].forEach(function (s) { if (sideOk(s)) speedArch(self, group, furn, s, 40); });
    // ---- 官庁街：青い自転車の矢羽根、街路樹、街路灯、文翔館の西の杉並木と生け垣
    const ca = Math.max(s0, CIVIC.a), cb = Math.min(s1, CIVIC.b);
    if (ca < cb) {
      const hw = RT.halfWidth(ca), hwR = RT.halfWidthR(ca), L = -edgeOf(ca, -1), R = edgeOf(ca, 1);
      for (let s = Math.ceil(ca / 12) * 12; s < cb; s += 12) {
        if (crossStreet(s, 2)) continue;
        decal(decals, s, -(hw - 0.75), 2, 1.3, 0.75, 0);
        if (hwR > 1) decal(decals, s + 6, hwR - 0.75, 2, 1.3, 0.75, Math.PI);
      }
      for (let s = Math.ceil(ca / 16) * 16; s < cb; s += 16) {
        if (crossStreet(s, 3)) continue;
        if (!busBay(s, -1, 1.5)) streetTree(s, L - 1.6, 7 + hash(s) * 2);
        if (s > 1640 && !busBay(s + 8, 1, 1.5)) streetTree(s + 8, R + 1.6, 7 + hash(s + 2) * 2);
      }
      for (let s = Math.ceil(ca / 32) * 32 + 10; s < cb; s += 32) { if (!crossStreet(s, 3)) { if (!busBay(s, -1, 0.5)) lamp(s, L - 0.75, -1, false); if (!busBay(s + 16, 1, 0.5)) lamp(s + 16, R + 0.75, 1, false); } }
      // 文翔館の敷地の西：杉並木・生け垣・鉄柵
      const fa = Math.max(ca, 1454), fb = Math.min(cb, 1626);
      for (let s = Math.ceil(fa / 9) * 9; s < fb; s += 9) {
        const lat = R + 7 + hash(s) * 4, p = RT.pointAt(s, lat);
        conifer(p.x, gy(s, lat), p.z, 13 + hash(s * 3) * 6, winter ? 0xb8c8bc : 0xb0c0a8);
      }
      if (fa < fb) {
        for (let s = fa; s < fb; s += 8) hedge(s + 4, R + 3.4, 8, 1.1, 1.4);
        for (let s = fa; s < fb; s += 2.2) { const p = RT.pointAt(s, R + 2.2), y = gy(s, R + 2.2); furn.add(G.box, M4(p.x, y, p.z, -p.h, 0.04, 1.5, 0.04), 0x1e2022); }
        band(tact, fa, fb, R + 2.2, R + 2.26, 1.45, 1, 6);     // 鉄柵の笠木
      }
      // 庁舎の前の広場の植え込み
      if (s0 <= 1500 && s1 > 1440) { for (let s = Math.max(s0, 1446); s < Math.min(s1, 1498); s += 7) hedge(s + 3.5, L - 6, 6, 0.8, 2.2); }
    }

    // ---- 文翔館前の交差点：東西の道の東側（右折した先）と、交差点の路面・歩道・横断歩道
    if (s0 <= T0.c && T0.c < s1) junction(self, group, furn, globes, leafy, bldg, streetTree, lamp, hedge, flor);

    // ---- 芋煮銀行（文翔館の一つ手前の交差点の右の角）
    if (s0 <= (BANK.s0 + BANK.s1) / 2 && (BANK.s0 + BANK.s1) / 2 < s1) { try { const bg = new THREE.Group(); R13.hero.bank(self, bg, BANK, edgeOf); group.add(bg); mergeByMaterial(bg); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }
    { const c = (KARA.s0 + KARA.s1) / 2; if (R13.karaoke && c >= s0 && c < s1) { try { const bg = new THREE.Group(); R13.karaoke.build(self, bg, KARA, edgeOf); group.add(bg); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } }
    STREET.forEach(function (b) { const c = (b.s0 + b.s1) / 2; if (c >= s0 && c < s1) { const bg = new THREE.Group(); R13.hero.building(self, bg, b, edgeOf); group.add(bg); } });
    // ---- 建物
    const LAY = layout();
    [-1, 1].forEach(function (side) {
      LAY[side].forEach(function (b, bi) {
        const sc = (b.s0 + b.s1) / 2;
        if (sc < s0 || sc >= s1) return;
        const e = edgeOf(sc, side), F = e + 6.2 + (b.back || 0);
        if (b.gap) {                                                                          // 駐車場の「P」看板
          const p = RT.pointAt(sc, side * (e + 5.4)), y = gy(sc, side * (e + 5.4));
          furn.add(G.box, M4(p.x, y, p.z, -p.h, 0.12, 3.0, 0.12), 0x6a6e72);
          furn.add(G.boxC, M4(p.x, y + 3.2, p.z, -p.h, 0.2, 0.9, 0.9), 0x1f5fa8);
          return;
        }
        const w = b.s1 - b.s0, hgt = b.fl * (b.kind === 'condo' ? 3.0 : (b.kind === 'ribbon' ? 3.5 : 3.5)) + 0.8;
        const c = RT.pointAt(sc, side * (F + b.d / 2)), y = gy(sc, side * F) - 0.05;
        const inst = { x: c.x, y: y, z: c.z, rot: -c.h, sx: b.d, sy: hgt, sz: w, c: b.col };
        bldg[b.kind].push(inst);
        if (b.front && b.kind !== 'brace') bldg.front.push({ x: c.x, y: y, z: c.z, rot: -c.h, sx: b.d + 0.3, sy: 3.4, sz: w + 0.3, c: [0xd23a2e, 0x1f5fa8, 0x2f8a4a, 0xe8872a, 0xf0c020, 0x27407a, 0xf2f2ee, 0x6a4a3a, 0x3a3f44, 0xc0356a][b.fcol || 0] });
        // 屋上：高架水槽と室外機
        if (b.roof && !light) {
          const rx = Math.cos(c.h), rz = Math.sin(c.h);
          furn.add(G.tank, M4(c.x + rx * side * b.d * 0.15, y + hgt, c.z + rz * side * b.d * 0.15, 0, 1.1, 1.8, 1.1), 0xc8c8c4);
          furn.add(G.box, M4(c.x - rx * side * b.d * 0.2, y + hgt, c.z - rz * side * b.d * 0.2, -c.h, 2.2, 1.2, 3.0), 0xb0b2b0);
        }
        // 袖看板：通りに面した角から歩道の上へ突き出す
        if (b.sleeve >= 0) {
          const ss = b.sleeveAt ? b.s1 - 1.2 : b.s0 + 1.2, p = RT.pointAt(ss, side * (F - 0.55)), fx = Math.sin(p.h), fz = -Math.cos(p.h), rx = Math.cos(p.h), rz = Math.sin(p.h);
          const sy0 = y + 4.2, H = Math.min(hgt - 5, 2.6 + b.k * 3.2), y1 = sy0 + H, half = 0.45;
          if (H > 1.6) {
            const col = b.sleeve % SL_COLS, row = Math.floor(b.sleeve / SL_COLS), rows = Math.ceil(SLEEVES.length / SL_COLS);
            const u0 = col / SL_COLS, u1 = (col + 1) / SL_COLS, v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows;
            const cx = p.x, cz = p.z, t = 0.11;
            const V = function (o, yy, f) { return new THREE.Vector3(cx + rx * side * o + fx * f, yy, cz + rz * side * o + fz * f); };
            // 前面（手前から来る車に向く）と背面。o：建物側 +half … 道路側 -half
            signs.quad(V(-half, sy0, -t), V(half, sy0, -t), V(half, y1, -t), V(-half, y1, -t), side < 0 ? [[u1, v0], [u0, v0], [u0, v1], [u1, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0xffffff);
            signs.quad(V(half, sy0, t), V(-half, sy0, t), V(-half, y1, t), V(half, y1, t), side < 0 ? [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] : [[u1, v0], [u0, v0], [u0, v1], [u1, v1]], 0xffffff);
            furn.add(G.boxC, M4(cx - rx * side * half, (sy0 + y1) / 2, cz - rz * side * half, -p.h, 0.06, H, 2 * t + 0.02), 0xd8d8d4);
            furn.add(G.boxC, M4(cx + rx * side * 0.05, y1 + 0.05, cz + rz * side * 0.05, -p.h, 1.0, 0.08, 2 * t + 0.02), 0xd8d8d4);
            furn.add(G.boxC, M4(cx + rx * side * 0.05, sy0 - 0.05, cz + rz * side * 0.05, -p.h, 1.0, 0.08, 2 * t + 0.02), 0xd8d8d4);
          }
        }
        void bi;
      });
    });

    // ---- 交差点から見通す横の道：両側に街並みが奥まで続き、つきあたりにビル
    if (R13.crossroads) R13.crossroads.SIG.forEach(function (x) {
      if (!x.core || x.c < s0 || x.c >= s1) return;
      const KINDS = [['office', [0xc9b48e, 0xd9c2ae, 0xe6e2d8, 0xa9b0b2, 0xc8a890]], ['ribbon', [0xd2c4a8, 0xb9b2a4, 0xd8d4cc]], ['condo', [0xe9e4da, 0xd6cbb8, 0xc4bfb6]], ['brick', [0x96543e, 0xa86a50, 0x8a5c48]], ['glass', [0x8ea0ac, 0x9aa8b0]]], FC = [0xd23a2e, 0x1f5fa8, 0x2f8a4a, 0xe8872a, 0xf0c020, 0x27407a, 0xf2f2ee, 0x6a4a3a, 0x3a3f44, 0xc0356a];
      const blk = function (sc, lat, w, d, kind, fl, col, front) { const c = RT.pointAt(sc, lat), y = gy(sc, lat) - 0.05, hgt = fl * (kind === 'condo' ? 3.0 : 3.5) + 0.8; bldg[kind].push({ x: c.x, y: y, z: c.z, rot: -c.h, sx: w, sy: hgt, sz: d, c: col }); if (front != null) bldg.front.push({ x: c.x, y: y, z: c.z, rot: -c.h, sx: w + 0.3, sy: 3.4, sz: d + 0.3, c: FC[front] }); };
      [-1, 1].forEach(function (side) {
        const e = R13.crossroads.edge(x, side), wide = x.w + 3.8 + 1.0;
        [-1, 1].forEach(function (t) {
          const r = rng(x.id * 31 + side * 7 + t * 13 + 40); let u = side > 0 && t > 0 && x.c > BSIG && x.c < BSIG + 30 ? 47 : (t > 0 ? 40 : 34);      // 表通りに面した建物の裏から
          while (u < 150) {
            const w = 9 + r() * 9, d = 11 + r() * 8; if (r() < 0.10) { u += 6 + r() * 4; continue; }
            const k = KINDS[Math.floor(Math.pow(r(), 1.2) * KINDS.length)], fl = k[0] === 'condo' ? 6 + Math.floor(r() * 7) : 2 + Math.floor(r() * 5);
            blk(x.c + t * (wide + d / 2), side * (e + u + w / 2), w - 0.4, d, k[0], fl, k[1][Math.floor(r() * k[1].length)], k[0] === 'glass' ? null : Math.floor(r() * 10)); u += w;
          }
          if (!light) for (let q = 24; q < 130; q += 17) streetTree(x.c + t * (x.w + 1.7), side * (e + q + (t > 0 ? 8 : 0)), 5.2 + hash(x.id + q + side) * 1.6);
        });
        blk(x.c + 2, side * (e + 172), 14, 38, 'office', 8, 0xd8c49a, 5); blk(x.c - 24, side * (e + 178), 18, 16, 'condo', 11, 0xd6cbb8, 2); blk(x.c + 30, side * (e + 176), 18, 18, 'glass', 9, 0x9aa8b0, null);
      });
    });

    // ---- メッシュにする
    const addInst = function (geom, mat, list, shadow) {
      if (!list.length || !mat) return;
      const m = new THREE.InstancedMesh(geom, mat, list.length), d = new THREE.Object3D(), col = new THREE.Color();
      list.forEach(function (o, i) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot || 0, 0); d.scale.set(o.sx || 1, o.sy || 1, o.sz || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.setHex(o.c != null ? o.c : 0xffffff)); });
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.castShadow = !!shadow; m.receiveShadow = true; m.userData.sharedGeo = true;
      group.add(m);
    };
    addInst(self.geo.box, M.bldgI || M.bldg, bldg.office.concat(bldg.brick), true);
    addInst(self.geo.box, M.condoI, bldg.condo, true);
    addInst(self.geo.box, M.glassI, bldg.glass, true);
    addInst(self.geo.box, M.braceI, bldg.brace, true);
    addInst(self.geo.box, M.ribbonI, bldg.ribbon, true);
    addInst(self.geo.box, M.shopI, bldg.front, false);
    addInst(self.geo.canopy, M.leafEver || M.leaf, leafy, true);                 // 生け垣・植え込み
    R13.flora.add(self, group, flor);                                              // 街路樹（冬は葉を落とした枝）
    group.userData.lampPos = (group.userData.lampPos || []).concat(globes.filter(function (g, i) { return i % 2 === 0; }).map(function (g) { return [g.x, g.y - 6.4, g.z, 0.8]; }));
    addInst(G.globe, M.globe, globes.map(function (g) { return { x: g.x, y: g.y, z: g.z }; }), false);
    [[bike, M.bikeLane], [tact, M.tactile], [decals, M.decal]].forEach(function (p) { const m = p[0].mesh(p[1]); if (m) group.add(m); });
    const fm = furn.mesh(M.cityFurn); if (fm) { fm.castShadow = true; fm.receiveShadow = true; group.add(fm); }
    const sm = signs.mesh(M.sleeve); if (sm) group.add(sm);
    const bm = flags.mesh(M.banner); if (bm) group.add(bm);
  }

  // 道路をまたぐ細いアーチに付いた丸い規制標識（七日町大通り）
  function speedArch(self, group, furn, s, kmh) {
    const G = geo(), M = self.mats, L = -edgeOf(s, -1) - 0.4, R = edgeOf(s, 1) + 0.4, a = Object.assign({}, RT.pointAt(s, L)), b = Object.assign({}, RT.pointAt(s, R)), y = R13.Renderer.groundY(s, L), n = 14, H = 5.4, up = 1.0;
    [a, b].forEach(function (p) { furn.add(G.pole, M4(p.x, y, p.z, 0, 1, H, 1), 0x3a3230); furn.add(G.base, M4(p.x, y, p.z, 0, 1, 0.5, 1), 0x3a3230); });
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, q = function (t) { return { x: a.x + (b.x - a.x) * t, y: y + H + Math.sin(t * Math.PI) * up, z: a.z + (b.z - a.z) * t }; }, u = q(t0), v = q(t1), len = Math.hypot(v.x - u.x, v.y - u.y, v.z - u.z); furn.add(G.boxC, M4((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2, -a.h, len + 0.03, 0.12, 0.12, 0, Math.atan2(v.y - u.y, Math.hypot(v.x - u.x, v.z - u.z))), 0x3a3230); }
    if (!M.arch40) { const c = canvas(128, 128), g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 6.29); g.fill(); g.strokeStyle = '#d0202a'; g.lineWidth = 15; g.beginPath(); g.arc(64, 64, 52, 0, 6.29); g.stroke(); g.fillStyle = '#1a3a8a'; g.font = '900 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(kmh), 64, 68); M.arch40 = new THREE.MeshStandardMaterial({ map: tex(c, true, false), alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }); }
    [-RT.LANE_W].forEach(function (lat) { const p = RT.pointAt(s - 0.15, lat), m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), M.arch40); m.position.set(p.x, y + H + up - 0.55, p.z); m.rotation.y = -p.h; group.add(m); });
  }

  // ================================================================ 山形市の西（R112 の郊外）
  // ドラレコの実景：強く剪定されたこぶだらけの並木、電柱と電線、交差点の手前はオレンジの車線境界線、
  // 片側1車線になると中央に赤いカラー舗装の帯（はみ出し注意）
  const SUB = { a: CIVIC.b, b: 4600 }, RED = { a: 2590, b: 3600 };
  function redBand(s) {
    if (s < RED.a || s > RED.b || RT.isYellow(s) || RT.lanesAt(s) !== 1) return false;
    for (const sg of RT.SIGNALS) if (s > sg.s - 6 && s < sg.s + 18) return false;
    for (const t of RT.TURNS) if (s > t.start - 10 && s < t.end + 10) return false;
    return true;
  }
  function suburb(self, group, s0, s1) {
    const M = self.mats, G = geo();
    if (!M.cityFurn || !Mg) return;
    const season = self.season, winter = season === 'winter';
    const furn = new Mg(), flor = [], red = new Strip(), paint = new Strip(), paint2 = new Strip();
    const gy = function (s, lat) { return R13.Renderer.groundY(s, lat); };
    const leafCol = season === 'autumn' ? [0xc8a02a, 0xb8862a] : (season === 'spring' ? [0x8cc152, 0x7cb648] : [0x4f7f3a, 0x5d8a40]);
    const dyn = group.userData.dynSigns || [];
    const posts = R13.signplan ? R13.signplan.near(s0 - 40, s1 + 40) : [];
    const free = function (s, lat) {
      if (RT.riverClear(s)) return false;
      for (const sg of RT.SIGNALS) if (s > sg.s - 8 && s < sg.s + 26) return false;
      if (R13.crossroads && R13.crossroads.hit(s, lat, 0.8)) return false;
      for (const t of RT.TURNS) if (s > t.start - 40 && s < t.end + 40) return false;
      for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 130 && lat < 0) return false;
      const m = ((s % 34) + 34) % 34; if (lat < 0 && (m < 5 || m > 29)) return false;         // 電柱（34 m ごと）
      for (const d of dyn) if ((d.lat < 0) === (lat < 0) && Math.abs(s - d.s) < (d.w >= 3 ? 9 : 4.5)) return false;   // 店のポール看板・のぼり旗
      if (posts.length && R13.signplan.keepOut(posts, s, lat, 1.4, true, false)) return false;
      if (!RT.ownCell(s, lat, 3.5)) return false;
      return true;
    };
    // 並木：歩道の車道側に 19 m ごと
    for (let s = Math.ceil(s0 / 19) * 19; s < s1; s += 19) {
      if (s < SUB.a + 30 || s > SUB.b) continue;
      [-1, 1].forEach(function (side) {
        const ss = s + (side > 0 ? 9 : 0), lat = side * (edgeOf(ss, side) + 0.95);
        if (ss >= s1 || !free(ss, lat)) return;
        const p = RT.pointAt(ss, lat), y = gy(ss, lat);
        flor.push({ x: p.x, y: y, z: p.z, h: 6.4 + hash(ss) * 1.5, kind: hash(ss * 1.9) < 0.3 ? 'small' : 'keyaki', c: leafCol[Math.floor(hash(ss * 0.7) * leafCol.length)], f: 0.88 + hash(ss * 2.3) * 0.24 });
      });
    }
    // 交差点の手前 30 m は車線境界線をオレンジの実線に（車線変更禁止）
    RT.SIGNALS.forEach(function (sg) {
      if (sg.turn || sg.s < SUB.a || sg.s > SUB.b) return;
      const a = Math.max(s0, sg.s - 34), b = Math.min(s1, sg.s - 2);
      if (a >= b || RT.lanesAt(a, 1) < 2) return;
      band(paint, a, b, -3.575, -3.425, 0.024, 4, 2);
      band(paint, a, b, 3.425, 3.575, 0.024, 4, 2);
    });
    // 片側1車線の区間：中央に赤いカラー舗装の帯（両わきに白線）
    const a = Math.max(s0, RED.a), b = Math.min(s1, RED.b);
    if (a < b) {
      let st = a;
      for (let s = a; s <= b; s += 2) {
        const stop = s >= b || !redBand(s);
        if (stop) { if (s - st > 4) { band(red, st, s, -0.8, 0.8, 0.012, 4, 2); band(paint2, st, s, -0.92, -0.8, 0.02, 4, 2); band(paint2, st, s, 0.8, 0.92, 0.02, 4, 2); } st = s + 2; }
      }
    }
    if (!M.orangeLine) M.orangeLine = new THREE.MeshStandardMaterial({ color: 0xf0a020, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    if (!M.redBand) M.redBand = new THREE.MeshStandardMaterial({ color: winter ? 0xa0675e : 0x8e4a40, map: M.bikeLane ? M.bikeLane.map : null, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const rm = red.mesh(M.redBand); if (rm) { rm.receiveShadow = true; group.add(rm); }
    const pm = paint.mesh(M.orangeLine); if (pm) group.add(pm);
    if (!M.whiteLine) M.whiteLine = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const wm = paint2.mesh(M.whiteLine); if (wm) group.add(wm);
    const fm = furn.mesh(M.cityFurn); if (fm) { fm.castShadow = true; fm.receiveShadow = true; group.add(fm); }
    R13.flora.add(self, group, flor);
  }

  // ================================================================ 路肩のランブルストリップス（郊外・田園・山あい）
  // 外側線のすぐ外に、横向きの浅い溝を 0.9 m おきに。タイヤが乗ると音と振動（simulation.js / game.js）
  function rumbleTex() {
    const c = canvas(8, 64), g = c.getContext('2d');
    g.clearRect(0, 0, 8, 64);
    const gr = g.createLinearGradient(0, 0, 0, 24); gr.addColorStop(0, 'rgba(24,24,26,0.62)'); gr.addColorStop(0.5, 'rgba(38,38,40,0.6)'); gr.addColorStop(1, 'rgba(80,80,82,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, 8, 16);
    return tex(c, true, true);
  }
  function rumble(self, group, s0, s1) {
    if (s1 < 2700 || s0 > 32700) return;
    const M = self.mats;
    if (!M.rumble) M.rumble = new THREE.MeshStandardMaterial({ map: rumbleTex(), transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const st = new Strip();
    let a = null;
    for (let s = s0; s <= s1; s += 2) {
      const on = s < s1 && RT.rumbleAt(s) && !(R13.crossroads && (R13.crossroads.near(s, -1, -2) || R13.crossroads.near(s + 2, -1, -2)));      // 脇道の口では切る
      if (on && a == null) a = s;
      if (!on && a != null) {
        // 道幅が変わるところでも外側線に沿うよう、短く区切って貼る
        for (let q = a; q < s; q += 6) { const qb = Math.min(s, q + 6), hw = RT.halfWidth((q + qb) / 2); band(st, q, qb, -(hw + 0.52), -(hw + 0.12), 0.016, 0.9, 6); }
        a = null;
      }
    }
    const m = st.mesh(M.rumble); if (m) { m.receiveShadow = true; m.renderOrder = 1; group.add(m); }
  }

  const origBuild = P._buildChunk;
  P._buildChunk = function (k) {
    const group = origBuild.call(this, k);
    const s0 = k * 100, s1 = s0 + 100;
    if (s1 > NANOKA.a - 10 && s0 < CIVIC.b + 10) { try { build(this, group, k, s0, s1); } catch (e) { if (G.console) console.error(e); } }
    if (s1 > SUB.a && s0 < SUB.b) { try { suburb(this, group, s0, s1); } catch (e) { if (G.console) console.error(e); } }
    try { rumble(this, group, s0, s1); } catch (e) { if (G.console) console.error(e); }
    return group;
  };

  // ================================================================ 文翔館（造形は city-hero.js）
  // 同じ材質の部品を1つのメッシュにまとめる（描画の呼び出し回数と影の計算を減らす）
  function mergeByMaterial(root) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), victims = [];
    root.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.geometry.attributes.normal) victims.push(o); });
    victims.forEach(function (o) {
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(m);
      let b = buckets.get(o.material); if (!b) { b = { geos: [], cast: false, recv: false }; buckets.set(o.material, b); }
      b.geos.push(geo); b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow;
      if (o.parent) o.parent.remove(o);
    });
    buckets.forEach(function (b, mat) {
      let n = 0; b.geos.forEach(function (g) { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      b.geos.forEach(function (g) {
        const c = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
        o += c; g.dispose();
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; root.add(mesh);
    });
  }
  function bunshokan(g, ctx) {
    const self = ctx.self, M = self.mats, blobs = [], winter = ctx.winter, r = rng(1916);
    ctx.paver = M.paver ? M.paver.map : null;
    ctx.shrub = function (_g, x, z, q) { blobs.push({ x: x, y: q * 0.72, z: z, sx: q, sy: q * 0.85, sz: q, rot: x, c: winter ? 0x5f7a5c : 0x3f6a34 }); };
    R13.hero.bunshokan(g, ctx); mergeByMaterial(g); g.userData.lightUp = [g.position.y, 8, 0xffb668, 0.95];      // 夜はライトアップ（night.js）
    // 建物のわきと後ろのヒマラヤスギ、前庭の丸く刈り込んだ植え込み
    R13.flora.add(self, g, [[-41, 6, 17], [42, 5, 16], [-45, -10, 20], [47, -12, 19], [-38, -30, 18], [36, -31, 17], [-52, 14, 15], [54, 12, 14]].map(function (t, i) { return { x: t[0], y: 0, z: t[1], h: t[2] * 1.06, kind: 'himalaya', c: 0x4a6052, f: 0.92 + r() * 0.16, id: i }; }));
    for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, x = sd * (12.6 + (i >> 1) * 3.0); ctx.shrub(g, x, 20.6, 1.15 + r() * 0.25); }
    addBlobs(self, g, blobs, true);
  }
  function addBlobs(self, group, list, shadow) {
    const M = self.mats; if (!list.length) return;
    const m = new THREE.InstancedMesh(self.geo.canopy, M.leafEver || M.leaf, list.length), d = new THREE.Object3D(), col = new THREE.Color();
    list.forEach(function (o, i) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot || 0, 0); d.scale.set(o.sx, o.sy, o.sz); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.setHex(o.c)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = !!shadow; m.receiveShadow = true; m.userData.sharedGeo = true; group.add(m);
  }

  // 遠くのビル（renderer.js の街）の制限：七日町から見て文翔館のまわりと後ろは低い建物だけ（文翔館が空を背にして見えるように）。
  // 交差点のまわりは中低層まで。0＝建てない、数値＝高さの上限（m）、null＝制限なし
  function farLimit(s, lat) {
    const p = RT.pointAt(s, lat), x = p.x, z = p.z;
    if (z < J.zS - 6 && z > J.zS - 520 && x > J.x7 - 140 && x < J.x7 + 120) return (z < J.zS - 70 || Math.abs(x - J.x7) > 60) ? 8 : 0;   // 文翔館の後ろとわきは2階建てまで（文翔館に隠れる高さ）、前庭には建てない
    const d = Math.hypot(x - J.x7, z - J.zEW);
    if (d < 320) return 15;
    if (d < 520) return 26;
    return null;
  }
  R13.city = { KARA: KARA, merge: mergeByMaterial, edgeOf: edgeOf, busBay: busBay, farLimit: farLimit, BANK: BANK, redBand: redBand, zone: zone, core: core, noWires: noWires, NANOKA: NANOKA, CIVIC: CIVIC, bunshokan: bunshokan, bunshokanAt: bunshokanAt, freeClip: freeClip, crossStreet: crossStreet, J: J };

  // ================================================================ 歩く人・自転車（見た目だけ）
  const PPL_MAX = 120, BIKE_MAX = 16;
  const COAT_W = [0x2a3040, 0x1e1e22, 0x4a4a50, 0x5a4636, 0x6a2a34, 0x8a7a64, 0x2f3f58, 0x3a4a3a];
  const COAT_S = [0xf2f2ee, 0x8ab0d8, 0xe8c84a, 0xe8a0b0, 0x8a9a8a, 0x5a8ac0, 0xd8d0c0, 0x3a3a40];
  const PANTS = [0x2a3448, 0x1c1c1e, 0x5a5a5e, 0x8a7a60, 0x3a4a6a];
  const FRAME = [0xb8bcc2, 0x1f2f52, 0x9a2a26, 0xe8e2d0, 0x2f5a44, 0x24262a, 0x4a7aa0, 0xb8bcc2];                       // 自転車のフレームの色
  const LTH = 0.41, LSH = 0.385, CRK = 0.16;                                                                              // もも・すねの長さ、クランクの長さ（m）
  const UMB = [0x1e2a44, 0x2a2a2a, 0xc0281e, 0x2f6a8a, 0xf2f2ee, 0x7a4a8a];
  function People(self) {
    const scene = self.scene;
    // 体：肩・胸・腰のある上着（すそは少し広がる）、手足、髪のある頭。頂点の色は「その人の色」に掛ける濃淡
    const part = function (list) { const mg = new Mg(); list.forEach(function (q) { mg.add(q[0], q[1], q[2]); }); return mg.mesh(new THREE.MeshBasicMaterial()).geometry; }, I = new THREE.Matrix4();
    const lathe = function (pts, n, sx, sz) { const g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), n); g.scale(sx, 1, sz); return g; };
    const tg = part([[lathe([[0.20, 0.80], [0.195, 0.92], [0.175, 1.06], [0.19, 1.22], [0.205, 1.34], [0.18, 1.42], [0.10, 1.465], [0.06, 1.49]], 9, 1.06, 0.68), I, 0xffffff], [lathe([[0.055, 1.46], [0.075, 1.50], [0.07, 1.53]], 7, 1, 1), I, 0xc8c8c8], [new THREE.BoxGeometry(0.012, 0.6, 0.01), M4(0, 1.12, -0.133, 0, 1, 1, 1), 0x707070]]);
    const hairG = new THREE.SphereGeometry(0.114, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const head = part([[new THREE.SphereGeometry(0.1, 8, 6), M4(0, 1.615, 0, 0, 0.94, 1.18, 1), 0xffffff], [new THREE.CylinderGeometry(0.045, 0.05, 0.12, 6, 1, true), M4(0, 1.50, 0, 0, 1, 1, 1), 0xe0e0e0], [hairG, M4(0, 1.632, 0.016, 0, 0.98, 1.12, 1.03, 0.42), 0x2a2220],
      [new THREE.SphereGeometry(0.0115, 5, 4), M4(-0.036, 1.618, -0.0915, 0, 1, 1.25, 0.6), 0x201816], [new THREE.SphereGeometry(0.0115, 5, 4), M4(0.036, 1.618, -0.0915, 0, 1, 1.25, 0.6), 0x201816], [new THREE.BoxGeometry(0.014, 0.026, 0.02), M4(0, 1.592, -0.100, 0, 1, 1, 1, 0.3), 0xf4e4dc],
      [new THREE.BoxGeometry(0.034, 0.006, 0.006), M4(0, 1.556, -0.092, 0, 1, 1, 1), 0xa06058], [new THREE.SphereGeometry(0.02, 5, 4), M4(-0.096, 1.605, 0.006, 0, 0.5, 1.2, 0.9), 0xf0e4dc], [new THREE.SphereGeometry(0.02, 5, 4), M4(0.096, 1.605, 0.006, 0, 0.5, 1.2, 0.9), 0xf0e4dc]]);
    // 足：ももとすねに分ける（歩くとひざが曲がり、自転車ではペダルを踏む）。靴はすねの先
    const thigh = part([[new THREE.CylinderGeometry(0.088, 0.066, 0.45, 7, 1, true), M4(0, -0.205, 0, 0, 1, 1, 1.05), 0xffffff]]);
    const shin = part([[new THREE.SphereGeometry(0.066, 7, 4), I, 0xffffff], [new THREE.CylinderGeometry(0.064, 0.050, 0.37, 7, 1, true), M4(0, -0.185, 0, 0, 1, 1, 1.02), 0xfafafa],
      [new THREE.BoxGeometry(0.092, 0.06, 0.2), M4(0, -LSH + 0.006, -0.03, 0, 1, 1, 1), 0x4a4540], [new THREE.SphereGeometry(0.047, 6, 4), M4(0, -LSH + 0.002, -0.13, 0, 0.98, 0.68, 1.1), 0x4a4540], [new THREE.BoxGeometry(0.098, 0.018, 0.27), M4(0, -LSH - 0.028, -0.045, 0, 1, 1, 1), 0xb8b4ac]]);
    const arm = part([[new THREE.CylinderGeometry(0.055, 0.045, 0.56, 6, 1, true), M4(0, -0.27, 0, 0, 1, 1, 1), 0xf0f0f0], [new THREE.SphereGeometry(0.064, 7, 5), M4(0, -0.012, 0, 0, 1, 1, 1), 0xf4f4f4], [new THREE.SphereGeometry(0.045, 5, 4), M4(0, -0.585, 0, 0, 0.9, 1.2, 1), 0xd8b8a0]]);
    const umb = new THREE.ConeGeometry(0.55, 0.28, 10, 1, true); umb.translate(0, 2.02, 0);
    // 工事の人のヘルメット（つば付き）と、反射材のついたベスト
    const hatG = part([[new THREE.SphereGeometry(0.128, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), M4(0, 1.645, 0.004, 0, 1, 0.98, 1.10), 0xffffff], [new THREE.CylinderGeometry(0.137, 0.140, 0.016, 14), M4(0, 1.650, 0, 0, 1, 1, 1.10), 0xf0f0f0], [new THREE.BoxGeometry(0.17, 0.012, 0.09), M4(0, 1.646, -0.158, 0, 1, 1, 1, 0.16), 0xf0f0f0], [new THREE.BoxGeometry(0.03, 0.022, 0.22), M4(0, 1.768, 0, 0, 1, 1, 1), 0xffffff]]);
    const vestG = part([[lathe([[0.212, 0.98], [0.196, 1.06], [0.202, 1.20], [0.214, 1.33], [0.19, 1.425], [0.115, 1.47]], 10, 1.07, 0.72), I, 0xffffff], [lathe([[0.216, 1.10], [0.214, 1.155]], 10, 1.07, 0.73), I, 0xf6f8fa], [new THREE.BoxGeometry(0.045, 0.40, 0.012), M4(-0.105, 1.26, -0.145, 0, 1, 1, 1, 0.03), 0xf6f8fa], [new THREE.BoxGeometry(0.045, 0.40, 0.012), M4(0.105, 1.26, -0.145, 0, 1, 1, 1, 0.03), 0xf6f8fa], [new THREE.BoxGeometry(0.045, 0.40, 0.012), M4(-0.105, 1.26, 0.147, 0, 1, 1, 1), 0xf6f8fa], [new THREE.BoxGeometry(0.045, 0.40, 0.012), M4(0.105, 1.26, 0.147, 0, 1, 1, 1), 0xf6f8fa]]);
    // 自転車（前かごつきのシティサイクル）。前＝-Z、地面＝0。色の付くフレーム／銀・黒の部品／回る車輪の3つに分ける
    const rod = function (mg, a, b, r, c, n) {
      const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), D = B.clone().sub(A), L = D.length();
      mg.add(new THREE.CylinderGeometry(r, r, L, n || 6, 1, true), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1)), c);
    };
    const X90 = function (g) { g.rotateY(Math.PI / 2); return g; };
    const frameG = (function () {
      const mg = new Mg(), W = 0xffffff;
      rod(mg, [0, 0.84, -0.385], [0, 0.66, -0.43], 0.021, W); rod(mg, [0, 0.74, -0.41], [0, 0.40, -0.16], 0.021, W); rod(mg, [0, 0.40, -0.16], [0, 0.29, 0.06], 0.021, W); rod(mg, [0, 0.62, -0.37], [0, 0.47, 0.115], 0.015, W);
      rod(mg, [0, 0.29, 0.06], [0, 0.74, 0.215], 0.018, W);
      [-1, 1].forEach(function (k) { rod(mg, [k * 0.045, 0.67, -0.43], [k * 0.052, 0.33, -0.55], 0.013, W); rod(mg, [k * 0.03, 0.29, 0.07], [k * 0.055, 0.33, 0.52], 0.011, W); rod(mg, [k * 0.02, 0.66, 0.19], [k * 0.055, 0.33, 0.52], 0.009, W); });
      return mg.mesh(new THREE.MeshBasicMaterial()).geometry;
    })();
    const kitG = (function () {
      const mg = new Mg(), AG = 0xc4c8cc, BK = 0x1a1a1c, box = function (w, h, d, x, y, z, c, pitch) { mg.add(new THREE.BoxGeometry(w, h, d), M4(x, y, z, 0, 1, 1, 1, pitch || 0), c); };
      rod(mg, [0, 0.74, 0.215], [0, 0.81, 0.24], 0.013, AG); box(0.15, 0.05, 0.13, 0, 0.835, 0.30, BK); box(0.075, 0.045, 0.15, 0, 0.838, 0.18, BK);                                                  // サドル
      rod(mg, [0, 0.84, -0.385], [0, 1.0, -0.35], 0.013, AG);
      [-1, 1].forEach(function (k) { rod(mg, [0, 1.0, -0.35], [k * 0.17, 1.03, -0.37], 0.011, AG); rod(mg, [k * 0.17, 1.03, -0.37], [k * 0.25, 1.025, -0.24], 0.011, AG); rod(mg, [k * 0.25, 1.025, -0.24], [k * 0.262, 1.02, -0.13], 0.017, BK); });   // ハンドルと握り
      mg.add(X90(new THREE.TorusGeometry(0.362, 0.022, 3, 12, 2.5)), M4(0, 0.33, 0.52, 0, 1, 1, 1, -0.95), AG); mg.add(X90(new THREE.TorusGeometry(0.362, 0.022, 3, 12, 1.9)), M4(0, 0.33, -0.55, 0, 1, 1, 1, -0.35), AG);   // どろよけ
      box(0.022, 0.085, 0.50, 0.062, 0.315, 0.27, 0x3c3e42);                                                                        // チェーンケース
      box(0.13, 0.014, 0.34, 0, 0.735, 0.50, AG); [-1, 1].forEach(function (k) { rod(mg, [k * 0.06, 0.73, 0.60], [k * 0.058, 0.34, 0.53], 0.006, AG, 4); });                                    // 荷台
      const bw = 0.17, bd = 0.13, z0 = -0.60, y0 = 0.74, y1 = 0.97, G = 0x8a8e92;                                                    // 前かご（網目は横の線で）
      [-1, 1].forEach(function (k) { for (let i = 0; i < 4; i++) { const y = y0 + (y1 - y0) * i / 3, e = 1 + 0.16 * i / 3; box(0.008, 0.010, bd * 2 * e, k * bw * e, y, z0, G); box(bw * 2 * e, 0.010, 0.008, 0, y, z0 + k * bd * e, G); }
        for (let i = -2; i <= 2; i++) { rod(mg, [i * 0.08, y0, z0 + k * bd], [i * 0.093, y1, z0 + k * bd * 1.16], 0.004, G, 3); if (Math.abs(i) < 2) rod(mg, [k * bw, y0, z0 + i * 0.085], [k * bw * 1.16, y1, z0 + i * 0.098], 0.004, G, 3); } });
      box(bw * 2, 0.008, bd * 2, 0, y0, z0, 0x6a6e72); box(0.24, 0.17, 0.12, 0.01, 0.84, z0 + 0.02, 0x7a5236); box(0.20, 0.02, 0.09, 0.01, 0.93, z0 + 0.02, 0x5a3a26);                        // かごの底と荷物
      mg.add(new THREE.CylinderGeometry(0.034, 0.024, 0.07, 8), M4(0.055, 0.60, -0.50, 0, 1, 1, 1, Math.PI / 2), 0x2a2c30); mg.add(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 8), M4(0.055, 0.60, -0.538, 0, 1, 1, 1, Math.PI / 2), 0xfff6d8);          // 前の灯り
      box(0.05, 0.045, 0.02, 0, 0.61, 0.775, 0xc02018);                                                                             // 後ろの反射板
      return mg.mesh(new THREE.MeshBasicMaterial()).geometry;
    })();
    const wheelG = (function () {
      const mg = new Mg(); mg.add(X90(new THREE.TorusGeometry(0.312, 0.019, 5, 20)), I, 0x1a1a1c); mg.add(X90(new THREE.TorusGeometry(0.290, 0.010, 4, 20)), I, 0xcdd1d5);
      for (let i = 0; i < 6; i++) mg.add(new THREE.BoxGeometry(0.004, 0.58, 0.004), M4(0, 0, 0, 0, 1, 1, 1, i * Math.PI / 6 + 0.1), 0xb4b8bc);
      const hub = new THREE.CylinderGeometry(0.022, 0.022, 0.10, 6); hub.rotateZ(Math.PI / 2); mg.add(hub, I, 0x9a9ea2);
      return mg.mesh(new THREE.MeshBasicMaterial()).geometry;
    })();
    const crankG = (function () {                                     // クランク1本とペダル（中心で回る）
      const mg = new Mg(); mg.add(new THREE.BoxGeometry(0.016, CRK, 0.022), M4(0, -CRK / 2, 0, 0, 1, 1, 1), 0xb4b8bc); mg.add(new THREE.BoxGeometry(0.08, 0.02, 0.075), M4(0.045, -CRK, 0, 0, 1, 1, 1), 0x2a2c30); return mg.mesh(new THREE.MeshBasicMaterial()).geometry;
    })();
    const mat = function (opt) { return new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.85 }, opt || {})); }, vc = { vertexColors: true };
    this.torso = new THREE.InstancedMesh(tg, mat(vc), PPL_MAX + BIKE_MAX);
    this.head = new THREE.InstancedMesh(head, mat(vc), PPL_MAX + BIKE_MAX);
    this.thigh = new THREE.InstancedMesh(thigh, mat(vc), (PPL_MAX + BIKE_MAX) * 2);
    this.shin = new THREE.InstancedMesh(shin, mat(vc), (PPL_MAX + BIKE_MAX) * 2);
    this.arms = new THREE.InstancedMesh(arm, mat(vc), (PPL_MAX + BIKE_MAX) * 2);
    this.umb = new THREE.InstancedMesh(umb, mat({ side: THREE.DoubleSide, roughness: 0.5 }), PPL_MAX);
    this.hat = new THREE.InstancedMesh(hatG, mat({ vertexColors: true, roughness: 0.42 }), 16); this.vest = new THREE.InstancedMesh(vestG, mat({ vertexColors: true, emissive: 0x181408 }), 16);
    const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide });
    this.bike = new THREE.InstancedMesh(frameG, metal, BIKE_MAX);                     // フレームだけ1台ごとに色を変えるので、部品の材質は分ける（共用すると部品が黒くなる）
    const parts = metal.clone(); this.kit = new THREE.InstancedMesh(kitG, parts, BIKE_MAX); this.wheel = new THREE.InstancedMesh(wheelG, parts, BIKE_MAX * 2); this.crank = new THREE.InstancedMesh(crankG, parts, BIKE_MAX * 2);
    const noSh = [this.head, this.arms, this.umb, this.crank];
    // 色の入れものを先に作っておく：人のいない所で最初に描かれると、色なしの形で材質が組み立てられ、あとから出る人が真っ白になるため
    { const w = new THREE.Color(0xffffff); [this.torso, this.head, this.thigh, this.shin, this.arms, this.umb, this.bike, this.hat, this.vest].forEach(function (m) { m.setColorAt(0, w); }); }
    [this.torso, this.head, this.thigh, this.shin, this.arms, this.umb, this.bike, this.kit, this.wheel, this.crank, this.hat, this.vest].forEach(function (m) { m.count = 0; m.frustumCulled = false; m.castShadow = noSh.indexOf(m) < 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); });
    this.agents = []; this.key = null; this.crossDone = {};
    this.d = new THREE.Object3D(); this.c = new THREE.Color();
  }
  // 腰から足首までの位置（dy, dz）から、ももとすねの角度を求める（前＝-Z、＋の回転で前へ。ひざは前に曲がる）
  const _k = { t: 0, s: 0 };
  function knee(dy, dz, sc) {
    const a = LTH * sc, b = LSH * sc, d = Math.min(a + b - 1e-3, Math.max(0.06, Math.hypot(dy, dz)));
    _k.t = Math.atan2(-dz, -dy) + Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    _k.s = Math.atan2(-(dz + a * Math.sin(_k.t)), -(dy + a * Math.cos(_k.t)));
    return _k;
  }
  function walkZone(s, o, side) {
    const z = zone(s);
    if (z === 'nanoka') return s < NANOKA.b - 25 && !crossStreet(s, -1);
    if (z === 'civic') return !crossStreet(s, -1) && !(side > 0 && s < 1626);
    return false;
  }
  People.prototype.spawn = function (s, far, rnd, winter) {
    const side = rnd() < 0.5 ? -1 : 1, o = 2.0 + rnd() * 3.4;
    if (!walkZone(s, o, side)) return null;
    const a = { kind: 'walk', s: s, side: side, o: o, dir: rnd() < 0.5 ? 1 : -1, v: 1.05 + rnd() * 0.55, ph: rnd() * 6.28,
      ct: (winter ? COAT_W : COAT_S)[Math.floor(rnd() * 8)], cl: PANTS[Math.floor(rnd() * PANTS.length)], cu: UMB[Math.floor(rnd() * UMB.length)],
      skin: [0xe8c4a8, 0xd8b090, 0xf0d0b8][Math.floor(rnd() * 3)], sc: 0.92 + rnd() * 0.14 };
    this.agents.push(a); return a;
  };
  function agentLat(a) {
    const off = a.dodge ? a.dodge.off : 0;
    if (a.kind === 'walk') return a.side * (edgeOf(a.s, a.side) + a.o) + off;
    if (a.kind === 'bike') return a.side * (RT.edgeW(a.s, a.side) + 1.05 + (a.w || 0)) + off;
    return a.lat + off;
  }
  People.prototype.update = function (self, sim, dt) {
    const st = sim && sim.st; if (!st) return;
    const here = st.s, active = here > NANOKA.a - 300 && here < CIVIC.b + 300;
    const key = (st.tripId || '') + ':' + (self.season || '');
    if (key !== this.key) { this.agents = []; this.key = key; this.crossDone = {}; }
    const self2fest = [], winter = self.season === 'winter', rnd = Math.random, lo = here - 70, hi = here + 300;
    if (active) {
      // 歩道：七日町は 7 m に1人、官庁街は 15 m に1人。自転車：七日町の自転車レーンに 70 m に1台
      let walkers = 0, bikes = 0, comers = 0; this.agents.forEach(function (a) { if (a.kind === 'walk') walkers++; else if (a.kind === 'bike') { if (a.side < 0) bikes++; else comers++; } });
      const nLen = Math.max(0, Math.min(hi, NANOKA.b) - Math.max(lo, NANOKA.a)), cLen = Math.max(0, Math.min(hi, CIVIC.b) - Math.max(lo, CIVIC.a));
      const want = Math.min(PPL_MAX - 12, Math.round(nLen / 7 * (self.quality === 'light' ? 0.5 : 1) + cLen / 15));
      const first = walkers === 0;
      for (let t = 0; t < 40 && walkers < want; t++) {
        const s = first ? lo + rnd() * (hi - lo) : here + 170 + rnd() * 120;
        if (this.spawn(s, !first, rnd, winter)) walkers++;
      }
      // 自転車：左は同じ向きに 70 m に1台、右は手前へ向かってくる自転車が 45 m に1台
      const wantB = Math.min(6, Math.round(nLen / 70)), wantC = Math.min(BIKE_MAX - 6, Math.round(nLen / 45));
      for (let t = 0; t < 10 && (bikes < wantB || comers < wantC); t++) {
        const right = comers < wantC && (bikes >= wantB || t % 2 === 1), s = first ? lo + 30 + rnd() * (hi - lo - 30) : here + (right ? 215 : 200) + rnd() * 85;
        if (zone(s) !== 'nanoka' || crossStreet(s, 6) || s > NANOKA.b - 40) continue;
        if (this.agents.some(function (o) { return o.kind === 'bike' && o.side === (right ? 1 : -1) && Math.abs(o.s - s) < 7; })) continue;
        this.agents.push({ kind: 'bike', s: s, side: right ? 1 : -1, o: 0, w: (rnd() - 0.5) * 0.5, v: 3.4 + rnd() * 1.7, ph: rnd() * 6.28, cf: FRAME[Math.floor(rnd() * FRAME.length)], roll: rnd() * 6, ct: (winter ? COAT_W : COAT_S)[Math.floor(rnd() * 8)], cl: PANTS[Math.floor(rnd() * 5)], skin: 0xe8c4a8, sc: 1 });
        if (right) comers++; else bikes++;
      }
      // バス停で待つ人：バスが来て扉が開いたら乗りこむ
      if (R13.bus) for (let i = 0; i < R13.bus.STOPS.length; i++) {
        const q = R13.bus.STOPS[i], d = q.s - here; if (d < 60 || d > 280 || this.agents.some(function (a) { return a.kind === 'busq' && a.i === i; })) continue;
        const n = q.shelter ? 3 : 2, e = edgeOf(q.s, q.side), wide = !!zone(q.s);
        for (let k = 0; k < n; k++) this.agents.push({ kind: 'busq', i: i, side: q.side, s: q.s + q.side * (3.0 + k * 1.0 + rnd() * 0.3), lat: q.side * (e + (wide ? 0.95 : 0.98)), to: 0, v: 1.15, wait: 0.5 + k * 1.3, ph: rnd() * 6.28,
          ct: (winter ? COAT_W : COAT_S)[Math.floor(rnd() * 8)], cl: PANTS[Math.floor(rnd() * 5)], cu: UMB[Math.floor(rnd() * UMB.length)], skin: [0xe8c4a8, 0xd8b090, 0xf0d0b8][Math.floor(rnd() * 3)], sc: 0.9 + rnd() * 0.16 });
      }
      // 赤信号（車側）で横断歩道を渡る人
      const self2 = this;
      SIG.concat([RT.SIGNALS.filter(function (g) { return g.turn; })[0]]).forEach(function (sg) {
        if (!sg || sg.s < here - 10 || sg.s > here + 160) return;
        const state = RT.signalState(sg, st.time || 0);
        const cyc = Math.floor(((st.time || 0) + sg.offset) / sg.cycle), id = sg.id + ':' + cyc;
        if (state === 2 && !self2.crossDone[id]) {
          self2.crossDone[id] = true;
          // 赤信号（車側）が始まって 0.5〜1.5 秒で歩き出し、青に変わる 2 秒前には渡りきる
          const p = (((st.time || 0) + sg.offset) % sg.cycle + sg.cycle) % sg.cycle, el = p - sg.green - sg.yellow, win = sg.red - 2.0;
          const n = 2 + Math.floor(rnd() * 4), cw = sg.turn ? 3.5 : (rnd() < 0.5 ? 3.5 : 19.5);
          const L = -edgeOf(sg.s, -1) - 1.0, R = edgeOf(sg.s, 1) + 1.0;
          for (let i = 0; i < n; i++) {
            const fromL = rnd() < 0.5, from = fromL ? L - rnd() * 1.2 : R + rnd() * 1.2, to = fromL ? R + 1.2 : L - 1.2;
            const t0 = 0.5 + rnd() * 1.0, dur = win - t0;
            if (dur < 3) continue;
            const v = Math.abs(to - from) / dur, done = Math.max(0, el - t0);
            if (done >= dur) continue;
            self2.agents.push({ kind: 'cross', s: sg.s + cw + (rnd() - 0.5) * 2.4, lat: from + Math.sign(to - from) * v * done, to: to, v: v, ph: rnd() * 6.28, sg: sg,
              ct: (winter ? COAT_W : COAT_S)[Math.floor(rnd() * 8)], cl: PANTS[Math.floor(rnd() * 5)], cu: UMB[Math.floor(rnd() * UMB.length)], skin: 0xe8c4a8, sc: 0.92 + rnd() * 0.14, wait: Math.max(0, t0 - el) });
          }
        }
      });
    }
    // ゴールの芋煮会に集まった人（テントのまわりで待っている。車が近づくと手を振る）
    if (st.s > RT.TOTAL - 330 && !this.agents.some(function (a) { return a.kind === 'fest'; })) {
      const T = RT.TOTAL, L = [];
      for (let i = 0; i < 14; i++) L.push([-6.6 - (i % 3) * 0.85, 13 - i * 1.55]);                      // 左のテントの前
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3; L.push([9.4 + Math.cos(a) * (2.7 + (i % 2) * 0.7), 1.6 + Math.sin(a) * (2.7 + (i % 2) * 0.7), a]); }   // 大鍋のまわり
      for (let i = 0; i < 8; i++) L.push([(i % 2 ? 1 : -1) * (4.7 + (i % 3) * 0.3), 27 - i * 2.9]);      // 道の両わき
      L.forEach(function (q, i) { self2fest.push({ kind: 'fest', s: T - q[1], lat: q[0], ring: q[2], ph: i * 1.7, v: 0, wave: i % 3 !== 1, ct: (winter ? COAT_W : COAT_S)[Math.floor(hash(i * 3.1) * 8)], cl: PANTS[Math.floor(hash(i * 5.3) * 5)], cu: UMB[i % 6], skin: [0xe8c4a8, 0xd8b090, 0xf0d0b8][i % 3], sc: i % 7 === 3 ? 0.68 : 0.9 + hash(i) * 0.14 }); });
      this.agents = this.agents.concat(self2fest);
    }
    // 動かして、範囲の外の人は消す
    const keep = [];
    for (const a of this.agents) {
      if (a.kind === 'walk') { a.s += a.dir * a.v * dt; if (!walkZone(a.s, a.o, a.side)) continue; }
      else if (a.kind === 'bike') {
        const dir = a.side < 0 ? 1 : -1;                          // 左は同じ向き、右は手前へ
        let hold = dir > 0 && R13.bus && R13.bus.blocksBike(sim, a.s, 1);                             // バス停のバスの後ろで待つ
        if (!hold) for (const g of SIG) { const d = ((dir > 0 ? g.s - 0.8 : g.s + 22.6) - a.s) * dir; if (d > 0 && d < 2.6 && RT.signalState(g, st.time || 0) !== 0) { hold = true; break; } }      // 赤信号では止まる
        if (!hold) for (const o of this.agents) if (o !== a && o.kind === 'bike' && o.side === a.side && (o.s - a.s) * dir > 0 && (o.s - a.s) * dir < 2.4) { hold = true; break; }
        a.cv = (a.cv == null ? a.v : a.cv) + ((hold ? 0 : a.v) - (a.cv == null ? a.v : a.cv)) * Math.min(1, dt * 4);
        a.roll = (a.roll || 0) + a.cv * dt / 0.33; a.s += dir * a.cv * dt; if (zone(a.s) !== 'nanoka' || a.s > NANOKA.b - 30) continue;
      }
      else if (a.kind === 'busq') {
        const bus = R13.bus.atStop(sim, a.i), q = R13.bus.STOPS[a.i]; a.go = false;
        if (bus) { if (a.wait > 0) a.wait -= dt; else { const ds = q.s + q.side * 3.95 - a.s, tl = q.side * (RT.edgeW(q.s, q.side) + R13.bus.OFF + 1.0), dl = tl - a.lat, l = Math.hypot(ds, dl); if (l < 0.15) continue; const m = Math.min(l, a.v * dt); if (Math.abs(ds) > 0.25) a.s += Math.sign(ds) * Math.min(Math.abs(ds), m); else a.lat += Math.sign(dl) * Math.min(Math.abs(dl), m); a.go = true; } }
      }
      else if (a.kind === 'fest') { if (st.s < RT.TOTAL - 360) continue; }
      else {
        if (a.sg && RT.signalState(a.sg, st.time || 0) !== 2) { a.wait = 0; a.v = Math.max(a.v, 3.2); }   // 念のため：青になっても道路にいたら小走りで渡りきる
        if (a.wait > 0) a.wait -= dt; else { const d = a.to - a.lat, step = Math.sign(d) * a.v * dt; if (Math.abs(d) < 0.2) continue; a.lat += Math.abs(step) > Math.abs(d) ? d : step; }
      }
      if (a.dodge) {                                              // 車にぶつかられて、よろけて避ける
        a.dodge.t -= dt; a.dodge.off += a.dodge.dir * Math.max(0, a.dodge.t) * 4.5 * dt;
        if (a.dodge.t <= -1.6) { if (a.kind === 'cross') a.lat += a.dodge.off; else a.o = (a.o || 0) + (a.kind === 'walk' ? a.side * a.dodge.off : 0); a.dodge = null; }
      }
      a.ph += dt * (a.kind === 'bike' ? 1.35 * (a.cv == null ? a.v : a.cv) : 7.2 * (a.v / 1.3));
      if (a.s < lo - 20 || a.s > hi + 60) continue;
      keep.push(a);
    }
    this.agents = keep;
    // 自分の車とぶつかったか（まちなかで人・自転車に接触すると、速度取締りと同じくその場で減点）
    if (this.checkHits && sim.pedestrianHit && st.speed > 0.8) {
      const hl = (sim.dims ? sim.dims.len : 4.4) / 2 + 0.25, hw = (sim.dims ? sim.dims.wid : 1.8) / 2 + 0.25;
      for (const a of keep) {
        if (a.dodge || a.kind === 'fest' || a.kind === 'busq' || (a.kind === 'cross' && a.wait > 0 && Math.abs(a.lat) > 6)) continue;
        if (Math.abs(a.s - st.s) > hl) continue;
        const lat = agentLat(a);
        if (Math.abs(lat - st.x) > hw) continue;
        const dir = lat >= st.x ? 1 : -1;
        a.dodge = { t: 0.45, dir: dir, off: 0 };
        if (sim.pedestrianHit(a.kind === 'bike' ? 'bike' : 'walk')) break;
      }
    }
    // 描く
    const rain = (self.rainMesh && self.rainMesh.visible) || (self.weatherW > 0.35);
    const d = this.d, c = this.c; let ni = 0, nl = 0, nu = 0, nb = 0, nh = 0;
    const T = this.torso, H = this.head, Th = this.thigh, Sh = this.shin, U = this.umb, BK = this.bike;
    // extra：ほかの場面の人（events-view.js のサイクリスト、roadwork-view.js の誘導員など）。立ち方・腕の角度は、そちらで決める
    for (const a of (this.extra && this.extra.length ? this.extra : []).concat(this.extra2 && this.extra2.length ? this.extra2 : [], keep)) {
      if (ni >= PPL_MAX + BIKE_MAX) break;
      let lat, yaw, y, p;
      lat = agentLat(a);
      if (a.kind === 'rider' || a.kind === 'act') { p = RT.pointAt(a.s, lat); y = a.y != null ? p.y + a.y : (Math.abs(lat) > edgeOf(a.s, lat < 0 ? -1 : 1) ? R13.Renderer.groundY(a.s, lat) : p.y); yaw = -p.h + (a.yaw || 0); } else
      if (a.kind === 'walk') { p = RT.pointAt(a.s, lat); y = R13.Renderer.groundY(a.s, lat); yaw = -p.h + (a.dir > 0 ? 0 : Math.PI); }
      else if (a.kind === 'bike') { p = RT.pointAt(a.s, lat); y = p.y; yaw = -p.h + (a.side > 0 ? Math.PI : 0); }
      else if (a.kind === 'fest') { p = RT.pointAt(a.s, lat); y = p.y + 0.05; const me = RT.pointAt(st.s, st.x), dx = me.x - p.x, dz = me.z - p.z; yaw = a.ring != null && !(Math.hypot(dx, dz) < 60) ? -p.h + Math.PI / 2 - a.ring : Math.atan2(-dx, -dz); }
      else { p = RT.pointAt(a.s, lat); y = Math.abs(lat) > 0 && (lat < -edgeOf(a.s, -1) || lat > edgeOf(a.s, 1)) ? R13.Renderer.groundY(a.s, lat) : p.y; yaw = -p.h + (a.to > a.lat ? -Math.PI / 2 : Math.PI / 2); if (a.wait > 0) yaw = -p.h + (a.to > a.lat ? -Math.PI / 2 : Math.PI / 2); }
      const sc = a.sc, own = a.kind === 'rider', cyc = a.kind === 'bike' || own, moving = a.kind === 'act' ? !!a.walk : a.kind === 'busq' ? !!a.go : (!(a.kind === 'cross' && a.wait > 0) && a.kind !== 'fest');
      const bob = cyc || !moving ? 0 : Math.abs(Math.cos(a.ph)) * 0.032 * sc - 0.012, lean = a.dodge ? a.dodge.dir * Math.min(0.5, Math.max(0, a.dodge.t + 1.2) * 0.35) : 0;   // よろける
      const cy = Math.cos(yaw), sy = Math.sin(yaw), stop = cyc ? 1 - Math.min(1, (a.cv == null ? a.v : a.cv) / 1.2) : 0;               // stop：自転車が止まっている（両足を地面に着く）
      const hy = cyc ? (own ? 0.93 : 0.905) - 0.045 * stop : 0.84 * sc + bob - (a.sit || 0), hz = cyc ? 0.215 - 0.10 * stop : 0, tilt = own ? 0.62 - 0.3 * stop : (cyc ? 0.17 - 0.12 * stop : (a.bow || 0));   // 腰の高さ・前後、上体の傾き
      const at = function (lx, ly, lz) { d.position.set(p.x + lx * cy + lz * sy, y + ly, p.z - lx * sy + lz * cy); };
      at(0, hy - 0.84 * sc * Math.cos(tilt), hz + 0.84 * sc * Math.sin(tilt)); d.rotation.set(-tilt, yaw, lean, 'YXZ'); d.scale.set(sc, sc, sc); d.updateMatrix();
      T.setMatrixAt(ni, d.matrix); T.setColorAt(ni, c.setHex(a.ct));
      H.setMatrixAt(ni, d.matrix); H.setColorAt(ni, c.setHex(a.skin));
      if (a.hat != null && nh < 16) { this.hat.setMatrixAt(nh, d.matrix); this.hat.setColorAt(nh, c.setHex(a.hat)); this.vest.setMatrixAt(nh, d.matrix); this.vest.setColorAt(nh, c.setHex(a.vest)); nh++; }
      for (let lr = -1; lr <= 1; lr += 2) {
        const ph = a.ph + (lr > 0 ? Math.PI : 0); let th, sh, roll = 0;
        if (cyc) {                                                  // ペダル（右回り）に足を乗せる。止まったら地面へ
          const py = 0.29 - CRK * Math.cos(ph), pz = 0.06 + CRK * Math.sin(ph), fy = (py + 0.055) * (1 - stop) + 0.045 * stop, fz = (pz + 0.035) * (1 - stop) + (0.04 + lr * 0.05) * stop;
          const q = knee(fy - hy, fz - hz, sc); th = q.t; sh = q.s; roll = lr * (0.05 + 0.10 * stop);
          if (nb < BIKE_MAX && !own) { at(lr * 0.075, 0.29, 0.06); d.rotation.set(-ph, yaw + (lr < 0 ? Math.PI : 0), 0, 'YXZ'); if (lr < 0) d.rotation.x = ph; d.scale.set(1, 1, 1); d.updateMatrix(); this.crank.setMatrixAt(nb * 2 + (lr > 0 ? 1 : 0), d.matrix); }
        } else if (moving) { th = 0.07 + 0.40 * Math.sin(ph); sh = th - 0.10 - 0.85 * Math.pow(Math.max(0, Math.cos(ph)), 1.4); }
        else if (a.sit) { th = 1.45; sh = -0.1; }
        else { th = 0.015; sh = -0.02; }
        const hx = lr * 0.094 * sc, a1 = LTH * sc;
        at(hx, hy, hz); d.rotation.set(th, yaw, roll, 'YXZ'); d.scale.set(sc, sc, sc); d.updateMatrix();
        Th.setMatrixAt(nl, d.matrix); Th.setColorAt(nl, c.setHex(a.cl));
        at(hx + a1 * Math.sin(roll), hy - a1 * Math.cos(roll) * Math.cos(th), hz - a1 * Math.cos(roll) * Math.sin(th)); d.rotation.set(sh, yaw, roll, 'YXZ'); d.updateMatrix();
        Sh.setMatrixAt(nl, d.matrix); Sh.setColorAt(nl, c.setHex(a.cl));
        // 腕：足と反対に振る。自転車はハンドルを握る。傘の人は右手を上げる
        if (cyc) {
          const ay = hy + 0.53 * sc * Math.cos(tilt), az = hz - 0.53 * sc * Math.sin(tilt), dy = (own ? 0.93 : 1.035) - ay, dz = (own ? -0.45 : -0.17) - az, ln = Math.hypot(dy, dz);
          at(lr * 0.215 * sc, ay, az); d.rotation.set(Math.atan2(-dz, -dy), yaw, lr * 0.07, 'YXZ'); d.scale.set(sc, ln / 0.585, sc);
        } else if (a.kind === 'act' && a.arm) {                              // [左腕の前後, 左腕の開き, 右腕の前後, 右腕の開き]
          const k = lr > 0 ? 2 : 0; at(lr * 0.225 * sc, hy + 0.53 * sc * Math.cos(tilt), hz - 0.53 * sc * Math.sin(tilt)); d.rotation.set(a.arm[k], yaw, lr * (0.06 + a.arm[k + 1]), 'YXZ'); d.scale.set(sc, sc, sc);
        } else {
          const hold = rain && a.cu != null && lr > 0, aw = hold ? 2.1 : a.kind === 'fest' ? (a.wave && lr > 0 ? 2.75 + Math.sin(a.ph * 1.0 + (self.time || 0) * 7) * 0.32 : 0.75) : (moving ? -Math.sin(ph) * 0.42 : 0.04);
          at(lr * 0.225 * sc, bob + 1.37 * sc, 0); d.rotation.set(aw, yaw, lr * 0.10, 'YXZ'); d.scale.set(sc, sc, sc);
        }
        d.updateMatrix(); this.arms.setMatrixAt(nl, d.matrix); this.arms.setColorAt(nl, c.setHex(a.ct)); nl++;
      }
      if (rain && !cyc && a.kind !== 'act' && a.cu != null && nu < PPL_MAX) {
        d.position.set(p.x, y + bob, p.z); d.rotation.set(0.12, yaw, 0, 'YXZ'); d.scale.set(sc, sc, sc); d.updateMatrix();
        U.setMatrixAt(nu, d.matrix); U.setColorAt(nu, c.setHex(a.cu)); nu++;
      }
      if (cyc && !own && nb < BIKE_MAX) {
        at(0, 0, 0); d.rotation.set(0, yaw, 0, 'YXZ'); d.scale.set(1, 1, 1); d.updateMatrix(); BK.setMatrixAt(nb, d.matrix); BK.setColorAt(nb, c.setHex(a.cf || 0xb8bcc2)); this.kit.setMatrixAt(nb, d.matrix);
        for (let k = 0; k < 2; k++) { at(0, 0.33, k ? 0.52 : -0.55); d.rotation.set(-(a.roll || 0), yaw, 0, 'YXZ'); d.updateMatrix(); this.wheel.setMatrixAt(nb * 2 + k, d.matrix); }
        nb++;
      }
      ni++;
    }
    T.count = ni; H.count = ni; Th.count = nl; Sh.count = nl; this.arms.count = nl; U.count = nu; BK.count = nb; this.kit.count = nb; this.wheel.count = nb * 2; this.crank.count = nb * 2; this.hat.count = nh; this.vest.count = nh;
    [T, H, Th, Sh, this.arms, U, BK, this.kit, this.wheel, this.crank, this.hat, this.vest].forEach(function (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  };
  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    try {
      if (this.quality !== 'off') {
        if (!this._people) this._people = new People(this);
        this._people.checkHits = !(opts && (opts.cine || opts.replay || opts.intro != null)) && !!(sim && sim.st && !sim.st.finished);
        this._people.update(this, sim, Math.min(dt || 0, 0.1));
      }
    } catch (e) { if (!this._pplErr) { this._pplErr = true; if (G.console) console.error(e); } }
    return origRender.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
