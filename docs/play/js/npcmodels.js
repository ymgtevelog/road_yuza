/* npcmodels.js — 他の車（NPC）のモデル。
   ・乗用車（セダン・軽・ワゴン・SUV）：丸みのある車体とガラスの窓。部品は型ごとに1度だけ作って使い回し、
     材質ごとにまとめて描画回数を抑える（色だけ車ごと）
   ・トラック：架空の配送会社「庄内青果便」（緑）・「庄内鮮魚便」（紺・冷凍車）・「庄内米穀便」（えんじ）。荷台の横と後ろに絵と社名 */
(function (G) {
  'use strict';
  const R13 = G.R13, THREE = G.THREE;
  if (!R13 || !R13.Renderer || !THREE || !R13.carmodel) return;
  const P = R13.Renderer.prototype;
  const TAIL_OFF = 0x4a0b0b, STOP_OFF = 0x2a0707;
  const extrudeSide = R13.carmodel.extrudeSide;
  const FONT = '"Noto Sans JP", "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif';

  // ---------------------------------------------------------------- 共通の材質
  let S = null;
  function shared(mats) {
    if (S) return S;
    S = {
      glass: new THREE.MeshStandardMaterial({ color: 0x0d1318, metalness: 0.35, roughness: 0.08, side: THREE.DoubleSide }),
      trim: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, metalness: 0.25 }),
      wheel: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, metalness: 0.3 }),
      box: new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.42, metalness: 0.35 }),
      head: mats.head,
      blob: new THREE.MeshBasicMaterial({ color: 0x000000, map: R13.bodykit.softShadow(), transparent: true, opacity: 0.62, depthWrite: false }),
      cab: { seika: new THREE.MeshStandardMaterial({ color: 0x3a8a40, roughness: 0.35, metalness: 0.25 }),
             sengyo: new THREE.MeshStandardMaterial({ color: 0x1d4a86, roughness: 0.35, metalness: 0.25 }),
             beikoku: new THREE.MeshStandardMaterial({ color: 0x8a2a24, roughness: 0.35, metalness: 0.25 }) },
      side: {}, rear: {}
    };
    S.glass.envMapIntensity = 1.2;
    ['seika', 'sengyo', 'beikoku'].forEach(function (k) {
      S.side[k] = new THREE.MeshStandardMaterial({ map: liveryTex(k, 'side'), roughness: 0.4, metalness: 0.15 });
      S.rear[k] = new THREE.MeshStandardMaterial({ map: liveryTex(k, 'rear'), roughness: 0.4, metalness: 0.15 });
    });
    return S;
  }

  // ---------------------------------------------------------------- 荷台の絵（キャンバスに描く）
  function melon(g, x, y, r) {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, '#c9dc96'); gr.addColorStop(0.6, '#8fb35c'); gr.addColorStop(1, '#5d8236');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(245,248,232,0.85)'; g.lineWidth = Math.max(1, r * 0.035);
    let sd = 7; const rnd = function () { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    for (let i = 0; i < 26; i++) {
      g.beginPath(); let px = x + (rnd() - 0.5) * 2 * r, py = y + (rnd() - 0.5) * 2 * r; g.moveTo(px, py);
      for (let j = 0; j < 4; j++) { px += (rnd() - 0.5) * r * 0.6; py += (rnd() - 0.5) * r * 0.6; g.lineTo(px, py); }
      g.stroke();
    }
    g.restore();
    g.strokeStyle = '#5b6a2a'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(x - r * 0.18, y - r * 1.12); g.lineTo(x + r * 0.18, y - r * 1.12); g.moveTo(x, y - r * 1.12); g.lineTo(x, y - r * 0.92); g.stroke();
  }
  function kaki(g, x, y, r) {
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffc15a'); gr.addColorStop(0.7, '#f08a24'); gr.addColorStop(1, '#c95b16');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3f7a2c';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.28, y - r * 0.8 + Math.sin(a) * r * 0.12, r * 0.3, r * 0.12, a, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#5a3d1e'; g.fillRect(x - r * 0.05, y - r * 1.02, r * 0.1, r * 0.18);
  }
  function mame(g, x, y, r, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    const gr = g.createLinearGradient(0, -r * 0.4, 0, r * 0.4); gr.addColorStop(0, '#9ccc5a'); gr.addColorStop(1, '#5f9433');
    g.fillStyle = gr; g.beginPath();
    g.moveTo(-r * 1.4, 0);
    for (let i = 0; i <= 3; i++) { const cx = -r + i * r * 0.8; g.quadraticCurveTo(cx - r * 0.2, -r * 0.62, cx + r * 0.2, -r * 0.42); }
    g.lineTo(r * 1.5, -r * 0.1); g.quadraticCurveTo(r * 0.2, r * 0.62, -r * 1.4, 0); g.fill();
    g.strokeStyle = 'rgba(40,80,20,0.6)'; g.lineWidth = r * 0.06; g.stroke();
    g.restore();
  }
  function ine(g, x, y, h) {
    g.strokeStyle = '#c99b2e'; g.lineWidth = h * 0.03;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.1, y - h * 0.7, x + h * 0.45, y - h * 0.9); g.stroke();
    g.fillStyle = '#e8bd45';
    for (let i = 0; i < 9; i++) { const t = 0.45 + i * 0.06; const px = x + h * (0.1 + t * 0.38), py = y - h * (0.55 + t * 0.4) + i * h * 0.02; g.beginPath(); g.ellipse(px, py, h * 0.035, h * 0.06, 0.6, 0, Math.PI * 2); g.fill(); }
  }
  function fish(g, x, y, len, body, belly, spots, dir) {
    g.save(); g.translate(x, y); g.scale(dir || 1, 1);
    const h = len * 0.26;
    const gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, body); gr.addColorStop(0.62, body); gr.addColorStop(1, belly);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-len * 0.5, 0);
    g.bezierCurveTo(-len * 0.35, -h * 1.1, len * 0.25, -h * 1.05, len * 0.38, -h * 0.15);
    g.lineTo(len * 0.56, -h * 0.75); g.lineTo(len * 0.52, 0); g.lineTo(len * 0.56, h * 0.75); g.lineTo(len * 0.38, h * 0.15);
    g.bezierCurveTo(len * 0.25, h * 1.0, -len * 0.35, h * 0.95, -len * 0.5, 0); g.fill();
    g.fillStyle = body; g.globalAlpha = 0.85;                          // 背びれ
    g.beginPath(); g.moveTo(-len * 0.15, -h * 0.85); g.lineTo(-len * 0.02, -h * 1.35); g.lineTo(len * 0.2, -h * 0.8); g.fill();
    g.globalAlpha = 1;
    if (spots) { g.fillStyle = spots; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-len * 0.3 + (i * 37 % 100) / 100 * len * 0.6, -h * 0.5 + (i * 53 % 100) / 100 * h * 0.6, len * 0.012, 0, Math.PI * 2); g.fill(); } }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-len * 0.36, -h * 0.22, len * 0.035, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(-len * 0.365, -h * 0.22, len * 0.018, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = len * 0.01; g.beginPath(); g.arc(-len * 0.28, 0, h * 0.6, -1.1, 1.1); g.stroke();
    g.restore();
  }
  function kaki_oyster(g, x, y, r) {
    const gr = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    gr.addColorStop(0, '#d7d2c6'); gr.addColorStop(1, '#7f7a70');
    g.fillStyle = gr; g.beginPath();
    for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, rr = r * (0.85 + 0.15 * Math.sin(i * 2.7)); const px = x + Math.cos(a) * rr * 1.3, py = y + Math.sin(a) * rr * 0.8; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.fill();
    g.strokeStyle = 'rgba(70,65,60,0.5)'; g.lineWidth = r * 0.06;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(x, y, r * 1.3 * i / 4, r * 0.8 * i / 4, 0, 0, Math.PI * 2); g.stroke(); }
  }
  // 米俵（わらの俵と縄）
  function tawara(g, x, y, r) {
    const gr = g.createLinearGradient(x, y - r * 0.7, x, y + r * 0.7); gr.addColorStop(0, '#efd78e'); gr.addColorStop(0.5, '#d8b25a'); gr.addColorStop(1, '#a88232');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.25, r * 0.72, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(120,85,30,0.45)'; g.lineWidth = r * 0.03;
    for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(x - r * 1.2, y + i * r * 0.1); g.quadraticCurveTo(x, y + i * r * 0.1 + r * 0.05, x + r * 1.2, y + i * r * 0.1); g.stroke(); }
    g.fillStyle = '#c9a24c'; [-1, 1].forEach(function (sd) { g.beginPath(); g.ellipse(x + sd * r * 1.18, y, r * 0.22, r * 0.66, 0, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = '#6a4518'; g.lineWidth = r * 0.09;
    [-0.6, 0, 0.6].forEach(function (k) { g.beginPath(); g.ellipse(x + k * r, y, r * 0.12, r * 0.71, 0, 0, Math.PI * 2); g.stroke(); });
  }
  // 白い米袋
  function komebukuro(g, x, y, w, h, label) {
    g.fillStyle = '#fbfaf4'; g.beginPath(); g.moveTo(x - w / 2, y - h / 2 + h * 0.08); g.quadraticCurveTo(x, y - h / 2 - h * 0.04, x + w / 2, y - h / 2 + h * 0.08);
    g.lineTo(x + w / 2 * 0.96, y + h / 2); g.lineTo(x - w / 2 * 0.96, y + h / 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#b3261e'; g.fillRect(x - w * 0.36, y - h * 0.18, w * 0.72, h * 0.42);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, label, w * 0.62, h * 0.3, '900'); g.fillText(label, x, y + h * 0.03);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  // 山居倉庫（白壁と黒い瓦の切妻が並び、裏にケヤキ並木）
  function souko(g, x, y, w, h) {
    const n = 4, bw = w / n;
    g.fillStyle = '#3d6a34';                                            // 裏のケヤキ
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + w * (i + 0.5) / 9, y - h * 0.86, w * 0.075, h * 0.3, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#2e5428';
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(x + w * (i + 1) / 9, y - h * 0.7, w * 0.06, h * 0.22, 0, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < n; i++) {
      const x0 = x + i * bw;
      g.fillStyle = '#ebe4d2'; g.fillRect(x0 + bw * 0.04, y - h * 0.5, bw * 0.92, h * 0.5);
      g.strokeStyle = '#8f846e'; g.lineWidth = 2; g.strokeRect(x0 + bw * 0.04, y - h * 0.5, bw * 0.92, h * 0.5);
      g.fillStyle = '#7d6a55'; g.fillRect(x0 + bw * 0.04, y - h * 0.1, bw * 0.92, h * 0.1);   // 腰の板張り
      g.fillStyle = '#26262a'; g.beginPath(); g.moveTo(x0 - bw * 0.02, y - h * 0.48); g.lineTo(x0 + bw / 2, y - h * 0.8); g.lineTo(x0 + bw * 1.02, y - h * 0.48); g.closePath(); g.fill();
      g.fillStyle = '#4a3a2c'; g.fillRect(x0 + bw * 0.42, y - h * 0.34, bw * 0.16, h * 0.24);
    }
  }
  function fitText(g, txt, maxW, size, weight) {
    let s = size; g.font = weight + ' ' + s + 'px ' + FONT;
    while (g.measureText(txt).width > maxW && s > 10) { s -= 2; g.font = weight + ' ' + s + 'px ' + FONT; }
    return s;
  }
  function ribs(g, w, h, step) {
    for (let x = step / 2; x < w; x += step) {
      g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(x, 0, 3, h);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, 0, 2, h);
    }
  }
  function liveryTex(kind, face) {
    const side = face === 'side';
    const w = side ? 1024 : 512, h = side ? 400 : 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const seika = kind === 'seika', kome = kind === 'beikoku';
    const main = kome ? '#7a1f1a' : (seika ? '#1f6b2c' : '#0f3a6e'), light = kome ? '#c9952a' : (seika ? '#57b04a' : '#2b7cc4');
    const NAME = kome ? '庄内米穀便' : (seika ? '庄内青果便' : '庄内鮮魚便');
    const EN = kome ? 'SHONAI RICE EXPRESS' : (seika ? 'SHONAI SEIKA EXPRESS' : 'SHONAI FRESH FISH');
    const COPY = kome ? '庄内平野の新米を、ふっくら届ける。' : (seika ? '庄内の旬を、まっすぐ届ける。' : '日本海の朝どれを、その日のうちに。');
    g.fillStyle = '#f5f6f2'; g.fillRect(0, 0, w, h);
    ribs(g, w, h, side ? 64 : 56);
    if (side) {
      // 下の帯
      if (kome) {
        // 黄金色の田んぼの帯と、えんじの線
        const gr = g.createLinearGradient(0, h * 0.78, 0, h); gr.addColorStop(0, '#e9c45a'); gr.addColorStop(1, '#b8861e');
        g.fillStyle = gr; g.fillRect(0, h * 0.8, w, h * 0.2);
        g.strokeStyle = 'rgba(150,105,25,0.55)'; g.lineWidth = 2;
        for (let x = 0; x < w; x += 9) { g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 3, h * 0.9, x + 7, h * 0.82 + (x % 27) * 0.3); g.stroke(); }
        g.fillStyle = main; g.fillRect(0, h * 0.775, w, h * 0.025);
      } else if (seika) {
        const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, main); gr.addColorStop(1, light);
        g.fillStyle = gr; g.fillRect(0, h * 0.8, w, h * 0.2);
        g.fillStyle = '#f2c230'; g.fillRect(0, h * 0.775, w, h * 0.022);
      } else {
        g.fillStyle = main; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.78 + Math.sin(x / 70) * 9 + Math.sin(x / 23) * 3);
        g.lineTo(w, h); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.beginPath();
        for (let x = 0; x <= w; x += 8) { const y = h * 0.84 + Math.sin(x / 55 + 1) * 7; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
        g.fillStyle = light; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.9 + Math.sin(x / 40 + 2) * 5);
        g.lineTo(w, h); g.fill();
      }
      // 社名
      g.fillStyle = main; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      fitText(g, NAME, w * 0.5, 132, '900');
      g.fillText(NAME, w * 0.05, h * 0.45);
      g.fillStyle = light; fitText(g, EN, w * 0.48, 34, '800');
      g.fillText(EN, w * 0.055, h * 0.56);
      g.fillStyle = '#333'; fitText(g, COPY, w * 0.46, 30, '700');
      g.fillText(COPY, w * 0.055, h * 0.7);
      // 絵
      if (kome) {
        souko(g, w * 0.55, h * 0.46, w * 0.42, h * 0.4);
        tawara(g, w * 0.66, h * 0.66, h * 0.11);
        tawara(g, w * 0.8, h * 0.66, h * 0.11);
        tawara(g, w * 0.73, h * 0.53, h * 0.11);
        komebukuro(g, w * 0.92, h * 0.58, w * 0.1, h * 0.36, 'つや姫');
        ine(g, w * 0.5, h * 0.79, h * 0.55);
      } else if (seika) {
        ine(g, w * 0.6, h * 0.76, h * 0.55);
        melon(g, w * 0.72, h * 0.46, h * 0.19);
        kaki(g, w * 0.86, h * 0.36, h * 0.13);
        kaki(g, w * 0.93, h * 0.55, h * 0.1);
        mame(g, w * 0.84, h * 0.64, h * 0.075, -0.25);
        mame(g, w * 0.66, h * 0.7, h * 0.065, 0.2);
      } else {
        fish(g, w * 0.74, h * 0.34, w * 0.25, '#7c6a58', '#f1ece2', 'rgba(60,45,35,0.5)', 1);     // 寒鱈
        fish(g, w * 0.82, h * 0.6, w * 0.18, '#e0606a', '#ffe4e0', 'rgba(80,150,230,0.8)', -1);  // 真鯛
        kaki_oyster(g, w * 0.62, h * 0.62, h * 0.07);
        // 冷蔵・冷凍のしるし
        g.strokeStyle = '#c8202a'; g.lineWidth = 5; g.strokeRect(w * 0.885, h * 0.06, w * 0.09, h * 0.14);
        g.fillStyle = '#c8202a'; fitText(g, '冷凍', w * 0.075, 34, '900'); g.textAlign = 'center'; g.fillText('冷凍', w * 0.93, h * 0.17); g.textAlign = 'left';
      }
    } else {
      // 後ろの扉（観音開き）
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(w / 2 - 2, 0, 4, h);
      g.fillStyle = '#9aa0a5';
      [w * 0.38, w * 0.62].forEach(function (x) { g.fillRect(x - 6, h * 0.12, 12, h * 0.62); g.fillRect(x - 22, h * 0.4, 44, 14); });
      g.fillStyle = main; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, NAME, w * 0.84, 84, '900'); g.fillText(NAME, w / 2, h * 0.22);
      g.fillStyle = light; fitText(g, EN, w * 0.8, 26, '800');
      g.fillText(EN, w / 2, h * 0.33);
      if (kome) { tawara(g, w * 0.4, h * 0.58, h * 0.07); tawara(g, w * 0.6, h * 0.58, h * 0.07); tawara(g, w * 0.5, h * 0.48, h * 0.07); }
      else if (seika) { melon(g, w * 0.42, h * 0.55, h * 0.1); kaki(g, w * 0.6, h * 0.57, h * 0.075); }
      else { fish(g, w * 0.5, h * 0.55, w * 0.34, '#7c6a58', '#f1ece2', 'rgba(60,45,35,0.5)', 1); }
      // 反射板（赤白の斜め縞）
      const y0 = h * 0.82;
      for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#d22a2a' : '#f4f4f4'; g.beginPath(); g.moveTo(x, y0 + h * 0.12); g.lineTo(x + 32, y0 + h * 0.12); g.lineTo(x + 48, y0); g.lineTo(x + 16, y0); g.fill(); }
      g.fillStyle = '#222'; g.fillRect(0, h * 0.94, w, h * 0.06);
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    return t;
  }

  // ---------------------------------------------------------------- 形を集めて材質ごとにまとめる
  function Collector() { this.slots = {}; }
  Collector.prototype.add = function (slot, geo, pos, rot, color) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    m.compose(new THREE.Vector3(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0), q, new THREE.Vector3(1, 1, 1));
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m);
    if (color != null) {
      const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    (this.slots[slot] = this.slots[slot] || []).push(g);
  };
  Collector.prototype.build = function () {
    const out = {};
    Object.keys(this.slots).forEach(function (k) {
      const list = this.slots[k], pos = [], nor = [], uv = [], col = [];
      const vc = list.some(function (g) { return g.attributes.color; });
      list.forEach(function (g) {
        if (!g.attributes.normal) g.computeVertexNormals();
        const P3 = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
        for (let i = 0; i < P3.count; i++) {
          pos.push(P3.getX(i), P3.getY(i), P3.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
          if (U) uv.push(U.getX(i), U.getY(i)); else uv.push(0, 0);
          if (vc) { if (C) col.push(C.getX(i), C.getY(i), C.getZ(i)); else col.push(1, 1, 1); }
        }
        g.dispose();
      });
      const m = new THREE.BufferGeometry();
      m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (vc) m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      m.computeBoundingSphere();
      out[k] = m;
    }, this);
    return out;
  };
  // ウィンカーの形を、左だけ・右だけに分ける（曲がる側だけ光らせる）
  function halfGeo(geo, sd) {
    const P3 = geo.attributes.position, N = geo.attributes.normal, pos = [], nor = [];
    for (let i = 0; i < P3.count; i += 3) { if ((P3.getX(i) + P3.getX(i + 1) + P3.getX(i + 2)) * sd < 0) continue; for (let k = 0; k < 3; k++) { pos.push(P3.getX(i + k), P3.getY(i + k), P3.getZ(i + k)); nor.push(N.getX(i + k), N.getY(i + k), N.getZ(i + k)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g;
  }
  const DARK = 0x16181b, GREY = 0x5a5f64, SILVER = 0xc6cbd0, WHITE = 0xf2f2ee, TIRE = 0x161616, RIM = 0xb9bec3, AMBER = 0xffa31a;

  function addWheel(C, x, y, z, r, wdt, dual) {
    const tire = new THREE.CylinderGeometry(r, r, wdt, 16); tire.rotateZ(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(r * 0.68, r * 0.68, wdt + 0.012, 16); rim.rotateZ(Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, sp = new THREE.BoxGeometry(wdt + 0.03, r * 0.66, r * 0.17); C.add('wheel', sp, [x, y + Math.cos(a) * r * 0.33, z + Math.sin(a) * r * 0.33], [a, 0, 0], RIM); }
    const hub = new THREE.CylinderGeometry(r * 0.2, r * 0.2, wdt + 0.03, 8); hub.rotateZ(Math.PI / 2);
    C.add('wheel', tire, [x, y, z], null, TIRE); C.add('wheel', rim, [x, y, z], null, 0x2a2d30); C.add('wheel', hub, [x, y, z], null, GREY);
    if (dual) { const ox = x + (x > 0 ? -wdt - 0.02 : wdt + 0.02); C.add('wheel', tire, [ox, y, z], null, TIRE); }
  }
  function quad(C, slot, z0, y0, z1, y1, wd, off) {
    const g = new THREE.BufferGeometry();
    const dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy), oz = -dy / l * off, oy = dz / l * off;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-wd, y0 + oy, z0 + oz, wd, y0 + oy, z0 + oz, wd, y1 + oy, z1 + oz, -wd, y0 + oy, z0 + oz, wd, y1 + oy, z1 + oz, -wd, y1 + oy, z1 + oz], 3));
    g.computeVertexNormals();
    C.add(slot, g);
  }
  function sideWindow(C, pts, x) {
    const sh = new THREE.Shape(); pts.forEach(function (p, i) { if (i === 0) sh.moveTo(-p[0], p[1]); else sh.lineTo(-p[0], p[1]); }); sh.closePath();
    [-1, 1].forEach(function (sd) { const g = new THREE.ShapeGeometry(sh); g.rotateY(Math.PI / 2); C.add('glass', g, [sd * x, 0, 0]); });
  }

  // ---------------------------------------------------------------- 乗用車
  // 曲面の車体（bodykit.js）。遠くまで見えるので自分の車より粗い分割
  function carTemplate(kind, L, W, H) {
    const C = new Collector(), BK = R13.bodykit;
    const SLOT = { paint: ['paint'], glass: ['glass'], black: ['trim', 0x101214], gloss: ['trim', 0x181b1e], chrome: ['trim', 0xb4bac0], lens: ['trim', 0x4a0a0e], hlens: ['trim', 0xb8c4cc], well: ['trim', 0x08090a], plate: ['trim', kind === 'kei' ? 0xf0cf38 : 0xf2f2ee], badge: ['trim', 0xc6cbd0],
      head: ['head'], tail: ['tail'], stop: ['stop'], blink: ['blink'] };
    const info = BK.carParts(kind, L, W, H, false, function (k, g) { const q = SLOT[k]; if (q) C.add(q[0], g, null, null, q[1]); });
    info.wz.forEach(function (z) { [-1, 1].forEach(function (sd) { addWheel(C, sd * (W / 2 - 0.115), info.wheelR, z, info.wheelR, 0.21, false); }); });
    // ドアミラー
    [-1, 1].forEach(function (sd) { const m = new THREE.SphereGeometry(0.1, 8, 6); m.scale(0.95, 0.68, 0.75); C.add('paint', m, [sd * (W / 2 + 0.07), H * (kind === 'suv' || kind === 'van' ? 0.62 : 0.66), -L * 0.17], null, 0xffffff); });
    return { geo: C.build(), L: L, W: W, info: info };
  }

  // 軽トラ
  function keitoraTemplate() {
    const C = new Collector(), SLOT = { paint: ['paint', 0xffffff], glass: ['glass'], black: ['trim', 0x131518], gloss: ['trim', 0x1a1d20], hlens: ['trim', 0xb8c4cc], plate: ['trim', 0xf0cf38], crate: ['trim', 0xe2b32a], head: ['head'], tail: ['tail'], stop: ['stop'], blink: ['blink'] };
    const I = R13.parked.keitora(function (k, g, hex) { const q = SLOT[k]; if (q) C.add(q[0], g, null, null, hex != null ? hex : q[1]); });
    I.wz.forEach(function (z) { [-1, 1].forEach(function (sd) { addWheel(C, sd * (I.W / 2 - 0.10), I.wheelR, z, I.wheelR, 0.18, false); const a = new THREE.CircleGeometry(I.wheelR * 1.16, 14, 0, Math.PI); a.rotateY(sd * Math.PI / 2); C.add('trim', a, [sd * (I.W / 2 - 0.006), I.wheelR * 1.02, z], null, 0x08090a); }); });
    return { geo: C.build(), L: R13.parked.KT.L, W: I.W };
  }

  // ---------------------------------------------------------------- トラック
  function truckTemplate(livery, L, W) {
    const C = new Collector(), box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
    const zf = -L / 2, zr = L / 2, cabL = 1.75;
    // キャブ（車体色）
    const cab = [[zf + 0.05, 0.55], [zf - 0.02, 0.95], [zf - 0.03, 1.85], [zf + 0.08, 2.42], [zf + 0.3, 2.6], [zf + cabL, 2.6], [zf + cabL, 0.55]];
    C.add('cab', extrudeSide(cab, W * 0.97, 0.08, 2));
    quad(C, 'glass', zf - 0.03, 1.5, zf + 0.05, 2.32, W * 0.41, 0.1);                                  // 前のガラス
    sideWindow(C, [[zf + 0.12, 1.55], [zf + 0.18, 2.32], [zf + 1.2, 2.32], [zf + 1.2, 1.55]], W * 0.485 + 0.012);
    C.add('trim', box(W * 0.7, 0.42, 0.04), [0, 1.08, zf - 0.11], null, DARK);                          // グリル
    for (let i = 0; i < 5; i++) C.add('trim', box(W * 0.68, 0.02, 0.045), [0, 0.92 + i * 0.08, zf - 0.12], null, GREY);
    C.add('trim', box(W + 0.04, 0.3, 0.16), [0, 0.6, zf - 0.06], null, SILVER);                        // バンパー
    C.add('trim', box(0.34, 0.16, 0.01), [0, 0.6, zf - 0.145], null, WHITE);                             // ナンバー
    C.add('trim', box(W * 0.9, 0.18, 0.3), [0, 0.38, zf + 0.25], null, DARK);                            // ステップ
    [-1, 1].forEach(function (sd) {
      C.add('head', box(0.32, 0.14, 0.03), [sd * W * 0.36, 0.64, zf - 0.15]);
      C.add('trim', box(0.04, 0.04, 0.5), [sd * (W / 2 + 0.18), 2.05, zf + 0.1], null, DARK);           // ミラーの腕
      C.add('trim', box(0.1, 0.42, 0.18), [sd * (W / 2 + 0.36), 1.85, zf - 0.08], null, DARK);          // ミラー
    });
    for (let i = -1; i <= 1; i++) C.add('marker', box(0.14, 0.06, 0.06), [i * 0.45, 2.66, zf + 0.12]);  // 屋根の車幅灯
    // 荷台（アルミバン）
    const b0 = zf + cabL + 0.12, b1 = zr - 0.12, bl = b1 - b0, by0 = 0.95, by1 = 3.18, bh = by1 - by0, bw = W + 0.02;
    C.add('box', box(bw, bh, bl), [0, (by0 + by1) / 2, (b0 + b1) / 2]);
    const sp = new THREE.PlaneGeometry(bl - 0.08, bh - 0.08);
    C.add('side', sp, [-(bw / 2 + 0.006), (by0 + by1) / 2, (b0 + b1) / 2], [0, -Math.PI / 2, 0]);
    C.add('side', sp, [bw / 2 + 0.006, (by0 + by1) / 2, (b0 + b1) / 2], [0, Math.PI / 2, 0]);
    C.add('rear', new THREE.PlaneGeometry(bw - 0.06, bh - 0.06), [0, (by0 + by1) / 2, b1 + 0.006]);
    // 角の柱と縁
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (p) { C.add('trim', box(0.06, bh + 0.02, 0.06), [p[0] * bw / 2, (by0 + by1) / 2, p[1] < 0 ? b0 : b1], null, SILVER); });
    [-1, 1].forEach(function (sd) { C.add('trim', box(0.05, 0.05, bl), [sd * bw / 2, by1, (b0 + b1) / 2], null, SILVER); C.add('trim', box(0.05, 0.08, bl), [sd * bw / 2, by0 + 0.02, (b0 + b1) / 2], null, SILVER); });
    if (livery === 'sengyo') {                                                                              // 冷凍機
      C.add('box', box(W * 0.72, 0.62, 0.42), [0, by1 - 0.42, b0 - 0.2]);
      C.add('trim', box(W * 0.6, 0.42, 0.02), [0, by1 - 0.42, b0 - 0.415], null, DARK);
      for (let i = 0; i < 6; i++) C.add('trim', box(W * 0.58, 0.015, 0.025), [0, by1 - 0.6 + i * 0.07, b0 - 0.42], null, GREY);
    }
    // 下回り：フレーム、燃料タンク、横の巻き込み防止、後ろの突入防止、泥よけ
    C.add('trim', box(W * 0.7, 0.36, L - 0.5), [0, 0.76, 0.15], null, DARK);
    const tank = new THREE.CylinderGeometry(0.22, 0.22, 0.9, 14); tank.rotateX(Math.PI / 2);
    C.add('trim', tank, [-(W / 2 - 0.3), 0.6, zf + 2.4], null, SILVER);
    const fA = zf + 1.05, rA = zr - 1.6;
    [-1, 1].forEach(function (sd) {
      [0.42, 0.68].forEach(function (y) { C.add('trim', box(0.04, 0.07, rA - fA - 1.6), [sd * (W / 2 - 0.02), y, (fA + rA) / 2 + (sd < 0 ? 0.35 : 0)], null, SILVER); });
      C.add('trim', box(0.5, 0.42, 0.02), [sd * (W / 2 - 0.3), 0.32, rA + 0.55], null, DARK);
    });
    C.add('trim', box(W * 0.94, 0.14, 0.1), [0, 0.5, zr - 0.05], null, GREY);
    // 車輪（前は1本、後ろは2本並び）
    const wR = 0.43;
    [-1, 1].forEach(function (sd) {
      addWheel(C, sd * (W / 2 - 0.14), wR, fA, wR, 0.26, false);
      addWheel(C, sd * (W / 2 - 0.14), wR, rA, wR, 0.26, true);
    });
    const T = { geo: C.build(), L: L, W: W, zf: zf, zr: zr, truck: true };
    const tl = new Collector();
    [-1, 1].forEach(function (sd) {
      tl.add('tail', box(0.36, 0.12, 0.05), [sd * (W / 2 - 0.3), 0.5, zr + 0.01]);
      tl.add('blink', box(0.14, 0.12, 0.05), [sd * (W / 2 - 0.06), 0.5, zr + 0.01]);
      tl.add('blink', box(0.12, 0.1, 0.05), [sd * (W / 2 - 0.05), 0.64, zf - 0.15]);
    });
    Object.assign(T.geo, tl.build());
    return T;
  }

  const TPL = new Map();
  let beamGeo = null, markerMat = null;
  function buildNpc(n, mats) {
    if (n.kind === 'bus' && R13.busView) return R13.busView.build(n, mats);
    if (n.ev && R13.eventsView) { const g = R13.eventsView.build(n, mats); if (g) return g; }                // 救急車・農機・除雪車など（events-view.js）
    const sh = shared(mats);
    const truck = n.kind === 'truck';
    const kt = !truck && R13.parked && R13.parked.isKeitora(n);              // 軽自動車の一部は軽トラ（parked.js）
    const key = truck ? 'truck|' + n.livery + '|' + n.len + '|' + n.wid : (kt ? 'keitora' : n.kind + '|' + n.len + '|' + n.wid + '|' + n.hgt);
    let T = TPL.get(key);
    if (!T) { T = truck ? truckTemplate(n.livery || 'seika', n.len, n.wid) : (kt ? keitoraTemplate() : carTemplate(n.kind, n.len, n.wid, n.hgt)); TPL.set(key, T); T.blink = T.geo.blink ? [T.geo.blink, halfGeo(T.geo.blink, -1), halfGeo(T.geo.blink, 1)] : null; }
    const g = new THREE.Group(); let blinkMesh = null;
    const paint = truck ? null : new THREE.MeshStandardMaterial({ color: new THREE.Color(kt ? 0xeceeec : n.color), vertexColors: true, roughness: 0.3, metalness: 0.35 });
    if (paint) { paint.envMapIntensity = 0.7; if (T.info) R13.bodykit.cutArches(paint, T.info, n.wid); }
    const tail = new THREE.MeshStandardMaterial({ color: TAIL_OFF, emissive: 0xff0000, emissiveIntensity: 0.05, roughness: 0.4 }); tail.toneMapped = false;
    const stop = new THREE.MeshBasicMaterial({ color: STOP_OFF }); stop.toneMapped = false;
    const blink = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xffa020, emissiveIntensity: 0 });
    if (!markerMat) markerMat = new THREE.MeshStandardMaterial({ color: 0xffb02a, emissive: AMBER, emissiveIntensity: 0.6 });
    const MAT = { paint: paint, glass: sh.glass, trim: sh.trim, wheel: sh.wheel, head: sh.head, tail: tail, stop: stop, blink: blink,
      box: sh.box, cab: truck ? sh.cab[n.livery || 'seika'] : null, side: truck ? sh.side[n.livery || 'seika'] : null, rear: truck ? sh.rear[n.livery || 'seika'] : null, marker: markerMat };
    Object.keys(T.geo).forEach(function (k) {
      const mat = MAT[k]; if (!mat) return;
      const m = new THREE.Mesh(T.geo[k], mat); m.userData.sharedGeo = true;
      if (k === 'paint' || k === 'tail' || k === 'stop' || k === 'blink') m.userData.ownMat = true;
      if (k === 'blink') blinkMesh = m;
      g.add(m);
    });
    if (mats.beam) {
      if (!beamGeo) { beamGeo = new THREE.PlaneGeometry(6.4, 24); beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, -12); }
      const beam = new THREE.Mesh(beamGeo, mats.beam); beam.position.set(0, 0.05, -n.len / 2 + 0.3); beam.userData.sharedGeo = true; beam.renderOrder = 2; g.add(beam);
    }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(n.wid * 1.5, n.len * 1.2), sh.blob);
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    g.userData.parts = { paint: paint || sh.cab[n.livery || 'seika'], tail: tail, stop: truck ? null : stop, blink: blink, blinkMesh: blinkMesh, blinkGeo: T.blink, wheels: [] };
    return g;
  }
  R13.npcmodels = { buildNpc: buildNpc, liveryTex: liveryTex, shared: shared, Collector: Collector, addWheel: addWheel, halfGeo: halfGeo, fitText: fitText, FONT: FONT };

  P._ensureNpcs = function (npcs) {
    while (this.npcMeshes.length < npcs.length) this.npcMeshes.push(null);
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let m = this.npcMeshes[i];
      const sig = n.kind + n.color + n.len + (n.livery || '') + (n.bus ? n.bus + n.dir : '') + (n.ev ? ':' + n.ev + n.evI : '');
      if (!m || m.userData.sig !== sig) {
        if (m) { this.scene.remove(m); m.traverse(function (o) { if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); if (o.userData.ownMat && o.material) o.material.dispose(); }); }
        if (n.kind === 'truck' && !n.livery) n.livery = ['seika', 'sengyo', 'beikoku'][i % 3];
        m = buildNpc(n, this.mats);
        m.userData.sig = sig;
        this.npcMeshes[i] = m;
        this.scene.add(m);
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
