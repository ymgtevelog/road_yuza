/* roadwork.js — 片側交互通行の工事（月山道路の下りに1か所。冬は拡幅除雪の作業）。計算だけ（Node でも動く）。
   谷側（左）の車線がふさがり、対向車線を、信号機に合わせて交互に通る。
   ・近づくと、こちらは赤。向こうから来た車の列が通りぬけてから、青に変わる（残りの秒数を表示）
   ・青になったら、コーンに沿って右へ寄り、対向車線をゆっくり（40 km/h 以下）通る
   ・赤で入れば信号無視。コーンに当たると車が傷み、荷も揺れる
   場所は route-data.js の WORK。描くのは roadwork-view.js。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, RT = R13.route; if (!RT || !RT.WORK) return;
  const W = RT.WORK, NEAR = 330, GREEN = 15, YEL = 2, OPP = 9, PASS = 1.75;          // PASS：通り道の中心（道路の中心線から右へ）
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  // 通り道が右へずれる度合い（0＝もとの車線、1＝対向車線）
  function shift(s) { if (s <= W.t0 || s >= W.t1) return 0; if (s < W.a) return smooth((s - W.t0) / (W.a - W.t0)); if (s <= W.b) return 1; return 1 - smooth((s - W.b) / (W.t1 - W.b)); }
  function inside(s, pad) { pad = pad || 0; return s > W.t0 - pad && s < W.t1 + pad; }
  // コーンの列の横の位置：ここより左には入れない（区間の外は null）
  function coneX(s) { if (!inside(s)) return null; const e = RT.halfWidth(s) + RT.SHOULDER; return -e + (e - 0.10) * (s < W.a ? smooth((s - W.t0) / (W.a - W.t0)) : (s <= W.b ? 1 : 1 - smooth((s - W.b) / (W.t1 - W.b)))); }
  function active(sim) { return !!(sim && !sim.practice && RT.inCourse(sim.course, W.sA) && RT.inCourse(sim.course, W.sB)); }

  // 信号：0＝青、1＝黄、2＝赤。dir > 0：こちら側。まだ遠くて見えないうちは、どちらの車も止めない
  function state(sim, dir) { const w = sim._work; if (!w) return 0; if (dir > 0) return w.ph === 'A' ? 0 : (w.ph === 'yA' ? 1 : 2); return w.ph === 'B' ? 0 : (w.ph === 'yB' ? 1 : 2); }
  function set(w, ph) { w.ph = ph; w.t = 0; }
  // 近づいたら：区間の中の車を片づけ、向こう側に車の列を並べて、向こうを青にする
  function stage(sim) {
    const w = sim._work = { ph: sim.st.s > W.sA - 2 ? 'A' : 'B', t: 0, wait: 0, est: 20, max: 0, hit: 0, red: 0 }, L = sim.npcs.filter(function (n) { return n.dir < 0 && !n.cross && !n.bus && !n.ev; }).sort(function (a, b) { return (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0); });
    // 見えないうちに片づける：区間の中と先の車。こちら側の停止線には、並んで待つ車を1台だけ残す
    let queue = 0; sim.npcs.slice().sort(function (a, b) { return a.s - b.s; }).forEach(function (n) {
      if (n.hidden || n.free || n.cross || Math.abs(n.s - sim.st.s) < 150) return; const q = n.dir > 0 && n.s < W.sA - 12 && n.s > sim.st.s; if (q && queue++ < 1) return;
      if (n.s > sim.st.s && n.s < W.sB + 90) { n.hidden = true; n.retry = n.ev ? 1e9 : 6 + Math.random() * 6; }
    });
    let s = W.sB + 9; w.convoy = [];
    const cars = sim.st.season === 'winter' ? 2 : 3;      // 月山道路の車を減らしたのに合わせて、列も短く
    for (let i = 0; i < cars && i < L.length; i++) { const n = L[i]; dress(n); n.s = s + n.len / 2; n.lane = 0; n.x = RT.lateralOfLane(0, -1); n.v = 7.5; n.v0 = 9.6; n.hidden = false; n.free = null; n.exit = null; n.crashed = 0; n.passed = true; n.prevAhead = true; s = n.s + n.len / 2 + 7.5 + Math.random() * 4; w.convoy.push(n); }
    return w;
  }
  const TYPES = [['truck', 7.6, 2.25, 2.9], ['kei', 3.4, 1.48, 1.65], ['suv', 4.6, 1.85, 1.70], ['sedan', 4.5, 1.76, 1.45], ['van', 4.7, 1.80, 1.95]], COLORS = ['#f2f2ee', '#1d1f24', '#8a9096', '#7b2a2a', '#2f4f7a', '#e8e0c8', '#3d6f8f'];
  let turn = 0;
  function dress(n) { const t = TYPES[turn++ % TYPES.length]; n.kind = t[0]; n.len = t[1]; n.wid = t[2]; n.hgt = t[3]; n.livery = t[0] === 'truck' ? ['beikoku', 'sengyo', 'seika'][Math.floor(Math.random() * 3)] : null; n.color = COLORS[Math.floor(Math.random() * COLORS.length)]; n.ignoreUntil = -1; n.side = 0; n.blink = 0; }

  function tick(sim, dt, prevS) {
    const st = sim.st; if (!active(sim)) return; const d = W.sA - st.s;
    if (!sim._work) { if (d < NEAR && st.s < W.t1) stage(sim); else return; }
    const w = sim._work; w.t += dt; if (st.s > W.t1 + 420 || d > NEAR + 300) { sim._work = null; return; }
    const half = sim.dims.len / 2, mine = st.s + half > W.sA + 0.6 && st.s - half < W.sB;
    const car = function (dir) { return sim.npcs.some(function (n) { return !n.hidden && !n.free && !n.cross && n.dir === dir && n.s + n.len / 2 > W.sA + (dir > 0 ? 0.6 : 0) && n.s - n.len / 2 < W.sB - (dir > 0 ? 0 : 0.6); }); };       // 停止線で待つ車は数えない
    if (w.ph === 'B') { const left = (w.convoy || []).some(function (n) { return !n.hidden && n.dir < 0 && n.s - n.len / 2 > W.sB; }); const wait = sim.npcs.some(function (n) { return !n.hidden && !n.free && !n.cross && n.dir < 0 && n.s > W.sB && n.s < W.sB + 70; }); if ((w.convoy ? !left : w.t > (wait ? OPP : 2.5)) || w.t > 16) { set(w, 'yB'); w.convoy = null; } }
    else if (w.ph === 'yB') { if (w.t > YEL * 0.6) set(w, 'cB'); }
    else if (w.ph === 'cB') { if (w.t > 0.8 && !car(-1)) { set(w, 'A'); if (d > -2 && d < 60) sim.emit('work', { what: 'go' }); } }
    else if (w.ph === 'A') { const waiting = d > -half && d < 95; if (w.t > GREEN && (!waiting || w.t > GREEN + 14)) set(w, 'yA'); }
    else if (w.ph === 'yA') { if (w.t > YEL) set(w, 'cA'); }
    else if (w.ph === 'cA') { if (w.t > 1.5 && !car(1) && !mine) set(w, 'B'); }
    // こちらが青になるまでの見込み（秒）
    let est = 0; if (w.ph === 'B' || w.ph === 'yB' || w.ph === 'cB') { sim.npcs.forEach(function (n) { if (n.hidden || n.free || n.cross || n.dir > 0) return; const s = n.s + n.len / 2; if (s > W.sA && s < W.sB + 95 && (w.convoy ? w.convoy.indexOf(n) >= 0 || n.s < W.sB : n.s < W.sB)) est = Math.max(est, (s - W.sA) / Math.max(6.5, n.v) + 1.2); }); est = Math.max(1, est); } else if (w.ph !== 'A') est = 30;
    w.est = w.est > est + 3 || w.est < est - 1.5 ? est : Math.min(w.est, est); w.est = Math.max(0, w.est - (w.ph === 'A' ? 9 : 0));
    if (state(sim, 1) === 2 && st.speed < 0.6 && d > -1 && d < 70) w.wait += dt;
    // 停止線を越えた
    const f0 = prevS + half, f1 = st.s + half;
    if (f0 < W.sA && f1 >= W.sA) {
      if (state(sim, 1) === 2) { w.red = 1; st.sigCount++; sim.comboReset('signal'); const caught = R13.rules.signalCaught(st.sigCount) || !!(R13.events && R13.events.patrolNear(sim)); sim.emit('violation', { kind: 'signal', count: st.sigCount, caught: caught }); if (caught) sim._police(JE('信号無視（片側交互通行）', 'Ran a red light (one-lane roadwork)'), R13.rules.SCORE.PEN_SIGNAL); }
      else if (w.wait > 1 && !w.paid) { w.paid = 1; sim.addScore(R13.rules.SCORE.SIGNAL_WAIT, 'signal'); sim.emit('signalBonus', { pts: R13.rules.SCORE.SIGNAL_WAIT }); sim._missionDone('signal'); }
    }
    if (inside(st.s)) {
      w.max = Math.max(w.max, st.speed * 3.6); w.in = 1;
      const c = coneX(st.s), lim = c + sim.dims.wid / 2; w.cool = Math.max(0, (w.cool || 0) - dt);
      if (st.x < lim) { st.x = lim; if (sim.vx < 0) sim.vx = Math.min(1.6, -sim.vx * 0.3 + 0.5); if (st.speed > 1.5 && !w.cool) { w.cool = 1.1; w.hit++; st.dur = Math.max(0, st.dur - 6); st.speed *= 0.72; sim.comboReset('cone'); if (R13.imoni) R13.imoni.bump(sim, 3.5); sim.emit('work', { what: 'cone', s: st.s }); } }
    } else if (w.in && st.s >= W.t1 && !w.done) {
      w.done = 1; const E = st.ev, ok = !w.red && !w.hit && w.max <= 47; if (E) { E.n++; if (ok) E.ok++; }
      if (ok && R13.events) R13.events.reward(sim, 'work', JE('🚧 片側交互通行を、ルールどおり通過', '🚧 Went through the one-lane work zone by the rules')); else sim.emit('road', { k: 'work', what: 'ng', text: w.red ? JE('赤信号の間は、停止線で待とう', 'While the light is red, wait at the stop line') : (w.hit ? JE('コーンに沿って、右へゆったり寄ろう', 'Follow the cones and ease over to the right') : JE('工事の区間は 40 km/h 以下で', 'Keep to 40 km/h or less in the work zone')), cls: 'info' }); sim.requestSave = true;
    }
  }

  // ---------------------------------------------------------------- 一般車（simulation.js の車の計算から）
  // 赤のときの停止線まで（なければ null）
  function stopGap(sim, n, front) {
    if (!active(sim)) return null; const line = n.dir > 0 ? W.sA : W.sB, d = (line - front) * n.dir; if (d < -0.4 || d > 130) return null; const s = state(sim, n.dir); if (s === 0 || (s === 1 && d < n.v * n.v / 7)) return null; return Math.max(0.05, d);
  }
  // 通り道の横の位置と速さ
  function laneX(sim, n, lx) { return n.dir > 0 && active(sim) ? lx + (PASS - lx) * shift(n.s) : lx; }
  function limit(sim, n) { return active(sim) && n.s > W.sA - 10 && n.s < W.sB + 10 ? 9.6 : null; }
  function blocks(sim, s) { return active(sim) && s > W.sA - 25 && s < W.sB + 25; }
  // 操舵アシスト：車線の中心を、通り道に合わせてずらす。先を少し読む
  function assistX(sim, x, s, v) { return active(sim) ? x + (PASS - x) * shift(s + Math.min(9, 2 + v * 0.45)) : x; }

  // 画面の案内（HUD の1件）
  function alert(sim) {
    if (!active(sim)) return null; const st = sim.st, d = W.sA - st.s - sim.dims.len / 2; if (d > 340 || st.s > W.t1) return null;
    if (d <= 0) return { cls: 'yel', icon: '🚧', text: st.speed * 3.6 > 45 ? JE('工事区間　40 km/h 以下に', 'Work zone · slow to 40 km/h') : JE('コーンに沿って、右の車線をゆっくり', 'Follow the cones, right lane, slowly') };
    const s = state(sim, 1), w = sim._work; if (d > 210) return { cls: 'yel', icon: '🚧', text: JE('この先 片側交互通行', 'One-lane traffic ahead'), d: d };
    if (s === 2) return { cls: 'red', icon: '🚧', text: JE('赤　停止線で待とう', 'Red · wait at the line') + (w && w.est > 0.4 ? JE('　あと ', ' · ') + Math.ceil(w.est) + JE(' 秒', ' s') : ''), d: d }; if (s === 1) return { cls: 'red', icon: '🚧', text: JE('まもなく赤　止まろう', 'Red soon · stop'), d: d };
    return { cls: 'green', icon: '🚧', text: JE('青　右へ寄って通ろう', 'Green · go, keep right'), d: d };
  }

  R13.roadwork = { alert: alert, W: W, NEAR: NEAR, shift: shift, inside: inside, coneX: coneX, active: active, state: state, tick: tick, stopGap: stopGap, laneX: laneX, limit: limit, blocks: blocks, assistX: assistX };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
