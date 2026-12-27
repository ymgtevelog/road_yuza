/* wildlife.js — 沿道の生きもの（1.0.0）
   ・ニホンカモシカ：月山道路ののり面（国の特別天然記念物）。四季を通じて
   ・シラサギ：春・夏の田んぼ。車が近づくと飛び立つ
   ・白鳥（オオハクチョウ）：秋・冬の庄内平野の田んぼ（酒田の最上川は日本有数の飛来地）
   通りかかると「発見」で加点（シミュレーションが判定）。見た目は renderer に重ねて描く。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {};

  const KINDS = {
    serow: { name: JE('ニホンカモシカ', 'Japanese serow'), icon: '🐐', pts: 120, note: JE('国の特別天然記念物。月山の森にすむ、ヤギに近いウシ科の動物', 'A goat-like animal of the forests of Mt. Gassan, and a Special Natural Monument of Japan') },
    heron: { name: JE('シラサギ', 'White egret'), icon: '🐦', pts: 50, note: JE('田んぼでカエルや小魚をねらう白い鳥', 'Hunting frogs and small fish in the rice paddies') },
    swan: { name: JE('白鳥', 'Swans'), icon: '🦢', pts: 80, note: JE('シベリアから渡ってくるオオハクチョウ。酒田の最上川は日本有数の飛来地', 'Whooper swans from Siberia. The Mogami River in Sakata is one of their great wintering places in Japan') }
  };
  // 出会える場所（道路上の距離 s）。カモシカはトンネルの手前と先の山側（どちらも右）
  // 擁壁とスノーシェッドのない、森が道まで下りている所
  const SEROW_A = [13860, 14158, 14820, 15170], SEROW_B = [17465, 18120, 18860];
  const HERON = [5200, 5900, 6500, 9600, 20300, 20800, 21650, 22500, 23300, 24620, 29500, 30300, 31200, 31900];
  const SWAN = [28300, 28800, 29300, 29700, 30200, 30700, 31300, 31900];
  const RICE = { rice: 1, wind: 1, soba: 1 };

  function nearStation(RT, s) { for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 160) return true; return false; }
  // 1回のドライブで出会う生きもの。rnd は 0..1 の乱数
  function plan(season, course, rnd) {
    const RT = R13.route; rnd = rnd || Math.random;
    const out = [];
    const inC = function (s) { return RT.inCourse(course, s - 30) && RT.inCourse(course, s + 10); };
    const add = function (kind, s, side, o, n, water) { const a = { id: kind + '-' + Math.round(s), kind: kind, s: s, side: side, o: o, n: n, seen: false, seed: Math.floor(rnd() * 1e6) }; if (water) a.water = 1; out.push(a); return a; };
    const serowSide = function (s) { return RT.landAt(s, 1) === 'mountain' ? 1 : -1; };
    const a = SEROW_A.filter(inC), b = SEROW_B.filter(inC);
    if (a.length) { const s = a[Math.floor(rnd() * a.length)]; add('serow', s, serowSide(s), 8.5 + rnd() * 4, 1); }
    if (b.length && (!a.length || rnd() < 0.8)) { const s = b[Math.floor(rnd() * b.length)]; add('serow', s, serowSide(s), 8.5 + rnd() * 4, 1); }
    // 冬の白鳥は雪の田んぼではなく、酒田の最上川の水面に群れる（橋の上から見下ろす）
    if (season === 'winter' || (season === 'autumn' && rnd() < 0.5)) {
      const rv = RT.RIVERS.filter(function (r) { return r.name === '最上川' && r.s > 25000; })[0];
      if (rv && inC(rv.s - 30)) add('swan', rv.s - 30, rnd() < 0.5 ? -1 : 1, 18 + rnd() * 16, 6 + Math.floor(rnd() * 5), true);
    }
    const birds = (season === 'spring' || season === 'summer') ? { kind: 'heron', list: HERON, pick: 3 } : { kind: 'swan', list: SWAN, pick: season === 'winter' ? 0 : 2 };
    const pool = birds.list.filter(function (s) { return inC(s) && !nearStation(RT, s) && !RT.riverAt(s) && !RT.inTunnel(s); });
    for (let i = 0; i < birds.pick && pool.length; i++) {
      const s = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      const sides = [-1, 1].filter(function (sd) { return RICE[RT.landAt(s, sd)]; });
      if (!sides.length) continue;
      const side = sides[Math.floor(rnd() * sides.length)];
      if (birds.kind === 'heron') add('heron', s, side, 6 + rnd() * 9, 1 + Math.floor(rnd() * 3));
      else add('swan', s, side, 14 + rnd() * 14, 5 + Math.floor(rnd() * 4));
    }
    out.sort(function (x, y) { return x.s - y.s; });
    return out;
  }
  // コース内でカモシカに会える場所の数（ミッションの条件）
  function serowSpots(course) {
    const RT = R13.route;
    return SEROW_A.concat(SEROW_B).filter(function (s) { return RT.inCourse(course, s - 30) && RT.inCourse(course, s + 10); }).length;
  }

  R13.wildlife = { KINDS: KINDS, plan: plan, serowSpots: serowSpots, SEROW_A: SEROW_A, SEROW_B: SEROW_B };

  // ================================================================ 見た目（renderer に重ねる）
  const THREE = G.THREE;
  if (!THREE || !R13.Renderer) return;
  const P = R13.Renderer.prototype;
  const matCache = {};
  function vmat(rough) {
    const k = 'v' + rough;
    if (!matCache[k]) matCache[k] = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: rough, metalness: 0 });
    return matCache[k];
  }
  const SPH = new THREE.SphereGeometry(1, 12, 9).toNonIndexed(), CYL = new THREE.CylinderGeometry(1, 1, 1, 7).toNonIndexed(),
    CONE = new THREE.ConeGeometry(1, 1, 7).toNonIndexed(), BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  // 部品を1つのメッシュにまとめる（生きもの1匹の描画回数を少なくする）
  function Builder() { this.pos = []; this.nor = []; this.col = []; }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
  Builder.prototype.add = function (geo, hex, x, y, z, sx, sy, sz, rx, ry, rz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x, y, z); _sc.set(sx, sy, sz); _m.compose(_p, _q, _sc); _n3.getNormalMatrix(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, c = new THREE.Color(hex);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(c.r, c.g, c.b);
    }
    return this;
  };
  Builder.prototype.mesh = function (rough) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, vmat(rough || 0.85)); m.castShadow = true;
    return m;
  };
  // なめらかな体：背骨の点 [x, y, z, 横の半径, 縦の半径] を曲線でつなぎ、楕円の断面を並べる。
  // col(t, up)：t＝0〜1（先頭から）、up＝-1（腹）〜1（背）→ 色。fur：毛並みのむら（0＝なめらか）
  const lin = function (h) { return new THREE.Color(h).convertSRGBToLinear(); }, mixC = function (a, b, k) { return [a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k]; }, st01 = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  Builder.prototype.tri = function (V, N, C) { for (let i = 0; i < 3; i++) { this.pos.push(V[i][0], V[i][1], V[i][2]); this.nor.push(N[i][0], N[i][1], N[i][2]); this.col.push(C[i][0], C[i][1], C[i][2]); } };
  Builder.prototype.loft = function (ctl, n, sub, col, fur) {
    const pts = [], cr = function (a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
    for (let i = 0; i < ctl.length - 1; i++) for (let k = 0; k < sub; k++) { const a = ctl[Math.max(0, i - 1)], b = ctl[i], c = ctl[i + 1], d = ctl[Math.min(ctl.length - 1, i + 2)], q = []; for (let e = 0; e < 5; e++) q.push(cr(a[e], b[e], c[e], d[e], k / sub)); q[3] = Math.max(0.003, q[3]); q[4] = Math.max(0.003, q[4]); pts.push(q); }
    pts.push(ctl[ctl.length - 1].slice()); const m = pts.length, P = [], Nn = [], C = []; let vy = 1, vz = 0;
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], o = pts[i]; let ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l; let uy = tz, uz = -ty; if (i === 0 ? uy < 0 || (Math.abs(uy) < 0.05 && uz > 0) : uy * vy + uz * vz < 0) { uy = -uy; uz = -uz; } vy = uy; vz = uz;      // 断面の「上」は、となりの断面とそろえる（首が垂直をこえてもねじれない）
      for (let e = 0; e < n; e++) {
        const g = e / n * Math.PI * 2, cs = Math.cos(g), sn = Math.sin(g), h1 = hash(i * 3.7 + e * 11.3 + ctl.length), h2 = hash(i * 9.1 + e * 5.7 + 2), k = 1 + (fur || 0) * (h1 - 0.5) * 0.16;
        P.push([o[0] + cs * o[3] * k, o[1] + uy * sn * o[4] * k, o[2] + uz * sn * o[4] * k]);
        let nx = cs / o[3], nu = sn / o[4]; const nl = Math.hypot(nx, nu); nx /= nl; nu /= nl; const j = (fur || 0) * 0.45; Nn.push([nx + (h2 - 0.5) * j, uy * nu + (h1 - 0.5) * j, uz * nu + (hash(i + e * 2.3) - 0.5) * j]);
        const c = col(i / (m - 1), sn), w = 1 + (fur || 0) * (h2 - 0.5) * 0.42; C.push([c[0] * w, c[1] * w, c[2] * w]);
      }
    }
    for (let i = 0; i < m - 1; i++) for (let e = 0; e < n; e++) {
      const f = (e + 1) % n, a = i * n + e, b = i * n + f, c = (i + 1) * n + f, d = (i + 1) * n + e, A = P[a], B = P[b], D = P[d], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
      const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0], out = cx * Nn[a][0] + cy * Nn[a][1] + cz * Nn[a][2] >= 0, T = out ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]];
      for (const t of T) this.tri([P[t[0]], P[t[1]], P[t[2]]], [Nn[t[0]], Nn[t[1]], Nn[t[2]]], [C[t[0]], C[t[1]], C[t[2]]]);
    }
    return this;
  };
  // 毛の房：根元 p から d の向きに len、幅 w の細い三角（表裏）
  Builder.prototype.tuft = function (p, d, len, w, c, nr) {
    const l = Math.hypot(d[0], d[1], d[2]) || 1, tip = [p[0] + d[0] / l * len, p[1] + d[1] / l * len, p[2] + d[2] / l * len], sx = Math.abs(d[2]) / l * w, sz = (1 - Math.abs(d[2]) / l) * w, a = [p[0] - sx, p[1], p[2] - sz], b = [p[0] + sx, p[1], p[2] + sz], k = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72];
    this.tri([a, b, tip], [nr, nr, nr], [k, k, c]); this.tri([b, a, tip], [nr, nr, nr], [k, k, c]); return this;
  };
  // ニホンカモシカ：灰褐色の毛深い体、首まわりの白っぽい長い毛、黒い短い脚、後ろへ曲がる短い角。+z が頭の向き
  function serowModel() {
    const g = new THREE.Group(), B = new Builder(), H = new Builder(), back = lin(0x5b5149), side = lin(0x857a6e), ruff = lin(0xc4baaa), dark = lin(0x2b2522), leg = lin(0x35302b), face = lin(0x8d8377), pale = lin(0xd9d1c4);
    const arr = function (c) { return [c.r, c.g, c.b]; };
    B.loft([[0, 0.70, -0.62, 0.03, 0.04], [0, 0.72, -0.57, 0.14, 0.17], [0, 0.735, -0.44, 0.205, 0.245], [0, 0.745, -0.22, 0.225, 0.265], [0, 0.75, 0.02, 0.235, 0.275], [0, 0.765, 0.24, 0.225, 0.285], [0, 0.80, 0.40, 0.19, 0.265], [0, 0.88, 0.52, 0.155, 0.21], [0, 0.98, 0.61, 0.125, 0.16], [0, 1.07, 0.68, 0.10, 0.12], [0, 1.11, 0.72, 0.05, 0.07]], 14, 3,
      function (t, up) { const k = st01(0.62, 0.86, t), b = mixC(side, back, st01(-0.2, 0.9, up)), q = { r: b[0], g: b[1], b: b[2] }, r = mixC(q, ruff, k * (0.55 + 0.45 * st01(0.8, -0.5, up))); return up < -0.55 && k < 0.3 ? mixC({ r: r[0], g: r[1], b: r[2] }, dark, 0.45) : r; }, 1);
    [-1, 1].forEach(function (sd) {
      const lc = function (t) { return mixC(side, leg, st01(0.05, 0.45, t)); }, fx = sd * 0.125, hx = sd * 0.14;
      B.loft([[fx * 0.8, 0.80, 0.27, 0.035, 0.06], [fx * 0.92, 0.69, 0.29, 0.082, 0.115], [fx * 1.05, 0.46, 0.31, 0.058, 0.07], [fx, 0.27, 0.30, 0.040, 0.046], [fx, 0.10, 0.30, 0.032, 0.036], [fx, 0.05, 0.315, 0.040, 0.050]], 8, 2, lc, 0.6);
      B.loft([[hx * 0.75, 0.84, -0.38, 0.04, 0.08], [hx * 0.92, 0.70, -0.40, 0.092, 0.155], [hx * 1.04, 0.51, -0.37, 0.075, 0.105], [hx, 0.34, -0.47, 0.043, 0.052], [hx, 0.21, -0.50, 0.035, 0.040], [hx, 0.09, -0.47, 0.031, 0.035], [hx, 0.05, -0.455, 0.040, 0.050]], 8, 2, lc, 0.6);
      B.add(SPH, 0x050404, fx, 0.028, 0.33, 0.042, 0.03, 0.058).add(SPH, 0x050404, hx, 0.028, -0.44, 0.042, 0.03, 0.058);
    });
    for (let i = 0; i < 12; i++) { const h = hash(i * 7.3), a = (h - 0.5) * 1.2; B.tuft([a * 0.05, 0.73 - 0.02 * h, -0.60], [a * 0.5, -1, -0.45], 0.13 + 0.05 * h, 0.022, arr(dark), [a * 0.4, 0.2, -0.9]); }          // 短い尾
    for (let i = 0; i < 90; i++) {                                    // 首まわりの長い毛
      const h = hash(i * 3.1 + 1), h2 = hash(i * 5.9 + 2), t = 0.08 + 0.84 * h, a = (hash(i * 1.7) - 0.5) * 4.6 - Math.PI / 2, y = 0.80 + 0.27 * t, z = 0.42 + 0.25 * t, rx = 0.175 - 0.07 * t, ry = 0.24 - 0.11 * t, n = [Math.cos(a), Math.sin(a) * 0.8, Math.sin(a) * -0.55 + 0.1];
      B.tuft([n[0] * rx, y + Math.sin(a) * ry * 0.82, z - Math.sin(a) * ry * 0.5], [n[0] * 0.55, -1, -0.15 + 0.3 * h2], 0.09 + 0.06 * h2, 0.020, mixC(ruff, pale, h2 * 0.6), n);
    }
    for (let i = 0; i < 70; i++) {                                    // わき腹・腹の毛
      const h = hash(i * 4.3 + 3), h2 = hash(i * 8.7 + 1), sd = i % 2 ? 1 : -1, z = -0.50 + 0.80 * h, a = -0.15 - 0.95 * h2; B.tuft([sd * Math.cos(a) * 0.222, 0.75 + Math.sin(a) * 0.262, z], [sd * 0.25, -1, -0.35], 0.07 + 0.05 * h2, 0.018, mixC(side, back, h2), [sd * Math.cos(a), Math.sin(a) + 0.2, 0]);
    }
    H.loft([[0, 0.02, -0.09, 0.03, 0.04], [0, 0.028, -0.05, 0.078, 0.088], [0, 0.02, 0.03, 0.084, 0.094], [0, 0, 0.11, 0.067, 0.076], [0, -0.024, 0.19, 0.049, 0.056], [0, -0.038, 0.25, 0.041, 0.044], [0, -0.042, 0.278, 0.018, 0.020]], 12, 3, function (t, up) { const b = mixC(face, back, st01(0.1, 1, up) * 0.7), q = { r: b[0], g: b[1], b: b[2] }; return mixC(q, pale, st01(0.25, -0.7, up) * 0.85 + (t > 0.72 ? 0.12 : 0)); }, 0.55);
    H.add(SPH, 0x060505, 0, -0.026, 0.276, 0.027, 0.020, 0.014);
    [-1, 1].forEach(function (sd) {
      H.add(SPH, 0x040303, sd * 0.070, 0.040, 0.066, 0.011, 0.015, 0.015);                                                      // 目
      H.loft([[sd * 0.034, 0.085, -0.012, 0.020, 0.020], [sd * 0.038, 0.135, -0.028, 0.016, 0.016], [sd * 0.042, 0.178, -0.058, 0.011, 0.011], [sd * 0.044, 0.205, -0.092, 0.003, 0.003]], 7, 2, function () { return [0.012, 0.011, 0.010]; }, 0);   // 角
      H.add(SPH, 0x2c241f, sd * 0.125, 0.070, -0.045, 0.072, 0.034, 0.014, 0, sd * 0.35, sd * 0.30).add(SPH, 0x6e6052, sd * 0.123, 0.068, -0.034, 0.052, 0.022, 0.010, 0, sd * 0.35, sd * 0.30);    // 耳
    });
    for (let i = 0; i < 26; i++) { const h = hash(i * 2.9), h2 = hash(i * 6.1 + 4), sd = i % 2 ? 1 : -1; H.tuft([sd * (0.05 + 0.025 * h), -0.035 - 0.03 * h2, -0.04 + 0.12 * h], [sd * 0.35, -1, -0.5], 0.07 + 0.05 * h2, 0.016, arr(pale), [sd * 0.8, -0.2, 0.3]); }                                     // ほおの毛
    g.add(B.mesh(0.95));
    const head = H.mesh(0.9); head.position.set(0, 1.115, 0.705); g.add(head);
    g.userData.head = head;
    g.scale.setScalar(1.22);
    return g;
  }
  const plume = function (a, b) { const A = lin(a), C = lin(b); return function (t, up) { return mixC(C, A, st01(-0.9, 0.5, up)); }; };      // 白い鳥：腹側はほんのり影の色
  // シラサギ：ほっそりした白い体、S字の長い首と黄色いくちばし、黒い脚。飛ぶときは翼を広げる
  function heronModel() {
    const g = new THREE.Group(), white = 0xf6f6f2, B = new Builder(), L = new Builder(), W0 = lin(0xf8f8f4), wc = plume(0xfafaf6, 0xc9d0d4);
    B.loft([[0, 0.60, -0.40, 0.012, 0.008], [0, 0.64, -0.28, 0.050, 0.036], [0, 0.71, -0.11, 0.086, 0.088], [0, 0.775, 0.05, 0.090, 0.102], [0, 0.83, 0.15, 0.062, 0.076], [0, 0.88, 0.205, 0.040, 0.046], [0, 0.95, 0.235, 0.029, 0.032], [0, 1.03, 0.205, 0.023, 0.025], [0, 1.10, 0.150, 0.021, 0.022], [0, 1.18, 0.135, 0.021, 0.022], [0, 1.25, 0.165, 0.023, 0.024], [0, 1.28, 0.205, 0.024, 0.025], [0, 1.282, 0.25, 0.021, 0.020], [0, 1.275, 0.29, 0.010, 0.010]], 9, 2, wc, 0)
      .add(CONE, 0xd9971a, 0, 1.273, 0.355, 0.011, 0.15, 0.010, Math.PI / 2, 0, 0);
    [-1, 1].forEach(function (sd) { B.add(SPH, 0x0a0a0a, sd * 0.0225, 1.286, 0.246, 0.004, 0.006, 0.006).add(SPH, 0xf4f5f2, sd * 0.070, 0.735, -0.10, 0.034, 0.078, 0.235, -0.36, 0, 0); });
    for (let i = 0; i < 12; i++) { const h = hash(i * 3.3); B.tuft([(h - 0.5) * 0.10, 0.72, -0.18], [(h - 0.5) * 0.5, -0.55, -1], 0.24 + 0.08 * h, 0.012, [W0.r, W0.g, W0.b], [0, 0.9, -0.3]); }                       // 背中のかざり羽
    [-0.035, 0.035].forEach(function (x) { L.add(CYL, 0x0c0c0c, x, -0.31, 0, 0.0085, 0.66, 0.0085).add(CYL, 0x0c0c0c, x, -0.635, 0.05, 0.006, 0.12, 0.006, Math.PI / 2, 0, 0); });
    const bodyG = new THREE.Group(); bodyG.position.y = 0.64; g.add(bodyG);        // 腰を支点に体を傾ける
    const bm = B.mesh(0.7); bm.position.y = -0.64; bodyG.add(bm);
    const legs = L.mesh(0.8); legs.position.set(0, 0.64, 0.02); g.add(legs);
    const wings = [];
    [-1, 1].forEach(function (sd) {                                   // 翼：前の縁からうしろへ、風切羽を1枚ずつ
      const W = new Builder(), F = [[0, 0.12, -0.24], [0.14, 0.17, -0.27], [0.28, 0.20, -0.27], [0.42, 0.20, -0.26], [0.56, 0.17, -0.25], [0.69, 0.12, -0.25], [0.80, 0.05, -0.24], [0.90, -0.03, -0.22], [0.99, -0.12, -0.20]], c = [W0.r, W0.g, W0.b], k = [c[0] * 0.78, c[1] * 0.81, c[2] * 0.85], n = [0, 1, 0];
      for (let i = 0; i < F.length - 1; i++) { const a = F[i], b = F[i + 1], xm = (a[0] + b[0]) / 2 + 0.035, A = [sd * a[0], 0, a[1]], Bb = [sd * b[0], 0, b[1]], T1 = [sd * xm, -0.012, a[2] - 0.02], T0 = [sd * a[0], -0.006, a[2] + 0.045], T2 = [sd * b[0], -0.006, b[2] + 0.045]; [[A, Bb, T1], [A, T1, T0], [Bb, T2, T1]].forEach(function (t) { const C = t.map(function (v) { return v[2] < 0 ? k : c; }); W.tri(t, [n, n, n], C); W.tri([t[1], t[0], t[2]], [[0, -1, 0], [0, -1, 0], [0, -1, 0]], [C[1], C[0], C[2]]); }); }
      const w = W.mesh(0.7); w.position.set(sd * 0.05, 0.16, 0.0); w.visible = false; bodyG.add(w); wings.push(w);
    });
    void white; g.userData.body = bodyG; g.userData.wings = wings; g.userData.legs = [legs];
    g.scale.setScalar(1.45);
    return g;
  }
  // 白鳥：田んぼにすわって落ち穂をついばむ（ときどき首を上げる）。young：灰色の若鳥
  function swanModel(young) {
    const g = new THREE.Group(), B = new Builder(), N = new Builder(), wc = young ? plume(0xb9b5ae, 0x8d8a86) : plume(0xfafaf6, 0xc3cbd2), wing = young ? 0x86827c : 0xf0f2f0;
    B.loft([[0, 0.36, -0.60, 0.012, 0.010], [0, 0.345, -0.48, 0.075, 0.045], [0, 0.29, -0.28, 0.175, 0.135], [0, 0.245, -0.02, 0.215, 0.185], [0, 0.225, 0.20, 0.185, 0.180], [0, 0.25, 0.36, 0.115, 0.130], [0, 0.29, 0.43, 0.060, 0.070]], 14, 3, wc, 0.10);
    [-1, 1].forEach(function (sd) { B.add(SPH, wing, sd * 0.125, 0.330, -0.12, 0.095, 0.115, 0.34, 0.10, sd * -0.10, sd * 0.25).add(SPH, wing, sd * 0.085, 0.385, -0.34, 0.055, 0.050, 0.22, 0.12, sd * -0.12, 0); });   // たたんだ翼
    N.loft([[0, -0.06, -0.02, 0.085, 0.085], [0, 0.06, 0.055, 0.058, 0.062], [0, 0.18, 0.075, 0.045, 0.048], [0, 0.31, 0.035, 0.039, 0.041], [0, 0.42, -0.005, 0.037, 0.039], [0, 0.505, 0.010, 0.041, 0.043], [0, 0.545, 0.060, 0.043, 0.045], [0, 0.535, 0.125, 0.032, 0.033], [0, 0.522, 0.165, 0.020, 0.020]], 10, 3, wc, 0.05);
    N.loft([[0, 0.527, 0.155, 0.021, 0.022], [0, 0.515, 0.205, 0.019, 0.014], [0, 0.505, 0.250, 0.018, 0.009], [0, 0.502, 0.272, 0.010, 0.005]], 8, 2, function (t) { return t < 0.42 ? [0.78, 0.50, 0.03] : [0.012, 0.012, 0.012]; }, 0);      // くちばし：根元が黄色、先が黒
    [-1, 1].forEach(function (sd) { N.add(SPH, 0x080808, sd * 0.0385, 0.552, 0.098, 0.005, 0.007, 0.007); });
    g.add(B.mesh(0.7));
    const neck = N.mesh(0.7); neck.position.set(0, 0.32, 0.36); g.add(neck);
    g.userData.neck = neck;
    g.scale.setScalar(1.35);
    return g;
  }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function build(self, a) {
    const RT = R13.route, root = new THREE.Group(), list = [];
    const edge = RT.edgeW(a.s, a.side) + RT.SHOULDER;
    for (let i = 0; i < a.n; i++) {
      const m = a.kind === 'serow' ? serowModel() : (a.kind === 'heron' ? heronModel() : swanModel(hash(a.seed + i * 4.7) < 0.2));
      const ds = a.n > 1 ? (hash(a.seed + i * 3.1) - 0.5) * (a.kind === 'swan' ? (a.water ? 40 : 22) : 10) : 0;
      const dl = a.n > 1 ? (hash(a.seed + i * 7.7) - 0.5) * (a.kind === 'swan' ? 14 : 6) : 0;
      const s = a.s + (a.water ? 30 : 0) + ds, lat = a.side * (edge + a.o + dl);
      m.userData.s = s; m.userData.lat = lat; m.userData.ph = hash(a.seed + i) * 6.28; m.userData.water = !!a.water;
      m.userData.yaw0 = (hash(a.seed + i * 1.9) - 0.5) * 2.4;
      list.push(m); root.add(m);
    }
    root.userData.list = list; root.userData.a = a;
    self.scene.add(root);
    return root;
  }
  const RIVER_WATER = -3.3;                       // 橋の中央の路面から水面まで（renderer.js と同じ）
  function place(m, RT) {
    const p = RT.pointAt(m.userData.s, m.userData.lat), rv = m.userData.water ? RT.inRiver(m.userData.s, 20) : null;
    const y = rv ? RT.pointAt(rv.s, 0).y + RIVER_WATER - 0.08 : R13.Renderer.groundY(m.userData.s, m.userData.lat);
    m.position.set(p.x, y, p.z);
    m.userData.h = p.h; m.userData.y0 = y;
  }
  // 毎フレーム：近くの生きものを出し入れして、しぐさを付ける
  function update(self, sim, dt) {
    const RT = R13.route, wild = sim && sim.st && sim.st.wild;
    self._wild = self._wild || {};
    const W = self._wild, s0 = sim ? sim.st.s : 0, keep = {};
    const trip = (sim && sim.st && sim.st.tripId) || '';
    if (wild) wild.forEach(function (a) {
      if (a.s - s0 > 520 || s0 - a.s > 90) return;
      const key = trip + ':' + a.id;
      keep[key] = true;
      let root = W[key];
      if (!root) { root = W[key] = build(self, a); root.userData.list.forEach(function (m) { place(m, RT); }); }
      const t = self.time || 0, near = a.s - s0;
      root.userData.list.forEach(function (m, i) {
        const ud = m.userData, base = -ud.h;
        if (a.kind === 'serow') {
          // 道路のほうを向いて立ち、車が近づくと首をこちらへ向ける
          const toRoad = a.side > 0 ? -Math.PI / 2 : Math.PI / 2;
          m.rotation.set(0, base + toRoad + 0.5 * -a.side, 0);
          const look = near < 80 && near > -30 ? Math.max(-0.9, Math.min(0.9, Math.atan2(near, 8) * 0.8 * a.side)) : Math.sin(t * 0.5 + ud.ph) * 0.3;
          ud.head.rotation.y += (look - ud.head.rotation.y) * Math.min(1, dt * 2.5);
          ud.head.rotation.x = Math.sin(t * 0.9 + ud.ph) * 0.06;
        } else if (a.kind === 'heron') {
          if (ud.fly == null && near < 32) ud.fly = 0;                    // 近づくと飛び立つ
          if (ud.fly != null) {
            ud.fly += dt;
            const k = ud.fly, away = a.side * (k * 5.5 + k * k * 0.8), up = Math.min(14, k * k * 1.6 + k * 1.2);
            const p = RT.pointAt(ud.s + k * 3, ud.lat + away);
            m.position.set(p.x, R13.Renderer.groundY(ud.s, ud.lat) + up, p.z);
            m.rotation.set(-0.15, base + (a.side > 0 ? 1 : -1) * (Math.PI / 2 + 0.4), 0);        // 道路から離れる向き
            ud.wings.forEach(function (w, j) { w.visible = true; w.rotation.z = (j ? 1 : -1) * Math.sin(k * 9 + ud.ph) * 0.7; });
            ud.legs.forEach(function (l) { l.rotation.x = 1.2; });
            m.visible = k < 9;
          } else {
            m.rotation.set(0, base + ud.yaw0 + Math.sin(t * 0.2 + ud.ph) * 0.4, 0);
            ud.body.rotation.x = Math.max(0, Math.sin(t * 0.7 + ud.ph)) * 0.35;     // えさをついばむ
          }
        } else {
          m.rotation.set(0, base + ud.yaw0 + (ud.water ? Math.sin(t * 0.15 + ud.ph) * 0.5 : 0), 0);
          if (ud.water) m.position.y = ud.y0 + Math.sin(t * 1.3 + ud.ph) * 0.03;      // 水面でゆれる
          const up = near < 60 && near > -20;                                  // 車が通ると首を上げる
          const dip = up ? 0 : Math.max(0, Math.sin(t * 0.45 + ud.ph * 2)) * 1.25;
          ud.neck.rotation.x += (dip - ud.neck.rotation.x) * Math.min(1, dt * 2);
        }
      });
    });
    Object.keys(W).forEach(function (id) {
      if (keep[id]) return;
      const root = W[id]; self.scene.remove(root); delete W[id];
    });
  }
  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    try { update(this, sim, dt || 0); } catch (e) { /* 生きものなしで続ける */ }
    return origRender.apply(this, arguments);
  };
  // 新しいドライブ（シミュレーションが変わった）ときは前の生きものを片付ける
  P.clearWildlife = function () { const W = this._wild || {}; const self = this; Object.keys(W).forEach(function (id) { self.scene.remove(W[id]); }); this._wild = {}; };
})(typeof window !== 'undefined' ? window : globalThis);
