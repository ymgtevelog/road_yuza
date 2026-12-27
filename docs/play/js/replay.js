/* replay.js — ゴール後の「ハイライト・リプレイ」。走行の記録（0.5秒ごとの位置）から見どころの区間を切り出し、
   沿道の固定カメラ・ヘリ・並走・正面などのテレビ中継風のカメラで再生する。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route, Game = G.R13Game;
  if (!R13 || !Game || !THREE) return;
  const CLIPS = [
    { name: JE('文翔館前の交差点', 'The junction at Bunshokan'), from: 1180, to: 1700 },
    { name: JE('月山道路のワインディング', 'Winding Gassan Road'), from: 14550, to: 15250 },
    { name: JE('月山トンネルを抜けて', 'Out of Gassan Tunnel'), from: 16460, to: 17340 },
    { name: JE('庄内平野の風車', 'Wind turbines of the Shonai Plain'), from: 23150, to: 24000 },
    { name: JE('十六羅漢岩へ', 'To the Juroku Rakan Rocks'), from: 33480, to: 33990 }
  ];
  const MAX_CLIP = 28;                                   // 1つの区間は長くても28秒に収める（早送り）
  const SHOTS = ['track', 'heli', 'side', 'front', 'track', 'chase', 'low'];

  function el(id) { return document.getElementById(id); }
  function overlay() {
    let o = el('ov-replay');
    if (o) return o;
    o = document.createElement('div'); o.id = 'ov-replay';
    o.innerHTML = '<div class="rp-bar rp-top"><span class="rp-rec">● REPLAY</span><span class="rp-title" id="rp-title"></span></div>' +
      JE('<div class="rp-bar rp-bot"><span class="rp-cap" id="rp-cap"></span><span class="rp-btns"><button class="btn" id="rp-cam">🎥 カメラ</button><button class="btn" id="rp-next">⏭ 次へ</button><button class="btn primary" id="rp-exit">終了</button></span></div>', '<div class="rp-bar rp-bot"><span class="rp-cap" id="rp-cap"></span><span class="rp-btns"><button class="btn" id="rp-cam">🎥 Camera</button><button class="btn" id="rp-next">⏭ Next</button><button class="btn primary" id="rp-exit">Exit</button></span></div>');
    document.body.appendChild(o);
    return o;
  }
  function clipsFor(sim) {
    const rec = sim.rec, n = rec.s.length;
    if (n < 4) return [];
    const sMax = []; let m = -1e9; for (let i = 0; i < n; i++) { m = Math.max(m, rec.s[i]); sMax.push(m); }
    const g = { s: rec.s, x: rec.x, dt: rec.dt, sMax: sMax };
    const out = [], list = sim.course.legs ? sim.course.legs.map(function (l) { return { name: l.name, from: l.a + 40, to: l.b - 12 }; }) : CLIPS;      // おためし便は、場面ごとに見せる
    list.forEach(function (c) {
      if (c.from < sim.course.start || c.to > sim.course.end + 1) return;
      const t0 = R13.ghost.timeAtS(g, c.from), t1 = R13.ghost.timeAtS(g, c.to);
      if (t0 == null || t1 == null || t1 - t0 < 2) return;
      out.push({ name: c.name, t0: t0, t1: t1, rate: Math.max(1, (t1 - t0) / MAX_CLIP), g: g });
    });
    if (!out.length) {                                    // 見どころがないコース：最後の 600 m
      const end = sMax[n - 1], t1 = R13.ghost.timeAtS(g, end), t0 = R13.ghost.timeAtS(g, Math.max(sMax[0], end - 600));
      if (t0 != null && t1 != null && t1 > t0) out.push({ name: JE('ゴール', 'Goal'), t0: t0, t1: t1, rate: Math.max(1, (t1 - t0) / MAX_CLIP), g: g });
    }
    return out;
  }

  Game.startReplay = function () {
    const sim = this.sim; if (!sim || !sim.rec) return;
    const clips = clipsFor(sim);
    if (!clips.length) return;
    this.rp = { clips: clips, ci: 0, t: clips[0].t0, shot: null, shotT: 0, si: 0, prev: null, sm: null };
    this.mode = 'replay';
    el('ov-result').classList.remove('on');
    const hud = el('hud'); if (hud) { this.rp.hudVis = hud.style.visibility; hud.style.visibility = 'hidden'; }
    overlay().classList.add('on');
    this.renderer.setGhost(null);
    this.renderer.npcMeshes.forEach(function (m) { if (m) m.visible = false; });
    // エンディングの夕やけ空のままにせず、走ったときの景色（設定の景観）で見せる
    const r = this.renderer; if (r.sceneryId === 'dusk') { this.rp.dusk = true; if (r._fw) r._fw.visible = false; r.setScenery(this.settings.scenery); r.clearChunks(); }
    this._rpWarm();
    const self = this;
    el('rp-exit').onclick = function () { self.endReplay(); };
    el('rp-next').onclick = function () { self._rpNextClip(); };
    el('rp-cam').onclick = function () { self.rp.si++; self.rp.shot = null; };
    this._rpTitle();
  };
  Game._rpWarm = function () { const c = this.rp.clips[this.rp.ci]; this.renderer.warm(R13.ghost.posAt(c.g, c.t0).s); };      // 場面が変わる前に、その場所の景色を用意する
  Game._rpTitle = function () {
    const c = this.rp.clips[this.rp.ci];
    el('rp-title').textContent = (this.rp.ci + 1) + ' / ' + this.rp.clips.length + JE('　', '  ') + c.name;
  };
  Game._rpNextClip = function () {
    const rp = this.rp; rp.ci++;
    if (rp.ci >= rp.clips.length) { this.endReplay(); return; }
    rp.t = rp.clips[rp.ci].t0; rp.shot = null; rp.prev = null; rp.sm = null; rp.camPos = null; this._rpWarm(); this._rpTitle();
  };
  Game.endReplay = function () {
    const rp = this.rp; this.rp = null;
    overlay().classList.remove('on');
    const hud = el('hud'); if (hud && rp) hud.style.visibility = rp.hudVis || '';
    this.mode = 'result';
    const r = this.renderer; if (rp && rp.dusk) { r.setScenery('dusk'); r.clearChunks(); r.warm(RT.TOTAL - 1); if (r._fw) r._fw.visible = true; }
    r.camInit = false;
    el('ov-result').classList.add('on');
  };

  // カメラの割り付け
  function pick(rp, s, x, kind) {
    const side = (Math.floor(s / 37) % 2) ? 1 : -1;
    if (kind === 'track') {
      const cs = s + 55 + (s % 17), p = RT.pointAt(cs, x + side * (RT.halfWidth(cs) + 7.5));
      return { kind: kind, fixed: new THREE.Vector3(p.x, p.y + 1.7, p.z), until: cs + 22 };
    }
    return { kind: kind, side: side, until: s + 1e9 };
  }
  Game._rpTick = function (dt) {
    const rp = this.rp, sim = this.sim, r = this.renderer;
    let c = rp.clips[rp.ci];
    rp.t += dt * c.rate;
    if (rp.t >= c.t1) { this._rpNextClip(); if (!this.rp) return; c = rp.clips[rp.ci]; }
    const p = R13.ghost.posAt(c.g, rp.t), p2 = R13.ghost.posAt(c.g, rp.t + 0.25);
    const speed = Math.max(0, (p2.s - p.s) / 0.25), vx = (p2.x - p.x) / 0.25;
    // 0.5秒ごとの記録を、なめらかに
    if (!rp.sm) rp.sm = { s: p.s, x: p.x, v: speed };
    const k = Math.min(1, dt * 12);
    rp.sm.s += (p.s - rp.sm.s) * k; rp.sm.x += (p.x - rp.sm.x) * k; rp.sm.v += (speed - rp.sm.v) * Math.min(1, dt * 3);
    const s = rp.sm.s, x = rp.sm.x;
    rp.shotT += dt;
    if (!rp.shot || rp.shotT > 5.5 || s > rp.shot.until) {
      let kind = SHOTS[rp.si % SHOTS.length];
      // トンネルの中と出入口の近くは、壁や山にカメラが埋まらないよう車の近くのカメラだけ
      if ((RT.inTunnel(s - 150) || RT.inTunnel(s + 250) || (RT.inShed && (RT.inShed(s, 60) || RT.inShed(s + 100, 60)))) && kind !== 'low' && kind !== 'front') kind = rp.si % 2 ? 'low' : 'chase';
      rp.shot = pick(rp, s, x, kind); rp.si++; rp.shotT = 0;
    }
    const car = RT.pointAt(s, x), h = car.h;
    const fwd = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h)), right = new THREE.Vector3(Math.cos(h), 0, Math.sin(h));
    const target = new THREE.Vector3(car.x, car.y + 0.8, car.z);
    let pos, fov = 40;
    const sh = rp.shot;
    if (sh.kind === 'track') { pos = sh.fixed; const d = pos.distanceTo(target); fov = Math.max(12, Math.min(55, 2 * Math.atan(5 / d) * 180 / Math.PI)); }
    else if (sh.kind === 'heli') { pos = target.clone().addScaledVector(fwd, -24).addScaledVector(right, 5 * sh.side); pos.y += 20; fov = 40; }
    else if (sh.kind === 'side') { pos = target.clone().addScaledVector(right, 6.5 * sh.side).addScaledVector(fwd, 1.5); pos.y += 0.3; fov = 46; }
    else if (sh.kind === 'front') { pos = target.clone().addScaledVector(fwd, 9).addScaledVector(right, 1.2 * sh.side); pos.y += 0.4; fov = 44; }
    else if (sh.kind === 'low') { pos = target.clone().addScaledVector(fwd, -4.2).addScaledVector(right, 1.6 * sh.side); pos.y -= 0.45; fov = 58; target.addScaledVector(fwd, 6); }
    else { pos = target.clone().addScaledVector(fwd, -7.5); pos.y += 1.9; fov = 55; target.addScaledVector(fwd, 8); }
    if (rp.camPos && sh.kind !== 'track' && rp.lastKind === sh.kind) pos = rp.camPos.lerp(pos, Math.min(1, dt * 4));
    rp.camPos = pos.clone(); rp.lastKind = sh.kind;
    const fake = Object.create(sim);
    fake.st = Object.create(sim.st); fake.st.s = s; fake.st.x = x; fake.st.speed = rp.sm.v; fake.st.maxS = s;
    fake.npcs = []; fake._evN = null; fake._amb = null; fake._work = null; fake.weather = RT.weatherAt(sim.st.season, s); fake.wind = R13.events ? R13.events.windAt(sim.st.season, s, rp.t, rp.sm.v) : null; fake.vx = vx * 0.3; fake.steer = Math.max(-1, Math.min(1, vx * 0.4)); fake.shoulder = false;
    r.render(fake, dt, { brake: speed < rp.sm.v - 0.5, shakeOn: false, cine: { pos: pos, look: target, fov: fov } });
    el('rp-cap').textContent = Math.round(rp.sm.v * 3.6) + ' km/h' + (c.rate > 1.05 ? JE('　▶▶ ×', '  ▶▶ ×') + c.rate.toFixed(1) : '');
  };

  const origFrame = Game._frame;
  Game._frame = function (ts) {
    if (this.mode === 'replay' && this.rp && this.renderer) {
      const now = ts / 1000; let dt = this.last ? now - this.last : 0.016; this.last = now; if (dt > 0.1) dt = 0.1;
      this._rpTick(dt);
      return;
    }
    return origFrame.call(this, ts);
  };
  const origGoal = Game._goal;
  Game._goal = function () {
    const ret = origGoal.apply(this, arguments);
    try {
      const box = el('res-box'), act = box && box.querySelector('.actions');
      if (act && this.sim && !this.sim.practice && clipsFor(this.sim).length) {
        const b = document.createElement('button'); b.className = 'btn'; b.id = 'res-replay'; b.textContent = JE('🎬 リプレイ', '🎬 Replay');
        const self = this; b.onclick = function () { self.startReplay(); };
        act.insertBefore(b, act.firstChild);
      }
    } catch (e) { /* リプレイなしで続ける */ }
    return ret;
  };
  const origBack = Game.onBack;
  if (origBack) Game.onBack = function () { if (this.mode === 'replay') { this.endReplay(); return true; } return origBack.apply(this, arguments); };
})(typeof window !== 'undefined' ? window : globalThis);
