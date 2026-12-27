/* imoni.js — 旅の軸になる「芋煮をとどけよう」と「六つの章」（画面に関わらない計算だけ）。
   ・山形で芋煮の大鍋を預かり、屋根に載せて、遊佐の十六羅漢岩で待つ芋煮会までこぼさず運ぶ。
     急ブレーキ・急加速・急ハンドル・速すぎるカーブで汁が波立ち、縁を越えたぶんがこぼれる。
   ・道の上に浮かぶ具材を車で通って集める。月山トンネルまでは内陸風（牛肉・しょうゆ味）、
     トンネルを抜けると庄内風（豚肉・みそ味・厚揚げ）に変わる。
   ・全行程を6つの章に分け、章ごとに ★ を3つ：走破／無事故・無違反／こぼさず運ぶ。
   ・芋煮のほかに、さくらんぼ・月山の雪・米俵も運べる。荷ごとのちがい（苦手なこと・重さ・集める物）は cargo.js。
     ここでは荷の残りを soup（100〜0 ％）、失った量を spilt として、どの荷も同じ仕組みで扱う。
   芋煮銀行・芋煮会はゲーム用の架空の設定。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, RT = R13.route, CG = R13.cargo;

  const KINDS = {
    satoimo:  { name: JE('里芋', 'Taro'),       note: JE('ねっとりした、芋煮の主役', 'Soft and sticky, the star of imoni') },
    gyu:      { name: JE('牛肉', 'Beef'),       note: JE('内陸の芋煮は牛肉としょうゆ味', 'Inland imoni is beef and soy sauce') },
    konnyaku: { name: JE('こんにゃく', 'Konjac'), note: JE('手でちぎると味がしみる', 'Torn by hand to soak up the flavor') },
    negi:     { name: JE('ねぎ', 'Green onion'),       note: JE('仕上げにたっぷり', 'Plenty of it, to finish') },
    kinoko:   { name: JE('きのこ', 'Mushrooms'),     note: JE('山の秋の香り', 'The scent of the autumn hills') },
    buta:     { name: JE('豚肉', 'Pork'),       note: JE('庄内の芋煮は豚肉とみそ味', 'Shonai imoni is pork and miso') },
    atsuage:  { name: JE('厚揚げ', 'Fried tofu'),     note: JE('庄内の芋煮に入る', 'Goes into Shonai imoni') },
    miso:     { name: JE('みそ', 'Miso'),       note: JE('庄内風の味の決め手', 'The key to the Shonai flavor') }
  };
  const STYLES = {
    inland: { name: JE('内陸風', 'Inland-style'), sub: JE('牛肉・しょうゆ味', 'beef and soy sauce'), set: ['satoimo', 'gyu', 'konnyaku', 'negi', 'kinoko'] },
    shonai: { name: JE('庄内風', 'Shonai-style'), sub: JE('豚肉・みそ味・厚揚げ', 'pork, miso and fried tofu'), set: ['satoimo', 'buta', 'atsuage', 'negi', 'miso'] }
  };
  if (CG) { Object.assign(KINDS, CG.KINDS); CG.LIST.forEach(function (k) { const d = CG.def(k); if (d.set) STYLES[k] = { name: d.name, sub: d.sub, set: d.set }; }); }
  const SWITCH_S = 16640;            // 月山トンネルを抜けた所で味が変わる
  const PTS = { pick: 100, set: 1000, serving: 20, star: 200 };
  const PICK_SOUP = 2, SET_SOUP = 10;          // 具材1つで汁が 2%、5つ（1セット）そろうとさらに 10% 戻る

  const CHAPTERS = [
    { id: 'c1', n: 1, start: 0,     end: 3000,  name: JE('城下町を発つ', 'Out of the Castle Town'),       sub: JE('七日町から文翔館を左へ', 'Nanoka-machi, then left at Bunshokan'),         tip: JE('信号が多い区間。早めのブレーキでゆっくり止まろう', 'Lots of traffic lights. Brake early and stop gently') },
    { id: 'c2', n: 2, start: 3000,  end: 12000, name: JE('最上川と果樹の里', 'River and Orchards'),   sub: JE('山辺・中山・寒河江・大江', 'Yamanobe, Nakayama, Sagae and Oe'),       tip: JE('前の車との間をあけて、一定の速さで', 'Leave space ahead and keep a steady speed') },
    { id: 'c3', n: 3, start: 12000, end: 16640, name: JE('月山越え', 'Over Mt. Gassan'),           sub: JE('月山湖から登坂車線、月山トンネルへ', 'Lake Gassan to Gassan Tunnel'), tip: JE('黄色い標識の推奨速度でカーブへ', 'Take the bends at the speed on the yellow signs') },
    { id: 'c4', n: 4, start: 16640, end: 21000, name: JE('庄内へ下る', 'Down to Shonai'),         sub: JE('下り坂のカーブを抜けて鶴岡へ', 'Downhill bends to Tsuruoka'),   tip: JE('下りは速度が出やすい。手前でゆっくり減速', 'Speed builds up downhill. Slow down early and gently') },
    { id: 'c5', n: 5, start: 21000, end: 30000, name: JE('庄内平野を北へ', 'The Shonai Plain'),     sub: JE('三川・庄内・酒田、風車と最上川', 'Wind turbines and the Mogami River'), tip: JE('広い2車線。遅い車は落ち着いて追い抜こう', 'Two wide lanes. Pass slower cars calmly') },
    { id: 'c6', n: 6, start: 30000, end: 34000, name: JE('鳥海山と日本海', 'Mt. Chokai and the Sea'),     sub: JE('芋煮会の待つ十六羅漢岩へ', 'On to the imoni party at Juroku Rakan'),       tip: JE('最後の右左折もていねいに。芋煮会はもうすぐ', 'Take the last turns with care. The party is close') }
  ];

  // コースに7割以上含まれる章だけを数える
  function chaptersOf(course) {
    if (!course || course.practice || course.legs) return [];
    return CHAPTERS.filter(function (c) { const a = Math.max(c.start, course.start), b = Math.min(c.end, course.end); return b - a >= (c.end - c.start) * 0.7; });
  }
  function styleAt(s, cargo) { return cargo && cargo !== 'imoni' ? cargo : (s < SWITCH_S ? 'inland' : 'shonai'); }

  // ---------------------------------------------------------------- 具材を置く場所
  function placeable(s) {
    for (const g of RT.SIGNALS) if (s > g.s - 90 && s < g.s + 45) return false;
    for (const t of RT.TURNS) if (s > t.start - 140 && s < t.end + 70) return false;
    for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 130) return false;
    for (const t of RT.TUNNELS) if (s > t.start - 60 && s < t.end + 60) return false;
    for (const c of (RT.CAMERAS || [])) if (Math.abs(s - c.s) < 60) return false;
    if (RT.inShed && RT.inShed(s, 30)) return false;
    for (const w of RT.SWITCHES) if (s > w.s - 140 && s < w.s + 90) return false;
    if (RT.WORK && s > RT.WORK.sA - 130 && s < RT.WORK.sB + 50) return false;          // 片側交互通行の工事
    return true;
  }
  function bag(list, rnd) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // おためし便（legs）は場面ごとに短い間隔で置く：5分のあいだに、1セットそろえられる数
  function plan(course, rnd, cargo) {
    rnd = rnd || Math.random;
    const out = [], legs = course.legs || [{ a: course.start, b: course.end }], short = !!course.legs, pad = short ? 100 : 260; let sty = null, b = [];
    legs.forEach(function (g) {
      let s = g.a + pad;
      while (s < g.b - pad) {
        let q = Math.round(s), n = 0; const step = short ? 10 : 25; while (!placeable(q) && n < 220) { q += step; n++; }
        if (q >= g.b - pad || !placeable(q)) break;
        const st = styleAt(q, cargo);
        if (st !== sty) { sty = st; b = bag(STYLES[st].set, rnd); }
        if (!b.length) b = bag(STYLES[st].set, rnd);
        const lanes = RT.lanesAt(q), lane = lanes > 1 ? Math.floor(rnd() * lanes) : 0;
        out.push({ s: q, lane: lane, k: b.pop(), got: false });
        s = q + (short ? 95 + rnd() * 50 : 780 + rnd() * 520);
      }
    });
    return out;
  }

  // ---------------------------------------------------------------- 旅のはじめ
  // on：false＝荷なし、true＝芋煮、文字列＝荷の種類（cargo.js）
  function fresh(course, on, rnd) {
    const o = { ch: null, stars: {} }, cargo = typeof on === 'string' && CG && CG.valid(on) ? on : 'imoni';
    if (on && !course.practice) o.pot = { cargo: cargo, soup: 100, spilt: 0, items: plan(course, rnd, cargo), n: 0, kinds: {}, sets: {}, style: styleAt(course.start + 10, cargo) };
    return o;
  }
  function isOn(sim) { return !!(sim && sim.st && sim.st.pot); }

  // ---------------------------------------------------------------- 汁の揺れ
  // 揺れは「液面の傾き」を2方向のばね振り子で表す。x：左右（右が＋）、z：前後（前が＋）
  const W0 = 5.0, ZETA = 0.30;
  function slosh(q, ax, az, dt) {
    const tx = Math.max(-0.95, Math.min(0.95, ax / 9.8)), tz = Math.max(-0.95, Math.min(0.95, az / 9.8));
    q.vx += (-W0 * W0 * (q.x - tx) - 2 * ZETA * W0 * q.vx) * dt; q.vz += (-W0 * W0 * (q.z - tz) - 2 * ZETA * W0 * q.vz) * dt;
    q.x += q.vx * dt; q.z += q.vz * dt; return Math.hypot(q.x, q.z);
  }
  // 汁が 90% 以上のときは、縁まで入っているのでこぼれやすい。90% を下回ると、減るほどこぼれにくくなる
  //（90% で 1、70% で約 0.46、50% で約 0.17、30% で約 0.05）。SPILL：全体の量
  const SPILL = 0.8;
  function ease(soup) { return soup >= 90 ? 1 : 0.02 + 0.98 * Math.pow(Math.max(0, soup) / 90, 3.2); }
  function limitOf(soup) { return 0.50 + (1 - soup / 100) * 0.5; }        // 汁が多いほどこぼれやすい
  function spillRate(tilt, soup) { const e = tilt - limitOf(soup); return e > 0 ? Math.min(16, 11 * e * e + 0.8 * e) * SPILL * ease(soup) : 0; }   // %/秒

  function lose(sim, amount, why) {
    const p = sim.st.pot; if (!p || amount <= 0) return;
    const a = Math.min(p.soup, amount); p.soup -= a; p.spilt += a;
    sim.potLost = (sim.potLost || 0) + a; sim.potLostT = 0.9;
    // 知らせる理由は、いちばん多くこぼれたもの（急ブレーキのあとの揺り戻しを「急発進」と言わない）
    const by = sim.potBy || (sim.potBy = {}); by[why] = (by[why] || 0) + a; sim.potWhy = Object.keys(by).reduce(function (m, k) { return by[k] > by[m] ? k : m; }, why);
  }

  // 1歩ごと。aLong：前後の加速度（加速が＋）、aLat：横向きに感じる力（右が＋）、prevS：直前の位置
  function tick(sim, dt, aLong, aLat, prevS) {
    const st = sim.st, p = st.pot;
    chapterTick(sim, prevS);
    if (!p) return;
    const q = sim.slosh || (sim.slosh = { x: 0, z: 0, vx: 0, vz: 0, fx: 0, fz: 0 });
    const cl = function (v, m) { return Math.max(-m, Math.min(m, v)); };
    q.fx += (cl(aLat, 7) - q.fx) * Math.min(1, dt * 5); q.fz += (cl(-aLong, 12) - q.fz) * Math.min(1, dt * 6);
    const tilt = slosh(q, q.fx, q.fz, dt), L = CG ? CG.loss(sim, p, q) : null, rate = L ? L.rate : spillRate(tilt, p.soup);
    if (L && L.quiet) { const a = Math.min(p.soup, rate * dt); p.soup -= a; p.spilt += a; }                       // 溶ける雪：静かに減っていく
    else if (rate > 0) lose(sim, rate * dt, L ? L.why : (Math.abs(q.z) > Math.abs(q.x) ? (q.z > 0 ? 'brake' : 'accel') : 'side'));
    sim.potTilt = tilt; sim.potRate = rate;
    // まとまった量がこぼれたら知らせる（揺れが収まってから1回）
    if (sim.potLostT > 0) { sim.potLostT -= dt; if (sim.potLostT <= 0) { if (sim.potLost >= 0.8) sim.emit('potSpill', { amount: sim.potLost, why: sim.potWhy, soup: p.soup }); sim.potLost = 0; sim.potBy = null; } }
    // 具材
    for (const it of p.items) {
      if (it.got || it.miss) continue;
      if (st.s > it.s + 4) { it.miss = true; continue; }
      if (it.s - st.s > 4 || it.s < prevS - 4) continue;
      if (Math.abs(st.x - RT.lateralOfLane(Math.min(it.lane, RT.lanesAt(it.s) - 1), 1)) > 1.7) continue;
      it.got = true; p.n++; p.kinds[it.k] = (p.kinds[it.k] || 0) + 1;
      const half = sim.course.legs ? 0.5 : 1, before = p.soup; p.soup = Math.min(100, p.soup + PICK_SOUP * half);      // おためし便は具材が多いので、戻る量は半分
      sim.addScore(PTS.pick, 'imoni');
      const sty = styleAt(it.s, p.cargo);
      sim.emit('potPick', { k: it.k, name: KINDS[it.k].name, note: KINDS[it.k].note, pts: PTS.pick, soup: p.soup - before, item: it, have: have(p, sty).filter(Boolean).length });
      if (have(p, sty).every(Boolean)) {                                        // 5つそろった：汁が戻り、具材の枠は空に戻って次のセットへ（余りは残る）
        const b2 = p.soup; p.soup = Math.min(100, p.soup + SET_SOUP * half); STYLES[sty].set.forEach(function (k) { p.kinds[k]--; });
        p.sets[sty] = (+p.sets[sty] || 0) + 1; sim.addScore(PTS.set, 'imoni');
        sim.emit('potSet', { style: sty, name: STYLES[sty].name, pts: PTS.set, soup: p.soup - b2, n: p.sets[sty] }); sim.requestSave = true;
      }
    }
    // 月山トンネルを抜けたら庄内風へ
    if (prevS < SWITCH_S && st.s >= SWITCH_S && p.style === 'inland') { p.style = 'shonai'; p.kinds = {}; p.soup = Math.min(100, p.soup + 5); sim.emit('potStyle', { style: 'shonai', name: STYLES.shonai.name, sub: STYLES.shonai.sub }); sim.requestSave = true; }
  }
  // いまの味の5つの具材がそろっているか（true/false の並び）
  function have(p, style) { return STYLES[style || p.style].set.map(function (k) { return p.kinds[k] > 0; }); }
  function setCount(p) { let n = 0; Object.keys(p.sets).forEach(function (k) { n += +p.sets[k] || 0; }); return n; }
  function bump(sim, amount) { const p = sim.st.pot, h = p && CG ? CG.hit(p, amount) : null; lose(sim, h != null ? h : amount * SPILL * (p ? Math.max(0.12, ease(p.soup)) : 1), 'crash'); if (sim.slosh) { sim.slosh.vz += 5; sim.slosh.vx += (Math.random() - 0.5) * 6; } }

  // ---------------------------------------------------------------- 章
  function snap(st) { return { soup: st.pot ? st.pot.spilt : 0, coll: st.collisions, viol: st.regCount + st.sigCount + Object.keys(st.camHit || {}).length + (st.pedHits || 0), wreck: st.wrecks, combo: 0 }; }
  function chapterTick(sim, prevS) {
    const st = sim.st; if (sim.practice || !st.stars) return;
    const list = sim._chapters || (sim._chapters = chaptersOf(sim.course));
    if (st.ch) { st.ch.combo = Math.max(st.ch.combo, st.comboDist); const c = CHAPTERS[st.ch.n - 1]; if (st.s >= Math.min(c.end, sim.course.end - 0.5)) endChapter(sim, c); }
    if (!st.ch) for (const c of list) {
      const a = Math.max(c.start, sim.course.start);
      if (st.stars[c.id] == null && st.s >= a && st.s < c.end - 60) { st.ch = Object.assign({ n: c.n }, snap(st)); sim.emit('chapterStart', { ch: c }); break; }
    }
  }
  function judge(st) {
    const a = st.ch, b = snap(st);
    const clean = a.coll === b.coll && a.viol === b.viol && a.wreck === b.wreck;
    const spilt = b.soup - a.soup, third = st.pot ? spilt <= (CG ? CG.limit(st.pot, 'c' + a.n, st.season) : 8) : a.combo >= 3000;
    return { stars: [true, clean, third], spilt: spilt };
  }
  function endChapter(sim, c) {
    const st = sim.st, r = judge(st), n = r.stars.filter(Boolean).length, bits = r.stars.reduce(function (m, v, i) { return m | (v ? 1 << i : 0); }, 0);
    st.stars[c.id] = bits; st.ch = null;
    sim.addScore(PTS.star * n, 'chapter');
    let fresh = 0;
    if (R13.records && R13.records.chapterStars) fresh = R13.records.chapterStars(st.driver, c.id, bits);
    sim.emit('chapterEnd', { ch: c, stars: r.stars, n: n, pts: PTS.star * n, spilt: r.spilt, pot: st.pot || null, season: st.season, fresh: fresh });
    sim.requestSave = true;
  }
  const CHECKS = function (pot, chapterId, season) { return [JE('走破', 'Reach the end'), JE('無事故・無違反', 'No accidents or violations'), pot ? (CG && pot.cargo ? CG.checkText(pot, chapterId, season) : JE('こぼさず運ぶ（−8% まで）', 'No spills (max −8%)')) : JE('コンボ 1.3 倍以上', 'Combo 1.3× or more')]; };

  // ---------------------------------------------------------------- ゴール：芋煮会
  const RANKS = [[195, JE('大にぎわい！ おかわりの列ができました', 'A roaring success! People lined up for seconds')], [160, JE('みんな笑顔。湯気の向こうに日本海', 'Smiles all around, and the sea beyond the steam')], [115, JE('ほっこり。体も心もあたたまりました', 'Cozy. It warmed body and soul')], [65, JE('ちょっと少なめ。それでも喜ばれました', 'A little short, but everyone was grateful')], [0, JE('汁はわずか…。次はゆっくり運ぼう', 'Hardly any broth… Carry it gently next time')]];
  function finish(sim) {
    const st = sim.st, p = st.pot;
    if (st.ch) endChapter(sim, CHAPTERS[st.ch.n - 1]);
    if (!p || p.result) return;
    const sets = setCount(p), len = RT.courseLength(sim.course) / RT.TOTAL, own = CG ? CG.of(p).ranks : null;
    const serv = Math.round(p.soup + p.n * 2 + sets * 10), pts = Math.round(serv * PTS.serving * (0.35 + 0.65 * len) / 10) * 10;
    let rank = RANKS[RANKS.length - 1][1]; const need = 0.72 + 0.28 * len; for (let i = 0; i < RANKS.length; i++) if (serv >= RANKS[i][0] * need) { rank = own ? own[i] : RANKS[i][1]; break; }
    p.result = { servings: serv, pts: pts, rank: rank, soup: Math.round(p.soup), n: p.n, total: p.items.length, sets: sets };
    sim.addScore(pts, 'imoni');
  }

  R13.imoni = { KINDS: KINDS, STYLES: STYLES, CHAPTERS: CHAPTERS, PTS: PTS, SWITCH_S: SWITCH_S, CHECKS: CHECKS, chaptersOf: chaptersOf, styleAt: styleAt, placeable: placeable, plan: plan, fresh: fresh, isOn: isOn,
    slosh: slosh, ease: ease, limitOf: limitOf, spillRate: spillRate, setCount: setCount, PICK_SOUP: PICK_SOUP, SET_SOUP: SET_SOUP, tick: tick, have: have, bump: bump, finish: finish, judge: judge };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
