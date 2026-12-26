/* ambience.js — 季節と時間の音（すべて計算で作った音。録音は使っていない）
   ・春の昼：ウグイス（山・果樹園）　・夏の昼：アブラゼミ、夕方の山：ヒグラシ　・春と夏の夜の田んぼ：カエル　・秋の夜：スズムシとコオロギ
   ・海沿い（国道345号）：波の音
   車の速さが上がるほど小さく聞こえる。トンネルとスノーシェッドの中では鳴らない。設定の「効果音」がオフなら鳴らない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, proto = R13 && R13.Audio && R13.Audio.prototype, RT = R13 && R13.route; if (!proto || !proto._street || !RT) return;
  const SR = 22050, PI2 = Math.PI * 2, st = function (a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // f(t) → 波形。len 秒ぶんを配列に
  function make(len, f) { const n = Math.floor(SR * len), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = f(i / SR, i); return d; }
  function noise() { let s = 12345; return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x3fffffff - 1; }; }
  const VOICES = {
    // カエル：短い「ケロ」を4回
    frog: function () { return make(0.95, function (t) { const k = Math.floor(t / 0.225), u = t - k * 0.225; if (k > 3 || u > 0.135) return 0; const p = Math.pow(Math.abs(Math.sin(Math.PI * 58 * u)), 2.6), e = st(0, 0.012, u) * (1 - st(0.07, 0.135, u)); return e * p * (0.55 * Math.sin(PI2 * 930 * u) + 0.45 * Math.sin(PI2 * 1890 * u) + 0.22 * Math.sin(PI2 * 2840 * u)); }); },
    // スズムシ：リーン リーン
    suzu: function () { return make(1.9, function (t) { const u = t % 0.95, e = st(0, 0.30, u) * (1 - st(0.55, 0.93, u)), am = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(Math.PI * 21 * u)), 1.6); return e * am * (0.6 * Math.sin(PI2 * 4180 * t) + 0.4 * Math.sin(PI2 * 4235 * t)); }); },
    // コオロギ：コロコロコロ リー
    koro: function () { let q = 0; return make(1.25, function (t) { const e = st(0, 0.08, t) * (1 - st(0.85, 1.22, t)); q += (17 + 13 * st(0.72, 0.86, t)) / SR; const am = Math.pow(Math.abs(Math.sin(Math.PI * q)), 1.3); return e * am * Math.sin(PI2 * (3650 * t - 120 * t * t)); }); },
    // アブラゼミ：ジジジジ
    abura: function () { const n = noise(); let a = 0, b = 0; return make(3.0, function (t) { const x = n(); a += 0.55 * (x - a); const y = x - a; b += 0.55 * (y - b); const hp = y - b, am = 0.55 + 0.45 * Math.sin(PI2 * 92 * t), tr = 0.82 + 0.18 * Math.sin(PI2 * 5.5 * t); return st(0, 0.5, t) * (1 - st(2.4, 3.0, t)) * hp * am * tr * 2.0; }); },
    // ヒグラシ：カナカナカナ…（だんだん遅く、低く、小さく）
    higu: function () { let ph = 0, pp = 0; return make(3.0, function (t) { const f = 4150 - 190 * t, r = 9.2 - 1.3 * t; ph += f / SR; pp += r / SR; const u = pp % 1, e = st(0, 0.10, u) * Math.exp(-u * 2.6); return (0.35 + 0.65 * Math.exp(-t * 0.7)) * (1 - st(2.7, 3.0, t)) * e * (0.8 * Math.sin(PI2 * ph) + 0.2 * Math.sin(PI2 * ph * 1.5)); }); },
    // ウグイス：ホーーホケキョ
    ugu: function () { let ph = 0; return make(1.75, function (t) { let f = 1180, a = 0; if (t < 0.92) { f = 1180 + 30 * t; a = st(0, 0.45, t) * (1 - st(0.80, 0.92, t)) * 0.75; } else if (t < 1.06) { const u = (t - 0.92) / 0.14; f = 1750 + 500 * Math.sin(u * 3.14); a = Math.sin(u * 3.14); } else if (t < 1.22) { const u = (t - 1.06) / 0.16; f = 3400 - 1300 * u; a = Math.sin(u * 3.14) * 0.95; } else if (t < 1.62) { const u = (t - 1.22) / 0.40; f = 2050 + 1150 * Math.sin(Math.min(1, u * 1.7) * 2.2); a = st(0, 0.12, u) * (1 - st(0.55, 1, u)); } ph += f / SR; return a * (0.86 * Math.sin(PI2 * ph) + 0.10 * Math.sin(PI2 * ph * 2)); }); },
    // 波：寄せて返す
    nami: function () { const n = noise(); let a = 0, b = 0; return make(5.6, function (t) { const x = n(), e = Math.pow(st(0, 1.7, t), 2) * (1 - st(1.9, 5.5, t)); a += 0.055 * (x - a); b += 0.35 * (x - b); return e * (a * 3.2 + (b - a) * 0.34 * st(1.0, 1.9, t)); }); }
  };
  proto._voice = function (id) { const B = this._amb || (this._amb = {}); if (!B[id]) { const d = VOICES[id](), b = this.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); B[id] = b; } return B[id]; };
  proto._nature = function (id, t, vol, pan, rate) {
    if (vol < 0.0015) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = this._voice(id); s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g);
    if (p) { p.pan.value = pan || 0; g.connect(p); p.connect(this.seBus); } else g.connect(this.seBus); s.start(t + 0.02);
  };
  const FARM = { rice: 1, wind: 1, field: 1 }, WOODS = { mountain: 1, valley: 1, hill: 1, forest: 1, lake: 1, orchard: 1, cherry: 1, grapehill: 1, riverside: 1 }, TREES = Object.assign({ town: 1, suburb: 1, onsen: 1 }, WOODS);
  const street = proto._street;
  proto._street = function (sim, c, t) {
    street.apply(this, arguments); if (!this.seOn || sim.hold) return;
    const e = this.engine, s = sim.st.s, a = Math.max(0, Math.min(RT.TOTAL - 1, s)), R = G.R13Game && G.R13Game.renderer; if (!e || RT.inTunnel(s) || (RT.inShed && RT.inShed(s, 2))) return;
    const T = e.amb || (e.amb = {}), due = function (id, lo, hi) { if ((T[id] || 0) > t) return false; const first = T[id] == null; T[id] = t + (first ? Math.random() * hi : lo + Math.random() * (hi - lo)); return !first; };
    const k = Math.max(0.34, Math.min(1, 1.12 - sim.st.speed / 24)), se = sim.st.season, sc = R ? R.sceneryId : '', night = !!(R && R._night), wet = sc === 'rain', eve = sc === 'sunset' || (sc === 'journey' && s > 22000), L = RT.landAt(a, -1), Q = RT.landAt(a, 1), side = function (set) { return set[L] && set[Q] ? (Math.random() * 1.6 - 0.8) : (set[L] ? -0.65 : 0.65); }, on = function (set) { return set[L] || set[Q]; };
    if (night && (se === 'spring' || se === 'summer') && on(FARM)) { if (due('frog', 0.16, 0.55)) this._nature('frog', t, (0.035 + Math.random() * 0.055) * k, side(FARM), 0.82 + Math.random() * 0.42); }
    if (night && se === 'autumn' && L !== 'city') { if (due('suzu', 1.5, 2.6)) this._nature('suzu', t, 0.020 * k, Math.random() * 1.4 - 0.7, 0.96 + Math.random() * 0.08); if (due('koro', 1.2, 2.4)) this._nature('koro', t, 0.018 * k, Math.random() * 1.6 - 0.8, 0.94 + Math.random() * 0.12); }
    if (!night && !wet && se === 'summer') { if (eve ? on(WOODS) : false) { if (due('higu', 3.6, 6.5)) this._nature('higu', t, 0.034 * k, side(WOODS), 0.95 + Math.random() * 0.1); } else if (on(TREES) && due('abura', 2.2, 2.7)) this._nature('abura', t, 0.055 * k, side(TREES) * 0.6, 0.94 + Math.random() * 0.12); }
    if (!night && !wet && se === 'spring' && on(WOODS) && due('ugu', 9, 19)) this._nature('ugu', t, 0.070 * Math.max(0.5, k), side(WOODS), 0.95 + Math.random() * 0.1);
    if (s > 32840 && (L === 'sea' || s > 33700) && due('nami', 3.0, 4.4)) this._nature('nami', t, 0.17 * Math.max(0.45, k), -0.45, 0.88 + Math.random() * 0.24);
  };
  R13.ambience = { VOICES: VOICES, SR: SR };
})(typeof window !== 'undefined' ? window : globalThis);
