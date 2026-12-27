/* garage.js — 車種、色、解放条件 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {};

  const CARS = [
    { id: 'tourer',  name: JE('YUZA ツアラー', 'YUZA Tourer'),   need: 0,     vmaxKmh: 160, accel: 1.0,  turn: 1.0,  fuel: 1.00,
      dims: { len: 4.5, wid: 1.80, hgt: 1.45 }, desc: JE('標準車。どの区間でも扱いやすいバランス型。', 'The standard car. Balanced and easy to drive everywhere.') },
    { id: 'compact', name: JE('里山コンパクト', 'Satoyama Compact'), need: 8000,  vmaxKmh: 150, accel: 0.9,  turn: 1.18, fuel: 0.90,
      dims: { len: 3.9, wid: 1.70, hgt: 1.55 }, desc: JE('燃費と旋回性能に優れる小型車。山あいの道や給油の少ない区間で強い。', 'A small car with great economy and handling. Strong in the mountains and where gas stations are few.') },
    { id: 'sport',   name: JE('月山スポーツ', 'Gassan Sport'),   need: 30000, vmaxKmh: 180, accel: 1.22, turn: 1.04, fuel: 1.25,
      dims: { len: 4.6, wid: 1.88, hgt: 1.25 }, desc: JE('加速と最高速度に特徴。燃料の減りは早いので給油計画が鍵。', 'Quick, with a high top speed. It burns fuel fast, so plan your stops.') }
  ];

  const COLORS = [
    { id: 'benibana', name: JE('紅花レッド', 'Safflower Red'),       need: 0,     hex: '#9F3F36' },
    { id: 'komeiro',  name: JE('米色クリーム', 'Rice Cream'),     need: 3000,  hex: '#DED1AA' },
    { id: 'seiryu',   name: JE('日本海ブルー', 'Sea of Japan Blue'),       need: 7000,  hex: '#305B78' },
    { id: 'satoyama', name: JE('里山グリーン', 'Satoyama Green'),     need: 12000, hex: '#507C60' },
    { id: 'yukiakari', name: JE('鳥海スノーシルバー', 'Chokai Snow Silver'), need: 18000, hex: '#B8C7CC' },
    // 章の★で解放される色
    { id: 'tetsunabe', name: JE('鉄鍋ブラック', 'Iron Pot Black'),     stars: 6,  hex: '#2B2D31' },
    { id: 'inaho',     name: JE('稲穂ゴールド', 'Golden Rice'),     stars: 12, hex: '#B4892F' },
    { id: 'yuuhi',     name: JE('夕日オレンジ', 'Sunset Orange'),     stars: 18, hex: '#D2682C' }
  ];

  function carById(id) { for (const c of CARS) if (c.id === id) return c; return CARS[0]; }
  function colorById(id) { for (const c of COLORS) if (c.id === id) return c; return COLORS[0]; }
  function isCarUnlocked(id, points) { return (points || 0) >= carById(id).need; }
  function isColorUnlocked(id, points, stars) { const c = colorById(id); return c.stars ? (stars || 0) >= c.stars : (points || 0) >= c.need; }
  // 次に解放されるもの
  function nextUnlock(points) {
    const all = CARS.map(function (c) { return { kind: JE('車種', 'Car'), name: c.name, need: c.need }; })
      .concat(COLORS.filter(function (c) { return !c.stars; }).map(function (c) { return { kind: JE('車体色', 'Color'), name: c.name, need: c.need }; }))
      .filter(function (x) { return x.need > (points || 0); })
      .sort(function (a, b) { return a.need - b.need; });
    return all[0] || null;
  }
  function unlockedBetween(before, after) {
    const out = [];
    CARS.forEach(function (c) { if (c.need > before && c.need <= after) out.push(JE('車種「', 'Car “') + c.name + JE('」', '”')); });
    COLORS.forEach(function (c) { if (c.need > before && c.need <= after) out.push(JE('車体色「', 'Color “') + c.name + JE('」', '”')); });
    return out;
  }
  // 章の★が before → after に増えたときに解放された色
  function unlockedByStars(before, after) { return COLORS.filter(function (c) { return c.stars && c.stars > before && c.stars <= after; }).map(function (c) { return JE('車体色「', 'Color “') + c.name + JE('」', '”'); }); }

  R13.garage = { CARS: CARS, COLORS: COLORS, carById: carById, colorById: colorById,
    isCarUnlocked: isCarUnlocked, isColorUnlocked: isColorUnlocked, nextUnlock: nextUnlock, unlockedBetween: unlockedBetween, unlockedByStars: unlockedByStars };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
