/* bodykit.js — 車体の曲面づくり（自分の車と他の車で共用）。
   車体を「上から見た輪郭（角の丸い超楕円）」を高さ方向に積み重ねた曲面として作り、
   灯火・窓・合わせ目・ナンバーなどは、その曲面に沿った小さな面（パッチ）として貼る。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !THREE) return;

  function lerp(a, b, t) { return a + (b - a) * t; }
  // 折れ線の表を、なめらかに（単調三次で）補間する
  function curve(tbl) {
    const n = tbl.length, m = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) m.push((tbl[1][1] - tbl[0][1]) / (tbl[1][0] - tbl[0][0]));
      else if (i === n - 1) m.push((tbl[i][1] - tbl[i - 1][1]) / (tbl[i][0] - tbl[i - 1][0]));
      else {
        const a = (tbl[i][1] - tbl[i - 1][1]) / (tbl[i][0] - tbl[i - 1][0]), b = (tbl[i + 1][1] - tbl[i][1]) / (tbl[i + 1][0] - tbl[i][0]);
        m.push(a * b <= 0 ? 0 : 2 * a * b / (a + b));
      }
    }
    return function (x) {
      if (x <= tbl[0][0]) return tbl[0][1];
      if (x >= tbl[n - 1][0]) return tbl[n - 1][1];
      let i = 0; while (x > tbl[i + 1][0]) i++;
      const h = tbl[i + 1][0] - tbl[i][0], t = (x - tbl[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return tbl[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + tbl[i + 1][1] * (-2 * t3 + 3 * t2) + m[i + 1] * h * (t3 - t2);
    };
  }
  function spow(c, p) { return (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), p); }

  /* 輪郭の角度 th：0＝右側面の中央、π/2＝後ろの中央、π＝左側面、-π/2＝前の中央。
     shell = { wid(v,z), zf(v), zr(v), nf, nr, y(v,z) } → 点 [x,y,z] */
  function shellPoint(sh, th, v) {
    const c = Math.cos(th), s = Math.sin(th), n = s < 0 ? sh.nf : sh.nr;
    const z0 = sh.zf(v), z1 = sh.zr(v), zm = (z0 + z1) / 2, hz = (z1 - z0) / 2;
    const z = zm + hz * spow(s, 2 / n);
    const x = sh.wid(v, z) * spow(c, 2 / n);
    return [x, sh.y(v, z, x), z];
  }
  function normalAt(sh, th, v) {
    const e = 0.004, a = shellPoint(sh, th - e, v), b = shellPoint(sh, th + e, v), c = shellPoint(sh, th, Math.max(0, v - 0.01)), d = shellPoint(sh, th, Math.min(1, v + 0.01));
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - c[0], wy = d[1] - c[1], wz = d[2] - c[2];
    let nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux; const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const p = shellPoint(sh, th, v), zm = (sh.zf(v) + sh.zr(v)) / 2;
    if (nx * p[0] + nz * (p[2] - zm) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    return [nx, ny, nz];
  }
  // 後ろ・前の面で、左右の位置 f（-1..1。車幅に対する割合）にあたる角度
  function thRear(sh, f) { return Math.acos(Math.max(-1, Math.min(1, spow(f, sh.nr / 2)))); }
  function thFront(sh, f) { return -Math.acos(Math.max(-1, Math.min(1, spow(f, sh.nf / 2)))); }
  // 側面で、前後の位置 g（-1＝前の端 … 1＝後ろの端）にあたる角度（side：1＝右、-1＝左）
  function thSide(sh, g, side) { const n = g < 0 ? sh.nf : sh.nr, a = Math.asin(Math.max(-1, Math.min(1, spow(g, n / 2)))); return side > 0 ? a : Math.PI - a; }

  function mesh(pos, idx, uv, col) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // 側面ひと回り（v0..v1）。closed：輪をつなげて、つなぎ目の法線もそろえる
  function ring(sh, nu, vs, ao) {
    const pos = [], idx = [], uv = [], col = [], nv = vs.length;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const p = shellPoint(sh, i / nu * Math.PI * 2, vs[j]); pos.push(p[0], p[1], p[2]); uv.push(i / nu, vs[j]);
      const k = ao ? ao(vs[j], p) : 1; col.push(k, k, k);
    }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu; i++) {
      const a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, d = b + nu;
      idx.push(a, c, b, b, c, d);
    }
    return mesh(pos, idx, uv, col);
  }
  // 上のふた：輪郭の上端から中央線へ。crown＝中央の盛り上がり。ox/oy：縁の内側をわずかに高く
  function cap(sh, nu, crown, rows, yFn) {
    const pos = [], idx = [], uv = [], col = [], K = rows || 6;
    for (let k = 0; k <= K; k++) for (let i = 0; i < nu; i++) {
      const p = shellPoint(sh, i / nu * Math.PI * 2, 1), t = k / K, f = Math.cos(t * Math.PI / 2);    // 縁の近くを細かく
      const q = 1 - f * f; pos.push(p[0] * f, (yFn ? yFn(p[0] * f, p[2], p[1]) : p[1]) + crown * q, p[2]); uv.push(i / nu, t); col.push(1, 1, 1);
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < nu; i++) {
      const a = k * nu + i, b = k * nu + (i + 1) % nu, c = a + nu, d = b + nu;
      idx.push(a, c, b, b, c, d);
    }
    return mesh(pos, idx, uv, col);
  }
  // 曲面に沿った小さな面。th0→th1、v0→v1、off＝浮かせる量。slant：th0 側と th1 側の v のずれ
  function patch(sh, th0, th1, v0, v1, off, nu, nv, slant) {
    nu = nu || 6; nv = nv || 2; slant = slant || 0;
    const pos = [], idx = [], uv = [], nor = [], col = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, th = lerp(th0, th1, u), v = Math.max(0, Math.min(1, lerp(v0, v1, j / nv) + slant * u)), p = shellPoint(sh, th, v), n = normalAt(sh, th, v);
      pos.push(p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off); nor.push(n[0], n[1], n[2]); uv.push(u, j / nv); col.push(1, 1, 1);
    }
    // 向き：法線と同じ側が表になるように
    const at = function (k) { return [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]; };
    const A = at(0), B = at(1), C = at(nu + 1), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
    const d = (uy * wz - uz * wy) * nor[0] + (uz * wx - ux * wz) * nor[1] + (ux * wy - uy * wx) * nor[2], fl = d < 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1;
      if (fl) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    return g;
  }

  /* 型ごとの寸法から、下の車体（body）と上の窓まわり（cabin）の曲面を作る。
     kind：sedan（5ドアのツアラー）/ kei（背の高い小型車）/ sport（低いクーペ）/ suv / van */
  const SHAPES = {
    //         最低地上高, ボンネット先端, ボンネット後端, 窓の下端(前), 窓の下端(後), トランク, フロントガラス下端/上端, 屋根の後端/後ろの窓の下端（全長に対する位置 0..1）
    sedan: { c: 0.17, nose: 0.62, cowl: 0.90, belt: 0.93, deck: 0.97, tail: 0.95, ws0: 0.27, ws1: 0.45, rr: 0.80, rb: 0.955, nf: 3.6, nr: 5.0, roofW: 0.70, baseW: 0.89, drop: 0.09 },
    kei:   { c: 0.17, nose: 0.76, cowl: 0.98, belt: 0.98, deck: 1.0,  tail: 0.98, ws0: 0.19, ws1: 0.36, rr: 0.94, rb: 0.985, nf: 3.8, nr: 6.5, roofW: 0.80, baseW: 0.91, drop: 0.04 },
    sport: { c: 0.13, nose: 0.52, cowl: 0.80, belt: 0.82, deck: 0.90, tail: 0.90, ws0: 0.34, ws1: 0.52, rr: 0.70, rb: 0.93,  nf: 3.0, nr: 4.2, roofW: 0.64, baseW: 0.84, drop: 0.10 },
    suv:   { c: 0.22, nose: 0.86, cowl: 1.06, belt: 1.08, deck: 1.12, tail: 1.10, ws0: 0.25, ws1: 0.40, rr: 0.88, rb: 0.965, nf: 4.2, nr: 5.8, roofW: 0.76, baseW: 0.90, drop: 0.06 },
    van:   { c: 0.18, nose: 0.90, cowl: 1.08, belt: 1.05, deck: 1.05, tail: 1.05, ws0: 0.13, ws1: 0.29, rr: 0.95, rb: 0.985, nf: 4.6, nr: 7.5, roofW: 0.84, baseW: 0.93, drop: 0.03 }
  };
  function shells(kind, L, W, H, wheelZ, flare) {
    const D = SHAPES[kind] || SHAPES.sedan, hw = W / 2, z = function (t) { return -L / 2 + L * t; }, c = D.c;
    const topY = curve([[z(0), D.nose], [z(0.05), D.nose + (D.cowl - D.nose) * 0.42], [z(D.ws0 * 0.6), D.nose + (D.cowl - D.nose) * 0.8], [z(D.ws0 + 0.02), D.cowl], [z(0.5), D.belt + 0.01], [z(0.86), D.deck], [z(1), D.tail]]);
    const wv = curve([[0, 0.90], [0.10, 0.955], [0.3, 0.99], [0.52, 1.0], [0.74, 0.985], [0.9, 0.955], [1, 0.90]]);
    const zfv = curve([[0, 0.10], [0.14, 0.02], [0.34, 0], [0.62, 0.025], [0.85, 0.075], [1, 0.17]]);
    const zrv = curve([[0, 0.13], [0.14, 0.035], [0.32, 0], [0.52, 0.012], [0.70, 0.05], [0.9, 0.055], [1, 0.12]]);
    const fl = flare == null ? 0.02 : flare;
    const body = {
      nf: D.nf, nr: D.nr,
      zf: function (v) { return -L / 2 + zfv(v); }, zr: function (v) { return L / 2 - zrv(v); },
      wid: function (v, zz) {
        let k = wv(v); const b = Math.exp(-Math.pow((v - 0.45) / 0.3, 2));
        wheelZ.forEach(function (wz) { k += fl * b * Math.exp(-Math.pow((zz - wz) / 0.42, 2)); });
        return hw * k;
      },
      y: function (v, zz) { return c + v * (topY(zz) - c); }
    };
    // 窓まわり：下端は車体の上面に埋め、上端は屋根の線
    const roofC = z((D.ws1 + D.rr) / 2 - 0.02), roofL = L * (D.rr - D.ws1) / 2;
    const roofY = function (zz) { const q = (zz - roofC) / roofL; return H - D.drop * (q > 0 ? 0.8 : 1) * q * q * 0.55; };
    const lean = curve([[0, 0], [0.5, 0.42], [0.85, 0.80], [1, 1]]);
    const cabin = {
      nf: kind === 'van' ? 5 : 3.4, nr: kind === 'van' || kind === 'kei' ? 6 : 4.2,
      zf: function (v) { return lerp(z(D.ws0), z(D.ws1), lean(v)); }, zr: function (v) { return lerp(z(D.rb), z(D.rr), kind === 'sport' ? v : lean(v)); },
      wid: function (v) { return hw * lerp(D.baseW, D.roofW, Math.pow(v, 1.25)); },
      y: function (v, zz) { const b = topY(zz) - 0.02, t = roofY(zz) - 0.035; return b + (t - b) * v; }
    };
    return { body: body, cabin: cabin, D: D, topY: topY, roofY: roofY, c: c, z: z };
  }

  // ---------------------------------------------------------------- 1台分の部品（自分の車＝hi、他の車＝lo）
  // emit(種類, 形, 色)。種類：paint / glass / black（つや消し黒）/ gloss（つや黒）/ chrome / lens（尾灯のレンズ）/ hlens（前照灯のレンズ）/ head / tail / stop / blink / plate / badge / well
  function tint(geo, hex) { const c = new THREE.Color(hex), a = geo.attributes.color; if (a) for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); return geo; }
  function colored(geo) { const n = geo.attributes.position.count, a = new Float32Array(n * 3).fill(1); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
  function boxAt(w, h, d, x, y, z, rx, ry) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return colored(g); }
  function carParts(kind, L, W, H, hi, emit) {
    const wheelR = { sedan: 0.335, kei: 0.29, sport: 0.345, suv: 0.37, van: 0.33 }[kind] || 0.33;
    const wz = [-L / 2 + L * 0.185, L / 2 - L * (kind === 'kei' || kind === 'van' ? 0.165 : 0.19)];
    const K = shells(kind, L, W, H, wz, kind === 'sport' ? 0.035 : 0.022), B = K.body, C = K.cabin, c = K.c, PI = Math.PI;
    const nu = hi ? 88 : 40, vs = hi ? [0, 0.04, 0.09, 0.15, 0.23, 0.32, 0.42, 0.52, 0.62, 0.72, 0.8, 0.87, 0.93, 0.97, 1] : [0, 0.08, 0.2, 0.36, 0.55, 0.74, 0.88, 0.96, 1];
    const n1 = hi ? 14 : 6, n2 = hi ? 4 : 1, P = function (sh, t0, t1, v0, v1, off, a, b, sl) { return patch(sh, t0, t1, v0, v1, off, a || n1, b || n2, sl); };
    // 下へ行くほど暗く（路面の照り返しのない所の陰）
    const ao = function (v) { return 0.5 + 0.5 * Math.min(1, v / 0.42); };
    emit('paint', ring(B, nu, vs, ao));
    emit('paint', cap(B, nu, 0.035, hi ? 7 : 3));
    // 床下（黒い底）
    emit('black', boxAt(W * 0.84, 0.1, L * 0.9, 0, c + 0.02, 0));
    // 窓まわり：全体をガラスにして、柱と屋根を重ねる
    const cv = hi ? [0, 0.12, 0.26, 0.4, 0.55, 0.7, 0.82, 0.9] : [0, 0.3, 0.6, 0.9];
    emit('glass', ring(C, nu, cv));
    emit('paint', ring(C, nu, [0.885, 0.94, 0.98, 1]));
    emit('paint', cap(C, nu, 0.035, hi ? 6 : 3));
    const pil = function (g0, g1, mat, off, v1) { [1, -1].forEach(function (sd) { emit(mat, P(C, thSide(C, g0, sd), thSide(C, g1, sd), 0, v1 || 0.9, off, 3, hi ? 8 : 3)); }); };
    if (kind === 'van') { pil(-0.965, -0.86, 'paint', 0.008); pil(-0.36, -0.30, 'black', 0.006); pil(0.30, 0.36, 'black', 0.006); pil(0.86, 0.965, 'paint', 0.008); }
    else if (kind === 'kei') { pil(-0.95, -0.82, 'paint', 0.008); pil(-0.02, 0.06, 'black', 0.006); pil(0.80, 0.96, 'paint', 0.008); }
    else if (kind === 'sport') { pil(-0.93, -0.78, 'paint', 0.008); pil(0.20, 0.28, 'black', 0.006); pil(0.62, 0.93, 'paint', 0.008); }
    else { pil(-0.94, -0.80, 'paint', 0.008); pil(-0.02, 0.06, 'black', 0.006); pil(0.70, 0.945, 'paint', 0.008); }
    if (hi || kind !== 'kei') [1, -1].forEach(function (sd) { emit('chrome', P(C, thSide(C, -0.9, sd), thSide(C, 0.9, sd), 0.035, 0.075, 0.012, hi ? 20 : 6, 1)); });
    // すその黒い樹脂（suv はタイヤの縁も）
    const sk = kind === 'suv' ? 0.24 : (kind === 'sport' ? 0.10 : 0.12);
    [1, -1].forEach(function (sd) { emit('black', P(B, thSide(B, -0.62, sd), thSide(B, 0.60, sd), 0, sk, 0.006, hi ? 24 : 6, 1)); });
    emit('black', P(B, thRear(B, -0.93), thRear(B, 0.93), 0, kind === 'sport' ? 0.24 : 0.22, 0.007, hi ? 24 : 8, hi ? 4 : 1));
    emit('black', P(B, thFront(B, -0.90), thFront(B, 0.90), 0, 0.16, 0.007, hi ? 24 : 8, hi ? 3 : 1));
    // ---- 後ろ
    const tl = { sedan: [0.60, 0.80], kei: [0.52, 0.84], sport: [0.64, 0.80], suv: [0.60, 0.79], van: [0.42, 0.80] }[kind] || [0.6, 0.8], fIn = kind === 'kei' || kind === 'van' ? 0.74 : 0.50, gOut = kind === 'kei' || kind === 'van' ? 0.95 : 0.86;
    [1, -1].forEach(function (sd) {
      const a0 = thRear(B, sd * fIn), a1 = thSide(B, gOut, sd);
      emit('lens', P(B, a0, a1, tl[0], tl[1], 0.010, hi ? 18 : 6, hi ? 5 : 1));
      if (hi) {
        const h = tl[1] - tl[0];
        // 光る芯：上の線・外側の縦・下の線（コの字）
        emit('tail', P(B, a0 + (a1 - a0) * 0.05, a1 - (a1 - a0) * 0.08, tl[1] - h * 0.24, tl[1] - h * 0.08, 0.018, 16, 1));
        emit('tail', P(B, a0 + (a1 - a0) * 0.20, a1 - (a1 - a0) * 0.08, tl[0] + h * 0.10, tl[0] + h * 0.26, 0.018, 14, 1));
        emit('tail', P(B, a1 - (a1 - a0) * 0.42, a1 - (a1 - a0) * 0.30, tl[0] + h * 0.26, tl[1] - h * 0.24, 0.018, 3, 3));
        emit('blink', P(B, a0 + (a1 - a0) * 0.10, a0 + (a1 - a0) * 0.46, tl[0] + h * 0.40, tl[0] + h * 0.60, 0.017, 6, 1));
      } else {
        emit('tail', P(B, a0 + (a1 - a0) * 0.06, a1 - (a1 - a0) * 0.1, tl[0] + (tl[1] - tl[0]) * 0.42, tl[1] - (tl[1] - tl[0]) * 0.1, 0.018, 5, 1));
        emit('blink', P(B, a0 + (a1 - a0) * 0.1, a0 + (a1 - a0) * 0.5, tl[0] + (tl[1] - tl[0]) * 0.1, tl[0] + (tl[1] - tl[0]) * 0.32, 0.017, 3, 1));
      }
    });
    if (kind === 'sedan' || kind === 'sport' || kind === 'suv') {
      emit('gloss', P(B, thRear(B, -fIn), thRear(B, fIn), tl[1] - 0.075, tl[1] - 0.01, 0.009, hi ? 16 : 4, 1));
      emit('tail', P(B, thRear(B, -fIn * 0.98), thRear(B, fIn * 0.98), tl[1] - 0.05, tl[1] - 0.034, 0.015, hi ? 16 : 4, 1));
    }
    // ナンバーのくぼみとナンバー
    const pv0 = kind === 'kei' || kind === 'van' ? 0.32 : 0.36, pv1 = pv0 + 0.21, pf = 0.40;
    if (hi) emit('black', P(B, thRear(B, -pf), thRear(B, pf), pv0 - 0.01, pv1 + 0.02, 0.006, 12, 2));
    const pm = shellPoint(B, PI / 2, (pv0 + pv1) / 2), pn = normalAt(B, PI / 2, (pv0 + pv1) / 2), tilt = Math.atan2(pn[1], pn[2]);
    const pl = colored(new THREE.PlaneGeometry(0.33, 0.165)); pl.rotateX(-tilt); pl.translate(0, pm[1], pm[2] + 0.028); emit('plate', pl);
    const fm = shellPoint(B, -PI / 2, 0.24), pf2 = colored(new THREE.PlaneGeometry(0.33, 0.165)); pf2.rotateY(PI); pf2.translate(0, fm[1], fm[2] - 0.03); emit('plate', pf2);
    // 後ろの窓の上の停止灯、ワイパー、合わせ目
    emit('stop', P(C, thRear(C, -0.22), thRear(C, 0.22), 0.855, 0.885, 0.014, 6, 1));
    if (hi) {
      emit('black', P(C, thRear(C, -0.985), thRear(C, 0.985), 0.86, 0.90, 0.007, 14, 1));                                       // 屋根の後ろのスポイラーの影
      const line = function (t0, t1, v0, v1, a, b2) { emit('black', P(B, t0, t1, v0, v1, 0.004, a || 2, b2 || 8)); };
      const e = 0.006;
      [1, -1].forEach(function (sd) {                                                                                           // ハッチの合わせ目
        const t = thRear(B, sd * 0.485), t2 = thRear(B, sd * 0.485 + sd * 0.008); line(t, t2, 0.28, tl[0], 1, 6);
        // ドアの合わせ目（前・中・後ろ）と取っ手
        [-0.52, 0.02, 0.50].forEach(function (g) { line(thSide(B, g, sd), thSide(B, g + e, sd), 0.14, 0.97, 1, 12); });
        line(thSide(B, -0.52, sd), thSide(B, 0.50, sd), 0.135, 0.15, 24, 1);
        [-0.10, 0.40].forEach(function (g) { emit('chrome', P(B, thSide(B, g, sd), thSide(B, g + 0.085, sd), 0.80, 0.835, 0.022, 4, 1)); });
      });
      line(thRear(B, -0.93), thRear(B, 0.93), 0.268, 0.282, 24, 1);
      // 反射器・マフラー・ディフューザーの羽根
      [1, -1].forEach(function (sd) {
        emit('lens', P(B, thRear(B, sd * 0.68), thRear(B, sd * 0.86), 0.17, 0.205, 0.012, 6, 1));
        const q = shellPoint(B, thRear(B, sd * 0.62), 0.05), ex = new THREE.CylinderGeometry(0.045, 0.045, 0.16, 16, 1, true); ex.rotateX(PI / 2); ex.scale(1.35, 1, 1); ex.translate(q[0], c + 0.055, q[2] - 0.02); emit('chrome', colored(ex));
        const exi = new THREE.CircleGeometry(0.043, 16); exi.scale(1.35, 1, 1); exi.translate(q[0], c + 0.055, q[2] + 0.03); emit('black', colored(exi));
      });
      for (let i = -2; i <= 2; i++) emit('black', boxAt(0.014, 0.10, 0.20, i * 0.15, c + 0.05, L / 2 - 0.10));
      // エンブレム
      const em = shellPoint(B, PI / 2, 0.87), eg = new THREE.TorusGeometry(0.042, 0.009, 8, 24); eg.scale(1.25, 0.85, 1); eg.translate(0, em[1], em[2] + 0.02); emit('chrome', colored(eg));
      const bd = P(B, thRear(B, 0.10), thRear(B, 0.44), tl[0] + 0.02, tl[0] + 0.105, 0.012, 6, 1); emit('badge', bd);
      // 屋根のアンテナ（ひれ形）
      const fin = new THREE.ConeGeometry(0.035, 0.12, 8); fin.scale(0.6, 1, 2.0); fin.rotateX(0.35); const rz = K.z(K.D.rr) - 0.16; fin.translate(0, K.roofY(rz) + 0.045, rz); emit('paint', colored(fin));
      if (kind === 'kei' || kind === 'sedan' || kind === 'suv') {                                                                // ハッチの上の張り出し
        const rt = shellPoint(C, PI / 2, 1); emit('paint', boxAt(W * K.D.roofW * 0.84, 0.02, 0.18, 0, rt[1] + 0.012, rt[2] + 0.02, 0.2));
      }
    }
    // ---- 前
    [1, -1].forEach(function (sd) {
      const h0 = kind === 'kei' || kind === 'van' ? 0.60 : 0.62, h1 = kind === 'kei' || kind === 'van' ? 0.86 : 0.80, a0 = thFront(B, sd * 0.52), a1 = thSide(B, -0.90, sd) - (sd < 0 ? PI * 2 : 0);
      emit('hlens', P(B, a0, a1, h0, h1, 0.010, hi ? 16 : 5, hi ? 4 : 1));
      emit('head', P(B, a0 + (a1 - a0) * 0.15, a0 + (a1 - a0) * 0.55, h0 + (h1 - h0) * 0.3, h0 + (h1 - h0) * 0.72, 0.017, hi ? 8 : 3, 1));
      emit('blink', P(B, a0 + (a1 - a0) * 0.62, a1 - (a1 - a0) * 0.1, h0 + (h1 - h0) * 0.38, h0 + (h1 - h0) * 0.6, 0.017, 4, 1));
      // ドアミラー：付け根から外へ、丸みのある殻
      const mz = K.z(K.D.ws0) + 0.34, my = K.topY(mz) + 0.10, mg = new THREE.SphereGeometry(0.1, hi ? 14 : 7, hi ? 10 : 5); mg.scale(1.15, 0.72, 0.62); mg.translate(sd * (W / 2 + 0.075), my, mz); emit('paint', colored(mg));
      const mm = new THREE.CircleGeometry(0.078, hi ? 18 : 8); mm.scale(1.2, 0.74, 1); mm.translate(sd * (W / 2 + 0.075), my, mz + 0.063); emit('chrome', colored(mm));
      emit('black', boxAt(0.13, 0.03, 0.05, sd * (W / 2 - 0.02), my - 0.05, mz));
    });
    emit('gloss', P(B, thFront(B, -0.50), thFront(B, 0.50), 0.60, 0.80, 0.008, hi ? 16 : 4, hi ? 3 : 1));                          // グリル
    emit('black', P(B, thFront(B, -0.62), thFront(B, 0.62), 0.20, 0.44, 0.008, hi ? 16 : 4, hi ? 3 : 1));                          // 下の開口
    if (hi) for (let i = 0; i < 3; i++) emit('chrome', P(B, thFront(B, -0.48), thFront(B, 0.48), 0.64 + i * 0.055, 0.652 + i * 0.055, 0.013, 16, 1));
    // ---- タイヤハウス：車体を丸く切り抜いた奥の黒い囲い（切り抜きは材質の側で）
    const ar = wheelR + (kind === 'suv' ? 0.075 : 0.045);
    wz.forEach(function (z) {
      [1, -1].forEach(function (sd) {
        const w = new THREE.CylinderGeometry(ar, ar, 0.34, hi ? 24 : 12, 1, true, 0, PI); w.rotateZ(PI / 2); w.rotateX(0); w.translate(sd * (W / 2 - 0.19), wheelR + 0.02, z); emit('well', colored(w));
        const dk = new THREE.CircleGeometry(ar, hi ? 24 : 12); dk.rotateY(sd * PI / 2); dk.translate(sd * (W / 2 - 0.34), wheelR + 0.02, z); emit('well', colored(dk));
        if (kind === 'suv') { const lip = new THREE.TorusGeometry(ar, 0.03, 5, hi ? 28 : 12, PI); lip.rotateY(PI / 2); const q = shellPoint(B, thSide(B, z / (L / 2) * 0.98, sd), 0.42); lip.translate(q[0], wheelR + 0.02, z); emit('black', colored(lip)); }
      });
    });
    return { wheelR: wheelR, wz: wz, archR: ar, archY: wheelR + 0.02, shells: K };
  }
  // 車体の材質に、タイヤの所を丸く切り抜くしかけを足す
  function cutArches(mat, info, W) {
    const u = { bkW: { value: new THREE.Vector4(info.wz[0], info.wz[1], info.archY, info.archR) }, bkX: { value: W * 0.24 } };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.bkW = u.bkW; sh.uniforms.bkX = u.bkX;
      sh.vertexShader = 'varying vec3 vBk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBk = position;');
      sh.fragmentShader = 'varying vec3 vBk; uniform vec4 bkW; uniform float bkX;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (abs(vBk.x) > bkX) { float bz = min(abs(vBk.z - bkW.x), abs(vBk.z - bkW.y)); float by = vBk.y - bkW.z; if (length(vec2(bz, by)) < bkW.w || (by < 0.0 && bz < bkW.w)) discard; }');
    };
    mat.customProgramCacheKey = function () { return 'bodykit-arch'; };
    return mat;
  }
  // 角のない影（車の下のやわらかい暗がり）
  let shadowTex = null;
  function softShadow() {
    if (shadowTex) return shadowTex;
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), img = g.createImageData(64, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const dx = Math.max(0, Math.abs(x / 63 - 0.5) * 2 - 0.62) / 0.38, dy = Math.max(0, Math.abs(y / 127 - 0.5) * 2 - 0.76) / 0.24, d = Math.min(1, Math.hypot(dx, dy)), a = (1 - d * d * (3 - 2 * d));
      const i = (y * 64 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 0; img.data[i + 3] = a * 255;
    }
    g.putImageData(img, 0, 0); shadowTex = new THREE.CanvasTexture(c); return shadowTex;
  }

  R13.bodykit = { carParts: carParts, cutArches: cutArches, softShadow: softShadow, tint: tint, curve: curve, ring: ring, cap: cap, patch: patch, shellPoint: shellPoint, normalAt: normalAt, thRear: thRear, thFront: thFront, thSide: thSide, shells: shells, SHAPES: SHAPES };
})(typeof window !== 'undefined' ? window : globalThis);
