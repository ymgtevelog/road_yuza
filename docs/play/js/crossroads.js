/* crossroads.js — 交差点と脇道。
   ・信号のある交差点（左右に道が続く）と、信号のない脇道（T字路）の位置・幅・角の丸みを1か所で決める
     （地面を切り抜く範囲、木や家・看板を置かない範囲も、ここを見る）
   ・こちらの信号が赤の間に、横の道から車が出てきて交差点を渡る。青の間は、横の道の停止線で待っている。
     赤信号で入ってきた自分の車とは、ぶつかることがある
   描くのは crossroads-view.js。ここは計算だけ（テストは Node でも動く）。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {}, RT = R13.route; if (!RT) return;
  const WALK = { city: 1, strip: 1, industrial: 1, suburb: 1, town: 1, onsen: 1, kanetown: 1 };
  const CORE_B = 2200;                       // 山形市の中心（広い歩道）はここまで
  const REACH = 80;                          // 道路の端から、この距離までの地面を交差点の側で描く（m）
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // 交差点の名前（実在の町名・字名と、その読み。場所はゲーム用の配置）
  const NAMES = { 350: ['本町', 'Hon-cho'], 1150: ['七日町', 'Nanoka-machi'], 1376: ['文翔館前', 'Bunshokan'], 2050: ['城北町', 'Johoku-machi'], 4100: ['山辺', 'Yamanobe'], 6350: ['長崎', 'Nagasaki'], 7700: ['中央', 'Chuo'], 8350: ['元町', 'Moto-machi'], 9480: ['柴橋', 'Shibahashi'], 10550: ['左沢', 'Aterazawa'],
    21550: ['横山', 'Yokoyama'], 22400: ['猪子', 'Inoko'], 23500: ['余目', 'Amarume'], 24700: ['廿六木', 'Todoroki'], 25600: ['広野', 'Hirono'], 26300: ['宮野浦', 'Miyanoura'], 27300: ['山居町', 'Sankyo-machi'], 28400: ['高砂', 'Takasago'], 29300: ['宮海', 'Miyaumi'], 31000: ['藤崎', 'Fujisaki'] };

  // c：横の道の中心（s）。sg：信号。side：0＝左右とも、-1／1＝片側だけ。w：道の半分の幅、R：角の丸み
  function make(c, sg, side) {
    const core = c < CORE_B, landL = RT.landAt(c, -1), landR = RT.landAt(c, 1), town = !!(WALK[landL] || WALK[landR]);
    const w = sg ? (core ? 4.4 : (town ? 3.6 : 3.3)) : (town ? 2.7 : 2.4), R = sg ? 6 : 4.6;
    return { c: c, s: c - 11.5, sg: sg || null, side: side || 0, core: core, w: w, R: R, b0: 4 * Math.floor((c - w - R - 1.4) / 4), b1: 4 * Math.ceil((c + w + R + 1.4) / 4), name: sg ? (NAMES[sg.s] || ['', ''])[0] : '', id: Math.round(c) };
  }
  const SIG = RT.SIGNALS.filter(function (g) { return !g.turn; }).map(function (g) { return make(g.s + 11.5, g, 0); });

  // 信号のない脇道：まちなかはこまかく、田園はまばらに。まっすぐで、ほかの施設から離れた所だけ
  const RAIL = [{ side: -1, a: 9040, b: 10480 }, { side: 1, a: 30150, b: 32170 }];
  const MINOR = (function () {
    const L = [], bus = R13.bus ? R13.bus.STOPS : [];
    const ok = function (c, side) {
      if (c < 2230 || c > 32700 || (c > 11250 && c < 20350)) return false;
      const land = RT.landAt(c, side), town = !!WALK[land];
      if (!town && !{ rice: 1, orchard: 1, cherry: 1, field: 1, grape: 1, wind: 1, soba: 1 }[land]) return false;
      for (let q = -60; q <= 60; q += 20) if (Math.abs(RT.curvature(c + q)) > 0.0016) return false;
      for (let q = -14; q <= 14; q += 7) if (RT.landAt(c + q, side) !== land) return false;
      for (const g of RT.SIGNALS) if (c > g.s - 105 && c < g.s + 130) return false;
      for (const t of RT.TURNS) if (c > t.start - 120 && c < t.end + 120) return false;
      for (const st of RT.STATIONS) if (Math.abs(c - st.s) < (side < 0 ? 190 : 70)) return false;
      for (let q = -50; q <= 50; q += 10) if (RT.riverClear(c + q)) return false;
      for (const b of bus) if (b.side === side && Math.abs(b.s - c) < 34) return false;
      for (const r of RAIL) if (r.side === side && c > r.a - 40 && c < r.b + 40) return false;
      for (const m of RT.LANDMARKS) if ((m.lat < 0) === (side < 0) && Math.abs(m.lat) < 170 && Math.abs(m.s - c) < 60 + (m.r || 0)) return false;
      if (Math.abs(RT.freeLat ? RT.freeLat(c, side) : 1e9) < 150) return false;
      return true;
    };
    let last = -1e9, lastSide = 0;
    for (let s = 2230; s < 32700; s += 10) {
      const land = RT.landAt(s, -1), land2 = RT.landAt(s, 1), town = WALK[land] || WALK[land2], gap = town ? 210 : 420;
      if (s - last < gap) continue;
      const first = lastSide > 0 ? -1 : 1, order = hash(s * 0.13) < 0.7 ? [first, -first] : [-first, first];
      for (const side of order) { if (town && !WALK[RT.landAt(s, side)]) continue; if (ok(s, side)) { L.push(make(s, null, side)); last = s; lastSide = side; break; } }
    }
    return L;
  })();
  const LIST = SIG.concat(MINOR).sort(function (a, b) { return a.c - b.c; });

  // 地面を切り抜く帯：s（4 m 刻みの始まり）がこの帯に入る交差点
  function band(s, side) { for (const x of LIST) if (s >= x.b0 - 0.01 && s < x.b1 - 0.01 && (!x.side || x.side === side)) return x; return null; }
  // 物を置かない範囲（脇道の路面・歩道・角）。pad：よけいに空ける幅
  function hit(s, lat, pad) {
    const side = lat < 0 ? -1 : 1, a = Math.abs(lat); pad = pad || 0;
    for (const j of TJ) if (side === j.o && s > j.t.start - 30 && s < j.t.end + 200) { const p = RT.pointAt(s, lat, {}); if (onLeg(p.x, p.z, pad)) return true; }
    for (const x of LIST) {
      if (x.side && x.side !== side) continue; const d = Math.abs(s - x.c); if (d > 24 + pad) continue; if (a > 150) return false;
      const e = RT.edgeW(x.c, side) + RT.SHOULDER, u = a - e, walk = x.sg ? 3.2 : 1.8;
      if (d < x.w + walk + pad + (u < x.R + 1 ? x.R + 1 - Math.max(0, u) : 0)) return true;
    }
    return false;
  }
  // 道ばたに看板・バス停などを立てない範囲（s だけで見る）
  function near(s, side, pad) { for (const x of LIST) if ((!x.side || !side || x.side === side) && Math.abs(s - x.c) < x.w + x.R + (pad || 0)) return x; return null; }

  // 区間 [a, b] にかかる道。half：道の中心から、何も置かない幅
  function half(x, pad) { return x.w + (x.sg ? (x.core ? 3.8 : 2.8) : (WALK[RT.landAt(x.c, x.side || -1)] ? 2.0 : 0.6)) + (pad || 0); }
  function crosses(a, b, side, pad) { for (const x of LIST) { if (x.side && side && x.side !== side) continue; const h = half(x, pad); if (x.c + h > a && x.c - h < b) return x; } return null; }
  // 区間 [a, b] から道をのぞいた残り（min より短い切れはしは捨てる）
  function free(a, b, side, pad, min) {
    let L = [[a, b]]; for (const x of LIST) { if (x.side && x.side !== side) continue; const h = half(x, pad), c0 = x.c - h, c1 = x.c + h; if (c1 <= a || c0 >= b) continue; const R = []; L.forEach(function (q) { if (c1 <= q[0] || c0 >= q[1]) { R.push(q); return; } if (c0 > q[0]) R.push([q[0], c0]); if (c1 < q[1]) R.push([c1, q[1]]); }); L = R; }
    return L.filter(function (q) { return q[1] - q[0] >= (min || 0.5); });
  }

  // 右左折で曲がる交差点（国道345号の分かれ道・十六羅漢岩）：まっすぐ続く道と、向かいの道。
  // 座標：J＝2本の道の中心線が交わる点。f＝入ってくる向き、r＝曲がりの外側の向き。a・b＝J から曲がり始め・終わりまで
  const TJ = RT.TURNS.filter(function (t) { return t.name !== '文翔館前'; }).map(function (t) {
    const o = t.right ? -1 : 1, p = RT.pointAt(t.start, 0, {}), q = RT.pointAt(t.end, 0, {}), f = { x: Math.sin(p.h), z: -Math.cos(p.h) }, r = { x: Math.cos(p.h) * o, z: Math.sin(p.h) * o }, a = (q.x - p.x) * f.x + (q.z - p.z) * f.z, b = -((q.x - p.x) * r.x + (q.z - p.z) * r.z);
    return { t: t, c: t.c, o: o, f: f, r: r, a: a, b: b, x: p.x + f.x * a, z: p.z + f.z * a, y: RT.pointAt(t.c, 0, {}).y, w0: RT.edgeW(t.start, 1) + RT.SHOULDER, w1: RT.edgeW(t.end, 1) + RT.SHOULDER, len: 160, cross: t.right ? 0 : 110, cw: 3.3, R: 6 };
  });
  function apron(s, side) { for (const j of TJ) if (side === j.o && s >= 4 * Math.floor(j.t.start / 4) && s < 4 * Math.ceil(j.t.end / 4)) return j; return null; }
  function onLeg(x, z, pad) {
    for (const j of TJ) { const dx = x - j.x, dz = z - j.z; if (Math.abs(dx) + Math.abs(dz) > 340) continue; const f = dx * j.f.x + dz * j.f.z, r = dx * j.r.x + dz * j.r.z; if ((f > -j.a && f < j.len + 6 && Math.abs(r) < j.w0 + 1.2 + pad) || (j.cross && r > -2 && r < j.cross + 6 && Math.abs(f) < j.cw + 1.2 + pad)) return true; if (f > -14 && f < 14 && r > -14 && r < 14 && Math.abs(f) < j.R + 5 + pad && Math.abs(r) < j.R + 5 + pad) return true; }
    return false;
  }

  // 横の道が線路をまたぐ所（踏切）：道路の端からの距離
  function rail(x, side) {
    const T = R13.train; if (!T) return null;
    for (const L of T.LINES) if (L.side === side && x.c > L.a && x.c < L.b) return { L: L, u: Math.abs(T.latAt(L, x.c)) - (RT.edgeW(x.c, side) + RT.SHOULDER) };
    return null;
  }
  // 横の道の高さ（道路の端からの距離 u → 本線の路面からの高さ）。踏切では線路の高さまで上がる
  function roadY(x, side, u) {
    const r = rail(x, side); if (!r) return 0; const d = Math.abs(u - r.u), q = Math.max(0, Math.min(1, (17 - d) / 13.2)); return 0.93 * q * q * (3 - 2 * q);
  }

  // 踏切が閉まっているか：列車が近づいてから、通りすぎるまで
  function closed(sim, x, side) {
    const r = rail(x, side), t = r && sim && sim._trains && sim._trains[r.L.id]; if (!t || t.gone) return false;
    const len = r.L.cars * R13.train.CAR, d = (x.c - t.h) * t.dir;              // 先頭が踏切に着くまでの距離（過ぎたら負）
    return d < Math.max(150, t.v * 11) && d > -(len + 6);
  }

  // ================================================================ 横の道から来る車
  // 1台＝sim.npcs の1つ（cross: true）。位置は free に入れるので、ほかの車の計算には出てこない
  const N = 4, TYPES = [{ kind: 'sedan', len: 4.5, wid: 1.76, hgt: 1.45 }, { kind: 'kei', len: 3.4, wid: 1.48, hgt: 1.65 }, { kind: 'suv', len: 4.6, wid: 1.85, hgt: 1.7 }, { kind: 'kei', len: 3.4, wid: 1.48, hgt: 1.65 }, { kind: 'truck', len: 7.6, wid: 2.25, hgt: 2.9 }];
  const COLORS = ['#f2f3f4', '#e8e9ea', '#20242a', '#9aa1a8', '#5a6470', '#8a2a2c', '#2d4a7a', '#c9b98f', '#6f8a78'];
  function create(sim, id) {
    const L = []; for (let i = 0; i < N; i++) { const n = sim._newNpc(id++, i % 2 ? -1 : 1, -1); n.cross = true; n.hidden = true; n.free = null; n.cs = null; n.wait = 0; L.push(n); }
    return L;
  }
  function phase(sg, t) { const p = ((t + sg.offset) % sg.cycle + sg.cycle) % sg.cycle; return p; }
  function edge(x, side) { return RT.edgeW(x.c, side) + RT.SHOULDER; }
  // q：横断の向き（1＝左から右、-1＝右から左）。lat（右が正）で動く
  function laneV(q, x) { return (q > 0 ? 1 : -1) * (x ? x.w * 0.5 : 2.15); }              // 横の道の中での位置：左側通行（左から来る車は s の大きい側、右から来る車は小さい側）
  function spawn(sim, n, x, q, slot, initial) {
    const t = TYPES[Math.floor(Math.random() * TYPES.length)], livery = t.kind === 'truck' ? ['seika', 'sengyo', 'beikoku'][Math.floor(Math.random() * 3)] : null;
    n.kind = t.kind; n.len = t.len; n.wid = t.wid; n.hgt = t.hgt; n.livery = livery; n.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const e = edge(x, -q), stop = -(e + 5.6) - n.len / 2 - slot * 7.6, r = rail(x, -q);
    n.cs = { x: x, q: q, lat: initial ? stop : Math.min(stop - 22, -(e + 46)), stop: stop, go: false, slot: slot, done: false };
    if (r && !initial) n.cs.lat = Math.max(n.cs.lat, -(e + r.u - 7));       // 踏切の手前から
    n.v = initial ? 0 : 7; n.v0 = 10 + Math.random() * 2; n.hidden = false; n.crashed = 0; n.blink = 0; n.side = 0; n.brakeLight = initial; n.passed = true; n.prevAhead = true; place(n);
  }
  function place(n) {
    const c = n.cs, s = c.x.c + laneV(c.q, c.x), lat = c.q * c.lat, p = RT.pointAt(s, lat, {}), sd = lat < 0 ? -1 : 1, u = Math.abs(lat) - edge(c.x, sd);
    const y0 = u > 0 ? roadY(c.x, sd, u) : 0, up = u > 0 ? roadY(c.x, sd, u + 1) - y0 : 0;
    n.s = s; n.x = lat; n.free = { x: p.x, y: p.y + y0, z: p.z, h: p.h + c.q * Math.PI / 2, pitch: Math.atan(up) * (sd === c.q ? 1 : -1), left: 0, d: 0 };
  }
  function hide(n, w) { n.hidden = true; n.free = null; n.cs = null; n.wait = w; }
  // 前方の信号の交差点を1つだけ見る
  function scene(sim) { const s = sim.st.s; let best = null; for (const x of SIG) { const d = x.c - s; if (d > -26 && d < 330) { best = x; break; } } return best; }
  function tick(sim, dt) {
    const st = sim.st, x = scene(sim), L = sim.npcs, t = st.time; let cars = null;
    for (const n of L) { if (!n.cross) continue; (cars || (cars = [])).push(n); if (n.hidden && n.cs) { n.cs = null; n.free = null; n.wait = 0.5 + Math.random(); } if (n.cs && (n.cs.x !== x)) { if (Math.abs(n.cs.x.c - st.s) > 60 || !x) hide(n, 0.5 + Math.random()); } }
    if (!cars) return;
    if (x && !sim.practice) {
      const p = phase(x.sg, t), sg = x.sg, redLeft = p >= sg.green + sg.yellow ? sg.cycle - p : 0, redPast = p - sg.green - sg.yellow, wide = edge(x, -1) + edge(x, 1) + 6.2;
      // 空いている車を出す：見えないうちなら停止線に、近ければ横の道の奥から
      for (const n of cars) {
        if (!n.hidden) continue; n.wait -= dt; if (n.wait > 0) continue;
        const q = n.dir, mates = cars.filter(function (m) { return m.cs && m.cs.x === x && m.cs.q === q && !m.cs.go; }); if (mates.length >= 2) { n.wait = 1; continue; }
        const far = x.c - st.s > 190; if (mates.some(function (m) { return !far && m.cs.lat < m.cs.stop - 8; })) { n.wait = 1; continue; }
        if (!far && Math.random() < 0.35) { n.wait = 2 + Math.random() * 4; continue; }
        spawn(sim, n, x, q, mates.length, far && redLeft === 0);
      }
      for (const n of cars) {
        if (n.hidden || n.cs.x !== x) continue; const c = n.cs;
        // 止まっている所から渡りきるまでの時間が、残りの赤より短ければ出る
        if (!c.go && redPast > 0.9 + c.slot * 1.3 && Math.abs(c.lat - c.stop) < 9 && redLeft > Math.sqrt(2 * (wide + n.len + c.stop - c.lat) / 2.9) + 0.45) c.go = true;
        if (!c.go && c.slot > 0 && !cars.some(function (m) { return m !== n && m.cs && m.cs.x === x && m.cs.q === c.q && !m.cs.go && m.cs.slot < c.slot; })) { c.slot--; c.stop += 7.6; }
      }
    }
    for (const n of cars) {
      if (n.hidden) continue; const c = n.cs; if (n.crashed > 0) { n.crashed -= dt; n.v = 0; if (n.crashed <= 0) c.go = true; continue; }
      let lim = n.v0, gap = 1e9;
      if (!c.go) gap = c.stop - c.lat;
      for (const m of cars) if (m !== n && !m.hidden && m.cs.x === c.x && m.cs.q === c.q && m.cs.lat > c.lat) gap = Math.min(gap, m.cs.lat - c.lat - (m.len + n.len) / 2 - 1.6);
      // 自分の車が交差点の中や前にいたら、手前で止まる
      const ds = Math.abs(st.s - n.s), me = c.q * st.x, g2 = me - c.lat - n.len / 2 - sim.dims.wid / 2 - 0.8;
      const coming = st.s < n.s && (n.s - st.s) / Math.max(1, st.speed) < 2.2 && st.speed > 4;
      if ((ds < sim.dims.len / 2 + n.wid / 2 + 0.6 || (coming && ds < 45)) && g2 > -0.5 && c.go) { gap = Math.min(gap, g2 - (coming ? 1.6 : 0)); if (coming && n.v > 2 && sim.hornCooldown <= 0 && RT.signalState(c.x.sg, t) === 2) { sim.hornCooldown = 3; sim.emit('horn', { s: n.s }); } }      // 赤信号で入ってきた車には、クラクション
      // 渡った先に踏切があって閉まっていれば、手前で待つ
      const rl = c.lat > 0 ? rail(c.x, c.q) : null; if (rl) { const g = rl.u - 5.2 - n.len / 2 - (c.lat - edge(c.x, c.q)); if (g > -1.2 && closed(sim, c.x, c.q)) gap = Math.min(gap, Math.max(0, g)); }
      if (gap < 1e8) lim = Math.min(lim, Math.sqrt(Math.max(0, 2 * 2.6 * Math.max(0, gap))));
      const a = lim > n.v ? 2.9 : -5.5, v1 = n.v + a * dt; n.brakeLight = a < 0 || n.v < 0.3; n.v = Math.max(0, a > 0 ? Math.min(lim, v1) : Math.max(lim, v1)); if (gap < 0.05 && !c.go) n.v = 0;
      c.lat += n.v * dt; place(n);
      if (c.lat - edge(c.x, c.q) > 150) hide(n, 1 + Math.random() * 3);
    }
  }
  // 横切っている車と、自分の車が重なっているか
  function overlap(sim, n) {
    if (!n.cross || n.hidden || !n.cs || n.crashed > 0) return false; const st = sim.st, D = sim.dims;
    return Math.abs(st.s - n.s) < (D.len + n.wid) / 2 - 0.1 && Math.abs(st.x - n.x) < (D.wid + n.len) / 2 - 0.1;
  }
  // こちらの信号が青でないとき、脇道を渡る人は待つ
  function hold(s, side, dir, t) {
    for (const x of SIG) { const a = x.c - dir * (x.w + 1.4), d = (a - s) * dir; if (d > 0 && d < 1.6 && RT.signalState(x.sg, t) !== 0) return true; } return false;
  }

  R13.crossroads = { NAMES: NAMES, LIST: LIST, SIG: SIG, MINOR: MINOR, REACH: REACH, WALK: WALK, TJ: TJ, apron: apron, onLeg: onLeg, band: band, hit: hit, near: near, half: half, crosses: crosses, free: free, rail: rail, roadY: roadY, closed: closed, create: create, tick: tick, overlap: overlap, hold: hold, edge: edge, laneV: laneV, hash: hash };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
