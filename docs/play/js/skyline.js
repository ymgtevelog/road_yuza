/* skyline.js — 国土地理院の標高データから計算した、実際の山並み（月山・鳥海山・蔵王・朝日連峰・葉山など）の遠景。
   terrain-data.js の沿線18地点のパノラマを、ゲームの道路の向きに合わせて回し、走るにつれて地点間をなめらかにつなぐ。
   中景（2.5～15 km）と遠景（15～110 km）の2重の帯。色は標高・季節・距離（空気遠近）でシェーダーが塗る。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE, RT = R13 && R13.route;
  if (!R13 || !R13.Renderer || !R13.pano || !THREE) return;
  const P = R13.Renderer.prototype;
  const N = 360, ROWS = 6, ER = 6371000, D2R = Math.PI / 180;
  const RINGS = [{ key: 'mid', R: 1750 }, { key: 'far', R: 2500 }];
  const BOT = -2.2;                                   // 帯の下端（見下ろし角、度）。手前の地面に隠れる
  const EX = 2.1;                                     // 高さの強調（実際の見上げ角の約2倍。形はそのまま、スマホの画面でも山が映えるように）

  // 季節ごとの山の色（sRGB）：low＝山麓の森、mid＝中腹、high＝森林限界より上、snow＝雪線（m）
  const LOOK = {
    spring: { low: 0x6f9250, mid: 0x66854e, high: 0x7a7c68, ced: 0x3a5638, alt: 0x9ab26a, snow: 900,  vis: 26, sea: 0x5f87a0 },
    summer: { low: 0x47713c, mid: 0x3c6439, high: 0x66744e, ced: 0x27472f, alt: 0x5d8440, snow: 2150, vis: 30, sea: 0x3f7598 },
    autumn: { low: 0x7a7440, mid: 0x7c6a3a, high: 0x7c7656, ced: 0x304a2e, alt: 0x9a5c30, snow: 1720, vis: 36, sea: 0x46799a },
    winter: { low: 0x6a6c70, mid: 0x74777c, high: 0xb9c2cc, ced: 0x3f5048, alt: 0x82807e, snow: 380,  vis: 40, sea: 0x506f86 }
  };

  // 地点ごとに、パノラマをゲームの世界の向き（列 j ＝ 世界の角度 2πj/N）に並べ替えておく
  let frames = null;
  function sample(arr, az) {
    az = ((az % 360) + 360) % 360;
    const i = Math.floor(az), f = az - i;
    return arr[i] * (1 - f) + arr[(i + 1) % 360] * f;
  }
  function buildFrames() {
    const pts = R13.pano.points();
    frames = pts.map(function (p) {
      const a = RT.pointAt(Math.max(0, p.s - 700), 0), b = RT.pointAt(Math.min(RT.TOTAL, p.s + 700), 0);
      let fx = b.x - a.x, fz = b.z - a.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      const c = RT.pointAt(p.s, 0), d = RT.pointAt(p.s, 1);           // 横位置 +1 ＝ 右
      let rx = -fz, rz = fx;
      if (rx * (d.x - c.x) + rz * (d.z - c.z) < 0) { rx = -rx; rz = -rz; }
      const w = { s: p.s, h0: p.h0, midA: new Float32Array(N), midD: new Float32Array(N), farA: new Float32Array(N), farD: new Float32Array(N), fx: fx, fz: fz, rx: rx, rz: rz, bearing: p.bearing };
      for (let j = 0; j < N; j++) {
        const ps = j / N * Math.PI * 2, dx = Math.cos(ps), dz = Math.sin(ps);
        const th = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) / D2R;    // 進行方向から時計回り（度）
        const az = p.bearing + th;
        w.midA[j] = sample(p.midA, az); w.midD[j] = sample(p.midD, az);
        w.farA[j] = sample(p.farA, az); w.farD[j] = sample(p.farD, az);
      }
      return w;
    });
  }
  // 実際の方位（北から時計回り、度）→ 世界の水平方向ベクトル（今いる区間の地点で換算）
  function worldDirOfAzimuth(s, azDeg) {
    if (!frames) buildFrames();
    let w = frames[0];
    for (const f of frames) if (f.s <= s) w = f;
    const th = (azDeg - w.bearing) * D2R;
    return { x: w.fx * Math.cos(th) + w.rx * Math.sin(th), z: w.fz * Math.cos(th) + w.rz * Math.sin(th) };
  }
  R13.skyline = { worldDirOfAzimuth: worldDirOfAzimuth };

  const VERT = [
    'attribute float aAlt; attribute float aDist; attribute float aV; attribute float aU;',
    'varying float vAlt; varying float vDist; varying float vV; varying float vU; varying float vE; varying vec3 vN;',
    'void main(){ vAlt = aAlt; vDist = aDist; vV = aV; vU = aU; vN = normal; vE = position.y / length(position.xz);',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
  ].join('\n');
  // 山肌：尾根と沢が枝分かれしながら下る起伏（リッジ状のノイズ）を作り、その傾きに太陽を当てて陰影をつける。
  // 色は標高で変わる：杉の植林がまじる山麓 → 雑木林・ブナ林 → 森林限界の上の草地と岩 → 雪（沢に残り、尾根から消える）
  const FRAG = [
    'uniform vec3 cLow; uniform vec3 cMid; uniform vec3 cHigh; uniform vec3 cSea; uniform vec3 cCed; uniform vec3 cAlt; uniform vec3 haze; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 amb;',
    'uniform float snowLine; uniform float visKm; uniform float far; uniform float dim; uniform float veil;',
    'varying float vAlt; varying float vDist; varying float vV; varying float vU; varying float vE; varying vec3 vN;',
    'float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
    '  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }',
    'float rg(vec2 p){ float s = 0.0, a = 0.56, w = 1.0; for (int i = 0; i < 4; i++) { float n = 1.0 - abs(2.0*vn(p) - 1.0); n *= n; s += a*n*w; w = clamp(n*1.8, 0.0, 1.0); p = p*mat2(1.62, 1.14, -1.14, 1.62) + vec2(13.7, 9.2); a *= 0.52; } return s; }',
    'void main(){',
    '  float F = mix(0.27, 0.62, far);',                                          // 1度あたりのひだの数（遠い山ほど細かい）
    '  vec2 g = vec2(vU*360.0, vE*57.3) * F;',
    '  vec2 q = vec2(g.x + 0.9*(vn(g*vec2(0.8, 0.5) + 5.3) - 0.5) + 0.35*g.y*(vn(vec2(g.x*0.45, 3.1)) - 0.5), g.y*0.46);',          // 下るほど左右に開く尾根
    '  float e = 0.045, H = rg(q), Hx = rg(q + vec2(e, 0.0)) - H, Hy = rg(q + vec2(0.0, e)) - H;',
    '  float ps = vU*6.2831853; vec3 tU = vec3(-sin(ps), 0.0, cos(ps));',
    '  float rough = mix(1.0, 0.62, far) * smoothstep(0.02, 0.35, vV);',
    '  float pt = vn(g*vec2(9.0, 8.0)/F*mix(1.0, 1.7, far)), pt2 = vn(g*vec2(23.0, 19.0)/F*mix(1.0, 1.5, far));',
    '  vec3 nn = normalize(vN - tU*((Hx/e)*0.62 + (pt - 0.5)*0.9)*rough + vec3(0.0, 1.0, 0.0)*(-Hy/e)*0.26*rough);',
    '  float n = vn(q*2.7 + 3.0)*0.6 + vn(q*6.1 + 8.0)*0.4;',
    '  float a = vAlt + (n - 0.5)*300.0 + (H - 0.45)*180.0;',
    '  vec3 c = mix(cLow, cMid, smoothstep(260.0, 900.0, a));',
    '  float mo = smoothstep(0.50, 0.72, vn(q*3.7 + 21.0));',
    '  c = mix(c, cAlt, clamp(mo*0.40 + (pt - 0.55)*1.1, 0.0, 0.75)*(1.0 - smoothstep(1000.0, 1500.0, a)));',                                               // 紅葉・若葉のまとまり
    '  c = mix(c, cCed, smoothstep(0.46, 0.60, vn(q*2.3 + 47.0) + (pt2 - 0.5)*0.22)*(1.0 - smoothstep(420.0, 820.0, a))*0.88);',            // 杉の植林
    '  c = mix(c, cCed*1.25, smoothstep(0.55, 0.72, vn(q*4.9 + 11.0) + (pt - 0.5)*0.3)*0.62*(1.0 - smoothstep(900.0, 1500.0, a)));',            // 尾根の針葉樹・まだ青い林
    '  c = mix(c, cHigh, smoothstep(1250.0, 1750.0, a));',
    '  c *= 0.46 + 0.26*n + 0.40*pt + 0.52*pt2;',
    '  float wd = snowLine < 500.0 ? 1.0 : 0.0;',
    '  float snow = smoothstep(snowLine - 60.0 - wd*420.0, snowLine + 140.0 + wd*320.0, a + (0.42 - H)*mix(420.0, 260.0, wd));',      // 雪は沢に深い
    '  if (wd > 0.5) snow = clamp(0.16 + 0.42*smoothstep(0.35, 0.72, n) + 0.30*smoothstep(0.45, 0.62, pt) + smoothstep(650.0, 1250.0, a), 0.0, 1.0);',      // 冬：葉の落ちた林のあいだに雪がのぞき、上はまっ白
    '  c = mix(c, vec3(0.80,0.84,0.89) * (0.90 + 0.10*n), snow);',
    '  if (vAlt < 6.0) c = cSea;',                                                // 日本海（水平線）
    '  float lit = clamp(dot(nn, normalize(sunDir))*1.25 + 0.06, 0.0, 1.25), ao = 0.66 + 0.5*smoothstep(0.12, 0.75, H);',
    '  vec3 col = c * (amb*ao + sunCol*(0.10 + 0.95*lit)*mix(0.86, 1.0, ao));',
    '  col = mix(col, col*mix(1.14, 1.0, wd) + vec3(0.03)*(1.0 - wd), snow*lit);',                         // 日の当たる雪はまぶしく
    '  float k = 1.0 - exp(-vDist / visKm);',
    '  vec3 hz = mix(haze, haze * vec3(0.72, 0.84, 1.02), 0.55);',                  // 遠いほど青くかすむ
    '  col = mix(col, hz, clamp(k*0.90 + far*0.04, 0.0, 1.0));',
    '  col = mix(haze, col, smoothstep(0.0, 0.20, vV));',                         // ふもとは霞む
    '  col *= dim;',
    '  col = mix(col, haze, veil);',                                                // 地吹雪の中では見えなくなる（wind-view.js）
    '  gl_FragColor = linearToOutputTexel(vec4(col, 1.0));',
    '}'
  ].join('\n');

  function makeRing(R, far) {
    const cols = N + 1, verts = cols * (ROWS + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    ['aAlt', 'aDist', 'aV', 'aU'].forEach(function (k) { g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(verts), 1)); });
    const idx = [];
    for (let j = 0; j < N; j++) for (let r = 0; r < ROWS; r++) {
      const a = j * (ROWS + 1) + r, b = (j + 1) * (ROWS + 1) + r;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    g.setIndex(idx);
    const uv = g.attributes.aU.array, vv = g.attributes.aV.array;
    for (let j = 0; j < cols; j++) for (let r = 0; r <= ROWS; r++) { uv[j * (ROWS + 1) + r] = j / N; vv[j * (ROWS + 1) + r] = r / ROWS; }
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false, depthWrite: true,
      uniforms: {
        cLow: { value: new THREE.Color() }, cMid: { value: new THREE.Color() }, cHigh: { value: new THREE.Color() }, cSea: { value: new THREE.Color() }, cCed: { value: new THREE.Color() }, cAlt: { value: new THREE.Color() },
        haze: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, amb: { value: new THREE.Color(0.4, 0.45, 0.5) },
        snowLine: { value: 1600 }, visKm: { value: 60 }, far: { value: far ? 1 : 0 }, dim: { value: 1 }, veil: { value: 0 }
      }
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = -5;
    return { mesh: mesh, geo: g, mat: m, R: R, far: far };
  }

  P._mountains = function () {
    const group = new THREE.Group();
    this.mountGroup = group; this.mountains = group;
    this.scene.add(group);
    this.mountMat = new THREE.MeshBasicMaterial();               // 互換用（applyScenery が色を設定する）
    this.mountKey = 'pano';
    this.rings = RINGS.map(function (rc) { const r = makeRing(rc.R, rc.key === 'far'); group.add(r.mesh); return r; });
    this._skyS = null;
  };
  P._mountainsAt = function () { return { a: { from: 'pano' }, b: { from: '' }, t: '' }; };
  P._buildMountains = function () {};

  P._backdrop = function (s, roadY) {
    this.mountains.position.copy(this.camera.position);
    if (this._skyS != null && Math.abs(s - this._skyS) < 3 && this._skyCamY != null && Math.abs(this.camera.position.y - this._skyCamY) < 2) return;
    this._skyS = s; this._skyCamY = this.camera.position.y;
    if (!frames) buildFrames();
    let i = 0; while (i + 1 < frames.length && frames[i + 1].s <= s) i++;
    const A = frames[i], B = frames[Math.min(frames.length - 1, i + 1)];
    let t = B === A ? 0 : (s - A.s) / (B.s - A.s); t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
    const h0 = A.h0 + (B.h0 - A.h0) * t;
    const self = this;
    this.rings.forEach(function (ring) {
      const R = ring.R, pos = ring.geo.attributes.position.array, nor = ring.geo.attributes.normal.array;
      const alt = ring.geo.attributes.aAlt.array, dist = ring.geo.attributes.aDist.array;
      const AA = ring.far ? A.farA : A.midA, BA = ring.far ? B.farA : B.midA, AD = ring.far ? A.farD : A.midD, BD = ring.far ? B.farD : B.midD;
      const top = self._ringTop || (self._ringTop = new Float32Array(N + 1));
      for (let j = 0; j <= N; j++) { const jj = j % N; top[j] = AA[jj] + (BA[jj] - AA[jj]) * t; }
      const yb = R * Math.tan(BOT * D2R);
      for (let j = 0; j <= N; j++) {
        const jj = j % N, ps = jj / N * Math.PI * 2, cx = Math.cos(ps), cz = Math.sin(ps);
        const ang = Math.max(BOT + 0.3, top[j]);
        const D = (AD[jj] + (BD[jj] - AD[jj]) * t) * 1000;
        const yt = R * Math.tan((ang > 0 ? ang * EX : ang) * D2R);
        const altTop = h0 + D * Math.tan(top[j] * D2R) + D * D * 0.87 / (2 * ER);
        // 稜線の左右の傾きから、山腹の向き（法線）を作る
        const l = top[(j + N - 1) % N], r2 = top[(j + 1) % N];
        const slope = (r2 - l) / 2;                                  // 度／列
        let nx = -cx, nz = -cz, ny = 0.55;                           // 内側（カメラ側）向き＋上向き
        const tx = -cz, tz = cx;                                     // 角度が増える向き
        nx += tx * -slope * 1.6; nz += tz * -slope * 1.6;
        const nl = Math.hypot(nx, ny, nz) || 1;
        for (let rr = 0; rr <= ROWS; rr++) {
          const v = rr / ROWS, k = j * (ROWS + 1) + rr;
          const vv = rr === ROWS ? 1 : Math.pow(v, 0.8);
          const y = yb + (yt - yb) * vv;
          pos[k * 3] = cx * R; pos[k * 3 + 1] = y; pos[k * 3 + 2] = cz * R;
          nor[k * 3] = nx / nl; nor[k * 3 + 1] = (ny + (1 - v) * 0.3) / nl; nor[k * 3 + 2] = nz / nl;
          alt[k] = altTop < 6 ? altTop : h0 + (altTop - h0) * v;
          dist[k] = D / 1000 * (0.55 + 0.45 * v);
        }
      }
      ['position', 'normal', 'aAlt', 'aDist'].forEach(function (a) { ring.geo.attributes[a].needsUpdate = true; });
    });
  };

  // 季節・天気に合わせて色と霞を塗り替える
  P._paintMountains = function () {
    if (!this.rings) return;
    const L = LOOK[this.season] || LOOK.autumn;
    const S = this._S(), sid = this.sceneryId;
    const sd = new THREE.Vector3(S.sunDir[0], S.sunDir[1], S.sunDir[2]).normalize();
    const hz = new THREE.Color(S.hor);
    const sunC = new THREE.Color(S.sun).multiplyScalar(sid === 'rain' ? 0.6 : 0.95);
    const amb = new THREE.Color(S.hemiSky).multiplyScalar(sid === 'sunset' ? 0.35 : 0.42);
    const vis = sid === 'rain' ? 18 : (sid === 'sunset' ? 45 : L.vis);
    this.rings.forEach(function (ring) {
      const u = ring.mat.uniforms;
      u.cLow.value.setHex(L.low); u.cMid.value.setHex(L.mid); u.cHigh.value.setHex(L.high); u.cSea.value.setHex(L.sea); u.cCed.value.setHex(L.ced); u.cAlt.value.setHex(L.alt);
      u.haze.value.copy(hz); u.sunDir.value.copy(sd); u.sunCol.value.copy(sunC); u.amb.value.copy(amb);
      u.snowLine.value = L.snow; u.visKm.value = vis * (ring.far ? 1 : 0.8);
      u.dim.value = sid === 'sunset' ? 0.92 : 1;
    });
  };
  P.setSkyDim = function (k) { if (this.rings) this.rings.forEach(function (r) { r.mat.uniforms.dim.value = k; }); };
})(typeof window !== 'undefined' ? window : globalThis);
