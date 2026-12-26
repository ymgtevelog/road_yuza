/* crossroads-view.js — 交差点・脇道・冬の除雪の雪の壁を描く（位置と大きさは crossroads.js）。
   ・脇道は、丸い角に沿って縁石と歩道が回りこみ、路面・横断歩道・停止線・中央線・「止まれ」のある、通れる道
   ・本線の地面は脇道の所だけ切り抜いてあり、ここでそのまわりを隣の地面の高さにぴったりつなぐ
   ・冬：道路は除雪してあり、よけた雪が道ばたに積み上がる。脇道の口はあいていて、雪の壁は角を回って脇道へ続く */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE || !R13.crossroads) return;
  const RT = R13.route, X = R13.crossroads, P = R13.Renderer.prototype, hash = X.hash;
  const GL = [0, 0.6, 3.2, 6, 18, 40, 80, 140, 230];
  const JP = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  const st01 = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const n1 = function (x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i * 1.37 + 0.11) * (1 - u) + hash((i + 1) * 1.37 + 0.11) * u; };
  const linC = function (c) { return [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)]; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

  // ================================================================ 角の形
  // 本線の端 → 丸い角 → 脇道の端、と進む線。u：本線の端からの距離、m：脇道の中心からのずれ（正の値）、n：外（歩道）向き
  function path(x, B, W0, W1, uEnd, walkEnd) {
    const L = [], w = x.w, R = x.R, add = function (u, m, nu, nm, d) { const q = L[L.length - 1]; L.push({ u: u, m: m, nu: nu, nm: nm, d: d, len: q ? q.len + Math.hypot(u - q.u, m - q.m) : 0 }); };
    add(0, B, 1, 0, W0); if (B - w - R > 0.3) add(0, w + R, 1, 0, W0);
    for (let k = 1; k <= 7; k++) { const a = k / 7 * Math.PI / 2; add(R * (1 - Math.cos(a)), w + R * (1 - Math.sin(a)), Math.cos(a), Math.sin(a), W0 + (W1 - W0) * st01(0, 1, k / 7)); }
    [8, 11, 14, 18, 22, 26, 33, 40, 48, 56, 68, 80].forEach(function (u) { if (u > R + 1 && u <= uEnd) add(u, w, 0, 1, u <= walkEnd ? W1 : 0.6); });
    return L;
  }

  // ================================================================ 交差点1つ
  // ctx：renderer.js の _buildChunk から { side ごとの高さ h・地面の色 col・歩道の色 pav と、面をためる入れもの }
  X.build = function (ctx, x) {
    const winter = ctx.winter, V = [{}, {}, {}, {}];
    [-1, 1].forEach(function (side) {
      if (x.side && x.side !== side) return;
      const land = RT.landAt(x.c, side), walk = !!X.WALK[land], core = x.core && walk, h = ctx.h(side), col = ctx.col(side, land), pav = ctx.pav(side);
      const W0 = walk && ctx.PAV ? (core ? 6 : 3.2) : 0.6, W1 = walk && ctx.PAV ? (x.sg ? (core ? 3.8 : 2.8) : 2.0) : 0.6, walkEnd = core ? 80 : 40;
      const edge = function (s) { return RT.edgeW(s, side) + RT.SHOULDER; }, ry = function (u) { return X.roadY(x, side, u); };
      // 隣の地面と同じ、折れ線の高さ
      const hl = function (o, s) { for (let i = 0; i < GL.length - 1; i++) if (o <= GL[i + 1]) { const a = GL[i], b = GL[i + 1], ya = h(a, s), yb = h(b, s); return ya + (yb - ya) * (o - a) / (b - a); } return h(230, s); };
      const put = function (q, o) { const s = x.c + q.m; RT.pointAt(s, side * (edge(s) + q.u), o); o.y += q.y; };
      // 上を向く面にそろえて張る。q：{u, m, y, uv, c}
      const face = function (rb, a, b, c, d) {
        let ar = (b.u - a.u) * (c.m - a.m) - (c.u - a.u) * (b.m - a.m); if (Math.abs(ar) < 1e-5) ar = (c.u - a.u) * (d.m - a.m) - (d.u - a.u) * (c.m - a.m); if (Math.abs(ar) < 1e-6) return;
        const L = (ar < 0) === (side > 0) ? [a, b, c, d] : [d, c, b, a]; L.forEach(function (q, i) { put(q, V[i]); });
        if (a.c) rb.quad(V[0], V[1], V[2], V[3], L[0].uv, L[1].uv, L[2].uv, L[3].uv, L[0].c, L[1].c, L[2].c, L[3].c); else rb.quad(V[0], V[1], V[2], V[3], L[0].uv, L[1].uv, L[2].uv, L[3].uv);
      };
      const mk = function (u, m, y, uv, c) { return { u: u, m: m, y: y, uv: uv, c: c }; };
      const S = function (m) { return x.c + m; };
      const paths = {};
      [-1, 1].forEach(function (t) {
        const Bm = t < 0 ? x.c - x.b0 : x.b1 - x.c, K = paths[t] = path(x, Bm, W0, W1, X.REACH, walkEnd), yk = walk ? 0.1 : -0.12;
        // 縁石（脇道へ渡る所は低く切り下げる）
        const off = function (k, d) { return { u: k.u + k.nu * d, m: t * (k.m + k.nm * d) }; }, kY = function (k) { return (walk && x.sg && k.u > 0.4 && k.u < x.R ? 0.045 : yk) + (k.u > 0 ? ry(k.u) : 0); };
        const s0 = S(t * Bm);
        for (let i = 0; i + 1 < K.length; i++) {
          const a = K[i], b = K[i + 1], a0 = off(a, -0.05), a1 = off(a, 0.6), b0 = off(b, -0.05), b1 = off(b, 0.6), ya = kY(a), yb = kY(b), va = (s0 - t * a.len) / 1.2, vb = (s0 - t * b.len) / 1.2, cA = pav(0.3, S(a0.m)), cB = pav(0.3, S(b0.m));
          face(ctx.KRB ? ctx.kerbR : ctx.ground, mk(a0.u, a0.m, -0.012 + ry(a.u), [0, va], cA), mk(b0.u, b0.m, -0.012 + ry(b.u), [0, vb], cB), mk(b1.u, b1.m, yb, [1, vb], cB), mk(a1.u, a1.m, ya, [1, va], cA));
          if (a.d > 0.7 || b.d > 0.7) {                             // 歩道
            const a2 = off(a, a.d), b2 = off(b, b.d), yy = function (k) { return (k.d > 0.7 ? 0.1 : -0.12) + ry(k.u); }, c = function (q) { return pav(Math.min(3, Math.abs(q.u)), S(q.m)); }, uv = function (q) { return [q.u / 2.4, S(q.m) / 2.4]; };
            face(ctx.walkR, mk(a1.u, a1.m, ya, uv(a1), c(a1)), mk(b1.u, b1.m, yb, uv(b1), c(b1)), mk(b2.u, b2.m, yy(b), uv(b2), c(b2)), mk(a2.u, a2.m, yy(a), uv(a2), c(a2)));
          }
        }
        // 角の土地：歩道（縁石）の外側から、隣の地面の切り口まで
        let O = K.map(function (k) { const q = off(k, k.d); return { u: q.u, m: q.m, y: (k.d > 0.7 ? 0.1 : -0.12) + ry(k.u) }; });
        const U0 = O[0].u, flat = O.filter(function (q) { return q.u <= U0 + 0.02; }), last = flat[flat.length - 1];
        // 歩道の外側の線が本線と平行に進む所（中心街の広い歩道の角）は、すき間を舗装でうめる
        for (let i = 0; i + 1 < flat.length; i++) { const a = flat[i], b = flat[i + 1]; if (Math.min(a.u, b.u) > U0 - 0.01) continue; const q = function (u, m, y) { return mk(u, m, y, [u / 2.4, S(m) / 2.4], pav(2, S(m))); }; face(ctx.PAV ? ctx.walkR : ctx.ground, q(a.u, a.m, a.y), q(b.u, b.m, b.y), q(U0, b.m, b.y), q(U0, a.m, a.y)); }
        O = [{ u: U0, m: last.m, y: last.y }].concat(O.filter(function (q) { return q.u > U0 + 0.02; }));
        GL.forEach(function (g) { if (g <= U0 + 0.05 || g > X.REACH) return; for (let i = 0; i + 1 < O.length; i++) if (g > O[i].u + 0.05 && g < O[i + 1].u - 0.05) { const f = (g - O[i].u) / (O[i + 1].u - O[i].u); O.splice(i + 1, 0, { u: g, m: O[i].m + (O[i + 1].m - O[i].m) * f, y: O[i].y + (O[i + 1].y - O[i].y) * f }); break; } });
        for (let i = 0; i + 1 < O.length; i++) {
          const a = O[i], b = O[i + 1], um = (a.u + b.u) / 2, mB = t * Bm, sB = S(mB);
          const urb = ctx.URB && walk && !(winter && !core) && (core ? um > 5.9 : (um < (land === 'town' ? 18 : 40) && (land === 'town' || land === 'strip' || land === 'industrial'))), tile = core && !urb && ctx.PAV, rb = urb ? ctx.urbR : (tile ? ctx.walkR : ctx.ground), k = core ? 1 : (land === 'town' ? 0.92 : 0.62);
          const c = function (u, m) { if (!urb && !tile) return col(u, S(m)); const q = pav(u, S(m)); return winter || tile ? q : [q[0] * k, q[1] * k, q[2] * k]; }, uv = function (u, m) { const z = urb ? 12 : (tile ? 2.4 : 6); return [u / z, S(m) / z]; };
          face(rb, mk(a.u, a.m, a.y, uv(a.u, a.m), c(a.u, a.m)), mk(b.u, b.m, b.y, uv(b.u, b.m), c(b.u, b.m)), mk(b.u, mB, hl(b.u, sB), uv(b.u, mB), c(b.u, mB)), mk(a.u, mB, hl(a.u, sB), uv(a.u, mB), c(a.u, mB)));
        }
        if (winter) corner(ctx, x, side, t, K, off, face, mk, S, ry, walk);
      });
      // 路面（中心で2枚に分ける）
      const A = paths[-1].filter(function (k, i) { return k.u > 0 || i === 1 || paths[-1].length < 10; }), B = paths[1].filter(function (k, i) { return k.u > 0 || i === 1 || paths[1].length < 10; });
      const n = Math.min(A.length, B.length);
      for (let i = 0; i + 1 < n; i++) {
        const u0 = A[i].u, u1 = A[i + 1].u, y0 = ry(u0) - 0.002, y1 = ry(u1) - 0.002;
        [[-A[i].m, 0, -A[i + 1].m, 0], [0, B[i].m, 0, B[i + 1].m]].forEach(function (q) { face(ctx.road, mk(u0, q[0], y0, [q[0] / 4, u0 / 8]), mk(u0, q[1], y0, [q[1] / 4, u0 / 8]), mk(u1, q[3], y1, [q[3] / 4, u1 / 8]), mk(u1, q[2], y1, [q[2] / 4, u1 / 8])); });
      }
      // 奥へ続く道（地面の上に敷く）
      const far = Math.min(core ? 163 : 190, (RT.freeLat ? RT.freeLat(x.c, side) : 1e9) - edge(x.c) - 6);
      for (let u = X.REACH; u < far; u += 14) { const v = Math.min(far, u + 14), y0 = hl(u, x.c) + 0.09, y1 = hl(v, x.c) + 0.09; if (u === X.REACH) face(ctx.road, mk(u, -x.w, ry(u), [-x.w / 4, u / 8]), mk(u, x.w, ry(u), [x.w / 4, u / 8]), mk(u + 0.5, x.w, y0, [x.w / 4, u / 8]), mk(u + 0.5, -x.w, y0, [-x.w / 4, u / 8])); face(ctx.road, mk(u, -x.w, y0, [-x.w / 4, u / 8]), mk(u, x.w, y0, [x.w / 4, u / 8]), mk(v, x.w, y1, [x.w / 4, v / 8]), mk(v, -x.w, y1, [-x.w / 4, v / 8])); }
      // 路面の線
      const paint = function (u0, u1, m0, m1, rb) { const nn = Math.max(1, Math.ceil((u1 - u0) / 7)); for (let i = 0; i < nn; i++) { const a = u0 + (u1 - u0) * i / nn, b = u0 + (u1 - u0) * (i + 1) / nn, y0 = ry(a) + 0.016, y1 = ry(b) + 0.016; face(rb || ctx.wht, mk(a, m0, y0), mk(a, m1, y0), mk(b, m1, y1), mk(b, m0, y1)); } };
      const q = -side;                                           // 脇道から来る車の車線（左側通行）：左の道は s の大きい側、右の道は小さい側
      if (x.sg) {
        const z0 = walk ? 1.3 : 1.1, z1 = z0 + (core ? 4 : 3), hw = x.w + x.R * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - z0 / x.R, 2)))) - 0.35;
        for (let m = -hw + 0.1; m < hw - 0.3; m += 0.95) paint(z0, z1, m, m + 0.47);
        paint(z1 + 1.3, z1 + 1.75, q > 0 ? 0.12 : -x.w + 0.35, q > 0 ? x.w - 0.35 : -0.12);
        paint(z1 + 1.8, 26, -0.07, 0.07); for (let u = 30; u < 78; u += 10) paint(u, u + 5, -0.07, 0.07);
      } else {
        paint(x.R - 1.6, x.R - 1.15, q > 0 ? 0.10 : -x.w + 0.25, q > 0 ? x.w - 0.25 : -0.10); ctx.stop.push({ x: x, side: side, q: q });
        if (walk) for (let u = x.R; u < 60; u += 8) paint(u, u + 4, -0.06, 0.06);
      }
      [-1, 1].forEach(function (t) { paint(x.R + 0.6, 79, t * (x.w - 0.32) - 0.06, t * (x.w - 0.32) + 0.06); });
    });
  };

  // ================================================================ 右左折で曲がる交差点：まっすぐ続く道と、向かいの道
  X.turnJunction = function (ctx, j) {
    const winter = ctx.winter, V = [{}, {}, {}, {}], rnd = function (n) { return hash(n * 0.77 + j.c); }, land = RT.landAt(j.c, j.o), col = ctx.col(j.o, land);
    // いちばん近い道路の位置（s）から、路面と地面の高さを決める。地面は renderer と同じ折れ線
    const memo = {}, p0 = {}, hN = ctx.h(j.o), node = function (o, s) { const y = hN(o, s); return o > 18 ? y : Math.min(y, o < 0.01 ? -0.03 : -0.11); };
    const near = function (f, r) {
      const k = Math.round(f * 4) + ':' + Math.round(r * 4); if (memo[k]) return memo[k]; const x = j.x + j.f.x * f + j.r.x * r, z = j.z + j.f.z * f + j.r.z * r; let best = null;
      for (let s = j.t.start; s <= j.t.end + 0.01; s += 1) { RT.pointAt(s, 0, p0); const d = Math.abs((x - p0.x) * Math.sin(p0.h) - (z - p0.z) * Math.cos(p0.h)), l = ((x - p0.x) * Math.cos(p0.h) + (z - p0.z) * Math.sin(p0.h)) * j.o; if (l > -8 && (!best || d < best.d)) best = { d: d, s: s, l: l, y: p0.y }; }
      if (!best) best = { d: 0, s: j.c, l: 0, y: j.y }; const o = Math.max(0, best.l - j.w0); let g = node(230, best.s); for (let i = 0; i < GL.length - 1; i++) if (o <= GL[i + 1]) { const y0 = node(GL[i], best.s), y1 = node(GL[i + 1], best.s); g = y0 + (y1 - y0) * (o - GL[i]) / (GL[i + 1] - GL[i]); break; }
      best.o = o; best.g = best.y + g; return (memo[k] = best);
    };
    const ground = function (f, r) { return near(f, r).g; };
    const yAt = function (f, r) { const q = near(f, r), t = st01(5, 26, q.o), y = (q.y - 0.014) * (1 - t) + (q.g + 0.11) * t; return q.o > 1 ? Math.max(y, q.g + 0.05) : y; };
    const put = function (q, o) { o.x = j.x + j.f.x * q.f + j.r.x * q.r; o.z = j.z + j.f.z * q.f + j.r.z * q.r; o.y = q.y; };
    const face = function (rb, a, b, c, d) { let ar = (b.r - a.r) * (c.f - a.f) - (c.r - a.r) * (b.f - a.f); if (Math.abs(ar) < 1e-5) ar = (c.r - a.r) * (d.f - a.f) - (d.r - a.r) * (c.f - a.f); if (Math.abs(ar) < 1e-6) return; const L = (ar > 0) === (j.o > 0) ? [d, c, b, a] : [a, b, c, d]; L.forEach(function (q, i) { put(q, V[i]); }); if (a.c) rb.quad(V[0], V[1], V[2], V[3], L[0].uv, L[1].uv, L[2].uv, L[3].uv, L[0].c, L[1].c, L[2].c, L[3].c); else rb.quad(V[0], V[1], V[2], V[3], L[0].uv, L[1].uv, L[2].uv, L[3].uv); };
    const pt = function (f, r, y, uv, c) { return { f: f, r: r, y: y == null ? yAt(f, r) : y, uv: uv || [r / 4, f / 8], c: c }; };
    // 路面：交差点のまん中（曲がる道の下に敷く）と、まっすぐの道、向かいの道
    const R = j.R, W = j.w0, C = j.cw;
    const leg = function (n0, n1, w0, w1, turn) { for (let u = n0; u < n1; u += 3.5) { const v = Math.min(n1, u + 3.5); [[w0, 0], [0, w1]].forEach(function (q) { const g = turn ? function (a, b) { return pt(b, a); } : function (a, b) { return pt(a, b); }; const m = [g(u, q[0]), g(u, q[1]), g(v, q[1]), g(v, q[0])]; m.forEach(function (o, i) { const a = i < 2 ? u : v, b = i === 0 || i === 3 ? q[0] : q[1]; o.uv = [b / 4, a / 8]; }); face(ctx.road, m[0], m[1], m[2], m[3]); }); } };
    leg(j.w1 + R, j.len, -W, W, false); if (j.cross) leg(W + R, j.cross, -C, C, true);
    // 縁石の線：角は丸く。n＝外（地面）向き
    const paths = [], arc = function (cf, cr, a0, a1) { const L = []; for (let i = 0; i <= 7; i++) { const a = a0 + (a1 - a0) * i / 7; L.push({ f: cf + Math.sin(a) * R, r: cr + Math.cos(a) * R, nf: -Math.sin(a), nr: -Math.cos(a) }); } return L; }, line = function (f0, r0, f1, r1, nf, nr) { const L = [], n = Math.max(1, Math.ceil(Math.hypot(f1 - f0, r1 - r0) / 6)); for (let i = 0; i <= n; i++) L.push({ f: f0 + (f1 - f0) * i / n, r: r0 + (r1 - r0) * i / n, nf: nf, nr: nr }); return L; };
    if (j.cross) { paths.push(line(-j.a, W, -C - R - 0.5, W, 0, 1).concat(arc(-C - R, W + R, Math.PI, Math.PI / 2).map(function (q) { return q; }), line(-C, W + R + 0.5, -C, j.cross, -1, 0))); paths.push(line(C, j.cross, C, W + R + 0.5, 1, 0).concat(arc(C + R, W + R, -Math.PI / 2, -Math.PI), line(C + R + 0.5, W, j.len, W, 0, 1))); }
    else paths.push(line(-j.a, W, j.len, W, 0, 1));
    paths.push(line(j.len, -W, j.w1 + R + 0.5, -W, 0, -1).concat(arc(j.w1 + R, -W - R, 0, -Math.PI / 2), line(j.w1, -W - R - 0.5, j.w1, -j.b, 1, 0)));
    // まん中：縁石の線と、曲がる道の中心線で囲んだ形
    { const O = []; const add = function (f, r) { const q = O[O.length - 1]; if (!q || Math.hypot(q.f - f, q.r - r) > 0.15) O.push({ f: f, r: r }); };
      if (j.cross) { paths[0].forEach(function (q) { if (q.r <= W + R + 0.01) add(q.f, q.r); }); add(-C, W + R); add(C, W + R); paths[1].forEach(function (q) { if (q.r <= W + R + 0.01 && q.f <= j.w1 + R + 0.01) add(q.f, q.r); }); add(j.w1 + R, W); } else { for (let f = -j.a; f < j.w1 + R; f += 4) add(f, W); add(j.w1 + R, W); }
      add(j.w1 + R, 0); add(j.w1 + R, -W); paths[paths.length - 1].forEach(function (q) { if (q.f <= j.w1 + R + 0.01) add(q.f, q.r); }); add(j.w1, -j.b);
      for (let s = j.t.end; s >= j.t.start; s -= 3) { RT.pointAt(s, 0, p0); const dx = p0.x - j.x, dz = p0.z - j.z; add(dx * j.f.x + dz * j.f.z, dx * j.r.x + dz * j.r.z); }
      const T = THREE.ShapeUtils.triangulateShape(O.map(function (q) { return new THREE.Vector2(q.r, q.f); }), []); T.forEach(function (t) { const q = t.map(function (i) { return pt(O[i].f, O[i].r); }); face(ctx.road, q[0], q[1], q[2], q[2]); }); }
    const pav = ctx.pav(j.o), white = [1, 1, 1];
    paths.forEach(function (K, pi) {
      let len = 0; for (let i = 0; i + 1 < K.length; i++) {
        const a = K[i], b = K[i + 1], d = Math.hypot(b.f - a.f, b.r - a.r); if (d < 0.05) continue; const off = function (k, q, y, uv, c) { return pt(k.f + k.nf * q, k.r + k.nr * q, y, uv, c); }, cA = pav(0.3, j.c + a.f), cB = pav(0.3, j.c + b.f), ya = yAt(a.f, a.r), yb = yAt(b.f, b.r), ga = Math.min(ya - 0.02, ground(a.f + a.nf * 1.2, a.r + a.nr * 1.2) + 0.01), gb = Math.min(yb - 0.02, ground(b.f + b.nf * 1.2, b.r + b.nr * 1.2) + 0.01), ka = ya - 0.05, kb = yb - 0.05;
        face(ctx.KRB ? ctx.kerbR : ctx.ground, off(a, -0.05, ya - 0.002, [0, len / 1.2], cA), off(b, -0.05, yb - 0.002, [0, (len + d) / 1.2], cB), off(b, 0.6, kb, [1, (len + d) / 1.2], cB), off(a, 0.6, ka, [1, len / 1.2], cA));
        const c = col(5, j.c); face(ctx.ground, off(a, 0.6, ka, [0.1, len / 6], c), off(b, 0.6, kb, [0.1, (len + d) / 6], c), off(b, 2.4, gb - 0.02, [0.4, (len + d) / 6], c), off(a, 2.4, ga - 0.02, [0.4, len / 6], c));      // 盛土のすそ
        if (winter) { const hh = function (k, i2) { const e = Math.min(1, i2 / 2, (K.length - 1 - i2) / 2), near = Math.min(Math.abs(k.f), Math.abs(k.r)) < 14 && Math.max(Math.abs(k.f), Math.abs(k.r)) < 14; return Math.max(0, e) * (near ? 0.28 : 0.62) * (0.7 + 0.7 * n1((k.f + k.r) / 7 + pi * 3.3 + j.c)); }, ha = hh(a, i), hb = hh(b, i + 1); for (let q = 0; q + 1 < SEC.length; q++) { const z0 = SEC[q], z1 = SEC[q + 1], v = function (k, h, z, y0, y1, e) { const dd = z[0] * 0.95, n = rnd(k.f * 3.1 + k.r * 1.7 + e); return off(k, dd, y0 + (y1 - y0) * Math.max(0, Math.min(1, dd / 2.4)) + h * z[1] * (0.9 + 0.2 * n) - (z[1] ? 0 : 0.03), [dd / 6, (k.f + k.r) / 6], snowCol(z[2], n, ctx.sunset)); }; if (ha > 0.02 || hb > 0.02) face(ctx.ground, v(a, ha, z0, ya, ga, q), v(b, hb, z0, yb, gb, q), v(b, hb, z1, yb, gb, q + 1), v(a, ha, z1, ya, ga, q + 1)); } }
        len += d;
      }
    }); void white;
    // 線：まっすぐの道の中央線・外側線・停止線、曲がる道の案内の破線
    const paint = function (f0, f1, r0, r1) { const nn = Math.max(1, Math.ceil(Math.max(f1 - f0, r1 - r0) / 7)), al = f1 - f0 > r1 - r0; for (let i = 0; i < nn; i++) { const a = al ? f0 + (f1 - f0) * i / nn : f0, b = al ? f0 + (f1 - f0) * (i + 1) / nn : f1, c = al ? r0 : r0 + (r1 - r0) * i / nn, d = al ? r1 : r0 + (r1 - r0) * (i + 1) / nn, y = function (f, r) { return yAt(f, r) + 0.02; }; face(ctx.wht, pt(a, c, y(a, c)), pt(a, d, y(a, d)), pt(b, d, y(b, d)), pt(b, c, y(b, c))); } };
    const F0 = j.w1 + 2.2; paint(F0, F0 + 0.45, j.o > 0 ? 0.1 : -W + 0.5, j.o > 0 ? W - 0.5 : -0.1); for (let f = F0 + 3; f < j.len - 5; f += 10) paint(f, f + 5, -0.075, 0.075); [-1, 1].forEach(function (k) { paint(j.w1 + R + 1, j.len, k * (W - 0.5) - 0.07, k * (W - 0.5) + 0.07); });
    if (j.cross) { const R0 = W + 2.0; paint(j.o > 0 ? -C + 0.3 : 0.1, j.o > 0 ? -0.1 : C - 0.3, R0, R0 + 0.45); for (let r = R0 + 3; r < j.cross - 4; r += 10) paint(-0.07, 0.07, r, r + 5); [-1, 1].forEach(function (k) { paint(k * (C - 0.3) - 0.06, k * (C - 0.3) + 0.06, W + R + 1, j.cross); }); }
    for (let q = j.t.start - 5; q < j.t.end + 3; q += 2.4) { const e = q + 1.2; RT.pointAt(q, -0.07, V[0]); RT.pointAt(e, -0.07, V[1]); RT.pointAt(e, 0.07, V[2]); RT.pointAt(q, 0.07, V[3]); V.forEach(function (o) { o.y += 0.016; }); ctx.wht.quad(V[0], V[1], V[2], V[3]); }      // 曲がる道の中央線は、交差点の中では短い破線
    ctx.legs.push({ j: j, F0: F0, y: yAt });
  };

  // ================================================================ 冬：除雪の雪の壁
  // 断面 [道路の端からの距離, 高さの割合, よごれ]
  const SEC = [[-0.30, 0, 1], [0.04, 0.58, 0.75], [0.34, 0.92, 0.30], [0.86, 1.0, 0.05], [1.46, 0.84, 0], [2.10, 0.40, 0], [2.70, 0, 0]];
  function snowAt(s, side) {
    if (s < -1900 || s > RT.TOTAL - 44 || RT.riverClear(s) || RT.riverAt(s) > 0) return 0;
    let k = 1; const cut = function (d, r) { k *= st01(0, r, d); };       // d：あける所の端からの距離
    for (const t of RT.TUNNELS) if (s > t.start - 14 && s < t.end + 14) { if (s > t.start - 7 && s < t.end + 7) return 0; cut(s < t.start ? t.start - 7 - s : s - t.end - 7, 7); }
    if (RT.inShed && RT.inShed(s, 3)) return 0;
    for (const t of RT.TURNS) if (s > t.start - 24 && s < t.end + 24) { if (s > t.start - 15 && s < t.end + 15) return 0; cut(s < t.start ? t.start - 15 - s : s - t.end - 15, 9); }
    if (side < 0) for (const st of RT.STATIONS) { const d = Math.abs(s - st.s); if (d < 92) return 0; if (d < 104) cut(d - 92, 12); }
    if (R13.bus) for (const b of R13.bus.STOPS) if (b.side === side) { const d = Math.max(b.s - 13 - s, s - b.s - 13); if (d < 0) return 0; if (d < 5) cut(d, 5); }
    const c = Math.max(0, Math.min(RT.TOTAL - 1, s)), land = RT.landAt(c, side);
    if (land === 'sea') return 0.26 * k * n1(s / 13 + 5);
    if (s < 2200) return k * (0.10 + 0.42 * Math.pow(n1(s / 7 + side * 31), 1.6)) * st01(0.24, 0.5, n1(s / 26 + side * 7));      // 中心街は消雪と排雪でまばら
    if (s > 11900 && s < 20300) return k * (side > 0 ? 1.15 + 0.75 * n1(s / 41 + 3) + 0.22 * n1(s / 6.3) : 0.72 + 0.38 * n1(s / 33 + 9) + 0.16 * n1(s / 5.7));       // 月山道路は雪の壁
    return k * (0.40 + 0.42 * n1(s / 10.7 + side * 17) + 0.18 * n1(s / 3.9 + side * 5));
  }
  function width(s, side) { const land = RT.landAt(Math.max(0, Math.min(RT.TOTAL - 1, s)), side); if (s > 11900 && s < 20300) return side > 0 ? (RT.wallAt(s) > 0 ? 0.62 : 1.35) : 1.05; return X.WALK[land] ? 0.56 : 1; }
  const WHITE = [0.95, 0.96, 0.985], DIRT = [0.56, 0.56, 0.58];
  function snowCol(d, n, sun) { const k = d * (0.45 + 0.65 * n); let c = [WHITE[0] + (DIRT[0] - WHITE[0]) * k, WHITE[1] + (DIRT[1] - WHITE[1]) * k, WHITE[2] + (DIRT[2] - WHITE[2]) * k]; if (sun) c = [c[0] * 1.03, c[1] * 0.92, c[2] * 0.86]; return linC(c); }
  // 角を回って脇道へ続く雪の壁
  function corner(ctx, x, side, t, K, off, face, mk, S, ry, walk) {
    const sg = !!x.sg, hOf = function (k, i) {
      if (k.u <= 0) return snowAt(S(t * k.m), side) * st01(0.6, 3.4, k.m - x.w - x.R);
      if (k.u < x.R + 0.5) return sg ? 0 : 0.20 + 0.16 * hash(i + x.c);
      return (x.core ? 0.30 : 0.46) * (0.75 + 0.7 * n1(k.u / 7 + x.c * 0.31 + t)) * (sg ? st01(x.R + 1.5, x.R + 6, k.u) : 1) * (1 - 0.8 * st01(0.35, 0.8, ry(k.u)));
    }, base = function (d, k) { return (d <= 0 ? -0.01 : (walk ? Math.min(0.1, d * 0.18) : Math.max(-0.12, -d * 0.2))) + ry(k.u); };
    const L = []; K.forEach(function (k, i) { L.push(k); const b = K[i + 1]; if (b && b.u - k.u > 5.5 && k.nm === 1) L.push({ u: (k.u + b.u) / 2, m: k.m, nu: 0, nm: 1, d: k.d, len: 0 }); });
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1], ha = hOf(a, i), hb = hOf(b, i + 1); if (ha < 0.03 && hb < 0.03) continue; const w = walk ? 0.56 : 0.85;
      for (let j = 0; j + 1 < SEC.length; j++) {
        const p = SEC[j], q = SEC[j + 1], v = function (k, h, z, e) { const d = z[0] * w * (z[0] > 0 ? 0.9 + 0.2 * hash(k.u * 3.1 + e + x.c) : 1), o = off(k, d), n = hash(k.u * 7.7 + k.m * 3.3 + e * 1.9); return mk(o.u, o.m, base(d, k) + h * z[1] * (0.9 + 0.2 * n) - (z[1] ? 0 : 0.02), [d / 6, (k.u + k.m) / 6], snowCol(z[2], n, ctx.sunset)); };
        face(ctx.ground, v(a, ha, p, j), v(b, hb, p, j), v(b, hb, q, j + 1), v(a, ha, q, j + 1));
      }
    }
  }
  // 本線の両わき
  X.banks = function (ctx, s0, s1) {
    const V = [{}, {}, {}, {}], STEP = ctx.light ? 4 : 2;
    [-1, 1].forEach(function (side) {
      const h = ctx.h(side), prof = function (s) {
        const H = snowAt(s, side); if (H < 0.03) return null; const w = width(s, side), e = (side < 0 ? RT.edgeW(s, -1) + R13.sim.serviceDepth(s) * 4.8 : RT.edgeW(s, 1)) + RT.SHOULDER + (ctx.guardOn && (ctx.guardOn(s, side) || ctx.guardOn(s - 2, side) || ctx.guardOn(s + 2, side)) ? 0.62 : 0), L = [];      // ガードレールの外側に積む
        const hl = function (o) { if (o <= 0) return -0.01; if (o <= 0.6) return h(0.6, s) * o / 0.6; if (o <= 3.2) return h(0.6, s) + (h(3.2, s) - h(0.6, s)) * (o - 0.6) / 2.6; return h(3.2, s) + (h(6, s) - h(3.2, s)) * Math.min(1, (o - 3.2) / 2.8); };
        SEC.forEach(function (z, j) { const n = hash(s * 0.73 + j * 5.1 + side), d = z[0] * w * (z[0] > 0 ? 0.88 + 0.24 * hash(s * 1.31 + j * 2.7 + side) : 1), o = {}; RT.pointAt(s, side * (e + d), o); o.y += hl(d) + H * z[1] * (0.9 + 0.2 * n) - (z[1] ? 0 : 0.03); o.uv = [d / 6, s / 6]; o.c = snowCol(z[2], n, ctx.sunset); L.push(o); });
        return L;
      };
      let A = null, sa = 0;
      for (let s = s0; s <= s1 + 0.01; s += STEP) {
        const cut = X.band(Math.min(s, s1 - 0.5), side) || X.band(s - STEP + 0.5, side), B = cut ? null : prof(s);
        if (A && B) for (let j = 0; j + 1 < SEC.length; j++) { const a = A[j], b = B[j], c = B[j + 1], d = A[j + 1], L = side > 0 ? [a, b, c, d] : [d, c, b, a]; ctx.ground.quad(L[0], L[1], L[2], L[3], L[0].uv, L[1].uv, L[2].uv, L[3].uv, L[0].c, L[1].c, L[2].c, L[3].c); }
        // 帯の終わりでは、次の刻みから始める
        A = cut ? (X.band(s + 0.5, side) ? null : prof(s)) : B; sa = s;
      } void sa; void V;
    });
  };
  X.snowAt = snowAt;

  // ================================================================ 1枚にまとめた絵（交差点名の板・止まれ・鏡・踏切の標識）
  const PLATE = {}, ATW = 1024, ATH = 1024; let AT = null;
  function atlas() {
    if (AT) return AT; const c = canvas(ATW, ATH), g = c.getContext('2d'); g.clearRect(0, 0, ATW, ATH);
    const reg = function (id, x, y, w, h) { PLATE[id] = [x / ATW, 1 - (y + h) / ATH, w / ATW, h / ATH]; };
    // 交差点名：白地に紺の字、下にローマ字
    Object.keys(X.NAMES).forEach(function (k, i) {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 76, nm = X.NAMES[k]; reg('n' + k, x + 2, y + 2, 252, 72);
      g.fillStyle = '#f7f9fb'; g.fillRect(x + 2, y + 2, 252, 72); g.strokeStyle = '#1c3f86'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, 244, 64);
      g.fillStyle = '#16346f'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 42; do { g.font = '700 ' + f + 'px ' + JP; f -= 2; } while (g.measureText(nm[0]).width > 226 && f > 20); g.save(); if (nm[0].length === 2) { g.fillText(nm[0][0], x + 88, y + 31); g.fillText(nm[0][1], x + 168, y + 31); } else g.fillText(nm[0], x + 128, y + 31); g.restore();
      g.font = '600 17px "Helvetica Neue",Arial,sans-serif'; g.fillText(nm[1], x + 128, y + 59);
    });
    const Y0 = 388;
    // 路面の「止まれ」（来る車から読める向き。縦に長い）
    reg('tomare', 0, Y0, 150, 420); g.fillStyle = '#f2f2ee'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['止', 'ま', 'れ'].forEach(function (t, i) { g.save(); g.translate(75, Y0 + 70 + i * 140); g.scale(1, 1.02); g.font = '900 134px ' + JP; g.fillText(t, 0, 4); g.restore(); });
    // 一時停止の標識（逆三角形）
    reg('stop', 156, Y0, 180, 160); g.save(); g.translate(246, Y0 + 6); const tri = function (k, col) { g.fillStyle = col; g.beginPath(); g.moveTo(-84 * k, 74 - 74 * k); g.lineTo(84 * k, 74 - 74 * k); g.lineTo(0, 74 + 74 * k); g.closePath(); g.fill(); }; tri(1, '#f6f6f4'); g.translate(0, -3); tri(0.86, '#c81d25'); g.fillStyle = '#fff'; g.font = '800 34px ' + JP; g.fillText('止まれ', 0, 34); g.restore();
    // カーブミラーの鏡
    reg('mirror', 344, Y0, 160, 160); { const cx = 424, cy = Y0 + 80; g.fillStyle = '#e8641c'; g.beginPath(); g.arc(cx, cy, 78, 0, 6.3); g.fill(); g.save(); g.beginPath(); g.arc(cx, cy, 66, 0, 6.3); g.clip(); const q = g.createLinearGradient(0, cy - 66, 0, cy + 66); q.addColorStop(0, '#9fc3de'); q.addColorStop(0.46, '#e4eef4'); q.addColorStop(0.5, '#6d7f62'); q.addColorStop(0.62, '#55604e'); q.addColorStop(1, '#3f4347'); g.fillStyle = q; g.fillRect(cx - 70, cy - 70, 140, 140); g.fillStyle = '#5a5f64'; g.beginPath(); g.moveTo(cx - 8, cy + 4); g.lineTo(cx + 12, cy + 4); g.lineTo(cx + 62, cy + 70); g.lineTo(cx - 40, cy + 70); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 2, cy + 6); g.lineTo(cx + 8, cy + 66); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(cx - 26, cy - 30, 20, 10, -0.6, 0, 6.3); g.fill(); g.restore(); }
    // 歩車分離式
    reg('bunri', 512, Y0, 44, 200); g.fillStyle = '#f7f9fb'; g.fillRect(512, Y0, 44, 200); g.strokeStyle = '#1c3f86'; g.lineWidth = 2; g.strokeRect(515, Y0 + 3, 38, 194); g.fillStyle = '#16346f'; g.font = '700 31px ' + JP; ['歩', '車', '分', '離', '式'].forEach(function (t, i) { g.fillText(t, 534, Y0 + 24 + i * 38); });
    // 「踏切注意」の札
    reg('fumikiri', 564, Y0, 200, 56); g.fillStyle = '#f3c61e'; g.fillRect(564, Y0, 200, 56); g.fillStyle = '#16181a'; g.font = '900 36px ' + JP; g.fillText('踏切注意', 664, Y0 + 30);
    // 押ボタンの箱
    reg('button', 564, Y0 + 64, 60, 96); g.fillStyle = '#f2b81c'; g.fillRect(564, Y0 + 64, 60, 96); g.fillStyle = '#fff'; g.fillRect(570, Y0 + 70, 48, 26); g.fillStyle = '#1c1c1c'; g.font = '800 13px ' + JP; g.fillText('おして', 594, Y0 + 83); g.fillStyle = '#c81d25'; g.beginPath(); g.arc(594, Y0 + 124, 15, 0, 6.3); g.fill();
    // 路線番号（青いおにぎり）は標識側で描くので、ここは方向の青い丸だけ
    const t = tex(c); t.generateMipmaps = true; AT = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true }); return AT;
  }
  const _v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // 絵の札：中心 c、右向き r、上向き u（どちらも単位ベクトル）、幅 w、高さ h
  function card(mg, id, c, r, u, w, h, tone) {
    const R = PLATE[id]; if (!R) return; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k, i) { _v[i].set(c.x + r.x * k[0] * w / 2 + u.x * k[1] * h / 2, c.y + r.y * k[0] * w / 2 + u.y * k[1] * h / 2, c.z + r.z * k[0] * w / 2 + u.z * k[1] * h / 2); });
    mg.quad(_v[0], _v[1], _v[2], _v[3], [[R[0], R[1]], [R[0] + R[2], R[1]], [R[0] + R[2], R[1] + R[3]], [R[0], R[1] + R[3]]], tone || 0xffffff);
  }
  const UP = { x: 0, y: 1, z: 0 };

  // ================================================================ 信号機：雪国の縦型
  let GE = null;
  function geo() {
    if (GE) return GE; const cyl = function (a, b, h, n) { const g = new THREE.CylinderGeometry(a, b, h, n, 1); g.translate(0, h / 2, 0); return g; }, bar = function (n) { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, n, 1); g.rotateZ(-Math.PI / 2); g.translate(0.5, 0, 0); return g; };
    const cap = function () { const sh = new THREE.Shape(), w = 0.235, h = 0.48; sh.moveTo(-w, -h); sh.absarc(0, -h, w, Math.PI, Math.PI * 2, false); sh.lineTo(w, h); sh.absarc(0, h, w, 0, Math.PI, false); sh.lineTo(-w, -h); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.17, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -0.17); return g; };
    const hood = new THREE.CylinderGeometry(0.205, 0.215, 0.24, 9, 1, true, Math.PI * 0.5 - 0.25, Math.PI + 0.5); hood.rotateX(Math.PI / 2); hood.translate(0, 0, 0.12);
    GE = { pole: cyl(0.10, 0.145, 1, 8), bar: bar(6), box: new THREE.BoxGeometry(1, 1, 1), cap: cap(), hood: hood, cone: new THREE.ConeGeometry(0.09, 0.42, 6), shade: new THREE.CylinderGeometry(0.14, 0.30, 0.46, 6), disc: new THREE.CircleGeometry(0.185, 14), ring: new THREE.RingGeometry(0.185, 0.2, 14) };
    return GE;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function M4(x, y, z, yaw, sx, sy, sz, pitch, roll) { _e.set(pitch || 0, yaw || 0, roll || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx || 1, sy || 1, sz || 1); return _m.clone().compose(_p, _q, _s); }
  // 色だけで光る面（ブルームが乗るように、1 より明るくする）
  let GLOW = null; function glowMat() { return GLOW || (GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.FrontSide })); }
  const COL = { g: [0.0, 0.95, 0.50], y: [1.55, 0.62, 0.0], r: [1.75, 0.015, 0.01], pr: [1.5, 0.02, 0.01], pg: [0.0, 0.85, 0.42] };
  function Glow() { this.p = []; this.c = []; }
  Glow.prototype.tri = function (a, b, c, k) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.c.push(k[0], k[1], k[2]); };
  Glow.prototype.mesh = function () { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, glowMat()); };
  // 面の向き n（水平の単位ベクトル）の、右 x・上 y の座標を世界へ
  function onFace(o, n, x, y, d) { const rx = n.z, rz = -n.x; return [o.x + rx * x + n.x * d, o.y + y, o.z + rz * x + n.z * d]; }
  function lampDisc(G2, o, n, y, k, r) { const N = 14, c = onFace(o, n, 0, y, 0.02), hot = [k[0] * 1.3, k[1] * 1.3 + 0.02, k[2] * 1.3 + 0.01]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; G2.tri(c, onFace(o, n, Math.cos(a) * r, y + Math.sin(a) * r, 0.02), onFace(o, n, Math.cos(b) * r, y + Math.sin(b) * r, 0.02), i % 2 ? k : hot); } }
  function poly(G2, o, n, L, k) { for (let i = 1; i + 1 < L.length; i++) G2.tri(onFace(o, n, L[0][0], L[0][1], 0.02), onFace(o, n, L[i][0], L[i][1], 0.02), onFace(o, n, L[i + 1][0], L[i + 1][1], 0.02), k); }
  const HEADSHAPE = [[-0.032, 0.088], [0.032, 0.088], [0.032, 0.145], [-0.032, 0.145]];
  function man(G2, o, n, y, walk, k) {
    const at = function (L) { return L.map(function (q) { return [q[0] * 1.12, y + q[1] * 1.12]; }); }; poly(G2, o, n, at(HEADSHAPE), k);
    if (!walk) { poly(G2, o, n, at([[-0.052, -0.03], [0.052, -0.03], [0.052, 0.076], [-0.052, 0.076]]), k); poly(G2, o, n, at([[-0.046, -0.145], [-0.008, -0.145], [-0.008, -0.03], [-0.046, -0.03]]), k); poly(G2, o, n, at([[0.008, -0.145], [0.046, -0.145], [0.046, -0.03], [0.008, -0.03]]), k); }
    else { poly(G2, o, n, at([[-0.036, -0.03], [0.036, -0.03], [0.030, 0.076], [-0.030, 0.076]]), k); poly(G2, o, n, at([[-0.105, -0.145], [-0.062, -0.145], [0.0, -0.03], [-0.036, -0.03]]), k); poly(G2, o, n, at([[0.062, -0.145], [0.105, -0.145], [0.036, -0.03], [0.0, -0.03]]), k); poly(G2, o, n, at([[0.03, 0.03], [0.10, -0.02], [0.112, 0.004], [0.03, 0.068]]), k); }
  }

  // 柱と灯器を組む。戻り値は、状態ごとの光の面
  function signals(self, group, sg) {
    const LS = R13.landscape, M = self.mats; if (!LS || !LS.Merger || !M.cityFurn) return false;
    const HK = 1.22, G3 = geo(), mg = new LS.Merger(), pl = new LS.Merger(), turn = !!sg.turn, core = sg.s < 2200, x = X.SIG.find(function (q) { return q.sg === sg; }), hw = RT.halfWidth(sg.s), hwR = RT.halfWidthR(sg.s), E = RT.SHOULDER + 0.6;
    const C0 = core ? 0x3b332e : 0x9ba2a7, C1 = core ? 0x2c2623 : 0x8a9196, BOX = 0x24282b, LED = 0x10181a, own = [], cross = [], pedA = [], pedB = []; atlas();
    const base = function (s, lat) { const p = RT.pointAt(s, lat, {}); p.y += 0.02; return p; };
    const vec = function (h, a, b) { return { x: Math.cos(h) * a + Math.sin(h) * b, z: Math.sin(h) * a - Math.cos(h) * b }; };      // a：右、b：前
    const yawX = function (d) { return Math.atan2(-d.z, d.x); }, yawZ = function (n) { return Math.atan2(n.x, n.z); };
    const PH = core ? 8.2 : 6.7, AY = 5.95;
    const post = function (p) {
      mg.add(G3.pole, M4(p.x, p.y, p.z, 0, 1, PH, 1), C0); mg.add(G3.pole, M4(p.x, p.y, p.z, 0, 1.7, 0.34, 1.7), C1);
      if (core) { mg.add(G3.cone, M4(p.x, p.y + PH + 0.18, p.z), C1); mg.add(G3.pole, M4(p.x, p.y + 5.3, p.z, 0, 1.35, 1.1, 1.35), C1); }
      else mg.add(G3.box, M4(p.x, p.y + 1.7, p.z + 0.0, 0, 0.30, 0.52, 0.30), 0xc3c8cb);                 // 制御箱
    };
    const lantern = function (p, d) { (group.userData.lampPos || (group.userData.lampPos = [])).push([p.x + d.x * 1.38, p.y, p.z + d.z * 1.38, 0.9]); mg.add(G3.bar, M4(p.x - d.x * 0.35, p.y + PH - 0.5, p.z - d.z * 0.35, yawX(d), 1.75, 0.07, 0.07), C1); mg.add(G3.shade, M4(p.x + d.x * 1.38, p.y + PH - 0.66, p.z + d.z * 1.38), 0xd9d4c6); };
    const arm = function (p, d, len) { mg.add(G3.bar, M4(p.x, p.y + AY, p.z, yawX(d), len, 0.12, 0.12), C0); mg.add(G3.bar, M4(p.x, p.y + AY - 0.75, p.z, yawX(d), 0.95, 0.07, 0.07, 0, 0.72), C0); };
    // 灯器：n の向きに光る
    const head = function (p, d, at, n, list) {
      const o = { x: p.x + d.x * at + n.x * 0.16, y: p.y + AY - 0.08, z: p.z + d.z * at + n.z * 0.16 }, w = yawZ(n); mg.add(G3.cap, M4(o.x, o.y, o.z, w, HK, HK, HK), BOX);
      [0.46, 0, -0.46].forEach(function (y) { mg.add(G3.disc, M4(o.x + n.x * 0.008, o.y + y * HK, o.z + n.z * 0.008, w, HK, HK, 1), LED); mg.add(G3.hood, M4(o.x, o.y + y * HK, o.z, w, HK, HK, HK), 0x1b1f22); }); list.push({ o: o, n: n });
    };
    // 歩行者用：上が赤、下が青
    const ped = function (p, n, list) { const o = { x: p.x + n.x * 0.30, y: p.y + 2.75, z: p.z + n.z * 0.30 }; mg.add(G3.box, M4(o.x - n.x * 0.09, o.y, o.z - n.z * 0.09, yawZ(n), 0.40, 0.84, 0.18), BOX); [0.2, -0.2].forEach(function (y) { mg.add(G3.box, M4(o.x + n.x * 0.01, o.y + y + 0.17, o.z + n.z * 0.01, yawZ(n), 0.38, 0.03, 0.2), 0x1b1f22); }); mg.add(G3.bar, M4(p.x, o.y + 0.25, p.z, yawX(n), 0.24, 0.05, 0.05), C1); list.push({ o: { x: o.x + n.x * 0.006, y: o.y, z: o.z + n.z * 0.006 }, n: n }); };
    const plate = function (id, p, d, at, n, w, h, dy) { const c = { x: p.x + d.x * at + n.x * 0.12, y: p.y + AY + dy, z: p.z + d.z * at + n.z * 0.12 }, r = { x: n.z, y: 0, z: -n.x }; card(pl, id, c, r, UP, w, h); mg.add(G3.box, M4(c.x - n.x * 0.03, c.y, c.z - n.z * 0.03, yawZ(n), w, h, 0.03), 0xb8bec2); };
    const headAt = function (w) { return Math.max(3.1, w * 0.75 + 0.6); };
    if (turn) {
      const a = base(sg.s + 7, -(hw + E)), f = vec(a.h, 0, 1), r = vec(a.h, 1, 0), back = { x: -f.x, z: -f.z }; post(a); lantern(a, r); arm(a, r, headAt(hw) + 0.1); head(a, r, headAt(hw), back, own); plate('n' + sg.s, a, r, 1.35, back, 2.35, 0.67, -0.50); plate('bunri', a, r, headAt(hw) - 0.60, back, 0.30, 1.30, -0.08); ped(a, back, pedB);
      const b = base(sg.s + 0.7, hwR + E), rb = vec(b.h, 1, 0), fb = vec(b.h, 0, 1), lb = { x: -rb.x, z: -rb.z }; post(b); lantern(b, lb); arm(b, lb, 2.7); head(b, lb, 2.6, { x: -fb.x, z: -fb.z }, own); ped(b, lb, pedB);
      const c = base(sg.s + 0.7, -(hw + E)), rc = vec(c.h, 1, 0); mg.add(G3.pole, M4(c.x, c.y, c.z, 0, 0.8, 3.4, 0.8), C0); ped(c, rc, pedB);
    } else {
      const nl = base(sg.s + 0.6, -(hw + E)), nr = base(sg.s + 0.6, hwR + E), fl = base(sg.s + 22.4, -(hw + E)), fr = base(sg.s + 22.4, hwR + E), f = vec(nl.h, 0, 1), r = vec(nl.h, 1, 0), b = { x: -f.x, z: -f.z }, l = { x: -r.x, z: -r.z };
      [nl, nr, fl, fr].forEach(post); const xa = x ? x.w * 0.55 + 1.9 : 4;
      // こちら向き：奥の左（交差点名の板つき）と、手前の右
      arm(fl, r, headAt(hw) + 0.1); head(fl, r, headAt(hw), b, own); plate('n' + sg.s, fl, r, 1.35, b, 2.35, 0.67, -0.50);
      const reach = Math.max(2.4, hwR * 0.75 + 0.6); arm(nr, l, reach + 0.1); head(nr, l, reach, b, own);
      if (hwR > 0.5) head(nr, l, reach, f, own);                                                          // 対向車向き
      // 横の道向き：手前の左（右から来る車へ）と、奥の右（左から来る車へ）
      arm(nl, f, xa); head(nl, f, xa - 0.1, r, cross); arm(fr, b, xa); head(fr, b, xa - 0.1, l, cross);
      // 歩行者用：pedA＝本線にそって横の道を渡る人、pedB＝本線を渡る人
      ped(fl, b, pedA); ped(fr, b, pedA); ped(nl, f, pedA); ped(nr, f, pedA); ped(nl, r, pedB); ped(nr, l, pedB); ped(fl, r, pedB); ped(fr, l, pedB);
      if (core) { lantern(fl, r); lantern(nr, l); } else [nl, fr].forEach(function (p) { const n = p === nl ? l : r, c = { x: p.x + n.x * 0.24, y: p.y + 1.12, z: p.z + n.z * 0.24 }; mg.add(G3.box, M4(c.x - n.x * 0.06, c.y, c.z - n.z * 0.06, yawZ(n), 0.17, 0.27, 0.11), 0xf2b81c); card(pl, 'button', c, { x: n.z, y: 0, z: -n.x }, UP, 0.16, 0.26); });
    }
    const st = mg.mesh(M.cityFurn); st.castShadow = true; st.receiveShadow = true; group.add(st); const pm = pl.mesh(atlas()); if (pm) group.add(pm);
    // 光：状態の組み合わせごとに1つの形
    const make = function (a, c, p1, p2) {                                                                 // a・c：0 青 1 黄 2 赤、p：0 青 1 赤 -1 消えている
      const L = new Glow(), dot = function (list, k) { list.forEach(function (q) { lampDisc(L, q.o, q.n, (k === 0 ? -0.46 : (k === 1 ? 0 : 0.46)) * HK, k === 0 ? COL.g : (k === 1 ? COL.y : COL.r), 0.178 * HK); }); }, fig = function (list, k) { if (k < 0) return; list.forEach(function (q) { man(L, q.o, q.n, k ? 0.2 : -0.2, !k, k ? COL.pr : COL.pg); }); };
      dot(own, a); dot(cross, c); fig(pedA, p1); fig(pedB, p2); const m = L.mesh(); m.visible = false; group.add(m); return m;
    };
    const S = { go: make(0, 2, 0, 1), goOff: make(0, 2, -1, 1), goStop: make(0, 2, 1, 1), yellow: make(1, 2, 1, 1), red: make(2, 2, 1, 1), cross: make(2, turn ? 2 : 0, 1, 0), crossOff: make(2, turn ? 2 : 0, 1, -1), crossEnd: make(2, turn ? 2 : 1, 1, 1) };
    self._signals = (self._signals || []).filter(function (o) { return o.group.parent; }); self._signals.push({ sg: sg, sets: S, group: group }); return true;
  }
  function signalSet(sg, t) {
    const p = ((t + sg.offset) % sg.cycle + sg.cycle) % sg.cycle, bl = (t * 2.6) % 1 < 0.55;
    if (p < sg.green - 5) return 'go'; if (p < sg.green - 1.6) return bl ? 'go' : 'goOff'; if (p < sg.green) return 'goStop'; if (p < sg.green + sg.yellow) return 'yellow';
    const el = p - sg.green - sg.yellow, left = sg.cycle - p; if (el < 0.7 || left < 0.9) return 'red'; if (left < 2.6) return 'crossEnd'; if (left < 4.4) return bl ? 'cross' : 'crossOff'; return 'cross';
  }
  const oldSignal = P._signalObject;
  P._signalObject = function (group, sg) { try { if (signals(this, group, sg)) return; } catch (e) { if (G.console) console.error(e); } oldSignal.call(this, group, sg); };

  // ================================================================ 脇道の標識・路面の文字・鏡、踏切
  X.dress = function (self, group, ctx, here) {
    const LS = R13.landscape, M = self.mats; if (!LS || !LS.Merger || !M.cityFurn || !(here.length || ctx.legs.length)) return; atlas(); const G3 = geo(), mg = new LS.Merger(), pl = new LS.Merger();
    ctx.stop.forEach(function (q) {
      const x = q.x, side = q.side, e = RT.edgeW(x.c, side) + RT.SHOULDER, P0 = function (u, m) { const p = RT.pointAt(x.c + m, side * (e + u), {}); p.y += X.roadY(x, side, u); return p; };
      const a = P0(x.R + 0.2, q.q * (x.w + 0.75)), h = a.h, n = { x: Math.cos(h) * side, z: Math.sin(h) * side }, r = { x: n.z, y: 0, z: -n.x };
      mg.add(G3.pole, M4(a.x, a.y - 0.1, a.z, 0, 0.32, 2.75, 0.32), 0xb8bdc0); card(pl, 'stop', { x: a.x + n.x * 0.06, y: a.y + 2.35, z: a.z + n.z * 0.06 }, r, UP, 0.80, 0.72); card(pl, 'stop', { x: a.x - n.x * 0.04, y: a.y + 2.35, z: a.z - n.z * 0.04 }, { x: -r.x, y: 0, z: -r.z }, UP, 0.80, 0.72, 0x3c4043);
      // 路面の「止まれ」：来る車（道路へ向かう車）から読める向き
      const c = P0(x.R + 4.0, q.q * x.w * 0.52), f = { x: -n.x, y: 0, z: -n.z }; c.y += 0.022; card(pl, 'tomare', c, { x: r.x, y: 0, z: r.z }, f, 1.55, 4.6);
      // カーブミラー：向かいの道ばたに。両方の先を映す
      if (hash(x.c * 0.77) < 0.55) {
        const o = -side, eo = RT.edgeW(x.c, o) + RT.SHOULDER + (o < 0 ? R13.sim.serviceDepth(x.c) * 4.8 : 0), lat = o * (eo + 0.75); if (RT.riverClear(x.c) || (o < 0 && R13.sim.serviceDepth(x.c) > 0) || (R13.signplan && R13.signplan.near(x.c - 9, x.c + 9).some(function (p) { return p.side === o; })) || (R13.train && R13.train.near(x.c, lat, 1))) return;
        const p = RT.pointAt(x.c + 1.2, lat, {}); mg.add(G3.pole, M4(p.x, p.y - 0.15, p.z, 0, 0.42, 3.0, 0.42), 0xe8641c);
        [-1, 1].forEach(function (k) { const an = Math.atan2(n.x, n.z) + k * 0.62, m = { x: Math.sin(an), z: Math.cos(an) }, c2 = { x: p.x + m.x * 0.16, y: p.y + 2.9 + k * 0.08, z: p.z + m.z * 0.16 }; c2.x += -Math.sin(p.h) * k * -0.36; c2.z += Math.cos(p.h) * k * -0.36; card(pl, 'mirror', c2, { x: m.z, y: 0, z: -m.x }, UP, 0.92, 0.92); card(pl, 'mirror', { x: c2.x - m.x * 0.05, y: c2.y, z: c2.z - m.z * 0.05 }, { x: -m.z, y: 0, z: m.x }, UP, 0.92, 0.92, 0x4a2410); });
      }
    });
    ctx.legs.forEach(function (q) {
      const j = q.j, W = function (f, r2) { return { x: j.x + j.f.x * f + j.r.x * r2, y: q.y(f, r2), z: j.z + j.f.z * f + j.r.z * r2 }; };
      const one = function (f, r2, n, tf, tr) {                                                     // n：標識の向き（来る車の方）
        const a = W(f, r2), rt = { x: n.z, y: 0, z: -n.x }; mg.add(G3.pole, M4(a.x, a.y - 0.2, a.z, 0, 0.32, 2.85, 0.32), 0xb8bdc0); card(pl, 'stop', { x: a.x + n.x * 0.06, y: a.y + 2.35, z: a.z + n.z * 0.06 }, rt, UP, 0.80, 0.72); card(pl, 'stop', { x: a.x - n.x * 0.04, y: a.y + 2.35, z: a.z - n.z * 0.04 }, { x: -rt.x, y: 0, z: -rt.z }, UP, 0.80, 0.72, 0x3c4043);
        const c = W(tf, tr); c.y += 0.024; card(pl, 'tomare', c, rt, { x: -n.x, y: 0, z: -n.z }, 1.7, 4.8);
      };
      one(q.F0 + 0.4, j.o > 0 ? j.w0 + 0.8 : -j.w0 - 0.8, j.f, q.F0 + 4.2, j.o > 0 ? j.w0 * 0.5 : -j.w0 * 0.5); if (j.cross) one(j.o > 0 ? -j.cw - 0.8 : j.cw + 0.8, j.w0 + 2.4, j.r, j.o > 0 ? -j.cw * 0.5 : j.cw * 0.5, j.w0 + 6.2);
    });
    here.forEach(function (x) { [-1, 1].forEach(function (side) { if (x.side && x.side !== side) return; const r = X.rail(x, side); if (r) levelCrossing(self, group, mg, pl, x, side, r); }); });
    const a = mg.mesh(M.cityFurn); if (a) { a.castShadow = true; a.receiveShadow = true; group.add(a); } const b = pl.mesh(atlas()); if (b) { b.receiveShadow = true; group.add(b); }
  };

  // 踏切：線路の舗装板とレール、警報機、しゃ断機
  function levelCrossing(self, group, mg, pl, x, side, r) {
    const G3 = geo(), e = RT.edgeW(x.c, side) + RT.SHOULDER, at = function (u, m) { const p = RT.pointAt(x.c + m, side * (e + u), {}); p.y += X.roadY(x, side, u); return p; }, h = RT.pointAt(x.c, 0).h, out = { x: Math.cos(h) * side, z: Math.sin(h) * side }, fw = { x: Math.sin(h), z: -Math.cos(h) };
    const strip = function (u0, u1, m0, m1, dy, col) { const a = at(u0, m0), b = at(u0, m1), c = at(u1, m1), d = at(u1, m0), L = side > 0 ? [a, b, c, d] : [d, c, b, a]; L.forEach(function (q, i) { _v[i].set(q.x, q.y + dy, q.z); }); mg.quad(_v[3], _v[2], _v[1], _v[0], [[0, 0], [1, 0], [1, 1], [0, 1]], col); };
    const W = x.w + 0.5; strip(r.u - 1.9, r.u + 1.9, -W, W, 0.03, 0x4d4b48); [-0.62, 0.62].forEach(function (k) { strip(r.u + k - 0.05, r.u + k + 0.05, -W - 0.2, W + 0.2, 0.05, 0xb9bec2); strip(r.u + k * 0.84 - 0.05, r.u + k * 0.84 + 0.05, -W, W, 0.04, 0x1e1d1c); }); for (let m = -W; m < W - 0.4; m += 1.05) strip(r.u - 1.9, r.u + 1.9, m, m + 0.04, 0.042, 0x2c2a28);
    const bars = [], lamps = [[], []];
    [-1, 1].forEach(function (k) {                                                                          // k：線路の手前（-1）と向こう（1）
      const u = r.u + k * 4.1, n = { x: out.x * k, z: out.z * k };                                            // n：その側から来る車の方を向く
      strip(u + k * 0.9, u + k * 1.3, k * side > 0 ? -x.w + 0.2 : 0.1, k * side > 0 ? -0.1 : x.w - 0.2, 0.03, 0xf0f0ec);      // 停止線（踏切に向かう車線）
      [-1, 1].forEach(function (g) {
        const p = at(u, g * (x.w + 0.7)); mg.add(G3.box, M4(p.x, p.y + 0.55, p.z, -h, 0.46, 1.1, 0.46), 0x5b6166); bars.push({ p: p, d: { x: -fw.x * g, z: -fw.z * g }, len: x.w + 0.45 });
        const onLeft = (k * side > 0) === (g < 0); if (!onLeft) return;
        // 警報機：黒と黄の柱、×の標識、左右の赤い灯
        const w = at(u + k * 0.75, g * (x.w + 1.35)); for (let i = 0; i < 8; i++) mg.add(G3.pole, M4(w.x, w.y + i * 0.45, w.z, 0, 0.55, 0.45, 0.55), i % 2 ? 0x1a1b1c : 0xf0c41c);
        const ry = Math.atan2(n.x, n.z); [0.78, -0.78].forEach(function (a) { mg.add(G3.box, M4(w.x + n.x * 0.12, w.y + 3.25, w.z + n.z * 0.12, ry, 1.3, 0.16, 0.05, 0, a), 0xf0c41c); [-0.44, 0, 0.44].forEach(function (o2) { mg.add(G3.box, M4(w.x + n.x * 0.15 + n.z * o2 * Math.cos(a), w.y + 3.25 + o2 * Math.sin(a), w.z + n.z * 0.15 - n.x * o2 * Math.cos(a), ry, 0.18, 0.165, 0.03, 0, a), 0x1a1b1c); }); });
        const rt = { x: n.z, y: 0, z: -n.x }; card(pl, 'fumikiri', { x: w.x + n.x * 0.14, y: w.y + 1.75, z: w.z + n.z * 0.14 }, rt, UP, 0.95, 0.27);
        [-1, 1].forEach(function (f) { const o = { x: w.x + rt.x * f * 0.36 + n.x * 0.13, y: w.y + 2.45, z: w.z + rt.z * f * 0.36 + n.z * 0.13 }; mg.add(G3.disc, M4(o.x, o.y, o.z, ry, 1.35, 1.35, 1), 0x141618); mg.add(G3.hood, M4(o.x, o.y, o.z, ry, 0.8, 0.8, 0.8), 0x141618); lamps[f < 0 ? 0 : 1].push({ o: { x: o.x + n.x * 0.01, y: o.y, z: o.z + n.z * 0.01 }, n: n }); });
      });
    });
    const LS = R13.landscape, bm = [];
    bars.forEach(function (b) { const g = new LS.Merger(), N = 6; for (let i = 0; i < N; i++) g.add(G3.bar, M4(i * b.len / N, 0, 0, 0, b.len / N, 0.075, 0.075), i % 2 ? 0x1a1b1c : 0xf0c41c); g.add(G3.box, M4(-0.35, 0, 0, 0, 0.5, 0.2, 0.16), 0x33383b); const m = g.mesh(self.mats.cityFurn); m.position.set(b.p.x, b.p.y + 0.95, b.p.z); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-b.d.z, b.d.x); m.rotation.z = 1.42; m.castShadow = true; group.add(m); bm.push(m); });
    const lm = lamps.map(function (L) { const q = new Glow(); L.forEach(function (o) { lampDisc(q, o.o, o.n, 0, COL.r, 0.17); }); const m = q.mesh(); m.visible = false; group.add(m); return m; });
    self._gates = (self._gates || []).filter(function (o) { return o.group.parent; }); self._gates.push({ x: x, side: side, r: r, bars: bm, lamps: lm, group: group, k: 0 });
  }
  const origRender = P.render;
  P.render = function (sim, dt, opts) {
    const t = sim.st.time, k = Math.min(0.1, dt || 0);
    if (this._gates && this._gates.length) {
      this._gates = this._gates.filter(function (o) { return o.group.parent; });
      this._gates.forEach(function (o) { const c = X.closed(sim, o.x, o.side), v = c ? 1 : 0; o.k += Math.max(-k / 3.2, Math.min(k / 3.6, v - o.k)); const a = 1.42 * (1 - o.k * o.k * (3 - 2 * o.k)) + 0.01; o.bars.forEach(function (m) { m.rotation.z = a; }); const f = ((t * 1.75) % 1) < 0.5; o.lamps[0].visible = c && f; o.lamps[1].visible = c && !f; });
    }
    return origRender.apply(this, arguments);
  };
  X.signalSet = signalSet;
})(typeof window !== 'undefined' ? window : globalThis);
