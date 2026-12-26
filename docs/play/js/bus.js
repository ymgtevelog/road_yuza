/* bus.js — 芋煮交通（架空のバス会社）の路線バスと長距離バス、交差点で曲がっていく車。
   ・路線バス：山形市の七日町〜寒河江市。山形市内のバス停では、左に寄せて路肩に止まり、お客を乗せて、右の合図を出してから車線へ戻る
   ・長距離バス：山形〜鶴岡・酒田。いちばん左の車線を、止まらずに走る
   ・終点のまちでは、信号のある交差点を左折して横の道へ去る（一般車も、ときどき交差点で曲がる）
   車間・信号・カーブの速度は simulation.js の一般車と同じ。ここでは「止まる所」「横の位置」「合図」「曲がり道」だけを決める。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {}, RT = R13.route;
  if (!RT) return;

  const OFF = 1.25;                          // 外側線から、止まったバスの中心まで（幅 2.3 m が、幅 2.4 m の路肩に収まる）
  // 停留所（山形市内だけ）。s＝バスの前の端が止まる位置。side：-1＝左（寒河江方面）、1＝右（山形方面）
  const STOPS = [
    { s: 640, side: -1, name: '七日町', shelter: true }, { s: 965, side: -1, name: '市役所前' }, { s: 1610, side: -1, name: '文翔館前', shelter: true }, { s: 2142, side: -1, name: '城北町' },
    { s: 2122, side: 1, name: '城北町' }, { s: 1700, side: 1, name: '文翔館前' }
  ];
  const KIND = {
    // v：巡航 km/h、wait：次に現れるまでの秒数、from〜to：現れる範囲、exit：左折して去る交差点（信号の位置）
    route: { len: 9.0, wid: 2.3, hgt: 3.05, color: '#f4ead2', v: [40, 46], wait: [38, 70], from: 0, to: 9350, exit: 9480 },
    coach: { len: 12.0, wid: 2.49, hgt: 3.55, color: '#8a2f22', v: [58, 63], wait: [75, 135], from: 1520, to: 28150, exit: 28400 }
  };
  function rand(a, b) { return a + Math.random() * (b - a); }
  function laneX(n) { return RT.lateralOfLane(n.lane, n.dir); }
  function shoulderX(n, s) { const sd = n.dir > 0 ? -1 : 1; return sd * (RT.edgeW(s == null ? n.s : s, sd) + OFF); }
  function signalAt(s) { return RT.SIGNALS.find(function (g) { return !g.turn && Math.abs(g.s - s) < 1; }) || null; }

  // ---------------------------------------------------------------- 現れる・去る
  function create(sim, id) {
    return [['route', 1], ['route', -1], ['coach', 1], ['coach', -1]].map(function (q) {
      const n = sim._newNpc(id++, q[1], -1), K = KIND[q[0]];
      n.kind = 'bus'; n.bus = q[0]; n.len = K.len; n.wid = K.wid; n.hgt = K.hgt; n.color = K.color; n.livery = null; n.parked = true;
      n.retry = q[0] === 'route' ? (q[1] > 0 ? 0 : rand(4, 20)) : rand(8, 40);
      return n;
    });
  }
  function spawn(sim, n, first) {
    const K = KIND[n.bus], ps = sim.st.s, end = Math.min(K.to, sim.course.end + 400);
    n.parked = true; n.retry = 0.8;
    // 出発のときは、七日町を走りだした路線バスがすぐ前に見える
    const pos = first && n.dir > 0 && ps < 400 ? ps + 205 : (n.dir > 0 ? ps + rand(430, 820) : ps + rand(700, 980));
    if (pos < K.from + (n.dir < 0 ? 1480 : 0) || pos > end) { n.retry = 3; return false; }
    if (RT.laneCount(pos, n.dir) === 0 || RT.inTunnel(pos)) return false;
    if (n.bus === 'coach' && RT.inGassan(pos) && Math.random() > (sim.st.season === 'winter' ? 0.2 : 0.5)) { n.retry = 45; return false; }      // 月山道路は、長距離バスも少なめ
    for (const t of RT.TURNS) if (Math.abs(pos - t.c) < 60) return false;
    for (const sg of RT.SIGNALS) if (Math.abs(pos - sg.s - 12) < 30) return false;
    if (n.bus === 'route') for (const q of STOPS) if (q.side === (n.dir > 0 ? -1 : 1) && Math.abs(pos - q.s) < 75) return false;
    n.lane = RT.laneCount(pos, n.dir) - 1;
    const x = laneX(n);
    for (const o of sim.npcs) if (o !== n && !o.hidden && !o.free && o.dir === n.dir && Math.abs(o.s - pos) < 34 && Math.abs(o.x - x) < 2.6) return false;
    n.s = pos; n.x = x; n.v0 = rand(K.v[0], K.v[1]) / 3.6; n.v = n.v0 * 0.9;
    n.hidden = false; n.parked = false; n.crashed = 0; n.ignoreUntil = -1; n.passed = false; n.prevAhead = n.s > ps; n.lc = 2; n.blink = 0; n.side = 0;
    n.bst = 'run'; n.bt = 0; n.stop = null; n.done = -1; n.free = null; n.exit = n.dir > 0 ? signalAt(K.exit) : null; n.told = false;
    return true;
  }
  // 見えない所へ行ったバス：しばらく間をおいて、また現れる
  function hiddenTick(sim, n, dt) {
    if (!n.parked) { const K = KIND[n.bus], w = K.wait; n.parked = true; n.retry = rand(w[0], w[1]) * (n.bus === 'route' && sim.st.s < 2600 ? 0.35 : 1); n.free = null; }
    n.retry -= dt;
    if (n.retry <= 0) spawn(sim, n, false);
  }

  // ---------------------------------------------------------------- バス停での動き
  function nextStop(n) {
    const front = n.s + n.dir * n.len / 2, side = n.dir > 0 ? -1 : 1; let best = null, bd = 1e9;
    for (let i = 0; i < STOPS.length; i++) {
      const q = STOPS[i]; if (q.side !== side || i === n.done) continue;
      const d = (q.s - front) * n.dir; if (d > -1 && d < bd) { bd = d; best = i; }
    }
    return best == null ? null : { i: best, q: STOPS[best], d: bd };
  }
  // 後ろから車（自分の車を含む）が来ていないか。近くまで来ていても、ゆっくりならゆずってくれたとみなす
  function clearToGo(sim, n) {
    const st = sim.st, lx = laneX(n);
    const bad = function (s, x, v, len) {
      if (Math.abs(x - lx) > 2.4) return false;
      const gap = (n.s - s) * n.dir - (n.len + len) / 2;                        // 車の前〜バスの後ろ。負なら横に並んでいる
      if (gap < -(n.len + len) - 1.5) return false;                              // もう前へ抜けた
      return gap < Math.max(3.2, (v - 3.2) * 2.3);
    };
    if (n.dir > 0 && bad(st.s, st.x, st.speed, sim.dims.len)) return false;
    for (const o of sim.npcs) if (o !== n && !o.hidden && !o.free && o.dir === n.dir && bad(o.s, o.x, o.v, o.len)) return false;
    return true;
  }
  function tick(sim, n, dt) {
    if (n.bus !== 'route' || n.free) return;
    const st = sim.st;
    if (n.bst === 'run') {
      const k = nextStop(n);
      if (k && k.d < 62) { n.bst = 'pull'; n.stop = k; n.side = -1; }
    } else if (n.bst === 'pull') {
      const d = (n.stop.q.s - n.s - n.dir * n.len / 2) * n.dir;
      n.blink = 0.5; n.side = -1;
      if (n.v < 0.25 && d < 2.2) { n.bst = 'stop'; n.bt = rand(6.5, 9.5); n.v = 0; n.done = n.stop.i; if (Math.abs(n.s - st.s) < 60) sim.emit('bus', { what: 'stop', name: n.stop.q.name, s: n.s }); }
    } else if (n.bst === 'stop') {
      n.v = 0; n.blink = 0; n.bt -= dt;
      if (n.bt <= 0) { n.bst = 'wait'; n.bt = 0; }
    } else if (n.bst === 'wait') {
      n.v = 0; n.bt += dt; n.blink = 0.5; n.side = 1;
      if (n.bt > 1.6 && (clearToGo(sim, n) || n.bt > 14)) {
        n.bst = 'merge';
        // 自分の車が後ろで待っていた：「バスに道をゆずった」
        if (n.dir > 0 && !n.told) {
          const gap = n.s - st.s - (n.len + sim.dims.len) / 2;
          if (gap > 1 && gap < 42 && Math.abs(st.x - laneX(n)) < 2.4) { n.told = true; yielded(sim); }
        }
      }
    } else if (n.bst === 'merge') {
      n.blink = 0.5; n.side = 1;
      if (Math.abs(n.x - laneX(n)) < 0.3) { n.bst = 'run'; n.stop = null; n.blink = 0.4; n.told = false; }
    }
  }
  function yielded(sim) {
    const st = sim.st, pts = R13.rules.SCORE.BUS_YIELD;
    sim.addScore(pts, 'pass'); st.busYield = (st.busYield || 0) + 1;
    sim._missionDone('bus');
    sim.emit('bus', { what: 'yield', pts: pts });
  }
  // 路肩に寄っているか（追い越しの扱いを変える）
  function aside(n) { return n.bus === 'route' && (n.bst === 'pull' || n.bst === 'stop' || n.bst === 'wait') && Math.abs(n.x - laneX(n)) > 1.6; }
  // バス停のバスの横を通った。ゆっくりなら加点
  function passedAside(sim, n) {
    const kmh = sim.st.speed * 3.6, slow = kmh <= 40, cut = n.bst === 'wait', pts = R13.rules.SCORE.BUS_SLOW;
    if (slow && !cut) { sim.addScore(pts, 'pass'); sim.st.busSlow = (sim.st.busSlow || 0) + 1; }
    sim.emit('bus', { what: cut ? 'cut' : (slow ? 'slow' : 'fast'), pts: slow && !cut ? pts : 0 });
  }
  // 横の目標位置と、横へ動く速さ
  function targetX(n, lx) { return (n.bst === 'pull' || n.bst === 'stop' || n.bst === 'wait') ? shoulderX(n) : lx; }
  function lateralRate(n) { return n.kind === 'bus' ? Math.min(1.5, 0.32 * n.v + 0.06) : 1.4; }
  // 止まる位置まで（バス停）。前の車と同じように扱う
  function stopGap(n) { return n.bst === 'pull' && n.stop ? (n.stop.q.s - n.s - n.dir * n.len / 2) * n.dir : null; }
  // 右の合図を出して待っているバス：後ろの車からは、もう車線の上にいるのと同じに見る（ゆずる）
  function seenX(o) { return o.bus && o.bst === 'wait' && o.bt > 0.7 ? laneX(o) : o.x; }

  // ---------------------------------------------------------------- 交差点を左折して横の道へ去る
  // 横の道は信号の位置から 7〜16 m 先。左側通行の車線の中心へ、半径 R の弧で入る
  function exitPath(n) {
    const X = R13.crossroads && R13.crossroads.SIG.find(function (x) { return x.sg === n.exit; }), R = n.kind === 'bus' || n.kind === 'truck' ? 8.2 : 6.5, c = n.exit.s + 11.5 - n.dir * (X ? X.w * 0.5 : 2.25);
    return { R: R, s: c - n.dir * R };
  }
  function exitLimit(n) {                                                       // 曲がる手前で落とす速さ m/s（なければ null）
    if (!n.exit || n.free) return null;
    const q = exitPath(n), d = (q.s - n.s) * n.dir; if (d < 0 || d > 150) return null;
    if (d < 45) { n.blink = 0.5; n.side = -1; }
    const v1 = n.kind === 'bus' ? 4.2 : 5.2; return Math.sqrt(v1 * v1 + 2 * 1.5 * d);
  }
  function tryExit(n) {
    if (!n.exit || n.free) return false;
    const q = exitPath(n); if ((n.s - q.s) * n.dir < 0) return false;
    if (Math.abs(n.s - q.s) > 6 || n.lane !== RT.laneCount(n.s, n.dir) - 1) { n.exit = null; return false; }      // 内側の車線にいたら、まっすぐ行く
    const p = RT.pointAt(n.s, n.x, {}), c = RT.pointAt(n.exit.s + 11.5, 0, {});
    n.free = { ex: n.exit, x: p.x, y: p.y, z: p.z, y1: c.y, h: p.h + (n.dir < 0 ? Math.PI : 0), left: Math.PI / 2, R: q.R, d: 0 };
    n.blink = 0; n.brakeLight = false; return true;
  }
  function freeTick(n, dt, sim) {
    const f = n.free, ds = n.v * dt; n.v += (Math.min(n.v0, 9.5) - n.v) * Math.min(1, dt * 0.5);
    if (f.left > 0) { const a = Math.min(f.left, ds / f.R); f.h -= a; f.left -= a; n.blink = 0.3; n.side = -1; }
    // 横の道の中での位置 u（本線の端から）。踏切があれば、閉まっている間は手前で待ち、線路の高さまで上る
    const X = R13.crossroads, xr = X && f.ex ? X.SIG.find(function (x) { return x.sg === f.ex; }) : null; let y1 = f.y1; f.pitch = 0;
    if (xr && f.left <= 0) {
      const sd = n.dir > 0 ? -1 : 1, c = RT.pointAt(xr.c, 0, {}), u = ((f.x - c.x) * Math.cos(c.h) + (f.z - c.z) * Math.sin(c.h)) * sd - X.edge(xr, sd), r = X.rail(xr, sd);
      if (r) { const g = r.u - 5.2 - n.len / 2 - u; if (sim && g > -1.2 && g < 40 && X.closed(sim, xr, sd)) { const v1 = Math.sqrt(2 * 2.4 * Math.max(0, g)); if (n.v > v1) n.v = Math.max(v1, n.v - 6 * dt); n.brakeLight = true; if (g < 0.4) n.v = 0; } else n.brakeLight = false; y1 = c.y + X.roadY(xr, sd, u); f.pitch = Math.atan(X.roadY(xr, sd, u + 1) - X.roadY(xr, sd, u)); f.y = y1; }
    }
    if (sim) for (const o of sim.npcs) if (o !== n && !o.hidden && o.free && o.free.ex && o.free.ex === f.ex && o.dir === n.dir && o.free.d > f.d && o.free.d - f.d < (o.len + n.len) / 2 + 2) n.v = Math.min(n.v, o.v * 0.8);      // 前の車に続いて止まる
    f.x += Math.sin(f.h) * n.v * dt; f.z -= Math.cos(f.h) * n.v * dt; f.y += (y1 - f.y) * Math.min(1, dt * 2); f.d += n.v * dt;
    if (f.d > 150) { n.hidden = true; n.free = null; n.exit = null; n.retry = rand(0.5, 2); }
  }
  // 一般車が曲がる交差点を決める（4台に1台ほど、この先の信号のどれかで）
  function chooseExit(n) {
    n.exit = null; if (Math.random() > 0.26) return;
    const list = RT.SIGNALS.filter(function (g) { const d = (g.s - n.s) * n.dir; return !g.turn && d > 120 && d < 1500 && g.s > 1500; });
    if (list.length) n.exit = list[Math.floor(Math.random() * list.length)];
  }

  // 止まっているバスの後ろの自転車は、バスが出るまで待つ（city.js から）
  function blocksBike(sim, s, dir) {
    for (const n of sim.npcs) {
      if (!n.bus || n.hidden || n.free || n.dir !== dir || (n.bst !== 'pull' && n.bst !== 'stop' && n.bst !== 'wait' && n.bst !== 'merge')) continue;
      const d = (n.s - s) * dir - n.len / 2; if (d > -n.len && d < 5.5) return true;
    }
    return false;
  }
  // そばのバス停に止まっている（扉を開けている）バス
  function atStop(sim, i) { return sim.npcs.find(function (n) { return n.bus === 'route' && !n.hidden && n.stop && n.stop.i === i && n.bst === 'stop'; }) || null; }

  R13.bus = { STOPS: STOPS, KIND: KIND, OFF: OFF, create: create, spawn: spawn, hiddenTick: hiddenTick, tick: tick, aside: aside, passedAside: passedAside, targetX: targetX, lateralRate: lateralRate,
    stopGap: stopGap, seenX: seenX, exitLimit: exitLimit, tryExit: tryExit, freeTick: freeTick, chooseExit: chooseExit, blocksBike: blocksBike, atStop: atStop };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
