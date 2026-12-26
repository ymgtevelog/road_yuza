/* flora.js — 木を、立体の形から描きおこした絵（flora-data.js）で植える。
   1本＝カメラの方を向く1枚の板。面の向きの絵（法線）で太陽の側が明るくなり、影も木の形に落ちる。
   種類：ケヤキ・サクラ・ブナ・ナラ・若木・果樹・杉・クロマツ・植え込み。冬は葉を落とした枝と、雪をのせた杉・松。
   renderer.js（沿道）・city.js（街路樹）・gassan.js（月山道路の森）の木を、読み込みの最後にこの描き方へ差しかえる。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE || !R13.floraData) return;
  const P = R13.Renderer.prototype, D = R13.floraData;
  // 種類 → 絵の名前（2〜3種類から選ぶ）
  const GREEN = { keyaki: ['keyakiA', 'keyakiB'], sakura: ['sakuraA', 'sakuraB'], buna: ['bunaA', 'bunaC', 'bunaB'], nara: ['bunaB', 'bunaA'], small: ['smallA'], orchard: ['orchardA'], cherry: ['cherryA'], shrub: ['shrubA'], cedar: ['cedarA', 'cedarB'], youngcedar: ['cedarC'], pine: ['pineA', 'pineB'], himalaya: ['himalaya'] };
  const WINTER = { keyaki: ['bareKeyaki'], sakura: ['bareSakura'], buna: ['bareBuna', 'bareNara'], nara: ['bareNara', 'bareBuna'], small: ['bareOrchard'], orchard: ['bareOrchard'], cherry: ['bareOrchard'], shrub: ['shrubSnow'], cedar: ['cedarSnow', 'cedarSnowB'], youngcedar: ['cedarSnowB'], pine: ['pineSnow'], himalaya: ['himalayaSnow'] };
  const PLANTS = { nanohana: ['nanohana'], cosmos: ['cosmos'], himawari: ['himawari'], ineGold: ['ineGold'], ineGreen: ['ineGreen'], ineGoldS: ['ineGoldS'], ineGreenS: ['ineGreenS'], nae: ['nae'], susuki: ['susuki'], kui: ['kui'] };      // 草花と稲（別の1枚。色は絵のまま）
  const FOLK = { ringA: ['ringA'], ringB: ['ringB'], ring: ['ringA', 'ringB'], family: ['famA', 'famB'], cheer: ['pplB', 'pplF', 'pplA', 'pplE'], folk: ['pplC', 'pplD', 'pplG', 'pplC'] };      // 芋煮会や沿道の人
  const SIZE = { green: [2048, 2048], winter: [2048, 1024], plants: [1280, 1024], people: [1024, 640] };
  const EVER = { cedar: 1, youngcedar: 1, pine: 1, shrub: 1, himalaya: 1 };
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ---------------------------------------------------------------- 絵の読み込み
  const TX = {};
  function blank(rgba) { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'), q = g.createImageData(2, 2); for (let i = 0; i < 16; i++) q.data[i] = rgba[i % 4]; g.putImageData(q, 0, 0); return c; }
  function load(key) {
    if (TX[key]) return TX[key];
    const d = D[key], T = TX[key] = { cells: d.cells, ready: false }; let left = 2;
    const mk = function (src, srgb, fill) {
      const t = new THREE.Texture(blank(fill)); t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
      const im = new Image(); im.onload = function () { t.dispose(); t.image = im; t.needsUpdate = true; if (!--left) T.ready = true; }; im.src = src; return t;
    };
    T.c = mk(d.c, true, [90, 110, 70, 0]); T.n = mk(d.n, false, [128, 128, 255, 255]); return T;
  }

  // ---------------------------------------------------------------- 材質：板を、鉛直の軸のまわりだけカメラへ向ける
  const VERT_PARS = 'attribute vec4 aCell; attribute vec2 aVar; uniform float gTime; uniform vec4 gWind; varying float vFlip;\n';
  const UVV = '#include <uv_vertex>\n vFlip = aVar.x > 0.5 ? -1.0 : 1.0; vUv = aCell.xy + vec2(vFlip < 0.0 ? 1.0 - uv.x : uv.x, uv.y) * aCell.zw;\n';
  const PROJ = [
    ' vec3 bP = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz; float bW = instanceMatrix[0].x, bH = instanceMatrix[1].y;',
    ' vec3 bR = normalize(vec3(viewMatrix[0][0], 1e-5, viewMatrix[2][0]));',
    ' float bT = position.y * position.y, bS = sin(gTime * 1.3 + bP.x * 0.31 + bP.z * 0.23) + 0.5 * sin(gTime * 2.9 + bP.x * 0.7 + bP.z * 0.5);',
    ' vec3 bPos = bP + bR * (position.x * bW + bS * bT * bH * 0.0085 * aVar.y) + vec3(0.0, position.y * bH, 0.0);',
    // 風でなびく量。強い風でも、たおれすぎない（低い草は約45°、背の高い花は約30°まで）
    ' float bM = mix(0.46, 0.28, smoothstep(0.7, 1.5, bH)), bB = bM * (1.0 - exp(-max(0.0, aVar.y * mix(3.4, 1.0, smoothstep(1.2, 5.0, bH)) * (gWind.z + gWind.w * sin(gTime * 6.3 + bP.x * 0.9 + bP.z * 0.7))) / bM));',
    ' bPos += (vec3(gWind.x, 0.0, gWind.y) * bB - vec3(0.0, bB * bB * 0.6, 0.0)) * bT * bH;',
    ' vec4 mvPosition = viewMatrix * vec4(bPos, 1.0); gl_Position = projectionMatrix * mvPosition;'].join('\n');
  // 遠くで葉が痩せないように切り抜きの境目をゆるめ、近くでは境目をなめらかに
  const ALPHA = '{ vec2 tx = vUv * TSZ; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))) + 1e-6)); diffuseColor.a *= 1.0 + lod * 0.26; }\n if (diffuseColor.a < 0.42) discard;\n';
  const MATS = {};
  // far：谷の向こうの山の木。霞は landscape.js の中景の山（canopyFar）と同じ薄さ、風には揺れない
  const FAR_FOG = '#ifdef USE_FOG\n float fogFactor = smoothstep(fogNear, fogFar * 1.35, vFogDepth) * mix(1.0, 0.80, smoothstep(250.0, 700.0, fogFar)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif';
  function material(key, far) {
    const id = key + (far ? '-far' : ''); if (MATS[id]) return MATS[id];
    const T = load(key), size = 'vec2(' + SIZE[key].map(function (v) { return v.toFixed(1); }).join(', ') + ')', time = R13.nature ? R13.nature.time : { value: 0 }, wind = R13.nature ? R13.nature.wind : { value: new THREE.Vector4() };
    const m = new THREE.MeshLambertMaterial({ map: T.c, side: THREE.DoubleSide }), back = { value: 0.55 };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.gTime = time; sh.uniforms.gWind = wind; sh.uniforms.tNrm = { value: T.n }; sh.uniforms.uBack = back;
      sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <uv_vertex>', UVV).replace('#include <project_vertex>', PROJ).replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION )\n vec4 worldPosition = vec4(bPos, 1.0);\n#endif');
      sh.fragmentShader = 'uniform sampler2D tNrm; uniform float uBack; varying float vFlip;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', 'vec4 nT = texture2D(tNrm, vUv);\n#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )\n diffuseColor.rgb *= mix(vec3(' + (key === 'plants' ? '0.80' : (key === 'people' ? '1.15' : '1.0')) + '), vColor.rgb, nT.b);\n#endif')
        .replace('#include <alphatest_fragment>', ALPHA.replace('TSZ', size))
        .replace('#include <normal_fragment_begin>', 'vec2 nXY = nT.xy * 2.0 - 1.0; nXY.x *= vFlip; vec3 normal = normalize(vec3(nXY, sqrt(max(0.03, 1.0 - dot(nXY, nXY))))); vec3 geometryNormal = normal;')
        // 葉を通りぬける光：太陽を背にした葉も、ほんのり明るい
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n { float th = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * nT.b * uBack * (0.10 + 0.30 * th * th) * RECIPROCAL_PI; }\n#endif');
    };
    if (far) { const base = m.onBeforeCompile; m.onBeforeCompile = function (sh) { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', FAR_FOG); }; }
    m.customProgramCacheKey = function () { return 'flora-' + id; };
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.c, side: THREE.DoubleSide });
    dm.onBeforeCompile = function (sh) {
      sh.uniforms.gTime = time; sh.uniforms.gWind = wind;
      sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <uv_vertex>', UVV).replace('#include <project_vertex>', PROJ);
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < 0.4) discard;');
    };
    dm.customProgramCacheKey = function () { return 'flora-depth-' + key; };
    return (MATS[id] = { m: m, d: dm, T: T });
  }

  // 板の頂点（区間ごとに持つ：区間を捨てるときに、ほかの区間の頂点まで消さないため）
  function quadGeo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }
  // list：{ x, y（根元）, z, h（高さ）, kind, c（葉の色）, f（明るさ）, wk（横幅の倍率）, id（同じ木なら同じ数）}
  const GAIN = 1.32, GAIN_EVER = 1.12, _c = new THREE.Color();
  function mesh(self, list, opt) {
    if (!list.length) return null; opt = opt || {};
    const winter = self.season === 'winter', key = opt.key || (winter ? 'winter' : 'green'), plant = key === 'plants', folk = key === 'people', M = material(key, opt.far), K = plant ? PLANTS : folk ? FOLK : (winter ? WINTER : GREEN), cells = M.T.cells, n = list.length;
    const g = quadGeo();
    const cell = new Float32Array(n * 4), va = new Float32Array(n * 2), im = new THREE.InstancedMesh(g, M.m, n), a = im.instanceMatrix.array, col = new Float32Array(n * 3);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const o = list[i], id = o.id != null ? o.id : o.x * 0.37 + o.z * 0.11, r1 = hash(id), r2 = hash(id + 3.7), nm = K[o.kind] || K.buna, C = cells[nm[Math.floor(r1 * nm.length) % nm.length]] || cells[winter ? 'cedarSnowB' : 'cedarB'], h = o.h, w = h * C[4] * (o.wk || 1) * (folk ? 1 : 0.92 + r2 * 0.16);
      const k = i * 16; a[k] = w; a[k + 5] = h; a[k + 10] = w; a[k + 12] = o.x; a[k + 13] = o.y; a[k + 14] = o.z; a[k + 15] = 1;
      cell.set([C[0], C[1], C[2], C[3]], i * 4); va[i * 2] = hash(id + 9.1) > 0.5 ? 1 : 0; va[i * 2 + 1] = folk ? 0 : winter ? 0.35 : (EVER[o.kind] ? 0.55 : (plant ? (o.kind === 'kui' ? 0 : 6) : 1));
      if (folk || (winter && !EVER[o.kind])) _c.setRGB(1, 1, 1); else { _c.setHex(o.c != null ? o.c : 0x5d8a40); _c.multiplyScalar((o.f || 1) * (EVER[o.kind] && o.kind !== 'shrub' ? GAIN_EVER : GAIN)); }
      col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
      x0 = Math.min(x0, o.x - w); x1 = Math.max(x1, o.x + w); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y + h); z0 = Math.min(z0, o.z - w); z1 = Math.max(z1, o.z + w);
    }
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 4)); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(va, 2));
    im.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
    im.customDepthMaterial = M.d; im.castShadow = opt.shadow !== false; im.receiveShadow = false; im.userData.flora = true; im.frustumCulled = true;
    return im;
  }
  function add(self, group, list, opt) {
    const A = [], B = [], C = []; list.forEach(function (o) { (PLANTS[o.kind] ? B : (FOLK[o.kind] ? C : A)).push(o); });
    if (C.length && D.people) group.add(mesh(self, C, { key: 'people', shadow: opt && opt.shadow }));
    if (A.length) group.add(mesh(self, A, opt));
    if (B.length && D.plants) group.add(mesh(self, B, { key: 'plants', shadow: false }));
  }
  R13.flora = { add: add, mesh: mesh, load: load, ready: function (season) { const T = TX[season === 'winter' ? 'winter' : 'green']; return !!(T && T.ready); }, EVER: EVER };
  const origMaterials = P._materials;
  P._materials = function () { origMaterials.call(this); try { load('green'); load('winter'); if (D.plants) load('plants'); } catch (e) { if (G.console) console.error(e); } };
})(typeof window !== 'undefined' ? window : globalThis);
