/* postfx.js — 画面の仕上げ：ブルーム（光のにじみ）、色調整（コントラスト・彩度・色味）、周辺減光、
   高速走行時の放射状のブレ、MSAA（WebGL2）。品質「軽量」では使わない。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype;

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const BRIGHT = [
    'uniform sampler2D tSrc; uniform vec2 px; uniform float th; varying vec2 vUv;',
    'void main(){ vec3 c = texture2D(tSrc, vUv + px*vec2(-1.0,-1.0)).rgb + texture2D(tSrc, vUv + px*vec2(1.0,-1.0)).rgb',
    '  + texture2D(tSrc, vUv + px*vec2(-1.0,1.0)).rgb + texture2D(tSrc, vUv + px*vec2(1.0,1.0)).rgb; c *= 0.25;',
    '  float l = max(c.r, max(c.g, c.b)); float k = smoothstep(th, th + 0.25, l);',
    '  gl_FragColor = vec4(c * k, 1.0); }'
  ].join('\n');
  const BLUR = [
    'uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;',
    'void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;',
    '  c += (texture2D(tSrc, vUv + dir*1.3846).rgb + texture2D(tSrc, vUv - dir*1.3846).rgb) * 0.3162;',
    '  c += (texture2D(tSrc, vUv + dir*3.2308).rgb + texture2D(tSrc, vUv - dir*3.2308).rgb) * 0.0703;',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');
  // 太陽の光芒：空の明るい所だけを太陽の近くで拾い、太陽へ向かって放射状にぼかす
  const RMASK = [
    'uniform sampler2D tSrc; uniform vec2 sun; uniform float aspect; varying vec2 vUv;',
    'void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b));',
    '  float m = smoothstep(0.55, 0.92, l); vec2 d = vUv - sun; d.x *= aspect; float f = exp(-dot(d, d) * 5.0);',
    '  gl_FragColor = vec4(c * m * f, 1.0); }'
  ].join('\n');
  const RBLUR = [
    'uniform sampler2D tSrc; uniform vec2 sun; varying vec2 vUv;',
    'void main(){ vec2 d = (vUv - sun) * (0.92 / 28.0); vec2 uv = vUv; vec3 acc = vec3(0.0); float w = 1.0;',
    '  for (int i = 0; i < 28; i++) { acc += texture2D(tSrc, uv).rgb * w; w *= 0.95; uv -= d; }',
    '  gl_FragColor = vec4(acc / 10.0, 1.0); }'
  ].join('\n');
  const COMP = [
    'uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2; uniform sampler2D tRays; uniform float bloom; uniform float speed;',
    'uniform vec2 sun; uniform float rays; uniform vec3 sunCol; uniform float aspect;',
    'uniform vec3 lift; uniform vec3 gain; uniform float contrast; uniform float sat; uniform float vig; uniform float expo; uniform float grain; uniform float time;',
    'varying vec2 vUv;',
    'float h12(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }',
    'void main(){',
    '  vec3 c = texture2D(tScene, vUv).rgb;',
    '  if (speed > 0.01) {',                                                    // 高速走行：画面の外側ほど流れる
    '    vec2 d = (vUv - vec2(0.5, 0.46)); float r = length(d); float k = speed * smoothstep(0.18, 0.75, r) * 0.022;',
    '    vec3 acc = c; for (int i = 1; i <= 5; i++) acc += texture2D(tScene, vUv - d * k * float(i)).rgb; c = acc / 6.0;',
    '  }',
    '  c += (texture2D(tB1, vUv).rgb * 0.75 + texture2D(tB2, vUv).rgb * 0.9) * bloom;',
    '  if (rays > 0.001) {',
    '    c += texture2D(tRays, vUv).rgb * sunCol * rays;',
    '    float vis = clamp(dot(texture2D(tRays, sun).rgb, vec3(0.4)), 0.0, 1.0) * rays;',        // 太陽が見えているときだけレンズのゴースト
    '    vec2 axis = vec2(0.5) - sun;',
    '    for (int i = 0; i < 4; i++) { float f = float(i) * 0.45 + 0.55; vec2 gp = sun + axis * f * 2.0; vec2 dd = vUv - gp; dd.x *= aspect;',
    '      float r = 0.035 + float(i) * 0.022; float gh = smoothstep(r, r * 0.55, length(dd));',
    '      c += gh * vis * 0.06 * mix(vec3(1.0, 0.75, 0.45), vec3(0.45, 0.75, 1.0), float(i) / 3.0); }',
    '  }',
    '  c *= expo;',
    '  c = c * gain + lift * (1.0 - c);',
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));',
    '  c = mix(vec3(l), c, sat);',
    '  c = clamp(c, 0.0, 1.0);',
    '  vec3 sc = c / (c + 0.18);',                                                // 中間調を軸にしたS字のコントラスト
    '  c = mix(c, c * (1.0 + contrast * (sc - 0.5) * 1.4), 1.0);',
    '  vec2 v = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.32, 0.9, dot(v, v) * 2.2);',
    '  c += (h12(vUv * 913.0 + time) - 0.5) * grain;',
    '  gl_FragColor = linearToOutputTexel(vec4(max(c, 0.0), 1.0));',
    '}'
  ].join('\n');

  // 天気・時間帯ごとの色味（lift＝暗部の色、gain＝明部の色）
  const GRADE = {
    clear:  { lift: [0.006, 0.007, 0.010], gain: [1.02, 1.0, 0.97], contrast: 0.12, sat: 1.1, vig: 0.28, bloom: 0.55, th: 0.82 },
    sunset: { lift: [0.008, 0.004, 0.010], gain: [1.03, 0.985, 0.94], contrast: 0.12, sat: 0.94, vig: 0.34, bloom: 0.55, th: 0.80 },
    rain:   { lift: [0.0, 0.008, 0.016], gain: [0.97, 1.0, 1.03], contrast: 0.1, sat: 0.92, vig: 0.32, bloom: 0.6, th: 0.75 },
    night:  { lift: [0.002, 0.004, 0.014], gain: [0.98, 0.99, 1.04], contrast: 0.16, sat: 1.04, vig: 0.36, bloom: 0.85, th: 0.80 }
  };

  function FX(r) {
    this.r = r;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const mk = function (fs, u) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }); };
    this.mBright = mk(BRIGHT, { tSrc: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.8 } });
    this.mBlur = mk(BLUR, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
    this.mRMask = mk(RMASK, { tSrc: { value: null }, sun: { value: new THREE.Vector2(0.5, 0.5) }, aspect: { value: 1 } });
    this.mRBlur = mk(RBLUR, { tSrc: { value: null }, sun: { value: new THREE.Vector2(0.5, 0.5) } });
    this.mComp = mk(COMP, { tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, tRays: { value: null }, bloom: { value: 0.5 }, speed: { value: 0 },
      sun: { value: new THREE.Vector2(0.5, 0.5) }, rays: { value: 0 }, sunCol: { value: new THREE.Color(1, 0.9, 0.7) }, aspect: { value: 1 },
      lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, contrast: { value: 0.15 }, sat: { value: 1.08 },
      vig: { value: 0.3 }, expo: { value: 1 }, grain: { value: 0.012 }, time: { value: 0 } });
    this.w = 0; this.h = 0; this.samples = 0;
  }
  FX.prototype.setup = function (w, h, samples) {
    if (w === this.w && h === this.h && samples === this.samples && this.rt) return;
    this.dispose();
    this.w = w; this.h = h; this.samples = samples;
    const hf = this.r.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const o = { type: hf, depthBuffer: false };
    // stencilBuffer を付けると奥行きが 24 ビットになる（付けないと 16 ビット）。遠くの白線・横断歩道・脇道が、地面とちらつかないように
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: hf, samples: samples, stencilBuffer: true });
    const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2), ew = Math.max(1, w >> 3), eh = Math.max(1, h >> 3);
    this.a1 = new THREE.WebGLRenderTarget(qw, qh, o); this.b1 = new THREE.WebGLRenderTarget(qw, qh, o);
    this.a2 = new THREE.WebGLRenderTarget(ew, eh, o); this.b2 = new THREE.WebGLRenderTarget(ew, eh, o);
    this.r1 = new THREE.WebGLRenderTarget(qw, qh, o); this.r2 = new THREE.WebGLRenderTarget(qw, qh, o);
  };
  FX.prototype.dispose = function () { ['rt', 'a1', 'b1', 'a2', 'b2', 'r1', 'r2'].forEach(function (k) { if (this[k]) { this[k].dispose(); this[k] = null; } }, this); this.w = 0; };
  FX.prototype.pass = function (m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); };
  FX.prototype.grade = function (g, k) {
    const u = this.mComp.uniforms;
    u.lift.value.set(g.lift[0], g.lift[1], g.lift[2]); u.gain.value.set(g.gain[0], g.gain[1], g.gain[2]);
    u.contrast.value = g.contrast; u.sat.value = g.sat; u.vig.value = g.vig; u.bloom.value = g.bloom * k; this.mBright.uniforms.th.value = g.th;
  };
  FX.prototype.render = function (scene, camera, speed, time, sun) {
    const r = this.r;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    const src = this.rt.texture;
    // ブルーム：1/4 と 1/8 の解像度でぼかして重ねる
    this.mBright.uniforms.tSrc.value = src; this.mBright.uniforms.px.value.set(1 / this.w, 1 / this.h);
    this.pass(this.mBright, this.a1);
    this.mBlur.uniforms.tSrc.value = this.a1.texture; this.mBlur.uniforms.dir.value.set(1 / this.a1.width, 0); this.pass(this.mBlur, this.b1);
    this.mBlur.uniforms.tSrc.value = this.b1.texture; this.mBlur.uniforms.dir.value.set(0, 1 / this.a1.height); this.pass(this.mBlur, this.a1);
    this.mBlur.uniforms.tSrc.value = this.a1.texture; this.mBlur.uniforms.dir.value.set(1 / this.a2.width, 0); this.pass(this.mBlur, this.b2);
    this.mBlur.uniforms.tSrc.value = this.b2.texture; this.mBlur.uniforms.dir.value.set(0, 1 / this.a2.height); this.pass(this.mBlur, this.a2);
    const u = this.mComp.uniforms;
    u.rays.value = 0; u.aspect.value = this.w / this.h;
    if (sun && sun.k > 0.01) {
      this.mRMask.uniforms.tSrc.value = src; this.mRMask.uniforms.sun.value.set(sun.x, sun.y); this.mRMask.uniforms.aspect.value = this.w / this.h;
      this.pass(this.mRMask, this.r1);
      this.mRBlur.uniforms.tSrc.value = this.r1.texture; this.mRBlur.uniforms.sun.value.set(sun.x, sun.y); this.pass(this.mRBlur, this.r2);
      u.tRays.value = this.r2.texture; u.rays.value = sun.k; u.sun.value.set(sun.x, sun.y); u.sunCol.value.copy(sun.col);
    }
    u.tScene.value = src; u.tB1.value = this.a1.texture; u.tB2.value = this.a2.texture; u.speed.value = speed; u.time.value = time % 100;
    this.pass(this.mComp, null);
  };

  P._fxOn = function () {
    const q = this.quality;
    return q !== 'light' && !this._fxBroken;
  };
  P._present = function () {
    if (!this._fxOn()) { this.r.setRenderTarget(null); this.r.render(this.scene, this.camera); return; }
    try {
      if (!this.fx) this.fx = new FX(this.r);
      const size = this.r.getDrawingBufferSize(new THREE.Vector2());
      const samples = this.r.capabilities.isWebGL2 ? (this.quality === 'high' ? 4 : 2) : 0;
      this.fx.setup(size.x, size.y, samples);
      const g = GRADE[this.gradeId || this.sceneryId] || GRADE.clear;
      this.fx.grade(g, this.quality === 'high' ? 1 : 0.85);
      const sp = this.quality === 'high' && this.camMode !== 'photo' ? Math.max(0, (this._fxSpeed || 0) - 0.55) / 0.45 : 0;
      this.fx.render(this.scene, this.camera, sp, this.time, this._sunScreen());
    } catch (e) {
      this._fxBroken = true;                               // 端末が対応していなければ通常の描画に戻す
      this.r.setRenderTarget(null); this.r.render(this.scene, this.camera);
    }
  };
  // 太陽の画面上の位置と光芒の強さ（雨・トンネルでは出さない）
  const _v = new THREE.Vector3(), _c = new THREE.Color();
  P._sunScreen = function () {
    const S = this._S(); if (!S || !S.sunDir || this.sceneryId === 'rain') return null;
    const st = this._lastS != null && R13.route && R13.route.inTunnel(this._lastS); if (st) return null;
    _v.set(S.sunDir[0], S.sunDir[1], S.sunDir[2]).normalize();
    const el = _v.y;
    _v.multiplyScalar(2000).add(this.camera.position).project(this.camera);
    if (_v.z > 1 || _v.z < -1) return null;
    const x = _v.x * 0.5 + 0.5, y = _v.y * 0.5 + 0.5;
    const edge = Math.max(0, Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)) - 0.5);
    let k = Math.max(0, 1 - edge * 3);
    k *= el < 0.45 ? 1 : Math.max(0, 1 - (el - 0.45) * 2.5);                   // 低い太陽ほど強く
    k *= this.quality === 'high' ? 0.55 : 0.4;
    if (this.sceneryId === 'sunset' || this.gradeId === 'sunset') k *= 1.05;
    if (k < 0.01) return null;
    _c.setHex(S.sun);
    return { x: x, y: y, k: k, col: _c };
  };
  R13.postfx = { GRADE: GRADE };
})(typeof window !== 'undefined' ? window : globalThis);
