/* roadside.js — 沿道の家と、道路の構造物の作り込み。
   ・住宅：外壁の横張り・サッシの窓・カーテン・玄関・基礎・雨どい・室外機の絵、瓦の段が見える切妻屋根（軒の出も実際に近い寸法に）
   ・橋：コンクリートの地覆と、横桟の高欄（向こうの川が見える）
   ・月山トンネル：覆工コンクリートの継ぎ目と汚れ、白い内装板、2列の照明、ジェットファン、非常口と非常電話の表示、「出口まで○m」 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE) return;
  const RT = R13.route, P = R13.Renderer.prototype, JP = '"Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Meiryo",sans-serif';
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }

  // ---------------------------------------------------------------- 住宅（2階建て。正面の幅いっぱいに1枚）
  function house(lit) {
    const W = 512, H = 288, c = canvas(W, H), g = c.getContext('2d'), r = rng(41);
    g.fillStyle = lit ? '#000' : '#ffffff'; g.fillRect(0, 0, W, H);
    if (!lit) {
      for (let y = 0; y < H; y += 9) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, y, W, 1.5); g.fillStyle = 'rgba(0,0,0,' + r() * 0.035 + ')'; g.fillRect(0, y, W, 9); }
      for (let i = 0; i < 40; i++) { const x = r() * W, l = 20 + r() * 60, y = r() * H * 0.7, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(70,64,54,0.10)'); q.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 4, l); }
      g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(0, 0, W, 9); const e = g.createLinearGradient(0, 9, 0, 34); e.addColorStop(0, 'rgba(0,0,0,0.22)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 9, W, 25);                    // 軒の影
      g.fillStyle = 'rgba(80,72,62,0.55)'; g.fillRect(0, 134, W, 7); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 141, W, 5);                                                                                                                     // 1階と2階の帯
      g.fillStyle = '#8f8c86'; g.fillRect(0, H - 17, W, 17); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H - 17, W, 2); g.fillStyle = 'rgba(90,84,76,0.7)'; g.fillRect(7, 6, 5, H - 20); g.fillRect(W - 12, 6, 5, H - 20);                     // 基礎・雨どい
    }
    const win = function (x, y, w, h, on, sill) {
      if (lit) { if (on) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#ffe8b4'); q.addColorStop(1, '#e8b468'); g.fillStyle = q; g.fillRect(x, y, w, h); } return; }
      g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x - 5, y - 6, w + 10, h + 10); g.fillStyle = '#e6e6e2'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
      const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#8fa3b2'); q.addColorStop(0.4, '#54646f'); q.addColorStop(1, '#2f3a42'); g.fillStyle = q; g.fillRect(x, y, w, h);
      if (r() < 0.75) { g.fillStyle = 'rgba(236,230,214,0.85)'; const k = 0.2 + r() * 0.22; g.fillRect(x, y, w * k, h); g.fillRect(x + w * (1 - k), y, w * k, h); g.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 4; i++) { g.fillRect(x + i * w * k / 4, y, 1.5, h); g.fillRect(x + w * (1 - k) + i * w * k / 4, y, 1.5, h); } }
      g.fillStyle = '#5b5f62'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y, w, 2.5); g.fillRect(x, y + h - 3, w, 3); if (sill) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 6, y + h + 5, w + 12, 4); }
    };
    win(44, 40, 82, 62, true, true); win(206, 48, 46, 46, false, true); win(360, 34, 104, 92, true);
    if (!lit) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(336, 126, 156, 12); g.fillStyle = '#d9d7d0'; g.fillRect(336, 92, 156, 34); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let i = 0; i < 20; i++) g.fillRect(338 + i * 8, 94, 2, 31); g.fillStyle = '#9ea3a6'; g.fillRect(334, 88, 160, 5); }          // バルコニー
    win(40, 176, 128, 82, true); win(388, 186, 76, 48, false, true);
    if (!lit) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(222, 160, 108, 111); g.fillStyle = '#5c4030'; g.fillRect(238, 176, 52, 95); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 4; i++) g.fillRect(238 + i * 13, 176, 2, 95); g.fillStyle = '#c9b06a'; g.fillRect(281, 222, 4, 14); g.fillStyle = '#7f929c'; g.fillRect(296, 176, 16, 95); g.fillStyle = '#8d8a84'; g.fillRect(212, 150, 128, 12);     // 玄関とひさし
      g.fillStyle = '#e4e5e3'; g.fillRect(346, 232, 34, 38); g.fillStyle = '#9aa0a2'; g.beginPath(); g.arc(363, 251, 12, 0, 6.3); g.fill(); g.fillStyle = '#c9cccb'; g.beginPath(); g.arc(363, 251, 4, 0, 6.3); g.fill();                                                       // 室外機
    } else { g.fillStyle = '#ffd98a'; g.fillRect(296, 176, 16, 95); }
    return tex(c, true, false);
  }
  // 切妻屋根：1 × 1 の家に対して、軒の出 8%、けらばの出 6%。厚みのある屋根と、白っぽい破風
  function gable() {
    const o = 0.58, z = 0.56, h = 0.45, dy = -0.036, th = 0.05, pos = [], uv = [], add = function (a, b, c, d, ua, ub, uc, ud) { [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]].forEach(function (q) { pos.push(q[0][0], q[0][1], q[0][2]); uv.push(q[1][0], q[1][1]); }); };
    [1, -1].forEach(function (s) {
      const E = [s * o, dy, z], F = [s * o, dy, -z], R = [0, h, -z], Q = [0, h, z];
      if (s > 0) add(E, F, R, Q, [0, 0], [1, 0], [1, 1], [0, 1]); else add(F, E, Q, R, [0, 0], [1, 0], [1, 1], [0, 1]);
      const e2 = [s * o, dy - th, z], f2 = [s * o, dy - th, -z]; if (s > 0) add(e2, f2, F, E, [0, 0], [1, 0], [1, 0.02], [0, 0.02]); else add(f2, e2, E, F, [0, 0], [1, 0], [1, 0.02], [0, 0.02]);
      const r2 = [0, h - th, -z], q2 = [0, h - th, z]; if (s > 0) { add(e2, E, Q, q2, [2, 0], [2, 0], [2, 0], [2, 0]); add(F, f2, r2, R, [2, 0], [2, 0], [2, 0], [2, 0]); add(f2, e2, q2, r2, [2, 0], [2, 0], [2, 0], [2, 0]); } else { add(E, e2, q2, Q, [2, 0], [2, 0], [2, 0], [2, 0]); add(f2, F, R, r2, [2, 0], [2, 0], [2, 0], [2, 0]); add(e2, f2, r2, q2, [2, 0], [2, 0], [2, 0], [2, 0]); }
    });
    [1, -1].forEach(function (s) { const t = [[-0.5, 0, s * 0.5], [0.5, 0, s * 0.5], [0, h * 0.92, s * 0.5]]; (s > 0 ? [0, 1, 2] : [1, 0, 2]).forEach(function (i) { pos.push(t[i][0], t[i][1], t[i][2]); uv.push(3, 0); }); });                      // 妻の三角の壁
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  // 屋根の材質：瓦の段（28 cm）と縦の継ぎ目を、実際の大きさで。妻の壁と破風は白っぽく
  function roofMat(M) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.08 });
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = 'varying vec3 vRf;\nvarying vec2 vRs;\n' + sh.vertexShader.replace('#include <begin_vertex>', ['#include <begin_vertex>', ' vRf = vec3(uv, 0.0);', '#ifdef USE_INSTANCING', ' vRs = vec2(length(instanceMatrix[2].xyz) * 1.12, length(vec2(length(instanceMatrix[0].xyz) * 0.58, length(instanceMatrix[1].xyz) * 0.48)));', '#else', ' vRs = vec2(1.0);', '#endif'].join('\n')).replace('#include <uv_vertex>', '#include <uv_vertex>');
      sh.fragmentShader = 'varying vec3 vRf;\nvarying vec2 vRs;\n' + sh.fragmentShader.replace('#include <color_fragment>', ['#include <color_fragment>', ' if (vRf.x > 1.5) { diffuseColor.rgb = vRf.x > 2.5 ? vec3(0.62, 0.60, 0.55) : vec3(0.72, 0.70, 0.66); }', ' else { float a = vRf.y * vRs.y / 0.30, b = vRf.x * vRs.x / 0.45; float fa = clamp(1.0 - fwidth(a) * 1.6, 0.0, 1.0), fb = clamp(1.0 - fwidth(b) * 1.6, 0.0, 1.0);', '  float st = mix(0.88, 0.62 + 0.38 * smoothstep(0.0, 0.32, fract(a)), fa); float jt = mix(1.0, 0.86 + 0.14 * smoothstep(0.0, 0.12, abs(fract(b + 0.5 * floor(a)) - 0.5)), fb);', '  diffuseColor.rgb *= st * jt * (vRf.y > 0.965 ? 1.25 : 1.0); }'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'roof-tile'; }; void M; return m;
  }
  // ---------------------------------------------------------------- 橋の高欄（2 m ごとの支柱と横桟。すき間は抜ける）
  function railTex() {
    const c = canvas(128, 128), g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#a9aaa6'; g.fillRect(0, 98, 128, 30); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 98, 128, 3); g.fillStyle = 'rgba(80,76,68,0.25)'; for (let i = 0; i < 9; i++) g.fillRect(i * 15 + 3, 104, 4, 24);
    g.fillStyle = '#d5dadd'; g.fillRect(56, 6, 11, 94); g.fillRect(0, 2, 128, 12); [34, 54, 76].forEach(function (y) { g.fillStyle = '#c3c9cd'; g.fillRect(0, y, 128, 7); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y + 6, 128, 2); }); return tex(c, true, true);
  }
  const origMaterials = P._materials;
  P._materials = function () {
    origMaterials.call(this); const M = this.mats, GE = this.geo;
    try {
      const old = M.house; M.house = new THREE.MeshStandardMaterial({ color: 0xffffff, map: house(false), emissive: 0xffffff, emissiveMap: house(true), emissiveIntensity: old ? old.emissiveIntensity : 0, roughness: 0.85 });
      M.tileRoof = roofMat(M); GE.roof = gable(); M.railOpen = new THREE.MeshStandardMaterial({ map: railTex(), alphaTest: 0.4, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });
    } catch (e) { if (G.console) console.error(e); }
  };

  // ================================================================ 月山トンネル
  function liningTex() {
    // 横：アーチの右すそ→左すそ（1）、縦：12 m
    const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rng(14), img = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const n = (r() - 0.5) * 16; img.data[i * 4] = 168 + n; img.data[i * 4 + 1] = 165 + n; img.data[i * 4 + 2] = 156 + n; img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(40,38,34,0.55)'; g.fillRect(0, 0, W, 5); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 5, W, 3); g.fillStyle = 'rgba(40,38,34,0.12)'; for (let i = 1; i < 6; i++) g.fillRect(0, i * H / 6, W, 1.5);                              // 打ち継ぎ目
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, w = 6 + r() * 30, l = 40 + r() * 160, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(60,56,48,0)'); q.addColorStop(0.5, 'rgba(60,56,48,' + (0.06 + r() * 0.12) + ')'); q.addColorStop(1, 'rgba(60,56,48,0)'); g.fillStyle = q; g.fillRect(x, y, w, l); }
    for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(230,226,214,0.35)'; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += 14 + r() * 20; g.lineTo(x, y); } g.stroke(); }     // 白い析出
    return tex(c, true, true);
  }
  function panelTex() {
    const c = canvas(256, 128), g = c.getContext('2d'), r = rng(7); g.fillStyle = '#e9e8e2'; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 64) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.04 + ')'; g.fillRect(x, 0, 64, 128); g.fillStyle = 'rgba(70,70,66,0.5)'; g.fillRect(x, 0, 2, 128); } g.fillStyle = 'rgba(70,70,66,0.4)'; g.fillRect(0, 62, 256, 2);
    const q = g.createLinearGradient(0, 60, 0, 128); q.addColorStop(0, 'rgba(70,62,50,0)'); q.addColorStop(1, 'rgba(70,62,50,0.55)'); g.fillStyle = q; g.fillRect(0, 60, 256, 68); g.fillStyle = 'rgba(60,54,44,0.12)'; for (let i = 0; i < 30; i++) g.fillRect(r() * 256, 70 + r() * 50, 20 + r() * 60, 2); return tex(c, true, true);
  }
  function signTex(kind) {
    const c = canvas(256, 128), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'exit') { g.fillStyle = '#0c8a4a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = '900 50px ' + JP; g.fillText('非常口', 150, 66); g.beginPath(); g.arc(46, 34, 10, 0, 6.3); g.fill(); g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(44, 50); g.lineTo(40, 76); g.lineTo(58, 104); g.moveTo(40, 76); g.lineTo(20, 98); g.moveTo(24, 62); g.lineTo(44, 52); g.lineTo(64, 66); g.stroke(); }
    else if (kind === 'sos') { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#d2302a'; g.fillRect(8, 8, 240, 112); g.fillStyle = '#fff'; g.font = '900 64px sans-serif'; g.fillText('SOS', 128, 52); g.font = '900 26px ' + JP; g.fillText('非常電話', 128, 98); }
    else { g.fillStyle = '#0c5fa8'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, 244, 116); g.fillStyle = '#fff'; g.font = '900 34px ' + JP; g.fillText('出口まで', 128, 42); g.font = '900 46px sans-serif'; g.fillText(kind, 128, 90); }
    return tex(c, true, false);
  }
  let TM = null;
  function tmats() {
    if (TM) return TM; const own = function (o) { return new THREE.MeshStandardMaterial(o); };
    TM = { lining: own({ color: 0x8a6a48, map: liningTex(), roughness: 0.93, side: THREE.DoubleSide }), panel: own({ color: 0xa8845c, map: panelTex(), roughness: 0.42, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }), light: new THREE.MeshBasicMaterial({ color: 0xffb648 }), body: own({ color: 0x8f9498, roughness: 0.5, metalness: 0.5 }), dark: own({ color: 0x1c1e20, roughness: 0.7, side: THREE.DoubleSide }), signs: {}, walk: own({ color: 0xa3a19a, roughness: 0.9 }) }; TM.light.toneMapped = false; return TM;
  }
  function sign(kind) { const T = tmats(); if (!T.signs[kind]) { const t = signTex(kind); T.signs[kind] = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.5 }); } return T.signs[kind]; }
  const origTunnel = P._tunnel;
  P._tunnel = function (group, s0, s1) {
    const self = this, T = tmats(), W = function (s) { return Math.max(RT.halfWidth(s), RT.halfWidthR(s)) + RT.SHOULDER + 0.5; }, tmp = {};
    // 坑口と山の土は元のまま（中の筒だけ描き直す）
    const before = group.children.length; origTunnel.call(this, group, s0, s1); const made = group.children.slice(before);
    RT.TUNNELS.forEach(function (t) {
      const a = Math.max(s0, t.start), b = Math.min(s1, t.end); if (a >= b) return;
      // 元の筒（0）・白い板（2）・照明（3）を外す。1 は山の土
      [made[0], made[2], made[3]].forEach(function (m) { if (m && (m.isMesh || m.isInstancedMesh)) { group.remove(m); if (m.geometry) m.geometry.dispose(); } });
      const NA = 18, prof = function (s) { const w = W(s), L = [[-w, -0.1], [-w, 2.0], [-w, 3.9]]; for (let i = 1; i < NA; i++) { const g = Math.PI - i * Math.PI / NA; L.push([w * Math.cos(g), 3.9 + 3.4 * Math.sin(g)]); } L.push([w, 3.9], [w, 2.0], [w, -0.1]); return L; };
      const pos = [], nor = [], uv = [], idx = [], ppos = [], puv = [], pidx = [], pnor = [], step = 5; let rows = 0;
      for (let s = a; s <= b + 0.01; s += step) {
        const sc = Math.min(s, b), L = prof(sc), p0 = RT.pointAt(sc, 0), h = p0.h; let acc = 0;
        for (let i = 0; i < L.length; i++) {
          RT.pointAt(sc, L[i][0], tmp); pos.push(tmp.x, tmp.y + L[i][1], tmp.z); if (i) acc += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); uv.push(acc / 24, sc / 12);
          const w = W(sc); let nx = -L[i][0] / w, ny = L[i][1] > 3.9 ? -(L[i][1] - 3.9) / 3.4 : 0; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; nor.push(Math.cos(h) * nx, ny, Math.sin(h) * nx);
        }
        [-1, 1].forEach(function (sd) { const w = W(sc) - 0.03; [[0.35, 0], [2.75, 1]].forEach(function (q) { RT.pointAt(sc, sd * w, tmp); ppos.push(tmp.x, tmp.y + q[0], tmp.z); puv.push(sc / 4.8, q[1]); pnor.push(-sd * Math.cos(h), 0, -sd * Math.sin(h)); }); });
        rows++; if (sc >= b) break;
      }
      const n = NA + 5; for (let r = 0; r + 1 < rows; r++) { for (let i = 0; i + 1 < n; i++) { const k = r * n + i; idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); } for (let q = 0; q < 2; q++) { const k = r * 4 + q * 2; pidx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); } }
      const mk = function (P0, N0, U0, I0, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U0, 2)); g.setIndex(I0); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o); return o; };
      const tube = mk(pos, nor, uv, idx, T.lining); tube.castShadow = true; mk(ppos, pnor, puv, pidx, T.panel);
      // 照明：両側に 8 m おき。ジェットファン：300 m ごとに2基。非常口・非常電話・出口までの表示
      const put = function (geo, mat, list) { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D(); list.forEach(function (o, i) { RT.pointAt(o.s, o.lat, tmp); d.position.set(tmp.x, tmp.y + o.y, tmp.z); d.rotation.set(0, -tmp.h, o.r || 0, 'YXZ'); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; group.add(im); };
      const li = []; for (let s = Math.ceil(a / 8) * 8; s < b; s += 8) [-1, 1].forEach(function (sd) { li.push({ s: s, lat: sd * W(s) * 0.66, y: 3.9 + 3.4 * Math.sqrt(1 - 0.66 * 0.66) - 0.12, r: sd * 0.62 }); }); put(new THREE.BoxGeometry(0.34, 0.09, 1.7), T.light, li);
      const fan = [], fd = []; for (let s = t.start + 150; s < t.end - 100; s += 300) if (s >= a && s < b) [-1.5, 1.5].forEach(function (x) { fan.push({ s: s, lat: x, y: 6.35 }); fd.push({ s: s - 1.62, lat: x, y: 6.35 }); }); const cg = new THREE.CylinderGeometry(0.62, 0.62, 3.2, 20, 1, false); cg.rotateX(Math.PI / 2); put(cg, T.body, fan); put(new THREE.CircleGeometry(0.5, 18), T.dark, fd);
      const plate = function (s, sd, y, k, w, h2) { if (s < a || s >= b) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h2), sign(k)); RT.pointAt(s, sd * (W(s) - 0.95), tmp); m.position.set(tmp.x, tmp.y + y, tmp.z); m.rotation.y = -tmp.h + (-sd) * 0.9; group.add(m); };
      for (let s = t.start + 100; s < t.end - 60; s += 200) { plate(s, -1, 3.35, 'exit', 1.7, 0.85); plate(s + 100, -1, 3.3, 'sos', 1.3, 0.65); } [1200, 800, 400].forEach(function (d) { plate(t.end - d + 24, -1, 4.15, d + ' m', 1.9, 0.95); });
    }); void self;
  };
  R13.roadside = { house: house, prepare: function () { tmats(); ['exit', 'sos', '1200 m', '800 m', '400 m'].forEach(sign); } };
})(typeof window !== 'undefined' ? window : globalThis);
