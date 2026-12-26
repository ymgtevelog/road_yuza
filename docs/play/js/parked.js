/* parked.js — 止まっている車と、軽トラ（すべてコードで作った形。実在の車種の写しではない）
   ・店の駐車場、家の庭、農家に止まっている車：bodykit.js の曲面を粗い分割で作り、1台を1つの形にまとめて並べる
     （型ごとに描画1回。車体の色は1台ごと。冬は屋根とボンネットに雪）
   ・軽トラ：農家の庭先に止まっているほか、走っている軽自動車の一部も軽トラになる（npcmodels.js から使う） */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE; if (!R13 || !THREE || !R13.bodykit) return;
  const BK = R13.bodykit, PI = Math.PI;
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function box(w, h, d, x, y, z, rx) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }
  function tris(p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }

  // ================================================================ 軽トラ：emit(種類, 形, 色)。前は -z
  const KT = { L: 3.395, W: 1.475, H: 1.78 };
  function keitora(emit) {
    const L = KT.L, W = KT.W, zf = -L / 2, zr = L / 2, hw = W / 2;
    // キャブ：横から見た形を左右に引き伸ばす。上へ行くほど少し細く
    const pr = [[zf + 0.06, 0.40], [zf + 0.01, 0.62], [zf, 0.86], [zf + 0.05, 1.04], [zf + 0.36, 1.68], [zf + 0.46, 1.765], [zf + 0.62, 1.78], [zf + 1.20, 1.775], [zf + 1.29, 1.72], [zf + 1.33, 1.62], [zf + 1.36, 0.92], [zf + 1.36, 0.40]];
    const wx = function (y) { return hw * (y < 0.95 ? 0.985 : 0.985 - 0.105 * Math.pow((y - 0.95) / 0.83, 1.3)); }, P = [];
    const tri = function (a, b, c) { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }, R = function (q, s) { return [s * wx(q[1]), q[1], q[0]]; };
    for (let i = 0; i + 1 < pr.length; i++) { const a = R(pr[i], -1), b = R(pr[i], 1), c = R(pr[i + 1], 1), d = R(pr[i + 1], -1); tri(b, a, d); tri(b, d, c); }
    emit('paint', tris(P)); const S = [], mid = [zf + 0.72, 0.9];
    [-1, 1].forEach(function (s) { for (let i = 0; i < pr.length; i++) { const a = R(pr[i], s), b = R(pr[(i + 1) % pr.length], s), m = R(mid, s); if (s > 0) S.push(m[0], m[1], m[2], a[0], a[1], a[2], b[0], b[1], b[2]); else S.push(m[0], m[1], m[2], b[0], b[1], b[2], a[0], a[1], a[2]); } }); emit('paint', tris(S));
    // 窓：前・横・後ろ。面からわずかに浮かせる
    const pane = function (a, b, c, d) { return tris([a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]]); };
    { const y0 = 1.075, y1 = 1.655, z0 = zf + 0.05 + 0.31 * (y0 - 1.04) / 0.64 - 0.012, z1 = zf + 0.05 + 0.31 * (y1 - 1.04) / 0.64 - 0.012, x0 = wx(y0) * 0.93, x1 = wx(y1) * 0.91; emit('glass', pane([x0, y0, z0], [-x0, y0, z0], [-x1, y1, z1], [x1, y1, z1])); }
    [-1, 1].forEach(function (s) {
      const f = function (z, y) { return [s * (wx(y) + 0.008), y, z]; }, a = f(zf + 0.24, 1.10), b = f(zf + 1.17, 1.06), c = f(zf + 1.15, 1.62), d = f(zf + 0.49, 1.62); emit('glass', s > 0 ? pane(b, a, d, c) : pane(a, b, c, d));
      const q = f(zf + 0.10, 1.10), r2 = f(zf + 0.21, 1.10), t = f(zf + 0.36, 1.50), u = f(zf + 0.33, 1.52); emit('glass', s > 0 ? pane(r2, q, u, t) : pane(q, r2, t, u));
      emit('black', box(0.012, 0.52, 0.012, s * (hw * 0.985 + 0.003), 0.74, zf + 1.18)); emit('black', box(0.02, 0.035, 0.13, s * (hw * 0.985 + 0.008), 0.93, zf + 1.05));
      // 前照灯・方向指示器・ドアミラー・尾灯
      emit('hlens', box(0.25, 0.17, 0.03, s * 0.50, 0.70, zf - 0.008)); emit('head', box(0.15, 0.11, 0.02, s * 0.49, 0.70, zf - 0.028)); emit('blink', box(0.07, 0.15, 0.03, s * 0.665, 0.70, zf - 0.006));
      emit('black', box(0.10, 0.20, 0.05, s * (hw + 0.10), 1.16, zf + 0.22)); emit('black', box(0.10, 0.02, 0.02, s * (hw + 0.02), 1.10, zf + 0.22));
      emit('tail', box(0.10, 0.10, 0.03, s * 0.60, 0.50, zr + 0.012)); emit('stop', box(0.08, 0.10, 0.03, s * 0.50, 0.50, zr + 0.013)); emit('blink', box(0.06, 0.10, 0.03, s * 0.68, 0.50, zr + 0.012));
    });
    emit('glass', pane([-0.52, 1.10, zf + 1.36], [0.52, 1.10, zf + 1.36], [0.50, 1.58, zf + 1.345], [-0.50, 1.58, zf + 1.345]));
    // 前の下：黒いバンパー、口、ナンバー
    emit('black', box(W * 0.98, 0.20, 0.07, 0, 0.44, zf + 0.012)); emit('gloss', box(0.62, 0.06, 0.02, 0, 0.62, zf - 0.004)); emit('plate', box(0.33, 0.165, 0.012, 0, 0.44, zf - 0.03)); emit('plate', box(0.33, 0.165, 0.012, 0, 0.49, zr + 0.02));
    // 荷台：床・あおり・鳥居・下回り
    const b0 = zf + 1.42, bl = zr - b0, bz = (b0 + zr) / 2; emit('paint', box(W - 0.02, 0.07, bl, 0, 0.655, bz)); emit('black', box(W * 0.62, 0.20, L - 0.5, 0, 0.50, 0.12));
    [-1, 1].forEach(function (s) { emit('paint', box(0.035, 0.29, bl, s * (hw - 0.02), 0.81, bz)); for (let i = 0; i < 4; i++) emit('gloss', box(0.012, 0.26, 0.012, s * (hw - 0.001), 0.81, b0 + bl * (i + 0.5) / 4)); emit('black', box(0.04, 0.88, 0.04, s * 0.60, 1.12, b0 + 0.03)); });
    emit('paint', box(W - 0.04, 0.29, 0.035, 0, 0.81, zr - 0.018)); emit('paint', box(W - 0.04, 0.29, 0.035, 0, 0.81, b0 + 0.018)); emit('black', box(1.24, 0.04, 0.04, 0, 1.55, b0 + 0.03)); emit('black', box(1.24, 0.03, 0.03, 0, 1.22, b0 + 0.03));
    // 荷：収穫のコンテナ
    [[-0.32, 0.45, 0], [0.30, 0.45, 0], [-0.32, 0.98, 0], [-0.32, 0.45, 1]].forEach(function (q, i) { const x = q[0], z = b0 + q[1], y = 0.69 + q[2] * 0.31; emit('crate', box(0.52, 0.29, 0.36, x, y + 0.15, z), i === 2 ? 0x3a78b8 : 0xe2b32a); emit('crate', box(0.44, 0.02, 0.28, x, y + 0.292, z), [0xb8202c, 0x7a9a3a, 0xc8a050, 0xb8202c][i]); });
    return { wheelR: 0.275, wz: [zf + 0.60, zr - 0.70], W: W };
  }
  function isKeitora(n) { return n.kind === 'kei' && hash((n.id || 0) * 7.31 + (n.color || 0) % 997) < 0.36; }

  // ================================================================ 1台を1つの形に
  // 頂点ごとに：色、aM ＝（車体色を掛けるか、ざらつき、金属感）
  const LOOK = { paint: [0xffffff, 1, 0.30, 0.25], glass: [0x0d1318, 0, 0.09, 0.30], black: [0x131518, 0, 0.75, 0], gloss: [0x1a1d20, 0, 0.35, 0.1], chrome: [0xb4bac0, 0, 0.30, 0.6], hlens: [0xc4d0d8, 0, 0.16, 0.2], head: [0xeef2f4, 0, 0.2, 0], tail: [0x9a1218, 0, 0.25, 0], stop: [0x7a1014, 0, 0.3, 0], lens: [0x7c1016, 0, 0.22, 0], blink: [0xd87a1c, 0, 0.3, 0], plate: [0xf2f2ee, 0, 0.6, 0], kplate: [0xf0cf38, 0, 0.6, 0], tire: [0x17181a, 0, 0.92, 0], rim: [0xb0b6ba, 0, 0.38, 0.55], well: [0x08090a, 0, 1, 0], crate: [0xe2b32a, 0, 0.7, 0], badge: [0xc6cbd0, 0, 0.4, 0.4] };
  function lin(hex) { return new THREE.Color().setHex(hex).convertSRGBToLinear(); }
  const DIM = { sedan: [4.4, 1.72, 1.43], kei: [3.395, 1.475, 1.66], van: [4.7, 1.73, 1.86], suv: [4.45, 1.80, 1.64] }, TPL = {};
  function template(kind) {
    if (TPL[kind]) return TPL[kind]; const p = [], n = [], c = [], m = [];
    const add = function (slot, geo, hex) {
      const g = geo.index ? geo.toNonIndexed() : geo, k = LOOK[slot] || LOOK.black, col = lin(hex != null ? hex : k[0]), a = g.attributes; if (!a.normal) g.computeVertexNormals(); const vc = slot === 'paint' && a.color;
      for (let i = 0; i < a.position.count; i++) { const q = vc ? a.color.getX(i) : 1; p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(col.r * q, col.g * q, col.b * q); m.push(k[1], k[2], k[3]); }
    };
    let W, wz, r;
    if (kind === 'keitora') { const I = keitora(function (s, g, h) { add(s === 'plate' ? 'kplate' : s, g, h); }); W = I.W; wz = I.wz; r = I.wheelR; } else {
      const D = DIM[kind], L = D[0], H = D[2]; W = D[1]; r = { sedan: 0.32, kei: 0.285, van: 0.33, suv: 0.355 }[kind]; wz = [-L / 2 + L * 0.185, L / 2 - L * (kind === 'kei' || kind === 'van' ? 0.165 : 0.19)];
      const K = BK.shells(kind, L, W, H, wz, 0.02), B = K.body, C = K.cabin, nu = 22, patch = function (sh, a, b, v0, v1, off, x, y) { return BK.patch(sh, a, b, v0, v1, off, x || 3, y || 1); }, boxy = kind === 'kei' || kind === 'van';
      add('paint', BK.ring(B, nu, [0, 0.16, 0.42, 0.76, 0.95, 1], function (v) { return 0.5 + 0.5 * Math.min(1, v / 0.42); })); add('paint', BK.cap(B, nu, 0.035, 2)); add('black', box(W * 0.84, 0.14, L * 0.9, 0, K.c, 0));
      add('glass', BK.ring(C, nu, [0, 0.45, 0.9])); add('paint', BK.ring(C, nu, [0.885, 1])); add('paint', BK.cap(C, nu, 0.035, 2));
      const pil = function (g0, g1, slot) { [1, -1].forEach(function (s) { add(slot, patch(C, BK.thSide(C, g0, s), BK.thSide(C, g1, s), 0, 0.9, 0.012, 2, 2)); }); };
      if (kind === 'van') { pil(-0.965, -0.84, 'paint'); pil(-0.36, -0.28, 'black'); pil(0.30, 0.38, 'black'); pil(0.84, 0.965, 'paint'); } else if (kind === 'kei') { pil(-0.95, -0.80, 'paint'); pil(-0.03, 0.06, 'black'); pil(0.78, 0.96, 'paint'); } else { pil(-0.94, -0.78, 'paint'); pil(-0.03, 0.06, 'black'); pil(0.70, 0.945, 'paint'); }
      [1, -1].forEach(function (s) {
        add('black', patch(B, BK.thSide(B, -0.62, s), BK.thSide(B, 0.60, s), 0, kind === 'suv' ? 0.24 : 0.12, 0.012, 4)); const a0 = BK.thRear(B, s * (boxy ? 0.74 : 0.50)), a1 = BK.thSide(B, boxy ? 0.95 : 0.86, s), t = { sedan: [0.60, 0.80], kei: [0.52, 0.84], suv: [0.60, 0.79], van: [0.42, 0.80] }[kind];
        add('lens', patch(B, a0, a1, t[0], t[1], 0.016, 4)); const h0 = BK.thFront(B, s * 0.52), h1 = BK.thSide(B, -0.90, s) - (s < 0 ? PI * 2 : 0); add('hlens', patch(B, h0, h1, boxy ? 0.60 : 0.62, boxy ? 0.86 : 0.80, 0.016, 4));
        const mz = K.z(K.D.ws0) + 0.34, my = K.topY(mz) + 0.10; add('paint', box(0.20, 0.13, 0.10, s * (W / 2 + 0.08), my, mz)); add('black', patch(B, BK.thSide(B, 0.02, s), BK.thSide(B, 0.03, s), 0.14, 0.97, 0.008, 1, 2));
      });
      add('black', patch(B, BK.thRear(B, -0.93), BK.thRear(B, 0.93), 0, 0.22, 0.012, 5)); add('black', patch(B, BK.thFront(B, -0.90), BK.thFront(B, 0.90), 0, 0.16, 0.012, 5)); add('gloss', patch(B, BK.thFront(B, -0.50), BK.thFront(B, 0.50), 0.60, 0.80, 0.014, 4)); add('black', patch(B, BK.thFront(B, -0.62), BK.thFront(B, 0.62), 0.20, 0.44, 0.014, 4));
      const rp = BK.shellPoint(B, PI / 2, boxy ? 0.42 : 0.46), fp = BK.shellPoint(B, -PI / 2, 0.24); add(kind === 'kei' ? 'kplate' : 'plate', box(0.33, 0.165, 0.012, 0, rp[1], rp[2] + 0.03)); add(kind === 'kei' ? 'kplate' : 'plate', box(0.33, 0.165, 0.012, 0, fp[1], fp[2] - 0.035));
    }
    // 車輪：タイヤハウスの黒い半円、タイヤ、ホイール
    wz.forEach(function (z) { [-1, 1].forEach(function (s) {
      const x = s * (W / 2 * 1.005 + (kind === 'keitora' ? 0.002 : 0.022)), a = new THREE.CircleGeometry(r * 1.17, 12, 0, PI); a.rotateY(s * PI / 2); a.translate(x, r * 1.02, z); add('well', a);
      const t = new THREE.CylinderGeometry(r, r, 0.19, 14); t.rotateZ(PI / 2); t.translate(x - s * 0.075, r, z); add('tire', t); const h = new THREE.CircleGeometry(r * 0.64, 12); h.rotateY(s * PI / 2); h.translate(x + s * 0.023, r, z); add('rim', h); const e = new THREE.CircleGeometry(r * 0.2, 8); e.rotateY(s * PI / 2); e.translate(x + s * 0.026, r, z); add('gloss', e);
    }); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(m, 3)); return (TPL[kind] = g);
  }

  let MAT = null;
  function material() {
    if (MAT) return MAT; const snow = R13.townscape ? R13.townscape.U.snow : { value: 0 }; MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }); MAT.envMapIntensity = 0.8;
    MAT.onBeforeCompile = function (sh) {
      sh.uniforms.uSnow = snow;
      sh.vertexShader = 'attribute vec3 aM; varying vec3 vM; varying float vUp; uniform float uSnow;\n' + sh.vertexShader.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(vColor.xyz, vColor.xyz * instanceColor.xyz, aM.x);\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM; vUp = normal.y; transformed.y += uSnow * 0.10 * smoothstep(0.80, 0.97, normal.y) * step(0.6, position.y);');
      sh.fragmentShader = 'varying vec3 vM; varying float vUp; uniform float uSnow; float sN = 0.0;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n sN = uSnow * smoothstep(0.58, 0.82, vUp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), sN);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vM.y, 0.95, sN);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.z * (1.0 - sN);');
    };
    MAT.customProgramCacheKey = function () { return 'parked'; }; return MAT;
  }
  // 車体の色：[色, 出やすさ]
  const COLORS = [[0xf2f3f1, 32], [0xb9bfc4, 17], [0x15171a, 15], [0x5c6267, 9], [0xa61c22, 6], [0x24508f, 7], [0x86aabf, 4], [0xcdbd9c, 5], [0x5a4234, 3], [0x5d6850, 2]].map(function (q) { return [lin(q[0]), q[1]]; });
  function pick(set, u) { let T = 0; set.forEach(function (q) { T += q[1]; }); let r = u * T; for (const q of set) { r -= q[1]; if (r <= 0) return q[0]; } return set[0][0]; }
  const KINDS = [['kei', 34], ['van', 22], ['sedan', 20], ['suv', 17], ['keitora', 7]], YARD = [['kei', 52], ['keitora', 22], ['sedan', 14], ['suv', 12]];
  // list：{ x, y, z, a（向き。前が a の方向）, yard（庭・狭い所）, kind }
  function add(group, list, light) {
    const by = {}; list.forEach(function (q) { const u = hash(q.x * 0.731 + q.z * 1.177), k = q.kind || pick(q.yard ? YARD : KINDS, u); (by[k] = by[k] || []).push(q); });
    Object.keys(by).forEach(function (k) {
      const L = by[k], im = new THREE.InstancedMesh(template(k), material(), L.length), d = new THREE.Object3D(); L.forEach(function (q, i) { d.position.set(q.x, q.y, q.z); d.rotation.set(0, -q.a, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, k === 'keitora' ? COLORS[0][0] : pick(COLORS, hash(q.x * 1.9 + q.z * 0.37 + 5))); });
      im.userData.sharedGeo = true; im.frustumCulled = false; im.castShadow = !light; im.receiveShadow = true; group.add(im);
    });
  }
  R13.parked = { add: add, keitora: keitora, isKeitora: isKeitora, KT: KT, template: template };
})(typeof window !== 'undefined' ? window : globalThis);
