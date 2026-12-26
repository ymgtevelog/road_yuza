/* signplan.js — 沿道の標識・案内板の配置をまとめて決める（重なり防止）。
   以前は種類ごとに位置を決めていたため、標識どうし・道の駅や給油所の駐車帯・街路樹と重なる所があった。
   ここで全部の標識を一度に並べ、
   ・同じ側の標識どうしは間をあける（大きな案内板 32 m、小さな標識 14 m、矢印板 7 m）
   ・トンネル（坑口の前後）、右左折の交差点、信号、橋、道の駅・給油所の駐車帯（前後 125 m）には立てない
   ・決められた範囲の中で、元の位置にいちばん近い空いた所へずらす（入らなければ立てない）
   その結果を描画（renderer の _signs）と、木や電柱を置かない範囲（keepOut）の両方に使う。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {};
  const RT = R13.route;
  if (!RT) return;

  let PLAN = null, BY_CARD = null;

  function serviceDepth(s) { return R13.sim && R13.sim.serviceDepth ? R13.sim.serviceDepth(s) : 0; }

  function build() {
    const posts = [];
    // kind, 目標位置 s, 許す範囲 [lo, hi]（絶対位置）, side, off（車道の端＋路肩から板の中心まで）, w（板の幅）, gap, prio, data
    const add = function (kind, s, lo, hi, side, off, w, gap, prio, data, fixed) {
      posts.push({ kind: kind, s0: s, lo: lo, hi: hi, side: side, off: off, w: w, gap: gap, prio: prio, data: data || {}, fixed: !!fixed });
    };
    // 動かさない物：カーブの外側の矢印板、速度取締の機械
    let prevEnd = -1e9;
    RT.CURVES.forEach(function (cv, ci) {
      if (cv.turn || !cv.adv) { prevEnd = cv.end; return; }
      for (let q = cv.start + 12; q < cv.end - 6; q += 16) add('chevron', q, q, q, cv.right ? -1 : 1, 0.7, 0.62, 7, 100, { right: cv.right }, true);
      // カーブの警戒標識（推奨速度つき）：カーブの入口の 30〜140 m 手前
      const want = Math.max(prevEnd + 18, cv.start - 110);
      add('curve', want, Math.max(prevEnd + 12, cv.start - 150), cv.start - 30, -1, 0.9, 1.1, 14, 80, { right: cv.right, adv: cv.adv, curve: ci });
      prevEnd = cv.end;
    });
    RT.CAMERAS.forEach(function (c) {
      add('camUnit', c.s, c.s, c.s, -1, 0.6, 1.2, 14, 100, { cam: c }, true);
      [600, 300].forEach(function (d) { add('camWarn', c.s - d, c.s - d - 50, c.s - d + 40, -1, 1.0, 2.6, 32, 50, { d: d }); });
    });
    // バス停（bus.js）：標識柱のまわりには、ほかの標識を立てない
    if (R13.bus) R13.bus.STOPS.forEach(function (q) { add('busstop', q.s, q.s, q.s, q.side, 0.55, 0.6, 14, 100, { q: q }, true); });
    // まちの入口の看板と、1 km 手前の予告
    RT.REGIONS.forEach(function (r) {
      if (r.start <= 0) return;
      let ws = r.start - 30;
      const wt = RT.tunnelAt(ws) || RT.tunnelAt(ws + 12) || RT.tunnelAt(ws - 12);
      if (wt) ws = wt.end + 30;
      add('region', ws, ws - 30, ws + 70, -1, 1.2, 3.6, 32, 90, { r: r });
      add('guide1k', r.start - 1000, r.start - 1120, r.start - 900, -1, 1.0, 3.6, 32, 40, { r: r });
    });
    // 国道の番号（おにぎり）：1.6 km ごと
    for (let sq = 300; sq < RT.TOTAL - 60; sq += 1600) add('shield', sq, sq - 350, sq + 350, -1, 0.9, 1.1, 14, 20, {});
    // 右左折の手前の方面案内
    RT.TURNS.forEach(function (t) { add('turnGuide', t.start - 130, t.start - 175, t.start - 40, -1, 1.2, 4.2, 32, 85, { t: t }); });
    // 月山トンネルの手前：腕で車道の上に張り出した電光の情報板（gassan.js が描く）
    RT.TUNNELS.forEach(function (t) { add('tunnelInfo', t.start - 320, t.start - 420, t.start - 200, -1, 0.9, 1.2, 32, 95, { t: t }); });
    // 一方通行（七日町）
    [60, 760].forEach(function (s) { add('oneway', s, s - 30, s + 30, -1, 0.9, 0.62, 14, 60, {}); });
    // 登坂車線の案内・車線減少の予告
    RT.SWITCHES.forEach(function (w) {
      if (w.to > w.from && RT.oppLanesAt(w.s + 1) < RT.lanesAt(w.s + 1)) add('climb', w.s - 150, w.s - 230, w.s - 90, -1, 1.0, 3.0, 32, 70, { w: w });
      if (w.to < w.from) add('laneReduce', w.s - 500, w.s - 560, w.s - 440, -1, 0.9, 1.3, 14, 65, { w: w });
    });
    // はみ出し禁止の始まり
    RT.YELLOW_ZONES.forEach(function (z) { add('nopass', z[0] - 20, z[0] - 50, Math.min(z[1] - 30, z[0] + 90), -1, 0.9, 1.0, 14, 75, {}); });
    // 道の駅・給油所の予告（800 m・300 m 手前。表示する距離は実際に立てた位置から計算）
    RT.STATIONS.forEach(function (st) {
      add('svc', st.s - 800, st.s - 900, st.s - 690, -1, 1.0, 3.2, 32, 55, { st: st });
      add('svc', st.s - 300, st.s - 380, st.s - 240, -1, 1.0, 3.2, 32, 56, { st: st });
    });
    // 庄内町の風：横風注意（冬は地吹雪注意）の標識と、吹き流し
    if (RT.WIND) { [RT.WIND.a - 60, 23740].forEach(function (s) { add('crosswind', s, s - 60, s + 80, -1, 0.9, 1.1, 14, 78, {}); }); [23070, 23580, 24260, 24860].forEach(function (s) { add('sock', s, s - 30, s + 40, -1, 2.0, 1.2, 14, 77, {}); }); }
    // 片側交互通行の工事（roadwork-view.js）：予告の看板と、停止線の信号機
    if (RT.WORK) { const W = RT.WORK; W.notice.forEach(function (s, i) { add('workNotice', s, s, s, -1, 0.75, 1.2, 24, 99, { i: i }, true); }); add('workSignal', W.sA + 1, W.sA + 1, W.sA + 1, -1, 0.55, 0.8, 14, 99, {}, true); add('workEnd', W.t1 + 16, W.t1 + 16, W.t1 + 16, -1, 0.75, 1.1, 14, 99, {}, true); }
    // 川の名前（橋の手前）
    RT.RIVERS.forEach(function (rv) { const s = rv.s - rv.half - 26; add('river', s, s - 70, s + 4, -1, 1.0, 2.8, 32, 45, { rv: rv }); });
    // 方面と距離の案内（各市町村に入った先）
    RT.REGIONS.forEach(function (r, i) {
      if (r.end >= RT.TOTAL) return;
      add('dist', r.start + 300, r.start + 160, Math.min(r.end - 200, r.start + 1600), -1, 1.1, 3.4, 32, 35, { r: r, i: i });
    });
    // 名所カードの案内板（道路から少し離して立つ大きな板）
    if (R13.sights) R13.sights.CARDS.forEach(function (c) { add('board', c.s + 90, c.s - 200, c.s + 420, -1, 4.6, 6.6, 30, 10, { card: c, fwd: true }); });

    // ---- 置けない場所
    const blocked = function (p, s) {
      if (s < 20 || s > RT.TOTAL - 50) return true;
      const board = p.kind === 'board';
      if (RT.WORK && s > RT.WORK.sA - (board ? 60 : 26) && s < RT.WORK.t1 + 22) return true;      // 工事の区間には、ふだんの標識を立てない
      for (const t of RT.TUNNELS) if (s > t.start - (board ? 110 : 75) && s < t.end + (board ? 110 : 65)) return true;
      for (const t of RT.TURNS) if (s > t.start - 35 && s < t.end + 35) return true;
      if (board && RT.WIND) for (const f of RT.WIND.fences) if (s > f[0] - 12 && s < f[1] + 45) return true;                       // 冬の防雪柵にかくれる所
      if (RT.inShed && RT.inShed(s, board ? 60 : 16)) return true;
      for (const sg of RT.SIGNALS) if (s > sg.s - (board ? 45 : 15) && s < sg.s + (board ? 70 : 32)) return true;
      if (R13.crossroads && R13.crossroads.near(s, p.side, board ? 5 : 1.5)) return true;      // 脇道の口
      for (const rv of RT.RIVERS) if (Math.abs(s - rv.s) < rv.half + (board ? 50 : 12) + (rv.bank || 0)) return true;
      if (p.side < 0) for (const st of RT.STATIONS) if (Math.abs(s - st.s) < (board ? 215 : 125)) return true;
      return false;
    };
    const placed = [];
    const conflict = function (p, s) {
      for (const q of placed) {
        if (q.side !== p.side) continue;
        const need = (p.kind === 'chevron' && q.kind === 'chevron') ? 0 : Math.max(p.gap, q.gap);
        if (Math.abs(s - q.s) < need) return true;
      }
      return false;
    };
    posts.sort(function (a, b) { return b.prio - a.prio || a.s0 - b.s0; });
    const dropped = [];
    posts.forEach(function (p) {
      if (p.fixed) { p.s = p.s0; placed.push(p); return; }
      const cands = [];
      for (let d = 0; d <= Math.max(p.s0 - p.lo, p.hi - p.s0) + 0.1; d += 5) {
        const a = p.data.fwd ? [d, -d] : [-d, d];
        a.forEach(function (x) { const s = p.s0 + x; if (s >= p.lo - 0.01 && s <= p.hi + 0.01 && cands.indexOf(s) < 0) cands.push(s); });
      }
      for (const s of cands) {
        if (blocked(p, s) || conflict(p, s)) continue;
        p.s = s; placed.push(p); return;
      }
      dropped.push(p);
    });
    placed.sort(function (a, b) { return a.s - b.s; });
    placed.dropped = dropped;
    return placed;
  }

  function plan() {
    if (!PLAN) {
      PLAN = build();
      BY_CARD = {};
      PLAN.forEach(function (p) { if (p.kind === 'board') BY_CARD[p.data.card.id] = p.s; });
    }
    return PLAN;
  }
  const WALKED = { strip: 1, industrial: 1, suburb: 1, town: 1 };      // 歩道（幅 3.2 m）のある沿道
  // 板の中心の横位置（左側はマイナス）
  function latOf(p) {
    const e = RT.edgeW(p.s, p.side) + RT.SHOULDER;
    return p.side * (e + p.off + (p.kind === 'board' ? serviceDepth(p.s) * 6 + (WALKED[RT.landAt(p.s, p.side)] ? 2.0 : 0) : 0));      // 名所の大きな板は、歩道の外に立てる
  }
  function near(s0, s1) { return plan().filter(function (p) { return p.s > s0 && p.s < s1; }); }
  // 木・電柱などを置かない範囲。veg＝木や植え込み：
  //   ① 板のすぐまわり（手前・奥）
  //   ② 近づいてくる運転席から見て、板の真後ろに重なって見える所（板の奥 70 m、大きな案内板は 130 m まで）。緑の案内板が木に溶け込まないように
  const EYES = [22, 40, 65, 95];
  // tall=true：電柱・矢羽根・街路灯のような背の高い細い物。看板の手前・奥で、運転席から見て板に重なる位置にも立てない
  function keepOut(list, s, lat, r, veg, tall) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const pl = p._lat != null ? p._lat : (p._lat = latOf(p));
      const half = p.kind === 'board' ? p.w / 2 + 0.8 : p.w / 2;
      const ds = s - p.s;
      const sameSide = (lat < 0 ? -1 : 1) === p.side;
      if (sameSide && Math.abs(lat - pl) <= half + r + (veg ? 1.5 : 0.6)) {
        if (veg) { if (ds > -(r + 14) && ds < r + 16) return true; }
        else if (Math.abs(ds) < r + (p.kind === 'board' ? 3.5 : 1.6)) return true;
      }
      if (p.kind === 'chevron' || p.kind === 'tunnelInfo') continue;
      if (veg) { if (ds < -(r + 1) || ds > (p.w > 2 ? 130 : 70)) continue; }
      else if (!tall || ds < -45 || ds > 45) continue;
      for (let k = 0; k < EYES.length; k++) {
        const D = EYES[k], eye = -1.75;                    // 左車線の運転席から D m 手前で見る
        const a0 = (pl - half - 1.0 - eye) / D, a1 = (pl + half + 1.0 - eye) / D;
        const dist = ds + D; if (dist < 3) continue;
        const at = (lat - eye) / dist, ar = (r + 0.6) / dist;
        if (at + ar > Math.min(a0, a1) && at - ar < Math.max(a0, a1)) return true;
      }
    }
    return false;
  }
  R13.signplan = { plan: plan, near: near, latOf: latOf, keepOut: keepOut, boardSpots: function () { plan(); return BY_CARD; } };
})(typeof window !== 'undefined' ? window : globalThis);
