/* renderer.js — 3D表示、品質、景観（Three.js）。車両・建物・樹木・テクスチャはすべてプログラム生成。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {};
  const THREE = G.THREE;
  const RT = R13.route;
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;   // hex colors are sRGB
  function lin(c) { return Math.pow(c, 2.2); }

  const CHUNK = 100;
  const QUALITY = {
    light:    { pr: 0.75, shadows: false, shadowSize: 0,    far: 480, density: 0.55, behind: 1 },
    standard: { pr: 1.25, shadows: true,  shadowSize: 1024, far: 680, density: 0.85, behind: 1 },
    high:     { pr: 2.0,  shadows: true,  shadowSize: 2048, far: 900, density: 1.0,  behind: 2 }
  };
  const SCENERY = {
    clear: { name: '青空と実りの道', top: 0x2f7fd0, hor: 0xd4e8f4, fog: 0xc9dfec, sun: 0xfff4e0, sunI: 2.23, hemiSky: 0xd2e0ee, hemiGround: 0x6b6a40, hemiI: 1.27,
      sunDir: [0.5, 0.85, 0.35], road: 0x86827c, rough: 0.94, rain: false, lights: false, exposure: 1.0, rainbow: false, cloud: 0xffffff },
    sunset: { name: '夕映え', top: 0x34479a, hor: 0xffb070, fog: 0xf0ae80, sun: 0xffb27a, sunI: 2.05, hemiSky: 0xcfc6cc, hemiGround: 0x5a4c46, hemiI: 1.12,
      sunDir: [-0.85, 0.16, -0.45], road: 0x5e5e66, rough: 0.7, rain: false, lights: true, exposure: 1.04, rainbow: false, cloud: 0xffcfae },
    rain: { name: '雨上がり', top: 0x6f8291, hor: 0xd2d8dc, fog: 0xb4bec4, sun: 0xe8eef2, sunI: 0.93, hemiSky: 0xd8e2ea, hemiGround: 0x4a5246, hemiI: 1.41,
      sunDir: [0.3, 0.6, 0.6], road: 0x3a3e44, rough: 0.28, rain: true, lights: true, exposure: 1.02, rainbow: true, cloud: 0xe4e8ec }
  };

  // 季節ごとの空と光（天気が「青空」のとき）。春＝かすんだ空、夏＝深い青と強い日差し、秋＝高く澄んだ空と金色の光、冬＝淡く冷たい空
  const SEASON_SKY = {
    spring: { top: 0x4a93d6, hor: 0xe3eef0, fog: 0xd2e3e8, sun: 0xfff1da, sunI: 2.09, hemiSky: 0xdbe6f0, hemiGround: 0x7a8050, hemiI: 1.34, cloud: 0xffffff },
    summer: { top: 0x1765c6, hor: 0xcbe5f8, fog: 0xc0dcf0, sun: 0xfff9ea, sunI: 2.56, hemiSky: 0xcddeee, hemiGround: 0x5f7038, hemiI: 1.27, cloud: 0xffffff, exposure: 1.03 },
    autumn: { top: 0x2a72c2, hor: 0xe4ecec, fog: 0xd8e2e2, sun: 0xffe8c0, sunI: 2.28, hemiSky: 0xd6e1ea, hemiGround: 0x7a6a40, hemiI: 1.23, cloud: 0xfffaf0 },
    winter: { top: 0x5f8cba, hor: 0xd9e4ec, fog: 0xccd8e2, sun: 0xfff0dc, sunI: 1.52, hemiSky: 0xc4d6ec, hemiGround: 0x7f8894, hemiI: 0.62, cloud: 0xe4eaf0, sunDir: [0.62, 0.52, 0.40], exposure: 0.80 }
  };
  // 雲の形：[見える数, 横の倍率, 縦の倍率, 高さの倍率, 濃さ]
  const SEASON_CLOUD = { spring: [12, 1.1, 0.85, 1.0, 0.72], summer: [12, 0.95, 1.35, 1.3, 0.92], autumn: [9, 1.5, 0.5, 1.35, 0.6], winter: [16, 1.5, 0.75, 0.8, 0.88] };

  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ------------------------------------------------------------ textures
  const texCache = {};
  function canvasTex(key, w, h, draw, repeat) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.userData.k = key;
    texCache[key] = t;
    return t;
  }
  const JP_FONT = '"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans","Yu Gothic","Meiryo",sans-serif';
  function signTex(key, w, h, draw) { return canvasTex('sign:' + key, w, h, draw, false); }
  function fitText(g, text, maxW, size, weight) {
    let s = size;
    do { g.font = (weight || 700) + ' ' + s + 'px ' + JP_FONT; s -= 2; } while (g.measureText(text).width > maxW && s > 10);
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function asphaltTex() {
    return canvasTex('asphalt', 256, 256, function (g, w, h) {
      g.fillStyle = '#7a7d82'; g.fillRect(0, 0, w, h);
      const r = rng(7);
      for (let i = 0; i < 9000; i++) {
        const v = 95 + Math.floor(r() * 70);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',' + (0.25 + r() * 0.4) + ')';
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      for (let i = 0; i < 6; i++) { // tire tracks
        g.fillStyle = 'rgba(40,40,44,0.08)'; g.fillRect(w * (0.18 + i * 0.13), 0, 14, h);
      }
    }, true);
  }
  function windowTex() {
    return canvasTex('windows', 128, 256, function (g, w, h) {
      g.fillStyle = '#dcdcd6'; g.fillRect(0, 0, w, h);
      const r = rng(31);
      for (let y = 8; y < h; y += 22) for (let x = 8; x < w; x += 20) {
        const lit = r();
        g.fillStyle = lit > 0.82 ? '#f5e7b0' : (lit > 0.4 ? '#6d8496' : '#4d5f6e');
        g.fillRect(x, y, 12, 13);
      }
    }, true);
  }
  // 夕方・雨の日に灯る窓（windowTex と同じ並び）
  function windowLitTex() {
    return canvasTex('windows-lit', 128, 256, function (g, w, h) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
      const r = rng(31);
      for (let y = 8; y < h; y += 22) for (let x = 8; x < w; x += 20) {
        const lit = r();
        if (lit > 0.82) { g.fillStyle = '#ffe2a0'; g.fillRect(x, y, 12, 13); }
        else if (lit > 0.52) { g.fillStyle = '#c9a25a'; g.fillRect(x, y, 12, 13); }
      }
    }, true);
  }
  // 住宅の壁：窓と玄関（面ごとに同じ絵。色は建物ごとに掛け合わせる）
  function houseTex(lit) {
    return canvasTex(lit ? 'house-lit' : 'house', 128, 64, function (g, w, h) {
      g.fillStyle = lit ? '#000000' : '#ffffff'; g.fillRect(0, 0, w, h);
      if (!lit) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, h - 9, w, 9); g.fillStyle = 'rgba(0,0,0,0.05)'; for (let y = 6; y < h - 9; y += 6) g.fillRect(0, y, w, 1); }
      const win = function (x, y, ww, hh, on) {
        if (lit) { if (on) { g.fillStyle = '#ffd98a'; g.fillRect(x, y, ww, hh); } return; }
        g.fillStyle = '#f4f4f0'; g.fillRect(x - 2, y - 2, ww + 4, hh + 4);
        g.fillStyle = '#44566a'; g.fillRect(x, y, ww, hh);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + ww / 2 - 1, y, 2, hh);
      };
      win(12, 8, 22, 15, true); win(52, 8, 22, 15, false); win(94, 8, 22, 15, true);
      win(12, 36, 22, 16, false); win(94, 36, 22, 16, true);
      if (!lit) { g.fillStyle = '#6a4a34'; g.fillRect(55, 34, 16, 30); g.fillStyle = '#d8c070'; g.fillRect(67, 48, 2, 3); }
    });
  }
  // 水面のさざ波（明るい筋がゆっくり流れる）
  function waterTex() {
    return canvasTex('water', 256, 256, function (g, w, h) {
      g.fillStyle = '#c4c9cc'; g.fillRect(0, 0, w, h);
      const r = rng(57);
      for (let i = 0; i < 260; i++) {
        const x = r() * w, y = r() * h, len = 14 + r() * 46;
        g.strokeStyle = 'rgba(255,255,255,' + (0.18 + r() * 0.5) + ')'; g.lineWidth = 1 + r() * 2;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 6, x + len, y); g.stroke();
        if (x + len > w) { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w + len, y); g.stroke(); }
      }
      for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(40,60,70,' + (0.05 + r() * 0.1) + ')'; g.fillRect(r() * w, r() * h, 20 + r() * 50, 2 + r() * 3); }
    }, true);
  }
  // 花びら・落ち葉の粒
  function petalTex() {
    return canvasTex('petal', 32, 32, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(16, 16, 12, 7, 0.6, 0, Math.PI * 2); g.fill();
    });
  }
  function grassTex() {
    return canvasTex('grass', 256, 256, function (g, w, h) {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      const r = rng(11);
      for (let i = 0; i < 7000; i++) {
        const v = 200 + Math.floor(r() * 55);
        g.fillStyle = 'rgba(' + (v - 30) + ',' + v + ',' + (v - 60) + ',0.35)';
        g.fillRect(r() * w, r() * h, 2, 3 + r() * 4);
      }
    }, true);
  }
  function paddyTex() {
    // 稲の株が並ぶ条（うね）：株ごとの濃淡と、条のあいだの影、風でむらになった所
    return canvasTex('paddy', 256, 256, function (g, w, h) {
      const r = rng(5); g.fillStyle = '#8f8f7c'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 5) {
        const k = r(); for (let q = 0; q < 5; q++) { const v = Math.round(178 + k * 40 + r() * 38); g.strokeStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.86) + ')'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 2.5, y + 7); g.lineTo(x + 2.5 + (r() - 0.5) * 6, y + r() * 3); g.stroke(); }
      }
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 14 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, q), l = r() < 0.5; gr.addColorStop(0, l ? 'rgba(255,255,230,0.20)' : 'rgba(40,50,20,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    }, true);
  }

  // ------------------------------------------------------------ geometry helpers
  function taperedBox(w, h, l, topW, topL, shiftZ) {
    const g = new THREE.BoxGeometry(w, h, l);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) * topW);
        p.setZ(i, p.getZ(i) * topL + (shiftZ || 0));
      }
    }
    g.computeVertexNormals();
    return g;
  }
  function roofGeom(w, l, h) {
    // gable roof prism (ridge along length)
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(0, h); shape.lineTo(-w / 2 - 0.4, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: l + 0.6, bevelEnabled: false });
    g.translate(0, 0, -(l + 0.6) / 2);
    return g;
  }

  // ------------------------------------------------------------ Renderer
  function Renderer(canvas) {
    this.canvas = canvas;
    this.quality = 'standard';
    this.sceneryId = 'clear';
    this.chunks = new Map();
    this.mats = {};
    this.time = 0;
    this.shake = 0;
    this.camMode = 'chase';
    this.season = 'autumn';
    this.anims = new Set();            // 動きのある目印（パラグライダー・飛行機・湯気）
    this.weatherW = 0; this.weatherType = null; this.tunnelDim = 0; this.flash = 0; this.nextBolt = 5;
    this.ghostMesh = null; this.ghost = null;
    this.photo = null;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.camInit = false;
    this.npcMeshes = [];
    this._tmp = {};
    this._initThree();
  }

  Renderer.prototype._initThree = function () {
    const r = this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.3, 3200);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.shadow.camera.left = -45; this.sun.shadow.camera.right = 45;
    this.sun.shadow.camera.top = 45; this.sun.shadow.camera.bottom = -45;
    this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 260;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.scene.fog = new THREE.Fog(0xcccccc, 60, 700);

    this.world = new THREE.Group(); this.scene.add(this.world);
    this._materials();
    this._sky();
    this._mountains();
    this._clouds();
    this._rain();
    this._birds();
    this._farGround();
    this.player = new THREE.Group(); this.scene.add(this.player);
    this.resize();
  };

  Renderer.prototype._materials = function () {
    const M = this.mats;
    const at = asphaltTex();
    M.road = new THREE.MeshStandardMaterial({ map: at, color: 0x5a5d62, roughness: 0.9, metalness: 0.0 });
    M.bay = new THREE.MeshStandardMaterial({ map: at, color: 0x6b6d72, roughness: 0.9 });
    M.white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.yellow = new THREE.MeshStandardMaterial({ color: 0xcc5e08, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.green = new THREE.MeshStandardMaterial({ color: 0x3d7a4a, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    M.ground = new THREE.MeshLambertMaterial({ vertexColors: true, map: grassTex() });
    M.paddy = new THREE.MeshLambertMaterial({ map: paddyTex(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    M.trunk = new THREE.MeshLambertMaterial({ color: 0x5a4632 });
    M.leaf = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    M.cedar = new THREE.MeshLambertMaterial({ color: 0x2f5233, flatShading: true });
    M.bldg = new THREE.MeshLambertMaterial({ color: 0xffffff, map: windowTex(), emissive: 0xffffff, emissiveMap: windowLitTex(), emissiveIntensity: 0 });
    M.wall = new THREE.MeshLambertMaterial({ color: 0xffffff });
    M.roof = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    M.pole = new THREE.MeshLambertMaterial({ color: 0x8e8a82 });
    M.metal = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.4, metalness: 0.6 });
    M.dark = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.6 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x1c2833, roughness: 0.08, metalness: 0.9 });
    M.tire = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
    M.rim = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.8 });
    M.head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d0, emissiveIntensity: 0.4 });
    M.arrowRed = new THREE.MeshLambertMaterial({ color: 0xd8322b });
    M.arrowWhite = new THREE.MeshLambertMaterial({ color: 0xf6f6f2 });
    this.waterMap = waterTex(); this.waterMap.repeat.set(1, 1);
    M.water = new THREE.MeshStandardMaterial({ color: 0x5f8ea8, map: this.waterMap, roughness: 0.22, metalness: 0.2, side: THREE.DoubleSide });
    M.water.envMapIntensity = 0.6;
    M.house = new THREE.MeshLambertMaterial({ color: 0xffffff, map: houseTex(false), emissive: 0xffffff, emissiveMap: houseTex(true), emissiveIntensity: 0 });
    M.guard = new THREE.MeshLambertMaterial({ color: 0xf0f1f1, emissive: 0x6a6c6e, side: THREE.DoubleSide });          // ガードレール
    M.lamp = new THREE.MeshStandardMaterial({ color: 0xe8e8e0, emissive: 0xfff0c8, emissiveIntensity: 0 });   // 街路灯の灯具（夕方・雨で点灯）
    M.fruit = new THREE.MeshLambertMaterial({ color: 0xffffff });
    M.plot = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    M.rail = new THREE.MeshLambertMaterial({ color: 0xc9cfd3, side: THREE.DoubleSide });
    // 前照灯が路面を照らす光（夕方・雨・トンネルで見える）
    M.beam = new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xfff2cc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    M.beam.toneMapped = false;
    M.flagpole = new THREE.MeshLambertMaterial({ color: 0xf2f2ee });
    M.lampOff = new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.5 });
    M.lampG = new THREE.MeshStandardMaterial({ color: 0x1fc9c0, emissive: 0x16e0d0, emissiveIntensity: 2.2 });
    M.lampY = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xffa500, emissiveIntensity: 2.2 });
    M.lampR = new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 2.4 });

    // shared geometries
    const GE = this.geo = {};
    GE.trunk = new THREE.CylinderGeometry(0.18, 0.26, 1, 6); GE.trunk.translate(0, 0.5, 0);
    GE.canopy = new THREE.IcosahedronGeometry(1, 0);
    GE.cedar = new THREE.ConeGeometry(1, 1, 7); GE.cedar.translate(0, 0.5, 0);
    GE.box = new THREE.BoxGeometry(1, 1, 1); GE.box.translate(0, 0.5, 0);
    GE.roof = roofGeom(1, 1, 0.45);
    GE.pole = new THREE.CylinderGeometry(0.13, 0.16, 1, 6); GE.pole.translate(0, 0.5, 0);
    GE.plane = new THREE.PlaneGeometry(1, 1); GE.plane.rotateX(-Math.PI / 2);
    GE.fruit = new THREE.IcosahedronGeometry(0.16, 0);
    GE.arrow = new THREE.BoxGeometry(0.09, 0.42, 0.09);
    GE.flagpole = new THREE.CylinderGeometry(0.03, 0.03, 3.7, 5); GE.flagpole.translate(0, 1.85, 0);
    GE.flag = new THREE.PlaneGeometry(0.76, 2.4); GE.flag.translate(0.41, 2.42, 0);
  };

  // ------------------------------------------------------------ sky / backdrop
  Renderer.prototype._sky = function () {
    const geo = new THREE.SphereGeometry(2800, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunCol: { value: new THREE.Color() }, rainbow: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: [
        'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float rainbow; varying vec3 vP;',
        'vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }',
        'void main(){ float h = clamp(vP.y,0.0,1.0); vec3 c = mix(hor, top, pow(h,0.55));',
        ' if (vP.y < 0.0) c = hor;',
        ' float sd = max(dot(vP, normalize(sunDir)),0.0);',
        ' c += sunCol * (pow(sd, 900.0)*2.2 + pow(sd, 12.0)*0.25);',
        ' if (rainbow > 0.0) { vec3 ad = normalize(vec3(-sunDir.x, -sunDir.y, -sunDir.z)); float ang = acos(clamp(dot(vP, ad),-1.0,1.0));',
        '   float t = (ang - 0.69)/0.05; if (t>0.0 && t<1.0 && vP.y>0.0) c = mix(c, c + hue(t*0.8)*0.35, rainbow*smoothstep(0.0,0.25,vP.y)*sin(t*3.14159)); }',
        ' gl_FragColor = linearToOutputTexel(vec4(c,1.0)); }'
      ].join('\n')
    });
    this.sky = new THREE.Mesh(geo, this.skyMat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  };

  // 遠景の山並み（方角は固定：東＝蔵王連峰、西＝月山・朝日連峰）。霧に埋もれないよう fog は切り、
  // 霞（空気遠近）は頂点色に混ぜる。色は季節ごとに塗り替える（_paintMountains）。
  // 山並みの高さ（区間ごとの見え方 RT.MOUNT_PROFILES。方角は東西南北で固定）
  function angDist(a, b) { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }
  function profileHeights(prof, segs) {
    const r = rng(1313), out = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * Math.PI * 2;
      let h = (90 + 150 * Math.abs(Math.sin(a * 3.1 + 1)) + 60 * Math.abs(Math.sin(a * 11.3))) * prof.base + 70 * r();
      prof.peaks.forEach(function (pk) {
        const d = angDist(a, pk.a) / pk.w;
        h += pk.h * (pk.cone ? Math.max(0, 1 - d) * Math.exp(-d * d * 0.6) * 1.4 : Math.exp(-d * d));   // cone：鳥海山のような独立峰
      });
      if (prof.sea) { const d = angDist(a, prof.sea.a); if (d < prof.sea.w) { const k = smoothstep(prof.sea.w, prof.sea.w * 0.55, d); h = h * (1 - k) - 80 * k; } }   // 日本海の側は水平線
      out.push(h);
    }
    out[segs] = out[0];
    return out;
  }
  function smoothstep(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  Renderer.prototype._mountainsAt = function (s) {
    // 区間の切り替わりの前後 1.5 km で、山並みをなめらかに入れ替える
    const P = RT.MOUNT_PROFILES;
    let i = 0; for (let j = 0; j < P.length; j++) if (s >= P[j].from) i = j;
    let t = 0, a = P[i], b = P[i];
    if (i + 1 < P.length && P[i + 1].from - s < 1500) { b = P[i + 1]; t = 0.5 * (1 - (P[i + 1].from - s) / 1500); }
    else if (i > 0 && s - P[i].from < 1500) { a = P[i - 1]; b = P[i]; t = 0.5 + 0.5 * (s - P[i].from) / 1500; }
    return { a: a, b: b, t: Math.round(t * 20) / 20 };
  };
  // 遠景の山並みをカメラに合わせて動かす（skyline.js が国土地理院の標高データの山並みに置き換える）
  Renderer.prototype._backdrop = function (s, roadY) {
    this.mountains.position.set(this.camera.position.x, roadY - 10, this.camera.position.z);
    const mp = this._mountainsAt(s);
    if (mp.a.from + ':' + mp.b.from + ':' + mp.t !== this.mountKey) this._buildMountains(mp);
  };
  Renderer.prototype._mountains = function () {
    const group = new THREE.Group();
    this.mountGroup = group;
    this.mountains = group;
    this.scene.add(group);
    this._buildMountains(this._mountainsAt(0));
  };
  Renderer.prototype._buildMountains = function (mp) {
    const group = this.mountGroup;
    while (group.children.length) { const c = group.children.pop(); c.geometry.dispose(); }
    this.mountKey = mp.a.from + ':' + mp.b.from + ':' + mp.t;
    const segs = 144;
    const ha = profileHeights(mp.a, segs), hb = profileHeights(mp.b, segs);
    const heights = ha.map(function (h, i) { return h + (hb[i] - h) * mp.t; });
    const seaW = function (prof, a) { if (!prof.sea) return 0; const d = angDist(a, prof.sea.a); return d < prof.sea.w ? smoothstep(prof.sea.w, prof.sea.w * 0.55, d) : 0; };
    // 面ごとに色を塗る（ローポリの稜線がはっきり出る）。5段に分け、中腹の頂点を少しずらして尾根と谷を作る。
    const ROWS = [0, 0.34, 0.6, 0.82, 1], R1 = 2050, R0 = 2420, BASE = -40;
    const grid = [];
    for (let i = 0; i <= segs; i++) {
      const col = [], a = i / segs * Math.PI * 2, h = heights[i];
      for (let row = 0; row < ROWS.length; row++) {
        const f = ROWS[row], mid = row > 0 && row < ROWS.length - 1;
        const ii = i % segs;
        const rad = R0 + (R1 - R0) * f + (mid ? (hash(ii * 5.3 + row * 9.7) - 0.5) * 70 : 0);
        const y = BASE + (h - BASE) * f * (mid ? 0.9 + hash(ii * 2.9 + row * 4.1) * 0.2 : 1);
        col.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
      }
      grid.push(col);
    }
    const pos = [], col = [], meta = [];
    const tri = function (p, q, s, i, row, n) {
      [p, q, s].forEach(function (v) { pos.push(v[0], v[1], v[2]); col.push(1, 1, 1); });
      // 面の向き（東西南北どちらを向くか）で明暗を付ける
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const cx = (p[0] + q[0] + s[0]) / 3, cz = (p[2] + q[2] + s[2]) / 3;
      if (nx * cx + nz * cz > 0) { nx = -nx; ny = -ny; nz = -nz; }                // 内側（道路側）を向く法線
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      meta.push({ row: row, y: (p[1] + q[1] + s[1]) / 3, top: Math.max(heights[i], heights[i + 1]), k: hash(i * 7.3 + row * 1.7 + n * 3.1), n: [nx / len, ny / len, nz / len] });
    };
    for (let i = 0; i < segs; i++) {
      for (let row = 0; row < ROWS.length - 1; row++) {
        const p00 = grid[i][row], p10 = grid[i + 1][row], p11 = grid[i + 1][row + 1], p01 = grid[i][row + 1];
        if ((i + row) % 2) { tri(p00, p10, p11, i, row, 0); tri(p00, p11, p01, i, row, 1); }
        else { tri(p00, p10, p01, i, row, 0); tri(p10, p11, p01, i, row, 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // 照明の影響を受けない塗り（季節の色がそのまま出る）。陰影は面ごとの色に焼き込む。
    if (!this.mountMat) { this.mountMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); this.mountMat.toneMapped = false; }
    this.mountGeo = g; this.mountMeta = meta;
    group.add(new THREE.Mesh(g, this.mountMat));
    // nearer foothills ring（里山）
    const pos2 = [], col2 = [], meta2 = [];
    const R2 = 1100, R3 = 1500, fs = 120;
    const fh = function (i) {
      const j = ((i % fs) + fs) % fs, a = j / fs * Math.PI * 2;
      const sw = seaW(mp.a, a) * (1 - mp.t) + seaW(mp.b, a) * mp.t;
      return (26 + 62 * hash(j * 3.3) + 26 * Math.abs(Math.sin(j * 0.7))) * (1 - sw) - 60 * sw;
    };
    for (let i = 0; i < fs; i++) {
      const a0 = i / fs * Math.PI * 2, a1 = (i + 1) / fs * Math.PI * 2;
      const pA = [Math.cos(a0) * R3, -30, Math.sin(a0) * R3], pB = [Math.cos(a1) * R3, -30, Math.sin(a1) * R3];
      const pC = [Math.cos(a1) * R2, fh(i + 1), Math.sin(a1) * R2], pD = [Math.cos(a0) * R2, fh(i), Math.sin(a0) * R2];
      [[pA, pB, pC], [pA, pC, pD]].forEach(function (tr, n) {
        tr.forEach(function (v) { pos2.push(v[0], v[1], v[2]); col2.push(1, 1, 1); });
        meta2.push({ k: hash(i * 5.1 + n * 0.37), sh: 0.8 + 0.2 * hash(i * 2.3 + n * 1.9), lit: (i + n) % 2 });
      });
    }
    const g2 = new THREE.BufferGeometry();
    this.footGeo = g2; this.footMeta = meta2;
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
    g2.setAttribute('color', new THREE.Float32BufferAttribute(col2, 3));
    group.add(new THREE.Mesh(g2, this.mountMat));
    this._paintMountains();
  };

  // 季節ごとの山の色：春＝新緑と残雪、夏＝深い緑（高い峰にわずかな残雪）、秋＝紅葉と初冠雪、冬＝雪山
  const MOUNT_LOOK = {
    spring: { low: [[0.47, 0.66, 0.36], [0.56, 0.72, 0.42], [0.5, 0.68, 0.38], [0.52, 0.7, 0.4], [0.49, 0.67, 0.37], [0.54, 0.71, 0.41], [0.45, 0.64, 0.35], [0.86, 0.74, 0.76]], mid: [[0.38, 0.55, 0.36], [0.44, 0.6, 0.4]], high: [0.5, 0.56, 0.54], snow: 300, foot: [[0.5, 0.7, 0.38], [0.6, 0.76, 0.44], [0.54, 0.72, 0.4], [0.56, 0.74, 0.42], [0.48, 0.68, 0.36], [0.92, 0.76, 0.8]], haze: 0.3 },
    summer: { low: [[0.2, 0.44, 0.22], [0.25, 0.5, 0.25]], mid: [[0.17, 0.38, 0.24], [0.21, 0.42, 0.26]], high: [0.3, 0.44, 0.36], snow: 700, foot: [[0.22, 0.48, 0.22], [0.28, 0.54, 0.26]], haze: 0.3 },
    autumn: { low: [[0.7, 0.4, 0.16], [0.78, 0.56, 0.18], [0.6, 0.26, 0.14], [0.4, 0.46, 0.22]], mid: [[0.62, 0.34, 0.16], [0.52, 0.4, 0.2], [0.7, 0.48, 0.18]], high: [0.46, 0.4, 0.34], snow: 560, foot: [[0.74, 0.42, 0.16], [0.82, 0.6, 0.2], [0.58, 0.26, 0.14], [0.42, 0.5, 0.24]], haze: 0.26 },
    winter: { low: [[0.86, 0.89, 0.93], [0.82, 0.86, 0.9]], mid: [[0.92, 0.94, 0.97], [0.88, 0.91, 0.95]], high: [0.97, 0.98, 1.0], snow: -100, foot: [[0.84, 0.88, 0.92], [0.9, 0.92, 0.95], [0.7, 0.76, 0.78]], haze: 0.2 }
  };
  Renderer.prototype._paintMountains = function () {
    const L = MOUNT_LOOK[this.season] || MOUNT_LOOK.autumn;
    const S = this._S();
    const hz = new THREE.Color(S.hor);                         // 霞の色＝地平線の空の色（sRGB）
    const sd = S.sunDir, sl = Math.sqrt(sd[0] * sd[0] + sd[1] * sd[1] + sd[2] * sd[2]) || 1;
    const mix = function (c, k, sh) { sh = sh || 1; return [lin(c[0] * sh + (hz.r - c[0] * sh) * k), lin(c[1] * sh + (hz.g - c[1] * sh) * k), lin(c[2] * sh + (hz.b - c[2] * sh) * k)]; };
    const pickc = function (arr, k) { return arr[Math.min(arr.length - 1, Math.floor(k * arr.length))]; };
    const SNOW = [0.96, 0.975, 1.0], SNOW_SHADE = [0.78, 0.84, 0.94];
    if (this.mountGeo) {
      const col = this.mountGeo.attributes.color, M = this.mountMeta;
      for (let f = 0; f < M.length; f++) {
        const m = M[f];
        // 日なたと日かげ：面の向きと太陽の方向
        const facing = Math.max(0, (m.n[0] * sd[0] + m.n[1] * sd[1] + m.n[2] * sd[2]) / sl);
        const sh = 0.72 + 0.3 * facing + (m.k - 0.5) * 0.08;
        let c, snowy = false;
        if (m.y > L.snow && m.top > L.snow + 40) { snowy = true; c = facing > 0.25 ? SNOW : SNOW_SHADE; }
        else if (m.row === 0) c = pickc(L.low, m.k);
        else if (m.row === 1) c = pickc(m.k < 0.5 ? L.low : L.mid, (m.k * 2) % 1);
        else if (m.row === 2) c = pickc(L.mid, m.k);
        else c = L.high;
        const o = mix(c, L.haze + 0.06 + (m.row === 0 ? 0.12 : 0), snowy ? 1 : sh);
        col.setXYZ(f * 3, o[0], o[1], o[2]); col.setXYZ(f * 3 + 1, o[0], o[1], o[2]); col.setXYZ(f * 3 + 2, o[0], o[1], o[2]);
      }
      col.needsUpdate = true;
    }
    if (this.footGeo) {
      const c2 = this.footGeo.attributes.color, F = this.footMeta;
      for (let f = 0; f < F.length; f++) {
        const o = mix(pickc(L.foot, F[f].k), L.haze - 0.06, F[f].sh * (F[f].lit ? 1.0 : 0.9));
        c2.setXYZ(f * 3, o[0], o[1], o[2]); c2.setXYZ(f * 3 + 1, o[0], o[1], o[2]); c2.setXYZ(f * 3 + 2, o[0], o[1], o[2]);
      }
      c2.needsUpdate = true;
    }
  };

  Renderer.prototype._clouds = function () {
    const tex = canvasTex('cloud', 256, 128, function (g, w, h) {
      const r = rng(77);
      for (let i = 0; i < 22; i++) {
        const x = w * (0.15 + r() * 0.7), y = h * (0.35 + r() * 0.35), rad = 18 + r() * 36;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }
    });
    this.cloudMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
    this.clouds = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(this.cloudMat);
      const a = hash(i * 9.1) * Math.PI * 2, d = 900 + hash(i * 2.7) * 1300;
      s.position.set(Math.cos(a) * d, 260 + hash(i * 5.3) * 380, Math.sin(a) * d);
      const sc = 500 + hash(i * 4.4) * 600; s.scale.set(sc, sc * 0.42, 1);
      s.userData = { sc: sc, y: s.position.y };
      this.clouds.add(s);
    }
    this.scene.add(this.clouds);
  };

  // 空を渡る鳥の群れ（冬は白鳥）。ときどき現れて空を横切る
  Renderer.prototype._birds = function () {
    const g = this.birds = new THREE.Group();
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.28, 0, 0, 0.3, 1.5, 0, 0.12]), 3));
    wing.computeVertexNormals();
    this.birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2f36, side: THREE.DoubleSide });
    this.birdWings = [];
    const slots = [[0, 0, 0], [-3.2, 0.4, 3.4], [3.3, -0.3, 3.6], [-6.4, 0.2, 7.1], [6.6, 0.5, 7.4], [-9.4, -0.4, 10.6], [9.8, 0.1, 11.2]];
    for (let i = 0; i < slots.length; i++) {
      const b = new THREE.Group(); b.position.set(slots[i][0], slots[i][1], slots[i][2]);
      const l = new THREE.Mesh(wing, this.birdMat), r = new THREE.Mesh(wing, this.birdMat); r.scale.x = -1;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 4), this.birdMat); body.rotation.x = -Math.PI / 2;
      b.add(l); b.add(r); b.add(body); b.userData.ph = i * 0.9;
      this.birdWings.push([l, r, b]); g.add(b);
    }
    g.visible = false;
    this.birdT = 6; this.birdOn = false; this.birdSeed = 1;
    this.scene.add(g);
  };
  Renderer.prototype._birdsUpdate = function (dt, sim, bad, inTun) {
    const g = this.birds; if (!g) return;
    const rainy = SCENERY[this.sceneryId].rain;
    this.birdT -= dt;
    if (!this.birdOn) {
      g.visible = false;
      if (this.birdT > 0 || bad > 0.2 || inTun || rainy) return;
      // 次の群れ：進行方向の左右どちらかの空から現れ、斜めに横切る
      const r1 = hash(this.birdSeed * 3.1), r2 = hash(this.birdSeed * 7.7), r3 = hash(this.birdSeed * 11.3); this.birdSeed++;
      const winter = this.season === 'winter';
      this.birdMat.color.setHex(winter ? 0xf4f6f8 : (this.sceneryId === 'sunset' ? 0x1c1a20 : 0x2a2f36));
      const dirSide = r1 < 0.5 ? -1 : 1;
      this.birdP = { side: dirSide, x: -dirSide * (150 + r2 * 60), y: 34 + r3 * 26, z: -(150 + r2 * 120), vx: dirSide * (11 + r3 * 5), vz: -(3 + r1 * 6), n: winter ? 7 : (3 + Math.floor(r2 * 5)), sc: winter ? 2.1 : 1.25, flap: winter ? 5.2 : 8.5 };
      for (let i = 0; i < this.birdWings.length; i++) this.birdWings[i][2].visible = i < this.birdP.n;
      g.scale.setScalar(this.birdP.sc);
      this.birdOn = true; this.birdT = 26;
    }
    const P = this.birdP;
    if (this.birdT <= 0 || bad > 0.5 || inTun) { this.birdOn = false; this.birdT = 18 + hash(this.birdSeed * 5.9) * 30; g.visible = false; return; }
    P.x += P.vx * dt; P.z += P.vz * dt;
    // カメラの向きを基準にした位置（進行方向が −z）
    const cam = this.camera, h = Math.atan2(this.camLook.x - this.camPos.x, this.camLook.z - this.camPos.z);
    const sn = Math.sin(h), cs = Math.cos(h);
    const fx = -P.z, rx = P.x;                           // 前方へ fx、右へ rx
    g.position.set(cam.position.x + sn * fx - cs * rx, cam.position.y + P.y, cam.position.z + cs * fx + sn * rx);
    g.rotation.y = h + Math.PI + Math.atan2(-P.vx, -P.vz) * -1;
    const t = this.time;
    for (let i = 0; i < P.n; i++) {
      const w = this.birdWings[i], a = Math.sin(t * P.flap + w[2].userData.ph) * 0.6;
      w[0].rotation.z = a; w[1].rotation.z = -a;
      w[2].position.y += (Math.sin(t * 1.3 + w[2].userData.ph * 2) * 0.004);
    }
    g.visible = true;
  };

  Renderer.prototype._rain = function () {
    const n = 1400, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60;
      pos.set([x, y, z, x + 0.05, y - 0.7, z], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xc8d4dc, transparent: true, opacity: 0.35, fog: false });
    this.rainMesh = new THREE.LineSegments(g, this.rainMat);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.scene.add(this.rainMesh);
    // snowfall (冬の降雪区間)
    const ns = 1600, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) sp.set([(Math.random() - 0.5) * 70, Math.random() * 28, (Math.random() - 0.5) * 70], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const fl = document.createElement('canvas'); fl.width = fl.height = 32; { const fg = fl.getContext('2d'), fq = fg.createRadialGradient(16, 16, 1, 16, 16, 15); fq.addColorStop(0, 'rgba(255,255,255,1)'); fq.addColorStop(0.5, 'rgba(255,255,255,0.85)'); fq.addColorStop(1, 'rgba(255,255,255,0)'); fg.fillStyle = fq; fg.fillRect(0, 0, 32, 32); }
    this.snowMat = new THREE.PointsMaterial({ color: 0xffffff, map: new THREE.CanvasTexture(fl), size: 0.18, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    this.snowMesh = new THREE.Points(sg, this.snowMat);
    this.snowMesh.frustumCulled = false; this.snowMesh.visible = false;
    this.scene.add(this.snowMesh);
    // 季節の空気感：春は桜の花びら、秋は落ち葉が舞う（走行には影響しない演出）
    const na = 320, ap = new Float32Array(na * 3), ac = new Float32Array(na * 3);
    for (let i = 0; i < na; i++) ap.set([(Math.random() - 0.5) * 56, Math.random() * 20, (Math.random() - 0.5) * 56], i * 3);
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.BufferAttribute(ap, 3)); ag.setAttribute('color', new THREE.BufferAttribute(ac, 3));
    this.airMat = new THREE.PointsMaterial({ size: 0.24, map: petalTex(), vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, alphaTest: 0.3, fog: false });
    this.airMesh = new THREE.Points(ag, this.airMat);
    this.airMesh.frustumCulled = false; this.airMesh.visible = false;
    this.scene.add(this.airMesh);
    this._styleAir();
  };
  const AIR_COLORS = { spring: [0xffd3e2, 0xffe6ee, 0xf9b8cf, 0xffffff], autumn: [0xe07a1c, 0xc9401e, 0xe8b02a, 0x9a5a22, 0xd9602a] };
  Renderer.prototype._styleAir = function () {
    if (!this.airMesh) return;
    const pal = AIR_COLORS[this.season], ca = this.airMesh.geometry.attributes.color, c = new THREE.Color();
    this.airOn = !!pal;
    if (pal) { for (let i = 0; i < ca.count; i++) { c.setHex(pal[i % pal.length]); ca.setXYZ(i, c.r, c.g, c.b); } ca.needsUpdate = true; }
    this.airMat.size = this.season === 'autumn' ? 0.32 : 0.27;
    this.airMesh.geometry.setDrawRange(0, Math.round(ca.count * (QUALITY[this.quality].density >= 0.8 ? 1 : 0.5)));
  };

  // 遠景の地面は、見えている範囲の道路の最低点よりさらに下に置く（下り坂の先や川・湖を覆わない）
  Renderer.prototype._farY = function (s) {
    const far = QUALITY[this.quality].far;
    let m = Infinity;
    for (let q = s - 240; q <= s + far + 160; q += 40) { const y = RT.pointAt(q, 0).y; if (y < m) m = y; }
    const y = m - RT.farDrop(s);
    this._farYv = (this._farYv == null || Math.abs(y - this._farYv) > 3) ? y : this._farYv + (y - this._farYv) * 0.08;   // 大きく離れたら即座に合わせる（再開・移動直後）
    return this._farYv;
  };
  Renderer.prototype._farGround = function () {
    const g = new THREE.CircleGeometry(2400, 48); g.rotateX(-Math.PI / 2);
    this.farGroundMat = new THREE.MeshLambertMaterial({ color: 0x6f8a4a });
    this.farGround = new THREE.Mesh(g, this.farGroundMat);
    this.scene.add(this.farGround);
    this._seaPlane();
  };
  // 日本海（遠景の海面）：遊佐町の海岸線から西。南の酒田側は海岸線が遠いので西へずらす
  Renderer.prototype._seaPlane = function () {
    const base = RT.pointAt(33300, -60), h = RT.pointAt(33300, 0).h;
    const d = [Math.sin(h), -Math.cos(h)], nl = [-Math.cos(h), -Math.sin(h)];       // 海岸線の向きと、海の側（左）
    const pt = function (t, u) { return [base.x + d[0] * t + nl[0] * u, base.z + d[1] * t + nl[1] * u]; };
    const poly = [pt(9000, 0), pt(700, 0), pt(-900, 30), pt(-3600, 2600), pt(-15000, 3600), pt(-15000, 12000), pt(9000, 12000)];
    const shape = new THREE.Shape();
    poly.forEach(function (p, i) { if (i === 0) shape.moveTo(p[0], -p[1]); else shape.lineTo(p[0], -p[1]); });
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
    this.seaMat = new THREE.MeshLambertMaterial({ color: 0x3d6f8e });
    this.sea = new THREE.Mesh(g, this.seaMat);
    this.sea.position.y = RT.seaInfo().y;
    this.sea.visible = false;
    this.scene.add(this.sea);
  };

  // ------------------------------------------------------------ settings
  Renderer.prototype.setQuality = function (q) {
    this.quality = QUALITY[q] ? q : 'standard';
    const Q = QUALITY[this.quality];
    const pr = Math.min(Q.pr, G.devicePixelRatio || 1);
    this.r.setPixelRatio(pr);
    this.r.shadowMap.enabled = Q.shadows;
    this.sun.castShadow = Q.shadows;
    if (Q.shadows) { this.sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
    this.scene.traverse(function (o) { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { m.needsUpdate = true; }); } });
    this.resize();
    this.applyScenery();
    this.clearChunks();
  };

  Renderer.prototype.setSeason = function (id) {
    const next = SEASON_LOOK[id] ? id : 'autumn';
    if (next === this.season) return;
    this.season = next;
    const L = SEASON_LOOK[next];
    this.mats.cedar.color.setHex(L.cedar);
    this._styleAir();
    this.applyScenery();
    this.clearChunks();
  };

  Renderer.prototype.setScenery = function (id) { this.sceneryId = SCENERY[id] ? id : 'clear'; this.applyScenery(); };
  // 天気と季節を合わせた見た目の設定
  Renderer.prototype._S = function () {
    const S = SCENERY[this.sceneryId] || SCENERY.clear;
    if (this.season === 'winter' && this.sceneryId !== 'clear') return Object.assign({}, S, { sunI: S.sunI * 0.66, hemiI: S.hemiI * 0.52, exposure: S.exposure * 0.82 });      // 雪はよく光るので、光を抑える
    return this.sceneryId === 'clear' && SEASON_SKY[this.season] ? Object.assign({}, S, SEASON_SKY[this.season]) : S;
  };
  Renderer.prototype._styleClouds = function () {
    const c = (this.sceneryId === 'clear' && SEASON_CLOUD[this.season]) || [16, 1, 1, 1, this.sceneryId === 'rain' ? 0.95 : 0.85];
    this.clouds.children.forEach(function (s, i) {
      const b = s.userData;
      s.visible = i < c[0];
      const tall = (i % 4 === 0) ? 1.25 : 1;                       // 一部は背の高い雲（夏は入道雲）
      s.scale.set(b.sc * c[1], b.sc * 0.42 * c[2] * (c[2] > 1.2 ? tall : 1), 1);
      s.position.y = b.y * c[3] + (c[2] > 1.2 && i % 4 === 0 ? -60 : 0);
    });
    this.cloudMat.opacity = c[4];
  };
  Renderer.prototype.applyScenery = function () {
    const S = this._S(), Q = QUALITY[this.quality];
    this.skyMat.uniforms.top.value.setHex(S.top);
    this.skyMat.uniforms.hor.value.setHex(S.hor);
    this.skyMat.uniforms.sunCol.value.setHex(S.sun);
    this.skyMat.uniforms.sunDir.value.set(S.sunDir[0], S.sunDir[1], S.sunDir[2]).normalize();
    this.skyMat.uniforms.rainbow.value = S.rainbow ? 1 : 0;
    this.scene.fog.color.setHex(S.fog);
    this.scene.fog.near = S.rain ? 40 : 70;
    this.scene.fog.far = Q.far * (S.rain ? 0.85 : 1);
    this.scene.background = new THREE.Color(S.hor);
    this.sun.color.setHex(S.sun); this.sun.intensity = S.sunI;
    this.hemi.color.setHex(S.hemiSky); this.hemi.groundColor.setHex(S.hemiGround); this.hemi.intensity = S.hemiI;
    this.mats.road.color.setHex(S.road); this.mats.road.roughness = S.rough; this.mats.road.metalness = S.rain ? 0.25 : 0;
    this.mats.bay.roughness = S.rain ? 0.35 : 0.9;
    this.cloudMat.color.setHex(S.cloud);
    this._styleClouds();
    this._styleAir();
    const litK = S.lights ? (S.litK || (this.sceneryId === 'sunset' ? 1.0 : 0.6)) : 0;        // 夕方・雨：窓と街路灯がともる
    this.mats.bldg.emissiveIntensity = litK * 0.9; this.mats.house.emissiveIntensity = litK * 0.8; this.mats.lamp.emissiveIntensity = litK * 2.6;
    this.mountMat.color.setHex(this.sceneryId === 'sunset' ? 0xd9b0b4 : (S.rain ? 0xd0d6da : 0xffffff));
    this._paintMountains();
    const SL = SEASON_LOOK[this.season] || SEASON_LOOK.autumn;
    this.farGroundMat.color.setHex(S.farGround != null ? S.farGround : (this.sceneryId === 'sunset' && this.season !== 'winter' ? 0x5d5a3a : SL.far));
    this.baseRoad = S.road;
    if (this.season === 'winter' && !S.night) this.mats.road.color.setHex(0x7e8082);
    this.rainMesh.visible = S.rain;
    this.base = { fogNear: this.scene.fog.near, fogFar: this.scene.fog.far, fog: this.scene.fog.color.clone(),
      top: this.skyMat.uniforms.top.value.clone(), hor: this.skyMat.uniforms.hor.value.clone(), sunI: this.sun.intensity, hemiI: this.hemi.intensity,
      hemiSky: this.hemi.color.clone(), hemiGround: this.hemi.groundColor.clone(),
      road: this.mats.road.color.clone(), rough: this.mats.road.roughness, metal: this.mats.road.metalness, rain: S.rain ? 0.35 : 0 };
    this.r.toneMappingExposure = S.exposure;
    this.mats.head.emissiveIntensity = S.lights ? 2.5 : 0.4;
    this._env();
  };

  Renderer.prototype._env = function () {
    // environment map from a simple gradient sky so car paint and wet road reflect the scenery
    try {
      const S = this._S();
      const es = new THREE.Scene();
      const m = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.ShaderMaterial({
        side: THREE.BackSide, uniforms: { top: { value: new THREE.Color(S.top) }, hor: { value: new THREE.Color(S.hor) }, gr: { value: new THREE.Color(S.night ? 0x0c0e14 : 0x5a5a50) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 gr; varying vec3 vP; void main(){ vec3 c = vP.y>0.0 ? mix(hor, top, pow(vP.y,0.6)) : mix(hor, gr, min(1.0,-vP.y*4.0)); gl_FragColor=vec4(c*1.25,1.0);}'
      }));
      es.add(m);
      const pm = new THREE.PMREMGenerator(this.r);
      const rt = pm.fromScene(es, 0.02);
      if (this.envRT) this.envRT.dispose();
      this.envRT = rt;
      this.scene.environment = rt.texture;
      pm.dispose(); m.geometry.dispose(); m.material.dispose();
    } catch (e) { /* environment is optional */ }
  };

  Renderer.prototype.resize = function () {
    const w = G.innerWidth || 1280, h = G.innerHeight || 720;
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  // merge child meshes of a group by material (cuts draw calls for NPC cars)
  function mergeByMaterial(g) {
    const buckets = new Map(), remove = [];
    g.children.forEach(function (m) {
      if (!m.isMesh || m.userData.noMerge) return;
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      m.updateMatrix();
      geo.applyMatrix4(m.matrix);
      const key = m.material.uuid;
      if (!buckets.has(key)) buckets.set(key, { mat: m.material, geos: [] });
      buckets.get(key).geos.push(geo);
      remove.push(m);
    });
    remove.forEach(function (m) { g.remove(m); m.geometry.dispose(); });
    buckets.forEach(function (b) {
      let n = 0; b.geos.forEach(function (x) { n += x.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let o = 0;
      b.geos.forEach(function (x) {
        pos.set(x.attributes.position.array, o * 3);
        if (x.attributes.normal) nor.set(x.attributes.normal.array, o * 3);
        o += x.attributes.position.count; x.dispose();
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      mg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      mg.computeBoundingSphere();
      g.add(new THREE.Mesh(mg, b.mat));
    });
  }

  // ------------------------------------------------------------ cars
  const TAIL_OFF = 0x4a0b0b, TAIL_LIT = 0x8a1010, TAIL_BRAKE = 0xff2a1e, STOP_OFF = 0x2a0707, STOP_ON = 0xff1414;
  // state: 0 = 消灯, 1 = 尾灯（夕方・雨）, 2 = ブレーキ
  function setTail(parts, state) {
    if (parts._tail === state) return;
    parts._tail = state;
    parts.tail.color.setHex(state === 2 ? TAIL_BRAKE : (state === 1 ? TAIL_LIT : TAIL_OFF));
    parts.tail.emissiveIntensity = state === 2 ? 1.0 : (state === 1 ? 0.22 : 0.05);
    if (parts.stop) parts.stop.color.setHex(state === 2 ? STOP_ON : STOP_OFF);
  }
  let beamGeo = null;
  function sharedBeamGeo() { if (!beamGeo) { beamGeo = new THREE.PlaneGeometry(6.4, 24); beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, -12); } return beamGeo; }
  function beamTex() {
    return canvasTex('beam', 64, 128, function (g, w, h) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      // 手前（下）が明るく、先（上）へ行くほど広がって薄くなる 2 本の光
      [0.34, 0.66].forEach(function (cx) {
        const gr = g.createRadialGradient(w * cx, h * 0.86, 1, w * cx, h * 0.5, h * 0.62);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 0, w, h);
      });
      g.globalCompositeOperation = 'source-over';
      const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.3, 'rgba(0,0,0,0.25)'); fade.addColorStop(0.9, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0.9)');
      g.fillStyle = fade; g.fillRect(0, 0, w, h);
      const side = g.createLinearGradient(0, 0, w, 0); side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.2, 'rgba(0,0,0,0)'); side.addColorStop(0.8, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = side; g.fillRect(0, 0, w, h);
    }, false);
  }
  function buildCar(spec, colorHex, mats, opts) {
    // spec: {len,wid,hgt,kind}
    opts = opts || {};
    const g = new THREE.Group();
    const L = spec.len, W = spec.wid, H = spec.hgt, kind = spec.kind || 'sedan';
    const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.36, metalness: 0.25 });
    paint.envMapIntensity = 0.5;            // 空の映り込みを抑えて、車体の色をはっきり見せる
    const parts = { paint: paint };
    const clearance = 0.22;
    const wheelR = kind === 'truck' ? 0.5 : (kind === 'kei' ? 0.29 : 0.33);
    if (kind === 'truck') {
      const cabL = 1.9;
      const cab = new THREE.Mesh(taperedBox(W, 2.0, cabL, 0.96, 0.9, 0.05), paint);
      cab.position.set(0, clearance + 0.4 + 1.0, -L / 2 + cabL / 2); g.add(cab);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.75, 0.05), mats.glass);
      ws.position.set(0, clearance + 0.4 + 1.45, -L / 2 - 0.01); g.add(ws);
      const cargoMat = new THREE.MeshStandardMaterial({ color: opts.cargo || 0xe6e8ea, roughness: 0.6 });
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, H - 0.5, L - cabL - 0.2), cargoMat);
      cargo.position.set(0, clearance + 0.4 + (H - 0.5) / 2, -L / 2 + cabL + 0.15 + (L - cabL - 0.2) / 2); g.add(cargo);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.35, L - 0.2), mats.dark);
      chassis.position.set(0, clearance + 0.25, 0); g.add(chassis);
    } else {
      let bodyH = H * 0.46, cabH = H - bodyH - clearance, cabL = L * 0.5, cabShift = 0.05 * L, topW = 0.82, topL = 0.72;
      if (kind === 'kei') { bodyH = H * 0.42; cabH = H - bodyH - clearance; cabL = L * 0.72; cabShift = 0.08 * L; topW = 0.9; topL = 0.86; }
      if (kind === 'van') { cabL = L * 0.8; cabShift = 0.07 * L; topW = 0.92; topL = 0.9; }
      if (kind === 'suv') { cabL = L * 0.62; cabShift = 0.08 * L; topW = 0.88; topL = 0.82; }
      if (kind === 'sport') { bodyH = H * 0.5; cabH = H - bodyH - clearance; cabL = L * 0.42; cabShift = 0.07 * L; topW = 0.78; topL = 0.6; }
      const body = new THREE.Mesh(taperedBox(W, bodyH, L, 0.97, 0.94, 0), paint);
      body.position.y = clearance + bodyH / 2; g.add(body);
      const cab = new THREE.Mesh(taperedBox(W * 0.9, cabH, cabL, topW, topL, 0), mats.glass);
      cab.position.set(0, clearance + bodyH + cabH / 2, cabShift); g.add(cab);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9 * topW * 0.98, 0.06, cabL * topL * 0.98), paint);
      roof.position.set(0, clearance + bodyH + cabH, cabShift); g.add(roof);
      // pillars feel: thin paint strip on cab side
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.18, 0.12), mats.dark);
      bumperF.position.set(0, clearance + 0.12, -L / 2 + 0.02); g.add(bumperF);
      const bumperR = bumperF.clone(); bumperR.position.z = L / 2 - 0.02; g.add(bumperR);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.4, 0.14, 0.04), mats.dark);
      grille.position.set(0, clearance + bodyH * 0.55, -L / 2 - 0.005); g.add(grille);
    }
    // lights
    const headGeo = new THREE.BoxGeometry(W * 0.22, 0.12, 0.05);
    const yl = kind === 'truck' ? clearance + 0.55 : clearance + (kind === 'kei' ? 0.42 : 0.38);
    [-1, 1].forEach(function (sx) {
      const hl = new THREE.Mesh(headGeo, mats.head); hl.position.set(sx * W * 0.33, yl, -L / 2 - 0.02); g.add(hl);
    });
    // 尾灯・制動灯：消灯時は暗い赤、ブレーキ中だけ鮮やかな赤に光る（トーンマッピングを外して橙色に転ばないようにする）
    const tailMat = new THREE.MeshStandardMaterial({ color: TAIL_OFF, emissive: 0xff0000, emissiveIntensity: 0.05, roughness: 0.4 });
    tailMat.toneMapped = false;
    parts.tail = tailMat;
    [-1, 1].forEach(function (sx) {
      const tl = new THREE.Mesh(headGeo, tailMat); tl.position.set(sx * W * 0.36, yl + 0.08, L / 2 + 0.02); g.add(tl);
    });
    // ハイマウントストップランプ（ブレーキ中だけ点灯）
    const stopMat = new THREE.MeshBasicMaterial({ color: STOP_OFF }); stopMat.toneMapped = false;
    const stop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.34, 0.07, 0.06), stopMat);
    stop.position.set(0, yl + (kind === 'truck' ? 0.55 : 0.3), L / 2 + 0.025);
    g.add(stop);
    parts.stop = stopMat;
    const blinkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xffa020, emissiveIntensity: 0 });
    parts.blink = blinkMat;
    const bg = new THREE.BoxGeometry(0.12, 0.08, 0.06);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (p) {
      const b = new THREE.Mesh(bg, blinkMat); b.position.set(p[0] * W * 0.47, yl, p[1] * (L / 2 + 0.01)); b.userData.side = p[0]; g.add(b);
    });
    // wheels
    const wg = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 14); wg.rotateZ(Math.PI / 2);
    const rg = new THREE.CylinderGeometry(wheelR * 0.6, wheelR * 0.6, 0.25, 10); rg.rotateZ(Math.PI / 2);
    const wz = kind === 'truck' ? [-L / 2 + 1.1, L / 2 - 1.3, L / 2 - 2.4] : [-L / 2 + L * 0.19, L / 2 - L * 0.19];
    parts.wheels = [];
    wz.forEach(function (z) {
      [-1, 1].forEach(function (sx) {
        const w = new THREE.Mesh(wg, mats.tire); w.position.set(sx * (W / 2 - 0.12), wheelR, z); g.add(w);
        const rim = new THREE.Mesh(rg, mats.rim); rim.position.copy(w.position); g.add(rim);
        parts.wheels.push(w, rim);
      });
    });
    if (opts.shadow) g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
    if (mats.beam && !opts.noBeam) {
      const beam = new THREE.Mesh(sharedBeamGeo(), mats.beam);
      beam.position.set(0, 0.05, -L / 2 + 0.3); beam.userData.noMerge = true; beam.userData.sharedGeo = true; beam.renderOrder = 2; g.add(beam);
    }
    // simple blob shadow for all cars (cheap)
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.15, L * 1.08), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; blob.userData.noMerge = true; g.add(blob);
    g.userData.parts = parts;
    if (opts.merge) mergeByMaterial(g);
    g.traverse(function (o) { if (o.isMesh && (o.material === paint || o.material === tailMat || o.material === stopMat || o.material === blinkMat || o.material === blob.material)) o.userData.ownMat = true; });
    return g;
  }

  Renderer.prototype.setPlayerCar = function (car, colorHex) {
    while (this.player.children.length) {
      const c = this.player.children.pop();
      c.traverse(function (o) { if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    }
    const kind = car.id === 'sport' ? 'sport' : (car.id === 'compact' ? 'kei' : 'sedan');
    const m = buildCar({ len: car.dims.len, wid: car.dims.wid, hgt: car.dims.hgt, kind: kind }, colorHex, this.mats, { shadow: true });
    if (car.id === 'sport') {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(car.dims.wid * 0.9, 0.06, 0.32), m.userData.parts.paint);
      spoiler.position.set(0, 1.05, car.dims.len / 2 - 0.2); m.add(spoiler);
      [-0.5, 0.5].forEach(function (x) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), this.mats.dark); p.position.set(x, 0.95, car.dims.len / 2 - 0.2); m.add(p); }, this);
    }
    this.playerMesh = m;
    this.player.add(m);
  };

  Renderer.prototype._ensureNpcs = function (npcs) {
    while (this.npcMeshes.length < npcs.length) this.npcMeshes.push(null);
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let m = this.npcMeshes[i];
      const sig = n.kind + n.color + n.len;
      if (!m || m.userData.sig !== sig) {
        if (m) { this.scene.remove(m); m.traverse(function (o) { if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); if (o.userData.ownMat && o.material) o.material.dispose(); }); }
        const cargo = [0xe6e8ea, 0x2e6fae, 0xd9d2c0, 0x3a7a4a][i % 4];
        m = buildCar({ len: n.len, wid: n.wid, hgt: n.hgt, kind: n.kind }, n.color, this.mats, { cargo: cargo, shadow: false, merge: true });
        m.userData.sig = sig;
        this.npcMeshes[i] = m;
        this.scene.add(m);
      }
    }
  };

  // ------------------------------------------------------------ chunks
  Renderer.prototype.clearChunks = function () {
    const self = this;
    this.chunks.forEach(function (c) { self._disposeChunk(c); });
    this.chunks.clear();
  };
  Renderer.prototype._disposeChunk = function (c) {
    this.world.remove(c);
    const anims = this.anims;
    c.traverse(function (o) {
      if (o.userData.anim) anims.delete(o);
      if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose();
      if (o.material && o.userData.ownMat) o.material.dispose();
      if (o.isInstancedMesh && o.dispose) o.dispose();
    });
  };

  Renderer.prototype._updateChunks = function (s) {
    const Q = QUALITY[this.quality];
    const first = Math.floor((s - 120 * Q.behind) / CHUNK), last = Math.floor((s + Q.far + 120) / CHUNK);
    const self = this;
    this.chunks.forEach(function (c, k) { if (k < first - 1 || k > last + 1) { self._disposeChunk(c); self.chunks.delete(k); } });
    let built = 0;
    for (let k = first; k <= last; k++) {
      if (!this.chunks.has(k)) {
        if (built >= (this._warm ? 30 : 2)) break;
        const c = this._buildChunk(k);
        this.chunks.set(k, c); this.world.add(c);
        built++;
      }
    }
    this._warm = false;
  };
  Renderer.prototype.warm = function (s) { this._warm = true; this._updateChunks(s); };

  // ribbon builder
  function Ribbon() { this.pos = []; this.uv = []; this.col = []; this.idx = []; this.n = 0; }
  Ribbon.prototype.quad = function (a, b, c, d, uva, uvb, uvc, uvd, ca, cb, cc, cd) {
    const i = this.n;
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    if (uva) this.uv.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1], uvd[0], uvd[1]);
    if (ca) this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2], cd[0], cd[1], cd[2]);
    this.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
    this.n += 4;
  };
  Ribbon.prototype.mesh = function (mat) {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  };

  // ---- 地形（0.6.4）：景観の種類ごとの地面の高さ。道路の高さからの相対値。
  const G_LATS = [0, 0.6, 3.2, 6, 18, 40, 80, 140, 230];
  const SIDEWALK = { city: 1, strip: 1, industrial: 1, suburb: 1, town: 1, onsen: 1, kanetown: 1 };   // 歩道のあるまちなか
  const GUARD = { hill: 1, forest: 1, grapehill: 1, lake: 1, riverside: 1, valley: 1, sea: 1 };          // ガードレールを付ける沿道
  const LAND_KEY = { city: 'city', strip: 'city', industrial: 'city', suburb: 'town', town: 'town', onsen: 'town', kanetown: 'town',
    rice: 'rice', soba: 'rice', field: 'orchard', cherry: 'orchard', orchard: 'orchard', grape: 'orchard', grapehill: 'hill',
    hill: 'hill', forest: 'forest', lake: 'town', riverside: 'town', mountain: 'forest', valley: 'forest', sea: 'sand', wind: 'rice' };
  // 山の斜面は、この距離（路肩から）より奥を樹冠の質感で描く（landscape.js）
  const CANOPY_FROM = { mountain: 40, valley: 18, forest: 40, hill: 80 };
  // 月山道路の山側の切土：200 m ごとに コンクリートの法枠／モルタル吹付け／草やぶ（低木の生えたのり面）
  function slopeKind(s, side) {
    const h = hash(Math.floor(s / 200) * 7.3 + side * 1.7 + 0.31);
    return h < 0.38 ? 'lattice' : (h < 0.58 ? 'shot' : 'scrub');
  }
  const WATER_Y = { lake: -0.95, riverside: -1.7, sea: -2.1 };      // 水面の高さ
  const WATER_FROM = { lake: 18, riverside: 18, sea: 15 };
  const RIVER_BED = -4.3, RIVER_WATER = -3.3;            // 橋の下：川底と水面（橋の中央の路面から）
  function typeNodeY(type, side, o, s) {
    if (o < 0.5) return 0.02;
    if (o < 3.3) return SIDEWALK[type] ? 0.1 : -0.12;      // 歩道は縁石の分だけ高い
    if (o < 7 && type === 'city' && R13.city && R13.city.core(s)) return 0.1;   // 七日町・官庁街の広い歩道
    if (o < 7) return -0.12;
    if (type === 'lake') return o < 18.5 ? -0.5 : (o > 200 ? 5 : -1.6);
    if (type === 'riverside') return o < 18.5 ? -0.4 : (o < 41 ? -2.2 : (o > 200 ? 16 : -3.0));
    // R112：山側の斜面（切土）、谷側（月山道路）、日本海の海岸
    if (type === 'mountain' && side > 0 && s < 11850 && o >= 7) { const q = Math.max(0, Math.min(1, (s - 11220) / 560)), r = q * q * (3 - 2 * q); return typeNodeY('mountain0', side, o, s) * r - 0.12 * (1 - r); }      // 大江：山がなだらかに始まる
    if (type === 'mountain' || type === 'mountain0') return o < 40 ? -0.12 + (o - 7) * 0.55 : 18 + (o - 40) * 0.24 * (0.8 + 0.2 * Math.sin(s / 240 + side));
    if (type === 'valley') { const w = side < 0 ? RT.valleyHead(s) : 0; if (w > 0 && o >= 7) return typeNodeY('valley0', side, o, s) * (1 - w) + typeNodeY('mountain', side, o, s) * w; type = 'valley0'; }      // 谷の行き止まり：トンネルの山へなだらかに上がる
    if (type === 'valley0') return o < 18 ? -0.12 - (o - 7) * 0.5 : (o < 40 ? -5.6 - (o - 18) * 0.75 : (o < 140 ? -22 - (o - 40) * 0.26 : -48 + (o - 140) * 0.18));
    if (type === 'sea') return o < 18 ? -0.5 - (o - 7) * 0.12 : (o < 40 ? -1.9 - (o - 18) * 0.06 : -3.2);
    if (type === 'grapehill') return -0.15 + Math.max(0, o - 12) * 0.2 * (0.75 + 0.25 * Math.sin(s / 260 + side));
    if (type === 'hill' || type === 'forest') return -0.15 + Math.max(0, o - 60) * 0.16 * (0.6 + 0.4 * Math.sin(s / 300 + side));
    return -0.15 + Math.max(0, o - 140) * 0.06 * (0.6 + 0.4 * Math.sin(s / 300 + side));   // 平地は140 mまで平ら
  }
  function typeY(type, side, o, s) {
    if (o <= 0) return 0.02;
    for (let i = 0; i < G_LATS.length - 1; i++) {
      if (o <= G_LATS[i + 1]) {
        const a = G_LATS[i], b = G_LATS[i + 1], ya = typeNodeY(type, side, a, s), yb = typeNodeY(type, side, b, s);
        return ya + (yb - ya) * (o - a) / (b - a);
      }
    }
    return typeNodeY(type, side, 230, s);
  }
  const _bl = {};
  function clampS(s) { return Math.max(0, Math.min(RT.TOTAL - 1, s)); }
  // 景観の切替をなめらかにつないだ地面の高さ。node=true は地面メッシュの頂点用。
  function terrainY(side, o, s, node) {
    RT.landBlend(clampS(s), side, _bl);
    const f = node ? typeNodeY : typeY;
    let y = f(_bl.a, side, o, s);
    if (_bl.t > 0 && _bl.b !== _bl.a) y += (f(_bl.b, side, o, s) - y) * _bl.t;
    return s < 33600 ? y : y + bluff(side, o, s);
  }
  // ゴールの高台（十六羅漢岩の駐車場）と、下の海沿いの道・上っていく道の間：境目で地面の高さをそろえ、草の斜面でつなぐ
  const BLUFF = {}, CAP = 44, sm3 = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function bluffEdge(B, s, y0) {                                             // 境目の点 B での高さ（どちらの道から見ても同じになるように決める）
    let best = null; const p = {}, E = RT.pointAt(RT.ROAD_END, 0, {});
    for (let q = 33560; q <= RT.ROAD_END; q += 3) { if (Math.abs(q - s) < 30) continue; RT.pointAt(q, 0, p); const d = Math.hypot(p.x - B.x, p.z - B.z); if (!best || d < best.d) best = { d: d, y: p.y, s: q }; }
    if (!best) return null; const hi = Math.max(y0, best.y), lo = Math.min(y0, best.y), hs = y0 >= best.y ? s : best.s; let w = hs > RT.TOTAL - 44 ? 0.95 : 0.55;
    if (hs > RT.ROAD_END - 4) w *= 1 - sm3(((B.x - E.x) * Math.sin(E.h) - (B.z - E.z) * Math.cos(E.h)) / (CAP - 3)); return { y: lo + (hi - lo) * w, d: best.d, up: y0 >= best.y && hs > RT.TOTAL - 44, lo: lo };
  }
  function bluff(side, o, s) {
    const n = Math.round(s / 2), k = side * n; let q = BLUFF[k];
    if (q === undefined) {
      const c = clampS(n * 2), e = RT.edgeW(c, side) + RT.SHOULDER, f = RT.freeLat(Math.min(RT.ROAD_END, n * 2), side) - e; q = null;
      if (f < 228 && f > 1.5) { const B = RT.pointAt(n * 2, side * (e + f), {}), r = bluffEdge(B, n * 2, B.y); if (r && r.d < e + f + 16) q = { a: r.up ? f * 0.86 : Math.min(5, f * 0.3), f: f, d: r.y - B.y }; }
      BLUFF[k] = q;
    }
    return !q || o <= q.a ? 0 : q.d * sm3((o - q.a) / (q.f - q.a));
  }

  const LAND_COL = {
    city: [0.55, 0.55, 0.52], town: [0.52, 0.53, 0.34], orchard: [0.49, 0.52, 0.29], hill: [0.48, 0.47, 0.29],
    rice: [0.62, 0.56, 0.34], forest: [0.43, 0.41, 0.26], sand: [0.72, 0.68, 0.56]
  };
  // 四季の見た目（0.6.3）
  const SEASON_LOOK = {
    spring: { land: { city: [0.55, 0.56, 0.52], town: [0.48, 0.58, 0.36], orchard: [0.46, 0.58, 0.33], hill: [0.41, 0.53, 0.32], rice: [0.49, 0.55, 0.43], forest: [0.37, 0.48, 0.3], sand: [0.74, 0.7, 0.58] },
      snowline: 250, cedar: 0x6f9a68, far: 0x7f9a58, paddy: [0x86a9b4, 0x7fa3a6, 0x93b3b2], tree: [0x7cb648, 0x8cc152, 0x6aa83e],
      blossom: [0xf6c3d5, 0xf9d4e2, 0xf1b0c8], fruit: false, forestTree: [0x8cc152, 0x9ccc65, 0xf3c6d6] },
    summer: { land: { city: [0.52, 0.54, 0.5], town: [0.38, 0.5, 0.27], orchard: [0.35, 0.49, 0.24], hill: [0.31, 0.44, 0.23], rice: [0.36, 0.53, 0.25], forest: [0.27, 0.4, 0.21], sand: [0.76, 0.71, 0.56] },
      snowline: 520, cedar: 0x5f8a56, far: 0x557a3a, paddy: [0x6d9446, 0x7a9d50, 0x64873c], tree: [0x3f7a2c, 0x4a8a32, 0x386e28],
      fruit: true, forestTree: [0x3f7a2c, 0x2f6a24, 0x4a8a32] },
    autumn: { land: LAND_COL, snowline: 380, cedar: 0x64855a, far: 0x7d7f4c, paddy: null, tree: [0x8f8a34, 0xa8762c, 0x72803a, 0xb0622c, 0x5f7a38], fruit: true, forestTree: [0xb8862e, 0xb0552a, 0x7f8436, 0xc49a38, 0x9c4428, 0x5c7a3a] },
    winter: { land: { city: [0.82, 0.84, 0.86], town: [0.9, 0.92, 0.95], orchard: [0.92, 0.94, 0.96], hill: [0.9, 0.92, 0.95], rice: [0.94, 0.95, 0.97], forest: [0.88, 0.9, 0.93], sand: [0.8, 0.8, 0.78] },
      snowline: -100, cedar: 0x86a090, far: 0xe6ebf0, paddy: [0xf2f5f8, 0xeef2f6, 0xe8eef3], tree: [0xe9eef1, 0xdfe6ea, 0xd5dde2],
      fruit: false, forestTree: [0xe2e8ec, 0xd8e0e5, 0xeef2f4], roofSnow: true, bare: true }
  };

  Renderer.prototype._buildChunk = function (k) {
    const group = new THREE.Group();
    const s0 = k * CHUNK, s1 = s0 + CHUNK;
    if (s1 < -1900 || s0 > RT.ROAD_END + 4) return group;          // ゴールの駐車場の先には道路を作らない
    const rand = rng(k * 7919 + 17);
    const STEP = 4;
    const road = new Ribbon(), ground = new Ribbon();
    const wht = new Ribbon(), yel = new Ribbon(), grn = new Ribbon();
    const P = RT.pointAt;
    const A = {}, B = {}, C = {}, D = {};
    const midRegion = RT.regionAt(Math.max(0, Math.min(RT.TOTAL - 1, s0 + 50)));
    const sunset = this.sceneryId === 'sunset';
    const look = SEASON_LOOK[this.season] || SEASON_LOOK.autumn;
    const winter = this.season === 'winter';
    function tunnelMound(s) {
      for (const t of RT.TUNNELS) {
        if (s > t.start - 60 && s < t.end + 60) return Math.min(1, (s - (t.start - 60)) / 60, ((t.end + 60) - s) / 60);
      }
      return 0;
    }

    function leftEdge(s) { return -(RT.halfWidth(s) + RT.SHOULDER + R13.sim.serviceDepth(s) * 4.8); }
    function rightEdge(s) { return RT.halfWidthR(s) + RT.SHOULDER; }
    // 道路どうしが近い場所では、地面をその道路のボロノイ領域の中だけに広げる
    const freeL = function (s, side, e) {
      const cc = R13.city && R13.city.freeClip ? R13.city.freeClip(s, side) : null;    // 文翔館前の交差点（city.js が路面を描く）
      if (cc != null) return cc;
      const f = RT.freeLat(clampS(s), side); return f > 1e8 ? 1e9 : Math.max(0.6, f - Math.abs(e));
    };

    // --- road surface & ground
    const water = new Ribbon(), rail = new Ribbon(), guard = new Ribbon();
    const LS = R13.landscape ? R13.landscape.seasonMats(this.season) : null;      // 樹冠・法枠・吹付けの材質（季節ごと）
    const kerbR = new Ribbon(), KRB = this.mats.kerb;
    const canR = new Ribbon(), latR = new Ribbon(), shotR = new Ribbon(), scrubR = new Ribbon(), foam = new Ribbon(), walkR = new Ribbon();
    const PAV = this.mats.paver, URB = this.mats.urbanGround;     // 歩道のタイル・まちなかの舗装（city.js）
    const urbR = new Ribbon();
    const X = R13.crossroads && R13.crossroads.build ? R13.crossroads : null;      // 交差点と脇道
    const guardBlocked = function (s, side) {
      for (const t of RT.TUNNELS) if (s > t.start - 8 && s < t.end + 8) return true;
      for (const sg of RT.SIGNALS) if (s > sg.s - 14 && s < sg.s + 36) return true;
      for (const t of RT.TURNS) if (s > t.start - 16 && s < t.end + 16) return true;
      if (X && X.near(s + 2, side, 5)) return true;
      if (s > RT.TOTAL - 4) return true;
      if (side < 0) { if (R13.sim.serviceDepth(s) > 0 || R13.sim.serviceDepth(s + 6) > 0) return true; for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 150) return true; }
      return false;
    };
    // その場所にガードレールがあるか（雪の壁は、ガードレールの外側に寄せる）
    const guardOn = function (s, side) { const c = Math.max(0, Math.min(RT.TOTAL - 1, s)), l = RT.landAt(c, side); return (GUARD[l] || (!SIDEWALK[l] && Math.abs(RT.curvature(c)) > 0.0018)) && !guardBlocked(s, side) && !(s >= 11300 && s < 20100); };
    const roadY = function (s) { return RT.pointAt(s, 0).y; };
    const riverLevel = function (s, rel) { const rv = RT.inRiver(s); return rv ? roadY(rv.s) + rel - roadY(s) : 0; };
    // 路肩の外の高さ（o：道路の端からの距離）・地面の色・歩道の色。交差点（crossroads-view.js）も同じものを使う
    const mkH = function (side) {
      return function (o, s) {
        let y = terrainY(side, o, s, true);
        const rf = RT.riverAt(s), tm = tunnelMound(s);                         // トンネルの山
        if (tm > 0 && o >= 5.9) y = Math.max(y, tm * (9.5 + (o - 6) * 0.55));   // 山はトンネル壁の外側から立ち上げる
        if (rf > 0 && o >= 0.5) y += (riverLevel(s, RIVER_BED) - y) * rf;       // 川：橋の下へ落とす
        return y;
      };
    };
    const mkCol = function (side, land) {
      const base = look.land[LAND_KEY[land] || 'town'] || look.land.town, walk = !!SIDEWALK[land];
      const paved = land === 'strip' || land === 'industrial' || land === 'city', wet = land === 'lake' || land === 'riverside' || land === 'sea';
      return function (o, s) {
        const n = (winter ? 0.95 : 0.88) + (winter ? 0.06 : 0.24) * hash(Math.floor(s / 40) * 13 + Math.floor(o / 30) * 7 + side);
        let c = [base[0] * n, base[1] * n, base[2] * n];
        if (paved && o >= 0.5 && (o < 41 || (land === 'city' && R13.city && R13.city.core(s)))) c = winter ? [0.84 * n, 0.86 * n, 0.89 * n] : [0.46 * n, 0.47 * n, 0.47 * n];   // 駐車場・構内の舗装
        if (o >= 0.5 && o < 3.3) {
          if (walk) c = winter ? [0.9, 0.91, 0.93] : [0.7 * n, 0.7 * n, 0.67 * n];                     // 歩道
          else if (!winter && !wet) c = [c[0] * 0.86, c[1] * 0.9, c[2] * 0.8];                        // 路肩の草
        }
        if (wet && o >= 17 && o < 200) c = winter ? [0.7, 0.74, 0.78] : [0.36 * n, 0.4 * n, 0.33 * n];                    // 岸・湖底
        if (RT.riverAt(s) > 0.5 && o >= 0.5) c = winter ? [0.82, 0.85, 0.88] : [0.5 * n, 0.5 * n, 0.45 * n];              // 河原
        if (o < 0.5) c = winter ? [0.8, 0.82, 0.85] : [0.55, 0.55, 0.5];          // curb/gravel
        if (sunset) c = [c[0] * 1.05, c[1] * 0.9, c[2] * 0.8];
        return [lin(c[0]), lin(c[1]), lin(c[2])];
      };
    };
    const mkPav = function (side) {
      return function (o, s) {
        const n = (winter ? 1.0 : 0.86) + 0.12 * hash(Math.floor(s / 24) * 5 + Math.floor(o / 3) * 3 + side);
        let c = [n, n, n * 0.98]; if (sunset) c = [n * 1.05, n * 0.9, n * 0.8];
        return [lin(c[0]), lin(c[1]), lin(c[2])];
      };
    };
    const hOf = { '-1': mkH(-1), '1': mkH(1) }, pavOf = { '-1': mkPav(-1), '1': mkPav(1) }, colMemo = {};
    const colOf = function (side, land) { const k = side + land; return colMemo[k] || (colMemo[k] = mkCol(side, land)); };
    for (let s = s0; s < s1; s += STEP) {
      const sa = s, sb = s + STEP;
      if (sa >= RT.ROAD_END) break;
      const la = leftEdge(sa), lb = leftEdge(sb), ra = rightEdge(sa), rb = rightEdge(sb);
      P(sa, la, A); P(sb, lb, B); P(sb, rb, C); P(sa, ra, D);
      road.quad(A, B, C, D, [la / 4, sa / 8], [lb / 4, sb / 8], [rb / 4, sb / 8], [ra / 4, sa / 8]);
      const rfa = RT.riverAt(sa), rfb = RT.riverAt(sb);
      // ground both sides
      [-1, 1].forEach(function (side) {
        const ea = side < 0 ? la : ra, eb = side < 0 ? lb : rb;
        const landA = RT.landAt(clampS(sa), side);
        const paved = landA === 'strip' || landA === 'industrial' || landA === 'city';
        const walk = !!SIDEWALK[landA];
        const wet = landA === 'lake' || landA === 'riverside' || landA === 'sea';
        const h = hOf[side], col = colOf(side, landA);
        const lat = function (e, o) { return e + side * o; };
        const uvs = function (o, s) { return [o / 6, s / 6]; };
        const uvC = function (o, s) { return [o / 40, s / 40]; };
        // 樹冠・のり面は質感の色をそのまま使う（頂点色は明るさのむらだけ）
        // k：質感の色を地面の草地と同じくらいの明るさ（反射率）にそろえる係数
        const colK = function (k) {
          return function (o, s) {
            const n = 0.84 + 0.22 * hash(Math.floor(s / 40) * 13 + Math.floor(o / 30) * 7 + side * 3.3);
            let c = [n, n, n];
            if (sunset) c = [n * 1.05, n * 0.9, n * 0.8];
            return [lin(c[0]) * k, lin(c[1]) * k, lin(c[2]) * k];
          };
        };
        const deepG = sa >= 11300 && sa < 20100 && !winter;      // 月山道路：森の下草は濃く
        const colCan = colK(winter ? 0.85 : (deepG ? 0.33 : 0.6)), colScr = colK(winter ? 0.85 : (deepG ? 0.26 : 0.55)), colLat = colK(deepG ? 0.56 : 0.78), colShot = colK(deepG ? 0.66 : 0.8);
        const vHead = side < 0 && landA === 'valley' && RT.valleyHead(sa) > 0.12;          // 谷が山へ変わる所の左の斜面は、山側と同じ下草の絵に
        const cFrom = (LS && rfa < 0.3 && rfb < 0.3) ? (vHead ? 40 : CANOPY_FROM[landA]) : undefined;
        const flat = X ? X.apron(sa, side) : null;                // 右左折の交差点の外側：道が続いているので、縁石や歩道を置かない
        const walkTo = (PAV && walk && !flat && rfa < 0.3 && rfb < 0.3) ? ((landA === 'city' && R13.city && R13.city.core(sa)) ? 6 : 3.2) : 0;
        const colPav = pavOf[side];
        // 切土ののり面の種類。トンネルの坑口の上の山は草やぶ（季節の色）にする
        const onMound = tunnelMound(sa) > 0 || tunnelMound(sb) > 0;
        const sk = (LS && rfa < 0.3 && rfb < 0.3) ? (onMound ? 'scrub' : (landA === 'mountain' ? slopeKind(sa, side) : null)) : null;
        const fa = freeL(sa, side, ea), fb = freeL(sb, side, eb), cut = X ? X.band(sa, side) : null;      // 脇道の所は 80 m まであけておく
        for (let i = 0; i < G_LATS.length - 1; i++) {
          if (cut && G_LATS[i + 1] <= X.REACH) continue;
          const o0a = Math.min(G_LATS[i], fa), o1a = Math.min(G_LATS[i + 1], fa), o0b = Math.min(G_LATS[i], fb), o1b = Math.min(G_LATS[i + 1], fb);
          if (o1a - o0a < 0.01 && o1b - o0b < 0.01) continue;
          const o0 = G_LATS[i], o1 = G_LATS[i + 1];
          let rbn = ground, cf = col, uf = uvs, ub = 0;          // ub>0：のり面の質感。斜面に沿った長さで UV を取る（急な壁でも伸びない）
          if (KRB && i === 0 && !flat && rfa < 0.3 && rfb < 0.3) { rbn = kerbR; cf = colPav; uf = function (o, s) { return [o / 0.6, s / 1.2]; }; }        // 縁石・側溝のふた
          else if (walkTo && o0 >= 0.6 && o1 <= walkTo) { rbn = walkR; cf = colPav; uf = function (o, s) { return [o / 2.4, s / 2.4]; }; }
          else if (URB && walkTo === 6 && o0 >= 6) { rbn = urbR; cf = colPav; uf = function (o, s) { return [o / 12, s / 12]; }; }   // 中心市街地の街区（建物の足もと）
          else if (URB && !winter && walkTo === 3.2 && o0 >= 3.2 && o1 <= (landA === 'town' ? 18 : 40) && (landA === 'town' || paved)) {     // 店の前・駐車場のまわり
            const k = landA === 'town' ? 0.92 : 0.62; rbn = urbR; cf = winter ? colPav : function (o, s) { const q = colPav(o, s); return [q[0] * k, q[1] * k, q[2] * k]; }; uf = function (o, s) { return [o / 12, s / 12]; };
          }
          else if (cFrom != null && o0 >= cFrom) { rbn = canR; cf = colCan; uf = uvC; }
          else if (sk && onMound && o0 >= 3.2 && o1 <= 6) { rbn = shotR; cf = colShot; ub = 9; }                // 坑口わきの擁壁
          else if (sk && o0 >= 6 && o1 <= 40) { rbn = sk === 'lattice' ? latR : (sk === 'shot' ? shotR : scrubR); cf = sk === 'lattice' ? colLat : (sk === 'shot' ? colShot : colScr); ub = sk === 'lattice' ? 4 : 9; }
          else if (LS && landA === 'valley' && rfa < 0.3 && rfb < 0.3 && o0 >= 6 && o1 <= (vHead ? 40 : 18)) { rbn = scrubR; cf = colScr; ub = 9; }   // 谷側の盛土：草やぶ
          const kin = rbn === kerbR ? 0.05 : 0;                    // 縁石の内側は、路面の下へ少し差し込む（すき間から下の草が見えないように）
          let hA = kin ? -0.012 : h(o0a, sa), hB = kin ? -0.012 : h(o0b, sb), hC = h(o1b, sb), hD = h(o1a, sa);
          if (flat && o0 < 18) { const lo = function (y, o) { return o > 18 ? y : Math.min(y, o < 0.01 ? -0.03 : -0.11); }; hA = lo(hA, o0a); hB = lo(hB, o0b); hC = lo(hC, o1b); hD = lo(hD, o1a); }
          P(sa, lat(ea, o0a - kin), A); A.y += hA; P(sb, lat(eb, o0b - kin), B); B.y += hB;
          P(sb, lat(eb, o1b), C); C.y += hC; P(sa, lat(ea, o1a), D); D.y += hD;
          const uA = ub ? [(o0 + Math.abs(hA)) / ub, sa / ub] : uf(o0, sa), uB = ub ? [(o0 + Math.abs(hB)) / ub, sb / ub] : uf(o0, sb);
          const uC = ub ? [(o1 + Math.abs(hC)) / ub, sb / ub] : uf(o1, sb), uD = ub ? [(o1 + Math.abs(hD)) / ub, sa / ub] : uf(o1, sa);
          if (side < 0) rbn.quad(D, C, B, A, uD, uC, uB, uA, cf(o1, sa), cf(o1, sb), cf(o0, sb), cf(o0, sa));
          else rbn.quad(A, B, C, D, uA, uB, uC, uD, cf(o0, sa), cf(o0, sb), cf(o1, sb), cf(o1, sa));
        }
        // ほかの道路との境目：高さがちがうと、向こうの低い道から見て地面に穴があく。境目から下へ土手の面をおろす
        if (landA !== 'city' && fa < 229 && fb < 229 && fa > 0.7 && fb > 0.7) {
          const ya = h(fa, sa), yb = h(fb, sb); P(sa, lat(ea, fa), A); P(sb, lat(eb, fb), B); P(sb, lat(eb, fb + 0.8), C); P(sa, lat(ea, fa + 0.8), D); C.y += yb - 7; D.y += ya - 7; A.y += ya; B.y += yb;
          const ca = col(fa, sa), cb = col(fb, sb), dk = function (q) { return [q[0] * 0.72, q[1] * 0.72, q[2] * 0.72]; };
          if (side > 0) ground.quad(A, B, C, D, [0, sa / 6], [0, sb / 6], [1.2, sb / 6], [1.2, sa / 6], ca, cb, dk(cb), dk(ca)); else ground.quad(D, C, B, A, [1.2, sa / 6], [1.2, sb / 6], [0, sb / 6], [0, sa / 6], dk(ca), dk(cb), cb, ca);
        }
        // 水面：湖・川沿い（道路の高さに沿わせる）と、橋の下の川（水平）
        const wq = function (oIn, oOut, ya, yb) {
          P(sa, lat(ea, oIn), A); A.y += ya; P(sb, lat(eb, oIn), B); B.y += yb;
          P(sb, lat(eb, oOut), C); C.y += yb; P(sa, lat(ea, oOut), D); D.y += ya;
          const u0 = side * oIn / 18, u1 = side * oOut / 18, v0 = sa / 18, v1 = sb / 18;
          if (side < 0) water.quad(D, C, B, A, [u1, v0], [u1, v1], [u0, v1], [u0, v0]); else water.quad(A, B, C, D, [u0, v0], [u0, v1], [u1, v1], [u1, v0]);
        };
        // ガードレール：山あい・水辺・カーブの外側（交差点・道の駅・トンネル・橋を除く）
        if ((GUARD[landA] || (!walk && Math.abs(RT.curvature(clampS(sa))) > 0.0018)) && rfa === 0 && rfb === 0 && sa >= 0 && sb <= RT.TOTAL - 34 && !guardBlocked(sa, side) && !(sa >= 11300 && sa < 20100)) {      // 月山道路は茶色のガードパイプ（gassan.js）
          const gl = function (e) { return e + side * 0.28; };
          P(sa, gl(ea), A); A.y += 0.5; P(sb, gl(eb), B); B.y += 0.5; P(sb, gl(eb), C); C.y += 0.82; P(sa, gl(ea), D); D.y += 0.82;
          guard.quad(A, B, C, D);
          const gp = function (e) { return e + side * 0.34; };
          P(sa, gp(ea), A); A.y += 0.0; P(sa + 0.14, gp(ea), B); B.y += 0.0; P(sa + 0.14, gp(ea), C); C.y += 0.82; P(sa, gp(ea), D); D.y += 0.82;
          guard.quad(A, B, C, D);
        }
        if (wet && fa > 200 && fb > 200) wq(WATER_FROM[landA], 228, WATER_Y[landA], WATER_Y[landA]);
        if (landA === 'sea' && fa > 200 && fb > 200 && RT.landAt(clampS(sb), side) === 'sea') {   // 波打ちぎわの白い泡
          const fy = WATER_Y.sea + 0.04;
          P(sa, lat(ea, 20.6), A); A.y += fy; P(sb, lat(eb, 20.6), B); B.y += fy; P(sb, lat(eb, 25.4), C); C.y += fy; P(sa, lat(ea, 25.4), D); D.y += fy;
          if (side < 0) foam.quad(D, C, B, A, [1, sa / 20], [1, sb / 20], [0, sb / 20], [0, sa / 20]); else foam.quad(A, B, C, D, [0, sa / 20], [0, sb / 20], [1, sb / 20], [1, sa / 20]);
        }
        if (rfa > 0 || rfb > 0) {
          const rw = RT.inRiver(sa) || RT.inRiver(sb), wl = function (s) { return rw ? roadY(rw.s) + RIVER_WATER - roadY(s) : -9; }; wq(0.55, 229, wl(sa), wl(sb));      // 水面は水平に。岸の先まで同じ高さ
          // 高欄（橋の欄干）
          if (rfa > 0.5 && rfb > 0.5) {
            const rl = function (e) { return e - side * 0.25; };
            P(sa, rl(ea), A); A.y += 0.05; P(sb, rl(eb), B); B.y += 0.05; P(sb, rl(eb), C); C.y += 1.05; P(sa, rl(ea), D); D.y += 1.05;
            rail.quad(A, B, C, D, [sa / 2, 0], [sb / 2, 0], [sb / 2, 1], [sa / 2, 1]);
          }
        }
      });
    }
    // ゴールの駐車場の先：道の終わりから扇形に、下の道との境目まで下る草の斜面
    if (s0 <= RT.ROAD_END && s1 > RT.ROAD_END) {
      const E = RT.pointAt(RT.ROAD_END + 1.5, 0, {}), yE = E.y - 0.15, low = [], c = colOf(1, 'hill'), rows = []; for (let q = 33560; q < 33880; q += 3) low.push(RT.pointAt(q, 0, {}));
      for (let i = 0; i <= 20; i++) {
        const a = E.h + (i / 20 - 0.5) * Math.PI, dx = Math.sin(a), dz = -Math.cos(a); let m = 3; for (; m < 110; m += 0.5) { const x = E.x + dx * m, z = E.z + dz * m; if (low.some(function (q) { return Math.hypot(q.x - x, q.z - z) <= m; })) break; }
        const B = { x: E.x + dx * m, z: E.z + dz * m }, r = bluffEdge(B, RT.ROAD_END, yE), yb = r ? r.y - 0.12 : yE, row = []; for (let j = 0; j <= 6; j++) { const t = j / 6; row.push({ x: E.x + dx * m * t, y: yE + (yb - yE) * sm3((t - 0.12) / 0.88), z: E.z + dz * m * t, u: m * t, v: i }); } rows.push(row);
      }
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 6; j++) { const L = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], U = L.map(function (q) { return [q.x / 6, q.z / 6]; }), C2 = L.map(function (q) { return c(20, q.x + q.z); }); ground.quad(L[0], L[1], L[2], L[3], U[0], U[1], U[2], U[3], C2[0], C2[1], C2[2], C2[3]); }
    }
    const wm = water.mesh(this.mats.water); if (wm) group.add(wm);
    const rm = rail.mesh(this.mats.railOpen || this.mats.rail); if (rm) { rm.castShadow = true; group.add(rm); }
    const gdm = guard.mesh(this.mats.guard); if (gdm) group.add(gdm);

    // --- markings
    const lineAt = function (rb, latFn, sa, sb, w, y) {
      for (let s = sa; s < sb; s += 2) {
        const e = Math.min(sb, s + 2);
        const l0 = latFn(s), l1 = latFn(e);
        P(s, l0 - w / 2, A); P(e, l1 - w / 2, B); P(e, l1 + w / 2, C); P(s, l0 + w / 2, D);
        A.y += y; B.y += y; C.y += y; D.y += y;
        rb.quad(A, B, C, D);
      }
    };
    const Y = 0.015;
    // 区間 [a, b] から、信号の交差点（停止線から停止線まで）・右左折のカーブを除いた残り
    const gaps = [];
    RT.SIGNALS.forEach(function (sg) { if (!sg.turn) gaps.push([sg.s - 0.1, sg.s + 23.1]); });
    RT.TURNS.forEach(function (t) { gaps.push([t.start - 6, t.end + 4]); });
    const minus = function (L, list) {
      list.forEach(function (g) { const R = []; L.forEach(function (q) { if (g[1] <= q[0] || g[0] >= q[1]) { R.push(q); return; } if (g[0] - q[0] > 0.3) R.push([q[0], g[0]]); if (q[1] - g[1] > 0.3) R.push([g[1], q[1]]); }); L = R; });
      return L;
    };
    const near = gaps.filter(function (g) { return g[1] > s0 && g[0] < s1; });
    // 外側線は、信号のない脇道の口でも切る（車が出入りする所は、短い破線）
    const mouths = { '-1': [], '1': [] };
    if (X) X.MINOR.forEach(function (x) { if (x.c > s0 - 20 && x.c < s1 + 20) mouths[x.side].push([x.c - x.w - x.R * 0.55, x.c + x.w + x.R * 0.55]); });
    const runs = function (rb, latFn, a, b, w, y, extra) { minus(extra ? minus([[a, b]], extra) : [[a, b]], near).forEach(function (q) { lineAt(rb, latFn, q[0], q[1], w, y); }); };
    [-1, 1].forEach(function (side) { mouths[side].forEach(function (m) { const c = (m[0] + m[1]) / 2, n = 4, len = (m[1] - m[0]) / (n * 2 + 1); for (let i = 0; i < n; i++) { const a = m[0] + (i * 2 + 1) * len; if (c >= s0 && c < s1) lineAt(wht, function (q) { return side < 0 ? -RT.halfWidth(q) : RT.halfWidthR(q); }, a, a + len, 0.15, Y); } }); });
    for (let s = s0; s < s1; s += 10) {
      // edge lines (solid)
      if (s >= RT.ROAD_END - 50) continue;                  // ゴールの駐車場は別に描く
      runs(wht, function (q) { return -RT.halfWidth(q); }, s, s + 10, 0.15, Y, mouths[-1]);
      runs(wht, function (q) { return RT.halfWidthR(q); }, s, s + 10, 0.15, Y, mouths[1]);
      // center line
      const cst = centerLineStyle(s + 5);
      if (cst === 'none') {
        // 一方通行：中央線はない（右側の外側線だけ）
      } else if (cst === 'yellow') {
        runs(yel, function () { return 0; }, s, s + 10, 0.2, Y);      // はみ出し禁止：オレンジの実線1本
      } else if (cst === 'wide') {
        // 1.0.4：片側2車線以上で規制のない区間は、白の二重の破線（線 8m・すき間 2m、各 18cm 幅、間隔 20cm）。
        //        車線境界線（細い1本・5m／5m）と遠くの車線からでも見分けやすくする。白の実線ははみ出し禁止と受け取られるため使わない
        runs(wht, function () { return -0.19; }, s + 1, s + 9, 0.18, Y);
        runs(wht, function () { return 0.19; }, s + 1, s + 9, 0.18, Y);
      } else {
        runs(wht, function () { return 0; }, s, s + 5, 0.15, Y);      // 片側1車線：白の破線
      }
      // lane lines (dashed)
      const nl = Math.ceil(RT.laneWidthCount(s + 5, 1) - 0.01), nr = Math.ceil(RT.laneWidthCount(s + 5, -1) - 0.01);
      for (let i = 1; i < Math.max(nl, nr); i++) {
        if (i < nl && i * RT.LANE_W < RT.halfWidth(s + 5) - 0.6) runs(wht, function () { return -i * RT.LANE_W; }, s, s + 5, 0.13, Y);
        if (i < nr && i * RT.LANE_W < RT.halfWidthR(s + 5) - 0.6) runs(wht, function () { return i * RT.LANE_W; }, s, s + 5, 0.13, Y);
      }
    }
    // signals: stop lines, crosswalks, cross street
    const self = this;
    RT.SIGNALS.forEach(function (sg) {
      if (sg.s + 25 < s0 || sg.s >= s1) return;
      if (sg.s >= s0 && sg.s < s1 && sg.turn) {
        // 右左折の交差点の信号（文翔館前）：停止線と横断歩道だけ。交差点そのものは右左折のカーブで描く
        const hw = RT.halfWidth(sg.s), hwR = RT.halfWidthR(sg.s);
        lineAt(wht, function () { return -hw / 2; }, sg.s - 0.45, sg.s, hw, Y + 0.002);
        for (let l = -hw - 1; l < hwR + 1; l += 1.0) lineAt(wht, function () { return l + 0.25; }, sg.s + 1.5, sg.s + 5.5, 0.45, Y + 0.002);
        self._signalObject(group, sg);
        return;
      }
      if (sg.s >= s0 && sg.s < s1) {
        const hw = RT.halfWidth(sg.s), hwR = RT.halfWidthR(sg.s);
        // stop line (ours) and oncoming
        lineAt(wht, function () { return -hw / 2; }, sg.s - 0.45, sg.s, hw, Y + 0.002);
        if (hwR > 0.5) lineAt(wht, function () { return hwR / 2; }, sg.s + 23, sg.s + 23.45, hwR, Y + 0.002);
        // crosswalks
        [[1.5, 5.5], [17.5, 21.5]].forEach(function (cw) {
          for (let l = -hw - 1; l < hwR + 1; l += 1.0) lineAt(wht, function () { return l + 0.25; }, sg.s + cw[0], sg.s + cw[1], 0.45, Y + 0.002);
        });
        self._signalObject(group, sg);
      }
    });
    // 交差点と脇道（縁石・歩道・路面・横断歩道・停止線）、冬の道ばたの雪の壁
    const xctx = { guardOn: guardOn, winter: winter, sunset: sunset, light: this.quality === 'light', season: this.season, h: function (side) { return hOf[side]; }, col: colOf, pav: function (side) { return pavOf[side]; }, KRB: !!KRB, PAV: !!PAV, URB: !!URB,
      kerbR: kerbR, walkR: walkR, urbR: urbR, ground: ground, road: road, wht: wht, stop: [], legs: [] };
    if (X) {
      const here = X.LIST.filter(function (x) { return x.c >= s0 && x.c < s1; });
      here.forEach(function (x) { X.build(xctx, x); });
      X.TJ.forEach(function (j) { if (j.c >= s0 && j.c < s1) X.turnJunction(xctx, j); });      // 右左折で曲がる交差点の、まっすぐ続く道
      if (winter) X.banks(xctx, s0, Math.min(s1, RT.ROAD_END));
      if (X.dress) X.dress(this, group, xctx, here);
    }
    // service bay markings
    RT.STATIONS.forEach(function (st) {
      if (st.s + 110 < s0 || st.s - 110 >= s1) return;
      const hw = RT.halfWidth(st.s);
      const a = Math.max(s0, st.s - 70), b = Math.min(s1, st.s + 70);
      if (a < b) {
        lineAt(grn, function () { return -(hw + 3.8); }, a, b, 3.0, Y - 0.004);
        lineAt(wht, function () { return -(hw + 2.2); }, a, b, 0.12, Y);
        lineAt(wht, function () { return -(hw + 5.4); }, a, b, 0.12, Y);
        for (let q = st.s - 70; q <= st.s + 70; q += 10) if (q >= s0 && q < s1) lineAt(wht, function () { return -(hw + 3.8); }, q, q + 0.15, 3.2, Y + 0.001);
      }
      if (st.s >= s0 && st.s < s1) self._stationObject(group, st);
    });

    const roadMesh = road.mesh(this.mats.road); roadMesh.receiveShadow = true; group.add(roadMesh);
    const gm = ground.mesh(this.mats.ground); if (gm) { gm.receiveShadow = true; group.add(gm); }
    if (LS) [[canR, LS.canopy], [latR, LS.lattice], [shotR, LS.shot], [scrubR, LS.scrub]].forEach(function (p) { if (!p[0].n) return; const m = p[0].mesh(p[1]); if (m) { m.receiveShadow = true; group.add(m); } });
    if (foam.n && this.mats.foam) { const fm = foam.mesh(this.mats.foam); fm.renderOrder = 1; group.add(fm); }
    if (kerbR.n) { const km = kerbR.mesh(KRB); km.receiveShadow = true; group.add(km); }
    if (walkR.n && PAV) { const wm = walkR.mesh(PAV); wm.receiveShadow = true; group.add(wm); }
    if (urbR.n && URB) { const um = urbR.mesh(URB); um.receiveShadow = true; group.add(um); }
    [[wht, this.mats.white], [yel, this.mats.yellow], [grn, this.mats.green]].forEach(function (p) { const m = p[0].mesh(p[1]); if (m) { m.receiveShadow = true; group.add(m); } });

    this._tunnel(group, s0, s1);
    this._scenery(group, k, s0, s1, rand);
    this._signs(group, s0, s1);
    return group;
  };

  // ------------------------------------------------------------ tunnel (南陽の1車線区間)
  Renderer.prototype._tunnel = function (group, s0, s1) {
    const self = this;
    RT.TUNNELS.forEach(function (t) {
      const a = Math.max(s0, t.start), b = Math.min(s1, t.end);
      if (a >= b && !(t.start >= s0 && t.start < s1) && !(t.end >= s0 && t.end < s1)) return;
      const tube = new Ribbon(), cap = new Ribbon(), stripe = new Ribbon();
      const A = {}, B = {}, C = {}, D = {};
      const W = function (s) { return Math.max(RT.halfWidth(s), RT.halfWidthR(s)) + RT.SHOULDER + 0.5; };
      const prof = function (s) {
        const w = W(s), pts = [[-w, -0.1], [-w, 4.4]];
        for (let i = 1; i < 8; i++) { const ang = Math.PI - i * Math.PI / 8; pts.push([w * Math.cos(ang), 4.4 + 2.9 * Math.sin(ang)]); }
        pts.push([w, 4.4], [w, -0.1]);
        return pts;
      };
      if (a < b) {
        for (let s = a; s < b; s += 4) {
          const e = Math.min(b, s + 4), pa = prof(s), pb = prof(e);
          for (let i = 0; i < pa.length - 1; i++) {
            RT.pointAt(s, pa[i][0], A); A.y += pa[i][1]; RT.pointAt(e, pb[i][0], B); B.y += pb[i][1];
            RT.pointAt(e, pb[i + 1][0], C); C.y += pb[i + 1][1]; RT.pointAt(s, pa[i + 1][0], D); D.y += pa[i + 1][1];
            tube.quad(A, B, C, D, [i, s / 6], [i, e / 6], [i + 1, e / 6], [i + 1, s / 6]);
          }
          // hill cap over the tube
          const wa = W(s) + 6.2, wb = W(e) + 6.2;
          RT.pointAt(s, -wa, A); A.y += 9.5; RT.pointAt(e, -wb, B); B.y += 9.5; RT.pointAt(e, wb, C); C.y += 9.5; RT.pointAt(s, wa, D); D.y += 9.5;
          cap.quad(A, B, C, D);
          // white lower wall panels
          [-1, 1].forEach(function (sd) {
            RT.pointAt(s, sd * (W(s) - 0.02), A); A.y += 0.4; RT.pointAt(e, sd * (W(e) - 0.02), B); B.y += 0.4;
            RT.pointAt(e, sd * (W(e) - 0.02), C); C.y += 2.6; RT.pointAt(s, sd * (W(s) - 0.02), D); D.y += 2.6;
            stripe.quad(A, B, C, D);
          });
        }
        const concrete = new THREE.MeshStandardMaterial({ color: 0x9c9a92, roughness: 0.92, side: THREE.DoubleSide });
        const tm = tube.mesh(concrete); tm.userData.ownMat = true; tm.castShadow = true; tm.receiveShadow = true; group.add(tm);
        const capCol = { spring: 0x6f9a48, summer: 0x4a7a32, autumn: 0x8a7a3a, winter: 0xe8edf2 }[self.season] || 0x6f8a4a;
        const cm = cap.mesh(new THREE.MeshLambertMaterial({ color: capCol, side: THREE.DoubleSide })); cm.userData.ownMat = true; group.add(cm);
        const sm = stripe.mesh(new THREE.MeshStandardMaterial({ color: 0xe8e6de, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
        sm.userData.ownMat = true; group.add(sm);
        // tunnel lights (orange) every 12 m on both upper sides
        const lights = [];
        for (let s = Math.ceil(a / 12) * 12; s < b; s += 12) [-1, 1].forEach(function (sd) { lights.push({ s: s, lat: sd * (W(s) * 0.62) }); });
        if (lights.length) {
          const lg = new THREE.BoxGeometry(0.35, 0.12, 1.4);
          const lm = new THREE.MeshStandardMaterial({ color: 0xffd7a0, emissive: 0xffa040, emissiveIntensity: 2.4 });
          const im = new THREE.InstancedMesh(lg, lm, lights.length);
          im.userData.ownMat = true;
          const d = new THREE.Object3D(), P = {};
          lights.forEach(function (L, i) {
            RT.pointAt(L.s, L.lat, P);
            d.position.set(P.x, P.y + 6.6, P.z); d.rotation.set(0, -P.h, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
          });
          group.add(im);
        }
      }
      // portals
      [t.start, t.end].forEach(function (ps, idx) {
        if (ps < s0 || ps >= s1) return;
        const P = RT.pointAt(ps, 0), w = W(ps);
        const g = new THREE.Group(); g.position.set(P.x, P.y, P.z); g.rotation.y = -P.h;
        const m = new THREE.MeshStandardMaterial({ color: 0xb4b2aa, roughness: 0.85 });
        const own = function (mesh) { mesh.userData.ownMat = true; return mesh; };
        const pillarL = own(new THREE.Mesh(new THREE.BoxGeometry(7, 11, 1.6), m)); pillarL.position.set(-w - 3.5, 5.5, 0); g.add(pillarL);
        const pillarR = own(new THREE.Mesh(new THREE.BoxGeometry(7, 11, 1.6), m)); pillarR.position.set(w + 3.5, 5.5, 0); g.add(pillarR);
        const lintel = own(new THREE.Mesh(new THREE.BoxGeometry(2 * w + 14, 3.8, 1.6), m)); lintel.position.set(0, 9.3, 0); g.add(lintel);
        const tex = signTex('tunnel-plate-' + t.name, 512, 128, function (gg, W2, H2) {
          gg.fillStyle = '#e9e7e0'; gg.fillRect(0, 0, W2, H2); gg.strokeStyle = '#555'; gg.lineWidth = 6; gg.strokeRect(6, 6, W2 - 12, H2 - 12);
          gg.fillStyle = '#222'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; fitText(gg, t.name, W2 - 60, 70, 900); gg.fillText(t.name, W2 / 2, H2 / 2);
        });
        const plate = own(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshStandardMaterial({ map: tex })));
        plate.position.set(0, 9.4, idx === 0 ? 0.82 : -0.82); if (idx === 1) plate.rotation.y = Math.PI; g.add(plate);
        group.add(g);
      });
    });
  };

  // ------------------------------------------------------------ scenery placement
  // 景観プラン（RT.SCENE_PLAN）に従い、左右それぞれの沿道を作る（0.6.4）
  Renderer.prototype._scenery = function (group, k, s0, s1, rand) {
    const Q = QUALITY[this.quality];
    const dens = Q.density;
    const self = this, M = this.mats, GE = this.geo;
    const season = this.season, winter = season === 'winter';
    const look = SEASON_LOOK[season] || SEASON_LOOK.autumn;
    const sMid = clampS(s0 + 50);
    const opt = RT.sceneOptAt(sMid);
    const trees = [], cedars = [], blds = [], boxes = [], plots = [], poles = [], arrows = [], paddies = [], fruits = [], stooks = [], lamps = [], bushes = [];
    const pines = [], rocks = [];                          // クロマツ・岩
    const tmp = {};
    let E = RT.halfWidth(s0 + 50) + RT.SHOULDER;
    const setSide = function (side) { E = RT.edgeW(clampS(s0 + 50), side) + RT.SHOULDER; };
    const XR = R13.crossroads && R13.crossroads.build ? R13.crossroads : null;
    const clearOf = function (s, lat, onlyBig) {
      if (!onlyBig) {                                        // 交差点の角（見通しよくあけておく）と、横の道・脇道の上
        for (const sg of RT.SIGNALS) if (s > sg.s - 3 && s < sg.s + 26 && Math.abs(lat) < (XR ? 24 : 100)) return false;
        if (XR && XR.hit(s, lat, 1.2)) return false;
      }
      for (const t of RT.TURNS) if (s > t.start - 40 && s < t.end + 40 && Math.abs(lat) < 60) return false;
      if (s > RT.TOTAL - 120 && Math.abs(lat) < 70) return false;           // ゴールの駐車場のまわり
      for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 130 && lat < 0 && lat > -60) return false;
      for (const t of RT.TUNNELS) if (s > t.start - 80 && s < t.end + 80 && Math.abs(lat) < 70) return false;
      return true;
    };
    // 標識・案内板のまわり（signplan.js）。木や電柱が板に重なったり、板の背景に溶け込んだりしないようにあける
    const postsNear = R13.signplan ? R13.signplan.near(s0 - 60, s1 + 60) : [];
    const dynSigns = [];                                   // この区間で立てた店のポール看板・のぼり旗
    const extra = [];                                      // 庭木・屋敷林・道ばたの花（flora.js で植える）
    const VEG = {};                                        // 木・杉・植え込み（あとで配列が決まる）
    // 地面の高さに合わせて配置。川（橋）の区間には何も置かない。
    const place = function (arr, s, lat, sx, sy, sz, rot, color, yoff) {
      if (RT.riverClear(s) || s > RT.ROAD_END) return null;
      if (R13.train && R13.train.near(s, lat, arr === paddies ? 0 : (sx || 1) * 0.5)) return null;                  // 線路の上（train.js）
      if (RT.inShed(s, 5) && arr !== plots && arr !== paddies && Math.abs(lat) < RT.edgeW(s, lat < 0 ? -1 : 1) + RT.SHOULDER + 11) return null;      // スノーシェッドの中と柱のわき
      if (!RT.ownCell(clampS(s), lat, 3 + Math.max(sx || 0, sz || 0) * 0.5)) return null;   // ほかの区間の道路に近すぎる
      if (XR && arr !== paddies && arr !== plots && XR.hit(s, lat, (rot == null ? (sz || 0) : Math.max(sx || 0, sz || 0)) * 0.5)) return null;      // 横の道・脇道の上
      if (arr !== plots && arr !== paddies && postsNear.length && R13.signplan.keepOut(postsNear, s, lat, Math.max(sx || 0, sz || 0) * 0.5, !!VEG[arr.__id], arr === poles || arr === arrows || arr === lamps)) return null;
      RT.pointAt(s, lat, tmp);
      const side = lat < 0 ? -1 : 1;
      const o = Math.abs(lat) - (RT.edgeW(s, side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0));
      const gy = o > 0 ? terrainY(side, o, s, false) : 0;
      const ob = { x: tmp.x, y: tmp.y + gy + (yoff || 0), z: tmp.z, sx: sx, sy: sy, sz: sz, rot: (rot == null ? -tmp.h : rot), color: color, s: s, lat: lat };
      arr.push(ob);
      return ob;
    };
    trees.__id = 'trees'; cedars.__id = 'cedars'; bushes.__id = 'bushes'; VEG.trees = VEG.cedars = VEG.bushes = true;
    const N = function (n) { return Math.max(0, Math.round(n * dens)); };
    const pick = function (a) { return a[Math.floor(rand() * a.length)]; };
    const heading = function (s) { return -RT.pointAt(s, 0).h; };

    const bldCols = [0xd6d8da, 0xc8c2b8, 0xb9c3cc, 0xe3ddd0, 0xa8b0b6, 0xd0c8bc, 0xd9c7a8, 0xb8907a, 0xe8dcc0, 0x9aa3a6];
    const greenCols = [0x4f7f3a, 0x5d8a3c, 0x456f34];
    const snow = 0xf2f5f8;

    const tree = function (s, lat, sx, sy, land, color, fixed) {
      const o = place(trees, s, lat, sx, sy, sx, null, color != null ? color : pick(greenCols));
      if (o) { o.land = land; o.fixed = !!fixed; }
      return o;
    };
    const cedar = function (s, lat, sx, sy) { return place(cedars, s, lat, sx, sy, sx, rand() * 6, null); };
    // クロマツ：海風で内陸側（道路の右）へ傾く。h＝樹高
    const pine = function (s, lat, h) {
      const o = place(pines, s, lat, 2.4, h, 2.4, null, null);
      if (o) { o.h = RT.pointAt(s, lat).h; o.lean = 0.1 + rand() * 0.22; o.k = rand(); }
      return o;
    };
    // 無地の箱（店舗・倉庫・ぶどう棚・雨よけ・柵・看板）。sx=道路と直角方向、sz=道路方向
    const box = function (s, lat, sx, sy, sz, color, yoff) { return place(boxes, s, lat, sx, sy, sz, null, color, yoff); };
    const plot = function (s, lat, sx, sz, color, yoff) { return place(plots, s, lat, sx, 1, sz, null, color, yoff == null ? 0.1 : yoff); };
    const fruit = function (s, lat, y, color, scale) { return place(fruits, s, lat, scale || 1, 1, 1, 0, color, y); };
    const sideLat = function (side, min, max) { return side * (E + min + rand() * (max - min)); };
    const boardList = Object.keys(boardSpots()).map(function (id) { return boardSpots()[id]; }).filter(function (b) { return b > s0 - 30 && b < s1 + 30; });
    const nearBoard = function (s, d) { for (let i = 0; i < boardList.length; i++) if (Math.abs(s - boardList[i]) < d) return true; return false; };

    // utility poles (left) and snow arrow poles (矢羽根) in snowy north
    // 電柱は道路全体で 34 m ごとの決まった位置に立てる（区間をまたいでも間隔がそろい、電線を次の電柱へ張れる）
    const landL = RT.landAt(sMid, -1), landR = RT.landAt(sMid, 1);
    const POLE_STEP = 34, POLE_H = 9.5;
    const allBoards = Object.keys(boardSpots()).map(function (id) { return boardSpots()[id]; });
    const postsWide = R13.signplan ? R13.signplan.near(s0 - 140, s1 + 140) : [];
    const poleLat = function (s) { return -(RT.halfWidth(s) + RT.SHOULDER + 2.2 + R13.sim.serviceDepth(s) * 6); };
    const poleFree = function (s) {
      if (s < 0 || s > RT.ROAD_END || RT.riverClear(s)) return false;
      if (R13.city && R13.city.noWires(s)) return false;                 // 中心市街地は電線を地中化
      if (s > 12720 && s < 18900) return false;                          // 月山道路には電柱がない（曲がった腕の道路灯だけ。gassan.js）
      const lat = poleLat(s);
      if (!clearOf(s, lat)) return false;
      for (let i = 0; i < allBoards.length; i++) if (Math.abs(s - allBoards[i]) < 7) return false;
      if (!RT.ownCell(clampS(s), lat, 3.5)) return false;
      if (postsWide.length && R13.signplan.keepOut(postsWide, s, lat, 0.5, false, true)) return false;
      return true;
    };
    const poleLine = [];
    for (let s = Math.ceil((s0 - 3 * POLE_STEP) / POLE_STEP) * POLE_STEP; s < s1 + 3.5 * POLE_STEP; s += POLE_STEP) {
      const ok = poleFree(s);
      let ob = null;
      if (ok && s >= s0 && s < s1) ob = place(poles, s, poleLat(s), 1, POLE_H, 1, null, null);
      const lat = poleLat(s), side = -1;
      const o = Math.abs(lat) - (RT.edgeW(s, side) + RT.SHOULDER + R13.sim.serviceDepth(s) * 4.8);
      const p = RT.pointAt(s, lat);
      poleLine.push({ s: s, x: p.x, y: p.y + terrainY(side, o, s, false), z: p.z, h: p.h, top: POLE_H, exist: ok && (s < s0 || s >= s1 || !!ob) });
    }
    if (R13.landscape && poleLine.length) R13.landscape.utility(this, group, poleLine, s0, s1);
    const occupied = function (s, lat, r) { const sd = lat < 0 ? -1 : 1, a = Math.abs(lat); for (const q of foot) if (q.side === sd && Math.abs(q.s - s) < q.w / 2 + r && a > q.f - r && a < q.f + q.d + r) return true; return false; };
    let foot = [];
    const wild = function (l) { return l === 'forest' || l === 'hill' || l === 'mountain' || l === 'valley'; };
    if ((s0 > 12000 && s0 < 21000) || s0 > 30000 || wild(landL) || wild(landR)) {
      for (let s = s0; s < s1; s += 25) {
        const lat = -(RT.halfWidth(s) + RT.SHOULDER + 0.5);
        if (R13.sim.serviceDepth(s) > 0 || (s > 11300 && s < 20100)) continue;      // 月山道路は紅白のスノーポール（gassan.js）
        if (clearOf(s, -1)) place(arrows, s, lat, 1, 1, 1, null, null);
        const lat2 = RT.halfWidthR(s) + RT.SHOULDER + 0.5;
        if (clearOf(s, 1)) place(arrows, s + 12, lat2, 1, 1, 1, null, null);
      }
    }
    // 防雪柵（大石田・尾花沢・新庄の吹きさらしの区間、風上の西側）。冬は板を立て、ほかの季節はたたんである。
    if (opt.fence && (landL === 'rice' || landL === 'field' || landL === 'soba') && k % 4 !== 3) {
      for (let s = s0 + 5; s < s1; s += 10) {
        const lat = -(RT.halfWidth(s) + RT.SHOULDER + 4.4);
        if (!clearOf(s, lat)) continue;
        place(poles, s - 5, lat, 1, 3.6, 1, null, null);
        if (winter) { box(s, lat, 0.16, 2.9, 9.7, 0x7f9498, 0.6); }
        else { box(s, lat, 0.5, 0.45, 9.7, 0x7f9498, 0.05); }
      }
    }

    const stook = function (s, lat, sx, sy, color) { return place(stooks, s, lat, sx, sy, sx, rand() * 6, color); };
    // 花・低木のかたまり（樹冠と同じ形を低く使う）。yc＝中心の高さ
    const bush = function (s, lat, r, hgt, color, yc) { if (lat < 0 && R13.sim.serviceDepth(s) > 0) return null; for (const st of RT.STATIONS) if (lat < 0 && Math.abs(s - st.s) < 72 && lat > -62) return null; const o = place(bushes, s, lat, r, hgt, r, rand() * 6, color, yc); return o; };
    const URBAN = { city: 1, strip: 1, suburb: 1, town: 1, onsen: 1, industrial: 1, kanetown: 1 };
    const FARM = { rice: 1, soba: 1, field: 1, orchard: 1, cherry: 1, grape: 1 };
    [-1, 1].forEach(function (side) {
      const land = side < 0 ? landL : landR;
      setSide(side);
      // 街路灯（まちなか）：夕方・雨の日は灯具がともる
      if (URBAN[land]) {
        for (let s = s0 + (side < 0 ? 12 : 37); s < s1; s += 50) {
          const e = RT.edgeW(s, side) + RT.SHOULDER, lat = side * (e + 1.3);
          if (!clearOf(s, lat) || !clearOf(s, side * 20) || (side < 0 && R13.sim.serviceDepth(s) > 0)) continue;
          if (R13.city && R13.city.core(s)) continue;
          if (!place(poles, s, lat, 1, 7.6, 1, null, null)) continue;
          box(s, side * (e + 0.2), 2.3, 0.13, 0.13, 0x8e8a82, 7.5);
          place(lamps, s, side * (e - 0.9), 0.95, 0.16, 0.38, null, null, 7.36);
        }
      }
      // 視線誘導標（田園の直線）：白い支柱と反射板
      if (FARM[land] && s0 <= 30000) {
        for (let s = s0 + 20; s < s1; s += 50) {
          const lat = side * (RT.edgeW(s, side) + RT.SHOULDER + 0.5);
          if (!clearOf(s, lat) || (side < 0 && R13.sim.serviceDepth(s) > 0)) continue;
          if (box(s, lat, 0.1, 1.0, 0.1, 0xf4f4f0)) box(s, lat, 0.16, 0.16, 0.05, side < 0 ? 0xf5f5f5 : 0xff8a1e, 0.78);
        }
      }
      // 道ばたの花：春は菜の花、夏はひまわり、秋はコスモス（こんもりした株が並ぶ）
      if (FARM[land] && !winter && hash(k * 3.7 + side * 1.3) < 0.4) {
        const fk = season === 'spring' ? ['nanohana', 0.78, 0.3] : (season === 'summer' ? ['himawari', 1.55, 0.4] : ['cosmos', 0.86, 0.34]), cnt = N(season === 'summer' ? 44 : 62);
        for (let i = 0; i < cnt; i++) {
          const s = s0 + 3 + rand() * 94, lat = side * (RT.edgeW(s, side) + RT.SHOULDER + 3.1 + rand() * 2.6);
          if (!clearOf(s, lat) || RT.riverClear(s) || (side < 0 && R13.sim.serviceDepth(s) > 0) || !RT.ownCell(clampS(s), lat, 2)) continue;
          const p = RT.pointAt(s, lat, {}); extra.push({ x: p.x, y: Renderer.groundY(s, lat) - 0.04, z: p.z, h: fk[1] + rand() * fk[2], kind: fk[0], tone: rand() });
        }
      }
      // のぼり旗（直売所・そば屋・温泉の宣伝）。3 本ずつ並び、風でゆれる
      const flagP = land === 'rice' ? 0.07 : 0.24;
      if (hash(k * 5.3 + side * 2.9 + 0.7) < flagP) {
        const text = flagTextFor(land, RT.regionAt(sMid).id, hash(k * 1.9 + side));
        const fs = s0 + 18 + hash(k * 7.1 + side) * 56;
        const flat = side * (RT.edgeW(fs, side) + RT.SHOULDER + (SIDEWALK[land] ? 3.75 : 1.7));
        const flagFree = !postsNear.length || (!R13.signplan.keepOut(postsNear, fs, flat, 1.5, false) && !R13.signplan.keepOut(postsNear, fs + 6.4, flat, 1.5, false) && !R13.signplan.keepOut(postsNear, fs + 3.2, flat, 4, false));
        if (text && flagFree && !occupied(fs + 3.2, flat, 3.6) && clearOf(fs, flat) && !RT.riverClear(fs) && !RT.riverClear(fs + 8) && !nearBoard(fs + 3, 12) && !(side < 0 && (R13.sim.serviceDepth(fs) > 0 || R13.sim.serviceDepth(fs + 8) > 0))) {
          dynSigns.push({ s: fs + 3.2, lat: flat, w: 7 });
          const fg = new THREE.Group(); const banners = [];
          for (let i = 0; i < 3; i++) {
            const q = RT.pointAt(fs + i * 3.2, flat);
            const one = new THREE.Group(); one.position.set(q.x, q.y, q.z); one.rotation.y = -q.h;
            const pole = new THREE.Mesh(GE.flagpole, M.flagpole); pole.userData.sharedGeo = true; one.add(pole);
            const bn = new THREE.Mesh(GE.flag, new THREE.MeshLambertMaterial({ map: flagTex(text), side: THREE.DoubleSide }));
            bn.userData.sharedGeo = true; bn.userData.ownMat = true; bn.userData.ph = i * 1.3 + k; one.add(bn); banners.push(bn);
            fg.add(one);
          }
          fg.userData.flags = text;
          fg.userData.anim = function (t) { for (let i = 0; i < banners.length; i++) banners[i].rotation.y = Math.sin(t * 2.6 + banners[i].userData.ph) * 0.3 + Math.sin(t * 5.3 + banners[i].userData.ph * 2) * 0.08; };
          self.anims.add(fg); group.add(fg);
        }
      }
    });

    // 家・店・農家（townscape.js）。先に建てて、その場所には木を植えない
    const hedgeL = [], trimB = R13.townscape ? new R13.townscape.Batch() : null;
    if (this._deco) this._deco.clearOf = clearOf;                      // 季節の飾り（seasonal.js）が置き場所を確かめる
    const cityCore = R13.city ? R13.city.core : function () { return false; };   // 七日町〜官庁街の沿道は city.js が描く
    if (R13.townscape) foot = R13.townscape.build(self, group, {
      k: k, s0: s0, s1: s1, rand: rand, lands: { '-1': landL, '1': landR }, walk: { '-1': SIDEWALK[landL], '1': SIDEWALK[landR] }, posts: postsNear, dyn: dynSigns, used: {}, trim: trimB,
      clearOf: function (s, lat) { return clearOf(s, lat) && !cityCore(s); },
      plot: plot,
      hedge: function (s, lat, r, h) { const o = place(hedgeL, s, lat, r, h * 0.5, r, rand() * 6, winter ? 0x7d947f : (rand() < 0.5 ? 0x35602f : 0x2f5529)); if (o) o.y += h * 0.42; },
      flora: function (s, lat, h, kind) { if (RT.riverClear(s) || !clearOf(s, lat) || (R13.train && R13.train.near(s, lat, 2.5))) return; const p = RT.pointAt(s, lat, {}), y = Renderer.groundY(s, lat); extra.push({ x: p.x, y: y - 0.08, z: p.z, h: h, kind: kind, tone: rand() }); }
    });
    const backTrees = function (side, n, a, b, sx, h0, h1, land) { for (let i = 0; i < N(n); i++) { const s = s0 + rand() * CHUNK, lat = sideLat(side, a, b); if (!occupied(s, lat, sx)) tree(s, lat, sx, h0 + rand() * h1, land); } };
    // 田んぼの稲：道路ぎわの田は、株の列を立てて厚みを出す（春＝植えたばかりの苗と水面、夏＝青田、秋＝黄金色の穂）
    const light = this.quality === 'light';
    const RICE = R13.floraData && R13.floraData.plants ? { spring: 'nae', summer: 'ineGreen', autumn: 'ineGold' }[season] : null;
    const riceRows = function (pd, sc, lat, side, j, hf) {
      if (j > (light ? 0 : 1)) return;
      const nae = RICE === 'nae', c = RT.pointAt(clampS(sc), 0, {}), fx = Math.sin(c.h), fz = -Math.cos(c.h), rx = Math.cos(c.h) * side, rz = Math.sin(c.h) * side, y0 = pd.y - 0.17, H = nae ? 0.27 : 0.86;
      if (!nae) pd.y += 0.6;                                              // 上の面は稲の高さ
      const lim = hf || 11.75, put = function (a, b, k, small) { if (Math.abs(a) > lim - (small ? 0.1 : 0.8)) return; extra.push({ x: pd.x + fx * a + rx * b, y: y0, z: pd.z + fz * a + rz * b, h: H * (0.93 + k * 0.14), kind: small ? RICE + 'S' : RICE, tone: k }); };      // a：道路に沿う向き、b：道路から離れる向き
      const near = -10.5;
      if (nae) { (j ? [0.2, 1.5, 2.8] : [0.2, 1.2, 2.2, 3.3, 4.5, 5.8, 7.2, 8.8, 10.6, 12.6]).forEach(function (b, i) { for (let a = -10.9 + (i % 3) * 0.55; a <= 11.2; a += 2.2) put(a, near + b, hash(a * 3.1 + b * 7.7 + sc)); }); return; }
      // 手前のふちは小さな株でびっしり、奥は長い列で
      (j ? [0.1] : (light ? [0.1, 0.55] : [0.05, 0.42, 0.85, 1.35])).forEach(function (b, i) { for (let a = -11.5 + (i % 2) * 0.32; a <= 11.6; a += light ? 0.8 : 0.62) put(a, near + b + (hash(a * 9.1 + b) - 0.5) * 0.16, hash(a * 3.1 + b * 7.7 + sc), true); });
      if (!j && !light) [2.0, 2.9, 4.0, 5.4, 7.2, 9.4].forEach(function (b, i) { for (let a = -10.6 + (i % 3) * 0.6; a <= 11; a += 1.8) put(a, near + b, hash(a * 3.1 + b * 7.7 + sc)); });
      if (!j) [0.15 - lim, lim - 0.15].forEach(function (a) { for (let b = 1.6; b < 20.6; b += 0.75) put(a, near + b, hash(a * 1.7 + b * 5.1 + sc), true); });
    };
    const GEN = {
      city: function (side) {                                              // 奥のビル群
        const farLim = R13.city && R13.city.farLimit ? R13.city.farLimit : null;
        for (let i = 0; i < N(10); i++) {
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 40, 160);
          const w = 14 + rand() * 12, h = 12 + rand() * 40, d = 14 + rand() * 12, col = pick(bldCols);
          const lim = farLim ? farLim(s, lat) : null;                       // 文翔館のまわりと後ろには建てない
          if (lim === 0 || occupied(s, lat, 13) || (XR && XR.SIG.some(function (x) { return x.core && Math.abs(x.c - s) < 42; }))) continue;      // 交差点の横の道ぞいは city.js が並べる
          place(blds, s, lat, w, lim ? Math.min(h, lim) : h, d, null, col);
        }
      },
      suburb: function (side) { backTrees(side, 9, 22, 140, 2.3, 4.5, 4.5, 'suburb'); },
      town: function (side) { backTrees(side, 9, 22, 140, 2.4, 4.5, 4.5, 'town'); },
      strip: function (side) { backTrees(side, 6, 45, 140, 2.3, 5, 4, 'suburb'); },
      // 水田
      rice: function (side) {
        if (winter) return;                                                // 冬は一面の雪原
        for (let s = s0; s < s1; s += 25) {
          for (let j = 0; j < Math.round(5 * dens); j++) {
            const lat = side * (RT.edgeW(s, side) + RT.SHOULDER + 5 + j * 22 + 11);
            const shade = 0.85 + hash(s * 0.1 + j * 3 + side) * 0.3;
            if (!clearOf(s, lat, true)) continue;
            (XR ? XR.free(s + 0.75, s + 24.25, side, 0.5, 5) : [[s + 0.75, s + 24.25]]).forEach(function (seg) {
            const sc = (seg[0] + seg[1]) / 2, hf = (seg[1] - seg[0]) / 2;
            const pd = place(paddies, sc, lat, 21, 1, hf * 2, null, new THREE.Color(0.75 * shade, 0.585 * shade, 0.215 * shade).getHex(), 0.14);
            // 秋：刈り取りの終わった田に杭掛け（くいがけ）が並ぶ
            if (pd && season === 'autumn' && j < 4 && hash(s * 0.37 + j * 9.1 + side) < 0.3) {
              pd.color = 0xb9a160;
              if (RICE) for (let q = 0; q < 7; q++) { const u = s + 1.6 + q * 3.4; if (u < seg[0] + 0.6 || u > seg[1] - 0.6) continue; const l = lat + (hash(s + q) - 0.5) * 2, p = RT.pointAt(u, l, {}); if (!(R13.train && R13.train.near(u, l, 1))) extra.push({ x: p.x, y: Renderer.groundY(u, l) + 0.02, z: p.z, h: 2.05 + hash(u) * 0.35, kind: 'kui', tone: 0.5 }); }      // 杭掛け
              else for (let q = 0; q < 6; q++) if (s + 2.5 + q * 4 > seg[0] + 0.5 && s + 2.5 + q * 4 < seg[1] - 0.5) stook(s + 2.5 + q * 4, lat + (hash(s + q) - 0.5) * 3, 0.62, 2.0, q % 2 ? 0xc9a54e : 0xb8923c);
            } else if (pd && RICE) riceRows(pd, sc, lat, side, j, hf);
            });
          }
        }
      },
      // 果樹園（りんご・ラ・フランス）：秋に実がなる
      orchard: function (side, kind) {
        const cherry = kind === 'cherry';
        const kaki = false;
        const rowStart = 9 + rand() * 4;
        const showFruit = cherry ? season === 'summer' : season === 'autumn';
        if (kaki && (season === 'autumn' || season === 'winter')) {
          // 柿のれん：軒先につるした干し柿
          for (let i = 0; i < 2; i++) {
            const s = s0 + 20 + i * 50 + rand() * 10, lat = side * (RT.edgeW(s, side) + RT.SHOULDER + 6.5);
            if (!clearOf(s, lat)) continue;
            if (place(poles, s - 3.4, lat, 1, 3.0, 1, null, null)) { place(poles, s + 3.4, lat, 1, 3.0, 1, null, null); box(s, lat, 0.25, 1.9, 6.6, 0xe07a1c, 0.9); box(s, lat, 0.9, 0.12, 7.4, 0x6b4a3a, 2.95); }
          }
        }
        for (let r = 0; r < Math.round(6 * dens); r++) {
          const fc = cherry ? 0xc4182c : (kaki ? (r % 3 === 2 ? 0xb9c44e : 0xe8781e) : (r % 2 ? 0xc4282c : 0xb9c44e));
          for (let s = s0 + 3; s < s1; s += 7) {
            const lat = side * (RT.edgeW(s, side) + RT.SHOULDER + rowStart + r * 7);
            if (!clearOf(s, lat)) continue;
            const sc = 1.7 + rand() * 0.5;
            tree(s, lat, sc, 2.6 + rand(), cherry ? 'cherry' : 'orchard', [0x5f8f34, 0x6a9a3a, 0x568a30][r % 3]);
            if (showFruit && rand() < 0.55) for (let f = 0; f < 3; f++) fruit(s + (rand() - 0.5) * 2.4, lat + (rand() - 0.5) * 2.4, 2.2 + rand() * 1.2, fc, cherry ? 0.8 : 1.15);
          }
          // さくらんぼの雨よけハウス（収穫期の夏、道路に近い列）
          if (cherry && season === 'summer' && r < 3) {
            for (let s = s0 + 1; s < s1; s += 33) {
              const lat = side * (RT.edgeW(s + 16, side) + RT.SHOULDER + rowStart + r * 7);
              if (!clearOf(s + 16, lat) || !clearOf(s, lat) || !clearOf(s + 32, lat) || (XR && XR.crosses(s, s + 33, side, 0.5))) continue;
              if (box(s + 16.5, lat, 6.3, 0.12, 31, 0xeef2f3, 4.5)) { place(poles, s + 1.5, lat, 1, 4.5, 1, null, null); place(poles, s + 31.5, lat, 1, 4.5, 1, null, null); }
            }
          }
        }
      },
      cherry: function (side) { GEN.orchard(side, 'cherry'); },
      // 里山：雑木林（秋は紅葉）に杉が混じる
      hill: function (side) {
        const coast = s0 >= 32800;                                   // 吹浦から十六羅漢岩：海風に傾いたクロマツの林
        for (let i = 0; i < N(26); i++) {
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 6, 170);
          if (!clearOf(s, lat)) continue;
          if (coast && rand() < 0.7) pine(s, lat, 7 + rand() * 7);
          else if (rand() < 0.35) cedar(s, lat, 1.8 + rand() * 1.2, 9 + rand() * 9);
          else tree(s, lat, 2.8, 6 + rand() * 4, 'hill', pick([0x3f6f30, 0x6b8a2e, 0xb06a28, 0xc8902a]));
        }
      },
      // 杉林（金山は背の高い金山杉）
      forest: function (side) {
        const tall = s0 >= 12000 && s0 < 21000;
        for (let i = 0; i < N(30); i++) {
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 6, 170);
          if (!clearOf(s, lat)) continue;
          if (rand() < 0.85) cedar(s, lat, 1.8 + rand() * 1.2, tall ? 15 + rand() * 10 : 9 + rand() * 9);
          else tree(s, lat, 2.8, 6 + rand() * 4, 'forest', pick([0x3f6f30, 0x6b8a2e, 0xb06a28, 0xc8902a]));
        }
      },
      // 湖と湿原（白竜湖）：岸にヨシ、対岸に木立
      lake: function (side) {
        const reed = { spring: 0xa9b46a, summer: 0x6f9a40, autumn: 0xc2ae62, winter: 0xcfc9a8 }[season] || 0xc2ae62;
        for (let i = 0; i < N(34); i++) tree(s0 + rand() * CHUNK, sideLat(side, 6, 22), 0.55 + rand() * 0.3, 1.2 + rand() * 0.8, 'lake', reed, true);
        for (let i = 0; i < N(7); i++) tree(s0 + rand() * CHUNK, sideLat(side, 158, 220), 3, 6 + rand() * 4, 'hill', pick([0x3f6f30, 0x6b8a2e, 0xb06a28]));
      },
      // 川沿い（最上川）：手前の岸に木立、対岸は山
      // 月山道路の山側：切土の斜面に杉とブナ
      mountain: function (side) {
        const gas = s0 >= 11300 && s0 < 20100;                     // 月山道路の森は gassan.js が描く。ここでは杉をまばらに
        const bareCut = slopeKind(s0, side) !== 'scrub';            // 法枠・吹付けののり面には木を立てない
        // のり面が草やぶの所：斜面そのものにも低木と若い杉を生やす（ふもとほど小さく）
        if (!bareCut) for (let i = 0; i < N(gas ? 6 : 20); i++) {
          const s = s0 + rand() * CHUNK, o = 9 + rand() * 32, lat = side * (E + o), k = 0.45 + o / 41 * 0.55;
          if (!clearOf(s, lat)) continue;
          if (gas || rand() < 0.35) cedar(s, lat, (1.5 + rand()) * k, (8 + rand() * 6) * k); else tree(s, lat, 2.7 * k, (5.5 + rand() * 3) * k, 'forest', pick([0x3f6f30, 0x5d8a3c, 0xb06a28, 0xc8902a]));
        }
        for (let i = 0; i < N(gas ? 14 : 34); i++) {
          const s = s0 + rand() * CHUNK, lat = i % 5 < 3 ? sideLat(side, 38, 95) : sideLat(side, 10, 190);   // 森のへり（のり面の上）を厚く
          if (!clearOf(s, lat)) continue;
          if (bareCut && Math.abs(lat) - E < 41) continue;
          if (gas || rand() < 0.55) cedar(s, lat, 1.8 + rand() * 1.2, 11 + rand() * 9);
          else tree(s, lat, 3, 7 + rand() * 4, 'forest', pick([0x3f6f30, 0x5d8a3c, 0xb06a28, 0xc8902a, 0xd8a23a]));
        }
      },
      // 月山道路の谷側：ガードレールの外は深い谷。木々は斜面の下に
      valley: function (side) {
        for (let i = 0; i < N(12); i++) {
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 26, 220);
          if (!clearOf(s, lat)) continue;
          if (s0 >= 12700 || rand() < 0.4) cedar(s, lat, 2 + rand() * 1.2, 12 + rand() * 10);
          else tree(s, lat, 3.2, 7 + rand() * 5, 'forest', pick([0x3f6f30, 0x5d8a3c, 0xb06a28, 0xc8902a, 0xd8a23a]));
        }
      },
      // 日本海の海岸（国道345号）：岩場と砂浜、クロマツ
      sea: function (side) {
        const rockCols = winter ? [0x8a8f94, 0x9aa0a4] : [0x5f5a52, 0x4f4b45, 0x6b655c];
        for (let i = 0; i < N(16); i++) {                           // 岩礁：波打ちぎわから沖へ
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 17, 52);
          if (!clearOf(s, lat)) continue;
          const sz = 1.2 + rand() * 3.4;
          place(rocks, s, lat, sz, sz * (0.45 + rand() * 0.5), sz * (0.8 + rand() * 0.6), rand() * 6, pick(rockCols), -0.9 - rand() * 0.6);
        }
        for (let i = 0; i < N(9); i++) { const s = s0 + rand() * CHUNK, lat = sideLat(side, 3.5, 11); if (clearOf(s, lat) && !(side < 0 && Math.abs(s - 33728) < 52)) pine(s, lat, 6 + rand() * 5); }   // 海沿いのクロマツ
      },
      // 庄内町：田んぼ（風車は目印として別に描く）
      wind: function (side) { GEN.rice(side); },
      riverside: function (side) {
        for (let i = 0; i < N(7); i++) tree(s0 + rand() * CHUNK, sideLat(side, 7, 26), 2.2, 5 + rand() * 4, 'town');
        for (let i = 0; i < N(12); i++) {
          const s = s0 + rand() * CHUNK, lat = sideLat(side, 158, 222);
          if (rand() < 0.5) cedar(s, lat, 2.4, 10 + rand() * 8); else tree(s, lat, 3, 6 + rand() * 4, 'hill', pick([0x3f6f30, 0x6b8a2e, 0xb06a28, 0xc8902a]));
        }
      }
    };
    for (const side of [-1, 1]) {
      const land = side < 0 ? landL : landR;
      setSide(side);
      (GEN[land] || GEN.town)(side);
    }

    group.userData.dynSigns = dynSigns;                    // city.js の並木も、これを見て看板のまわりをあける
    // ---- 店の看板・のぼり旗のまわりの木を間引く（看板が木に溶け込まないように）----
    if (dynSigns.length) {
      const clash = function (o) {
        const r = Math.max(o.sx || 0, o.sz || 0) * 0.5;
        for (const d of dynSigns) {
          if ((o.lat < 0) !== (d.lat < 0)) continue;
          if (Math.abs(o.lat - d.lat) < d.w / 2 + r + 1.5 && o.s - d.s > -(r + 10) && o.s - d.s < r + 12) return true;
        }
        return false;
      };
      [trees, cedars, bushes].forEach(function (arr) { for (let i = arr.length - 1; i >= 0; i--) if (arr[i].s != null && clash(arr[i])) arr.splice(i, 1); });
    }

    // ---- 四季の色付け ----
    const pickH = function (arr, i) { return arr[Math.abs(i) % arr.length]; };
    if (look.tree) {
      trees.forEach(function (o) {
        if (o.fixed) return;
        const hsh = Math.floor(hash(o.x * 0.37 + o.z * 0.11) * 1000);
        const fruitTree = o.land === 'orchard' || o.land === 'cherry';
        if (o.land === 'forest' || o.land === 'hill') o.color = pickH(look.forestTree || look.tree, hsh);
        if (o.land === 'forest' && season === 'autumn' && s0 > 12000 && s0 < 21000) o.color = pickH([0xc0461e, 0xd8862a, 0xe0b030, 0x8a3a1c, 0x5d8a3c], hsh);   // 月山道路の紅葉
        else if (look.blossom && (fruitTree || hsh % 3 === 0) && (o.bloom = true)) o.color = o.land === 'cherry' ? pickH([0xfbeef2, 0xf7e2ea, 0xffffff], hsh) : pickH(look.blossom, hsh);   // 春：桜・果樹の花（さくらんぼは白）
        else o.color = pickH(look.tree, hsh);
        if (look.bare) { o.sx *= 0.72; o.sz *= 0.72; }                                                        // 冬：雪をかぶった枯れ木
      });
    }
    if (look.paddy) paddies.forEach(function (o, i) { o.color = pickH(look.paddy, i); });

    // instanced meshes
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const cMid = RT.pointAt(s0 + CHUNK / 2, 0);
    const cSphere = new THREE.Sphere(new THREE.Vector3(cMid.x, cMid.y + 10, cMid.z), 300);
    function inst(geo, mat, arr, fn, shadow) {
      if (!arr.length) return;
      const g2 = geo.clone();
      g2.boundingSphere = cSphere.clone();
      const im = new THREE.InstancedMesh(g2, mat, arr.length);
      im.frustumCulled = true;
      arr.forEach(function (o, i) {
        fn(dummy, o);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (o._c != null) { col.setHex(o._c); im.setColorAt(i, col); }
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = !!shadow && Q.shadows; im.receiveShadow = false;
      group.add(im);
    }
    // 木：1本ずつ種類を決めて、flora.js の絵で植える（冬は葉を落とした枝と雪）
    const flora = [], shadeHex = function (hex, k) { col.setHex(hex); col.multiplyScalar(k); return col.getHex(); };
    const TREE_MIX = { city: ['keyaki'], suburb: ['sakura', 'keyaki', 'small', 'nara', 'small'], town: ['sakura', 'small', 'keyaki', 'small', 'nara'], hill: ['buna', 'nara', 'keyaki', 'buna', 'small'], forest: ['buna', 'nara', 'buna', 'keyaki'], orchard: ['orchard'], cherry: ['cherry'], lake: ['shrub'] };
    trees.forEach(function (o) {
      const h1 = hash(o.x * 0.71 + o.z * 0.29), mix = TREE_MIX[o.land] || TREE_MIX.town;
      let kind = mix[Math.floor(hash(o.x * 0.13 + o.z * 0.77) * mix.length)]; if (o.bloom && o.land !== 'orchard' && o.land !== 'cherry') kind = 'sakura';
      flora.push({ x: o.x, y: o.y - 0.05, z: o.z, h: o.sy * (kind === 'shrub' ? 0.9 : (kind === 'sakura' ? 0.95 : 1.08)), kind: kind, c: o.color, f: 0.86 + h1 * 0.28 });
    });
    cedars.forEach(function (o) { const h1 = hash(o.x * 0.53 + o.z * 0.41); flora.push({ x: o.x, y: o.y - 0.1, z: o.z, h: o.sy * 1.04, kind: o.sy < 8.5 ? 'youngcedar' : 'cedar', c: h1 > 0.7 ? 0x4d5f3a : (h1 > 0.35 ? 0x3f5538 : 0x374c38), f: 0.8 + hash(o.z * 0.77) * 0.35 }); });
    bushes.forEach(function (o, i) { flora.push({ x: o.x, y: o.y - 0.16 - (o.sy || 1) * 0.6, z: o.z, h: (o.sy || 1) * 1.5, kind: 'shrub', c: season === 'autumn' && hash(i * 5.7 + k) < 0.55 ? [0x7c8240, 0x6a7a3a, 0x8f7c3c][i % 3] : o.color, f: 0.62 + 0.24 * hash(i * 3.3 + k) }); });
    pines.forEach(function (o) { flora.push({ x: o.x, y: o.y - 0.1, z: o.z, h: o.sy * 1.05, kind: 'pine', c: 0x40573a, f: 0.85 + o.k * 0.3 }); });
    extra.forEach(function (o) { const ever = o.kind === 'cedar' || o.kind === 'pine', pal = look.tree || greenCols; flora.push({ x: o.x, y: o.y, z: o.z, h: o.h, kind: o.kind, c: ever ? 0x3f5538 : pal[Math.floor(o.tone * pal.length) % pal.length], f: 0.85 + o.tone * 0.25 }); });
    R13.flora.add(self, group, flora, { shadow: Q.shadows });
    hedgeL.forEach(function (o) { o._c = o.color; });
    inst(GE.canopy, M.leafEver || M.leaf, hedgeL, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); }, true);
    if (trimB) { const tm = trimB.mesh(R13.npcmodels.shared(M).trim); if (tm) group.add(tm); }
    stooks.forEach(function (o) { o._c = o.color; });
    inst(GE.stook || GE.cedar, M.roof, stooks, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); });
    group.userData.lampPos = (group.userData.lampPos || []).concat(lamps.map(function (o) { return [o.x, o.y - 7.36, o.z, 1]; }));      // 夜の路面の明かり（night.js）
    inst(GE.box, M.lamp, lamps, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); });
    fruits.forEach(function (o) { o._c = o.color != null ? o.color : 0xc4282c; });
    inst(GE.fruit, M.fruit, fruits, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, 0, 0); d.scale.set(o.sx, o.sx, o.sx); });
    rocks.forEach(function (o) { o._c = o.color; });
    if (GE.rock) inst(GE.rock, M.rock || M.wall, rocks, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); }, true);
    boxes.forEach(function (o) { o._c = o.color; });
    inst(GE.box, M.wall, boxes, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); }, true);
    plots.forEach(function (o) { o._c = o.color; });
    inst(GE.plane, M.plot, plots, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, 1, o.sz); });
    blds.forEach(function (o) { o._c = o.color; });
    inst(GE.box, M.bldgI || M.bldg, blds, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, o.sy, o.sz); }, true);
    inst(GE.pole, M.pole, poles, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.sy, 1); });
    paddies.forEach(function (o) { o._c = o.color; });
    inst(GE.plane, M.paddy, paddies, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sx, 1, o.sz); });
    // snow arrows: pole + red/white arrow
    inst(GE.pole, M.arrowWhite, arrows, function (d, o) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, 0, 0); d.scale.set(0.4, 5.2, 0.4); });
    const heads = [];
    arrows.forEach(function (o) { for (let j = 0; j < 4; j++) heads.push({ x: o.x, y: o.y + 5.2 - j * 0.42, z: o.z, rot: o.rot, j: j }); });
    const reds = heads.filter(function (h) { return h.j % 2 === 0; }), whites = heads.filter(function (h) { return h.j % 2 === 1; });
    const ag = new THREE.BoxGeometry(0.75, 0.38, 0.06); ag.translate(0.3, 0, 0);
    ag.boundingSphere = cSphere.clone();
    [[reds, M.arrowRed], [whites, M.arrowWhite]].forEach(function (p) {
      if (!p[0].length) return;
      const im = new THREE.InstancedMesh(ag, p[1], p[0].length);
      im.frustumCulled = true;
      p[0].forEach(function (o, i) {
        const lat = 1; dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(0, o.rot, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      });
      group.add(im);
    });
  };

  // ------------------------------------------------------------ signs & landmarks
  function signBack(tex) {              // 標識の裏：灰色一色。形だけ表の絵に合わせる
    const m = new THREE.MeshStandardMaterial({ color: 0x8c949a, map: tex, alphaTest: 0.5 }); m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vUv).a;'); }; m.customProgramCacheKey = function () { return 'signback'; }; return m;
  }
  function addSign(group, s, lat, w, h, tex, poleH, opts) {
    opts = opts || {};
    const p = RT.pointAt(s, lat);
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = -p.h + (opts.turn || 0);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.1, alphaTest: 0.5 });      // 絵の透明なところ（おにぎり・ひし形の外側）は抜く
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    board.userData.ownMat = true; board.userData.sign = true;
    board.position.y = poleH + h / 2;
    g.add(board);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signBack(tex));
    back.userData.ownMat = true;
    back.rotation.y = Math.PI; back.position.y = poleH + h / 2; back.position.z = -0.02;
    g.add(back);
    const legs = opts.legs || [0];
    legs.forEach(function (lx) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, poleH + h * 0.5 + 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xa0a8ac, metalness: 0.5, roughness: 0.4 }));
      pole.userData.ownMat = true;
      pole.position.set(lx, (poleH + h * 0.5 - 0.6) / 2, -0.10); g.add(pole);      // 根もとは地面の下まで
    });
    group.add(g);
    return g;
  }

  // 国道の標識（おにぎり形）
  function routeShieldTex(no) {
    return signTex('route-' + no, 256, 256, function (g, w, h) {
      // おにぎり形：角の丸い逆三角形。上から「国道」・番号・ROUTE
      const shape = function (k) { const X = function (x) { return w / 2 + x * k; }, Y = function (y) { return 118 + y * k; }; g.beginPath(); g.moveTo(X(-72), Y(-106)); g.quadraticCurveTo(X(0), Y(-116), X(72), Y(-106)); g.bezierCurveTo(X(112), Y(-100), X(130), Y(-62), X(110), Y(-24)); g.quadraticCurveTo(X(82), Y(36), X(38), Y(100)); g.bezierCurveTo(X(18), Y(134), X(-18), Y(134), X(-38), Y(100)); g.quadraticCurveTo(X(-82), Y(36), X(-110), Y(-24)); g.bezierCurveTo(X(-130), Y(-62), X(-112), Y(-100), X(-72), Y(-106)); g.closePath(); };
      g.fillStyle = '#ffffff'; shape(1); g.fill(); g.fillStyle = '#1b4f9c'; shape(0.93); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 30px ' + JP_FONT; g.fillText('国', w / 2 - 26, 44); g.fillText('道', w / 2 + 26, 44);
      g.font = '800 ' + (no.length >= 3 ? 92 : 112) + 'px "Helvetica Neue",Arial,sans-serif'; g.fillText(no, w / 2, 112);
      g.font = '700 25px "Helvetica Neue",Arial,sans-serif'; g.fillText('ROUTE', w / 2, 180);
    });
  }
  // 右左折の方面案内：交差点名と、曲がる方向の矢印・行き先
  const TURN_GUIDE = {
    '文翔館前':   { cross: '文翔館前', rows: [{ dir: 'L', to: '寒河江　鶴岡', no: '112' }] },
    '国道345号':  { cross: '吹浦', rows: [{ dir: 'L', to: '十六羅漢岩', no: '345' }, { dir: 'S', to: '象潟　秋田', no: '7' }] },
    '十六羅漢岩': { cross: '十六羅漢岩', rows: [{ dir: 'R', to: '十六羅漢岩 P', no: '' }] }
  };
  Renderer.TURN_GUIDE = TURN_GUIDE;
  function turnGuideTex(t) {
    const G0 = TURN_GUIDE[t.name] || { cross: t.name, rows: [{ dir: t.dir, to: t.name, no: '' }] };
    return signTex('turn-' + t.name, 512, 320, function (g, w, h) {
      g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, w - 8, h - 8, 16); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillRect(24, 64, w - 48, 3);
      fitText(g, G0.cross, w - 80, 40, 800); g.fillText(G0.cross, w / 2, 40);
      G0.rows.forEach(function (r, i) {
        const y = 118 + i * 96;
        g.save(); g.translate(r.dir === 'R' ? w - 70 : 70, y); g.rotate(r.dir === 'L' ? -Math.PI / 2 : (r.dir === 'R' ? Math.PI / 2 : 0));
        g.beginPath(); g.moveTo(0, -38); g.lineTo(30, -6); g.lineTo(11, -6); g.lineTo(11, 36); g.lineTo(-11, 36); g.lineTo(-11, -6); g.lineTo(-30, -6); g.closePath(); g.fill(); g.restore();
        g.textAlign = 'center'; fitText(g, r.to, 300, 54, 800); g.fillText(r.to, w / 2, y);
        if (r.no) {
          const sx = r.dir === 'R' ? 80 : w - 80;
          g.beginPath(); g.moveTo(sx - 36, y - 26); g.lineTo(sx + 36, y - 26); g.lineTo(sx + 26, y + 24); g.lineTo(sx - 26, y + 24); g.closePath(); g.fill();
          g.fillStyle = '#1f5fa8'; g.font = '800 30px sans-serif'; g.fillText(r.no, sx, y + 1); g.fillStyle = '#fff';
        }
      });
    });
  }
  // カーブの警戒標識（黄色のひし形）と推奨速度の補助標識
  function curveSignTex(right, adv) {
    return signTex('curve-' + (right ? 'R' : 'L') + '-' + adv, 256, 400, function (g, W2) {
      g.save(); g.translate(W2 / 2, 128); g.rotate(Math.PI / 4);
      g.fillStyle = '#f5c518'; g.fillRect(-82, -82, 164, 164); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-74, -74, 148, 148);
      g.restore();
      g.save(); g.translate(W2 / 2, 128); if (!right) g.scale(-1, 1);
      g.strokeStyle = '#111'; g.lineWidth = 16; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(-20, 62); g.lineTo(-20, 0); g.quadraticCurveTo(-20, -36, 18, -36); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(14, -62); g.lineTo(52, -36); g.lineTo(14, -10); g.closePath(); g.fill();
      g.restore();
      g.fillStyle = '#ffffff'; g.fillRect(28, 278, W2 - 56, 100); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(28, 278, W2 - 56, 100);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 66px sans-serif'; g.fillText(adv + 'km', W2 / 2, 330);
    });
  }
  // カーブの外側に並ぶ矢印板（青地に白い矢印）
  function chevronTex(right) {
    return signTex('chev-' + (right ? 'R' : 'L'), 128, 160, function (g, w, h) {
      g.fillStyle = '#1f5fa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
      g.save(); g.translate(w / 2, h / 2); if (!right) g.scale(-1, 1);
      g.beginPath(); g.moveTo(-30, -52); g.lineTo(6, -52); g.lineTo(40, 0); g.lineTo(6, 52); g.lineTo(-30, 52); g.lineTo(4, 0); g.closePath(); g.fill();
      g.restore();
    });
  }

  // 方面と距離の案内標識を立てる位置（まちに入って約 180 m 先。トンネル・橋・信号・道の駅を避ける）
  function distSignSpot(r) {
    if (r.end >= RT.TOTAL) return null;                  // 最後のまち（金山）には立てない
    for (let s = r.start + 180; s < r.start + 760; s += 20) {
      let ok = true;
      for (const t of RT.TUNNELS) if (s > t.start - 110 && s < t.end + 110) ok = false;
      for (const rv of RT.RIVERS) if (Math.abs(s - rv.s) < rv.half + 70 + (rv.bank || 0)) ok = false;
      for (const sg of RT.SIGNALS) if (s > sg.s - 45 && s < sg.s + 70) ok = false;
      if (R13.crossroads && R13.crossroads.near(s, -1, 3)) ok = false;
      for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 215 || Math.abs(s - (st.s - 300)) < 40 || Math.abs(s - (st.s - 800)) < 40) ok = false;
      for (let q = 300; q < RT.TOTAL; q += 1600) if (Math.abs(s - q) < 40) ok = false;
      if (ok) return s;
    }
    return null;
  }
  function distSignRows(i, s) {
    const R = RT.REGIONS, pickIds = [];
    if (R[i + 1]) pickIds.push(i + 1);
    RT.MAJOR.forEach(function (id) {
      const j = R.findIndex(function (r) { return r.id === id; });
      if (j > i && pickIds.indexOf(j) < 0 && pickIds.length < 3) pickIds.push(j);
    });
    return pickIds.map(function (j) { return { name: R[j].name, en: R[j].en.charAt(0) + R[j].en.slice(1).toLowerCase(), km: Math.max(1, Math.round((R[j].start - s) / 1000)) }; }).reverse();
  }
  Renderer.distSignSpot = distSignSpot; Renderer.distSignRows = distSignRows;

  // のぼり旗（沿道の直売所やそば屋の宣伝。作物やまちに合わせた文字）
  const FLAGS = {
    'さくらんぼ': ['#ffffff', '#d2232a'], 'ぶどう': ['#f4ecf8', '#6b3a86'], 'ワイン': ['#6b1f3a', '#ffffff'], 'そば': ['#1f3a5f', '#ffffff'], 'すいか': ['#2f8a3c', '#ffffff'],
    'ラ・フランス': ['#eef2c0', '#5a7a1c'], 'りんご': ['#ffffff', '#c8322b'], 'つや姫': ['#b3261e', '#ffe9a8'], '温泉': ['#e8872a', '#ffffff'], '直売所': ['#f2c230', '#b3261e']
  };
  function flagTex(text) {
    const col = FLAGS[text] || FLAGS['直売所'];
    return canvasTex('flag:' + text, 96, 304, function (g, w, h) {
      g.fillStyle = col[0]; g.fillRect(0, 0, w, h);
      g.fillStyle = col[1]; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const ch = Array.from(text), step = Math.min(62, (h - 44) / ch.length);
      g.font = '900 ' + Math.round(Math.min(64, step * 1.02)) + 'px ' + JP_FONT;
      ch.forEach(function (c, i) {
        const y = 22 + step * (i + 0.5) + ((h - 44) - step * ch.length) / 2;
        if (c === 'ー' || c === '・') { g.save(); g.translate(w / 2, y); if (c === 'ー') g.rotate(Math.PI / 2); g.fillText(c, 0, 0); g.restore(); }
        else g.fillText(c, w / 2, y);
      });
    }, false);
  }
  function flagTextFor(land, regionId, r) {
    if (land === 'cherry') return 'さくらんぼ';
    if (land === 'grape' || land === 'grapehill') return r < 0.3 ? 'ワイン' : 'ぶどう';
    if (land === 'soba') return 'そば';
    if (land === 'field') return 'すいか';
    if (land === 'onsen') return '温泉';
    if (land === 'orchard') return ({ oe: 'ラ・フランス', sagae: r < 0.6 ? 'さくらんぼ' : 'りんご', yamanobe: 'ラ・フランス', nakayama: 'さくらんぼ' })[regionId] || 'りんご';
    if (land === 'mountain' || land === 'forest') return regionId === 'nishikawa' ? (r < 0.5 ? 'そば' : '直売所') : null;
    if (land === 'rice' || land === 'wind') return r < 0.5 ? 'つや姫' : '直売所';
    return null;
  }
  Renderer.flagTextFor = flagTextFor;

  // 名所カードの案内板（観光案内の茶色の板に、名所の絵と名前）。木の柱と小さな屋根つき。
  let boardSpotCache = null;
  function boardSpots() { return boardSpotCache || (boardSpotCache = (R13.signplan ? R13.signplan.boardSpots() : (R13.sights ? R13.sights.boardSpots(RT) : {}))); }
  function sightBoardTex(card) {
    const reg = RT.REGIONS.filter(function (r) { return r.id === card.region; })[0];
    return canvasTex('sightboard:' + card.id, 512, 400, function (g, w, h) {
      g.fillStyle = '#5b3d26'; roundRect(g, 0, 0, w, h, 18); g.fill();
      g.fillStyle = '#f4ead2'; roundRect(g, 10, 10, w - 20, h - 20, 12); g.fill();
      R13.sights.draw(g, card, 18, 18, w - 36, 286);
      g.fillStyle = '#6b4a2e'; g.fillRect(18, 304, w - 36, h - 322);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, card.name, w - 70, 50, 800); g.fillText(card.name, w / 2, 344);
      // 左上の札：「〇〇市の名所」
      const tag = reg.name + reg.muni + 'の名所';
      g.font = '800 24px ' + JP_FONT; const tw = g.measureText(tag).width + 26;
      g.fillStyle = '#b3261e'; roundRect(g, 18, 18, tw, 40, 8); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(tag, 31, 39);
    }, false);
  }
  function addSightBoard(group, s, card) {
    const W = 6.6, H = 5.15, base = 2.4;
    const lat = R13.signplan ? R13.signplan.latOf({ kind: 'board', s: s, side: -1, off: 4.6 }) : -(RT.halfWidth(s) + RT.SHOULDER + 4.6 + R13.sim.serviceDepth(s) * 6);
    const p = RT.pointAt(s, lat);
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = -p.h - 0.26;
    g.userData.sightBoard = card.id;                       // 少し道路のほうへ向ける
    const tex = sightBoardTex(card);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 }));
    board.userData.ownMat = true; board.position.y = base + H / 2; g.add(board);
    const wood = new THREE.MeshStandardMaterial({ color: 0x5b3d26, roughness: 0.85 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, H + 0.1, 0.12), wood);
    back.userData.ownMat = true; back.position.set(0, base + H / 2, -0.08); g.add(back);
    [-1, 1].forEach(function (sd) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, base + H + 0.6, 0.34), wood);
      post.position.set(sd * (W / 2 + 0.2), (base + H + 0.6) / 2, -0.08); g.add(post);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(W / 2 + 0.95, 0.16, 1.3), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.8 }));
      roof.userData.ownMat = true;
      roof.position.set(sd * (W / 4 + 0.22), base + H + 0.78, 0); roof.rotation.z = -sd * 0.3; g.add(roof);
    });
    group.add(g);
    return g;
  }
  Renderer.boardSpots = boardSpots;
  if (R13.sights) R13.sights.onPhoto = function (id) { delete texCache['sightboard:' + id]; };

  // トンネルの中（坑口の前後を含む）に標識を立てない。内側に当たる場合は出口の先か入口の手前へ移す。
  // target：その標識が案内している地点。出口の先に置けるならそちら、置けなければ入口の手前。
  function signOutsideTunnel(s, target) {
    for (const t of RT.TUNNELS) {
      if (s > t.start - 70 && s < t.end + 62) {
        const after = t.end + 66, before = t.start - 80;
        return (target == null || target - after >= 60) ? after : before;
      }
    }
    return s;
  }

  Renderer.signOutsideTunnel = signOutsideTunnel;
  // 中央線：はみ出し禁止区間＝オレンジの実線、片側2車線以上＝白の二重の破線（8m 引いて 2m あける）、片側1車線＝白の破線（5m／5m）
  //       車線境界線（同じ向きの車線の間）は細い白の破線（5m／5m・幅 13cm）
  function centerLineStyle(s) {
    if (RT.isOneWay(clampS(s))) return 'none';
    if (RT.isYellow(s)) return 'yellow';
    if (R13.city && R13.city.redBand && R13.city.redBand(s)) return 'none';   // 赤いカラー舗装の中央帯（city.js が両わきの白線ごと描く）
    return RT.lanesAt(clampS(s)) >= 2 ? 'wide' : 'dashed';
  }
  Renderer.centerLineStyle = centerLineStyle;
  Renderer.prototype._signs = function (group, s0, s1) {
    // 位置は signplan.js でまとめて決めてある（標識どうし・駐車帯・交差点・トンネルと重ならない）
    const posts = R13.signplan.near(s0 - 0.01, s1);
    posts.forEach(function (p) {
      if (p.s < s0 || p.s >= s1) return;
      const s = p.s, lat = R13.signplan.latOf(p);
      const d = p.data;
      switch (p.kind) {
        case 'region': {
          const r = d.r;
          const tex = signTex('region-' + r.id, 512, 256, function (g, w, h) {
            g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill();
            g.strokeStyle = '#ffffff'; g.lineWidth = 8; roundRect(g, 14, 14, w - 28, h - 28, 16); g.stroke();
            g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
            fitText(g, r.name + r.muni, w - 80, 110, 800); g.fillText(r.name + r.muni, w / 2, h * 0.42);
            fitText(g, r.en + (r.muni === '市' ? ' CITY' : ' TOWN'), w - 80, 40, 700); g.fillText(r.en + (r.muni === '市' ? ' CITY' : ' TOWN'), w / 2, h * 0.78);
          });
          addSign(group, s, lat, 3.6, 1.8, tex, 1.8, { legs: [-1.3, 1.3] });
          break;
        }
        case 'guide1k': {
          const r = d.r, km = Math.max(1, Math.round((r.start - s) / 100) / 10);
          const kmTxt = String(km), rd = RT.routeNoAt(s);     // 看板が立つ場所の道路の番号（山辺町・大江町では R458、庄内町では R47）
          const tex = signTex('guide-' + r.id + '-' + kmTxt + '-' + rd, 512, 256, function (g, w, h) {
            g.fillStyle = '#1a7a4a'; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
            g.fillStyle = '#fff'; g.textBaseline = 'middle';
            g.textAlign = 'left'; fitText(g, r.name, 250, 96, 800); g.fillText(r.name, 50, h * 0.42);
            g.font = '700 30px ' + JP_FONT; g.fillText(r.en, 52, h * 0.78);
            g.textAlign = 'right'; fitText(g, kmTxt, 120, 92, 800); g.fillText(kmTxt, w - 130, h * 0.45);
            g.font = '700 46px ' + JP_FONT; g.fillText('km', w - 50, h * 0.5);
            g.fillStyle = '#1f5fa8'; g.beginPath(); g.moveTo(w - 160, h - 70); g.lineTo(w - 40, h - 70); g.lineTo(w - 70, h - 20); g.lineTo(w - 130, h - 20); g.closePath(); g.fill();
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 34px sans-serif'; g.fillText(rd, w - 100, h - 45);
          });
          addSign(group, s, lat, 3.6, 1.8, tex, 2.4, { legs: [-1.4, 1.4] });
          break;
        }
        case 'shield':
          addSign(group, s, lat, 1.1, 1.1, routeShieldTex(RT.routeNoAt(s)), 2.2);
          break;
        case 'turnGuide':
          addSign(group, s, lat, 4.2, 2.6, turnGuideTex(d.t), 2.6, { legs: [-1.6, 1.6] });
          break;
        case 'curve':
          addSign(group, s, lat, 1.1, 1.75, curveSignTex(d.right, d.adv), 1.9);
          break;
        case 'chevron':
          addSign(group, s, lat, 0.62, 0.72, chevronTex(d.right), 0.9);
          break;
        case 'oneway':
          addSign(group, s, lat, 0.62, 1.0, signTex('oneway', 128, 208, function (g, w, h) {
            g.fillStyle = '#1f5fa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
            g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2 + 34, 62); g.lineTo(w / 2 + 13, 62); g.lineTo(w / 2 + 13, 140); g.lineTo(w / 2 - 13, 140); g.lineTo(w / 2 - 13, 62); g.lineTo(w / 2 - 34, 62); g.closePath(); g.fill();
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 24px ' + JP_FONT; g.fillText('一方通行', w / 2, 176);
          }), 2.4);
          break;
        case 'climb':
          addSign(group, s, lat, 3.0, 1.5, signTex('climb', 512, 256, function (g, W2, H2) {
            g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, W2 - 8, H2 - 8, 14); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, W2 - 24, H2 - 24, 10); g.stroke();
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
            fitText(g, '登坂車線', W2 - 60, 84, 900); g.fillText('登坂車線', W2 / 2, H2 * 0.4);
            fitText(g, '遅い車は左へ', W2 - 60, 40, 700); g.fillText('遅い車は左へ', W2 / 2, H2 * 0.76);
          }), 2.2, { legs: [-1.1, 1.1] });
          break;
        case 'camWarn': {
          const tex = signTex('cam', 512, 256, function (g, w, h) {
            g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, w - 8, h - 8, 14); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
            fitText(g, '自動速度取締', w - 70, 80, 800); g.fillText('自動速度取締', w / 2, h * 0.38);
            fitText(g, '実施中', w - 70, 76, 800); g.fillText('実施中', w / 2, h * 0.72);
          });
          addSign(group, s, lat, 2.6, 1.3, tex, 2.4, { legs: [-1, 1] });
          break;
        }
        case 'camUnit': {
          const pp = RT.pointAt(s, lat);
          const g = new THREE.Group(); g.position.set(pp.x, pp.y, pp.z); g.rotation.y = -pp.h;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 6.5, 8), new THREE.MeshStandardMaterial({ color: 0x9aa2a6, metalness: 0.5 }));
          pole.userData.ownMat = true; pole.position.y = 3.25; g.add(pole);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.2, 0.2), pole.material); arm.position.set(2.6, 6.4, 0); g.add(arm);
          const bx = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.7), new THREE.MeshStandardMaterial({ color: 0xe8e8e2 }));
          bx.userData.ownMat = true; bx.position.set(4.6, 6.0, 0); g.add(bx);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1, metalness: 0.9 }));
          lens.userData.ownMat = true; lens.position.set(4.6, 6.0, 0.36); g.add(lens);
          group.add(g);
          break;
        }
        case 'laneReduce': {
          const w = d.w, dist = Math.round((w.s - s) / 50) * 50;
          const tex = signTex('lanes-' + w.from + '-' + w.to + '-' + dist, 256, 320, function (g, W2) {
            g.save(); g.translate(W2 / 2, 128); g.rotate(Math.PI / 4);
            g.fillStyle = '#f5c518'; g.fillRect(-82, -82, 164, 164); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-74, -74, 148, 148);
            g.restore();
            g.fillStyle = '#111';
            g.fillRect(W2 / 2 + 6, 70, 12, 120);
            g.beginPath(); g.moveTo(W2 / 2 - 40, 190); g.lineTo(W2 / 2 - 28, 190); g.lineTo(W2 / 2 - 6, 120); g.lineTo(W2 / 2 - 6, 70); g.lineTo(W2 / 2 - 18, 70); g.lineTo(W2 / 2 - 18, 118); g.closePath(); g.fill();
            g.fillStyle = '#ffffff'; g.fillRect(16, 262, W2 - 32, 50); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(16, 262, W2 - 32, 50);
            g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '車線減少 ' + dist + 'm', W2 - 50, 34, 800); g.fillText('車線減少 ' + dist + 'm', W2 / 2, 288);
          });
          addSign(group, s, lat, 1.3, 1.62, tex, 1.8);
          break;
        }
        case 'nopass': {
          const tex = signTex('nopass', 256, 320, function (g, W2) {
            g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W2 / 2, 128, 112, 0, Math.PI * 2); g.fill();
            g.strokeStyle = '#d32020'; g.lineWidth = 24; g.beginPath(); g.arc(W2 / 2, 128, 100, 0, Math.PI * 2); g.stroke();
            g.fillStyle = '#1f5fa8'; g.beginPath(); g.arc(W2 / 2, 128, 86, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#fff'; g.fillRect(W2 / 2 - 6, 60, 12, 110);
            g.beginPath(); g.moveTo(W2 / 2 + 20, 70); g.lineTo(W2 / 2 + 50, 120); g.lineTo(W2 / 2 + 30, 120); g.lineTo(W2 / 2 + 30, 180); g.lineTo(W2 / 2 + 10, 180); g.lineTo(W2 / 2 + 10, 120); g.lineTo(W2 / 2 - 10, 120); g.closePath(); g.fill();
            g.strokeStyle = '#d32020'; g.lineWidth = 12; g.beginPath(); g.moveTo(W2 / 2 - 60, 190); g.lineTo(W2 / 2 + 60, 66); g.stroke();
            g.fillStyle = '#ffffff'; g.fillRect(16, 262, W2 - 32, 50); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(16, 262, W2 - 32, 50);
            g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'はみ出し禁止', W2 - 50, 34, 800); g.fillText('はみ出し禁止', W2 / 2, 288);
          });
          addSign(group, s, lat, 1.0, 1.25, tex, 2.0);
          break;
        }
        case 'svc': {
          const st = d.st, dd = Math.round((st.s - s) / 10) * 10;          // 実際に立てた位置からの残り距離
          const isEki = st.type === 'eki';
          const tex = signTex('svc-' + st.id + '-' + dd, 512, 256, function (g, w, h) {
            g.fillStyle = isEki ? '#1f5fa8' : '#1a7a4a'; roundRect(g, 4, 4, w - 8, h - 8, 16); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
            if (isEki) { fitText(g, '道の駅', w - 60, 44, 700); g.fillText('道の駅', w / 2, 52); fitText(g, st.short, w - 60, 72, 800); g.fillText(st.short, w / 2, 120); }
            else { fitText(g, '⛽ ' + st.name, w - 60, 62, 800); g.fillText('⛽ ' + st.name, w / 2, 90); }
            fitText(g, '左側 ' + dd + 'm 先', w - 60, 46, 700); g.fillText('左側 ' + dd + 'm 先', w / 2, 196);
          });
          addSign(group, s, lat, 3.2, 1.6, tex, 2.4, { legs: [-1.2, 1.2] });
          break;
        }
        case 'dist': {
          const r = d.r, rows = distSignRows(d.i, s);
          if (!rows.length) break;
          const key = rows.map(function (x) { return x.km; }).join('-');
          const tex = signTex('dist-' + r.id + '-' + key, 512, 96 * rows.length + 28, function (g, w, h) {
            g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, w - 8, h - 8, 16); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
            g.fillStyle = '#fff'; g.textBaseline = 'middle';
            rows.forEach(function (row, j) {
              const y = 14 + 96 * j + 48;
              g.textAlign = 'left'; fitText(g, row.name, 190, 62, 800); g.fillText(row.name, 40, y - 8);
              g.font = '700 20px ' + JP_FONT; g.fillText(row.en, 42, y + 32);
              g.textAlign = 'right'; g.font = '800 66px ' + JP_FONT; g.fillText(String(row.km), w - 112, y);
              g.font = '700 34px ' + JP_FONT; g.fillText('km', w - 40, y + 10);
              if (j) { g.fillRect(34, 14 + 96 * j, w - 68, 3); }
            });
          });
          const hh = 3.4 * (96 * rows.length + 28) / 512;
          addSign(group, s, lat, 3.4, hh, tex, 2.5, { legs: [-1.3, 1.3] });
          break;
        }
        case 'river': {
          const rv = d.rv;
          const tex = signTex('river-' + rv.name, 512, 200, function (g, w, h) {
            g.fillStyle = '#1f5fa8'; roundRect(g, 4, 4, w - 8, h - 8, 14); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; roundRect(g, 12, 12, w - 24, h - 24, 10); g.stroke();
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
            fitText(g, rv.name, w - 70, 84, 800); g.fillText(rv.name, w / 2, h * 0.42);
            fitText(g, rv.en, w - 70, 34, 700); g.fillText(rv.en, w / 2, h * 0.8);
          });
          addSign(group, s, lat, 2.8, 1.1, tex, 2.2, { legs: [-1.1, 1.1] });
          break;
        }
        case 'board':
          addSightBoard(group, s, d.card);
          break;
      }
    });
    // 沿線の目印（RT.LANDMARKS）
    const LM = RT.LANDMARKS;
    const self = this;
    LM.forEach(function (l) { if (l.s >= s0 && l.s < s1) self._landmark(group, l); });
  };

  Renderer.prototype._landmark = function (group, l) {
    const p = RT.pointAt(l.s, l.lat);
    const g = new THREE.Group(); g.position.set(p.x, p.y - 0.1, p.z); g.rotation.y = -p.h;
    const own = function (m) { m.userData.ownMat = true; return m; };
    const season = this.season, winter = season === 'winter';
    if (l.kind === 'castle') {
      // 天守風の建物（ゲーム用の造形）
      const wallM = own(new THREE.MeshLambertMaterial({ color: 0xf2efe6 })), roofM = own(new THREE.MeshLambertMaterial({ color: winter ? 0xe9edf1 : 0x3b4650 }));
      const base = new THREE.Mesh(new THREE.BoxGeometry(26, 6, 22), own(new THREE.MeshLambertMaterial({ color: 0x8b8578 }))); base.position.y = 3; g.add(base);
      [[16, 5, 14], [12, 4.5, 10], [8, 4, 7]].forEach(function (d, i) {
        const y = 6 + i * 6.2;
        const w = new THREE.Mesh(new THREE.BoxGeometry(d[0], d[1], d[2]), wallM); w.position.y = y + d[1] / 2; g.add(w);
        const r = new THREE.Mesh(new THREE.ConeGeometry(d[0] * 0.82, 2.6, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.z = d[2] / d[0]; r.position.y = y + d[1] + 1.1; g.add(r);
      });
    } else if (l.kind === 'koma') {
      // 大きな将棋駒のモニュメント
      const shape = new THREE.Shape();
      shape.moveTo(-3, 0); shape.lineTo(3, 0); shape.lineTo(2.3, 6.2); shape.lineTo(0, 7.6); shape.lineTo(-2.3, 6.2); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
      const tex = signTex('koma', 256, 320, function (gg, w, h) {
        gg.fillStyle = '#e8c27a'; gg.fillRect(0, 0, w, h);
        gg.fillStyle = '#1a1a1a'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '900 110px ' + JP_FONT; gg.fillText('王', w / 2, h * 0.36); gg.fillText('将', w / 2, h * 0.72);
      });
      const front = own(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })), side = own(new THREE.MeshStandardMaterial({ color: 0xd8b06a, roughness: 0.5 }));
      geo.computeBoundingBox();
      const uv = geo.attributes.uv, pos = geo.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 3) / 6, pos.getY(i) / 7.6);
      const m = new THREE.Mesh(geo, [front, side]); m.position.set(0, 1.4, 0); m.rotation.y = Math.PI / 2 - 0.6; m.castShadow = true;
      g.add(m);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 4), own(new THREE.MeshLambertMaterial({ color: 0x8e8a82 }))); ped.position.y = 0.7; g.add(ped);
    } else if (l.kind === 'suika') {
      const tex = canvasTex('suika', 256, 128, function (gg, w, h) {
        gg.fillStyle = '#2f7a2c'; gg.fillRect(0, 0, w, h);
        gg.fillStyle = '#123d14'; for (let x = 0; x < w; x += 32) { gg.beginPath(); for (let y = 0; y <= h; y += 8) gg.lineTo(x + 8 * Math.sin(y / 9), y); gg.lineTo(x + 12, h); gg.lineTo(x + 12, 0); gg.fill(); }
      }, true);
      const m = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), own(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })));
      m.scale.y = 0.88; m.position.y = 2.8; m.castShadow = true; g.add(m);
    } else if (l.kind === 'tower') {
      // 駅前の高層ビル（遠景）
      const m = new THREE.Mesh(new THREE.BoxGeometry(24, 108, 24), this.mats.bldg); m.position.y = 54; g.add(m);
      const top = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 14), own(new THREE.MeshLambertMaterial({ color: 0xb9c3cc }))); top.position.y = 112; g.add(top);
    } else if (l.kind === 'skytower') {
      // 田園の中に1棟だけ建つ高層マンション
      const body = own(new THREE.MeshLambertMaterial({ color: 0xe9e4d8, map: windowTex() }));
      const m = new THREE.Mesh(new THREE.BoxGeometry(20, 128, 20), body); m.position.y = 64; g.add(m);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), own(new THREE.MeshLambertMaterial({ color: 0xcfc8b8 }))); cap.position.y = 131.5; g.add(cap);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 30), own(new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }))); pod.position.y = 3; g.add(pod);
    } else if (l.kind === 'kencho') {
      // 県庁舎：横に長い高層の庁舎と低層棟
      const body = own(new THREE.MeshLambertMaterial({ color: 0xe6e2d8, map: windowTex() }));
      const m = new THREE.Mesh(new THREE.BoxGeometry(20, 62, 52), body); m.position.set(14, 31, 0); g.add(m);
      const low = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 70), body); low.position.set(4, 7, 0); g.add(low);
      const top = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 20), own(new THREE.MeshLambertMaterial({ color: 0xbfc5c8 }))); top.position.set(14, 65, 0); g.add(top);
    } else if (l.kind === 'hospital') {
      const body = own(new THREE.MeshLambertMaterial({ color: 0xf0ebe0, map: windowTex() }));
      const m = new THREE.Mesh(new THREE.BoxGeometry(26, 34, 64), body); m.position.set(-12, 17, 0); g.add(m);
      const w2 = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 30), body); w2.position.set(-18, 9, 46); g.add(w2);
      const top = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 12), own(new THREE.MeshLambertMaterial({ color: 0xc8ccd0 }))); top.position.set(-12, 36.5, 0); g.add(top);
    } else if (l.kind === 'mount') {
      // 沿線の山（千歳山・舞鶴山・甑岳）
      const pal = {
        pine:   { spring: 0x3f6a3c, summer: 0x2f5a30, autumn: 0x456a38, winter: 0xc9d6d4 },
        sakura: { spring: 0xf0bfd0, summer: 0x4a8a3a, autumn: 0xb8843a, winter: 0xe6ecef },
        wood:   { spring: 0x7fa85a, summer: 0x3f7a34, autumn: 0x7d8a48, winter: 0xe9eef2 }
      }[l.col || 'wood'];
      // 丸みのある里山：裾はなだらか、尾根と沢の起伏。樹冠の質感で森にする
      const NA = 40, NR = 12, pos = [], uv = [], cl = [], ix = [], tintC = new THREE.Color(pal[season] || pal.autumn), can = R13.landscape ? R13.landscape.seasonMats(season).canopy : null;
      const dark = winter ? 0.8 : 0.46, mixT = l.col === 'sakura' && season === 'spring' ? 0.7 : 0.16;
      const surf = function (t, an) {
        const rr = l.r * 1.18 * t * (1 + 0.10 * Math.sin(an * 3 + l.s) + 0.06 * Math.sin(an * 7 + l.s * 0.3));
        const fold = 1 + 0.12 * Math.sin(an * 5 + l.s * 0.7) * Math.sin(t * Math.PI), y = l.h * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, t)), 0.86) * fold - 5;
        return [Math.cos(an) * rr, y, Math.sin(an) * rr];
      };
      for (let r = 0; r <= NR; r++) for (let a = 0; a <= NA; a++) {
        const sp = surf(r / NR, a / NA * Math.PI * 2), x = sp[0], y = sp[1], z = sp[2]; pos.push(x, y, z); uv.push((x + y * 0.5) / 34, (z + y * 0.5) / 34);
        const n = dark * (0.8 + 0.4 * hash(r * 3.1 + (a % NA) * 7.7)), px = l.col === 'sakura' && hash(r * 5.3 + (a % NA) * 1.9) < 0.55 ? mixT : 0.12;
        cl.push(n * (1 - px + px * tintC.r * 2.2), n * (1 - px + px * tintC.g * 2.2), n * (1 - px + px * tintC.b * 2.2));
        if (r < NR && a < NA) { const q = r * (NA + 1) + a; ix.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.setIndex(ix); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, can || own(new THREE.MeshLambertMaterial({ vertexColors: true }))); g.add(m);
      if (R13.gassan) R13.gassan.hillTrees(this, g, l, surf);
    } else if (l.kind === 'nabe') {
      // 馬見ヶ崎川の河川敷にある、日本一の芋煮会の大鍋
      const iron = own(new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.55, metalness: 0.6 }));
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 2.7, 1.7, 20, 1, true), iron); pot.material.side = THREE.DoubleSide; pot.position.y = 2.35; g.add(pot);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(2.7, 20), iron); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 1.52; g.add(bottom);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.12, 6, 24), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 3.2; g.add(rim);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 1.5, 12), own(new THREE.MeshLambertMaterial({ color: 0x8e8a82 }))); base.position.y = 0.75; g.add(base);
    } else if (l.kind === 'overbridge') {
      // 国道13号をまたぐ連絡橋（道の駅むらやま）
      const hw = RT.halfWidth(l.s) + RT.SHOULDER;
      const conc = own(new THREE.MeshLambertMaterial({ color: 0xd9d6cc })), glass = own(new THREE.MeshLambertMaterial({ color: 0x9fb8c6 }));
      const x0 = -(hw + 17), x1 = hw + 9, len = x1 - x0, cx = (x0 + x1) / 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, 4.2), conc); deck.position.set(cx, 6.3, 0); deck.castShadow = true; g.add(deck);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 2.3, 4.0), glass); wall.position.set(cx, 7.75, 0); g.add(wall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.35, 4.8), own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef2f5 : 0x8b3a30 }))); roof.position.set(cx, 9.1, 0); g.add(roof);
      [x0 - 2.5, x1 + 2.5].forEach(function (x) {
        const tw = new THREE.Mesh(new THREE.BoxGeometry(5.5, 10.5, 6.5), conc); tw.position.set(x, 5.25, 0); tw.castShadow = true; g.add(tw);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.6, 4), roof.material); cap.rotation.y = Math.PI / 4; cap.position.set(x, 11.8, 0); g.add(cap);
      });
    } else if (l.kind === 'jizo') {
      // 猿羽根峠の地蔵堂（トンネルの上の山に建つ）
      const gy = 15.2;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.6, 5.5), own(new THREE.MeshLambertMaterial({ color: 0x7a4a34 }))); hall.position.set(23, gy + 1.8, 0); g.add(hall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3.0, 4), own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef2f5 : 0x8a2f2a }))); roof.rotation.y = Math.PI / 4; roof.position.set(23, gy + 5.1, 0); g.add(roof);
    } else if (l.kind === 'para') {
      // パラグライダー（ゆっくり漂う）
      const gl = [];
      [[-10, 40, -110, 0xd8322b], [22, 50, -20, 0xf2c230], [-46, 60, 70, 0x2f7fd0]].forEach(function (q, i) {
        const pg = new THREE.Group();
        const wing = new THREE.Mesh(new THREE.SphereGeometry(4.6, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3), own(new THREE.MeshLambertMaterial({ color: q[3], side: THREE.DoubleSide })));
        wing.scale.set(1, 0.5, 0.42); wing.position.y = -1.6; pg.add(wing);
        const pilot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), own(new THREE.MeshLambertMaterial({ color: 0x30343a }))); pilot.position.y = -5.2; pg.add(pilot);
        pg.position.set(q[0], q[1], q[2]); pg.userData.base = q; pg.userData.i = i;
        g.add(pg); gl.push(pg);
      });
      g.userData.anim = function (time) {
        gl.forEach(function (pg) { const q = pg.userData.base, i = pg.userData.i;
          pg.position.set(q[0] + Math.cos(time * 0.22 + i * 2.1) * 9, q[1] + Math.sin(time * 0.35 + i * 1.3) * 3.5, q[2] + Math.sin(time * 0.17 + i) * 12);
          pg.rotation.y = Math.sin(time * 0.2 + i) * 0.6; });
      };
    } else if (l.kind === 'plane') {
      // 旅客機（山形空港は国道13号の西側。滑走路は国道とほぼ並行）
      const white = own(new THREE.MeshLambertMaterial({ color: 0xf4f6f8 })), blue = own(new THREE.MeshLambertMaterial({ color: 0x1f5fa8 }));
      const pl = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 30, 10), white); body.rotation.x = Math.PI / 2; pl.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.5, 10), white); nose.rotation.x = -Math.PI / 2; nose.position.z = -17.2; pl.add(nose);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 5), white); wing.position.set(0, -0.6, 0); pl.add(wing);
      const tailW = new THREE.Mesh(new THREE.BoxGeometry(11, 0.4, 3), white); tailW.position.set(0, 0.4, 13.5); pl.add(tailW);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, 4.5), blue); fin.position.set(0, 3.2, 13.2); pl.add(fin);
      g.add(pl);
      g.userData.anim = function (time) {
        const u = (time * 0.028) % 1;                         // 約36秒で1回
        const z = 700 - u * 1700;
        pl.position.set(0, 26 + (700 - z) * 0.16, z);
        pl.rotation.x = 0.16;
      };
      g.userData.anim(0);
    } else if (l.kind === 'imoni') {
      // 秋の芋煮会：河川敷のブルーシート、テント、鍋（秋だけ）
      if (season === 'autumn') {
        const tarp = own(new THREE.MeshLambertMaterial({ color: 0x2f6fc0 })), tent = own(new THREE.MeshLambertMaterial({ color: 0xf4f4f0 })), pot = own(new THREE.MeshLambertMaterial({ color: 0x2c2f33 }));
        const smoke = own(new THREE.MeshLambertMaterial({ color: 0xe6e8ea, transparent: true, opacity: 0.55 }));
        const puffs = [];
        [[0, 0], [-9, 5], [-17, -3], [-26, 4]].forEach(function (q, i) {
          const sheet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 3.4), tarp); sheet.position.set(q[0], 0.08, q[1]); g.add(sheet);
          const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.5, 10), pot); p2.position.set(q[0] + 2.9, 0.45, q[1]); g.add(p2);
          const pf = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), smoke); pf.position.set(q[0] + 2.9, 1.4, q[1]); pf.userData.i = i; g.add(pf); puffs.push(pf);
          if (i % 2 === 0) {
            const tb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 3.2), tent); tb.position.set(q[0] - 4.2, 2.3, q[1]); g.add(tb);
            const tc = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 4), tent); tc.rotation.y = Math.PI / 4; tc.position.set(q[0] - 4.2, 2.9, q[1]); g.add(tc);
            [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(function (c) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 0.08), tent); leg.position.set(q[0] - 4.2 + c[0], 1.15, q[1] + c[1]); g.add(leg); });
          }
        });
        g.userData.anim = function (time) { puffs.forEach(function (pf) { const u = (time * 0.35 + pf.userData.i * 0.37) % 1; pf.position.y = 1.2 + u * 3.2; pf.scale.setScalar(0.7 + u * 1.3); }); };
      }
    } else if (l.kind === 'hanagasa') {
      // 花笠のモニュメント（ゲーム用の造形）
      const straw = own(new THREE.MeshLambertMaterial({ color: winter ? 0xf0f2f4 : 0xe6cf86, side: THREE.DoubleSide })), red = own(new THREE.MeshLambertMaterial({ color: 0xd8322b }));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5, 8), this.mats.metal); pole.position.y = 2.5; g.add(pole);
      const hat = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.7, 0.95, 20, 1, true), straw); hat.add(cone);
      for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), red); const a = i / 6 * Math.PI * 2; f.position.set(Math.cos(a) * 1.75, -0.02, Math.sin(a) * 1.75); hat.add(f); }
      hat.position.y = 5.4; hat.rotation.set(0.5, 0, -0.25); g.add(hat);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 2.4), own(new THREE.MeshLambertMaterial({ color: 0x8e8a82 }))); ped.position.y = 0.4; g.add(ped);
    } else if (l.kind === 'megami') {
      // 国宝の土偶「縄文の女神」をかたどったモニュメント（ゲーム用の造形）
      const clay = own(new THREE.MeshLambertMaterial({ color: 0xb37a52 }));
      const ped = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 3), own(new THREE.MeshLambertMaterial({ color: 0x8e8a82 }))); ped.position.y = 0.6; g.add(ped);
      const fig = new THREE.Group();
      const legs = new THREE.Mesh(taperedBox(1.5, 2.9, 1.1, 0.72, 0.8, 0), clay); legs.position.y = 1.45; fig.add(legs);
      const hip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 1.9), clay); hip.position.set(0, 3.2, 0.42); fig.add(hip);
      const torso = new THREE.Mesh(taperedBox(1.2, 1.7, 0.45, 1.5, 1, 0), clay); torso.position.set(0, 4.4, 0); fig.add(torso);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 0.5), clay); sh.position.set(0, 5.4, 0); fig.add(sh);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 14, 1, false, 0, Math.PI), clay); head.rotation.set(Math.PI / 2, 0, Math.PI / 2); head.position.set(0, 5.6, 0); fig.add(head);
      fig.position.y = 1.2; fig.rotation.y = -Math.PI / 2 + 0.5; fig.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      g.add(fig);
    } else if (l.kind === 'bunshokan') {
      // 文翔館（旧山形県庁舎）：七日町通りを北へ進んだ正面。石張りの洋館と中央の時計塔（ゲーム用の造形）
      const t0 = RT.TURNS[0], a = RT.pointAt(t0.start - 4, 0), h0 = a.h;
      g.position.set(a.x + Math.sin(h0) * 58, a.y - 0.1, a.z - Math.cos(h0) * 58); g.rotation.y = -h0;
      if (R13.city && R13.city.bunshokanAt) { const q = R13.city.bunshokanAt(); g.position.set(q.x, q.y, q.z); }
      if (R13.city && R13.city.bunshokan) { R13.city.bunshokan(g, { self: this, winter: winter, own: own, globe: this.mats.globe }); group.add(g); return; }
      const stone = own(new THREE.MeshLambertMaterial({ color: winter ? 0xe7e3da : 0xdcd3c0 })), slate = own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef2f5 : 0x4a4f57 }));
      const trim = own(new THREE.MeshLambertMaterial({ color: 0xf3efe6 })), glass = own(new THREE.MeshLambertMaterial({ color: 0x3a4652 }));
      const body = new THREE.Mesh(new THREE.BoxGeometry(64, 15, 20), stone); body.position.set(0, 7.5, -10); body.castShadow = true; g.add(body);
      [-1, 1].forEach(function (sd) { const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 24), stone); wing.position.set(sd * 28, 8, -10); g.add(wing);
        const wr = new THREE.Mesh(new THREE.ConeGeometry(9.5, 5, 4), slate); wr.rotation.y = Math.PI / 4; wr.scale.set(1, 1, 1.4); wr.position.set(sd * 28, 18.5, -10); g.add(wr); });
      const roof = new THREE.Mesh(roofGeom(20, 46, 5), slate); roof.position.set(0, 15, -10); g.add(roof);
      for (let i = 0; i < 2; i++) for (let x = -24; x <= 24; x += 4) { if (Math.abs(x) < 6) continue; const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.2), glass); w.position.set(x, 4.2 + i * 5.6, 0.05); g.add(w); }
      const porch = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 6), trim); porch.position.set(0, 4, 2.5); g.add(porch);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 30, 8), stone); tower.position.set(0, 15, -6); tower.castShadow = true; g.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(6.4, 7, 4), slate); cap.rotation.y = Math.PI / 4; cap.position.set(0, 33.5, -6); g.add(cap);
      const clockTex = signTex('bunsho-clock', 128, 128, function (gg, w, hh) {
        gg.fillStyle = '#f6f3ea'; gg.beginPath(); gg.arc(64, 64, 60, 0, 6.283); gg.fill(); gg.strokeStyle = '#222'; gg.lineWidth = 5; gg.stroke();
        gg.lineWidth = 6; gg.beginPath(); gg.moveTo(64, 64); gg.lineTo(64, 22); gg.moveTo(64, 64); gg.lineTo(92, 74); gg.stroke();
      });
      const clock = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), own(new THREE.MeshLambertMaterial({ map: clockTex }))); clock.position.set(0, 25, -1.95); g.add(clock);
      const plaza = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef1f4 : 0xb9b2a2 }))); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.12, 13); g.add(plaza);
      const lawn = own(new THREE.MeshLambertMaterial({ color: winter ? 0xf2f5f8 : 0x5d8a3c }));
      [-1, 1].forEach(function (sd) { const l2 = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), lawn); l2.rotation.x = -Math.PI / 2; l2.position.set(sd * 21, 0.16, 15); g.add(l2); });
    } else if (l.kind === 'fountain') {
      // 月山湖大噴水：湖面から高く噴き上がる（実際の打ち上げ高は 112 m）
      const wm = own(new THREE.MeshLambertMaterial({ color: 0xf4f8fb, transparent: true, opacity: 0.7, depthWrite: false }));
      const col = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 7, 1, 14, 1, true), wm); g.add(col);
      const mist = new THREE.Mesh(new THREE.SphereGeometry(16, 12, 8), own(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }))); g.add(mist);
      g.position.y += -0.95 + 0.1;
      g.userData.anim = function (time) {
        const u = 0.82 + 0.18 * Math.sin(time * 0.35), H = 104 * u;
        col.scale.set(1, H, 1); col.position.y = H / 2; mist.position.y = H + 2; mist.scale.setScalar(0.8 + 0.25 * Math.sin(time * 1.3));
      };
      g.userData.anim(0);
    } else if (l.kind === 'windmill') {
      // 庄内町の田んぼの中の大きな風車
      const white = own(new THREE.MeshLambertMaterial({ color: 0xf2f4f5 }));
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.9, 52, 12), white); tower.position.y = 26; tower.castShadow = true; g.add(tower);
      const nac = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 6.5), white); nac.position.set(0, 53, 0); g.add(nac);
      const rotor = new THREE.Group(); rotor.position.set(0, 53, -3.6); g.add(rotor);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 24, 0.35), white); b.position.y = 12.5; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / 3; arm.add(b); rotor.add(arm); }
      g.rotation.y += 0.9;
      const ph = l.s * 0.01;
      g.userData.anim = function (time) { rotor.rotation.z = time * 0.9 + ph; };
    } else if (l.kind === 'sankyo') {
      // 山居倉庫：白壁と黒い屋根の米蔵が並び、背後にケヤキ並木（遠景）
      const wall = own(new THREE.MeshLambertMaterial({ color: 0xece8de })), roofM = own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef2f5 : 0x2e2c2a })), keyaki = own(new THREE.MeshLambertMaterial({ color: season === 'autumn' ? 0xc8862a : (winter ? 0xb0a89a : 0x3f6f30) }));
      for (let i = 0; i < 9; i++) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(11, 6, 16), wall); w.position.set(0, 3, -60 + i * 15); g.add(w);
        const r = new THREE.Mesh(roofGeom(11, 16, 3.4), roofM); r.position.set(0, 6, -60 + i * 15); g.add(r);
        const t = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), keyaki); t.scale.y = 1.3; t.position.set(-11, 8, -60 + i * 15); g.add(t);
      }
    } else if (l.kind === 'futami') {
      // 出羽二見：夫婦岩としめ縄
      const rock = own(new THREE.MeshLambertMaterial({ color: winter ? 0x7d8288 : 0x58534b, flatShading: true }));
      const a2 = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), rock); a2.scale.set(1, 2.1, 1); a2.position.set(-5, 5, 0); g.add(a2);
      const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rock); b2.scale.set(1, 1.6, 1); b2.position.set(5, 3.4, 0); g.add(b2);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 9.5, 6), own(new THREE.MeshLambertMaterial({ color: 0xd9c48a }))); rope.rotation.z = Math.PI / 2 - 0.12; rope.position.set(0, 6.4, 0); g.add(rope);
      g.position.y += -2.6;
    } else if (l.kind === 'rakan') {
      // 十六羅漢岩：海岸の岩に刻まれた磨崖仏（ゲーム用の造形。実際は 22 体）
      g.userData.lightUp = [g.position.y - 2, 6, 0xffc880, 2.6];
      if (R13.rakan) R13.rakan(this, g); else {
      const rock = own(new THREE.MeshLambertMaterial({ color: winter ? 0x80858a : 0x5a554d, flatShading: true })), fig = own(new THREE.MeshLambertMaterial({ color: 0x8a7d66 }));
      [[0, 0, 7, 1.2], [-9, 3, 5, 1], [8, -2, 6, 0.9], [-3, -8, 4.5, 0.8], [12, 6, 4, 0.7]].forEach(function (q) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(q[2], 0), rock); m.scale.y = q[3]; m.position.set(q[0], q[2] * q[3] * 0.55, q[1]); g.add(m);
      });
      for (let i = 0; i < 12; i++) {
        const a3 = i / 12 * Math.PI * 1.6 - 0.4, r3 = 5.6 + (i % 3) * 0.6;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.6, 8), fig); body.position.set(Math.cos(a3) * r3, 2.2 + (i % 4) * 0.9, Math.sin(a3) * r3); g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), fig); head.position.set(body.position.x, body.position.y + 1.1, body.position.z); g.add(head);
      }
      }
      g.position.y += -2.4;
    } else if (l.kind === 'goalpark') {
      // 十六羅漢岩の高台の駐車場（ゴール）：日本海を見下ろす
      // 舗装・区画線・芋煮会のテントは imoni-view.js
      const railM = own(new THREE.MeshLambertMaterial({ color: 0x8a6a48 }));
      const rail = new THREE.Mesh(new THREE.BoxGeometry(32, 0.18, 0.18), railM); rail.position.set(0, 1.65, -(RT.ROAD_END - RT.TOTAL) - 1); g.add(rail);
      for (let x = -15; x <= 15; x += 3) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 0.2), railM); post.position.set(x, 1.15, -(RT.ROAD_END - RT.TOTAL) - 1); g.add(post); }
      const tex = signTex('goal-park', 512, 256, function (gg, w, hh) {
        gg.fillStyle = '#5b3d26'; roundRect(gg, 0, 0, w, hh, 18); gg.fill(); gg.fillStyle = '#f4ead2'; roundRect(gg, 10, 10, w - 20, hh - 20, 12); gg.fill();
        gg.fillStyle = '#3a2a1c'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        fitText(gg, '十六羅漢岩', w - 60, 92, 900); gg.fillText('十六羅漢岩', w / 2, hh * 0.38);
        fitText(gg, 'P 駐車場　The Road to YUZA', w - 60, 34, 800); gg.fillText('P 駐車場　The Road to YUZA', w / 2, hh * 0.76);
      });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), own(new THREE.MeshLambertMaterial({ map: tex }))); board.position.set(-15, 2.9, -13); board.rotation.y = 0.5; g.add(board);
      [-1, 1].forEach(function (sd) { const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), railM); p2.position.set(-15 + sd * 2.0 * Math.cos(0.5), 1.1, -13 - sd * 2.0 * Math.sin(0.5)); g.add(p2); });
    } else if (l.kind === 'sobahouse') {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 8), own(new THREE.MeshLambertMaterial({ color: 0x6b4a32 }))); wall.position.y = 2; g.add(wall);
      const roof = new THREE.Mesh(roofGeom(8, 12, 4.5), own(new THREE.MeshLambertMaterial({ color: winter ? 0xeef2f5 : 0xc9b27a })));
      roof.rotation.y = Math.PI / 2; roof.position.y = 4; g.add(roof);
    }
    if (l.kind === 'hanagasa' || l.kind === 'megami') g.scale.setScalar(1.5);
    if (g.userData.anim) { this.anims.add(g); }
    group.add(g);
  };

  Renderer.prototype._signalObject = function (group, sg) {
    const M = this.mats;
    const parts = [];
    const mk = function (s, side) {
      // side -1: ours (left pole, arm over our lanes, faces us); +1 oncoming
      const hw = side < 0 ? RT.halfWidth(sg.s) : RT.halfWidthR(sg.s);
      const lat = side * (hw + RT.SHOULDER + 0.5);
      const p = RT.pointAt(s, lat);
      const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = -p.h + (side > 0 ? Math.PI : 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 6.2, 8), M.metal); pole.position.y = 3.1; g.add(pole);
      const armLen = hw + 1.2;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, armLen, 6), M.metal);
      arm.rotation.z = Math.PI / 2; arm.position.set(armLen / 2, 5.9, 0); g.add(arm);
      const head = new THREE.Group(); head.position.set(Math.min(armLen - 0.4, hw * 0.75 + 0.6), 5.6, 0); g.add(head);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.5, 0.3), M.dark); head.add(box);
      const visorG = new THREE.CircleGeometry(0.17, 14);
      const lamps = [];
      [-0.45, 0, 0.45].forEach(function (x) {
        const l = new THREE.Mesh(visorG, M.lampOff); l.position.set(x, 0, 0.16); head.add(l); lamps.push(l);
      });
      // rotation so +x arm extends over road (to the right of a pole on the left side)
      group.add(g);
      parts.push(lamps);
    };
    if (sg.turn) mk(sg.s + 7, -1);                  // 右左折の交差点：停止線の先の左側に1基
    else {
      mk(sg.s + 22.5, -1);
      if (RT.halfWidthR(sg.s) > 0.5) mk(sg.s + 0.5, 1);
    }
    const self = this;
    this._signals = this._signals || [];
    this._signals.push({ sg: sg, lamps: parts, group: group });
  };

  Renderer.prototype._stationObject = function (group, st) {
    const hw = RT.halfWidth(st.s);
    const own = function (m) { m.userData.ownMat = true; return m; };
    const p = RT.pointAt(st.s, -(hw + 22));
    const g = new THREE.Group(); g.position.set(p.x, p.y - 0.1, p.z); g.rotation.y = -p.h;
    // lot
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(26, 120), this.mats.bay); lot.rotation.x = -Math.PI / 2; lot.position.set(4, 0.06, 0); lot.receiveShadow = true; g.add(lot);
    if (st.type === 'eki') {
      const wallM = own(new THREE.MeshLambertMaterial({ color: 0xf1ebdc })), woodM = own(new THREE.MeshLambertMaterial({ color: 0x8a5a36 }));
      const kit = R13.townscape && R13.townscape.has('eki');
      if (kit) {                                                      // 木の柱の並ぶ軒と切妻の玄関（townscape.js）
        g.add(R13.townscape.single('eki', { o: { x: 0.4, y: 0.06, z: 0 }, x: [0, -1], y: [-1, 0] }, null, this.season === 'winter' ? 0xe9edf2 : [0x47525c, 0x5a3c2c, 0x3c5a50, 0x6a2c24][Math.floor(st.s / 1000) % 4]));
        const nt = signTex('ekiname-' + st.id, 768, 112, function (gg, w, h) { gg.fillStyle = '#4a3020'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#d8b880'; gg.lineWidth = 5; gg.strokeRect(6, 6, w - 12, h - 12); gg.fillStyle = '#fbf0d2'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; fitText(gg, st.name, w - 60, 76, 900); gg.fillText(st.name, w / 2, h / 2 + 3); });
        const nb = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 0.86), own(new THREE.MeshStandardMaterial({ map: nt, roughness: 0.7 }))); nb.position.set(0.4 + 3.80, 4.28, 0); nb.rotation.y = Math.PI / 2; g.add(nb);
      } else {
        const b = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 34), wallM); b.position.set(-4, 2.5, 0); b.castShadow = true; g.add(b);
        const roof = new THREE.Mesh(roofGeom(14, 34, 3.6), own(new THREE.MeshLambertMaterial({ color: 0x4a5560 }))); roof.position.set(-4, 5, 0); g.add(roof);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 34), woodM); beam.position.set(3.2, 4.2, 0); g.add(beam);
      }
      // tall sign pylon
      const item = RT.ITEMS[st.item];
      const tex = signTex('eki-' + st.id, 256, 640, function (gg, w, h) {
        gg.fillStyle = '#1f5fa8'; gg.fillRect(0, 0, w, h);
        gg.fillStyle = '#ffffff'; gg.fillRect(10, 10, w - 20, 120);
        gg.fillStyle = '#1f5fa8'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        fitText(gg, '道の駅', w - 40, 76, 900); gg.fillText('道の駅', w / 2, 72);
        gg.fillStyle = '#fff';
        const name = st.short;
        const chars = name.length > 6 ? [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))] : [name];
        chars.forEach(function (c, i) { fitText(gg, c, w - 40, 64, 800); gg.fillText(c, w / 2, 200 + i * 74); });
        gg.font = '120px ' + JP_FONT; gg.fillText(item.icon, w / 2, 430);
        fitText(gg, item.name, w - 40, 48, 800); gg.fillText(item.name, w / 2, 560);
      });
      const pyl = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.5, 0.5), own(new THREE.MeshStandardMaterial({ color: 0x1f5fa8 })));
      pyl.position.set(10.5, 3.25 + 1.2, -62); g.add(pyl);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6.5), own(new THREE.MeshStandardMaterial({ map: tex })));
      face.position.set(10.5, 3.25 + 1.2, -61.74); face.rotation.y = 0; g.add(face);
      const face2 = face.clone(); face2.position.z = -62.26; face2.rotation.y = Math.PI; g.add(face2);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.4), this.mats.metal); leg.position.set(10.5, 0.6, -62); g.add(leg);
      // parked cars for life
      for (let i = 0; i < 4; i++) {
        const c = buildCar({ len: 4.4, wid: 1.75, hgt: 1.5, kind: i % 2 ? 'kei' : 'sedan' }, ['#ffffff', '#30343a', '#8a9096', '#7b2a2a'][i], this.mats, { merge: true });
        c.position.set(kit ? 8.6 : 6, 0.05, kit ? [-14.5, -10.4, 9.6, 14.2][i] : -12 + i * 7); c.rotation.y = Math.PI / 2;
        g.add(c);
      }
      // banners (nobori)
      for (let i = 0; i < 5; i++) {
        const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.2), own(new THREE.MeshLambertMaterial({ color: [0xd8322b, 0xf2c230, 0x2f7a3a][i % 3], side: THREE.DoubleSide })));
        nb.position.set(11.5, 2.2, -30 + i * 14); nb.rotation.y = Math.PI / 2; g.add(nb);
        const np = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 4), this.mats.metal); np.position.set(11.5, 1.7, -30 + i * 14 - 0.32); g.add(np);
      }
    } else {
      // fuel station canopy
      const canopyM = own(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 }));
      const can = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 26), canopyM); can.position.set(4, 5.6, 0); can.castShadow = true; g.add(can);
      const band = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.45, 26.1), own(new THREE.MeshStandardMaterial({ color: 0x1a7a4a, emissive: 0x0d4a2a, emissiveIntensity: 0.3 }))); band.position.set(4, 5.3, 0); g.add(band);
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 0.5), canopyM); c.position.set(4 + q[0] * 4, 2.6, q[1] * 9); g.add(c);
      });
      for (let i = 0; i < 3; i++) {
        const pump = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 1.4), own(new THREE.MeshStandardMaterial({ color: 0x1a7a4a }))); pump.position.set(4, 0.9, -8 + i * 8); g.add(pump);
      }
      if (R13.townscape && R13.townscape.has('fuelshop')) g.add(R13.townscape.single('fuelshop', { o: { x: -4.4, y: 0.06, z: 0 }, x: [0, -1], y: [-1, 0] }));
      else { const shop = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 14), own(new THREE.MeshLambertMaterial({ color: 0xe9e6dd }))); shop.position.set(-8, 2, 0); g.add(shop); }
      const tex = signTex('fuel-' + st.id, 256, 512, function (gg, w, h) {
        gg.fillStyle = '#1a7a4a'; gg.fillRect(0, 0, w, h);
        gg.fillStyle = '#fff'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '140px ' + JP_FONT; gg.fillText('⛽', w / 2, 130);
        fitText(gg, 'FUEL', w - 30, 70, 900); gg.fillText('FUEL', w / 2, 260);
        fitText(gg, st.short, w - 30, 70, 800); gg.fillText(st.short, w / 2, 360);
        fitText(gg, 'フューエル', w - 30, 46, 800); gg.fillText('フューエル', w / 2, 440);
      });
      const pyl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.4), own(new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide })));
      pyl.position.set(10.5, 4.4, -40); g.add(pyl);
      const pp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 0.4), this.mats.metal); pp.position.set(10.5, 1.1, -40); g.add(pp);
    }
    group.add(g);
  };

  // ------------------------------------------------------------ per-frame update
  Renderer.prototype.render = function (sim, dt, opts) {
    opts = opts || {};
    this.time += dt;
    const st = sim.st, P = RT.pointAt;
    const T = this._tmp;
    this._updateChunks(st.s);

    // signals lamp states (shared materials would sync all, so swap per-lamp material)
    if (this._signals) {
      const self = this;
      this._signals = this._signals.filter(function (o) { return o.group.parent; });
      this._signals.forEach(function (o) {
        if (o.sets) { const on = R13.crossroads.signalSet(o.sg, st.time); if (o.on !== on) { if (o.on) o.sets[o.on].visible = false; o.sets[on].visible = true; o.on = on; } return; }      // 縦型の信号（crossroads-view.js）
        const state = RT.signalState(o.sg, st.time);
        o.lamps.forEach(function (lamps) {
          lamps[0].material = state === 0 ? self.mats.lampG : self.mats.lampOff;
          lamps[1].material = state === 1 ? self.mats.lampY : self.mats.lampOff;
          lamps[2].material = state === 2 ? self.mats.lampR : self.mats.lampOff;
        });
      });
    }

    // player
    const p = P(st.s, st.x, T);
    const yawOff = Math.atan2(sim.vx || 0, Math.max(4, st.speed));
    this.player.position.set(p.x, p.y + 0.02, p.z);
    this.player.rotation.order = 'YXZ';
    this.player.rotation.set(Math.atan(RT.gradeAt(st.s)), -p.h - yawOff, 0);   // 坂道で車体も傾ける
    if (this.playerMesh) {
      const parts = this.playerMesh.userData.parts;
      setTail(parts, opts.brake ? 2 : (SCENERY[this.sceneryId].lights ? 1 : 0));
      const roll = (sim.steer || 0) * -0.035 * Math.min(1, st.speed / 20) + (this._windRoll || 0);      // 横風でも、車体が少し傾く
      this.playerMesh.rotation.z = roll;
      const spin = st.speed * dt / 0.33;
      parts.wheels.forEach(function (w) { w.rotation.x -= spin; });
      if (parts.steer) { const sa = -(sim.steer || 0) * 0.45; parts.steer.forEach(function (pv) { pv.rotation.y = sa; }); }
      this.playerMesh.visible = this.camMode !== 'bonnet';
    }

    // NPCs
    this._ensureNpcs(sim.npcs);
    const blinkOn = (this.time % 0.8) < 0.4;
    const lightsOn = SCENERY[this.sceneryId].lights;
    for (let i = 0; i < sim.npcs.length; i++) {
      const n = sim.npcs[i], m = this.npcMeshes[i];
      if (n.hidden) { m.visible = false; continue; }
      m.visible = true;
      m.rotation.order = 'YXZ';
      if (n.free) {                                                     // 交差点を曲がって横の道へ去る車（bus.js）
        m.position.set(n.free.x, n.free.y + 0.02, n.free.z); m.rotation.set(n.free.pitch || 0, -n.free.h + (n.cross && n.crashed > 0 ? 0.22 : 0), 0);
      } else {
        const q = P(n.s, n.x, T), slide = Math.atan2(n.vl || 0, Math.max(3, n.v));       // 車線を移るときは、車体も少しそちらへ向く
        m.position.set(q.x, q.y + 0.02, q.z);
        m.rotation.y = -q.h + (n.dir < 0 ? Math.PI + slide : -slide) + (n.crashed > 0 ? 0.35 : 0);
        m.rotation.x = Math.atan(RT.gradeAt(n.s) * n.dir); m.rotation.z = 0;
      }
      const parts = m.userData.parts;
      setTail(parts, n.brakeLight ? 2 : (lightsOn ? 1 : 0));
      const lit = (n.blink > 0 || n.crashed > 0) && blinkOn;
      parts.blink.emissiveIntensity = lit ? 3 : 0;
      if (parts.blinkMesh) parts.blinkMesh.geometry = !lit || n.crashed > 0 || !n.side ? parts.blinkGeo[0] : parts.blinkGeo[n.side < 0 ? 1 : 2];      // 曲がる側だけ光らせる
    }

    // ghost car (no collision, display only)
    this._updateGhost(st);

    // camera
    if (this._offset) { this.camera.clearViewOffset(); this._offset = false; }
    const view = opts.cine ? 'cine' : (opts.photo ? 'photo' : this.camMode);
    const cp = P(st.s, st.x, {});
    const h = -cp.h - yawOff * 0.6;
    const fwd = new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h));
    let desired, look;
    const speedK = Math.min(1, st.speed / 40);
    this._fxSpeed = speedK;
    const intro = opts.intro != null && view !== 'cine' && view !== 'photo';
    if (intro) {
      // スタート前のカウントダウン：車の前から回り込み、いつもの後ろからの視点に落ち着く
      const e = Math.min(1, Math.max(0, opts.intro)), u = e * e * (3 - 2 * e), th = Math.PI * 0.92 * (1 - u);
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x), D = 15 - 8.4 * u, H = 6.5 - 3.95 * u;
      desired = new THREE.Vector3(cp.x, cp.y + H, cp.z).addScaledVector(fwd, -Math.cos(th) * D).addScaledVector(right, Math.sin(th) * D * 0.8);
      look = new THREE.Vector3(cp.x, cp.y + 1.1 + (1 - u) * 0.6, cp.z).addScaledVector(fwd, 9 * u);
      this.camera.fov = 46 + 14 * u;
      if (this.playerMesh) this.playerMesh.visible = true;
    } else if (view === 'cine') {
      desired = opts.cine.pos.clone(); look = opts.cine.look.clone();
      this.camera.fov = opts.cine.fov || 40;
      if (this.playerMesh) this.playerMesh.visible = true;
    } else if (view === 'photo') {
      const ph = opts.photo, ang = h + ph.yaw;
      const dir = new THREE.Vector3(-Math.sin(ang) * Math.cos(ph.pitch), Math.sin(ph.pitch), -Math.cos(ang) * Math.cos(ph.pitch));
      look = new THREE.Vector3(cp.x, cp.y + 0.9, cp.z);
      desired = look.clone().addScaledVector(dir, -ph.dist);
      if (desired.y < cp.y + 0.3) desired.y = cp.y + 0.3;
      this.camera.fov = ph.fov || 50;
      if (this.playerMesh) this.playerMesh.visible = true;
    } else if (view === 'bonnet') {
      desired = new THREE.Vector3(cp.x, cp.y + 1.25, cp.z).addScaledVector(fwd, 0.4);
      look = new THREE.Vector3(cp.x, cp.y + 1.05, cp.z).addScaledVector(fwd, 30);
      this.camera.fov = 66 + speedK * 8;
    } else {
      // 絶景ポイントでは少し引いて高く（景色が入るように）
      this.vistaT = Math.max(0, (this.vistaT || 0) - dt);
      this._vistaK = (this._vistaK || 0) + ((this.vistaT > 0 ? 1 : 0) - (this._vistaK || 0)) * Math.min(1, dt * 1.3);
      const vk = this._vistaK;
      const back = 6.6 + speedK * 0.8 + vk * 5.5, up = 2.55 + vk * 2.6 + (sim.st.pot ? ({ snow: 0.66, rice: 0.60 })[sim.st.pot.cargo] || 0.42 : 0);      // 屋根に荷があるときは、前がよく見えるよう少し高く
      desired = new THREE.Vector3(cp.x, cp.y + up, cp.z).addScaledVector(fwd, -back);
      look = new THREE.Vector3(cp.x, cp.y + 1.1 - (sim.st.pot ? 0.36 : 0) + vk * 2.2, cp.z).addScaledVector(fwd, 9 + vk * 14);
      this.camera.fov = 60 + speedK * 10 + vk * 7;
    }
    if (!this.camInit || opts.snap || view === 'photo' || view === 'cine' || intro) { this.camPos.copy(desired); this.camLook.copy(look); this.camInit = true; }
    const k = view === 'bonnet' || view === 'photo' || view === 'cine' || intro ? 1 : Math.min(1, dt * 7);
    this.camPos.lerp(desired, k);
    this.camLook.lerp(look, Math.min(1, dt * 10));
    this.camera.position.copy(this.camPos);
    if (this.shake > 0 && opts.shakeOn !== false) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 1.6);
    } else this.shake = 0;
    if (opts.shakeOn !== false && opts.rough) { this.camera.position.y += (Math.random() - 0.5) * 0.05; }
    this.camera.lookAt(this.camLook);
    // カーブでは視点がわずかに傾く（体感の演出）
    const rollT = view === 'chase' && opts.shakeOn !== false ? Math.max(-1, Math.min(1, sim.steer || 0)) * speedK * 0.022 : 0;
    this._roll = (this._roll || 0) + (rollT - (this._roll || 0)) * Math.min(1, dt * 3.5);
    if (Math.abs(this._roll) > 1e-4) this.camera.rotateZ(this._roll);
    this.camera.updateProjectionMatrix();

    // backdrop follows camera
    this.sky.position.copy(this.camera.position);
    this.clouds.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.farGround.position.set(this.camera.position.x, this._farY(sim.st.s), this.camera.position.z);
    if (this.sea) this.sea.visible = sim.st.s > RT.seaInfo().fromS;
    this._backdrop(sim.st.s, cp.y);
    const tNow = this.time; this.anims.forEach(function (o) { o.userData.anim(tNow); });
    this.waterMap.offset.set((tNow * 0.011) % 1, (tNow * 0.019) % 1);            // 水面のさざ波を流す
    this._weatherFx(dt, sim, opts);
    // sun & shadow follow
    const S = SCENERY[this.sceneryId];
    this.sun.position.set(cp.x + S.sunDir[0] * 120, cp.y + S.sunDir[1] * 120 + 10, cp.z + S.sunDir[2] * 120);
    this.sun.target.position.set(cp.x, cp.y, cp.z);
    this.sun.target.updateMatrixWorld();

    this._present();
  };

  // ---- weather: 夏の雷雨・冬の降雪、トンネル内の照明 ----
  // 旅の開始・終了時に天候の表現（雪・雨・路面の色）を持ち越さない
  Renderer.prototype.resetWeather = function () { this.weatherW = 0; this.weatherType = null; this.flash = 0; this.nextBolt = 5; if (this.snowMesh) this.snowMesh.visible = false; };
  Renderer.prototype._weatherFx = function (dt, sim, opts) {
    const B = this.base; if (!B) return;
    const wx = sim ? sim.weather : null;
    const wt = wx && wx.w > 0 ? wx.type : null;
    const target = wx ? wx.w : 0;
    if (wt && this.weatherType && wt !== this.weatherType) this.weatherW = 0;      // 種類が変わったら前の天候を引きずらない
    this.weatherW += (target - this.weatherW) * Math.min(1, dt * 1.5);
    if (wt) this.weatherType = wt;
    else if (this.weatherW < 0.01) { this.weatherW = 0; this.weatherType = null; }
    const w = this.weatherType ? this.weatherW : 0;
    const inTun = sim ? RT.inTunnel(sim.st.s) : false;
    const shed = !inTun && sim && RT.inShed(sim.st.s, 0);
    this.tunnelDim += ((inTun ? 1 : (shed ? 0.3 : 0)) - this.tunnelDim) * Math.min(1, dt * 3);
    const storm = this.weatherType === 'storm' ? w : 0, snow = this.weatherType === 'snow' ? w : 0;
    // 前照灯：夕方・雨・雷雨・降雪・トンネルで点灯し、路面を照らす
    const lampK = Math.max(SCENERY[this.sceneryId].lights ? (SCENERY[this.sceneryId].night ? 1 : (this.sceneryId === 'sunset' ? 0.8 : 0.6)) : 0, this.tunnelDim, storm * 0.8, snow * 0.45);
    this.mats.beam.opacity = lampK * 0.8; this.mats.beam.visible = lampK > 0.03;
    this.mats.head.emissiveIntensity = 0.4 + 2.4 * lampK;
    this._birdsUpdate(dt, sim, Math.max(storm, snow), inTun);
    const fog = this.scene.fog, U = this.skyMat.uniforms;
    // fog & sky
    const stormFog = new THREE.Color(0x56606a), snowFog = new THREE.Color(0xdfe5ea);
    fog.color.copy(B.fog).lerp(stormFog, storm * 0.85).lerp(snowFog, snow * 0.9);
    fog.near = B.fogNear * (1 - 0.7 * Math.max(storm, snow));
    fog.far = B.fogFar * (1 - 0.6 * storm - 0.68 * snow);
    U.top.value.copy(B.top).lerp(new THREE.Color(0x2a323c), storm * 0.9).lerp(new THREE.Color(0xc4ccd4), snow * 0.9);
    U.hor.value.copy(B.hor).lerp(new THREE.Color(0x5a646e), storm * 0.9).lerp(new THREE.Color(0xe6eaee), snow * 0.9);
    this.scene.background.copy(fog.color);
    const mop = 1 - 0.96 * Math.max(storm, snow);                      // 雷雨・降雪の中では山並みは見えなくなる
    if ((mop < 0.999) !== this.mountMat.transparent) { this.mountMat.transparent = mop < 0.999; this.mountMat.needsUpdate = true; }   // 晴れている間は不透明のまま描く（負荷を増やさない）
    this.mountMat.opacity = mop;
    this.mountains.visible = this.mountMat.opacity > 0.03;
    // lightning
    if (storm > 0.5 && !inTun) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.flash = 1; this.nextBolt = 4 + Math.random() * 7;
        if (opts && opts.onThunder) opts.onThunder(0.4 + Math.random() * 1.4);
      }
    }
    this.flash = Math.max(0, this.flash - dt * 5);
    const fl = this.flash > 0 ? (Math.random() < 0.7 ? this.flash : this.flash * 0.3) : 0;
    if (fl > 0) { U.top.value.lerp(new THREE.Color(0xdde4ff), fl * 0.7); U.hor.value.lerp(new THREE.Color(0xeef0ff), fl * 0.7); }
    // lights
    const dim = this.tunnelDim;
    this.sun.intensity = B.sunI * (1 - 0.75 * storm - 0.45 * snow) * (1 - 0.88 * dim);
    this.hemi.intensity = (B.hemiI * (1 - 0.5 * storm) + fl * 2.2) * (1 + 0.9 * dim);
    this.mats.road.emissive.setHex(0x3a2a18); this.mats.road.emissiveIntensity = 0.55 * dim;   // 照明に照らされた路面
    // トンネル内はナトリウム灯の暖色
    this.hemi.color.copy(B.hemiSky).lerp(new THREE.Color(0xffa653), dim * 0.9);
    this.hemi.groundColor.copy(B.hemiGround).lerp(new THREE.Color(0x9a5f2a), dim * 0.75);
    // inside the tunnel the sky reflection (environment light) is cut as well
    const envK = (1 - 0.85 * dim) * (1 - 0.5 * storm), dryK = 1 - 0.6 * Math.max(0, Math.min(1, (B.rough - 0.75) / 0.17)) * (1 - storm);      // dryK：乾いた路面は空をほとんど映さない（日陰のアスファルトが紺色にならないように）
    if (this._envK !== envK || this._dryK !== dryK) {
      this._envK = envK; this._dryK = dryK;
      [this.mats.road, this.mats.bay].forEach(function (m) { m.envMapIntensity = envK * dryK; }); [this.mats.white, this.mats.yellow].forEach(function (m) { m.envMapIntensity = envK; });
    }
    // road surface: wet (雷雨) / snow covered (降雪)
    this.mats.road.color.copy(B.road).lerp(new THREE.Color(0x30343a), storm * 0.6).lerp(new THREE.Color(0xaeb5bc), snow * 0.75);
    this.mats.road.roughness = B.rough + (0.22 - B.rough) * storm + (0.75 - B.rough) * snow;
    this.mats.road.metalness = B.metal + (0.25 - B.metal) * storm;
    // particles follow the camera
    const cam = this.camera.position;
    const rainLevel = inTun || shed ? 0 : Math.max(B.rain, storm);
    this.rainMesh.visible = rainLevel > 0.02;
    if (this.rainMesh.visible) {
      this.rainMat.opacity = 0.18 + 0.45 * rainLevel;
      this.rainMesh.position.set(cam.x, cam.y - 6, cam.z);
      const pa = this.rainMesh.geometry.attributes.position, arr = pa.array;
      const fall = dt * (22 + 14 * storm);
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= fall; arr[i + 4] -= fall;
        if (arr[i + 4] < 0) { arr[i + 1] += 30; arr[i + 4] += 30; }
      }
      pa.needsUpdate = true;
    }
    // 花びら・落ち葉：カメラの周りの空間を漂う（速く走るほど後ろへ流れる）
    const airShow = this.airOn && !inTun && !shed && storm < 0.3 && snow < 0.3 && !!sim;
    this.airMesh.visible = airShow;
    if (airShow) {
      const pa = this.airMesh.geometry.attributes.position, arr = pa.array, t = this.time;
      const lp = this._airCam || (this._airCam = cam.clone());
      let dx = cam.x - lp.x, dy = cam.y - lp.y, dz = cam.z - lp.z;
      if (dx * dx + dz * dz > 400) { dx = 0; dy = 0; dz = 0; }               // 場面が切り替わったときは流さない
      lp.copy(cam);
      this.airMesh.position.set(cam.x, cam.y - 5, cam.z);
      const n3 = this.airMesh.geometry.drawRange.count * 3;
      for (let i = 0; i < n3; i += 3) {
        arr[i] += Math.sin(t * 0.8 + i) * dt * 0.9 - dx;
        arr[i + 1] -= dt * (0.7 + (i % 5) * 0.14) + dy;
        arr[i + 2] += Math.cos(t * 0.6 + i * 0.7) * dt * 0.7 - dz;
        if (arr[i] > 28) arr[i] -= 56; else if (arr[i] < -28) arr[i] += 56;
        if (arr[i + 2] > 28) arr[i + 2] -= 56; else if (arr[i + 2] < -28) arr[i + 2] += 56;
        if (arr[i + 1] < 0) arr[i + 1] += 20; else if (arr[i + 1] > 20) arr[i + 1] -= 20;
        // カメラのすぐ前には置かない（大きく映りすぎるのを防ぐ）
        if (arr[i] > -4 && arr[i] < 4 && arr[i + 2] > -4 && arr[i + 2] < 4 && arr[i + 1] > 1 && arr[i + 1] < 9) arr[i] += arr[i] < 0 ? -5 : 5;
      }
      pa.needsUpdate = true;
    } else this._airCam = null;
    this.snowMesh.visible = snow > 0.02 && !inTun && !shed;
    if (this.snowMesh.visible) {
      this.snowMat.opacity = 0.9 * snow;
      this.snowMesh.position.set(cam.x, cam.y - 8, cam.z);
      const pa = this.snowMesh.geometry.attributes.position, arr = pa.array;
      const t = this.time;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * (1.4 + (i % 7) * 0.12);
        arr[i] += Math.sin(t * 0.9 + i) * dt * 0.6;
        if (arr[i + 1] < 0) arr[i + 1] += 28;
      }
      pa.needsUpdate = true;
    }
  };

  // ---- ghost car ----
  Renderer.prototype.setGhost = function (ghost, colorHex, label) {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); });
      this.ghostMesh = null;
    }
    this.ghost = ghost || null;
    if (!ghost) return;
    const kind = ghost.meta && ghost.meta.car === 'sport' ? 'sport' : (ghost.meta && ghost.meta.car === 'compact' ? 'kei' : 'sedan');
    const car = R13.garage.carById(ghost.meta ? ghost.meta.car : 'tourer');
    const m = buildCar({ len: car.dims.len, wid: car.dims.wid, hgt: car.dims.hgt, kind: kind }, colorHex || '#9fd0ff', this.mats, { merge: true });
    m.traverse(function (o) {
      if (o.isMesh) {
        const mm = o.material.clone();
        mm.transparent = true; mm.opacity = 0.38; mm.depthWrite = false;
        if (mm.emissive) { mm.emissive = new THREE.Color(0x6fb4ff); mm.emissiveIntensity = 0.35; }
        o.material = mm; o.renderOrder = 5;
      }
    });
    // name tag
    const tex = signTex('ghost-' + label, 256, 64, function (g, w, h) {
      g.fillStyle = 'rgba(20,40,70,0.75)'; roundRect(g, 2, 2, w - 4, h - 4, 18); g.fill();
      g.fillStyle = '#bfe3ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '👻 ' + label, w - 20, 34, 800); g.fillText('👻 ' + label, w / 2, h / 2 + 1);
    });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 }));
    tag.scale.set(2.6, 0.65, 1); tag.position.y = 2.6; m.add(tag);
    this.ghostMesh = m;
    this.scene.add(m);
  };
  Renderer.prototype._updateGhost = function (st) {
    const g = this.ghost, m = this.ghostMesh;
    if (!g || !m) return;
    const pos = R13.ghost.posAt(g, st.time);
    if (!pos || pos.done || Math.abs(pos.s - st.s) > 650) { m.visible = false; return; }
    m.visible = true;
    const q = RT.pointAt(pos.s, pos.x, {});
    const nxt = R13.ghost.posAt(g, st.time + 0.5);
    const ds = Math.max(0.5, nxt.s - pos.s), dx = nxt.x - pos.x;
    m.position.set(q.x, q.y + 0.03, q.z);
    m.rotation.order = 'YXZ';
    m.rotation.y = -q.h - Math.atan2(dx, ds);
    m.rotation.x = Math.atan(RT.gradeAt(pos.s));
  };

  // photo capture: render once at higher resolution and return a JPEG data URL
  Renderer.prototype.capture = function (sim, opts) {
    const pr = this.r.getPixelRatio();
    this.r.setPixelRatio(Math.min(2, G.devicePixelRatio || 1));
    this.resize();
    this.render(sim, 0, opts);
    const url = this.canvas.toDataURL('image/jpeg', 0.92);
    this.r.setPixelRatio(pr);
    this.resize();
    return url;
  };

  // garage / title preview: orbit around a parked car
  // タイトル画面の背景。spot（タイトルの名所めぐり）があれば、その場所の決めたカメラで、ゆっくり回り込む
  Renderer.prototype.renderShowcase = function (dt, s, spot) {
    this.time += dt;
    this._weatherFx(dt, null, null);
    s = s || 400;
    this._updateChunks(s);
    const lat = spot ? RT.lateralOfLane(RT.lanesAt(s) - 1, 1) : -5.25;
    const p = Object.assign({}, RT.pointAt(s, lat));
    this.player.position.set(p.x, p.y + 0.02, p.z);
    this.player.rotation.set(0, -p.h, 0);
    if (this.playerMesh) this.playerMesh.visible = true;
    const w = G.innerWidth || 1280, h = G.innerHeight || 720;
    this.camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    this._offset = true;
    if (spot) {
      const u = Math.min(1, Math.max(0, spot.u || 0)), e = u * u * (3 - 2 * u), a = spot.a0 + (spot.a1 - spot.a0) * e;
      const fx = Math.sin(p.h), fz = -Math.cos(p.h), rx = Math.cos(p.h), rz = Math.sin(p.h), d = spot.dist;
      this.camera.fov = spot.fov || 45;
      this.camera.position.set(p.x - fx * Math.cos(a) * d + rx * Math.sin(a) * d, p.y + spot.hgt, p.z - fz * Math.cos(a) * d + rz * Math.sin(a) * d);
      this.camera.lookAt(p.x + fx * spot.look + rx * (spot.lookLat || 0), p.y + (spot.lookUp || 0.8), p.z + fz * spot.look + rz * (spot.lookLat || 0));
    } else {
      const a = this.time * 0.25;
      this.camera.fov = 45;
      this.camera.position.set(p.x + Math.cos(a) * 8, p.y + 2.4, p.z + Math.sin(a) * 8);
      this.camera.lookAt(p.x, p.y + 0.8, p.z);
    }
    this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
    this.clouds.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.farGround.position.set(this.camera.position.x, this._farY(s), this.camera.position.z);
    if (this.sea) this.sea.visible = s > RT.seaInfo().fromS;
    this._backdrop(s, p.y);
    const S = SCENERY[this.sceneryId];
    this.sun.position.set(p.x + S.sunDir[0] * 120, p.y + S.sunDir[1] * 120 + 10, p.z + S.sunDir[2] * 120);
    this.sun.target.position.set(p.x, p.y, p.z); this.sun.target.updateMatrixWorld();
    this.npcMeshes.forEach(function (m) { if (m) m.visible = false; });
    this._present();
  };

  // 画面への出力（postfx.js があれば、ブルーム・色調整を通す）
  Renderer.prototype._present = function () { this.r.render(this.scene, this.camera); };
  Renderer.prototype.vista = function (sec) { this.vistaT = sec; };

  Renderer.prototype.bump = function (amount) { this.shake = Math.max(this.shake, amount); };

  // 道路の外の地面の高さ（沿道に置く物の足もと。wildlife.js などから使う）
  Renderer.groundY = function (s, lat) {
    const side = lat < 0 ? -1 : 1, cs = clampS(s);
    const o = Math.abs(lat) - (RT.edgeW(cs, side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(cs) * 4.8 : 0));
    return RT.pointAt(s, lat).y + (o > 0 ? terrainY(side, o, cs, false) : 0);
  };
  R13.Renderer = Renderer;
  R13.renderer = { QUALITY: QUALITY, SCENERY: SCENERY };
})(typeof window !== 'undefined' ? window : globalThis);
