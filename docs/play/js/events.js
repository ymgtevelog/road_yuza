/* events.js — 道の出来事。2〜3 km ごとに、旅のたびに組み合わせの変わる場面に出会う（計算だけ。Node でも動く）。
   ・後ろから来る救急車：左へ寄って徐行し、道をゆずる。ほかの車も左へ寄る
   ・前をゆっくり走る農機（トラクター、秋はコンバイン）と、冬の除雪車。うしろに車が並ぶと、路肩へ寄ってゆずってくれる
   ・路肩の故障車、ツーリングの自転車（間をあけるか、ゆっくり）、パトカー（近くでの違反は、その場で取締り）
   ・庄内町の風：春〜秋は「清川だし」の横風、冬は地吹雪（防雪柵の切れ目で急に吹きつける）
   片側交互通行の工事は roadwork.js。車は sim.npcs の中の1台（n.ev＝種類）として動き、車間・信号・カーブの速さは一般車と同じ。
   描くのは events-view.js。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, RT = R13.route; if (!RT) return;
  const PTS = { ambulance: 300, tractor: 100, combine: 100, plow: 150, broken: 100, cyclist: 100, patrol: 150, wind: 200, blizzard: 200, work: 200 };
  // v：走る速さ km/h、lead：何 m 手前まで来たら現れるか
  const KIND = {
    ambulance: { name: JE('救急車', 'Ambulance'),     icon: '🚑', len: 5.6, wid: 1.9,  hgt: 2.6,  color: '#ffffff', lead: 0 },
    tractor:   { name: JE('トラクター', 'Tractor'), icon: '🚜', len: 3.9, wid: 1.9,  hgt: 2.65, color: '#c8382a', v: [17, 21], lead: 460 },
    combine:   { name: JE('コンバイン', 'Combine'), icon: '🌾', len: 4.9, wid: 2.1,  hgt: 2.6,  color: '#d8452c', v: [14, 17], lead: 460 },
    plow:      { name: JE('除雪車', 'Snowplow'),     icon: '❄', len: 8.4, wid: 2.55, hgt: 3.3,  color: '#f0b41e', v: [36, 41], lead: 420 },
    broken:    { name: JE('故障車', 'Stalled car'),     icon: '⚠', len: 4.5, wid: 1.76, hgt: 1.45, color: '#7f9bb0', v: [0, 0],   lead: 430 },
    cyclist:   { name: JE('自転車', 'Cyclist'),     icon: '🚴', len: 1.8, wid: 0.62, hgt: 1.75, color: '#2f7fd0', v: [18, 22], lead: 400, n: 2 },
    patrol:    { name: JE('パトカー', 'Police car'),   icon: '🚓', len: 4.9, wid: 1.8,  hgt: 1.62, color: '#f4f4f2', v: [50, 53], lead: 430 }
  };
  const SLOW = { tractor: 1, combine: 1, plow: 1 }, SIDE = { broken: 1, cyclist: 1 };

  // 場面を置く所：[はじめ, おわり, 置ける種類]。信号・右左折・道の駅・トンネル・急カーブをさけた、まっすぐな所
  const SLOTS = [
    [3150, 3450, 'tractor cyclist broken patrol plow'],
    [5150, 5450, 'ambulance tractor cyclist broken plow'],
    [7130, 7300, 'patrol broken'],
    [9640, 9850, 'tractor cyclist plow'],
    [11310, 11500, 'ambulance patrol broken cyclist'],
    [12560, 12680, 'ambulance cyclist plow'],
    [18840, 18930, 'patrol broken plow'],      // 月山道路には、農機を出さない
    [20820, 20880, 'ambulance patrol broken'],
    [27430, 27500, 'ambulance patrol broken'],
    [28480, 28620, 'tractor cyclist patrol plow'],
    [31130, 31280, 'tractor cyclist broken plow']
  ];
  const MAX = { ambulance: 2, tractor: 3, plow: 4, broken: 2, cyclist: 2, patrol: 2 }, MAX_W = { ambulance: 2, plow: 4, broken: 3, patrol: 3 };      // 冬は種類が少ないので、少し多めに
  function rand(a, b) { return a + Math.random() * (b - a); }

  // 1回の旅で出会う出来事。となり合う場面が同じ種類にならないように選ぶ
  function plan(season, course, rnd) {
    rnd = rnd || Math.random; const winter = season === 'winter', out = [];
    if (course.practice) return out;
    if (course.legs) return course.trial ? [{ k: 'ambulance', s: course.legs[1].a + 30, st: 0 }] : out;
    const slots = SLOTS.filter(function (q) { return q[0] > course.start + 120 && q[1] < course.end - 480; }), pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
    const can = slots.map(function (q) { return q[2].split(' ').filter(function (k) { return winter ? k !== 'tractor' && k !== 'cyclist' : k !== 'plow'; }); });
    const wantAmb = can.some(function (c) { return c.indexOf('ambulance') >= 0; });
    let best = null;
    for (let t = 0; t < 200 && !best; t++) {
      const n = {}, L = []; let prev = null, bad = false;
      for (let i = 0; i < slots.length && !bad; i++) {
        const c = can[i].filter(function (k) { return k !== prev && (n[k] || 0) < (winter ? MAX_W : MAX)[k]; }); if (!c.length) { bad = true; break; }
        const k = pick(c); n[k] = (n[k] || 0) + 1; prev = k; L.push(k);
      }
      if (!bad && (!wantAmb || n.ambulance)) best = L;
    }
    if (!best) best = can.map(pick);
    best.forEach(function (k, i) { const q = slots[i]; out.push({ k: k === 'tractor' && season === 'autumn' && rnd() < 0.55 ? 'combine' : k, s: Math.round(q[0] + (q[1] - q[0]) * rnd()), st: 0 }); });
    // 毎回同じ数にならないように、長い旅では1つ減らすことがある（救急車は残す）
    if (out.length >= 9 && rnd() < 0.5) { const L = out.filter(function (e, i) { return e.k !== 'ambulance' && !(out[i - 1] && out[i + 1] && out[i - 1].k === out[i + 1].k); }); if (L.length) out.splice(out.indexOf(pick(L)), 1); }
    return out;
  }
  function fresh(season, course, rnd) { const list = plan(season, course, rnd); return course.practice ? null : { list: list, n: 0, ok: 0 }; }

  // ---------------------------------------------------------------- 車を用意する（この旅で出る種類だけ）
  function create(sim, id) {
    const E = sim.st.ev, N = sim._evN = {}, out = []; sim._amb = null; if (!E) return out;
    E.list.forEach(function (e) {
      if (N[e.k]) return; const K = KIND[e.k]; N[e.k] = [];
      for (let i = 0; i < (K.n || 1); i++) {
        const n = sim._newNpc(id++, 1, -1); n.ev = e.k; n.kind = e.k; n.evI = i; n.len = K.len; n.wid = K.wid; n.hgt = K.hgt; n.color = e.k === 'cyclist' ? ['#2f7fd0', '#d8452c'][i % 2] : K.color; n.livery = null; n.hidden = true; n.retry = 1e9;
        N[e.k].push(n); out.push(n); if (e.k === 'ambulance') sim._amb = n;
      }
    });
    return out;
  }
  // 道の上に置く。ほかの車と重ならない所まで、少しずつ先へずらす
  function put(sim, n, s, v) {
    const out = RT.lanesAt(s) - 1; let q = s;
    for (let t = 0; t < 8; t++) { const busy = sim.npcs.some(function (o) { return o !== n && !o.hidden && !o.free && !o.cross && o.dir > 0 && !(o.ev === n.ev) && Math.abs(o.s - q) < (o.len + n.len) / 2 + 9 && Math.abs(o.x - RT.lateralOfLane(out, 1)) < 2.6; }); if (!busy) break; q += 16; }
    n.s = q; n.lane = Math.max(0, RT.lanesAt(q) - 1); n.v0 = v; n.v = v; n.hidden = false; n.retry = 1e9; n.crashed = 0; n.ignoreUntil = -1; n.passed = false; n.free = null; n.exit = null; n.side = 0; n.blink = 0; n.lc = 1e9; n.aside = 0; n.follow = 0; n.age = 0; n.prevAhead = n.s > sim.st.s;
    n.x = targetX(sim, n, RT.lateralOfLane(n.lane, 1)); return n;
  }
  function begin(sim, e) {
    const st = sim.st, K = KIND[e.k], L = sim._evN && sim._evN[e.k]; if (!L || !L.length || !L[0].hidden) { e.st = 3; return; }
    e.st = 1; e.t = 0; e.q = 0;
    if (e.k === 'ambulance') {
      const n = L[0]; put(sim, n, Math.max(0, st.s - 165), 20); n.s = st.s - 165; n.x = RT.lanesAt(n.s) > 1 ? RT.lateralOfLane(0, 1) : -0.3; n.lane = 0; n.push = 0; n.done = false;
      say(sim, { k: e.k, what: 'start', text: JE('🚑 後ろから救急車　左へ寄って、ゆっくり', '🚑 Ambulance behind you! Move left and slow down'), cls: 'minus' }); return;
    }
    const v = rand(K.v[0], K.v[1]) / 3.6; L.forEach(function (n, i) { put(sim, n, st.s + K.lead + i * 4.2, v); });
  }
  function say(sim, o) { sim.emit('road', o); }
  function hide(n) { n.hidden = true; n.retry = 1e9; n.free = null; }
  // 出来事の結果。ok：true＝ていねいに通れた、false＝もうひといき、null＝数えない
  function end(sim, e, ok, text) {
    if (e.st >= 2) return; const E = sim.st.ev; e.st = 2; e.ok = ok;
    if (ok != null) { E.n++; if (ok) { E.ok++; reward(sim, e.k, text); } else say(sim, { k: e.k, what: 'ng', text: text, cls: 'info' }); }
    sim.requestSave = true;
  }
  function reward(sim, k, text) {
    const p = PTS[k]; sim.addScore(p, 'event'); for (const m of sim.st.missions) if (m.id === 'event' && !m.done && ++m.n >= m.target) sim._missionDone('event');
    say(sim, { k: k, what: 'ok', pts: p, text: text, cls: 'plus' });
  }

  // ---------------------------------------------------------------- 毎回の計算（simulation.js の1歩ごと）
  function tick(sim, dt, prevS, off) {
    const st = sim.st, E = st.ev; if (!E || sim.practice) return;
    for (const e of E.list) {
      if (e.st === 1 && sim._evN && sim._evN[e.k] && sim._evN[e.k][0].hidden && !(e.t > 0)) e.st = st.s < e.s ? 0 : 3;      // 途中から再開した旅：車がまだいない
      if (e.st === 0) { if (st.s > e.s - KIND[e.k].lead && st.s < e.s + 120) begin(sim, e); else if (st.s >= e.s + 120) e.st = 3; }
      else if (e.st === 1) { e.t += dt; run(sim, e, dt); }
    }
    windTick(sim, dt, prevS, off);
  }
  function run(sim, e, dt) {
    const st = sim.st, L = sim._evN[e.k], n = L[0]; if (n.hidden) { end(sim, e, null); return; }
    const gap = n.s - st.s - (n.len + sim.dims.len) / 2, kmh = st.speed * 3.6;
    if (e.k === 'ambulance') { ambulance(sim, e, n, gap, dt); return; }
    if (e.k === 'patrol') {
      // パトカーの近く：違反なしで 18 秒走れば「安全運転」。速度超過が続くと、その場で取締り
      if (Math.abs(n.s - st.s) < 120) {
        e.q += dt; if (kmh > 72) { e.f = (e.f || 0) + dt; if (e.f > 1.6 && !sim.hold) { end(sim, e, null); n.siren = 6; sim._police(JE('速度超過（パトカーの前で ', 'Speeding (in front of a police car, ') + Math.round(kmh) + JE(' km/h）', ' km/h)'), R13.rules.SCORE.PEN_CAMERA); return; } } else e.f = 0;
        if (e.q > 18) { end(sim, e, true, JE('🚓 パトカーのそばで安全運転', '🚓 Safe driving near the police car')); return; }
      }
      if (n.s - st.s < -160) end(sim, e, e.q > 6 ? true : null, JE('🚓 パトカーを安全に追い越し', '🚓 Passed the police car safely')); return;
    }
    if (SLOW[e.k]) {
      if (gap > 0 && gap < 120) n.follow += dt;
      if (e.k === 'plow' && gap > 8 && gap < 80) { e.q += dt; if (e.q > 11 && !e.g) { e.g = 1; end(sim, e, true, JE('❄ 除雪車のうしろを、落ち着いて走った', '❄ Stayed calm behind the snowplow')); return; } }
      return;                                                               // 追い越したときの判定は passed()
    }
    // 故障車・自転車：横を通るあいだの速さと間（最後の1台で判定）
    const last = L[L.length - 1];
    L.forEach(function (o) { const ds = Math.abs(o.s - st.s); if (ds < (o.len + sim.dims.len) / 2 + 0.6) { const g = Math.abs(o.x - st.x) - (o.wid + sim.dims.wid) / 2; e.g = Math.min(e.g == null ? 9 : e.g, g); e.v = Math.max(e.v || 0, kmh); } });
    if (st.s - last.s > (last.len + sim.dims.len) / 2 + 2 && e.g != null) {
      const g = e.g, v = e.v || 0;
      if (e.k === 'broken') end(sim, e, v <= 46 && g > 0.5, v <= 46 && g > 0.5 ? JE('⚠ 故障車の横を、ゆっくり通過', '⚠ Eased past the stalled car') : JE('故障車の横は、40 km/h くらいまで落とそう', 'Slow to about 40 km/h beside a stalled car'));
      else if (g < 0.75 && v > 38) { sim.comboReset('bike'); end(sim, e, false, JE('⚠ 自転車に近すぎ！　1.5 m 以上あけよう', '⚠ Too close to the cyclist! Leave at least 1.5 m')); }
      else end(sim, e, g >= 1.35 || v <= 31, g >= 1.35 || v <= 31 ? JE('🚴 自転車との間をあけて追い抜き', '🚴 Gave the cyclists plenty of room') : JE('自転車とは 1.5 m 以上あけるか、30 km/h 以下で', 'Leave cyclists at least 1.5 m, or pass at 30 km/h or less'));
    }
  }
  // 農機・除雪車・パトカーを追い越した（simulation.js の追い越しの判定から）。clean：反則なし
  function passed(sim, n, clean) {
    const E = sim.st.ev, e = E && E.list.find(function (q) { return q.k === n.ev && q.st === 1; }); if (!e || !SLOW[n.ev]) return;
    const g = Math.abs(n.x - sim.st.x) - (n.wid + sim.dims.wid) / 2, kmh = sim.st.speed * 3.6;
    if (!clean) { end(sim, e, false, JE('追い越し禁止の所では、ゆずってくれるまで待とう', 'In a no-passing zone, wait until they let you by')); return; }
    if (n.aside) end(sim, e, true, KIND[n.ev].icon + JE(' ゆずってもらった！　ありがとう', ' They let you by. Thank you!'));
    else if (g > 0.55 && kmh < 66) end(sim, e, true, KIND[n.ev].icon + ' ' + KIND[n.ev].name + JE('を、ていねいに追い越し', ' passed with care'));
    else end(sim, e, false, JE('追い越しは、間をあけて落ち着いて', 'Pass calmly and leave plenty of room'));
  }

  // ---------------------------------------------------------------- 救急車
  function ambulance(sim, e, n, gap, dt) {
    const st = sim.st, back = -gap - (n.len + sim.dims.len);                 // back：自分の車のうしろから、救急車の前まで
    if (!n.done) {
      const near = back < 60, two = RT.lanesAt(st.s) > 1, left = two ? st.x < RT.lateralOfLane(0, 1) - 1.6 : st.x < -2.15;
      e.left = left; if (near && !left && st.speed > 1) n.push += dt;
      if (n.push > 5 && !e.w) { e.w = 1; say(sim, { k: e.k, what: 'tip', text: JE('🚑 救急車「左へ寄って、ゆずってください」', '🚑 Ambulance: “Please move to the left and let us through”'), cls: 'minus' }); }
      if (n.s > st.s) { n.done = true; const ok = left && st.speed * 3.6 <= 46; end(sim, e, ok, ok ? JE('🚑 救急車に道をゆずった！', '🚑 You let the ambulance through!') : (left ? JE('救急車が来たら、もう少しゆっくり', 'For an ambulance, slow down a little more') : JE('救急車が来たら、左へ寄ろう', 'For an ambulance, move to the left'))); e.st = 1; }      // 見えなくなるまでは走らせておく
    } else if (n.s - st.s > 560) { hide(n); e.st = 2; }
    if (e.t > 75 && !n.done) { end(sim, e, false, JE('救急車が来たら、左へ寄ろう', 'For an ambulance, move to the left')); hide(n); }
  }
  // 救急車の動き：1車線の道ではまん中寄り、2車線以上では右の車線を通る。前がふさがっていれば待ち、対向車がいなければ右から抜く
  function ambMove(sim, n, dt) {
    const st = sim.st, t = st.time, two = RT.lanesAt(n.s) > 1 && RT.lanesAt(n.s + 70) > 1; let tx = two ? RT.lateralOfLane(0, 1) : -0.28, v0 = 22.4;
    const near = [], add = function (s, x, v, len, wid, me) { const d = s - n.s; if (d > -3 && d < 130) near.push({ d: d, x: x, v: v, len: len, wid: wid, me: me }); };
    add(st.s, st.x, st.speed, sim.dims.len, sim.dims.wid, true); let onc = 1e9;
    for (const o of sim.npcs) { if (o === n || o.hidden || o.free || o.cross) continue; if (o.dir > 0) add(o.s, o.x, o.v, o.len, o.wid, false); else if (o.s > n.s - 6) onc = Math.min(onc, o.s - n.s); }
    const hits = function (o, x) { return Math.abs(o.x - x) < (o.wid + n.wid) / 2 + 0.2; }, open = function (x, far) { return !near.some(function (o) { return o.d < far && hits(o, x); }); };
    // 自分の車には、しばらく待ってもらう。ほかの車は、すぐに抜いてよい
    const wait = near.some(function (o) { return o.me && !n.done && n.push < 11 && o.d < 60 && hits(o, tx); });
    if (!two && !wait && onc > 170 && !open(tx, 46)) tx = open(1.0, 46) ? 1.0 : 1.95; else if (!two && n.x > 0.4 && !open(-0.28, 9)) tx = n.x;
    for (let q = 0; q <= 60; q += 20) v0 = Math.min(v0, RT.cruiseKmhAt(n.s + q, true) * 1.3 / 3.6);
    for (const sg of RT.SIGNALS) { const d = sg.s - n.s - n.len / 2; if (d > -26 && d < 70 && RT.signalState(sg, t) !== 0) v0 = Math.min(v0, d > 0 ? Math.sqrt(30 + 5 * d) : 6); }      // 赤信号の交差点は、ゆっくり入る
    if (n.done) v0 = Math.max(v0, 13);
    let gap = 1e9, lv = 0; near.forEach(function (o) { if (o.d <= 0 || !(hits(o, tx) || hits(o, n.x))) return; const g = o.d - (o.len + n.len) / 2; if (g < gap) { gap = g; lv = o.v; } });
    if (tx > 0.4 && onc < 90) { gap = Math.min(gap, onc * 0.4); lv = 0; }
    const v = n.v, a0 = 2.6, s1 = 6 + Math.max(0, v * 0.9 + v * (v - lv) / (2 * Math.sqrt(a0 * 3.4))); let a = a0 * (1 - Math.pow(v / v0, 4)); if (gap < 1e8) a -= a0 * Math.pow(s1 / Math.max(0.2, gap), 2);
    a = Math.max(-9, Math.min(a0, a)); n.v = Math.max(0, v + a * dt); if (gap < 1 && n.v > lv) n.v = Math.max(0, lv); n.brakeLight = a < -0.8; n.s += n.v * dt;
    const mv = Math.max(-2.1 * dt, Math.min(2.1 * dt, tx - n.x)); n.x += mv; n.vl = (n.vl || 0) + ((dt > 0 ? mv / dt : 0) - (n.vl || 0)) * Math.min(1, dt * 5); n.lane = 0;
  }

  // ---------------------------------------------------------------- 一般車との関わり（simulation.js の車の計算から）
  // 横の目標位置：農機は左寄り、自転車と故障車は路肩
  function targetX(sim, n, lx) {
    const e = RT.edgeW(n.s, -1);
    if (n.ev === 'cyclist') return -(e + 0.62); if (n.ev === 'broken') return -(e + 1.28);
    if (n.ev === 'tractor' || n.ev === 'combine') return n.aside ? -(e + 1.12) : lx - 0.42; if (n.ev === 'plow') return n.aside ? -(e + 1.0) : lx - 0.1;
    return lx;
  }
  // 出来事の車のうち、一般車と同じ計算をしないもの。true を返したら、そこで終わり
  function move(sim, n, dt) {
    const st = sim.st, rel = n.s - st.s; n.age += dt; if (rel < -300 || rel > 940) { hide(n); return true; }
    if (n.ev === 'ambulance') { ambMove(sim, n, dt); return true; }
    n.lane = Math.max(0, Math.min(RT.lanesAt(n.s), RT.lanesAt(n.s + 60), RT.lanesAt(n.s + 180)) - 1);                    // いつも左の車線
    if (n.ev === 'broken') { n.v = 0; n.x = targetX(sim, n, n.x); n.blink = 0.5; n.side = 0; n.brakeLight = false; return true; }
    if (n.ev === 'patrol') { const g = rel, gs = RT.inGassan(n.s), k = gs && st.season === 'winter' ? 0.85 : 1; n.v0 = g > 170 ? (gs ? 12 : 9.5) : (gs || (st.speed > 15.5 && g < 40 && g > 0) ? 15.6 * k : 14.4); if (n.siren > 0) n.siren -= dt; }
    if (SLOW[n.ev]) {
      if (!n.v1) n.v1 = n.v0; const tail = sim.npcs.some(function (o) { return o !== n && !o.hidden && !o.free && !o.cross && o.dir > 0 && n.s - o.s > 4 && n.s - o.s < 26 && Math.abs(o.x - n.x) < 2.4; });
      // うしろに車が続いていたら、しばらくして路肩へ。追い越し禁止の所では早めに
      const one = RT.lanesAt(n.s) === 1, near = rel > 0 && rel < 150, often = n.ev === 'plow', wait = often ? 4 : 8;      // うしろに車が来たら早めに寄る。除雪車はとくに頻繁に
      n.tailT = tail ? (n.tailT || 0) + dt : 0;                          // ほかの車が続いているとき（自分の車がまだ遠くても）も、寄って先へ通す
      if (!n.aside && one && ((near && n.follow > wait) || n.tailT > (often ? 4 : 6)) && okAside(n.s)) { n.aside = 1; n.t0 = 0; if (n.follow > 3 && near) say(sim, { k: n.ev, what: 'tip', text: KIND[n.ev].icon + ' ' + KIND[n.ev].name + JE('が左へ寄ってくれました', ' moved left to let you by'), cls: 'sight' }); }
      if (n.aside) {
        n.blink = 0.5; n.side = -1; const there = Math.abs(n.x - targetX(sim, n, 0)) < 0.25; if (there) { n.t0 += dt; n.side = 0; } n.v0 = there ? 0.01 : 2.4;
        if (there && (rel < -25 || n.t0 > (near ? 22 : 5))) { const lx = RT.lateralOfLane(n.lane, 1), clear = !sim.npcs.some(function (o) { return o !== n && !o.hidden && !o.free && !o.cross && o.dir > 0 && Math.abs(o.x - lx) < 2.2 && n.s - o.s > -8 && n.s - o.s < 30; }) && !(rel < 34 && rel > -18 && Math.abs(st.x - lx) < 3.2); if (clear)      /* 自分の車が横にいる間も戻らない */ { n.aside = 0; n.follow = often ? -4 : -8; n.age = often ? 0 : -10; n.v0 = n.v1; n.side = 1; n.tailT = 0; } }
      } else n.v0 = n.v1;
    }
    return false;
  }
  function okAside(s) { if (RT.inTunnel(s) || (RT.inShed && RT.inShed(s, 20)) || RT.riverAt(s)) return false; for (const g of RT.SIGNALS) if (s > g.s - 60 && s < g.s + 50) return false; return !(RT.WORK && s > RT.WORK.sA - 160 && s < RT.WORK.sB + 30); }
  // 前の車として見るか（路肩の自転車・故障車は、よけて通る）
  function passable(o) { return !!SIDE[o.ev] || (o.aside && Math.abs(o.x) > RT.edgeW(o.s, -1) + 0.5); }
  // 救急車が近い・路肩に自転車がいるときの、ほかの車のよけ方。{ dx：横へずらす量, v：速さの上限, outer：左の車線へ }
  function react(sim, n) {
    const a = sim._amb; if (a && !a.hidden) {
      const d = n.s - a.s, one = RT.lanesAt(n.s) === 1;
      if (n.dir > 0) { if (d > -7 && d < 85) return one ? { dx: -0.98, v: 5.2 } : { dx: n.lane > 0 ? -0.35 : 0, v: n.lane > 0 ? 7 : 9, outer: true }; }
      else if (one && RT.oppLanesAt(n.s) === 1 && d > -8 && d < 130) return { dx: 0.98, v: 6 };
    }
    if (n.dir > 0 && sim._evN) for (const k in SIDE) { const L = sim._evN[k]; if (L) for (const o of L) { if (o.hidden) continue; const d = o.s - n.s; if (d > -(o.len / 2 + n.len / 2 + 4) && d < 48 && n.lane === RT.lanesAt(n.s) - 1) return { dx: 0.72, v: 11.5 }; } }
    return null;
  }
  // パトカーが近くにいて、見ているか
  function patrolNear(sim) { const L = sim._evN && sim._evN.patrol, n = L && L[0]; return !!(n && !n.hidden && Math.abs(n.s - sim.st.s) < 150); }
  function caughtByPatrol(sim) { const L = sim._evN.patrol[0], e = sim.st.ev.list.find(function (q) { return q.k === 'patrol' && q.st === 1; }); L.siren = 6; if (e) end(sim, e, null); }
  // ブレーキの必要な場面か（コンボが切れないように）
  function needBrake(sim) { const a = sim._amb; if (a && !a.hidden && !a.done) return true; const w = sim.wind; return !!(w && w.g > 0.5); }

  // ---------------------------------------------------------------- 庄内町の風
  const W = RT.WIND, GUST = 4.4;
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function fence(s) { for (const f of W.fences) if (s > f[0] - 4 && s < f[1] + 4) return Math.min(1, (s - f[0] + 4) / 14, (f[1] + 4 - s) / 14); return 0; }
  // { k：種類, e：区間の中の強さ 0〜1, g：いまの風 0〜1, push：車を横へ流す速さ m/s（右が＋）, vis：見えにくさ 0〜1 }
  function windAt(season, s, t, v) {
    if (s < W.a - W.ramp || s > W.b + W.ramp) return null;
    const winter = season === 'winter', q = Math.max(0, Math.min(1, (s - W.a + W.ramp) / W.ramp, (W.b + W.ramp - s) / W.ramp)), e = q * q * (3 - 2 * q), T = winter ? 6.2 : GUST, i = Math.floor(t / T), u = t / T - i;
    const on = hash(i * 1.7 + 3) > 0.30, amp = on ? 0.55 + 0.45 * hash(i * 2.9 + 7) : 0.12, a = Math.max(0, Math.min(1, (u - 0.06) / 0.80)), pulse = Math.pow(Math.sin(Math.PI * a), winter ? 0.9 : 1.6) * amp;
    let g = (0.20 + 0.05 * Math.sin(t * 1.9)) + 0.80 * pulse; if (winter) { g *= 1 - 0.72 * fence(s); if (s > 23500 && s < 23560) g *= 0.6; if (s > 23800 && s < 24400) g *= 0.55; }      // 防雪柵のうしろと、家のならぶ所は、いくらか弱い
    g = Math.max(0, Math.min(1, g)) * e;
    const speed = Math.min(1, v / 4) * (0.40 + 0.60 * Math.min(1.3, v / 16.7));                                                     // 速いほど流される。止まっていれば動かない
    return { k: winter ? 'blizzard' : 'wind', e: e, g: g, push: (winter ? 0.62 : -1.22) * Math.max(0, g - 0.10) * speed, vis: winter ? Math.min(1, 0.25 * e + 0.95 * g) : 0 };
  }
  function windTick(sim, dt, prevS, off) {
    const st = sim.st, w = sim.wind, E = st.ev; if (!w || w.e < 0.05) { if (E.w && !E.w.done) windEnd(sim); return; }
    if (!E.w) { E.w = { in: 1, bad: 0, k: w.k }; say(sim, { k: w.k, what: 'start', text: w.k === 'wind' ? JE('🌬 清川だし（強い横風）　ハンドルをしっかり', '🌬 Kiyokawa-dashi, a strong crosswind! Hold the wheel firmly') : JE('🌫 地吹雪　前の車との間をあけて、ゆっくり', '🌫 Ground blizzard! Leave space and go slowly'), cls: 'sight' }); }
    if (E.w.done) return; const out = off || (st.x > 0.2 && RT.oppLanesAt(st.s) > 0);
    if (out && !E.w.o) E.w.bad++; E.w.o = out ? 1 : 0; if (w.k === 'blizzard' && w.vis > 0.6 && st.speed * 3.6 > 62) E.w.f = (E.w.f || 0) + dt;
    const leg = sim.course.legs && sim.course.legs[st.leg || 0]; if ((leg && st.s > leg.b - 30) || st.s > W.b) windEnd(sim);
  }
  function windEnd(sim) {
    const E = sim.st.ev, q = E.w; if (q.done) return; q.done = 1; const ok = q.bad === 0 && !(q.f > 2) && sim.st.s - sim.lastHitS > 300; E.n++;
    if (ok) { E.ok++; reward(sim, q.k, q.k === 'wind' ? JE('🌬 清川だしの横風を、まっすぐ走りぬけた', '🌬 Held your line through the Kiyokawa-dashi crosswind') : JE('🌫 地吹雪を、落ち着いて走りぬけた', '🌫 Drove calmly through the ground blizzard')); }
    else say(sim, { k: q.k, what: 'ng', text: q.k === 'wind' ? JE('横風では、速度を落とすと流されにくい', 'In a crosswind, slowing down helps you hold your line') : JE('地吹雪では、50 km/h くらいまで落とそう', 'In a ground blizzard, slow to about 50 km/h'), cls: 'info' });
    sim.requestSave = true;
  }

  // ---------------------------------------------------------------- 画面の案内（HUD の1件）。{ cls, html の材料 }
  function alert(sim) {
    const st = sim.st, E = st.ev; if (!E) return null; let out = null;
    for (const e of E.list) {
      if (e.st !== 1 || !sim._evN) continue; const L = sim._evN[e.k], n = L && L[0]; if (!n || n.hidden) continue; const d = n.s - st.s, K = KIND[e.k];
      if (e.k === 'ambulance') { if (!n.done) { const bk = Math.max(5, Math.round((st.s - n.s - (n.len + sim.dims.len) / 2) / 5) * 5) + ' m'; out = e.left ? (st.speed * 3.6 > 46 ? { cls: 'yel', icon: K.icon, text: JE('うしろ ', 'Behind ') + bk + JE('　もう少しゆっくり', ' · slow down more') } : { cls: 'green', icon: K.icon, text: JE('うしろ ', 'Behind ') + bk + JE('　✓ そのまま左で', ' · ✓ stay left') }) : { cls: 'red', icon: K.icon, text: JE('うしろ ', 'Behind ') + bk + JE('　◀ 左へ寄って徐行', ' · ◀ move left, slow') }; } continue; }
      if (d < -12 || d > 330) continue;
      if (e.k === 'broken') out = { cls: 'yel', icon: K.icon, text: JE('路肩に故障車　ゆっくり', 'Stalled car · slow'), d: d };
      else if (e.k === 'cyclist') out = { cls: 'yel', icon: K.icon, text: JE('自転車　間を 1.5 m', 'Cyclists · leave 1.5 m'), d: d };
      else if (e.k === 'patrol') out = { cls: 'blue', icon: K.icon, text: JE('パトカー　違反は即取締り', 'Police car · no violations!'), d: d };
      else out = n.aside ? { cls: 'green', icon: K.icon, text: JE('ゆずってくれています', 'Letting you by'), d: d } : { cls: 'yel', icon: K.icon, text: K.name + (e.k === 'plow' ? JE('　うしろは走りやすい', ' · good grip behind it') : ''), d: d };
    }
    const w = sim.wind; if (!out && w && w.e > 0.05) out = w.k === 'wind' ? { cls: w.g > 0.55 ? 'red' : 'yel', icon: '🌬', text: w.g > 0.55 ? JE('突風！　▶ 右へ当てて', 'Gust! ▶ Steer right') : JE('横風注意（清川だし）', 'Crosswind (Kiyokawa-dashi)') } : { cls: w.vis > 0.6 ? 'red' : 'yel', icon: '🌫', text: w.vis > 0.6 ? JE('視界不良　40 km/h 以下で', 'Low visibility · 40 km/h or less') : JE('地吹雪　車間をあけて', 'Ground blizzard · leave space') };
    return out;
  }
  // 除雪車のうしろは、雪がどけてあって滑りにくい
  function plowGrip(sim) { const L = sim._evN && sim._evN.plow, n = L && L[0]; if (!n || n.hidden || n.aside) return 0; const d = n.s - sim.st.s; return d > 4 && d < 110 ? 1 : 0; }

  R13.events = { PTS: PTS, KIND: KIND, SLOTS: SLOTS, SLOW: SLOW, plan: plan, fresh: fresh, create: create, tick: tick, move: move, targetX: targetX, react: react, passable: passable, passed: passed, patrolNear: patrolNear, caughtByPatrol: caughtByPatrol,
    needBrake: needBrake, windAt: windAt, fence: fence, alert: alert, plowGrip: plowGrip, reward: reward, say: say };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
