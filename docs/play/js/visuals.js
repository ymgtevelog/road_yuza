/* visuals.js — 質感の底上げ：路面（骨材・わだち・細かな凹凸の法線マップ）、草地、樹冠（ふくらみのある形・
   なめらかな陰影・葉の模様）、杉（3段に重ねた枝）、建物の材質。renderer.js の _materials の後に上書きする。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype;
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // 値ノイズ（0..1）。周期 per で繰り返す
  function noiseField(w, h, per, seed) {
    const r = rng(seed), gw = per, gh = per, gr = new Float32Array((gw + 1) * (gh + 1));
    for (let i = 0; i < gr.length; i++) gr[i] = r();
    for (let x = 0; x <= gw; x++) gr[gh * (gw + 1) + x] = gr[x];
    for (let y = 0; y <= gh; y++) gr[y * (gw + 1) + gw] = gr[y * (gw + 1)];
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * gw, fy = y / h * gh, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = gr[iy * (gw + 1) + ix], b = gr[iy * (gw + 1) + ix + 1], c = gr[(iy + 1) * (gw + 1) + ix], d = gr[(iy + 1) * (gw + 1) + ix + 1];
      out[y * w + x] = (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
    }
    return out;
  }
  function fbm(w, h, seed, octs) {
    const out = new Float32Array(w * h); let amp = 0.5, tot = 0;
    octs.forEach(function (per, i) { const n = noiseField(w, h, per, seed + i * 31); for (let k = 0; k < out.length; k++) out[k] += n[k] * amp; tot += amp; amp *= 0.55; });
    for (let k = 0; k < out.length; k++) out[k] /= tot;
    return out;
  }
  // 高さ場 → 法線マップ
  function normalMap(hf, w, h, k) {
    const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = hf[y * w + (x - 1 + w) % w], r = hf[y * w + (x + 1) % w], u = hf[((y - 1 + h) % h) * w + x], d = hf[((y + 1) % h) * w + x];
      let nx = (l - r) * k, ny = (u - d) * k, nz = 1; const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
      const i = (y * w + x) * 4; img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return tex(c, false);
  }

  function asphalt() {
    const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
    const base = fbm(W, H, 3, [8, 32, 128]), grit = noiseField(W, H, 256, 9), r = rng(5);
    const hf = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x;
      let v = 118 + (base[k] - 0.5) * 34 + (grit[k] - 0.5) * 26 + (r() - 0.5) * 26;
      if (r() < 0.025) v += 40 * r();                                   // 白っぽい骨材
      const u = x / W;
      const track = Math.exp(-Math.pow((u - 0.3) / 0.06, 2)) + Math.exp(-Math.pow((u - 0.7) / 0.06, 2));
      v -= track * 14;                                                   // わだち（タイヤの通る所は黒っぽい）
      const i = k * 4; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 3; img.data[i + 3] = 255;
      hf[k] = grit[k] * 0.6 + r() * 0.4 - track * 0.2;
    }
    g.putImageData(img, 0, 0);
    // ひび割れの補修跡
    g.strokeStyle = 'rgba(30,30,32,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - 0.5) * 40; y += r() * 30; g.lineTo(x, y); } g.stroke(); }
    return { map: tex(c, true), normal: normalMap(hf, W, H, 2.2) };
  }
  function grass() {
    const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
    const big = fbm(W, H, 21, [4, 12]), mid = fbm(W, H, 22, [32, 96]), r = rng(23);
    const hf = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const v = 0.76 + (big[k] - 0.5) * 0.42 + (mid[k] - 0.5) * 0.46 + (r() - 0.5) * 0.24;
      const yel = big[k] * 0.12;
      const i = k * 4; const dry = Math.max(0, mid[k] - 0.52) * 1.6; img.data[i] = Math.min(255, 236 * v + yel * 110 + dry * 46); img.data[i + 1] = Math.min(255, 246 * v + dry * 8); img.data[i + 2] = Math.min(255, 212 * v - yel * 60 - dry * 26); img.data[i + 3] = 255;
      hf[k] = mid[k] * 0.5 + r() * 0.5;
    }
    g.putImageData(img, 0, 0);
    // 草の葉
    for (let i = 0; i < 9000; i++) {
      const x = r() * W, y = r() * H, l = 3 + r() * 6, d = 0.55 + r() * 0.5;
      g.strokeStyle = 'rgba(' + Math.floor(190 * d) + ',' + Math.floor(230 * d) + ',' + Math.floor(150 * d) + ',0.45)';
      g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke();
    }
    return { map: tex(c, true), normal: normalMap(hf, W, H, 1.6) };
  }
  // 雪原：風紋のゆるい起伏と、細かな粒
  function snow() {
    const W = 256, H = 256, c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), big = fbm(W, H, 61, [3, 7]), mid = fbm(W, H, 62, [14, 40]), r = rng(63), hf = new Float32Array(W * H);
    for (let k = 0; k < W * H; k++) { const v = 0.93 + (big[k] - 0.5) * 0.16 + (mid[k] - 0.5) * 0.07 + (r() - 0.5) * 0.035; img.data[k * 4] = Math.min(255, 246 * v); img.data[k * 4 + 1] = Math.min(255, 250 * v); img.data[k * 4 + 2] = Math.min(255, 255 * (v * 0.9 + 0.1)); img.data[k * 4 + 3] = 255; hf[k] = big[k] * 1.6 + mid[k] * 0.5 + r() * 0.05; }
    g.putImageData(img, 0, 0); return { map: tex(c, true), normal: normalMap(hf, W, H, 3.2) };
  }
  function foliage() {
    const W = 256, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rng(41);
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      const x = r() * W, y = r() * H, s = 2 + r() * 5, v = Math.floor(150 + r() * 105);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3.14, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 500; i++) { const x = r() * W, y = r() * H, s = 2 + r() * 4; g.fillStyle = 'rgba(40,40,40,0.5)'; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); }
    return tex(c, true);
  }

  // ふくらみのある樹冠：正二十面体を細かくして、ノイズで表面をでこぼこにする。下側を暗く（頂点色）
  function canopyGeo() {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const n = Math.sin(v.x * 5.1 + 1.3) * Math.sin(v.y * 4.3 + 0.7) * Math.sin(v.z * 5.7 + 2.1);
      const n2 = Math.sin(v.x * 11.0 + v.z * 7.0) * 0.5;
      const k = 1 + n * 0.16 + n2 * 0.06 + (v.y < -0.3 ? -0.08 : 0);
      p.setXYZ(i, v.x * k, v.y * k * (v.y < 0 ? 0.8 : 1), v.z * k);
      nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z;                 // 丸い法線（なめらかな陰影）
      const ao = 0.55 + 0.45 * Math.min(1, Math.max(0, v.y * 0.7 + 0.6)) + n * 0.08;
      col[i * 3] = ao; col[i * 3 + 1] = ao; col[i * 3 + 2] = ao;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return g;
  }
  // 杉：少しずつずらした3段の円すい
  function cedarGeo() {
    const parts = [[1.0, 0.55, 0.0], [0.78, 0.45, 0.32], [0.52, 0.38, 0.6]];
    const pos = [], col = [], idx = []; let base = 0;
    parts.forEach(function (pt, li) {
      const cg = new THREE.ConeGeometry(pt[0], pt[1], 9, 1, true);
      cg.translate(0, pt[2] + pt[1] / 2, 0);
      const p = cg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const j = Math.sin(x * 9 + z * 7 + li) * 0.06;
        pos.push(x * (1 + j), y, z * (1 + j));
        const ao = y > pt[2] + pt[1] * 0.6 ? 1.0 : 0.72 + 0.1 * li;
        col.push(ao, ao, ao);
      }
      const ix = cg.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
      base += p.count;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }


  // ---------------------------------------------------------------- 路肩の草むら（風でゆれる）
  const SIDEWALK = { city: 1, strip: 1, industrial: 1, suburb: 1, town: 1, onsen: 1, kanetown: 1 };
  const GRASS_COL = { spring: [0x86c058, 0x92c862, 0x78b04c, 0x9ccc6a], summer: [0x5f9a3a, 0x6aa63e, 0x4f8a32, 0x78a844], autumn: [0xb8a85a, 0xa8a858, 0xc4a860, 0x9a9050] };
  const GT = { value: 0 };
  let grassGeo = null, grassMat = null;
  function grassTex() {
    const c = canvas(128, 128), g = c.getContext('2d'), r = rng(77);
    for (let i = 0; i < 46; i++) {
      const x0 = 64 + (r() - 0.5) * 50, lean = (r() - 0.5) * 50, h = 60 + r() * 62, w = 2 + r() * 3.5;
      const v = Math.floor(150 + r() * 105);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.floor(v * 0.92) + ')';
      g.beginPath(); g.moveTo(x0 - w, 128); g.quadraticCurveTo(x0 + lean * 0.3, 128 - h * 0.6, x0 + lean, 128 - h); g.quadraticCurveTo(x0 + lean * 0.3 + w * 0.5, 128 - h * 0.55, x0 + w, 128); g.fill();
    }
    const t = tex(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }
  function grassAssets() {
    if (grassGeo) return;
    const pos = [], uv = [], nor = [];
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
      const v = [[-cx, 0, -cz, 0, 0], [cx, 0, cz, 1, 0], [cx, 0.8, cz, 1, 1], [-cx, 0, -cz, 0, 0], [cx, 0.8, cz, 1, 1], [-cx, 0.8, -cz, 0, 1]];
      v.forEach(function (p) { pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); nor.push(0, 1, 0); });
    }
    grassGeo = new THREE.BufferGeometry();
    grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    grassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    grassMat = new THREE.MeshStandardMaterial({ map: grassTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
    grassMat.onBeforeCompile = function (sh) {
      sh.uniforms.gTime = GT; sh.uniforms.gWind = R13.nature ? R13.nature.wind : { value: new THREE.Vector4() };
      sh.vertexShader = 'uniform float gTime; uniform vec4 gWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;\n transformed.x += sin(gTime * 1.9 + ph) * 0.07 * position.y; transformed.z += cos(gTime * 1.4 + ph) * 0.05 * position.y;\n vec3 gv = vec3(gWind.x, 0.0, gWind.y); float gk = position.y * (gWind.z * 3.0 + gWind.w * sin(gTime * 8.0 + ph * 3.0)) / max(0.01, length(instanceMatrix[0].xyz)); transformed.x += dot(instanceMatrix[0].xyz, gv) * gk; transformed.z += dot(instanceMatrix[2].xyz, gv) * gk;\n#endif');
    };
  }
  function addGrass(self, group, k) {
    const RT = R13.route, CH = 100;
    if (self.season === 'winter' || self.quality === 'light') return;
    const s0 = k * CH; if (s0 < 0 || s0 > RT.TOTAL) return;
    grassAssets();
    const r = rng(k * 131 + 7), cols = GRASS_COL[self.season] || GRASS_COL.autumn, list = [];
    const per = self.quality === 'high' ? 150 : 90;
    const tmp = {};
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < per; i++) {
        const s = s0 + r() * CH;
        const land = RT.landAt(s, side);
        if (SIDEWALK[land] || RT.riverClear(s) || RT.inTunnel(s - 60) || RT.inTunnel(s + 60) || RT.turnAt(s) || s > RT.ROAD_END - 40) continue;
        let near = false; for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 140) near = true;
        for (const sg of RT.SIGNALS) if (Math.abs(s - sg.s) < 30) near = true;
        if (near) continue;
        const o = 0.6 + Math.pow(r(), 1.4) * 5.0;
        const base = RT.edgeW(s, side) + RT.SHOULDER + (side < 0 ? R13.sim.serviceDepth(s) * 4.8 : 0);
        const lat = side * (base + o);
        if (!RT.ownCell(Math.max(0, Math.min(RT.TOTAL - 1, s)), lat, 2.5) || (R13.crossroads && R13.crossroads.hit(s, lat, 0.5))) continue;
        RT.pointAt(s, lat, tmp);
        list.push({ x: tmp.x, y: tmp.y - 0.12, z: tmp.z, sc: 0.5 + r() * 0.55 + (o > 3 ? r() * 0.4 : 0), rot: r() * 6.28, c: cols[Math.floor(r() * cols.length)], f: 0.8 + r() * 0.3 });
      }
    }
    if (!list.length) return;
    const im = new THREE.InstancedMesh(grassGeo, grassMat, list.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(function (o, i) {
      d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.rot, 0); d.scale.set(o.sc, o.sc * (0.8 + o.f * 0.4), o.sc); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); c.setHex(o.c).multiplyScalar(o.f); im.setColorAt(i, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.sharedGeo = true; im.receiveShadow = true;
    im.computeBoundingSphere && im.computeBoundingSphere();
    group.add(im);
  }
  const origChunk = P._buildChunk;
  P._buildChunk = function (k) {
    const group = origChunk.call(this, k);
    try { (R13.nature ? R13.nature.addGrass : addGrass)(this, group, k); } catch (e) { /* 草なしで続ける */ }
    return group;
  };
  const origSeason = P.applyScenery;
  P.applyScenery = function () {                       // 冬は地面の質感を雪に替える
    const M = this.mats, q = this._groundTex ? this._groundTex[this.season === 'winter' ? 1 : 0] : null;
    if (q && M.ground.map !== q.map) { M.ground.map = q.map; M.ground.normalMap = q.normal; M.ground.roughness = this.season === 'winter' ? 0.72 : 0.96; M.ground.needsUpdate = true; }
    return origSeason.apply(this, arguments);
  };
  const origPresent = P._present;
  P._present = function () { GT.value = this.time || 0; return origPresent.apply(this, arguments); };

  const origMaterials = P._materials;
  P._materials = function () {
    origMaterials.call(this);
    const M = this.mats, GE = this.geo;
    try {
      const a = asphalt();
      [M.road, M.bay].forEach(function (m) { m.map = a.map; m.normalMap = a.normal; m.normalScale = new THREE.Vector2(0.5, 0.5); m.needsUpdate = true; });
      const gr = grass(); this._groundTex = [gr, snow()];
      M.ground = new THREE.MeshStandardMaterial({ vertexColors: true, map: gr.map, normalMap: gr.normal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.96, metalness: 0 });
      const fol = foliage();
      M.leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: fol, roughness: 0.85, metalness: 0 });
      M.cedar = new THREE.MeshStandardMaterial({ color: 0x2f5233, vertexColors: true, map: fol, roughness: 0.9, metalness: 0 });
      M.trunk = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.95 });
      GE.canopy = canopyGeo();
      GE.cedar = cedarGeo();
      ['bldg', 'house'].forEach(function (k) {
        const o = M[k];
        M[k] = new THREE.MeshStandardMaterial({ color: 0xffffff, map: o.map, emissive: 0xffffff, emissiveMap: o.emissiveMap, emissiveIntensity: 0, roughness: 0.78, metalness: 0.05 });
      });
      M.wall = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      M.roof = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.15 });
      M.guard = new THREE.MeshStandardMaterial({ color: 0xf0f1f1, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide });
      M.rail = new THREE.MeshStandardMaterial({ color: 0xc9cfd3, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide });
      M.pole = new THREE.MeshStandardMaterial({ color: 0x8e8a82, roughness: 0.7, metalness: 0.2 });
    } catch (e) { /* 失敗しても元の材質のまま */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
