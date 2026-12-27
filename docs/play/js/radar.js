/* The Road to YUZA — 追い越しガイド（HUD の右上）
   自分の車・前を走る車・対向車の位置を、車線の図で見せる。
   見出し：自分の車線で前を走る車の名前と車間。図の下：追い越しの目安（対向車までの秒数・追い越し禁止）と、
   取締りまでの回数（線越え n/8・信号無視 n/5）。描画は 0.1 秒ごと（Game._hud から呼ばれる）。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {};
  const NAMES = { seika: JE('庄内青果便', 'Produce'), sengyo: JE('庄内鮮魚便', 'Fish'), beikoku: JE('庄内米穀便', 'Rice') };
  const KINDS = { sedan: JE('乗用車', 'Car'), kei: JE('軽自動車', 'Mini car'), van: JE('ワゴン車', 'Minivan'), suv: 'SUV', truck: JE('トラック', 'Truck') };
  const LIVERY = { seika: '#57b04a', sengyo: '#2b7cc4', beikoku: '#c9952a' };
  const EVC = { ambulance: ['#ffffff', '#e8202a'], patrol: ['#ffffff', '#111111'], tractor: ['#e0482c', '#ffe08a'], combine: ['#e0482c', '#ffe08a'], plow: ['#f6b81e', '#7a4a00'], broken: ['#8fa6b8', '#ff5a3c'], cyclist: ['#4aa0ff', '#ffffff'] };      // 道の出来事の車
  const AHEAD = 170, BEHIND = 28;        // 図に入れる範囲（m）

  let el = null, cv = null, ctx = null, hd = null, ft = null, ft2 = null, W = 0, H = 0;
  function build() {
    const hud = document.getElementById('hud'); if (!hud) return false;
    el = document.createElement('div'); el.className = 'hud-radar'; el.id = 'h-radar';
    el.innerHTML = '<div class="rd-h"><span class="rd-n"></span><b class="rd-d"></b></div><canvas width="300" height="148"></canvas><div class="rd-f"></div><div class="rd-f2"></div>';
    hud.appendChild(el);
    cv = el.querySelector('canvas'); ctx = cv.getContext('2d'); W = cv.width; H = cv.height;
    hd = { n: el.querySelector('.rd-n'), d: el.querySelector('.rd-d') }; ft = el.querySelector('.rd-f'); ft2 = el.querySelector('.rd-f2');
    return true;
  }

  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // 前を走る車（自分の車線）と、いちばん近い対向車
  function scan(sim) {
    const st = sim.st, RT = R13.route, half = sim.dims.len / 2;
    let lead = null, onc = null;
    for (const n of sim.npcs) {
      if (n.hidden || n.free) continue;
      const d = n.s - st.s;
      if (n.dir > 0) {
        if (d > 0 && Math.abs(n.x - st.x) < 2.0) { const gap = d - half - n.len / 2; if (!lead || gap < lead.gap) lead = { n: n, gap: gap }; }
      } else if (d > -half && (!onc || d < onc.d)) onc = { n: n, d: d };
    }
    return { lead: lead, onc: onc, RT: RT };
  }

  function update(game, sim) {
    const on = !!(game.settings && game.settings.radar !== false) && game.mode !== 'photo';
    if (!el && !build()) return;
    const seg = document.getElementById('h-seg');
    const show = on && !(seg && seg.classList.contains('on'));
    el.classList.toggle('on', show);
    if (!show) return;
    const st = sim.st, RT = R13.route, sc = scan(sim), kmh = st.speed * 3.6;
    const L = RT.lanesAt(st.s), O = RT.oppLanesAt(st.s), yellow = RT.isYellow(st.s);

    // 見出し
    if (sc.lead && sc.lead.gap < 220) {
      const n = sc.lead.n;
      hd.n.textContent = n.ev && R13.events ? R13.events.KIND[n.ev].icon + ' ' + R13.events.KIND[n.ev].name : n.bus ? (n.bus === 'route' ? JE('🚌 芋煮交通', '🚌 Bus') : JE('🚌 高速バス', '🚌 Coach')) : (n.livery ? '🚚 ' + NAMES[n.livery] : (R13.parked && R13.parked.isKeitora(n) ? JE('軽トラ', 'Mini truck') : KINDS[n.kind]) || JE('車', 'Car'));
      hd.d.textContent = Math.max(0, Math.round(sc.lead.gap)) + ' m';
      hd.d.className = 'rd-d' + (sc.lead.gap < Math.max(8, st.speed * 1.2) ? ' near' : '');
    } else { hd.n.textContent = JE('前方', 'Ahead'); hd.d.textContent = JE('クリア', 'Clear'); hd.d.className = 'rd-d ok'; }

    // 追い越しの目安
    let msg = '', cls = ''; const RW = R13.roadwork, wk = RW && RW.blocks(sim, st.s);
    if (wk) { msg = JE('🚧 片側交互通行', '🚧 One-lane traffic'); cls = 'warn'; }
    else if (O === 0 || (L >= 2 && O !== 1)) {
      // 片側2車線以上：となりの車線が空いているか（左・右とも。○＝空き、×＝車がいる、－＝車線なし）
      if (L >= 2) {
        const LW = RT.LANE_W, me = Math.max(0, Math.min(L - 1, Math.round(-st.x / LW - 0.5)));
        const free = function (lane) {
          if (lane < 0 || lane > L - 1) return null;
          const lx = RT.lateralOfLane(lane, 1);
          for (const n of sim.npcs) { if (n.hidden || n.dir < 0 || n.cross) continue; const d = n.s - st.s; if (Math.abs(n.x - lx) < 1.6 && d > -14 && d < 22) return false; }
          return true;
        };
        const mk = function (v) { return v === null ? JE('－', '–') : (v ? '○' : '×'); };
        const lf = free(me + 1), rf = free(me - 1);
        msg = JE('車線変更　左', 'Lane change: L') + mk(lf) + JE('　右', '  R') + mk(rf);
        cls = (lf === false || rf === false) ? 'warn' : 'info';
      } else { msg = JE('一方通行', 'One-way'); cls = 'info'; }
    }
    else if (L >= 2) { msg = JE('登坂車線　遅い車は左へ', 'Slow cars keep left'); cls = 'info'; }
    else if (yellow) { msg = JE('🚫 追い越し禁止', '🚫 No passing'); cls = 'ng'; }
    else {
      let yAhead = 0; for (let d = 20; d <= 260; d += 20) if (RT.isYellow(st.s + d)) { yAhead = d; break; }
      const o = sc.onc;
      const close = o ? Math.max(1, st.speed + o.n.v) : 1, t = o ? (o.d - sim.dims.len) / close : Infinity;
      if (o && o.d < 520 && t < 7) { msg = JE('✕ 対向車 ', '✕ Oncoming ') + Math.max(0, t).toFixed(1) + JE(' 秒　待って', ' s · wait'); cls = 'ng'; }
      else if (o && o.d < 520 && t < 12) { msg = JE('⚠ 対向車 ', '⚠ Oncoming ') + t.toFixed(0) + JE(' 秒', ' s'); cls = 'warn'; }
      else if (yAhead && yAhead < 200) { msg = JE('⚠ ', '⚠ No passing in ') + yAhead + JE(' m 先 追越し禁止', ' m'); cls = 'warn'; }
      else { msg = JE('✓ 追い越しOK', '✓ OK to pass') + (o && o.d < 900 ? JE('　対向 ', ' · car ') + Math.round(o.d / 50) * 50 + 'm' : ''); cls = 'ok'; }
    }
    if (ft.textContent !== msg) ft.textContent = msg;
    ft.className = 'rd-f ' + cls;
    const RU = R13.rules;
    const reg = RU ? st.regCount % RU.REG_EVERY : 0, sig = RU ? st.sigCount % RU.SIGNAL_EVERY : 0;
    const m2 = JE('線越え ', 'Line ') + reg + '/' + (RU ? RU.REG_EVERY : 8) + JE('　信号無視 ', ' · Light ') + sig + '/' + (RU ? RU.SIGNAL_EVERY : 5) + (st.pedHits ? JE(' 🚶', ' · 🚶') + st.pedHits : '');
    if (ft2.textContent !== m2) ft2.textContent = m2;

    // 図
    const g = ctx; g.clearRect(0, 0, W, H);
    const lanesTot = Math.max(1, L + O), pad = 18, rw = W - pad * 2, cw = rw / lanesTot, LW = RT.LANE_W;
    const ys = function (d) { return 8 + (AHEAD - d) / (AHEAD + BEHIND) * (H - 16); };
    const xs = function (lat) { return pad + (lat + L * LW) / (lanesTot * LW) * rw; };
    // 路面と路肩
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(4, 0, W - 8, H);
    g.fillStyle = '#3a4048'; g.fillRect(pad, 0, rw, H);
    g.fillStyle = '#fff'; g.fillRect(pad - 2, 0, 2.5, H); g.fillRect(pad + rw - 0.5, 0, 2.5, H);
    // 車線の線
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.setLineDash([9, 9]); g.lineDashOffset = -(st.s * 0.9) % 18;
    for (let i = 1; i < lanesTot; i++) {
      if (i === L) continue;
      g.beginPath(); g.moveTo(pad + i * cw, 0); g.lineTo(pad + i * cw, H); g.stroke();
    }
    if (O > 0) {
      // 中央線：黄色（追い越し禁止）は実線、白の破線は追い越し可。前方の変わり目も描く
      const x = pad + L * cw;
      for (let d = -BEHIND; d < AHEAD; d += 10) {
        const yel = RT.isYellow(st.s + d + 5);
        g.setLineDash(yel ? [] : [9, 9]); g.strokeStyle = yel ? '#f0a020' : 'rgba(255,255,255,0.95)'; g.lineWidth = yel ? 3 : 2;
        g.beginPath(); g.moveTo(x, ys(d)); g.lineTo(x, ys(d + 10)); g.stroke();
      }
    }
    g.setLineDash([]);
    // 車
    const car = function (lat, d, len, wid, col, edge, dir) {
      const w = Math.max(9, wid / LW * cw * 0.9), h = Math.max(12, len * 2.0), x = xs(lat) - w / 2, y = ys(d) - h / 2;
      if (y > H || y + h < 0) return;
      g.fillStyle = col; rrect(g, x, y, w, h, 3); g.fill();
      if (edge) { g.strokeStyle = edge; g.lineWidth = 2.5; g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; const ay = dir > 0 ? y + 3 : y + h - 3;
      g.beginPath(); g.moveTo(x + w / 2, ay + (dir > 0 ? -1 : 1)); g.lineTo(x + w / 2 - 3, ay + (dir > 0 ? 4 : -4)); g.lineTo(x + w / 2 + 3, ay + (dir > 0 ? 4 : -4)); g.fill();
    };
    for (const n of sim.npcs) {
      if (n.hidden) continue;
      const d = n.s - st.s; if (d < -BEHIND - 5 || d > AHEAD + 5) continue;
      if (n.cross && Math.abs(n.x) < 14) { car(n.x, d, n.wid, n.len, '#8fa6b8', null, 1); continue; }      // 交差点を横切る車
      if (n.free) continue;
      if (n.ev) car(n.x, d, Math.max(3, n.len), Math.max(1.2, n.wid), EVC[n.ev][0], EVC[n.ev][1], 1);
      else if (n.dir > 0) car(n.x, d, n.len, n.wid, n.bus ? '#ffe2b4' : (n.livery ? '#f2f2ee' : '#c9d2dc'), n.bus ? '#e0702c' : (n.livery ? LIVERY[n.livery] : null), 1);
      else car(n.x, d, n.len, n.wid, '#e0505a', null, -1);
    }
    if (RW && RW.active(sim) && st.s > RW.W.sA - AHEAD - 20 && st.s < RW.W.t1 + BEHIND) {      // 工事：コーンの列
      g.fillStyle = '#ff7a2a'; for (let q = RW.W.t0; q <= RW.W.t1; q += 7) { const d = q - st.s; if (d < -BEHIND || d > AHEAD) continue; g.beginPath(); g.arc(xs(RW.coneX(q)), ys(d), 3.4, 0, 6.3); g.fill(); } }
    if (R13.imoniView) R13.imoniView.radarDots(g, sim, xs, ys, AHEAD, BEHIND);      // 道の上の具材（金色の丸）
    car(st.x, 0, sim.dims.len, sim.dims.wid, '#ffc83a', '#fff4c0', 1);
  }

  R13.radar = { update: update };
})(typeof window !== 'undefined' ? window : globalThis);
