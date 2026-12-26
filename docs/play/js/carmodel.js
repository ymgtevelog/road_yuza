/* carmodel.js — 自分の車の詳しいモデル（丸みのある車体、クリア塗装、ガラスの映り込み、ホイール、前輪の操舵、
   LEDの尾灯、ナンバープレート）。他の車（NPC）は renderer.js の軽いモデルのまま。 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE) return;
  const P = R13.Renderer.prototype;
  const TAIL_OFF = 0x4a0b0b, STOP_OFF = 0x2a0707;

  function sideShape(pts) {
    const s = new THREE.Shape();
    pts.forEach(function (p, i) { if (i === 0) s.moveTo(-p[0], p[1]); else s.lineTo(-p[0], p[1]); });
    s.closePath();
    return s;
  }
  // 横から見た形（z＝前後、y＝高さ）を、車幅方向に押し出して角を丸める
  function extrudeSide(pts, width, bevel, segs) {
    const g = new THREE.ExtrudeGeometry(sideShape(pts), { depth: Math.max(0.01, width - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: segs || 3, curveSegments: 6, steps: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(-(width - bevel * 2) / 2, 0, 0);
    g.computeVertexNormals();
    return g;
  }
  let plateTex = null;
  function makePlateTex() {
    if (plateTex) return plateTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#1f5a36'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 120);
    g.fillStyle = '#1f5a36'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 30px sans-serif'; g.fillText('山形 300', 128, 30);
    g.font = '700 26px sans-serif'; g.fillText('ゆ', 34, 88);
    g.font = '800 58px sans-serif'; g.fillText('38-00', 146, 86);
    plateTex = new THREE.CanvasTexture(c); plateTex.encoding = THREE.sRGBEncoding; plateTex.anisotropy = 4;
    return plateTex;
  }

  function wheel(R, Wt, mats, rimMat) {
    const grp = new THREE.Group();
    // タイヤ：側面に丸みのある断面を回転させて作る
    const prof = [];
    const hw = Wt / 2, r0 = R * 0.66;
    prof.push(new THREE.Vector2(r0, -hw * 0.9));
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; prof.push(new THREE.Vector2(R - 0.05 + Math.cos(a) * 0.05, -hw + 0.05 + Math.sin(a) * 0.05 + 0.05)); }
    for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; prof.push(new THREE.Vector2(R - 0.05 + Math.cos(a) * 0.05, hw - 0.05 + Math.sin(a) * 0.05)); }
    prof.push(new THREE.Vector2(r0, hw * 0.9));
    const tg = new THREE.LatheGeometry(prof, 28); tg.rotateZ(Math.PI / 2);
    grp.add(new THREE.Mesh(tg, mats.tire));
    // ホイール：皿＋5本スポーク＋センターキャップ
    const disc = new THREE.CylinderGeometry(r0 * 0.98, r0 * 0.98, Wt * 0.5, 24); disc.rotateZ(Math.PI / 2);
    grp.add(new THREE.Mesh(disc, mats.dark));
    const lip = new THREE.TorusGeometry(r0 * 0.95, 0.018, 6, 28); lip.rotateY(Math.PI / 2);
    [-1, 1].forEach(function (sd) { const m = new THREE.Mesh(lip, rimMat); m.position.x = sd * Wt * 0.27; grp.add(m); });
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.BoxGeometry(0.05, r0 * 0.92, 0.07); sp.translate(0, r0 * 0.46, 0);
      [-1, 1].forEach(function (sd) {
        const m = new THREE.Mesh(sp, rimMat); m.rotation.x = i / 5 * Math.PI * 2; m.position.x = sd * Wt * 0.26; grp.add(m);
      });
    }
    const cap = new THREE.CylinderGeometry(r0 * 0.18, r0 * 0.18, Wt * 0.56, 12); cap.rotateZ(Math.PI / 2);
    grp.add(new THREE.Mesh(cap, rimMat));
    const brake = new THREE.CylinderGeometry(r0 * 0.7, r0 * 0.7, 0.04, 20); brake.rotateZ(Math.PI / 2);
    grp.add(new THREE.Mesh(brake, mats.metal));
    return grp;
  }

  // 動かない部品を材質ごとに1つにまとめる（描画の回数を減らす）
  function mergeStatic(g, keep) {
    const byMat = new Map();
    g.updateMatrixWorld(true);
    g.children.slice().forEach(function (o) {
      if (!o.isMesh || keep.indexOf(o) >= 0) return;
      const arr = byMat.get(o.material) || []; arr.push(o); byMat.set(o.material, arr);
    });
    byMat.forEach(function (list, mat) {
      if (list.length < 2) return;
      const pos = [], nor = [], uv = [], col = []; let hasCol = false;
      list.forEach(function (m) {
        const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
        geo.applyMatrix4(m.matrix);
        const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, Cc = geo.attributes.color; if (Cc) hasCol = true;
        for (let i = 0; i < P.count; i++) {
          pos.push(P.getX(i), P.getY(i), P.getZ(i));
          if (N) nor.push(N.getX(i), N.getY(i), N.getZ(i)); else nor.push(0, 1, 0);
          if (U) uv.push(U.getX(i), U.getY(i)); else uv.push(0, 0);
          if (Cc) col.push(Cc.getX(i), Cc.getY(i), Cc.getZ(i)); else col.push(1, 1, 1);
        }
        geo.dispose(); m.geometry.dispose(); g.remove(m);
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (hasCol) mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const mm = new THREE.Mesh(mg, mat); mm.castShadow = true; g.add(mm);
    });
  }

  const BADGES = {};
  function makeBadge(name) {
    let badgeTex = BADGES[name]; if (badgeTex) return badgeTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 64); g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = 'italic 800 44px sans-serif';
    g.lineWidth = 3; g.strokeStyle = 'rgba(40,44,48,0.8)'; g.strokeText(name, 246, 34); g.fillStyle = '#e4e8ec'; g.fillText(name, 246, 34);
    badgeTex = new THREE.CanvasTexture(c); badgeTex.encoding = THREE.sRGBEncoding; badgeTex.anisotropy = 4; BADGES[name] = badgeTex; return badgeTex;
  }
  function buildHero(spec, colorHex, mats, kind) {
    const BK = R13.bodykit, g = new THREE.Group(), L = spec.len, W = spec.wid, H = spec.hgt;
    const paint = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(colorHex).multiplyScalar(0.86), vertexColors: true, metalness: 0.3, roughness: 0.42, clearcoat: 1.0, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
    paint.envMapIntensity = 0.55;
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x070b0f, metalness: 0.2, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }); glass.envMapIntensity = 1.1;
    const black = new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.7, metalness: 0.1 }); black.envMapIntensity = 0.5;
    const gloss = new THREE.MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xc9ced3, roughness: 0.18, metalness: 1.0, side: THREE.DoubleSide });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0x2e0507, roughness: 0.14, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x300103, emissiveIntensity: 0.35 });
    const hlens = new THREE.MeshPhysicalMaterial({ color: 0x9aa4ac, roughness: 0.1, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.03 });
    const well = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc4c9ce, roughness: 0.22, metalness: 0.9 });
    const tail = new THREE.MeshStandardMaterial({ color: TAIL_OFF, emissive: 0xff0000, emissiveIntensity: 0.05, roughness: 0.25 }); tail.toneMapped = false;
    const stop = new THREE.MeshBasicMaterial({ color: STOP_OFF }); stop.toneMapped = false;
    const blink = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xffa020, emissiveIntensity: 0 });
    const plate = new THREE.MeshStandardMaterial({ map: makePlateTex(), roughness: 0.5 });
    const badge = new THREE.MeshStandardMaterial({ map: makeBadge(kind === 'sport' ? 'GASSAN' : (kind === 'kei' ? 'SATOYAMA' : 'YUZA')), transparent: true, roughness: 0.3, metalness: 0.4, depthWrite: false });
    const MAT = { paint: paint, glass: glass, black: black, gloss: gloss, chrome: chrome, lens: lens, hlens: hlens, well: well, head: mats.head, tail: tail, stop: stop, blink: blink, plate: plate, badge: badge };
    const parts = { paint: paint, tail: tail, stop: stop, blink: blink, wheels: [], steer: [] };
    const info = BK.carParts(kind, L, W, H, true, function (k, geo) { const m = new THREE.Mesh(geo, MAT[k]); g.add(m); });
    BK.cutArches(paint, info, W); BK.cutArches(black, info, W);
    if (kind === 'sport') {                                                                        // 後ろの羽根
      const z = L / 2 - 0.16, y = info.shells.topY(z) + 0.16;
      const wing = new THREE.Mesh(BK_box(W * 0.84, 0.028, 0.24), paint); wing.position.set(0, y, z); wing.rotation.x = 0.1; wing.updateMatrix(); g.add(wing);
      [-1, 1].forEach(function (sd) { const st = new THREE.Mesh(BK_box(0.03, 0.15, 0.12), black); st.position.set(sd * W * 0.3, y - 0.08, z); g.add(st); });
    }
    info.wz.forEach(function (z, fi) {
      [-1, 1].forEach(function (sd) {
        const pivot = new THREE.Group(); pivot.position.set(sd * (W / 2 - 0.115), info.wheelR, z); g.add(pivot);
        const w = wheel(info.wheelR, 0.225, mats, rimMat); pivot.add(w);
        parts.wheels.push(w);
        if (fi === 0) parts.steer.push(pivot);
      });
    });
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
    mergeStatic(g, []);
    if (mats.beam) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 24).rotateX(-Math.PI / 2).translate(0, 0, -12), mats.beam);
      beam.position.set(0, 0.05, -L / 2 + 0.3); beam.renderOrder = 2; g.add(beam);
    }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, L * 1.22), new THREE.MeshBasicMaterial({ color: 0x000000, map: BK.softShadow(), transparent: true, opacity: 0.72, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    g.userData.parts = parts;
    return g;
  }
  function BK_box(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }

  R13.carmodel = { extrudeSide: extrudeSide, makePlateTex: makePlateTex };

  P.setPlayerCar = function (car, colorHex) {
    while (this.player.children.length) {
      const c = this.player.children.pop();
      c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    const kind = car.id === 'sport' ? 'sport' : (car.id === 'compact' ? 'kei' : 'sedan');
    const m = buildHero({ len: car.dims.len, wid: car.dims.wid, hgt: car.dims.hgt }, colorHex, this.mats, kind);
    this.playerMesh = m;
    this.player.add(m);
  };
})(typeof window !== 'undefined' ? window : globalThis);
