/* audio-engine.js — 効果音の作り直し（すべて Web Audio で合成）。
   ・エンジン：直列4気筒の点火の倍音（アクセルを踏むと明るく、離すと低くこもった音）、排気の脈動、シフトアップの谷
   ・タイヤと路面のロードノイズ、高速域の風切り音、横滑り時のスキール音
   ・トンネル内の残響（コンボルバー）、対向車とすれ違うときの風切り（ドップラーのような音の高さの変化） */
(function (G) {
  'use strict';
  const R13 = G.R13;
  const proto = R13 && R13.Audio && R13.Audio.prototype;          // audio.js の後に読み込む
  if (!proto || !proto.engineUpdate) return;

  function wave(c, amps) {
    const n = amps.length + 1, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) { im[i] = amps[i - 1]; }
    return c.createPeriodicWave(re, im, { disableNormalization: false });
  }
  function reverbIR(c, sec) {
    const len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.4) * (i < 200 ? i / 200 : 1); }
    }
    return b;
  }

  const origStart = proto.engineStart, origStop = proto.engineStop;
  proto.engineStart = function () {
    if (!this.ctx || !this.seOn || this.engine) return;
    const c = this.ctx, e = { v2: true };
    try {
      // 共通の出口：乾いた音と、トンネルの残響
      e.out = c.createGain(); e.out.gain.value = 1; e.out.connect(this.seBus);
      e.rv = c.createConvolver(); e.rv.buffer = this._ir || (this._ir = reverbIR(c, 1.9));
      e.wet = c.createGain(); e.wet.gain.value = 0; e.rv.connect(e.wet); e.wet.connect(this.seBus);
      e.send = c.createGain(); e.send.gain.value = 1; e.send.connect(e.rv);
      const bus = function (node) { node.connect(e.out); node.connect(e.send); };
      // エンジン：点火の倍音（踏んだとき・離したときの2つの音色を混ぜる）
      e.wOn = wave(c, [1.0, 0.55, 0.62, 0.48, 0.3, 0.32, 0.22, 0.18, 0.15, 0.12, 0.1, 0.08, 0.07, 0.06, 0.05, 0.04]);
      e.wOff = wave(c, [1.0, 0.42, 0.22, 0.12, 0.06, 0.04, 0.02]);
      e.oOn = c.createOscillator(); e.oOn.setPeriodicWave(e.wOn);
      e.oOff = c.createOscillator(); e.oOff.setPeriodicWave(e.wOff);
      e.oSub = c.createOscillator(); e.oSub.type = 'sine';                  // クランクの回転（点火の半分の周波数）
      e.gOn = c.createGain(); e.gOn.gain.value = 0; e.gOff = c.createGain(); e.gOff.gain.value = 0; e.gSub = c.createGain(); e.gSub.gain.value = 0;
      e.shape = c.createWaveShaper();
      const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }
      e.shape.curve = curve;
      e.lp = c.createBiquadFilter(); e.lp.type = 'lowpass'; e.lp.frequency.value = 800; e.lp.Q.value = 1.4;
      e.body = c.createBiquadFilter(); e.body.type = 'peaking'; e.body.frequency.value = 160; e.body.gain.value = 5; e.body.Q.value = 1.1;
      e.eng = c.createGain(); e.eng.gain.value = 0;
      e.oOn.connect(e.gOn); e.oOff.connect(e.gOff); e.oSub.connect(e.gSub);
      e.gOn.connect(e.shape); e.gOff.connect(e.shape); e.gSub.connect(e.shape);
      e.shape.connect(e.body); e.body.connect(e.lp); e.lp.connect(e.eng); bus(e.eng);
      // 排気の脈動：ノイズを点火の周波数で振幅変調
      e.exN = c.createBufferSource(); e.exN.buffer = this.noiseBuf; e.exN.loop = true;
      e.exF = c.createBiquadFilter(); e.exF.type = 'bandpass'; e.exF.frequency.value = 300; e.exF.Q.value = 0.8;
      e.exAM = c.createGain(); e.exAM.gain.value = 0.5;
      e.lfo = c.createOscillator(); e.lfo.type = 'sine'; e.lfoG = c.createGain(); e.lfoG.gain.value = 0.5; e.lfo.connect(e.lfoG); e.lfoG.connect(e.exAM.gain);
      e.exG = c.createGain(); e.exG.gain.value = 0;
      e.exN.connect(e.exF); e.exF.connect(e.exAM); e.exAM.connect(e.exG); bus(e.exG);
      // ロードノイズ（低い「ゴー」）と、タイヤの細かな「シャー」
      e.rdN = c.createBufferSource(); e.rdN.buffer = this.noiseBuf; e.rdN.loop = true; e.rdN.playbackRate.value = 0.7;
      e.rdL = c.createBiquadFilter(); e.rdL.type = 'lowpass'; e.rdL.frequency.value = 260; e.rdL.Q.value = 0.5;
      e.rdLG = c.createGain(); e.rdLG.gain.value = 0;
      e.rdH = c.createBiquadFilter(); e.rdH.type = 'bandpass'; e.rdH.frequency.value = 1200; e.rdH.Q.value = 0.7;
      e.rdHG = c.createGain(); e.rdHG.gain.value = 0;
      e.rdN.connect(e.rdL); e.rdL.connect(e.rdLG); bus(e.rdLG);
      e.rdN.connect(e.rdH); e.rdH.connect(e.rdHG); bus(e.rdHG);
      // 風切り音
      e.wN = c.createBufferSource(); e.wN.buffer = this.noiseBuf; e.wN.loop = true; e.wN.playbackRate.value = 1.3;
      e.wF = c.createBiquadFilter(); e.wF.type = 'highpass'; e.wF.frequency.value = 900;
      e.wG = c.createGain(); e.wG.gain.value = 0;
      e.wN.connect(e.wF); e.wF.connect(e.wG); e.wG.connect(e.out);
      // スキール（タイヤの鳴き）
      e.sq = c.createOscillator(); e.sq.type = 'triangle'; e.sq.frequency.value = 1100;
      e.sqV = c.createOscillator(); e.sqV.frequency.value = 7; e.sqVG = c.createGain(); e.sqVG.gain.value = 45; e.sqV.connect(e.sqVG); e.sqVG.connect(e.sq.frequency);
      e.sqF = c.createBiquadFilter(); e.sqF.type = 'bandpass'; e.sqF.frequency.value = 1300; e.sqF.Q.value = 3;
      e.sqG = c.createGain(); e.sqG.gain.value = 0;
      e.sq.connect(e.sqF); e.sqF.connect(e.sqG); bus(e.sqG);
      [e.oOn, e.oOff, e.oSub, e.exN, e.lfo, e.rdN, e.wN, e.sq, e.sqV].forEach(function (o) { o.start(); });
      e.gear = null; e.dipT = 0; e.prevRel = {};
      this.engine = e;
    } catch (err) {
      this.engine = null;
      origStart.call(this);                                          // うまく作れなければ以前の音
    }
  };
  proto.engineStop = function () {
    const e = this.engine; if (!e) return;
    if (!e.v2) { origStop.call(this); return; }
    try { [e.oOn, e.oOff, e.oSub, e.exN, e.lfo, e.rdN, e.wN, e.sq, e.sqV].forEach(function (o) { o.stop(); }); } catch (err) { }
    try { e.out.disconnect(); e.wet.disconnect(); } catch (err) { }
    this.engine = null;
  };
  const origUpdate = proto.engineUpdate;
  proto.engineUpdate = function (speed, accel, gearInfo, rain) {
    const e = this.engine; if (!e || !this.ctx) return;
    if (!e.v2) { origUpdate.call(this, speed, accel, gearInfo, rain); return; }
    const c = this.ctx, t = c.currentTime, kmh = speed * 3.6;
    // シフトアップの瞬間は回転と音量が一瞬落ちる
    if (gearInfo.gear !== e.gear) { if (Number(e.gear) > 0 && Number(gearInfo.gear) > Number(e.gear)) e.dipT = 0.16; e.gear = gearInfo.gear; }
    const dip = e.dipT > 0 ? 0.55 : 1; e.dipT = Math.max(0, e.dipT - 1 / 60);
    const rpm = 850 + gearInfo.rpm * 5400;                       // 回転数
    const fire = rpm / 60 * 2;                                   // 4気筒の点火周波数（Hz）
    const thr = accel ? 1 : 0;
    const set = function (p, v, tc) { p.setTargetAtTime(v, t, tc || 0.06); };
    set(e.oOn.frequency, fire); set(e.oOff.frequency, fire); set(e.oSub.frequency, fire / 2); set(e.lfo.frequency, fire);
    set(e.gOn.gain, 0.5 * thr + 0.08, 0.08); set(e.gOff.gain, 0.55 * (1 - thr) + 0.15, 0.08); set(e.gSub.gain, 0.35);
    set(e.lp.frequency, 380 + gearInfo.rpm * 2300 + thr * 900, 0.08);
    const idle = speed < 0.3 ? 0.65 : 1;
    set(e.eng.gain, (0.085 + gearInfo.rpm * 0.07 + thr * 0.045) * dip * idle, 0.05);
    set(e.exF.frequency, 180 + gearInfo.rpm * 520);
    set(e.exG.gain, (0.05 + thr * 0.07) * (0.5 + gearInfo.rpm) * dip, 0.08);
    // 路面・風
    const v = Math.min(1, kmh / 110);
    set(e.rdLG.gain, v * 0.2 + (kmh > 2 ? 0.015 : 0), 0.2);
    set(e.rdHG.gain, v * v * 0.11 + (rain ? 0.06 * Math.min(1, kmh / 30) : 0), 0.2);
    set(e.rdH.frequency, 700 + kmh * 12 + (rain ? 1400 : 0), 0.3);
    set(e.wG.gain, Math.max(0, (kmh - 45) / 75) * 0.08, 0.3);
    // 走行中の状態（横滑り・トンネル・すれ違い）は走行中のゲームから読む
    const game = G.R13Game, sim = game && game.sim;
    let slip = 0, tunnel = false;
    if (sim && sim.st) {
      slip = sim.slip || 0;
      tunnel = !!(R13.route && (R13.route.inTunnel(sim.st.s) || R13.route.inShed(sim.st.s, 0)));      // スノーシェッドの中でも響く
      // 対向車とのすれ違い
      if (sim.npcs) {
        for (let i = 0; i < sim.npcs.length; i++) {
          const n = sim.npcs[i]; if (n.hidden || n.cross) { e.prevRel[i] = null; continue; }
          const rel = n.s - sim.st.s, prev = e.prevRel[i];
          if (n.dir < 0 && prev != null && prev > 0 && rel <= 0 && Math.abs(n.x - sim.st.x) < 8) this._whoosh(Math.min(1, (speed + n.v) / 30));
          else if (n.dir > 0 && prev != null && ((prev > 0 && rel <= 0) || (prev < 0 && rel >= 0)) && Math.abs(n.x - sim.st.x) < 5) this._whoosh(Math.min(0.6, Math.abs(speed - n.v) / 15));
          e.prevRel[i] = rel;
        }
      }
    }
    if (sim && sim.st && R13.crossroads) this._street(sim, c, t);
    set(e.sqG.gain, Math.max(0, slip - 0.25) * 0.16 * Math.min(1, kmh / 30), 0.05);
    set(e.sq.frequency, 950 + slip * 500, 0.1);
    set(e.wet.gain, tunnel ? 0.5 : 0, 0.35);
    set(e.out.gain, tunnel ? 1.15 : 1, 0.35);
  };
  // 街の音：踏切の「カンカン」と、歩行者用信号の「ピヨピヨ」（信号で止まっているとき）
  let CROSSINGS = null;
  proto._street = function (sim, c, t) {
    if (!this.seOn || sim.hold) return; const e = this.engine, X = R13.crossroads, s = sim.st.s;
    if (!CROSSINGS) { CROSSINGS = []; X.LIST.forEach(function (x) { [-1, 1].forEach(function (sd) { if ((!x.side || x.side === sd) && X.rail(x, sd)) CROSSINGS.push({ x: x, side: sd }); }); }); }
    for (const q of CROSSINGS) {
      const d = Math.abs(q.x.c - s); if (d > 260 || (e.bellT || 0) > t || !X.closed(sim, q.x, q.side)) continue; e.bellT = t + 0.46;
      this._ding(c, t, [702, 756, 1409], 0.40, 0.17 * Math.pow(1 - d / 270, 1.6), q.side * 0.6);
    }
    if (sim.st.speed < 6 && s < 2100 && (e.piyoT || 0) <= t) for (const x of X.SIG) {
      const d = x.sg.s - s; if (d < -4 || d > 45 || X.signalSet && X.signalSet(x.sg, sim.st.time) !== 'cross') continue; e.piyoT = t + 1.5;
      for (let i = 0; i < 2; i++) { const o = c.createOscillator(), g = c.createGain(), a = t + 0.02 + i * 0.17; o.type = 'sine'; o.frequency.setValueAtTime(2150, a); o.frequency.exponentialRampToValueAtTime(3050, a + 0.05); o.frequency.exponentialRampToValueAtTime(2350, a + 0.12); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.045 * (1 - d / 60), a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.14); o.connect(g); g.connect(this.seBus); o.start(a); o.stop(a + 0.16); }
      break;
    }
  };
  proto._ding = function (c, t, fr, len, vol, pan) {
    if (vol < 0.004) return; const g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    fr.forEach(function (f, i) { const o = c.createOscillator(), k = c.createGain(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f; k.gain.value = i < 2 ? 0.5 : 0.22; o.connect(k); k.connect(g); o.start(t); o.stop(t + len + 0.02); });
    if (pn) { pn.pan.value = pan || 0; g.connect(pn); pn.connect(this.seBus); } else g.connect(this.seBus);
  };
  // すれ違いの風切り音：高い音から低い音へ
  proto._whoosh = function (k) {
    if (!this.ctx || !this.seOn || k < 0.08) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null;
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * k, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    s.connect(f); f.connect(g);
    if (pn) { pn.pan.setValueAtTime(0.6, t); pn.pan.linearRampToValueAtTime(0.1, t + 0.6); g.connect(pn); pn.connect(this.seBus); } else g.connect(this.seBus);
    s.start(t, Math.random()); s.stop(t + 0.7);
  };
})(typeof window !== 'undefined' ? window : globalThis);
