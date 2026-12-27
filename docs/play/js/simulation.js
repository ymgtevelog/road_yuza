/* simulation.js — 走行、一般車、追突防止、衝突、燃料、区間確定、保存復元 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, N = R13.nm || function (o) { return o.name; };      // N：画面に出す名前（英語のときは ui）
  const RT = R13.route, RU = R13.rules, J = R13.journey, GA = R13.garage;
  const EV = R13.events || null, RW = R13.roadwork || null, CG = R13.cargo || null, NOPHYS = { acc: 1, brk: 1, hill: 1, lat: 1, fuel: 1 };      // 道の出来事・片側交互通行の工事・運ぶ荷
  const SC = RU.SCORE;

  const DT = 1 / 60;
  const CRUISE = 60 / 3.6;
  const TANK = 5.0;
  const REFUEL_BELOW = 4.85;
  const MAX_SAME = 16, MAX_OPP = 10;
  const SHONAI_S = RT.TUNNELS[0].end, SHONAI_CARS = 2 / 3;      // 庄内の車の数（村山を1とした割合）
  const GASSAN_CARS = [RT.GASSAN.cars.other, RT.GASSAN.cars.winter];      // 月山道路の車の数（ふだん・冬）
  const GRACE = 1.6;
  const REC_DT = 0.5;
  const NPC_TYPES = [
    { kind: 'sedan', len: 4.5, wid: 1.76, hgt: 1.45, w: 5 },
    { kind: 'kei',   len: 3.4, wid: 1.48, hgt: 1.65, w: 4 },
    { kind: 'van',   len: 4.7, wid: 1.80, hgt: 1.95, w: 2 },
    { kind: 'truck', len: 7.6, wid: 2.25, hgt: 2.9,  w: 2 },
    { kind: 'suv',   len: 4.6, wid: 1.85, hgt: 1.70, w: 3 }
  ];
  const NPC_COLORS = ['#f2f2ee', '#1d1f24', '#8a9096', '#c9ccd0', '#7b2a2a', '#2f4f7a', '#e8e0c8', '#5a6b4e', '#b8862e', '#3d6f8f', '#ffffff', '#30343a'];

  function rand(a, b) { return a + Math.random() * (b - a); }
  function hard(v, lo, hi) { return Math.max(0, Math.min(1, (v * 3.6 - lo) / (hi - lo))); }      // 接触の強さ 0〜1（v：速さの差 m/s）
  function pickType() {
    let tot = 0; NPC_TYPES.forEach(function (t) { tot += t.w; });
    let r = Math.random() * tot;
    for (const t of NPC_TYPES) { r -= t.w; if (r <= 0) return t; }
    return NPC_TYPES[0];
  }

  function serviceDepth(s) {
    let best = 0;
    for (const st of RT.STATIONS) {
      const d = Math.abs(s - st.s);
      if (d <= 70) return 1;
      if (d < 110) best = Math.max(best, (110 - d) / 40);
    }
    return best;
  }
  function bayLateral(stS) { return -(RT.halfWidth(stS) + 3.8); }
  const NPC_END = 33790;   // 一般車はここ（十六羅漢岩への右折）より先へは行かない

  function Sim(opts) {
    // opts: { course, driver, car, color, trip(saved) , pastSeg }
    this.course = RT.courseById(opts.trip ? opts.trip.courseId : opts.course);
    this.segments = RT.courseSegments(this.course);
    this.events = [];
    this.hold = null;
    if (opts.trip) this.st = JSON.parse(JSON.stringify(opts.trip));
    else this.st = this._fresh(opts);
    this.car = GA.carById(this.st.carId);
    this.dims = this.car.dims;
    this.npcs = [];
    this.excursion = null;
    this.prevBrake = false;
    this.stopTimer = 0;
    this.stationLock = null;
    this.signalArmed = {};
    this.grace = 0;
    this.shoulder = false;
    this.hornCooldown = 0;
    this.vx = 0;
    this.steer = 0;
    this.saveTimer = 0;
    this.lastViolation = null;
    this.st.season = this.st.season || 'autumn';
    this.st.segResults.forEach(function (r) { const g = this.segments[r.idx]; if (g) r.name = N(g); }, this);      // 言語を変えて続きから走るとき：区間の名前を、いまの言語にそろえる
    this.practice = !!this.course.practice;
    this.weather = RT.weatherAt(this.st.season, this.st.s);
    this.slip = 0;              // 0..1 how much the car is sliding (for HUD/FX)
    // ghost recording: (s, x) every REC_DT seconds of driving time
    this.rec = opts.rec || { dt: REC_DT, s: [], x: [] };
    this.bend = null;           // 通過中のカーブ・右左折（加点の判定用）
    this.tun = null;            // 通過中のトンネル
    this.lastHitS = -1e9;       // 最後に接触した地点
    this.nextRec = this.rec.s.length * REC_DT;
    if (EV && this.st.ev === undefined) { const q = EV.fresh(this.st.season, this.course), s0 = this.st.s; if (q) q.list = q.list.filter(function (e) { return e.s > s0 + 300; }); this.st.ev = q; }      // 以前の版で保存した旅の続き：この先の出来事だけを用意する
    this._initTraffic();
  }

  Sim.prototype._fresh = function (o) {
    const c = this.course;
    const startRegion = RT.regionAt(c.start + 1);
    const lanes = RT.lanesAt(c.start + 10);
    const st = {
      v: 2, tripId: 't' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
      courseId: c.id, driver: o.driver, carId: o.car || 'tourer', colorId: o.color || 'benibana',
      season: o.season || 'autumn', ghost: o.ghost || null,
      startedAt: Date.now(),
      s: c.start + 6, x: RT.lateralOfLane(lanes - 1, 1), speed: 0,
      dur: 100, fuel: TANK, fuelUsed: 0, time: 0,
      score: 0, maxS: c.start + 6,
      bd: { distance: 0, region: 0, pass: 0, signal: 0, souvenir: 0, mission: 0, segment: 0, fuel: 0, complete: 0, penalty: 0, bend: 0 },
      corners: 0,
      regCount: 0, sigCount: 0, camHit: {}, stationsUsed: {}, refuels: 0, gasOuts: 0, wrecks: 0, collisions: 0,
      passes: 0, regions: [startRegion.id], items: [],
      segIdx: 0, segStartTime: 0, segStartFuel: 0, segResults: [],
      missions: o.missions || [], comboDist: 0, maxMult: 1,
      pastSeg: o.pastSeg || {}, finished: false
    };
    if (c.start >= 11990 && c.start < 12100) st.gassan = { wrecks: 0, collisions: 0 };
    st.wild = R13.wildlife ? R13.wildlife.plan(st.season, c, Math.random) : [];       // 沿道の生きもの（wildlife.js）
    st.wildSeen = 0;
    if (R13.imoni) Object.assign(st, R13.imoni.fresh(c, o.cargo !== undefined ? (o.cargo || false) : o.imoni !== false));          // 運ぶ荷と章（imoni.js・cargo.js）
    if (EV) st.ev = EV.fresh(st.season, c);          // 道の出来事（events.js）
    if (c.legs) st.leg = 0;                          // おためし便：いまの場面
    return st;
  };

  Sim.prototype.serialize = function () { return JSON.parse(JSON.stringify(this.st)); };
  Sim.prototype.emit = function (type, data) { const e = data || {}; e.type = type; this.events.push(e); return e; };
  Sim.prototype.drainEvents = function () { const e = this.events; this.events = []; return e; };
  Sim.prototype.multiplier = function () { return J.comboMultiplier(this.st.comboDist); };

  Sim.prototype.addScore = function (pts, key) {
    const st = this.st;
    st.score = Math.max(0, st.score + pts);
    if (key) st.bd[key] = (st.bd[key] || 0) + pts;
  };
  Sim.prototype.penalize = function (pts) {
    const st = this.st;
    st.score = Math.max(0, st.score - pts);   // 得点の下限は0点
    st.bd.penalty += pts;
  };

  Sim.prototype.comboReset = function (reason) {
    const had = this.st.comboDist;
    this.st.comboDist = 0;
    if (had > 50) this.emit('comboReset', { reason: reason, mult: J.comboMultiplier(had) });
  };

  // ---------------------------------------------------------------- traffic
  Sim.prototype._capAt = function (dir, s) {
    const lanes = RT.laneCount(s, dir);
    if (lanes === 0) return 0;                            // 一方通行の対向側
    const one = lanes === 1;
    let cap = dir > 0 ? (one ? MAX_SAME / 2 : MAX_SAME) : (one ? MAX_OPP / 2 : MAX_OPP);
    if (s >= SHONAI_S) cap = Math.round(cap * SHONAI_CARS);           // 庄内（月山トンネルの先）は車を2/3に
    if (RT.inGassan(s)) {                                              // 月山道路：さらに 1/2、冬は 1/5。端数は 900 m ごとに、いる所といない所をつくる
      const c = cap * GASSAN_CARS[this.st.season === 'winter' ? 1 : 0], f = Math.floor(c), h = Math.floor(s / 900) * 0.618 + (dir > 0 ? 0.3 : 0.75); cap = f + (h - Math.floor(h) < c - f ? 1 : 0);
    }
    return this.practice ? Math.ceil(cap / 2) : cap;      // チュートリアルは交通量を半分に
  };
  Sim.prototype._initTraffic = function () {
    this.npcs = [];
    let id = 0;
    for (let i = 0; i < MAX_SAME; i++) this.npcs.push(this._newNpc(id++, 1, i));
    for (let i = 0; i < MAX_OPP; i++) this.npcs.push(this._newNpc(id++, -1, i));
    const ps = this.st.s, B = R13.bus;
    if (B) this.npcs = this.npcs.concat(B.create(this, id));
    if (R13.crossroads) this.npcs = this.npcs.concat(R13.crossroads.create(this, id + 100));      // 交差点の横の道から来る車
    if (EV) this.npcs = this.npcs.concat(EV.create(this, id + 200));                                // 救急車・農機・除雪車など
    this._work = null;
    this.npcs.forEach(function (n) {
      n.hidden = true; if (n.cross || n.ev) return;
      if (n.bus) { if (n.bus === 'route' && n.dir > 0) B.spawn(this, n, true); return; }
      const base = n.dir > 0 ? rand(-180, 820) : rand(60, 950);
      this._spawn(n, ps + base, true);
    }, this);
  };
  Sim.prototype._newNpc = function (id, dir, slot) {
    return { id: id, dir: dir, slot: slot, s: 0, x: 0, lane: 0, v: 0, v0: 0, len: 4.5, wid: 1.76, hgt: 1.45,
      kind: 'sedan', color: '#ffffff', hidden: true, crashed: 0, ignoreUntil: -1, prevAhead: true, passed: false,
      retry: 0, brakeLight: false, blink: 0 };
  };
  Sim.prototype._spawn = function (n, pos, initial) {
    if (pos < -1800 || pos > NPC_END - 20) { n.hidden = true; n.retry = 0.5; return false; }
    if (n.slot >= this._capAt(n.dir, pos)) { n.hidden = true; n.retry = 0.5; return false; }
    if (RT.turnAt(pos) || RT.turnAt(pos + 30) || RT.turnAt(pos - 30)) { n.hidden = true; n.retry = 0.3; return false; }
    if (RW && RW.blocks(this, pos)) { n.hidden = true; n.retry = 0.4; return false; }
    const lanes = RT.laneCount(pos, n.dir);
    const t = (pos > 12000 && pos < 30000 && Math.random() < 0.16) ? NPC_TYPES[3] : pickType();
    // 左側通行：複数車線ではトラックはいちばん左、乗用車も多くは左の車線（右の車線は追い越し・速い車）
    const outer = lanes - 1;
    const lane = lanes <= 1 ? 0 : (t.kind === 'truck' ? outer : (Math.random() < 0.65 ? outer : outer - 1));
    const x = RT.lateralOfLane(lane, n.dir);
    // keep clear of other cars and of the player
    for (const o of this.npcs) {
      if (o === n || o.hidden || o.free || o.dir !== n.dir) continue;
      if (Math.abs(o.s - pos) < 28 && Math.abs(o.x - x) < 2.5) { n.hidden = true; n.retry = 0.3; return false; }
    }
    if (Math.abs(pos - this.st.s) < (initial ? 45 : 160)) { n.hidden = true; n.retry = 0.3; return false; }
    n.kind = t.kind; n.len = t.len; n.wid = t.wid; n.hgt = t.hgt;
    n.color = NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)];
    // トラックは「庄内青果便」「庄内鮮魚便」「庄内米穀便」（庄内平野では米穀便が多め）
    const rice = pos > 18560 ? 0.45 : 0.3;
    const u = Math.random();
    n.livery = t.kind === 'truck' ? (u < rice ? 'beikoku' : (u < rice + (1 - rice) / 2 ? 'seika' : 'sengyo')) : null;
    n.s = pos; n.lane = lane; n.x = x; n.lc = 2; n.u = Math.random();
    if (n.dir > 0) {
      if (t.kind === 'truck') n.v0 = rand(40, 50) / 3.6;
      else if (lanes > 1 && lane < outer) n.v0 = rand(58, 72) / 3.6;
      else n.v0 = rand(43, 57) / 3.6;
    } else n.v0 = rand(46, 62) / 3.6;
    const gf = RT.gassanFlow(this.st.season, pos, n.dir, n.u, t.kind === 'truck');
    n.v = gf != null ? gf / 3.6 : n.v0 * 0.9;
    n.hidden = false; n.crashed = 0; n.ignoreUntil = -1; n.passed = false; n.free = null; n.side = 0;
    n.prevAhead = n.s > this.st.s;
    if (R13.bus) R13.bus.chooseExit(n);
    return true;
  };

  Sim.prototype._updateTraffic = function (dt) {
    const st = this.st, ps = st.s, px = st.x, pv = st.speed;
    const plen = this.dims.len;
    const t = st.time, B = R13.bus;
    for (const n of this.npcs) {
      if (n.cross) continue;
      if (n.ev) { if (n.hidden || EV.move(this, n, dt)) continue; }
      if (n.hidden && n.bus) { B.hiddenTick(this, n, dt); continue; }
      if (!n.hidden && n.free) { B.freeTick(n, dt, this); continue; }         // 交差点を曲がって横の道へ
      if (n.hidden) {
        n.retry -= dt;
        if (n.retry <= 0) {
          let pos;
          if (n.dir > 0) pos = (pv < 9 && Math.random() < 0.5) ? ps - rand(200, 260) : ps + rand(560, 860);
          else pos = ps + rand(660, 960);
          this._spawn(n, pos, false);
        }
        continue;
      }
      const rel = n.s - ps;
      // window management
      if ((n.dir > 0 && (rel < -270 || rel > 940)) || (n.dir < 0 && (rel < -220 || rel > 1050))) {
        n.hidden = true; n.retry = rand(0.1, 1.2); continue;
      }
      // 一方通行の区間・十六羅漢岩への右折の先には入らない（交差点で曲がっていく）
      if (RT.laneCount(n.s, n.dir) === 0 || (n.dir > 0 && n.s > NPC_END) || (n.dir < 0 && RT.laneCount(n.s - 8, n.dir) === 0)) { n.hidden = true; n.retry = rand(0.5, 1.5); continue; }
      // per-position cap (only drop when far from the player so cars never vanish in view)
      if (n.slot >= this._capAt(n.dir, n.s) && (rel < -150 || rel > 650)) { n.hidden = true; n.retry = 0.5; continue; }
      const rx = EV && !n.ev && !(n.bus && n.bst !== 'run') ? EV.react(this, n) : null;                  // 救急車にゆずる・自転車や故障車をよける

      if (B && n.bus) B.tick(this, n, dt);

      if (n.crashed > 0) {
        n.crashed -= dt;
        n.v = Math.max(0, n.v - 8 * dt);
        n.s += n.dir * n.v * dt;
        const edge = RT.edgeW(n.s, n.dir > 0 ? -1 : 1) + 0.8;
        n.x += (n.dir > 0 ? -1 : 1) * 1.6 * dt;
        n.x = Math.max(-edge, Math.min(edge, n.x));
        if (n.crashed <= 0 && Math.abs(rel) > 120) { n.hidden = true; n.retry = 1; }
        else if (n.crashed <= 0) n.crashed = 0.5;
        continue;
      }
      // merge when the lane ends ahead
      const lanesAhead = Math.max(1, Math.min(RT.laneCount(n.s + n.dir * 380, n.dir), RT.laneCount(n.s + n.dir * 200, n.dir), RT.laneCount(n.s, n.dir)));
      if (n.lane >= lanesAhead) {
        const tgt = lanesAhead - 1;
        const tx = RT.lateralOfLane(tgt, n.dir);
        let clear = true;
        for (const o of this.npcs) {
          if (o === n || o.hidden || o.free || o.dir !== n.dir) continue;
          if (Math.abs(o.x - tx) < 1.8 && Math.abs(o.s - n.s) < 14) { clear = false; break; }
        }
        // 自分の車が横を走っている間は、割りこまずに速度を落とし、うしろに入る
        const beside = n.dir > 0 && Math.abs(px - tx) < 2.2 && Math.abs(ps - n.s) < (plen + n.len) / 2 + 7;
        if (beside) { n.give = 0.5; n.blink = 0.6; n.side = 1; }
        else if (clear || RT.edgeW(n.s, n.dir > 0 ? -1 : 1) < (n.lane + 0.75) * RT.LANE_W) { n.lane = tgt; n.blink = 2.5; n.side = 1; }
      }
      // 左側通行：追い越しが終わったら左の車線へ戻る。遅い車に追いついたら、右の車線が空いていれば追い越す
      n.lc = (n.lc || 0) - dt;
      if (rx && rx.outer && n.lane < RT.laneCount(n.s, n.dir) - 1) { n.lane = RT.laneCount(n.s, n.dir) - 1; n.blink = 2.4; n.side = -1; n.lc = 5; }
      if (n.lc <= 0 && !n.ev && n.lane === Math.round(Math.abs(n.x) / RT.LANE_W - 0.5)) {
        const here = Math.min(RT.laneCount(n.s, n.dir), RT.laneCount(n.s + n.dir * 150, n.dir)), outer = here - 1;
        const nearCross = RT.turnAt(n.s + n.dir * 40) || RT.SIGNALS.some(function (sg) { const d = (sg.s - n.s) * n.dir; return d > -10 && d < 45; });
        const laneFree = function (self, lane, back, ahead) {
          const lx = RT.lateralOfLane(lane, n.dir);
          for (const o of self.npcs) { if (o === n || o.hidden || o.free || o.dir !== n.dir) continue; const d = (o.s - n.s) * n.dir; if (Math.abs(o.x - lx) < 2.0 && d > -back && d < ahead) return false; }
          if (n.dir > 0) { const d = ps - n.s; if (Math.abs(px - lx) < 2.0 && d > -back && d < ahead) return false; }
          return true;
        };
        const leaderIn = function (self, lane) {
          const lx = RT.lateralOfLane(lane, n.dir); let best = null;
          for (const o of self.npcs) { if (o === n || o.hidden || o.free || o.dir !== n.dir || Math.abs(o.x - lx) > 1.6) continue; const d = (o.s - n.s) * n.dir; if (d > 0 && (!best || d < best.d)) best = { d: d, v: o.v }; }
          return best;
        };
        if (!nearCross && here >= 2) {
          if (n.lane < outer) {
            const ld = leaderIn(this, outer);
            if ((!ld || ld.d > 45 || ld.v > n.v0 - 1.5) && laneFree(this, outer, 14, 22)) { n.lane = outer; n.blink = 2.4; n.side = -1; n.lc = 4; }
          } else if (n.kind !== 'truck' && n.kind !== 'bus') {
            const ld = leaderIn(this, n.lane);
            if (ld && ld.d < 32 && ld.v < n.v0 - 3 && laneFree(this, n.lane - 1, 18, 30)) { n.lane = n.lane - 1; n.blink = 2.4; n.side = 1; n.lc = 5; }
          }
        }
      }
      let lxl = RT.lateralOfLane(n.lane, n.dir); if (RW) lxl = RW.laneX(this, n, lxl); if (rx) lxl += rx.dx; if (this.wind) lxl += this.wind.push * 0.22;
      const txl = n.ev ? EV.targetX(this, n, lxl) : (B && n.bus ? B.targetX(n, lxl) : lxl);
      const dxl = txl - n.x, rl = B ? B.lateralRate(n) : 1.4, mv = Math.max(-rl * dt, Math.min(rl * dt, dxl));
      n.x += mv; n.vl = (n.vl || 0) + ((dt > 0 ? mv / dt : 0) - (n.vl || 0)) * Math.min(1, dt * 5);      // 横へ動く速さ（車体の向きに使う）
      if (n.blink > 0) n.blink -= dt;

      // leader search
      const front = n.s + n.dir * n.len / 2;
      let gap = 1e9, lv = 0, s0 = 4;
      for (const o of this.npcs) {
        if (o === n || o.hidden || o.free || o.dir !== n.dir) continue;
        if (o.ev && EV.passable(o) && !n.ev) continue;                                     // 路肩の自転車・故障車は、よけて通る
        if (n.ev === 'cyclist' && o.ev !== 'cyclist') continue;
        if (Math.abs((o.bus && B ? B.seenX(o) : o.x) - n.x) > 2.3) continue;
        const d = (o.s - n.s) * n.dir;
        if (d <= 0) continue;
        const g = d - (o.len + n.len) / 2;
        if (g < gap) { gap = g; lv = o.v; s0 = 4; }
      }
      if (n.dir > 0 && t >= n.ignoreUntil && Math.abs(px - n.x) < 2.3 && ps > n.s) {
        // 自車を障害物として認識し、少なくとも約7 mの車間を保つ
        const g = (ps - n.s) - (plen + n.len) / 2;
        if (g < gap) { gap = g; lv = pv; s0 = 7.2; }
      }
      if (B && n.bus) { const g = B.stopGap(n); if (g != null && g < gap) { gap = Math.max(0.05, g); lv = 0; s0 = 0.35; } }      // バス停
      if (RW) { const g = RW.stopGap(this, n, front); if (g != null && g < gap) { gap = g; lv = 0; s0 = 0.8; } }                    // 片側交互通行の信号
      // signals
      for (const sg of RT.SIGNALS) {
        const line = n.dir > 0 ? sg.s - 1.5 : sg.s + 24.5;
        const dist = (line - front) * n.dir;
        if (dist < 0 || dist > 130) continue;
        const state = RT.signalState(sg, t);
        if (state === 2 || (state === 1 && dist > n.v * n.v / 8 + 2)) {
          const g = dist;
          if (g < gap) { gap = g; lv = 0; s0 = 0.8; }
        }
        break;
      }
      // IDM
      const heavy = n.kind === 'truck' || n.kind === 'bus', flow = RT.gassanFlow(this.st.season, n.s, n.dir, n.u == null ? 0.5 : n.u, heavy);
      let v0 = flow != null ? (n.ev ? Math.min(n.v0, flow / 3.6) : flow / 3.6) : n.v0 * (1 - 0.25 * RT.weatherAt(this.st.season, n.s).w);   // 月山道路は決めた流れで。ほかの道では、悪天候のとき速度を落とす
      if (flow == null) {
      // カーブ・右左折の手前では推奨速度まで落とす（月山道路のトラックはさらにゆっくり）
      for (let q = 0; q <= 60; q += 20) { const lim = RT.cruiseKmhAt(n.s + n.dir * q, true) / 3.6; if (lim < v0) v0 = lim * (n.kind === 'truck' || n.kind === 'bus' ? 0.9 : 1); }
      // 上り坂のトラック：勾配3%を超えると速度が落ちる（登坂車線で追い越すチャンス）
      if (n.kind === 'truck') { const gr = RT.gradeAt(n.s) * n.dir; if (gr > 0.03) v0 = Math.min(v0, Math.max(28, 46 - (gr - 0.03) * 600) / 3.6); }
      if (n.kind === 'bus') { const gr = RT.gradeAt(n.s) * n.dir; if (gr > 0.03) v0 = Math.min(v0, Math.max(42, 56 - (gr - 0.03) * 420) / 3.6); }
      }
      if (B && n.exit) { const lim = B.exitLimit(n); if (lim != null && lim < v0) v0 = Math.max(2.5, lim); }
      if (RW) { const lim = RW.limit(this, n); if (lim != null && lim < v0) v0 = lim; }
      if (rx && rx.v < v0) v0 = rx.v;
      if (n.give > 0) { n.give -= dt; if (pv > 5) v0 = Math.min(v0, Math.max(2.5, pv - 3.2)); }
      if (this.wind && this.wind.k === 'blizzard') v0 *= 1 - 0.38 * this.wind.vis;                   // 地吹雪：ほかの車も速度を落とす
      const v = n.v;
      const a0 = 1.6, b = 2.6, T = 1.25;
      const sStar = s0 + Math.max(0, v * T + v * (v - lv) / (2 * Math.sqrt(a0 * b)));
      let acc = a0 * (1 - Math.pow(v / v0, 4));
      if (gap < 1e8) acc -= a0 * Math.pow(sStar / Math.max(0.1, gap), 2);
      acc = Math.max(-9, Math.min(a0, acc));
      n.brakeLight = acc < -0.6 || n.v < 0.3;
      n.v = Math.max(0, v + acc * dt);
      if (gap < 0.3 && n.v > lv) n.v = Math.min(n.v, lv);
      if (n.bus && (n.bst === 'stop' || n.bst === 'wait')) { n.v = 0; n.brakeLight = n.bst === 'stop'; }
      n.s += n.dir * n.v * dt;
      if (B && n.exit) B.tryExit(n);
    }
    if (R13.crossroads) R13.crossroads.tick(this, dt);
  };

  // ---------------------------------------------------------------- helpers
  Sim.prototype.leftLimit = function (s) {
    const hw = RT.halfWidth(s);
    return -(hw + RT.SHOULDER - 0.9 + serviceDepth(s) * 4.8);
  };
  Sim.prototype.rightLimit = function (s) { return RT.halfWidthR(s) + RT.SHOULDER - 0.9; };

  Sim.prototype.isBrakeNecessary = function () {
    const st = this.st, v = st.speed, R = Math.min(300, RU.brakeLookahead(v) / Math.max(0.5, (CG ? CG.phys(st) : NOPHYS).brk));      // 重い荷のときは、早めのブレーキも「必要」とみる
    if (EV && EV.needBrake(this)) return true;
    if (RW && RW.active(this)) { const d = RT.WORK.t1 - st.s; if (d > 0 && d < R + 130) return true; }
    const pf = st.s + this.dims.len / 2;
    for (const n of this.npcs) {
      if (n.cross && !n.hidden) { const g = n.s - n.wid / 2 - pf; if (g > -1 && g < R && Math.abs(n.x - st.x) < n.len / 2 + 5) return true; continue; }      // 交差点を横切る車
      if (n.hidden || n.free) continue;
      if (Math.abs((n.bus && R13.bus ? R13.bus.seenX(n) : n.x) - st.x) > 2.4) continue;
      const g = (n.s - n.len / 2) - pf;
      if (g > -1 && g < R) return true;
    }
    for (const sg of RT.SIGNALS) {
      const d = sg.s - pf;
      if (d > 0 && d < R && RT.signalState(sg, st.time) !== 0) return true;
    }
    for (const w of RT.SWITCHES) { const d = w.s - st.s; if (d > 0 && d < R) return true; }
    const bd = RT.nextBend(st.s, R);
    if (bd && v * 3.6 > bd.adv + 2) return true;            // カーブ・右左折の手前の減速
    if (this.course.end - st.s < R) return true;
    for (const s2 of RT.STATIONS) if (Math.abs(st.s - s2.s) <= 200) return true;
    return false;
  };

  Sim.prototype._violation = function (kind) {
    const st = this.st;
    st.regCount++;
    this.comboReset(kind);
    const near = !!(EV && EV.patrolNear(this)), caught = near || RU.regCaught(st.regCount); if (near) EV.caughtByPatrol(this);      // パトカーの前では、1回目でも取締り
    this.emit('violation', { kind: kind, count: st.regCount, caught: caught });
    if (caught) this._police(kind === 'hamidashi' ? JE('はみ出し禁止違反', 'Crossed the center line where it is not allowed') : JE('追い越し禁止違反', 'Passed in a no-passing zone'), SC.PEN_REG);
    this.requestSave = true;
  };
  // まちなかで歩く人・自転車に接触（人の動きは描画側の city.js が持つので、そこから呼ばれる）
  Sim.prototype.pedestrianHit = function (kind) {
    const st = this.st;
    if (this.hold || (this.pedGrace || 0) > 0 || st.finished) return false;
    this.pedGrace = 4;
    st.pedHits = (st.pedHits || 0) + 1;
    st.collisions++;
    st.dur = Math.max(0, st.dur - 5);
    if (this.bend) this.bend.clean = false;
    if (this.tun) this.tun.clean = false;
    this.comboReset('pedestrian');
    this.emit('violation', { kind: 'pedestrian', who: kind, caught: true });
    this._police(kind === 'bike' ? JE('自転車との接触事故', 'Hit a cyclist') : JE('歩行者との接触事故', 'Hit a pedestrian'), SC.PEN_PEDESTRIAN);
    return true;
  };
  Sim.prototype._police = function (reason, penalty) {
    this.penalize(penalty);
    this.st.speed = 0;
    this.vx = 0;
    this.hold = { type: 'police', reason: reason, penalty: penalty, t: 3.0 };
    this.emit('police', { reason: reason, penalty: penalty });
    this.requestSave = true;
  };

  Sim.prototype._missionDone = function (id) {
    const st = this.st;
    for (const m of st.missions) {
      if (m.id === id && !m.done) {
        m.done = true;
        this.addScore(J.MISSION_BONUS, 'mission');
        this.emit('mission', { mission: m });
        this.requestSave = true;
      }
    }
  };

  Sim.prototype._finalizeSegment = function () {
    const st = this.st;
    const seg = this.segments[st.segIdx];
    if (!seg) return;
    const time = st.time - st.segStartTime;
    const used = st.fuelUsed - st.segStartFuel;
    const kmpl = used > 0 ? (seg.length / 1000) / used : Infinity;
    const past = (st.pastSeg[st.segIdx] || []).map(function (r) { return r.time; });
    const tb = RU.segmentTimeBonus(time, seg.length, past, seg.region);
    const fb = RU.fuelBonus(kmpl);
    this.addScore(tb.bonus, 'segment');
    this.addScore(fb, 'fuel');
    const res = { idx: st.segIdx, name: N(seg), length: seg.length, time: time, std: tb.std, stdOk: tb.stdOk,
      rank: tb.rank, provisional: tb.provisional, timeBonus: tb.bonus, kmpl: kmpl, fuelBonus: fb, totalBonus: tb.bonus + fb,
      pastCount: past.length };
    st.segResults.push(res);
    if (R13.records && !this.practice) R13.records.recordSegment(st.driver, st.courseId, st.segIdx, res);
    this.emit('segment', { result: res });
    if (kmpl >= 8) this._missionDone('fuel');
    st.segIdx++;
    st.segStartTime = st.time;
    st.segStartFuel = st.fuelUsed;
    this.requestSave = true;
  };

  Sim.prototype._enterRegion = function (region) {
    const st = this.st;
    const isNewTrip = st.regions.indexOf(region.id) < 0;
    let isNewZukan = false;
    if (R13.records && !this.practice) isNewZukan = R13.records.stamp(region.id);
    if (isNewTrip) {
      st.regions.push(region.id);
      this.addScore(SC.NEW_REGION, 'region');
      this._missionDone('town');
    }
    this.emit('region', { region: region, bonus: isNewTrip ? SC.NEW_REGION : 0, newStamp: isNewZukan });
    this.requestSave = true;
  };

  Sim.prototype.startStamp = function () {
    // 出発地域のスタンプ（加点なし）
    const r = RT.regionAt(this.course.start + 1);
    if (R13.records && !this.practice) R13.records.stamp(r.id);
  };

  Sim.prototype.checkpointS = function () {
    const r = RT.regionAt(this.st.s);
    if (this.course.legs) return this.course.legs[this.st.leg || 0].a + 6;
    return Math.max(r.start, this.course.start) + 6;
  };

  Sim.prototype._returnToMain = function (s) {
    const st = this.st;
    st.s = s;
    const lanes = RT.lanesAt(s);
    st.x = RT.lateralOfLane(lanes - 1, 1);
    st.speed = 0; this.vx = 0;
    this.excursion = null;
    this.stopTimer = 0;
    // clear cars standing on the restart point
    for (const n of this.npcs) {
      if (!n.hidden && Math.abs(n.s - s) < 30) { n.hidden = true; n.retry = 0.5; }
      if (!n.hidden) n.prevAhead = n.s > st.s;
    }
    st.maxS = Math.max(st.maxS, st.s);
  };

  // resolve a hold (called by the game after its overlay finishes)
  Sim.prototype.resolveHold = function () {
    const h = this.hold; this.hold = null;
    if (!h) return;
    const st = this.st;
    if (h.type === 'wreck') {
      this.penalize(SC.PEN_CHECKPOINT);
      st.dur = 100;
      const cp = this.checkpointS();
      this._returnToMain(cp);
      for (const n of this.npcs) { n.hidden = true; n.retry = rand(0, 0.6); }
      this.grace = GRACE;
    } else if (h.type === 'gasout') {
      st.fuel = 1.0;   // 救援車から1 Lの応急給油
    } else if (h.type === 'service') {
      this._returnToMain(h.returnS);
    } else if (h.type === 'leg') {                     // おためし便：次の場面へ（走りながらつなぐ）
      const L = this.course.legs[h.to]; st.leg = h.to;
      this._returnToMain(L.a + 2); st.speed = L.v / 3.6; st.x = RT.lateralOfLane(RT.lanesAt(L.a + 2) - 1, 1);
      this.bend = null; this.tun = null; this.signalArmed = {}; this.lastHitS = -1e9; this.slosh = null; this.wind = null; st.wave = 0; this.prevBrake = false;
      this._initTraffic(); this.weather = RT.weatherAt(st.season, st.s); this.grace = 0.8;
      this._enterRegion(RT.regionAt(st.s));
    }
    this.requestSave = true;
  };

  // 道の駅のご当地クイズ：停車中（service hold）に1問だけ答えられる。正解で +300 点。
  Sim.prototype.answerQuiz = function (qid, correct) {
    const h = this.hold, st = this.st;
    if (!h || h.type !== 'service' || !h.quiz || h.quizAnswered) return null;
    h.quizAnswered = true;
    st.quiz = st.quiz || { n: 0, ok: 0 };
    st.quiz.n++;
    let isNew = false, pts = 0;
    if (correct) {
      st.quiz.ok++;
      pts = SC.QUIZ;
      this.addScore(pts, 'quiz');
      if (R13.records && !this.practice) isNew = R13.records.quizCorrect(qid);
    }
    this.requestSave = true;
    return { correct: !!correct, pts: pts, isNew: isNew };
  };

  // ---------------------------------------------------------------- main step
  // input: { accel, brake, steer (-1..1) }
  Sim.prototype.step = function (input, dt) {
    dt = dt || DT;
    const st = this.st;
    if (this.hold || st.finished) return;
    const car = this.car;
    let accel = !!input.accel, brake = !!input.brake;
    if (accel && brake) accel = false;   // 両方を押した場合はブレーキ優先

    st.time += dt;
    if (st.time >= this.nextRec) {
      this.rec.s.push(Math.round(st.s * 10) / 10); this.rec.x.push(Math.round(st.x * 100) / 100);
      this.nextRec += REC_DT;
    }
    if (this.grace > 0) this.grace -= dt;
    if (this.pedGrace > 0) this.pedGrace -= dt;
    if (this.hornCooldown > 0) this.hornCooldown -= dt;

    // brake edge: necessary or not
    if (brake && !this.prevBrake && st.speed > 0.5) {
      const necessary = this.isBrakeNecessary();
      const kmh = st.speed * 3.6;
      if (!necessary && kmh >= 60) this.comboReset('brake');
      if (!necessary && kmh >= 90) {
        for (const n of this.npcs) {
          if (n.hidden || n.free || n.dir < 0 || n.crashed > 0) continue;
          if (Math.abs(n.x - st.x) > 2.0) continue;
          const g = (st.s - this.dims.len / 2) - (n.s + n.len / 2);
          if (g >= -0.5 && g <= 25) { n.ignoreUntil = st.time + 2.0; this.emit('tailgate', {}); }
        }
      }
    }
    this.prevBrake = brake;

    // weather / grip (夏の雷雨・冬の降雪区間は滑りやすい)
    this.weather = RT.weatherAt(st.season, st.s);
    let grip = this.weather.grip;
    if (EV) {
      this.wind = EV.windAt(st.season, st.s, st.time, st.speed);                                      // 庄内町の横風・地吹雪
      if (this.wind && this.wind.k === 'blizzard') grip *= 1 - 0.20 * this.wind.e;
      if (grip < 0.99 && EV.plowGrip(this)) grip = Math.min(1, grip + 0.24);                          // 除雪車のうしろは、少し滑りにくい
    }
    const ph = CG ? CG.phys(st) : NOPHYS;                                                             // 荷の重さ

    // longitudinal
    const vmax = car.vmaxKmh / 3.6;
    // 坂道：下りは速度が出やすくブレーキが利きにくい、上りは速度が落ちやすい（ゲーム用に重力の影響を強調）
    const grade = RT.gradeAt(st.s);
    this.grade = grade;
    const down = Math.max(0, -grade), up = Math.max(0, grade);
    const ag = -9.8 * grade * 3.0 * ph.hill;
    let cr = RT.cruiseKmhAt(st.s, !!input.assist, st.season === 'winter') / 3.6;
    if (input.assist && !brake && !accel) {      // 🔰 アシスト：ペダルを離すと、次の信号の青に間に合う速さに合わせる
      const pf = st.s + this.dims.len / 2;
      for (const sg of RT.SIGNALS) { const d = sg.s - pf; if (d > 18 && d < 450) { const ad = RT.greenAdvice(sg, st.time, d); if (ad && ad.wait) cr = Math.min(cr, Math.max(24, ad.hi - 1.5) / 3.6); } if (d > 0) break; }
    }
    this.cruise = cr;
    let v = st.speed, a, ae = 0;
    if (brake) a = -12 * ph.brk * Math.max(0.3, Math.pow(grip, 1.1)) * (1 - Math.min(0.35, down * 7));   // 雪道で約2倍、下り坂でさらに伸びる
    else if (accel) {
      a = 6 * ph.acc * car.accel * (0.35 + 0.65 * grip) * (1 - Math.min(0.3, up * 4));               // ホイールスピン・上り坂
      const near = (vmax - v) / (0.18 * vmax);
      if (near < 1) a *= Math.max(0, near);
    } else {
      // ペダルを離すと60 km/hへ。下り坂ではエンジンブレーキが重力に負けて速度が上がる
      // 右左折の手前は自動で徐行し、🔰操舵アシストがオンのときは標識のあるカーブの推奨速度まで下げる
      if (cr < CRUISE - 0.1 && v > cr) ae = -2.8 - Math.max(0, ag);
      else if (v < cr) ae = 3.5 * (0.45 + 0.55 * ph.acc) * (0.5 + 0.5 * grip); else if (v > cr) ae = -3 * (1 - Math.min(0.9, down * 27)); else ae = 0;
      a = ae;
    }
    if (!brake || v > 0.3) a += ag;
    if (brake && v <= 0.3) a = Math.min(a, 0);                // 止まっている間はブレーキで坂でも動かない
    const hw = RT.halfWidth(st.s), hwR = RT.halfWidthR(st.s);
    const depth = serviceDepth(st.s);
    const offRoad = (st.x < -hw - 0.2 && depth <= 0) || st.x > hwR + 0.2;
    if (offRoad && v > 30 / 3.6) a -= 4;
    let nv = v + a * dt;
    if (!brake && !accel) {
      if (v < cr && nv > cr && ag <= ae) nv = cr;
      if (v > cr && nv < cr) nv = cr;
    }
    if (nv > vmax) nv = vmax;
    if (nv < 0) nv = 0;
    st.speed = nv;
    const d = nv * dt;
    const prevS = st.s;
    st.s += d;

    // lateral (steering)
    let steer = Math.max(-1, Math.min(1, input.steer || 0));
    const k = RT.curvature(st.s);
    // 遠心方向への流れ：カーブではいつも少し外へふくらむ（ハンドルで支える）。
    // 横方向の加速度が限界（乾いた路面で約2.9 m/s²）を超えるとタイヤが滑って大きく流れ、ハンドルも利きにくくなる。
    const aLat = k * nv * nv, aLim = 2.9 * (0.35 + 0.65 * grip) / (0.45 + 0.55 * ph.lat), push = this.wind ? this.wind.push : 0;
    const over = Math.max(0, Math.abs(aLat) - aLim);
    const drift = -(aLat * 0.5 * ph.lat + Math.sign(aLat) * over * 3.2 + aLat * (1 - grip) * 1.7);
    const authority = over > 0 ? Math.max(0.35, aLim / Math.abs(aLat)) : 1;
    this.overGrip = over;
    if (input.assist) {
      // 操舵アシスト：入力が小さいときは自車側の車線中央へ戻し、流れも打ち消す
      if (Math.abs(steer) < 0.12) {
        const lanesA = Math.min(RT.lanesAt(st.s), RT.lanesAt(st.s + 120));
        let best = null;
        const inW = RW && RW.active(this) && RW.inside(st.s, 14);                          // 工事の区間：通り道（対向車線）の中心へ
        for (let i = 0; i < lanesA; i++) { let lx = RT.lateralOfLane(i, 1); if (inW) lx = RW.assistX(this, lx, st.s, nv); if (best === null || Math.abs(lx - st.x) < Math.abs(best - st.x)) best = lx; }
        const want = (best - st.x) * (inW ? 1.15 : 0.45) - this.vx * 0.12 - drift * 0.18 - push * 0.9;
        steer = Math.max(-0.55, Math.min(0.55, want / (5.2 * car.turn * Math.max(0.2, Math.min(1, nv / 7)))));
      } else {
        steer = Math.max(-1, Math.min(1, steer - drift * 0.08));
      }
    }
    this.steer = steer;
    const vx0 = this.vx;
    const lowSpeed = Math.min(1, nv / 7);
    const targetVx = steer * 5.2 * car.turn * lowSpeed * authority;
    const response = 9 * (0.18 + 0.82 * grip * grip);     // 滑りやすいとハンドルの効きが遅れる
    this.vx += (targetVx - this.vx) * Math.min(1, dt * response);
    this.vx += drift * dt;
    this.slip = Math.min(1, Math.abs(drift) / 1.5 + (1 - grip) * (brake && nv > 8 ? 0.6 : 0));
    st.x += (this.vx + push) * dt;
    const latFeel = -(aLat + (this.vx - vx0) / dt * 0.35);            // 車の中の物が横へ寄る力（右が＋）
    const ll = this.leftLimit(st.s), rl = this.rightLimit(st.s);
    if (st.x < ll) { st.x = ll; this.vx = 0; }
    if (st.x > rl) { st.x = rl; this.vx = 0; }

    if (R13.imoni) R13.imoni.tick(this, dt, (nv - v) / dt, latFeel, prevS);

    // fuel
    const used = RU.fuelUse(car.fuel * ph.fuel, nv, d, dt, accel, brake);
    st.fuel -= used; st.fuelUsed += used;

    // distance score (only for new ground), combo distance
    if (st.s > st.maxS) {
      const gain = st.s - st.maxS;
      st.maxS = st.s;
      this.addScore(gain * SC.PER_METER * this.multiplier(), 'distance');
    }
    const multBefore = this.multiplier();
    st.comboDist += d;
    const multAfter = this.multiplier();
    if (multAfter > multBefore) { this.emit('combo', { mult: multAfter }); st.maxMult = Math.max(st.maxMult, multAfter); }
    if (multAfter >= 1.1) this._missionDone('combo');
    for (const m of st.missions) if (m.id === 'careful' && !m.done && st.comboDist >= m.target) this._missionDone('careful');

    // shoulder driving
    if (offRoad) {
      st.dur = Math.max(0, st.dur - 4.5 * dt);
      if (!this.shoulder) { this.comboReset('shoulder'); this.emit('shoulder', {}); }
      this.shoulder = true;
    } else this.shoulder = false;
    // 左のタイヤが路肩のランブルストリップスに乗っている（音と振動で知らせるだけ）
    const tyre = st.x - this.dims.wid / 2, hwl = RT.halfWidth(st.s);
    this.onRumble = !offRoad && st.speed > 5 && tyre < -hwl - 0.1 && tyre > -hwl - 1.4 && RT.rumbleAt(st.s);

    if (RW) RW.tick(this, dt, prevS);
    this._updateTraffic(dt);
    if (EV) EV.tick(this, dt, prevS, offRoad);
    this._collisions();
    this._overtaking();
    this._bends(prevS, offRoad);
    // 絶景ポイント
    if (st.s > prevS) {
      for (let i = 0; i < RT.VISTAS.length; i++) {
        const v = RT.VISTAS[i];
        if (v.s <= prevS || v.s > st.s || !RT.inCourse(this.course, v.s)) continue;
        st.vistaSeen = st.vistaSeen || [];
        if (st.vistaSeen.indexOf(i) >= 0) continue;
        st.vistaSeen.push(i);
        const clean = st.comboDist >= 300;
        if (clean) {
          this.addScore(SC.VISTA, 'vista'); st.vistas = (st.vistas || 0) + 1;
          for (const m of st.missions) if (m.id === 'vista' && !m.done && ++m.n >= m.target) this._missionDone('vista');
        }
        this.emit('vista', { vista: v, pts: clean ? SC.VISTA : 0 });
      }
      // 沿道の生きもの：そばを通ると「発見」
      if (st.wild && R13.wildlife) for (const a of st.wild) {
        if (a.seen || a.s - 15 <= prevS || a.s - 15 > st.s) continue;
        a.seen = true;
        const K = R13.wildlife.KINDS[a.kind];
        this.addScore(K.pts, 'wild'); st.wildSeen = (st.wildSeen || 0) + 1;
        for (const m of st.missions) if (m.id === 'wild' && !m.done && ++m.n >= m.target) this._missionDone('wild');
        this.emit('wildlife', { kind: a.kind, name: K.name, icon: K.icon, note: K.note, pts: K.pts, n: a.n });
      }
    }
    this._signals(prevS);
    this._cameras(prevS);
    this._stations(dt);

    // region boundary / goal
    if (!this.hold) {
      const c = this.course;
      if (st.s >= c.end) {
        this._finish();
        return;
      }
      if (c.legs) {
        const i = st.leg || 0;
        if (i < c.legs.length - 1 && st.s >= c.legs[i].b) { this._finalizeSegment(); this.hold = { type: 'leg', from: i, to: i + 1 }; this.emit('leg', { from: i, to: i + 1 }); return; }
      } else for (const r of RT.REGIONS) {
        if (prevS < r.start && st.s >= r.start && r.start > c.start && r.start < c.end) {
          this._finalizeSegment();
          this._enterRegion(r);
        }
      }
    }

    // durability / fuel
    if (!this.hold && st.dur <= 0) {
      st.dur = 0; st.speed = 0; st.wrecks++;
      if (R13.imoni) R13.imoni.bump(this, 15);
      this.hold = { type: 'wreck', checkpoint: this.checkpointS() };
      this.emit('wreck', {});
      this.requestSave = true;
    } else if (!this.hold && st.fuel <= 0) {
      st.fuel = 0; st.speed = 0; st.gasOuts++;
      this.penalize(SC.PEN_GASOUT);
      this.comboReset('gasout');
      this.hold = { type: 'gasout' };
      this.emit('gasout', {});
      this.requestSave = true;
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 8) { this.saveTimer = 0; this.requestSave = true; }
  };

  Sim.prototype._collisions = function () {
    const st = this.st, L = this.dims.len, W = this.dims.wid;
    for (const n of this.npcs) {
      if (n.cross) {                                       // 赤信号で入った交差点で、横切ってきた車と
        if (!R13.crossroads.overlap(this, n)) continue; const f = hard(Math.hypot(st.speed, n.v), 10, 45), dmg = Math.round(10 + 30 * f); n.crashed = 2.2; n.v = 0; if (this.grace > 0) continue;
        st.dur = Math.max(0, st.dur - dmg); st.speed *= 0.3; st.collisions++; this.lastHitS = st.s; if (this.bend) this.bend.clean = false; this.grace = GRACE; this.comboReset('crash'); if (R13.imoni) R13.imoni.bump(this, 4 + 7 * f); this.emit('collision', { dir: 0, damage: dmg, light: f < 0.25 }); this.requestSave = true; continue;
      }
      if (n.hidden || n.free || n.crashed > 0) continue;
      const ds = n.s - st.s, dx = n.x - st.x;
      // horn when an oncoming car is on a collision course
      if (n.dir < 0 && this.hornCooldown <= 0 && Math.abs(dx) < 2.0 && ds > 10 && ds < 70) {
        this.hornCooldown = 3; this.emit('horn', { s: n.s });
      }
      if (Math.abs(ds) >= (L + n.len) / 2 - 0.05 || Math.abs(dx) >= (W + n.wid) / 2 - 0.05) continue;
      // overlap
      if (n.ev === 'ambulance') { if (ds > 0) { st.s = n.s - (L + n.len) / 2 - 0.05; st.speed = Math.min(st.speed, n.v); } else { n.s = st.s - (L + n.len) / 2 - 0.05; n.v = Math.min(n.v, st.speed); } continue; }      // 救急車とは、ぶつからずに速さだけ合わせる
      if (n.ev === 'cyclist') { if (this.pedestrianHit('bike')) { n.hidden = true; n.retry = 1e9; } continue; }
      // ぶつかった強さ：2台の速さの差で決める（同じ向き：8 km/h 以下は軽い接触、40 km/h 以上は最大。対向車：15〜70 km/h）
      const f = n.dir > 0 ? hard(Math.abs(st.speed - n.v), 8, 40) : hard(st.speed + n.v, 15, 70);
      if (n.dir > 0) {
        if (ds > 0) { st.s = n.s - (L + n.len) / 2 - 0.05; }
        else { n.s = st.s - (L + n.len) / 2 - 0.05; n.v = Math.min(n.v, st.speed * 0.5); n.ignoreUntil = -1; }
      } else {
        n.crashed = 2.5;
      }
      if (this.grace <= 0) {
        const dmg = Math.round(n.dir > 0 ? 4 + 30 * f : 10 + 40 * f);
        st.dur = Math.max(0, st.dur - dmg);
        if (n.dir > 0) { const soft = ds > 0 ? Math.min(st.speed, n.v * 0.9) : st.speed; st.speed = soft + (st.speed * 0.3 - soft) * f; } else st.speed *= 0.3;      // 軽い接触では、あまり失速しない
        if (n.dir > 0 && ds > 0) n.v = Math.max(n.v, st.speed + 1);
        st.collisions++;
        this.lastHitS = st.s;
        if (this.bend) this.bend.clean = false;
        if (this.tun) this.tun.clean = false;
        this.grace = GRACE;
        this.comboReset('crash');
        if (R13.imoni) R13.imoni.bump(this, n.dir > 0 ? 1.5 + 7.5 * f : 4 + 10 * f);
        this.emit('collision', { dir: n.dir, damage: dmg, light: f < 0.25 });
        this.requestSave = true;
      }
    }
  };

  Sim.prototype._overtaking = function () {
    const st = this.st;
    const inOpp = st.x > 0 && RT.oppLanesAt(st.s) > 0 && !(RW && RW.active(this) && RW.inside(st.s, 26));      // 一方通行の右側は路肩（対向車線ではない）。工事の区間は、対向車線が通り道
    if (inOpp && !this.excursion) this.excursion = { counted: false, pending: [] };
    const ex = this.excursion;
    if (inOpp && ex && !ex.counted && RT.isYellow(st.s) && RT.lanesAt(st.s) >= 2) {
      ex.counted = true;               // はみ出しは同じ対向車線への進入中に重複計上しない
      this._violation('hamidashi');
    }
    for (const n of this.npcs) {
      if (n.hidden || n.dir < 0) continue;
      const nowAhead = n.s > st.s;
      if (n.free || n.ev === 'ambulance' || n.ev === 'cyclist' || n.ev === 'broken') { n.prevAhead = nowAhead; continue; }
      if (n.prevAhead && !nowAhead && !n.passed && n.crashed <= 0 && Math.abs(n.x - st.x) > 1.2) {
        n.passed = true;
        const bad = inOpp && RT.isYellow(st.s) && RT.lanesAt(st.s) === 1;
        if (n.ev && EV) EV.passed(this, n, !bad);                                         // 農機・除雪車
        if (n.bus && R13.bus.aside(n) && !inOpp) R13.bus.passedAside(this, n);          // バス停に止まっているバスの横
        else if (inOpp && ex) ex.pending.push({ id: n.id, illegal: bad, truck: n.livery, bus: n.bus });
        else {
          const tb = n.livery ? SC.PASS_TRUCK : 0;
          this.addScore(SC.PASS_SAME + tb, 'pass');
          st.passes++;
          const climbing = RT.lanesAt(st.s) === 2 && RT.oppLanesAt(st.s) === 1;   // 登坂車線
          this.emit('pass', { kind: climbing ? 'climb' : 'same', pts: SC.PASS_SAME + tb, truck: n.livery, bus: n.bus });
          if (climbing) this._missionDone('climb');
          if (n.livery) { st.trucks = (st.trucks || 0) + 1; this._missionDone('truck'); }
        }
      } else if (!n.prevAhead && nowAhead && ex) {
        ex.pending = ex.pending.filter(function (p) { return p.id !== n.id; });
        if (n.passed) n.passed = false;
      }
      n.prevAhead = nowAhead;
    }
    if (!inOpp && ex) {
      // 自車側へ戻った
      for (const p of ex.pending) {
        if (p.illegal) { if (!ex.counted) this._violation('overtake'); }
        else if (!ex.counted) {
          const tb = p.truck ? SC.PASS_TRUCK : 0;
          this.addScore(SC.PASS_ONCOMING + tb, 'pass');
          st.passes++;
          this.emit('pass', { kind: 'oncoming', pts: SC.PASS_ONCOMING + tb, truck: p.truck, bus: p.bus });
          if (p.truck) { st.trucks = (st.trucks || 0) + 1; this._missionDone('truck'); }
        }
      }
      this.excursion = null;
    }
  };

  // カーブ・右左折・トンネル・合流・月山道路の加点
  Sim.prototype._bends = function (prevS, offRoad) {
    const st = this.st, kmh = st.speed * 3.6;
    const laneOut = st.x > 0.15 && RT.oppLanesAt(st.s) > 0;            // 中央線を越えた
    const edgeOut = offRoad || st.x < -RT.halfWidth(st.s) - 0.1 || st.x > RT.halfWidthR(st.s) + 0.1;
    // カーブ・右左折に入った
    if (!this.bend) {
      for (const cv of RT.CURVES) {
        if (!cv.adv) continue;
        if (prevS < cv.start && st.s >= cv.start && RT.inCourse(this.course, cv.c)) { this.bend = { cv: cv, entry: kmh, max: kmh, clean: true }; break; }
      }
    }
    const b = this.bend;
    if (b) {
      b.max = Math.max(b.max, kmh);
      if (laneOut || edgeOut || this.overGrip > 1.2) b.clean = false;
      if (st.s >= b.cv.end) {
        const cv = b.cv;
        if (cv.turn) {
          const ok = b.clean && b.max <= 30;
          if (ok) { this.addScore(SC.TURN, 'bend'); this._missionDone('turn'); }
          this.emit('turn', { ok: ok, name: N(cv), dir: cv.dir, pts: ok ? SC.TURN : 0, fast: b.max > 30 });
        } else {
          const ok = b.clean && b.entry <= cv.adv + 5 && b.max <= cv.adv + 10;
          if (ok) {
            this.addScore(SC.CORNER, 'bend');
            st.corners = (st.corners || 0) + 1;
            for (const m of st.missions) if (m.id === 'corner' && !m.done) { m.n = (m.n || 0) + 1; if (m.n >= m.target) this._missionDone('corner'); }
          }
          this.emit('corner', { ok: ok, adv: cv.adv, pts: ok ? SC.CORNER : 0, fast: b.entry > cv.adv + 5 || b.max > cv.adv + 10 });
        }
        this.bend = null;
      }
    }
    // トンネル
    for (const t of RT.TUNNELS) {
      if (prevS < t.start && st.s >= t.start && RT.inCourse(this.course, t.start)) this.tun = { t: t, clean: true };
    }
    if (this.tun) {
      if (laneOut || edgeOut) this.tun.clean = false;
      if (st.s >= this.tun.t.end) {
        if (this.tun.clean) { this.addScore(SC.TUNNEL, 'bend'); this.emit('tunnel', { name: N(this.tun.t), pts: SC.TUNNEL }); }
        this.tun = null;
      }
    }
    // 合流（車線減少の地点を、直前 300 m に接触・路肩走行なしで通過）
    for (const w of RT.SWITCHES) {
      if (w.to >= w.from) continue;
      if (prevS < w.s && st.s >= w.s && st.s - this.lastHitS > 300 && !offRoad && RT.inCourse(this.course, w.s)) {
        this.addScore(SC.MERGE, 'bend');
        this.emit('merge', { pts: SC.MERGE, climb: w.from === 2 && w.to === 1 && RT.oppLanesAt(w.s - 1) === 1 });
      }
    }
    // 月山道路（西川町・鶴岡市）を事故なしで走りきった
    if (prevS < 12000 && st.s >= 12000) st.gassan = { wrecks: st.wrecks, collisions: st.collisions };
    if (prevS < 21000 && st.s >= 21000 && st.gassan && RT.inCourse(this.course, 12000)) {
      if (st.wrecks === st.gassan.wrecks && st.collisions === st.gassan.collisions) {
        this.addScore(SC.GASSAN, 'bend');
        this.emit('gassan', { pts: SC.GASSAN });
      }
      st.gassan = null;
    }
  };

  Sim.prototype._signals = function (prevS) {
    const st = this.st;
    const half = this.dims.len / 2;
    const pf0 = prevS + half, pf1 = st.s + half;
    const inBay = st.x < -RT.halfWidth(st.s) - 1.0;
    for (const sg of RT.SIGNALS) {
      const d = sg.s - pf1;
      const state = RT.signalState(sg, st.time);
      if (st.speed < 0.4 && d >= -0.5 && d <= 45 && state === 2) this.signalArmed[sg.id] = true;
      if (pf0 < sg.s && pf1 >= sg.s) {
        if (inBay) continue;   // 駐車枠内の移動は除外
        if (state === 2) {
          st.sigCount++;
          this.comboReset('signal');
          const near = !!(EV && EV.patrolNear(this)), caught = near || RU.signalCaught(st.sigCount); if (near) EV.caughtByPatrol(this);
          this.emit('violation', { kind: 'signal', count: st.sigCount, caught: caught });
          if (caught) this._police(JE('信号無視', 'Ran a red light'), SC.PEN_SIGNAL);
          this.requestSave = true; st.wave = 0;
        } else if (this.signalArmed[sg.id]) {
          st.wave = 0;
          this.addScore(SC.SIGNAL_WAIT, 'signal');
          this.emit('signalBonus', { pts: SC.SIGNAL_WAIT });
          this._missionDone('signal');
        } else if (state === 0) {
          // グリーンウェーブ：赤で止まらずに、青で通過した信号が続くほど加点
          st.wave = (st.wave || 0) + 1; st.waveBest = Math.max(st.waveBest || 0, st.wave);
          if (st.wave >= 2) { const pts = Math.min(SC.WAVE_MAX, SC.WAVE * (st.wave - 1)); this.addScore(pts, 'wave'); this.emit('wave', { n: st.wave, pts: pts }); }
          if (st.wave >= 3) this._missionDone('wave');
        } else st.wave = 0;
        delete this.signalArmed[sg.id];
      }
    }
  };

  Sim.prototype._cameras = function (prevS) {
    const st = this.st;
    const pf0 = prevS + this.dims.len / 2, pf1 = st.s + this.dims.len / 2;
    for (const c of RT.CAMERAS) {
      if (pf0 < c.s && pf1 >= c.s) {
        const kmh = st.speed * 3.6;
        if (kmh > RT.CAMERA_TRIGGER_KMH && !st.camHit[c.id]) {
          st.camHit[c.id] = true;
          this.comboReset('camera');
          this.emit('violation', { kind: 'camera', kmh: kmh, caught: true });
          this._police(JE('速度超過（自動速度取締り ', 'Speeding (speed camera, ') + Math.round(kmh) + JE(' km/h）', ' km/h)'), SC.PEN_CAMERA);
        } else {
          this.emit('cameraPass', { kmh: kmh, ok: kmh <= RT.CAMERA_TRIGGER_KMH });
        }
      }
    }
  };

  Sim.prototype._stations = function (dt) {
    const st = this.st;
    let inside = null;
    for (const s2 of RT.STATIONS) {
      if (!RT.inCourse(this.course, s2.s)) continue;
      if (Math.abs(st.s - s2.s) <= 70 && Math.abs(st.x - bayLateral(s2.s)) <= 1.6) { inside = s2; break; }
    }
    if (!inside) { this.stopTimer = 0; this.stationLock = null; return; }
    if (this.stationLock === inside.id) return;
    if (st.speed * 3.6 < 3) this.stopTimer += dt; else this.stopTimer = 0;
    if (this.stopTimer < 1.0) return;
    this.stopTimer = 0;
    this.stationLock = inside.id;
    const ret = inside.s + 90;
    if (inside.type === 'fuel') {
      if (st.fuel < REFUEL_BELOW) {
        const before = st.fuel;
        st.fuel = TANK; st.refuels++;
        this._missionDone('refuel');
        this.hold = { type: 'service', station: inside, kind: 'fuel', added: TANK - before, returnS: ret };
        this.emit('refuel', { station: inside, added: TANK - before });
      } else this.emit('serviceInfo', { text: JE('燃料はほぼ満タンです', 'Your tank is almost full') });
    } else {
      if (!st.stationsUsed[inside.id]) {
        st.stationsUsed[inside.id] = true;
        st.items.push(inside.item);
        this.addScore(SC.SOUVENIR, 'souvenir');
        const before = st.dur;
        st.dur = Math.min(100, st.dur + 20);
        let isNew = false;
        if (R13.records && !this.practice) isNew = R13.records.collect(inside.item);
        this._missionDone('souvenir');
        this.hold = { type: 'service', station: inside, kind: 'eki', item: inside.item, newItem: isNew,
          repaired: st.dur - before, returnS: ret, quiz: !this.practice && !!(R13.quiz && R13.quiz.forStation(inside.id).length) };
        this.emit('souvenir', { station: inside, item: inside.item, isNew: isNew });
      } else this.emit('serviceInfo', { text: JE('この旅ではすでに立ち寄り済みです', 'You have already stopped here on this trip') });
    }
    this.requestSave = true;
  };

  Sim.prototype._finish = function () {
    const st = this.st;
    this._finalizeSegment();
    if (R13.imoni) R13.imoni.finish(this);
    const bonus = this.course.full ? SC.COMPLETE_FULL : SC.COMPLETE_CHALLENGE;
    this.addScore(bonus, 'complete');
    st.finished = true;
    st.finalScore = Math.floor(st.score);
    this.hold = { type: 'goal' };
    this.emit('goal', { score: st.finalScore, time: st.time });
  };

  // ---------------------------------------------------------------- HUD helpers
  Sim.prototype.info = function () {
    const st = this.st, c = this.course;
    const region = RT.regionAt(st.s);
    const out = { region: region, lanes: RT.lanesAt(st.s), oneWay: RT.isOneWay(st.s) };
    const bd = RT.nextBend(st.s, 320);
    out.bend = bd ? { d: Math.max(0, bd.start - st.s), inside: st.s >= bd.start, adv: bd.adv, right: bd.right, turn: !!bd.turn, name: N(bd) || '', loop: !!bd.loop } : null;
    out.climb = RT.lanesAt(st.s) === 2 && RT.oppLanesAt(st.s) === 1;
    out.tunnel = RT.tunnelAt(st.s);
    // next region or goal
    let next = null;
    for (const r of RT.REGIONS) if (r.start > st.s && r.start < c.end) { next = r; break; }
    out.nextName = next ? N(next) : JE('ゴール', 'Goal');
    out.nextDist = next ? next.start - st.s : c.end - st.s;
    if (c.legs) { const i = st.leg || 0, l = c.legs[i + 1]; out.nextName = l ? JE(l.name.replace(/を抜けて$/, ''), l.short) : JE('ゴール', 'Goal'); out.nextDist = c.legs[i].b - st.s; }
    out.remain = RT.courseLength(c) - RT.courseDist(c, st.s);
    out.progress = Math.max(0, Math.min(1, RT.courseDist(c, st.s) / RT.courseLength(c)));
    // signal ahead
    out.signal = null;
    for (const sg of RT.SIGNALS) {
      const d = sg.s - (st.s + this.dims.len / 2);
      if (d > -2 && d < 480) { out.signal = { d: d, state: RT.signalState(sg, st.time), id: sg.id,
        remain: signalRemain(sg, st.time), adv: d > 18 ? RT.greenAdvice(sg, st.time, d) : null, wave: st.wave || 0 }; break; }
    }
    const sw = RT.nextSwitch(st.s);
    out.laneReduce = (sw && sw.to < sw.from && sw.s - st.s < 650) ? { d: sw.s - st.s, from: sw.from, to: sw.to } : null;
    out.laneAdd = (sw && sw.to > sw.from && sw.s - st.s < 300) ? { d: sw.s - st.s } : null;
    out.yellow = RT.isYellow(st.s);
    out.yellowAhead = !out.yellow && RT.isYellow(st.s + 150);
    out.camera = null;
    for (const cm of RT.CAMERAS) { const d = cm.s - st.s; if (d > 0 && d < 700) { out.camera = { d: d, done: !!st.camHit[cm.id] }; break; } }
    out.eki = out.fuelStop = null;            // この先 1.5 km までの、まだ寄っていない道の駅と、給油所
    for (const s2 of RT.STATIONS) {
      const d = s2.s - st.s, k = s2.type === 'eki' ? 'eki' : 'fuelStop';
      if (out[k] || d <= -70 || d >= 1500 || !RT.inCourse(c, s2.s) || (k === 'eki' && st.stationsUsed[s2.id])) continue;
      out[k] = { st: s2, d: d };
    }
    out.segTime = st.time - st.segStartTime;
    const seg = this.segments[st.segIdx];
    out.segStd = seg ? RT.standardTime(seg.length, seg.region) : 0;
    const segFuel = st.fuelUsed - st.segStartFuel;
    const segDist = seg ? Math.max(0, st.s - seg.start) : 0;
    out.segKmpl = (segFuel > 0.002 && segDist > 300) ? Math.min(99.9, (segDist / 1000) / segFuel) : null;
    out.mult = this.multiplier();
    out.missionsDone = st.missions.filter(function (m) { return m.done; }).length;
    out.offRoad = this.shoulder;
    return out;
  };

  function signalRemain(sg, t) {
    const p = ((t + sg.offset) % sg.cycle + sg.cycle) % sg.cycle;
    if (p < sg.green) return sg.green - p;
    if (p < sg.green + sg.yellow) return sg.green + sg.yellow - p;
    return sg.cycle - p;
  }

  R13.Sim = Sim;
  R13.sim = { DT: DT, TANK: TANK, CRUISE: CRUISE, serviceDepth: serviceDepth, bayLateral: bayLateral, NPC_TYPES: NPC_TYPES };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
