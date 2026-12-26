/* events-audio.js — 道の出来事の音（すべて計算で作った音。録音は使っていない）
   ・救急車のサイレン：「ピーポー」の2つの高さ。近づくと高く、遠ざかると低く聞こえる（ドップラー効果）
   ・庄内町の風：うなる風と、ひゅうという高い音。清川だしは右から、冬の地吹雪は左から
   ・工事現場：機械のうなりと、うしろへ下がるときの「ピッ、ピッ」。冬はロータリー除雪車のうなり
   設定の「効果音」がオフのとき、止まっているとき（一時停止・結果）は鳴らない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, proto = R13 && R13.Audio && R13.Audio.prototype, RT = R13 && R13.route; if (!proto || !RT) return;
  function pan(c, x) { const p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) p.pan.value = x || 0; return p; }
  function chain(c, list, out) { for (let i = 0; i < list.length - 1; i++) list[i].connect(list[i + 1]); list[list.length - 1].connect(out); }
  function build(A) {
    const c = A.ctx, X = A.evx = {}, gain = function (v) { const g = c.createGain(); g.gain.value = v; return g; }, filt = function (t, f, q) { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, noise = function () { const n = c.createBufferSource(); n.buffer = A.noiseBuf; n.loop = true; return n; };
    // サイレン
    X.s1 = c.createOscillator(); X.s1.type = 'triangle'; X.s2 = c.createOscillator(); X.s2.type = 'square'; X.s1.frequency.value = 960; X.s2.frequency.value = 960; X.sg2 = gain(0.10); X.sf = filt('lowpass', 2600, 0.7); X.sg = gain(0); X.sp = pan(c, 0); X.s1.connect(X.sf); X.s2.connect(X.sg2); X.sg2.connect(X.sf); chain(c, X.sp ? [X.sf, X.sg, X.sp] : [X.sf, X.sg], A.seBus);
    // 風
    X.w = noise(); X.wf = filt('bandpass', 420, 0.8); X.wg = gain(0); X.hf = filt('bandpass', 1150, 11); X.hg = gain(0); X.wp = pan(c, 0); const mix = gain(1); X.w.connect(X.wf); X.w.connect(X.hf); X.wf.connect(X.wg); X.hf.connect(X.hg); X.wg.connect(mix); X.hg.connect(mix); chain(c, X.wp ? [mix, X.wp] : [mix], A.seBus);
    // 工事の機械
    X.m = c.createOscillator(); X.m.type = 'sawtooth'; X.m.frequency.value = 46; X.mf = filt('lowpass', 240, 1.2); X.mg = gain(0); X.mp = pan(c, -0.6); X.m.connect(X.mf); X.mn = noise(); X.mnf = filt('bandpass', 900, 0.7); X.mng = gain(0); X.mn.connect(X.mnf); X.mnf.connect(X.mng); X.mng.connect(X.mg); chain(c, X.mp ? [X.mf, X.mg, X.mp] : [X.mf, X.mg], A.seBus);
    [X.s1, X.s2, X.w, X.m, X.mn].forEach(function (o) { o.start(); }); X.beep = 0; return X;
  }
  proto.eventsStop = function () { const X = this.evx; if (!X) return; this.evx = null; [X.s1, X.s2, X.w, X.m, X.mn].forEach(function (o) { try { o.stop(); } catch (e) { } }); };
  // 毎フレーム（走っているとき）。sim：いまの旅
  proto.eventsUpdate = function (sim) {
    if (!this.ctx || !this.seOn || !sim || !sim.st) { this.eventsStop(); return; }
    const st = sim.st, W = RT.WORK, w = sim.wind, amb = sim._amb && !sim._amb.hidden ? sim._amb : null, pat = sim._evN && sim._evN.patrol && !sim._evN.patrol[0].hidden && sim._evN.patrol[0].siren > 0 ? sim._evN.patrol[0] : null, dw = W && !sim.practice && RT.inCourse(sim.course, W.sA) ? Math.max(0, W.a + 22 - st.s, st.s - W.a - 40) : 1e9;
    if (!amb && !pat && !(w && w.e > 0.02) && dw > 150) { if (this.evx && !(this._evIdle > 0)) this._evIdle = 1.2; if (this.evx) { this._evIdle -= 0.016; this._evMute(); if (this._evIdle <= 0) this.eventsStop(); } return; }
    this._evIdle = 0; const c = this.ctx, X = this.evx || build(this), t = c.currentTime, set = function (p, v, k) { p.setTargetAtTime(v, t, k || 0.08); };
    // サイレン：0.65 秒ずつ交互に
    if (amb || pat) {
      const n = amb || pat, d = n.s - st.s, dist = Math.hypot(d, n.x - st.x), rel = (n.v - st.speed) * (d < 0 ? 1 : -1), dop = 340 / Math.max(200, 340 - rel), hi = (t % 1.3) < 0.65, f = amb ? (hi ? 960 : 770) : 620 + 330 * Math.sin(t * 2.1);
      X.s1.frequency.setTargetAtTime(f * dop, t, amb ? 0.012 : 0.05); X.s2.frequency.setTargetAtTime(f * dop, t, amb ? 0.012 : 0.05); const v = Math.min(1, 26 / Math.max(14, dist)) * (dist > 420 ? 0 : 1 - Math.max(0, (dist - 260) / 160)); set(X.sg.gain, 0.15 * v, 0.1); set(X.sf.frequency, 900 + 2600 * v, 0.1); if (X.sp) set(X.sp.pan, Math.max(-0.7, Math.min(0.7, (n.x - st.x) / 9)), 0.1);
    } else set(X.sg.gain, 0, 0.12);
    // 風
    const g = w ? w.g : 0, bz = !!(w && w.k === 'blizzard'); set(X.wg.gain, g * (bz ? 0.46 : 0.40), 0.16); set(X.wf.frequency, 260 + g * 420, 0.2); set(X.hg.gain, Math.max(0, g - 0.25) * (bz ? 0.22 : 0.16), 0.2); set(X.hf.frequency, 760 + g * 620 + Math.sin(t * 1.7) * 70, 0.2); if (X.wp) set(X.wp.pan, bz ? -0.45 : 0.45, 0.3);
    // 工事の機械
    const k = dw < 150 ? Math.pow(1 - dw / 150, 1.6) : 0, win = st.season === 'winter'; set(X.mg.gain, k * (win ? 0.20 : 0.13), 0.12); set(X.m.frequency, (win ? 74 : 44) + 5 * Math.sin(t * 0.9), 0.1); set(X.mng.gain, win ? 0.55 : 0.10, 0.2); if (X.mp) set(X.mp.pan, Math.max(-0.8, Math.min(0, -0.75 + Math.abs(W ? W.a + 30 - st.s : 0) / 200)), 0.2);
    if (!win && k > 0.15 && t > X.beep) { X.beep = t + ((Math.floor(t / 9) % 2) ? 0.95 : 4); if (Math.floor(t / 9) % 2) this._tone(1220, 0, 0.26, 0.030 * k, 'sine'); }
  };
  proto._evMute = function () { const X = this.evx; if (!X) return; const t = this.ctx.currentTime; [X.sg, X.wg, X.hg, X.mg].forEach(function (g) { g.gain.setTargetAtTime(0, t, 0.08); }); };
  const stop = proto.engineStop; proto.engineStop = function () { this.eventsStop(); return stop.apply(this, arguments); };
  // コーンに当たった音・荷がずれた音・雪や風の音など、短い効果音
  const sfx = proto.sfx;
  proto.sfx = function (name) {
    if (!this.ctx || !this.seOn) return;
    if (name === 'cone') { this._burst(0.16, 0.42, 900); this._tone(210, 0, 0.12, 0.26, 'triangle', 120); this._tone(330, 0.10, 0.08, 0.10, 'triangle', 200); return; }
    if (name === 'thud') { this._burst(0.14, 0.30, 420); this._tone(120, 0, 0.16, 0.30, 'sine', 70); return; }
    if (name === 'road') { [76, 83, 88].forEach(function (n, i) { this._tone(440 * Math.pow(2, (n - 69) / 12), i * 0.09, 0.32, 0.15, 'triangle'); }, this); return; }
    if (name === 'scene') { [62, 69, 74, 78, 81].forEach(function (n, i) { this._tone(440 * Math.pow(2, (n - 69) / 12), i * 0.10, 1.0 - i * 0.1, 0.075, 'triangle'); }, this); return; }
    return sfx.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
