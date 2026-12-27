/* trial.js — 5分のおためし便。5つの名場面（七日町と文翔館 → 月山道路 → 月山トンネルの出口 → 庄内平野の風車 → 十六羅漢岩）だけを、続けて走る。
   ・名前の登録なしで、タイトルから1回押すだけで始まる。途中の保存と、記録・解放ポイントへの反映はしない（保存中の旅はそのまま残る）
   ・場面と場面のあいだは、暗転して次の場面の題と、34 km の道のりのどこにいるかを見せる
   ・ゴールの花火のあと、結果と「全行程で出発」への案内
   コース（場面の区切り）は route-data.js の trial、計算は simulation.js。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13, Game = G.R13Game, RT = R13 && R13.route; if (!R13 || !Game || !RT) return;
  const REC = R13.records, GA = R13.garage, CG = R13.cargo, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  const C = RT.courseById('trial'), L = C.legs;

  Game.startTrial = function () {
    if (R13.finale) R13.finale.clear(this);
    const S = this.settings, d = this.driver && REC.getDriver(this.driver), pts = d ? d.points || 0 : 0;
    const car = d && GA.isCarUnlocked(d.car, pts) ? d.car : 'tourer', color = d && GA.isColorUnlocked(d.color, pts, REC.starCount(d.name)) ? d.color : 'benibana';
    const sim = new R13.Sim({ course: 'trial', driver: d ? d.name : 'GUEST', car: car, color: color, missions: R13.journey.drawMissions(C, ''), pastSeg: {}, season: S.season || 'autumn', ghost: null, cargo: CG.chosen(S) });
    this.tut = null; this.gen = REC.getData().eraseGen || 0; this._leg = null; sim.startStamp(); sim.st.stars0 = 0;
    this._beginTrip(sim, d ? d.name : JE('おためし', 'TRIAL'));
  };

  // ================================================================ 場面のつなぎ：暗転 → 題 → 次の場面
  // 34 km の道のりの中で、いまの場面がどこかを示す図
  function lineMap(i) {
    const W = 520, x = function (s) { return 22 + (W - 44) * s / RT.TOTAL; }, y = function (s) { const u = s / RT.TOTAL; return 40 - 24 * Math.exp(-Math.pow((u - 0.47) / 0.12, 2)); };
    let p = ''; for (let k = 0; k <= 60; k++) { const s = RT.TOTAL * k / 60; p += (k ? 'L' : 'M') + x(s).toFixed(1) + ' ' + y(s).toFixed(1); }
    return '<svg viewBox="0 0 ' + W + ' 62" aria-hidden="true"><path d="' + p + '" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="4" stroke-linecap="round"/>' +
      L.map(function (g, k) { const m = (g.a + g.b) / 2; return '<circle cx="' + x(m).toFixed(1) + '" cy="' + y(m).toFixed(1) + '" r="' + (k === i ? 9 : 6) + '" fill="' + (k < i ? '#ffd36a' : (k === i ? '#ff7a4a' : '#22303e')) + '" stroke="#fff" stroke-width="' + (k === i ? 3 : 2) + '"/>'; }).join('') +
      JE('<text x="22" y="60">山形市</text><text x="', '<text x="22" y="60">Yamagata</text><text x="') + (W * 0.47).toFixed(0) + JE('" y="60" text-anchor="middle">月山</text><text x="', '" y="60" text-anchor="middle">Mt. Gassan</text><text x="') + (W - 22) + JE('" y="60" text-anchor="end">遊佐町</text></svg>', '" y="60" text-anchor="end">Yuza</text></svg>');
  }
  function overlay() {
    let o = $('ov-leg'); if (o) return o; o = document.createElement('div'); o.id = 'ov-leg'; document.body.appendChild(o); return o;
  }
  const OUT = 0.34, MIN = 1.75, IN = 0.45;                        // 暗くなる・題を見せる（最短）・明るくなる（秒）
  Game._legStart = function (h) {
    const o = overlay(), g = L[h.to]; this._leg = { t: 0, to: h.to, step: 0 };
    o.innerHTML = JE('<div class="lg-in"><span class="lg-n">場面 ', '<div class="lg-in"><span class="lg-n">Scene ') + (h.to + 1) + ' / ' + L.length + JE('　', ' · ') + esc(g.short) + '</span><b class="lg-name">' + esc(g.name) + '</b><span class="lg-sub">' + esc(g.sub) + '</span>' + lineMap(h.to) + '</div>';
    o.classList.add('on'); o.classList.remove('off'); this.audio.sfx('scene');
  };
  const holdTick = Game._holdTick;
  Game._holdTick = function (dt) {
    const q = this._leg; if (!q) return holdTick.apply(this, arguments);
    q.t += dt; const sim = this.sim, r = this.renderer;
    if (q.step === 0 && q.t >= OUT + 0.06) {                       // 暗いあいだに、次の場所の絵を用意する
      q.step = 1; if (sim.hold && sim.hold.type === 'leg') sim.resolveHold(); this._handleEvents(); this._sightReset(); if (r.resetWeather) r.resetWeather(); r.camInit = false; r.warm(sim.st.s); r.warm(sim.st.s + 200); q.t = OUT + 0.06;
    } else if (q.step === 1 && q.t >= MIN) {
      q.step = 2; $('ov-leg').classList.add('off'); this._leg = null; const o = $('ov-leg'); setTimeout(function () { if (o.classList.contains('off')) o.classList.remove('on', 'off'); }, IN * 1000);
      this.mode = 'drive'; this.audio.engineStart(); this.acc = 0;
    }
  };
  const toTitle = Game.toTitle;
  Game.toTitle = function () { this._leg = null; const o = $('ov-leg'); if (o) o.classList.remove('on', 'off'); return toTitle.apply(this, arguments); };

  // ================================================================ 結果
  Game._trialDone = function () {
    const sim = this.sim, st = sim.st, self = this, RU = R13.rules, fmt = function (n) { return Math.round(n).toLocaleString('ja-JP'); }, bd = st.bd, ev = st.ev || { n: 0, ok: 0 };
    const rows = [[JE('走行距離（コンボ込み）', 'Distance (with combo)'), bd.distance], [st.pot ? CG.of(st.pot).name + JE('（集めた物・ゴール）', ' (items and goal)') : JE('荷', 'Load'), bd.imoni || 0], [JE('道の出来事', 'Road events'), bd.event || 0], [JE('ていねいな運転', 'Careful driving'), (bd.bend || 0) + (bd.signal || 0) + (bd.wave || 0)], [JE('絶景・生きもの', 'Views and wildlife'), (bd.vista || 0) + (bd.wild || 0)], [JE('ミッション', 'Missions'), bd.mission || 0], [JE('減点', 'Penalties'), -(bd.penalty || 0)]].filter(function (r) { return r[1]; });
    $('res-box').innerHTML = JE('<div class="res-head"><div><div class="hint">おためし便　5つの名場面　', '<div class="res-head"><div><div class="hint">5-Minute Trial · five highlights · ') + RT.seasonById(st.season).icon + ' ' + RT.seasonById(st.season).name + JE('</div><h2>🏁 遊佐に到着！</h2></div><div style="text-align:right"><div class="res-score">', '</div><h2>🏁 You reached Yuza!</h2></div><div style="text-align:right"><div class="res-score">') + fmt(st.finalScore) + JE('<small style="font-size:16px"> 点</small></div><div class="res-rank">タイム ', '<small style="font-size:16px"> pts</small></div><div class="res-rank">Time ') + RU.formatTime(st.time) + '</div></div></div>' +
      (R13.imoniView ? R13.imoniView.resultHtml(st, sim.course) : '') +
      '<div class="res-grid"><div><table class="res-table">' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="' + (r[1] < 0 ? 'neg' : '') + '">' + (r[1] > 0 ? '+' : '−') + fmt(Math.abs(r[1])) + '</td></tr>'; }).join('') + '</table></div>' +
      JE('<div class="trial-next"><b>全行程 34 km では、このほかに…</b><ul><li>寒河江・酒田など 11 のまちと、道の駅のおみやげ</li><li>月山道路の片側交互通行、救急車や農機との出会い', '<div class="trial-next"><b>The full 34 km has even more…</b><ul><li>11 towns, from Sagae to Sakata, and souvenirs at the Michi-no-Eki</li><li>One-lane roadwork on Gassan Road, ambulances, farm vehicles and more') + (ev.n ? JE('（今回 ', ' (this time ') + ev.ok + ' / ' + ev.n + JE('）', ')') : '') + JE('</li><li>6つの章の★と、荷ごとの配達記録</li></ul><button class="btn big primary" id="tr-full">🚗 全行程で出発<small>山形 → 遊佐　34 km・約45分（途中で保存できます）</small></button></div></div>', '</li><li>Stars for six chapters, and a delivery record for every load</li></ul><button class="btn big primary" id="tr-full">🚗 Drive the full route<small>Yamagata → Yuza · 34 km · about 45 min (you can save on the way)</small></button></div></div>') +
      this._albumHtml() + JE('<p class="hint">おためし便は、記録と解放ポイントには入りません。</p><div class="row actions"><button class="btn" id="tr-again">🔁 もう一度</button><button class="btn blue" id="tr-cargo">📦 荷を変えて</button><button class="btn primary" id="tr-title">タイトルへ</button></div>', '<p class="hint">The trial doesn’t count toward records or unlock points.</p><div class="row actions"><button class="btn" id="tr-again">🔁 Again</button><button class="btn blue" id="tr-cargo">📦 Another load</button><button class="btn primary" id="tr-title">To title</button></div>');
    $('ov-result').classList.add('on'); if (R13.imoniView) R13.imoniView.drawResult(st);
    Array.prototype.forEach.call(document.querySelectorAll('#res-box .album-ph'), function (f) { f.onclick = function () { self.audio.sfx('tap'); self._albumOpen(+f.getAttribute('data-i')); }; });
    const leave = function (next) { return function () { self.audio.sfx('tap'); $('ov-result').classList.remove('on'); self.sim = null; self.toTitle(); if (next) next(); }; };
    $('tr-title').onclick = leave(); $('tr-full').onclick = leave(function () { self.courseId = 'full'; self.prevScreen = 'title'; self.show('driver'); }); $('tr-again').onclick = function () { $('ov-result').classList.remove('on'); self.startTrial(); };
    $('tr-cargo').onclick = function () { const i = CG.LIST.indexOf(CG.chosen(self.settings)), k = CG.LIST[(i + 1) % CG.LIST.length]; REC.setSetting('cargo', k); $('ov-result').classList.remove('on'); self.startTrial(); };
    { const i = CG.LIST.indexOf(CG.chosen(this.settings)), q = CG.def(CG.LIST[(i + 1) % CG.LIST.length]); $('tr-cargo').textContent = q.icon + JE(' 次は', ' Next: ') + q.name + JE('で', ''); }
    this._cardData = null;
    if (R13.finale) R13.finale.begin(this, function () { self.audio.stopBgm(); self._confetti(60); }); else { this.audio.stopBgm(); this._confetti(60); }
  };

  // ================================================================ 入口：タイトルのボタンと、区間チャレンジの1枚目のカード
  const bindUI = Game._bindUI;
  Game._bindUI = function () { const r = bindUI.apply(this, arguments), self = this, b = $('btn-trial'); if (b) b.onclick = function () { self.audio.unlock(); self.audio.sfx('tap'); self.prevScreen = 'title'; self.startTrial(); }; return r; };
  const courses = Game._renderCourses;
  Game._renderCourses = function () {
    const r = courses.apply(this, arguments), self = this, list = $('course-list'), div = document.createElement('div'); div.className = 'course-card trial';
    div.innerHTML = '<b>🎬 ' + esc(C.name) + '</b><span class="lbl">' + esc(C.label) + '</span><span class="meta">' + L.map(function (g) { return esc(g.name); }).join(' → ') + '</span><div class="tags"><span class="tag">⏱ ' + esc(C.guide) + JE('</span><span class="tag">名前の登録なし</span><span class="tag">記録には入りません</span></div>', '</span><span class="tag">No registration</span><span class="tag">Not recorded</span></div>');
    div.onclick = function () { self.audio.unlock(); self.audio.sfx('tap'); self.prevScreen = 'courses'; self.startTrial(); }; list.insertBefore(div, list.firstChild); return r;
  };
  R13.trial = { lineMap: lineMap, LEGS: L };
})(typeof window !== 'undefined' ? window : globalThis);
