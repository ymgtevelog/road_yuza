/* timeofday.js — 景観「時の移ろい」：山形を昼過ぎに出発し、走るにつれて日が傾き、遊佐の十六羅漢岩で
   日本海に沈む夕日を迎える。太陽の方位は実際の方角（季節ごとの日の入りの方位）を、道路の向きに換算して置く。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !R13.renderer || !THREE) return;
  const P = R13.Renderer.prototype, SC = R13.renderer.SCENERY;
  SC.journey = Object.assign({}, SC.clear, { name: '時の移ろい' });
  // 季節ごとの日の入りの方位（北から時計回り、度）と出発時の太陽の高さ
  const SUN = { spring: { set: 282, el0: 50 }, summer: { set: 298, el0: 58 }, autumn: { set: 256, el0: 38 }, winter: { set: 242, el0: 26 } };
  const KEYS = ['top', 'hor', 'fog', 'sun', 'hemiSky', 'hemiGround', 'cloud', 'road'];
  const ca = new THREE.Color(), cb = new THREE.Color();
  function lerpHex(a, b, k) { ca.setHex(a); cb.setHex(b); return ca.lerp(cb, k).getHex(); }
  function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  P._journeyAt = function (s) {
    const id = this.sceneryId;
    this.sceneryId = 'clear'; const day = this._S(); this.sceneryId = id;
    const J = SC.journey, eve = this.season === 'winter' ? Object.assign({}, SC.sunset, { sunI: 1.36, hemiI: 0.58, exposure: 0.86 }) : SC.sunset;
    const t = Math.max(0, Math.min(1, s / RT.TOTAL));
    const k = smooth(0.42, 1.0, t);                       // 夕方の色へ
    KEYS.forEach(function (key) { J[key] = lerpHex(day[key], eve[key], k); });
    ['sunI', 'hemiI', 'exposure', 'rough'].forEach(function (key) { J[key] = day[key] + (eve[key] - day[key]) * k; });
    const sn = SUN[this.season] || SUN.autumn;
    const az = (sn.set - 60) + 60 * t;                     // 昼過ぎの南西から、日の入りの方位へ
    const el = (sn.el0 * Math.pow(1 - t, 1.15) + 2.2) * Math.PI / 180;
    const d = R13.skyline ? R13.skyline.worldDirOfAzimuth(s, az) : { x: -0.8, z: -0.5 };
    J.sunDir = [d.x * Math.cos(el), Math.sin(el), d.z * Math.cos(el)];
    J.lights = t > 0.8;
    J.rain = false; J.rainbow = false;
    this.gradeId = k > 0.55 ? 'sunset' : 'clear';
    return J;
  };
  const origS = P._S;
  P._S = function () {
    if (this.sceneryId === 'journey') return SC.journey;
    return origS.call(this);
  };
  const origSet = P.setScenery;
  P.setScenery = function (id) {
    if (id === 'journey') { this.sceneryId = 'journey'; this._journeyS = null; this._journeyAt(this._lastS || 0); this.applyScenery(); return; }
    this.gradeId = null;
    origSet.call(this, id);
  };
  const origBackdrop = P._backdrop;
  P._backdrop = function (s, roadY) {
    origBackdrop.call(this, s, roadY);
    this._lastS = s;
    if (this.sceneryId !== 'journey') return;
    if (this._journeyS == null || Math.abs(s - this._journeyS) > 220) {
      this._journeyS = s;
      this._journeyAt(s);
      this.applyScenery();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
