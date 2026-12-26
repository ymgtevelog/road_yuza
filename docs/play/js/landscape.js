/* landscape.js — 沿道を山形の実景に近づける作り込み（1.0.0）。renderer.js / visuals.js の後に読む。
   ・ビル：階数と間口に合わせて窓を並べる（インスタンスの大きさから窓の数を決める）。まちなかのビルは1階が店先
   ・電柱：腕金・がいし・変圧器・たるんだ電線・袖看板（電柱広告）
   ・山の斜面：樹冠の質感（新緑・深緑・紅葉・雪の森）、切土ののり面（コンクリートの法枠・モルタル吹付け）
   ・クロマツ：庄内海岸の防砂林。海風で内陸側に傾いた幹と、平たく広がる枝葉 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype;
  const JP_FONT = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';

  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, repeat) {
    const t = new THREE.CanvasTexture(c);
    if (repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function rgb(hex) { return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]; }
  // 高さ場 → 法線マップ（周期境界）
  function normalMap(hf, w, h, k) {
    const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = hf[y * w + (x - 1 + w) % w], r = hf[y * w + (x + 1) % w], u = hf[((y - 1 + h) % h) * w + x], d = hf[((y + 1) % h) * w + x];
      let nx = (l - r) * k, ny = (u - d) * k, nz = 1; const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
      const i = (y * w + x) * 4; img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return tex(c, false);
  }

  // ================================================================ ビルの窓
  // 1枚 = 横4スパン（3 m ごと）× 縦4階（3.3 m ごと）。点灯版も同じ並び。
  const BW = 128, BH = 128;
  function bldgPlan() {
    const r = rng(4051), plan = [];
    for (let f = 0; f < 4; f++) for (let w = 0; w < 4; w++) plan.push({ f: f, w: w, k: r(), k2: r(), k3: r() });
    return plan;
  }
  // mode: 'base'（昼の色）／'lit'（灯った窓）／'mask'（白＝壁：建物ごとの色を掛ける所）
  function bldgTex(mode) {
    const lit = mode === 'lit', mask = mode === 'mask';
    const c = canvas(BW, BH), g = c.getContext('2d'), plan = bldgPlan(), r = rng(77);
    if (mask) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, BW, BH); g.fillStyle = '#000';
      plan.forEach(function (p) { g.fillRect(5 + p.w * 32 - 2, p.f * 32 + 6 - 2, 26, 22); });
      return tex(c, false);
    }
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH); }
    else {
      g.fillStyle = '#eeede8'; g.fillRect(0, 0, BW, BH);
      for (let i = 0; i < 900; i++) { const v = 200 + Math.floor(r() * 50); g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',0.25)'; g.fillRect(r() * BW, r() * BH, 2, 2); }
      for (let f = 0; f < 4; f++) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, f * 32 + 29, BW, 3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, f * 32 + 28, BW, 1); }
      g.fillStyle = 'rgba(60,50,40,0.05)'; for (let x = 0; x < BW; x += 32) g.fillRect(x + 30, 0, 2, BH);
    }
    plan.forEach(function (p) {
      const x = 5 + p.w * 32, y = p.f * 32 + 6, ww = 22, hh = 18;
      if (lit) {
        if (p.k > 0.8) { g.fillStyle = p.k2 > 0.5 ? '#ffdc98' : '#fff0c8'; g.fillRect(x, y, ww, hh); }
        else if (p.k > 0.55) { g.fillStyle = '#b8955a'; g.fillRect(x, y, ww, hh); }
        return;
      }
      g.fillStyle = '#c9cbc8'; g.fillRect(x - 2, y - 2, ww + 4, hh + 4);                               // サッシ
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      gr.addColorStop(0, '#3d5163'); gr.addColorStop(0.55, '#566c7e'); gr.addColorStop(1, '#2f3f4c');
      g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      if (p.k > 0.72) { g.fillStyle = p.k2 > 0.5 ? '#e9e2cf' : '#d8dde0'; g.fillRect(x + 1, y + 1, ww - 2, hh * (0.4 + p.k3 * 0.5)); }   // カーテン・ブラインド
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x, y + hh * 0.7); g.lineTo(x + ww * 0.55, y); g.lineTo(x + ww * 0.8, y); g.lineTo(x, y + hh); g.fill();   // 空の映り込み
      g.fillStyle = '#c9cbc8'; g.fillRect(x + ww / 2 - 1, y, 2, hh);                                          // 中桟
      if (p.f % 2 === 1 && p.k2 > 0.6) { g.fillStyle = '#d6d6d2'; g.fillRect(x - 3, y + hh + 1, ww + 6, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 3, y + hh + 4, ww + 6, 1); }   // ベランダの手すり
    });
    return tex(c, true);
  }
  // 1階の店先：1枚 = 4区画（4 m ごと）× 1階。上の帯は看板（インスタンス色で店ごとの色になる）
  function shopTex(mode) {
    const lit = mode === 'lit', mask = mode === 'mask';
    const W = 128, H = 32, c = canvas(W, H), g = c.getContext('2d'), r = rng(19);
    if (mask) {                                                    // 看板の帯と軒だけに店の色
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
      for (let b = 0; b < 4; b++) g.fillRect(b * 32 + 1, 0, 30, 6);
      g.fillRect(0, 0, W, 1);
      return tex(c, false);
    }
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
    else { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, W, H); }
    for (let b = 0; b < 4; b++) {
      const x = b * 32, door = r() < 0.3, k = r();
      if (lit) {
        g.fillStyle = '#fff4d8'; g.fillRect(x, 1, 32, 6);
        g.fillStyle = k > 0.3 ? '#ffe0a0' : '#c8a060'; g.fillRect(x + 3, 10, 26, 20);
        continue;
      }
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 7, 32, 2);                                     // 看板の下の影
      g.fillStyle = '#ffffff'; g.fillRect(x + 1, 1, 30, 5);                                             // 看板（色はインスタンス色）
      g.fillStyle = 'rgba(40,40,40,0.55)'; for (let i = 0; i < 4; i++) g.fillRect(x + 4 + i * 6 + r() * 2, 2.5, 4, 2);   // 店名の文字
      const gr = g.createLinearGradient(0, 10, 0, 30);
      gr.addColorStop(0, '#26323c'); gr.addColorStop(0.5, '#3c4a56'); gr.addColorStop(1, '#1e262d');
      g.fillStyle = '#cfd2d2'; g.fillRect(x + 2, 9, 28, 22);
      g.fillStyle = gr; g.fillRect(x + 3, 10, 26, 20);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 5, 11, 6, 18);
      if (door) { g.fillStyle = '#cfd2d2'; g.fillRect(x + 15, 10, 2, 20); g.fillStyle = '#9aa'; g.fillRect(x + 13, 19, 1, 3); g.fillRect(x + 18, 19, 1, 3); }
      else if (k > 0.5) { g.fillStyle = 'rgba(230,220,190,0.55)'; g.fillRect(x + 4, 22, 24, 7); }      // 商品の棚
    }
    g.fillStyle = lit ? '#000' : '#6a6a66'; g.fillRect(0, 30, W, 2);
    return tex(c, true);
  }
  // インスタンスの大きさから窓の数・階数を決めて UV を伸ばす（窓の大きさがどの建物でも同じになる）
  function scaledUV(mat, perW, perH, tileW, tileH, key) {
    mat.onBeforeCompile = function (sh) {
      // alphaMap の白い所だけにインスタンス色を掛ける（窓ガラス・店先のガラスは色を付けない）
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', [
        '#if defined( USE_COLOR ) && defined( USE_ALPHAMAP ) && !defined( USE_COLOR_ALPHA )',
        '  diffuseColor.rgb *= mix( vec3( 1.0 ), vColor, texture2D( alphaMap, vUv ).g );',
        '#else',
        '  #include <color_fragment>',
        '#endif'].join('\n')).replace('#include <alphamap_fragment>', '');
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', [
        '#include <uv_vertex>',
        '#if defined(USE_INSTANCING) && defined(USE_UV)',
        '  vec3 bSc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));',
        '  float bWd = abs(normal.x) > 0.5 ? bSc.z : bSc.x;',
        '  float bN = max(1.0, floor(bWd / ' + perW.toFixed(2) + ' + 0.5));',
        '  float bF = max(1.0, floor(bSc.y / ' + perH.toFixed(2) + ' + 0.5));',
        '  vUv = abs(normal.y) > 0.5 ? vec2(0.012, 0.988) : vec2(uv.x * bN / ' + tileW.toFixed(1) + ', uv.y * bF / ' + tileH.toFixed(1) + ');',
        key === 'shopI' ? '  vUv.x += abs(normal.y) > 0.5 ? 0.0 : floor(fract(sin(dot(floor(instanceMatrix[3].xz * 2.0), vec2(12.9898, 78.233))) * 43758.5453) * 8.0) / 8.0;' : '',      // 建物ごとに、並びの始まる店を変える
        '#endif'].join('\n'));
    };
    mat.customProgramCacheKey = function () { return key; };
    return mat;
  }

  // ================================================================ 山の樹冠・のり面
  const CANOPY_PAL = {
    summer: [[0x2e5a26, 0.24], [0x3b6e2e, 0.24], [0x4d8236, 0.2], [0x5d9440, 0.1], [0x22402a, 0.22]],
    autumn: [[0xc8902a, 0.2], [0xd8a83a, 0.16], [0xb5462a, 0.13], [0x9a5a2a, 0.1], [0x6f7a32, 0.13], [0x2f4a2a, 0.28]],
    spring: [[0x8cc152, 0.22], [0x9ccc65, 0.18], [0x6aa83e, 0.2], [0x355c3a, 0.27], [0xb7d98a, 0.09], [0xeec6d6, 0.04]],
    winter: [[0x3c5a48, 0.34], [0x8a8078, 0.3], [0x6e6a66, 0.16], [0xb9bec2, 0.2]]
  };
  const CANOPY_GAP = { summer: [22, 38, 18], autumn: [42, 36, 22], spring: [34, 52, 26], winter: [214, 222, 230] };
  // のり面の草やぶ（低木と草のかたまり）
  const SCRUB_PAL = {
    summer: [[0x4f7f34, 0.26], [0x5d8f3a, 0.22], [0x3f6f2e, 0.18], [0x6f9a44, 0.18], [0x86a850, 0.16]],
    autumn: [[0xb08a3a, 0.2], [0x9a7a3a, 0.16], [0xc8a050, 0.16], [0x8a5a2a, 0.12], [0x6f7a3a, 0.2], [0xb5562a, 0.08], [0x5a6a32, 0.08]],
    spring: [[0x8cc152, 0.24], [0x9ccc65, 0.2], [0x7cb648, 0.22], [0xb7d98a, 0.14], [0x6a9a3e, 0.2]],
    winter: [[0xe8eef2, 0.62], [0x8a8078, 0.2], [0x6a665e, 0.1], [0xd2dade, 0.08]]
  };
  const SCRUB_GAP = { summer: [52, 74, 34], autumn: [96, 82, 46], spring: [70, 100, 50], winter: [226, 232, 238] };
  function canopyTex(season, scrub) {
    const W = 256, H = 256, winter = season === 'winter';
    const pal = (scrub ? SCRUB_PAL : CANOPY_PAL)[season] || (scrub ? SCRUB_PAL : CANOPY_PAL).summer;
    const gap = (scrub ? SCRUB_GAP : CANOPY_GAP)[season] || (scrub ? SCRUB_GAP : CANOPY_GAP).summer;
    const r = rng(season.length * 97 + 13 + (scrub ? 5 : 0));
    const col = new Float32Array(W * H * 3), hf = new Float32Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) { const n = 0.8 + r() * 0.4; col[i * 3] = gap[0] * n; col[i * 3 + 1] = gap[1] * n; col[i * 3 + 2] = gap[2] * n; }
    const total = pal.reduce(function (a, p) { return a + p[1]; }, 0);
    const pickCol = function () { let x = r() * total; for (const p of pal) { x -= p[1]; if (x <= 0) return p[0]; } return pal[0][0]; };
    const N = scrub ? 900 : (winter ? 520 : 460);
    for (let i = 0; i < N; i++) {
      const cx = r() * W, cy = r() * H, base = pickCol(), cedar = !scrub && (base === 0x22402a || base === 0x2f4a2a || base === 0x355c3a || base === 0x3c5a48);
      const rad = scrub ? 5 + r() * 9 : (cedar ? 6 + r() * 5 : 9 + r() * 9), lift = r() * 4, c0 = rgb(base);
      const x0 = Math.floor(cx - rad), x1 = Math.ceil(cx + rad), y0 = Math.floor(cy - rad), y1 = Math.ceil(cy + rad);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rad, dy = (y - cy) / rad, d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const bump = 0.05 * Math.sin(x * 0.7 + y * 0.31 + i) * Math.sin(y * 0.53 - x * 0.22 + i * 1.7);
        const h = Math.sqrt(1 - d2) * rad * 0.5 + lift + bump * rad;
        const px = ((x % W) + W) % W, py = ((y % H) + H) % H, p = py * W + px;
        if (h <= hf[p]) continue;
        hf[p] = h;
        let sh = 0.78 + 0.32 * Math.sqrt(1 - d2) - 0.3 * (dx * 0.6 + dy * 0.8) + bump;   // 左上から光
        sh *= 0.92 + 0.16 * hash(px * 0.37 + py * 1.71);
        let cc = c0;
        if (winter && !cedar && !scrub) cc = (hash(px * 3.1 + py * 0.7) < 0.55) ? [228, 234, 240] : c0;      // 雪をかぶった枝
        if (winter && cedar && (dx + dy) < -0.2) cc = [236, 240, 244];                               // 杉の上側に雪
        col[p * 3] = cc[0] * sh; col[p * 3 + 1] = cc[1] * sh; col[p * 3 + 2] = cc[2] * sh;
      }
    }
    const c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      img.data[i * 4] = Math.max(0, Math.min(255, col[i * 3])); img.data[i * 4 + 1] = Math.max(0, Math.min(255, col[i * 3 + 1]));
      img.data[i * 4 + 2] = Math.max(0, Math.min(255, col[i * 3 + 2])); img.data[i * 4 + 3] = 255;
      if (hf[i] < 0) hf[i] = 0;
    }
    g.putImageData(img, 0, 0);
    return { map: tex(c, true), normal: normalMap(hf, W, H, 0.5) };
  }
  const SLOPE_GRASS = { summer: [92, 140, 58], autumn: [150, 138, 74], spring: [140, 184, 90], winter: [232, 238, 242] };
  // コンクリートの法枠（2 m 角の格子）。中は草（冬は雪）
  function latticeTex(season) {
    const W = 128, H = 128, c = canvas(W, H), g = c.getContext('2d'), r = rng(303), gr = SLOPE_GRASS[season] || SLOPE_GRASS.summer;
    const hf = new Float32Array(W * H);
    g.fillStyle = 'rgb(' + gr.join(',') + ')'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      const v = 0.75 + r() * 0.45; g.fillStyle = 'rgba(' + Math.floor(gr[0] * v) + ',' + Math.floor(gr[1] * v) + ',' + Math.floor(gr[2] * v) + ',0.6)';
      g.fillRect(r() * W, r() * H, 2, 3);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const fx = x % 64, fy = y % 64, onF = fx < 9 || fy < 9;
      hf[y * W + x] = onF ? 1 : 0;
    }
    const conc = season === 'winter' ? '#c4c8ca' : '#a9a8a0';
    g.fillStyle = conc;
    for (let k = 0; k < 2; k++) { g.fillRect(k * 64, 0, 9, H); g.fillRect(0, k * 64, W, 9); }
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let k = 0; k < 2; k++) { g.fillRect(k * 64 + 9, 0, 3, H); g.fillRect(0, k * 64 + 9, W, 3); }   // 枠の影
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 2; k++) g.fillRect(k * 64, 0, 2, H);
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(70,64,54,' + (0.08 + r() * 0.1) + ')'; g.fillRect(r() * W, r() * H, 2 + r() * 6, 1 + r() * 3); }   // 汚れ
    return { map: tex(c, true), normal: normalMap(hf, W, H, 2.4) };
  }
  // モルタル吹付けののり面：灰色の地に、雨だれの筋・水抜き穴・すき間から生えた草
  function shotTex(season) {
    const W = 128, H = 128, c = canvas(W, H), g = c.getContext('2d'), r = rng(808), gr = SLOPE_GRASS[season] || SLOPE_GRASS.summer;
    const img = g.createImageData(W, H), hf = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = 0.5 + 0.25 * Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2) * Math.sin(y * 0.17 + x * 0.05) + (r() - 0.5) * 0.25;
      const v = (season === 'winter' ? 178 : 118) + n * 38, i = (y * W + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v - 6; img.data[i + 3] = 255; hf[y * W + x] = n;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 30; i++) { const y = r() * H, w = 2 + r() * 6; const gg = g.createLinearGradient(0, 0, W, 0); gg.addColorStop(0, 'rgba(48,46,40,0.0)'); gg.addColorStop(1, 'rgba(48,46,40,0.3)'); g.fillStyle = gg; g.fillRect(0, y, W, w); }   // 雨だれ（u = のり面の上下）
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(' + (season === 'autumn' ? '120,104,60' : '70,96,52') + ',' + (0.12 + r() * 0.2) + ')'; g.beginPath(); g.ellipse(r() * W, r() * H, 4 + r() * 12, 2 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); }   // こけ・しみ
    for (let y = 16; y < H; y += 32) for (let x = 16; x < W; x += 32) { g.fillStyle = '#3a3a38'; g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(40,40,36,0.25)'; g.fillRect(x - 1, y, 2, 10); }   // 水抜き穴
    if (season !== 'winter') for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(' + gr.join(',') + ',0.75)'; const x = r() * W, y = r() * H; g.beginPath(); g.ellipse(x, y, 2 + r() * 5, 1 + r() * 2, r() * 3, 0, Math.PI * 2); g.fill(); }
    if (season === 'winter') for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(240,244,247,0.85)'; g.beginPath(); g.ellipse(r() * W, r() * H, 6 + r() * 14, 3 + r() * 5, 0, 0, Math.PI * 2); g.fill(); }
    return { map: tex(c, true), normal: normalMap(hf, W, H, 1.2) };
  }
  const _seasonMats = {}, T = THREE.ShaderChunk;
  function seasonMats(season) {
    const key = season || 'summer';
    if (_seasonMats[key]) return _seasonMats[key];
    const cn = canopyTex(key, false), sc = canopyTex(key, true), lt = latticeTex(key), st = shotTex(key);
    const m = {
      canopy: new THREE.MeshStandardMaterial({ vertexColors: true, map: cn.map, normalMap: cn.normal, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.95, metalness: 0 }),
      scrub: new THREE.MeshStandardMaterial({ vertexColors: true, map: sc.map, normalMap: sc.normal, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.95, metalness: 0 }),
      lattice: new THREE.MeshStandardMaterial({ vertexColors: true, map: lt.map, normalMap: lt.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, metalness: 0 }),
      shot: new THREE.MeshStandardMaterial({ vertexColors: true, map: st.map, normalMap: st.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.95, metalness: 0 })
    };
    // 森の樹冠：Blender で描いたタイル（canopy-data.js）が読めたら差しかえる。
    // 遠くではタイルが細かくなりすぎて一色に見えるので、7倍に広げた同じ絵へなめらかに切りかえる
    // 森や下草は、低い太陽でも白く光らない（つやを消す）
    const MATTE = '#include <lights_physical_fragment>\n material.specularColor = vec3(0.0); material.specularF90 = 0.0;';
    m.scrub.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', MATTE); }; m.scrub.customProgramCacheKey = function () { return 'matte'; };
    m.canopyFar = m.canopy.clone();                                 // 中景の山並み（gassan.js）：霞は薄め
    [m.canopy, m.canopyFar].forEach(function (mt) { mt.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_fragment>', '#ifdef USE_MAP\n vec2 fTx = vUv * 512.0; float fLod = 0.5 * log2(max(dot(dFdx(fTx), dFdx(fTx)), dot(dFdy(fTx), dFdy(fTx))) + 1e-6), fK = smoothstep(1.2, 3.8, fLod); vec2 fUv = mat2(0.139, 0.031, -0.031, 0.139) * vUv + 0.37;\n vec3 fA = texture2D(map, vUv).rgb, fB = texture2D(map, fUv).rgb, fC = mix(fA, fB, fK * 0.86); float fL = dot(fC, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb *= max(vec3(0.0), mix(vec3(fL), fC, 1.0 + 0.30 * fK));\n#endif')
        .replace('#include <normal_fragment_maps>', T.normal_fragment_maps.split('texture2D( normalMap, vUv ).xyz').join('mix(texture2D( normalMap, vUv ).xyz, texture2D( normalMap, fUv ).xyz, fK)'))
        .replace('#include <lights_physical_fragment>', MATTE);
      if (mt === m.canopyFar) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n float fogFactor = smoothstep(fogNear, fogFar * 1.35, vFogDepth) * mix(1.0, 0.80, smoothstep(250.0, 700.0, fogFar)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif');
    };
      mt.customProgramCacheKey = function () { return mt === m.canopyFar ? 'forestFar' : 'forest'; }; });
    const cd = R13.canopyData; if (cd && cd[key]) {
      const load = function (src, srgb, done) { const t = new THREE.Texture(), im = new Image(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.anisotropy = 8; im.onload = function () { t.image = im; t.needsUpdate = true; done(t); }; im.src = src; };
      load(cd[key], true, function (t) { [m.canopy, m.canopyFar].forEach(function (q) { q.map = t; q.needsUpdate = true; }); }); load(cd.n, false, function (t) { [m.canopy, m.canopyFar].forEach(function (q) { q.normalMap = t; q.normalScale.set(1.0, 1.0); q.needsUpdate = true; }); });
    }
    // 道ばたの斜面の下草も、Blender で描いたタイル（草・シダ・ササ・低木・落ち葉）に差しかえる
    if (cd && cd.scrub && cd.scrub[key]) {
      const loadS = function (src, srgb, done) { const t = new THREE.Texture(), im = new Image(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.anisotropy = 8; im.onload = function () { t.image = im; t.needsUpdate = true; done(t); }; im.src = src; };
      loadS(cd.scrub[key], true, function (t) { m.scrub.map = t; m.scrub.needsUpdate = true; }); loadS(cd.scrub.n, false, function (t) { m.scrub.normalMap = t; m.scrub.normalScale.set(key === 'winter' ? 0.25 : 0.9, key === 'winter' ? 0.25 : 0.9); m.scrub.needsUpdate = true; });
    }
    _seasonMats[key] = m;
    return m;
  }

  // ================================================================ 電柱（腕金・がいし・変圧器・電線・袖看板）
  const ADS = {
    yamagata: [['冷たい肉そば', '#fff', '#c0281e', 'この先300m'], ['玉こんにゃく', '#f6d23a', '#222', '本町'], ['整骨院', '#1f5fa8', '#fff', 'この先200m'], ['学習塾', '#fff', '#1f5fa8', '入塾受付中'], ['歯科医院', '#2f8a4a', '#fff', 'この先100m'], ['いも煮会場', '#fff', '#222', '河川敷']],
    yamanobe: [['ニット直売', '#fff', '#8a2a6a', 'この先500m'], ['手打ちそば', '#f6d23a', '#222', '200m先'], ['整骨院', '#1f5fa8', '#fff', 'この先300m']],
    nakayama: [['産直野菜', '#2f8a4a', '#fff', 'この先1km'], ['手打ちそば', '#fff', '#c0281e', '右折300m'], ['自動車整備', '#1f5fa8', '#fff', 'この先']],
    sagae: [['さくらんぼ狩り', '#c0281e', '#fff', '受付中'], ['さくらんぼ直売', '#fff', '#c0281e', 'この先500m'], ['日帰り温泉', '#1f5fa8', '#fff', 'この先2km'], ['冷やしラーメン', '#f6d23a', '#222', '200m先']],
    oe: [['りんご直売', '#fff', '#c0281e', 'この先1km'], ['洋なし直売', '#2f8a4a', '#fff', '秋限定'], ['最上川舟下り', '#1f5fa8', '#fff', '舟着場']],
    nishikawa: [['山菜そば', '#fff', '#2f6a2a', 'この先'], ['日帰り温泉', '#1f5fa8', '#fff', '月山口'], ['月山の湧水', '#fff', '#1f5fa8', '名水'], ['夏スキー', '#2f8a4a', '#fff', '4月〜7月']],
    tsuruoka: [['だだちゃ豆', '#2f8a4a', '#fff', '8月直売'], ['孟宗汁', '#fff', '#6a4a1e', '春の味'], ['温泉旅館', '#1f5fa8', '#fff', 'この先'], ['庄内麩', '#f6d23a', '#222', '直売所']],
    mikawa: [['お米直売', '#fff', '#2f6a2a', '新米あり'], ['産直野菜', '#2f8a4a', '#fff', 'この先'], ['整備工場', '#1f5fa8', '#fff', '車検']],
    shonai: [['お米の里', '#fff', '#2f6a2a', 'この先1km'], ['麦きり', '#f6d23a', '#222', '200m先'], ['たまご直売', '#fff', '#c0281e', '産みたて']],
    sakata: [['鮮魚直売', '#1f5fa8', '#fff', '港まで2km'], ['酒田ラーメン', '#fff', '#c0281e', 'この先'], ['寿司', '#222', '#fff', '日本海の幸'], ['整骨院', '#2f8a4a', '#fff', 'この先300m']],
    yuza: [['岩ガキ', '#1f5fa8', '#fff', '夏限定'], ['鳥海山の湧水', '#fff', '#1f5fa8', '名水'], ['民宿', '#fff', '#6a4a1e', '吹浦'], ['お米直売', '#2f8a4a', '#fff', '新米あり']]
  };
  const AD_LIST = [];
  Object.keys(ADS).forEach(function (rid) { ADS[rid].forEach(function (a) { AD_LIST.push({ rid: rid, a: a }); }); });
  const AD_COLS = 8, AD_W = 64, AD_H = 256, AD_ROWS = Math.ceil(AD_LIST.length / AD_COLS);
  let adTexture = null;
  function adsTex() {
    if (adTexture) return adTexture;
    const c = canvas(AD_COLS * AD_W, AD_ROWS * AD_H), g = c.getContext('2d');
    AD_LIST.forEach(function (it, i) {
      const x = (i % AD_COLS) * AD_W, y = Math.floor(i / AD_COLS) * AD_H, a = it.a;
      g.fillStyle = a[1]; g.fillRect(x, y, AD_W, AD_H);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, AD_W - 2, AD_H - 2);
      g.fillStyle = a[2]; g.textAlign = 'center'; g.textBaseline = 'middle';
      const chars = Array.from(a[0]), fs = Math.min(40, Math.floor(178 / chars.length));
      g.font = '900 ' + fs + 'px ' + JP_FONT;
      chars.forEach(function (ch, j) {
        const cy = y + 14 + fs / 2 + j * fs;
        if (ch === 'ー') { g.save(); g.translate(x + AD_W / 2, cy); g.rotate(Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); }
        else g.fillText(ch, x + AD_W / 2, cy);
      });
      g.fillRect(x + 6, y + AD_H - 52, AD_W - 12, 2);
      const sub = Array.from(a[3]);
      g.font = '700 ' + Math.min(15, Math.floor(110 / Math.max(4, sub.length))) + 'px ' + JP_FONT;
      if (sub.length <= 5) g.fillText(a[3], x + AD_W / 2, y + AD_H - 30);
      else { const h2 = Math.ceil(sub.length / 2); g.fillText(sub.slice(0, h2).join(''), x + AD_W / 2, y + AD_H - 38); g.fillText(sub.slice(h2).join(''), x + AD_W / 2, y + AD_H - 20); }
    });
    adTexture = tex(c, true, false);
    adTexture.generateMipmaps = true;
    return adTexture;
  }
  function adsFor(rid) { const out = []; AD_LIST.forEach(function (it, i) { if (it.rid === rid) out.push(i); }); return out.length ? out : [0]; }

  // 頂点色つきの箱・円柱をまとめて1つのメッシュにする
  function Merger() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  Merger.prototype.add = function (geo, matrix, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new THREE.Color(hex);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
      this.col.push(c.r, c.g, c.b);
      if (uv) this.uv.push(uv.getX(i), uv.getY(i)); else this.uv.push(0, 0);
    }
  };
  Merger.prototype.quad = function (a, b, cc, d, uvs, hex) {           // a,b,c,d: Vector3（反時計回りが表）
    const c = new THREE.Color(hex), n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    [[a, uvs[0]], [b, uvs[1]], [cc, uvs[2]], [a, uvs[0]], [cc, uvs[2]], [d, uvs[3]]].forEach(function (q) {
      this.pos.push(q[0].x, q[0].y, q[0].z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.uv.push(q[1][0], q[1][1]);
    }, this);
  };
  Merger.prototype.mesh = function (mat) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.userData.ownGeo = true;
    return m;
  };
  let UG = null;
  function utilGeo() {
    if (UG) return UG;
    UG = {
      arm: new THREE.BoxGeometry(1.9, 0.1, 0.1),
      ins: new THREE.CylinderGeometry(0.05, 0.07, 0.16, 6),
      trans: new THREE.CylinderGeometry(0.3, 0.3, 0.95, 10),
      cap: new THREE.CylinderGeometry(0.31, 0.31, 0.06, 10),
      band: new THREE.CylinderGeometry(0.175, 0.19, 1.6, 8),
      step: new THREE.BoxGeometry(0.03, 0.03, 0.34)
    };
    return UG;
  }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function mat4(x, y, z, yaw, sx, sy, sz) { _e.set(0, yaw, 0); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx || 1, sy || 1, sz || 1); return _m4.clone().compose(_v, _q, _s); }

  // poles: [{x,y,z,h,s,top,exist}]（道路の向き順）。spans は同じ区間の中で始まる径間だけ描く
  function utility(renderer, group, poles, s0, s1) {
    const M = renderer.mats, Q = renderer.quality, rich = Q !== 'light';
    if (!M.util) return;
    const mg = new Merger(), lines = [], ads = new Merger(), G2 = utilGeo();
    const regionAt = R13.route.regionAt;
    poles.forEach(function (p, i) {
      if (!p.exist || p.s < s0 || p.s >= s1) return;
      const rx = Math.cos(p.h), rz = Math.sin(p.h), fx = Math.sin(p.h), fz = -Math.cos(p.h), yaw = -p.h;
      // 腕金（道路と直角）とがいし
      mg.add(G2.arm, mat4(p.x + rx * 0.35, p.y + p.top - 0.45, p.z + rz * 0.35, yaw), 0x6f7478);
      [-0.55, 0.35, 1.15].forEach(function (o) { mg.add(G2.ins, mat4(p.x + rx * o, p.y + p.top - 0.32, p.z + rz * o, yaw), 0xe9e4da); });
      if (rich) {
        const hh = hash(p.s * 0.173);
        if (hh < 0.3) {                                                                                       // 柱上変圧器（道路の反対側）
          mg.add(G2.trans, mat4(p.x - rx * 0.48, p.y + p.top - 2.1, p.z - rz * 0.48, yaw), 0x9ba1a4);
          mg.add(G2.cap, mat4(p.x - rx * 0.48, p.y + p.top - 1.6, p.z - rz * 0.48, yaw), 0x7f8588);
        }
        mg.add(G2.band, mat4(p.x, p.y + 0.8, p.z, yaw), hh < 0.5 ? 0xe8c21a : 0xe6e6e0);                     // 根元の巻き（黄色・白）
        for (let k = 0; k < 6; k++) mg.add(G2.step, mat4(p.x + fx * 0.0, p.y + 2.4 + k * 0.45, p.z, yaw + (k % 2 ? Math.PI / 2 : 0)), 0x55595c);   // 足場ボルト
        if (hash(p.s * 0.311 + 4.2) < 0.42) {                                                                // 袖看板（両面に別の広告）
          const rid = regionAt(Math.max(0, Math.min(R13.route.TOTAL - 1, p.s))).id, list = adsFor(rid);
          const a1 = list[Math.floor(hash(p.s * 0.71) * list.length)], a2 = list[Math.floor(hash(p.s * 0.93 + 1) * list.length)];
          const cx = p.x + rx * 0.42, cz = p.z + rz * 0.42, y0 = p.y + 2.9, y1 = p.y + 4.4, hw = 0.22;
          const A = new THREE.Vector3(cx - rx * hw, y0, cz - rz * hw), B = new THREE.Vector3(cx + rx * hw, y0, cz + rz * hw);
          const C = new THREE.Vector3(cx + rx * hw, y1, cz + rz * hw), D = new THREE.Vector3(cx - rx * hw, y1, cz - rz * hw);
          const uvOf = function (ai) { const col = ai % AD_COLS, row = Math.floor(ai / AD_COLS), u0 = col / AD_COLS, u1 = (col + 1) / AD_COLS, v1 = 1 - row / AD_ROWS, v0 = 1 - (row + 1) / AD_ROWS; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
          const off = function (V, k) { return V.clone().add(new THREE.Vector3(fx * k, 0, fz * k)); };
          ads.quad(off(B, -0.012), off(A, -0.012), off(D, -0.012), off(C, -0.012), (function (u) { return [u[0], u[1], u[2], u[3]]; })(uvOf(a1)), 0xffffff);   // 手前から来る車に向く面
          ads.quad(off(A, 0.012), off(B, 0.012), off(C, 0.012), off(D, 0.012), uvOf(a2), 0xffffff);
          mg.add(G2.step, mat4(cx, y1 - 0.15, cz, yaw + Math.PI / 2, 1, 1, 1.4), 0x55595c);
          mg.add(G2.step, mat4(cx, y0 + 0.15, cz, yaw + Math.PI / 2, 1, 1, 1.4), 0x55595c);
        }
      }
      // 電線：次の電柱まで（電柱が抜けている所は1本とばしまで）。高圧3本＋低圧・通信2本
      let j = i + 1; while (j < poles.length && !poles[j].exist && poles[j].s - p.s < 110) j++;
      const q = poles[j];
      if (!q || !q.exist || q.s - p.s > 110) return;
      const qx = Math.cos(q.h), qz = Math.sin(q.h);
      const dist = Math.hypot(q.x - p.x, q.z - p.z), sag = Math.min(1.7, 0.1 + dist * dist * 0.0006);
      const wires = [[-0.55, p.top - 0.24, q.top - 0.24], [0.35, p.top - 0.24, q.top - 0.24], [1.15, p.top - 0.24, q.top - 0.24], [0.2, p.top - 2.7, q.top - 2.7], [0.2, p.top - 3.3, q.top - 3.3]];
      wires.forEach(function (w, wi) {
        const ax = p.x + rx * w[0], ay = p.y + w[1], az = p.z + rz * w[0], bx = q.x + qx * w[0], by = q.y + w[2], bz = q.z + qz * w[0];
        const sg = sag * (wi >= 3 ? 1.25 : 1);
        let px = ax, py = ay, pz = az;
        for (let t = 1; t <= 10; t++) {
          const u = t / 10, x = ax + (bx - ax) * u, y = ay + (by - ay) * u - sg * 4 * u * (1 - u), z = az + (bz - az) * u;
          lines.push(px, py, pz, x, y, z); px = x; py = y; pz = z;
        }
      });
    });
    const um = mg.mesh(M.util); if (um) { um.castShadow = false; um.receiveShadow = false; group.add(um); }
    const am = ads.mesh(M.ads); if (am) group.add(am);
    if (lines.length) {
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); lg.computeBoundingSphere();
      const ls = new THREE.LineSegments(lg, M.wire); ls.userData.ownGeo = true; group.add(ls);
    }
  }

  // ================================================================ 海岸：岩と波打ちぎわの泡
  function rockGeo() {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3(), r = rng(515);
    const seen = {};
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const key = v.x.toFixed(3) + ',' + v.y.toFixed(3) + ',' + v.z.toFixed(3);       // 同じ頂点は同じだけ動かす（割れ目を作らない）
      if (seen[key] == null) seen[key] = 0.78 + r() * 0.4;
      const k = seen[key];
      p.setXYZ(i, v.x * k, v.y * k * (v.y > 0 ? 0.9 : 1.0), v.z * k);
    }
    g.computeVertexNormals();
    return g;
  }
  function foamTex() {
    const W = 64, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(707);
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      const u = 0.18 + Math.pow(r(), 0.7) * 0.45, x = u * W, y = r() * H, len = 6 + r() * 26, a = (1 - Math.abs(u - 0.36) * 2.2) * (0.35 + r() * 0.5);
      if (a <= 0) continue;
      g.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      g.fillRect(x, y, 1 + r() * 2.5, len);
      if (y + len > H) g.fillRect(x, y - H, 1 + r() * 2.5, len);
    }
    const t = tex(c, true); t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }

  // ================================================================ 材質の追加
  const origMaterials = P._materials;
  P._materials = function () {
    origMaterials.call(this);
    const M = this.mats;
    try {
      M.bldgI = scaledUV(new THREE.MeshStandardMaterial({ color: 0xffffff, map: bldgTex('base'), emissive: 0xffffff, emissiveMap: bldgTex('lit'), alphaMap: bldgTex('mask'), emissiveIntensity: 0, roughness: 0.72, metalness: 0.05 }), 3.0, 3.3, 4, 4, 'bldgI');
      M.shopI = scaledUV(new THREE.MeshStandardMaterial({ color: 0xffffff, map: shopTex('base'), emissive: 0xffffff, emissiveMap: shopTex('lit'), alphaMap: shopTex('mask'), emissiveIntensity: 0, roughness: 0.6, metalness: 0.08 }), 4.0, 99, 8, 1, 'shopI');
      M.util = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 });
      M.ads = new THREE.MeshStandardMaterial({ map: adsTex(), roughness: 0.6, metalness: 0.0, side: THREE.FrontSide });
      M.wire = new THREE.LineBasicMaterial({ color: 0x2a2c2e, transparent: true, opacity: 0.85 });
      M.rock = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true });
      M.foam = new THREE.MeshBasicMaterial({ map: foamTex(), color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.geo.rock = rockGeo();
    } catch (e) { /* 失敗しても元の材質のまま */ }
  };
  // 波の泡：寄せては返す（泡の帯を沖と岸のあいだで行き来させる）
  const origPresent = P._present;
  P._present = function () {
    const M = this.mats, t = this.time || 0;
    if (M && M.foam && M.foam.map) { M.foam.map.offset.x = Math.sin(t * 0.7) * 0.1; M.foam.map.offset.y = t * 0.004; M.foam.opacity = 0.65 + 0.25 * Math.sin(t * 0.7 + 1.2); }
    return origPresent.apply(this, arguments);
  };
  // 夕方・雨の日は店先とビルの窓もともる（renderer の bldg と同じ明るさに合わせる）
  const origApply = P.applyScenery;
  P.applyScenery = function () {
    const r = origApply.apply(this, arguments);
    const M = this.mats;
    if (M.bldgI) M.bldgI.emissiveIntensity = M.bldg.emissiveIntensity;
    if (M.shopI) M.shopI.emissiveIntensity = M.bldg.emissiveIntensity * 1.2;
    return r;
  };

  R13.landscape = {
    seasonMats: seasonMats,
    utility: utility,
    hash: hash,
    scaledUV: scaledUV,
    Merger: Merger
  };
})(typeof window !== 'undefined' ? window : globalThis);
