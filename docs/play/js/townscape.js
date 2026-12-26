/* townscape.js — 沿道の家と店を建てる（形と絵は town-data.js）。
   ・まち：商店（和の店・看板建築・小さなビル・そば処・医院）と家が、歩道の外にそろって並ぶ。奥にも家並み
   ・住宅地：庭と生け垣、駐車した車、ときどきコンビニ・整備工場・アパート
   ・ロードサイド：駐車場の奥に大きな店、道路ぎわに看板塔
   ・田園：農家・蔵・作業小屋と屋敷林
   どの建物も、四すみと正面の線を道路に投影して、歩道（路肩の外 3.2 m）にかからない所まで下げてから建てる。
   店の名前は架空。内陸（村山）と庄内で、食べ物の名前を変えている。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !THREE || !R13.townData) return;
  const D = R13.townData, P = R13.Renderer.prototype;
  const WALK = 3.2, MARGIN = 0.55;                       // 歩道の幅、建物までの余裕（m）
  const JP = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif', MIN = '"Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Yu Mincho",serif';
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function geoOf(n) { for (const k of ['a', 'b', 'c']) if (D[k] && D[k].geo[n]) return { g: D[k].geo[n], k: k }; return null; }

  // ---------------------------------------------------------------- 看板（1枚の絵にまとめる）
  // [文字, 地の色, 文字の色, 書体]
  const SIGNS = {
    shopA: { v: [['玉こん 大鍋屋', '#5a3a22', '#f8ecd0', 1], ['御菓子 雪あかり', '#6a4526', '#fff4da', 1], ['地酒 山のしずく', '#3e2a1c', '#f6e4b8', 1], ['つけもの 花みどり', '#4c3a26', '#eef2d4', 1]], s: [['だだちゃ豆 みのり屋', '#5a3a22', '#eef2c8', 1], ['ごま豆腐 かざぐるま', '#4a3322', '#fff0d4', 1], ['笹巻き 月の里', '#3f4a2a', '#fbf4d6', 1], ['地魚 ひかり丸', '#24405e', '#ffffff', 1]] },
    soba: { v: [['板そば 山ぼうし', '#4a3020', '#fff2d2', 1], ['冷たい肉そば 水車', '#4a3020', '#fff2d2', 1], ['手打そば 雪の音', '#4a3020', '#fff2d2', 1]], s: [['麦きり そよかぜ', '#4a3020', '#fff2d2', 1], ['麦きり 田の月', '#4a3020', '#fff2d2', 1]] },
    shopB: { v: [['パン こむぎの丘', '#f7efdc', '#a8461e'], ['生花 すずらん', '#2f7a4e', '#ffffff'], ['手芸 いとぐるま', '#7a3a6a', '#fff6fa'], ['めがね とけい こよみ', '#1f3f6e', '#ffffff'], ['くだもの 山べ', '#d8462e', '#fff8d8']], s: [['鮮魚 なみおと', '#1c4f86', '#ffffff'], ['花と苗 はまなす', '#c03a6a', '#ffffff'], ['パン 麦の穂', '#f6ecd2', '#8a4a1c'], ['くだもの 砂丘メロン', '#3f8a44', '#fffbe0']] },
    shopC: { v: [['喫茶 まるく', '#26323c', '#ffd98a'], ['食堂 んだんだ', '#b8301f', '#fff6da'], ['理容 さっぱり', '#1f5fa8', '#ffffff'], ['学習塾 ゆきうさぎ', '#2f8a5a', '#ffffff'], ['電器 でんでん', '#e0a020', '#2a1c10']], s: [['喫茶 灯台', '#22384e', '#ffe2a0'], ['食堂 もっけだの', '#b8301f', '#fff6da'], ['釣具 ちどり', '#1a6a8a', '#ffffff'], ['美容室 しおさい', '#d86a8a', '#ffffff']] },
    clinic: { v: [['ふれあい医院', '#ffffff', '#1f6a4a'], ['農業会館', '#ffffff', '#2a3a4a'], ['こもれび歯科', '#ffffff', '#2a6aa0']], s: [['はまかぜ医院', '#ffffff', '#1f5a8a'], ['いなほ会館', '#ffffff', '#5a6a1c'], ['みなと歯科', '#ffffff', '#2a6aa0']] },
    mart: { v: [['ベニバナマート', '#ffffff', '#c2342c']], s: [['いなほストア', '#ffffff', '#2f7a3a']] },
    ramen: { v: [['冷しらーめん|雪の陣', '#b8301f', '#fff4d0'], ['辛みそらーめん|赤つらら', '#a02018', '#ffe08a'], ['どんどん焼き|ぽんぽん亭', '#d86a1c', '#fff8e0']], s: [['魚だしらーめん|波の花', '#1a3f6a', '#ffffff'], ['海鮮食堂|ひかり屋', '#14506e', '#ffe9a0'], ['ワンタンメン|みなと軒', '#b8301f', '#fff4d0']] },
    drug: { v: [['くすりの 花笠', '#ffffff', '#d0384a'], ['スーパー いも煮市場', '#ffffff', '#c25a1c']], s: [['くすりの しらさぎ', '#ffffff', '#1f6ab0'], ['産直 まんま広場', '#ffffff', '#3a7a2a']] },
    mega: { v: [['ホームセンター|やまびこ', '#e06a22', '#ffffff'], ['でんき館|ピカリ', '#e06a22', '#fff6b0']], s: [['ホームセンター|とんぼ', '#e06a22', '#ffffff'], ['家具と暮らし|なぎさ', '#e06a22', '#ffffff']] },
    megaW: { v: [['日用品・工具・園芸', '#dfe3e5', '#2a4a6a'], ['家電・パソコン・修理', '#dfe3e5', '#2a4a6a']], s: [['日用品・工具・園芸', '#dfe3e5', '#2a4a6a'], ['家具・寝具・雑貨', '#dfe3e5', '#2a4a6a']] },
    garage: { v: [['自動車整備 まるよし', '#1f5fa8', '#ffffff'], ['冬タイヤ ゆきみち', '#d8a81c', '#1c1c1c']], s: [['農機センター みのり', '#2f8a3a', '#ffffff'], ['板金塗装 つやつや', '#c2342c', '#ffffff']] }
  };
  let SA = null;
  function signAtlas() {
    if (SA) return SA;
    const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), map = {}; let x = 0, y = 0, row = 0;
    const cell = function (w, h) { if (x + w > W) { x = 0; y += row; row = 0; } const r = [x, y, w, h]; x += w; row = Math.max(row, h); return r; };
    const fit = function (t, w, sz, wt, fam) { g.font = wt + ' ' + sz + 'px ' + fam; while (g.measureText(t).width > w && sz > 10) { sz -= 2; g.font = wt + ' ' + sz + 'px ' + fam; } return sz; };
    Object.keys(SIGNS).forEach(function (type) {
      const big = type === 'ramen' || type === 'mega' || type === 'drug', cw = big ? 400 : 408, ch = type === 'drug' ? 60 : (big ? 136 : 48);
      ['v', 's'].forEach(function (reg) {
        SIGNS[type][reg].forEach(function (q, i) {
          const r = cell(cw + 4, ch + 4), X = r[0] + 2, Y = r[1] + 2, T = q[0].split('|'), fam = q[3] ? MIN : JP; g.save(); g.beginPath(); g.rect(X, Y, cw, ch); g.clip(); g.fillStyle = q[1]; g.fillRect(X, Y, cw, ch); g.textAlign = 'center'; g.textBaseline = 'middle';
          if (T.length > 1) { g.fillStyle = q[2]; fit(T[0], cw * 0.86, 40, '800', JP); g.fillText(T[0], X + cw / 2, Y + ch * 0.25); fit(T[1], cw * 0.9, 74, '900', JP); g.fillText(T[1], X + cw / 2, Y + ch * 0.67); }
          else if (type === 'shopA' || type === 'shopB' || type === 'shopC') {                   // 「種類」は小さく、「名前」は大きく
            const p = T[0].split(' '), nm = p.pop(), pre = p.join(' '); g.fillStyle = q[2]; const s1 = Math.min(26, ch * 0.5), s2 = fit(nm, cw * 0.56, ch * 0.82, '900', fam), w2 = g.measureText(nm).width; g.font = '800 ' + s1 + 'px ' + JP; const w1 = pre ? g.measureText(pre).width + 16 : 0, x0 = X + (cw - w1 - w2) / 2; g.textAlign = 'left'; g.fillText(pre, x0, Y + ch * 0.56); g.font = '900 ' + s2 + 'px ' + fam; g.fillText(nm, x0 + w1, Y + ch * 0.53);
          } else { g.fillStyle = q[2]; fit(T[0], cw * 0.92, ch * 0.80, '900', fam); g.fillText(T[0], X + cw / 2, Y + ch * 0.54); }
          if (q[3]) { g.strokeStyle = 'rgba(255,240,200,0.35)'; g.lineWidth = 3; g.strokeRect(X + 3, Y + 3, cw - 6, ch - 6); }
          g.restore(); map[type + reg + i] = [X / W, 1 - (Y + ch) / H, cw / W, ch / H];
        });
      });
    });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const lit = { value: 0 }, m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.5, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    return (SA = { map: map, mat: m, lit: lit });
  }

  // ---------------------------------------------------------------- 材質：絵の α がガラス（つやと、日暮れの明かり）。冬は屋根に雪
  const MT = {}, U = { lit: { value: 0 }, snow: { value: 0 } };
  function material(k) {
    if (MT[k]) return MT[k];
    const t = new THREE.Texture(), im = new Image(); const bl = document.createElement('canvas'); bl.width = bl.height = 2; const bg = bl.getContext('2d'); bg.fillStyle = '#b8b4a8'; bg.fillRect(0, 0, 2, 2); t.image = bl; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true;
    im.onload = function () { t.dispose(); t.image = im; t.needsUpdate = true; }; im.src = D[k].tex;
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.88, metalness: 0 }); m.envMapIntensity = 0.8;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uLit = U.lit; sh.uniforms.uSnow = U.snow;
      sh.vertexShader = 'varying float vWy; varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWy = normal.y; vWp = position;');
      sh.fragmentShader = 'uniform float uLit, uSnow; varying float vWy; varying vec3 vWp; float gK = 0.0;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n gK = clamp((1.0 - diffuseColor.a) / 0.72, 0.0, 1.0); diffuseColor.a = 1.0;')
        .replace('#include <color_fragment>', 'vec3 vcT = vColor.rgb; float noLit = step(4.0, vcT.b); vcT.b -= 8.0 * noLit; if (vcT.r < 0.0) diffuseColor.rgb = -vcT * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); else diffuseColor.rgb *= vcT;\n { float sn = uSnow * smoothstep(0.45, 0.8, vWy); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), sn); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.10, gK);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.35, gK);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 c3 = floor(vWp / vec3(3.1, 2.8, 3.1)); float h3 = fract(sin(dot(c3, vec3(12.9, 78.2, 37.7))) * 43758.5); float sh3 = step(0.26, gK) * step(gK, 0.46); totalEmissiveRadiance += (1.0 - noLit) * (sh3 * diffuseColor.rgb * (0.30 + 1.5 * uLit) + (1.0 - sh3) * gK * uLit * vec3(1.0, 0.70, 0.38) * (0.25 + 0.95 * step(0.42, h3))); }');
    };
    m.customProgramCacheKey = function () { return 'town'; };
    return (MT[k] = m);
  }

  // ---------------------------------------------------------------- まとめて1つの形に
  function Batch() { this.p = []; this.n = []; this.u = []; this.c = []; }
  Batch.prototype.mesh = function (mat) {
    if (!this.p.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  };
  // 置き場所：F.o＝正面の中央（道路側）、F.x＝正面に向かって右、F.y＝奥（世界座標の向き）
  function put(B, geo, F, tint, roof) {              // roof：屋根の色（線形）。頂点色を負の値で渡すと、絵の明暗だけを残して塗り替える
    const p = geo.p, n = geo.n, u = geo.u, N = p.length / 3, rr = roof ? roof.map(function (v) { return -v / geo.rl; }) : null;
    for (let i = 0; i < N; i++) {
      const x = p[i * 3] * 0.01, h = p[i * 3 + 1] * 0.01, y = p[i * 3 + 2] * 0.01, nx = n[i * 3] * 0.01, nh = n[i * 3 + 1] * 0.01, ny = n[i * 3 + 2] * 0.01;
      B.p.push(F.o.x + F.x[0] * x + F.y[0] * y, F.o.y + h, F.o.z + F.x[1] * x + F.y[1] * y); B.n.push(F.x[0] * nx + F.y[0] * ny, nh, F.x[1] * nx + F.y[1] * ny); B.u.push(u[i * 2] / 8192, u[i * 2 + 1] / 8192);
      if (rr && nh > 0.3) { B.c.push(rr[0], rr[1], rr[2]); continue; }
      const k = nh < -0.5 ? 0.42 : 1; B.c.push(tint[0] * k, tint[1] * k, tint[2] * k);
    }
  }
  function signQuad(B, F, x, z, w, h, y, uv, back) {
    const v = function (sx, sz) { return [F.o.x + F.x[0] * sx + F.y[0] * y, F.o.y + sz, F.o.z + F.x[1] * sx + F.y[1] * y]; }, a = v(x - w / 2, z - h / 2), b = v(x + w / 2, z - h / 2), c = v(x + w / 2, z + h / 2), d = v(x - w / 2, z + h / 2), s = back ? -1 : 1;
    (back ? [[b, 0, 0], [a, 1, 0], [d, 1, 1], [b, 0, 0], [d, 1, 1], [c, 0, 1]] : [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]).forEach(function (q) { B.p.push(q[0][0], q[0][1], q[0][2]); B.n.push(-F.y[0] * s, 0, -F.y[1] * s); B.u.push(uv[0] + uv[2] * q[1], uv[1] + uv[3] * q[2]); B.c.push(1, 1, 1); });
  }
  function boxTo(B, F, x0, x1, y0, y1, z0, z1, col) {      // 色だけの箱（看板の柱など）
    const V = function (x, y, z) { return [F.o.x + F.x[0] * x + F.y[0] * y, F.o.y + z, F.o.z + F.x[1] * x + F.y[1] * y]; }, X = F.x, Y = F.y;
    [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [-Y[0], 0, -Y[1]]], [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [Y[0], 0, Y[1]]], [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-X[0], 0, -X[1]]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [X[0], 0, X[1]]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]]].forEach(function (f) {
      [0, 1, 2, 0, 2, 3].forEach(function (i) { const p = V(f[i][0], f[i][1], f[i][2]); B.p.push(p[0], p[1], p[2]); B.n.push(f[4][0], f[4][1], f[4][2]); B.u.push(0, 0); B.c.push(col[0], col[1], col[2]); });
    });
  }

  // ---------------------------------------------------------------- 歩道との距離：建物の角を道路へ投影する
  const _a = {}, _b = {};
  function roadLat(x, z, s) {                                  // 世界の点 → 道路の位置 s と横の距離
    for (let i = 0; i < 4; i++) { RT.pointAt(s, 0, _a); const d = (x - _a.x) * Math.sin(_a.h) - (z - _a.z) * Math.cos(_a.h); s += d; if (Math.abs(d) < 0.02) break; }
    RT.pointAt(s, 0, _a); return { s: s, lat: (x - _a.x) * Math.cos(_a.h) + (z - _a.z) * Math.sin(_a.h) };
  }
  function edgeAt(s, side) { return RT.edgeW(Math.max(0, Math.min(RT.TOTAL - 1, s)), side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0); }
  // 正面の線（幅 w）と奥行 d の四角が、道路の端からどれだけ離れているか（いちばん近い所）
  function clearance(s, side, front, w, d) {
    RT.pointAt(s, side * front, _b); const ox = _b.x, oz = _b.z, h = _b.h, fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h) * side, rz = Math.sin(h) * side; let m = 1e9;
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 2; j++) { const a = i / 4 * w / 2, q = roadLat(ox + fx * a + rx * d * j, oz + fz * a + rz * d * j, s + a); m = Math.min(m, q.lat * side - edgeAt(q.s, side)); }
    return m;
  }

  const SETS = {
    town: [['shopA', 2.0, 0.9], ['shopB', 2.0, 0.7], ['shopC', 1.4, 0.7], ['soba', 0.7, 2.4], ['clinic', 0.6, 3.2], ['house1', 1.0, 3.2], ['house2', 1.5, 3.4], ['house3', 1.0, 3.0], ['apart', 0.3, 3.4], ['kura', 0.5, 1.6]],
    city: [['shopC', 3, 0.6], ['shopB', 1.6, 0.6], ['clinic', 1.4, 1.2], ['shopA', 0.8, 0.6]],
    suburb: [['house1', 2.4, 4.6], ['house3', 2.2, 4.4], ['house2', 1.6, 5.0], ['apart', 0.6, 5.0], ['clinic', 0.35, 5.0], ['mart', 0.35, 13], ['garage', 0.3, 9], ['shopB', 0.3, 1.0]],
    strip: [['mart', 1.5, 14], ['ramen', 2.0, 13], ['drug', 1.5, 17], ['mega', 1.1, 21], ['garage', 1.1, 10], ['soba', 0.5, 10], ['clinic', 0.4, 9]]
  };
  Object.keys(SETS).forEach(function (k) { SETS[k] = SETS[k].filter(function (q) { return geoOf(q[0]); }); if (!SETS[k].length) SETS[k] = [['house1', 1, 4]]; });
  const LOT = { mart: 1, ramen: 1, drug: 1, mega: 1, garage: 1, soba: 0.5, clinic: 0.5, apart: 0.5 };
  // 屋根の塗り色（同じ形の家でも、赤・青・茶・黒のトタンや瓦の色で表情を変える）
  const ROOFS = { house1: [0x3a4048, 0x54382a, 0x2c4666, 0x34463a, 0x74281f, 0x25272b, 0x6a6e72], house3: [0x8e2c20, 0x2c5488, 0x3a6646, 0x5a3a28, 0x34383e, 0x9c4c22], house2: [0x4a4f57, 0x6a4430, 0x2e3237, 0x5e6268], farm: [0x8a2c20, 0x2c4c78, 0x5c3c28, 0x3a3e44], apart: [0x3c5a70, 0x6a4030, 0x44484e, 0x3f5f4c], barn: [0x7c3426, 0x3a5a7c, 0x6c7074, 0x4c4038], kura: [0x3c4046, 0x4e5258] };
  function lin(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); }
  // 壁の色（絵にかける）
  const TINTS = [[1, 1, 1]], WALLS = { house1: [[1, 1, 1], [0.98, 0.95, 0.88], [0.84, 0.90, 0.95], [0.90, 0.93, 0.88], [0.97, 0.89, 0.80], [0.78, 0.80, 0.82]], house3: [[1, 1, 1], [0.92, 0.98, 1.06], [0.96, 1.0, 0.92], [1.03, 0.95, 0.92], [0.86, 0.88, 0.90]], house2: [[1, 1, 1], [1.0, 0.97, 0.92], [0.90, 0.92, 0.94]], apart: [[1, 1, 1], [0.90, 0.95, 1.0], [1.0, 0.92, 0.86]], shopC: [[1, 1, 1], [0.92, 0.95, 1.0], [1.0, 0.94, 0.88], [0.86, 0.88, 0.90]], shopB: [[1, 1, 1], [0.94, 0.98, 1.0], [1.0, 0.95, 0.90]], clinic: [[1, 1, 1], [0.94, 0.97, 1.0]], barn: [[1, 1, 1], [0.9, 0.93, 0.96], [0.98, 0.92, 0.84]], garage: [[1, 1, 1], [0.94, 0.97, 1.0]] }, CARS = [[1, 1, 1], [0.92, 0.93, 0.95], [0.16, 0.17, 0.19], [0.55, 0.58, 0.62], [0.62, 0.10, 0.10], [0.16, 0.28, 0.52], [0.86, 0.80, 0.66]];

  // c：{ s0, s1, k, lands, rand, clearOf, posts, dyn, tree(kind…), plots, season }
  function build(self, group, c) {
    const A = new Batch(), Bb = new Batch(), S = new Batch(), foot = [], rand = c.rand, sA = signAtlas(), light = self.quality === 'light';
    const region = RT.regionAt(Math.max(0, c.s0 + 50)), reg = c.s0 >= RT.TUNNELS[0].start ? 's' : 'v', flora = [], hedges = [], M = { a: A, b: Bb };
    const free = function (side, s, front, w, d, pad) { for (const q of foot) if (q.side === side && Math.abs(q.s - s) < (q.w + w) / 2 + pad && front < q.f + q.d + pad && front + d + pad > q.f) return false; return true; };
    // 1棟を建てる。front は道路の中心線から正面まで。だめなら null
    const place = function (name, side, s, front, o) {
      o = o || {}; const q = geoOf(name); if (!q) return null; const g = q.g, W = g.hi[0] - g.lo[0], dep = g.hi[1], out = -g.lo[1], turn = o.turn || 0, w = turn % 2 ? dep + out : W, d = turn % 2 ? W : dep;
      if (s - w / 2 < c.s0 + 0.4 || s + w / 2 > c.s1 - 0.4) return null;
      const walk = c.walk[side] ? WALK + MARGIN : 1.6;
      const over = o.near ? 0 : (turn % 2 ? 0 : out);                                              // ひさし・ポーチの出（歩道の上に張り出さないように）
      const cl = clearance(s, side, front - over, w, d + over); if (cl < walk) front += walk - cl + 0.02;
      for (const p of c.posts) { if (p.side !== side || Math.abs(p.s - s) > w / 2 + p.w / 2 + 1.2) continue; const far = Math.abs(R13.signplan.latOf(p)) + p.w / 2 + 0.7; if (far > front - over) { if (o.fixed || far - front > 9) return null; front = far + over; } }
      for (const a of [-0.5, 0, 0.5]) { const sx = s + a * w, lt = side * (front + d / 2); if (!c.clearOf(sx, side * front) || !c.clearOf(sx, lt) || RT.riverClear(sx) || RT.inTunnel(sx) || (RT.inShed && RT.inShed(sx, 6)) || !RT.ownCell(Math.max(0, Math.min(RT.TOTAL - 1, sx)), side * (front + d), 4)) return null; }
      if (R13.train && R13.train.blocks(side, s, w / 2, front - over, front + d)) return null;                       // 線路
      if (R13.crossroads && R13.crossroads.crosses(s - w / 2, s + w / 2, side, 0.5)) return null;                    // 横の道・脇道
      if (!free(side, s, front - over, w, d + over, o.pad == null ? 0.7 : o.pad)) return null;
      const ctr = RT.pointAt(s, side * front, {}), h = ctr.h, fw = [Math.sin(h), -Math.cos(h)], rt = [Math.cos(h), Math.sin(h)]; let X = side > 0 ? [-fw[0], -fw[1]] : fw, Y = side > 0 ? rt : [-rt[0], -rt[1]], ox = ctr.x, oz = ctr.z;
      if (turn) { const cx = ox + Y[0] * d / 2, cz = oz + Y[1] * d / 2; for (let i = 0; i < turn; i++) { const T = [Y[0], Y[1]]; Y = [-X[0], -X[1]]; X = T; } ox = cx - Y[0] * dep / 2; oz = cz - Y[1] * dep / 2; }
      let gy = 1e9; [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]].forEach(function (t) { gy = Math.min(gy, R13.Renderer.groundY(s + t[0] * w, side * (front + t[1] * d))); });
      const F = { o: { x: ox, y: gy - 0.03, z: oz }, x: X, y: Y }, t = o.tint || (WALLS[name] ? pickOf(WALLS[name]) : TINTS[0]), b = 0.94 + rand() * 0.08, R = ROOFS[name]; put(M[q.k], g, F, [t[0] * b, t[1] * b, t[2] * b], R ? lin(pickOf(R)) : null);
      const f = { side: side, s: s, f: front - over, w: w, d: d + over, name: name, F: F, front: front }; foot.push(f);
      if (g.s.length) { const L = SIGNS[name], i = L ? Math.floor(rand() * L[reg].length) : 0; g.s.forEach(function (q2, j) { const key = name === 'mega' && q2[5] === 'wide' ? 'megaW' + reg + (j % SIGNS.megaW[reg].length) : name + reg + i, uv = sA.map[key]; if (uv && !(name === 'shopB' && q2[5] === 'plate')) signQuad(S, F, q2[0], q2[1], q2[2], q2[3], q2[4] - 0.03, uv); }); f.sign = name + reg + i; }
      return f;
    };
    const pickOf = function (a) { return a[Math.floor(rand() * a.length)]; };
    const pick = function (set) { let T = 0; set.forEach(function (q) { T += q[1]; }); let r = rand() * T; for (const q of set) { r -= q[1]; if (r <= 0) return q; } return set[0]; };
    const W0 = function (n) { const g = geoOf(n).g; return g.hi[0] - g.lo[0]; };
    const cars = [];                                                       // 止まっている車（parked.js がまとめて描く）
    const small = function (name, side, s, lat, ang, tint, yard) {            // 車・自動販売機（置くだけ。ほかの物と重なるかは呼ぶ側で）
      if (R13.parked && /^car/.test(name)) { if (RT.riverClear(s)) return; const c0 = RT.pointAt(s, lat, {}); cars.push({ x: c0.x, y: R13.Renderer.groundY(s, lat) + 0.03, z: c0.z, a: c0.h + ang, yard: !!yard, kind: yard === 'keitora' ? yard : null }); return; }
      const q = geoOf(name); if (!q || RT.riverClear(s)) return; const p = RT.pointAt(s, lat, {}), a = p.h + ang; put(M[q.k], q.g, { o: { x: p.x, y: R13.Renderer.groundY(s, lat) + 0.02, z: p.z }, x: [-Math.sin(a), Math.cos(a)], y: [Math.cos(a), Math.sin(a)] }, /^car/.test(name) ? [(tint || [1, 1, 1])[0], (tint || [1, 1, 1])[1], (tint || [1, 1, 1])[2] + 8] : tint);      // +8：窓が光らない印（車）
    };
    // 駐車場：アスファルトと白線、止まっている車、道路ぎわの看板塔
    const parking = function (f, full) {
      const side = f.side, e = edgeAt(f.s, side), d0 = e + WALK + 0.3, d1 = f.f - 0.4, dp = d1 - d0; if (dp < 5) return; const w = f.w + (full ? 5 : 1);
      let a0 = Math.max(c.s0 + 0.3, f.s - w / 2), a1 = Math.min(c.s1 - 0.3, f.s + w / 2); if (R13.crossroads) R13.crossroads.free(a0, a1, side, 0.2).forEach(function (q) { if (f.s >= q[0] && f.s <= q[1]) { a0 = q[0]; a1 = q[1]; } }); c.plot((a0 + a1) / 2, side * (d0 + d1) / 2, dp, a1 - a0, self.season === 'winter' ? 0xcdd3da : 0x4a4d52, 0.055);
      const rowLat = d1 - 3.0, n = Math.floor((a1 - a0 - 1) / 2.7), cx = f.s;
      for (let i = 0; i <= n; i++) { const s = a0 + 0.5 + i * 2.7; if (Math.abs(s - cx) < (full ? 3.2 : 1.8)) continue; if (self.season !== 'winter') c.plot(s, side * rowLat, 5.0, 0.13, 0xe8e8e4, 0.075); if (i < n && rand() < (light ? 0.25 : 0.46) && Math.abs(s + 1.35 - cx) > (full ? 4.4 : 3)) small(rand() < 0.4 ? 'carB' : 'carA', side, s + 1.35, side * rowLat, (side > 0 ? 0 : Math.PI) + Math.PI / 2 + (rand() < 0.5 ? Math.PI : 0), CARS[Math.floor(rand() * CARS.length)]); }
      if (dp > 13) for (let i = 0; i <= n; i++) { const s = a0 + 0.5 + i * 2.7, lat = d0 + 3.2; if (Math.abs(s - a0) < 6 || Math.abs(s - a1) < 3) continue; if (self.season !== 'winter') c.plot(s, side * lat, 5.0, 0.13, 0xe8e8e4, 0.075); if (i < n && rand() < (light ? 0.1 : 0.26)) small(rand() < 0.4 ? 'carB' : 'carA', side, s + 1.35, side * lat, Math.PI / 2 + (rand() < 0.5 ? Math.PI : 0), CARS[Math.floor(rand() * CARS.length)]); }
    };
    const tower = function (f) {                                          // 看板塔（両面）
      if (!f.sign) return; const side = f.side; let s = f.s - f.w / 2 + 1.5; const uv = sA.map[f.sign]; if (!uv) return; const w = 3.6, hh = w * uv[3] * 1024 / (uv[2] * 2048) * (uv[3] < 0.07 ? 1.9 : 1.0), lat = edgeAt(s, side) + WALK + 2.4;
      for (const p of c.posts) if (p.side === side && s - p.s > -16 && s - p.s < 26) return; if (!c.clearOf(s, side * lat) || s < c.s0 + 2) return;
      const p = RT.pointAt(s, side * lat, {}), F = { o: { x: p.x, y: R13.Renderer.groundY(s, side * lat), z: p.z }, x: [Math.cos(p.h), Math.sin(p.h)], y: [Math.sin(p.h), -Math.cos(p.h)] }, H = 6.6 + rand() * 1.8;
      [-1.3, 1.3].forEach(function (x) { boxTo(c.trim, F, x - 0.09, x + 0.09, -0.09, 0.09, 0, H - hh, [0.30, 0.32, 0.34]); }); boxTo(c.trim, F, -w / 2 - 0.1, w / 2 + 0.1, -0.16, 0.16, H - hh - 0.1, H + 0.1, [0.30, 0.31, 0.33]);
      signQuad(S, F, 0, H - hh / 2, w, hh, -0.20, uv); signQuad(S, F, 0, H - hh / 2, w, hh, 0.20, uv, true); c.dyn.push({ s: s, lat: side * lat, w: w });
    };
    const garden = function (f) {                                         // 家の前：生け垣か塀、庭木、車
      const side = f.side, e = edgeAt(f.s, side) + WALK + 0.45, gap = f.f - e; if (gap < 1.6) return; const t = rand(), a = f.s - f.w / 2, open = rand() < 0.5 ? 0 : 1, n = Math.floor(f.w / 1.1);
      for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * f.w / n, u = (i + 0.5) / n; if (open ? u > 0.62 : u < 0.38) continue; hedges.push({ s: s, side: side, lat: e + 0.35, t: t < 0.6 ? 0 : 1 }); }
      if (self._deco && gap > 2.6) self._deco.yards.push({ s: f.s + (open ? -1 : 1) * f.w * 0.12, lat: side * (e + 0.9 + (gap - 1.2) * 0.45), gap: gap });      // 庭先の飾り（seasonal.js）
      if (gap > 3.6 && self.season !== 'winter') { const ds = open ? f.s + f.w * 0.31 : f.s - f.w * 0.31; c.plot(ds, side * (e + gap / 2 - 0.2), gap + 0.5, 3.3, rand() < 0.6 ? 0xb4b0a6 : 0x8f8b84, 0.05); }
      if (gap > 3.6 && rand() < 0.7) small(rand() < 0.55 ? 'carB' : 'carA', side, open ? f.s + f.w * 0.31 : f.s - f.w * 0.31, side * (e + gap * 0.52), (gap > 5 ? Math.PI / 2 : 0) + (rand() < 0.5 ? Math.PI : 0), CARS[Math.floor(rand() * CARS.length)], true);
      if (rand() < 0.65) flora.push({ s: f.s + (open ? -1 : 1) * f.w * 0.3, lat: side * (e + 1.2 + rand() * Math.max(0.2, gap - 2)), h: 2.4 + rand() * 2.0, kind: rand() < 0.4 ? 'pine' : 'small' });
    };

    [-1, 1].forEach(function (side) {
      const land = c.lands[side], e0 = edgeAt(c.s0 + 50, side);
      if (land === 'town' || land === 'city' || land === 'suburb') {
        const set = SETS[land], miss = land === 'town' ? 0.14 : 0.10; let s = c.s0 + 0.6 + rand() * 2, last = '';
        // 1列目：道路に顔を向けて並ぶ
        while (s < c.s1 - 6) {
          if (rand() < miss) { s += 5 + rand() * 6; continue; }
          let done = null;
          for (let t = 0; t < 7 && !done; t++) { const q = pick(set), w = W0(q[0]); if (s + w > c.s1 - 0.5 || (t < 5 && q[0] === last)) continue; const lot = q[0] === 'mart' || q[0] === 'garage'; if (lot && c.used[q[0]]) continue; done = place(q[0], side, s + w / 2, edgeAt(s + w / 2, side) + WALK + q[2] + rand() * 0.6, { near: false }); if (done && lot) c.used[q[0]] = 1; }
          if (!done) { s += 3; continue; } last = done.name;
          if (LOT[done.name] && done.f - edgeAt(done.s, side) > 9) { parking(done, LOT[done.name] === 1); if (LOT[done.name] === 1) tower(done); } else if (/house|apart/.test(done.name)) garden(done);
          else if (/shop/.test(done.name) && rand() < 0.4) { const vs = done.s + (rand() < 0.5 ? -1 : 1) * (done.w / 2 - 0.9); if (done.front - 0.8 - edgeAt(vs, side) > WALK + 0.05) small('vend', side, vs, side * (done.front - 0.80), side > 0 ? 0 : Math.PI, [1, 1, 1]); }
          s = done.s + done.w / 2 + (land === 'town' ? 0.9 + rand() * 1.8 : 2.0 + rand() * 3.5);
        }
        // 奥の家並み
        const rows = light ? [[26, 0.5]] : [[25, 0.72], [44, 0.6], [66, 0.45], [92, 0.35]];
        rows.forEach(function (r) { for (let q = c.s0 + 6; q < c.s1 - 5; q += 13 + rand() * 7) { if (rand() > r[1]) continue; const nm = ['house1', 'house2', 'house3', 'house1', 'house3', 'apart', 'kura'][Math.floor(rand() * 7)]; place(nm, side, q + rand() * 3, e0 + r[0] + rand() * 7, { turn: Math.floor(rand() * 4), pad: 2.2 }); } });
      } else if (land === 'strip') {
        let s = c.s0 + 1 + rand() * 3;
        while (s < c.s1 - 12) {
          let done = null; for (let t = 0; t < 6 && !done; t++) { const q = pick(SETS.strip), w = W0(q[0]); if (c.used[side + q[0]] || s + w > c.s1 - 0.5) continue; done = place(q[0], side, s + w / 2 + 1.5, edgeAt(s + w / 2, side) + WALK + q[2] + rand() * 3); if (done) c.used[side + q[0]] = 1; }
          if (!done) { s += 6; continue; } parking(done, LOT[done.name] === 1); tower(done); s = done.s + done.w / 2 + 4 + rand() * 5;
        }
        for (let q = c.s0 + 8; q < c.s1 - 6; q += 18 + rand() * 12) if (rand() < 0.55) place(['house1', 'house2', 'house3', 'apart'][Math.floor(rand() * 4)], side, q, e0 + 58 + rand() * 40, { turn: Math.floor(rand() * 4), pad: 2.5 });
      } else if (land === 'rice' || land === 'wind') {
        // 散らばる農家：母屋・蔵・小屋と屋敷林
        if (rand() < 0.42) { const lat = e0 + (rand() < 0.4 ? 34 : 70) + rand() * 40, s = c.s0 + 30 + rand() * 40, m = place(rand() < 0.6 ? 'farm' : 'house2', side, s, lat, { turn: rand() < 0.7 ? 0 : 1, pad: 1.5 }); if (m) { if (self._deco) self._deco.farms.push({ s: m.s - 4, lat: side * (m.front - 4.5), farm: true }); if (hash(m.s * 0.77 + side) < 0.8) small('carA', side, m.s + m.w * 0.22, side * (m.front - 3.6), (hash(m.s) < 0.5 ? 0 : Math.PI) + 0.25 * (hash(m.s * 3) - 0.5), null, 'keitora');      // 農家の庭先に軽トラ
          place(rand() < 0.6 ? 'kura' : 'barn', side, m.s + m.w / 2 + 6.5, m.front + 2, { pad: 1 }); if (rand() < 0.7) place('barn', side, m.s - m.w / 2 - 6, m.front + 3 + rand() * 3, { turn: Math.floor(rand() * 2), pad: 1 }); for (let i = 0; i < 11; i++) { const t = i / 10, back = i < 7; flora.push({ s: m.s - m.w / 2 - 8 + t * (m.w + 18), lat: side * (back ? m.front + m.d + 5 + rand() * 4 : m.front - 2 - rand() * 3), h: back ? 9 + rand() * 7 : 3 + rand() * 2, kind: back ? (rand() < 0.6 ? 'cedar' : 'keyaki') : (rand() < 0.5 ? 'pine' : 'small'), sk: back ? 0 : 1 }); } } }
        if (rand() < 0.22) place('barn', side, c.s0 + 12 + rand() * 76, e0 + 8 + rand() * 14, { turn: Math.floor(rand() * 2) });
      } else if (land === 'cherry' || land === 'orchard') {
        if (rand() < 0.4) place('barn', side, c.s0 + 12 + rand() * 76, e0 + 5.5 + rand() * 4, { turn: 0 }); if (rand() < 0.45) place(rand() < 0.5 ? 'farm' : 'house2', side, c.s0 + 20 + rand() * 60, e0 + 62 + rand() * 40, { turn: 0 });
      }
    });

    // 生け垣・ブロック塀
    const wall = [[0.36, 0.355, 0.335], [0.70, 0.66, 0.58]];
    hedges.forEach(function (o) { const lat = o.side * o.lat, p = RT.pointAt(o.s, lat, {}), y = R13.Renderer.groundY(o.s, lat); if (o.t) { const F = { o: { x: p.x, y: y, z: p.z }, x: [-Math.sin(p.h), Math.cos(p.h)], y: [Math.cos(p.h), Math.sin(p.h)] }; boxTo(c.trim, F, -0.58, 0.58, -0.08, 0.08, 0, 1.0, wall[0]); } else c.hedge(o.s, lat, 0.75, 1.05); });
    flora.forEach(function (o) { if (free(o.lat < 0 ? -1 : 1, o.s, Math.abs(o.lat) - 0.5, 1, 1, o.h > 6 ? 1.6 : 0.2)) c.flora(o.s, o.lat, o.h, o.kind); });
    if (cars.length) R13.parked.add(group, cars, light);
    U.snow.value = self.season === 'winter' ? 0.92 : 0;
    const ma = A.mesh(material('a')), mb = Bb.mesh(material('b')), ms = S.mesh(sA.mat); [ma, mb, ms].forEach(function (m) { if (m) { if (m === ms) m.castShadow = false; group.add(m); } });
    return foot;
  }
  // 1棟だけを、親の座標（F）に置く：道の駅・給油所
  function single(name, F, tint, roof) { const q = geoOf(name); if (!q) return null; const B = new Batch(); put(B, q.g, F, tint || [1, 1, 1], roof != null ? lin(roof) : null); const m = B.mesh(material(q.k)); m.userData.sharedMat = true; return m; }
  R13.townscape = { build: build, single: single, has: function (n) { return !!geoOf(n); }, clearance: clearance, roadLat: roadLat, WALK: WALK, Batch: Batch, U: U, prepare: function () { signAtlas(); material('a'); material('b'); }, setLit: function (k) { U.lit.value = k; if (SA) SA.mat.emissiveIntensity = 0.05 + 0.5 * k; } };
  const origApply = P.applyScenery;
  P.applyScenery = function () { const r = origApply.apply(this, arguments), M = this.mats; R13.townscape.setLit(M && M.bldg ? Math.min(1, M.bldg.emissiveIntensity / 0.9) : 0); return r; };
  const origMaterials = P._materials;
  P._materials = function () { origMaterials.call(this); try { R13.townscape.prepare(); } catch (e) { if (G.console) console.error(e); } };
})(typeof window !== 'undefined' ? window : globalThis);
