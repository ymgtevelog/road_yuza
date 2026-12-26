/* cargo.js — 運ぶ荷を選ぶ。荷によって苦手なこと（＝気をつける運転）と、車の重さが変わる（計算だけ。Node でも動く）。
   ・芋煮　　　：急な動きで汁が波立ち、縁からこぼれる
   ・さくらんぼ：曲がる速さと路面の揺れで、実が傷む（ブレーキには少し強い）
   ・月山の雪　：時間で溶ける。止まらずに走るほど大きいまま届く（夏は早く、冬はゆっくり。月山のまわりとトンネルは涼しい）
   ・米俵　　　：重い。止まりにくく、坂をのぼりにくく、曲がるとふくらむ。横に振ると荷くずれする
   荷の残り（％）・集める具材・章の★・ゴールの受け取りは imoni.js と共通で、ここはそのちがいだけを決める。
   荷を預ける「芋煮銀行」と、ゴールの芋煮会はゲーム用の架空の設定。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {}, RT = R13.route;

  const LIST = ['imoni', 'cherry', 'snow', 'rice'];
  // 道の上で集める物（荷ごとに5種類。芋煮の具材は imoni.js）
  const KINDS = {
    sato:     { name: '佐藤錦',       note: '東根市の佐藤栄助さんが育てた、さくらんぼの代表' },
    shuho:    { name: '紅秀峰',       note: '山形県が育てた、大粒で甘いおそめの品種' },
    sayaka:   { name: '紅さやか',     note: '山形県生まれ。いちばん早くとれる' },
    napoleon: { name: 'ナポレオン',   note: '佐藤錦の親にあたる、昔からの品種' },
    beniou:   { name: 'やまがた紅王', note: '紅秀峰から生まれた、とびきり大きな品種' },
    baketsu:  { name: 'バケツの帽子', note: '雪だるまの帽子に' },
    ninjin:   { name: 'にんじんの鼻', note: 'これで顔がきまる' },
    sumi:     { name: '炭の目',       note: '黒くて丸い、つぶらな目' },
    muffler:  { name: 'マフラー',     note: '溶けそうでも、おしゃれに' },
    tebukuro: { name: '手ぶくろ',     note: '枝の手に、はめてあげよう' },
    ume:      { name: '梅干し',       note: 'おにぎりの定番' },
    sake:     { name: '鮭',           note: '遊佐の月光川は、秋に鮭がのぼる川' },
    nori:     { name: 'のり',         note: 'ぱりっと巻いて' },
    yakimiso: { name: 'みそ',         note: '庄内には、みそおにぎりを青菜漬で包んであぶる「弁慶めし」がある' },
    seisai:   { name: '青菜漬',       note: '「せいさいづけ」。山形の冬の漬物' }
  };

  // phys：車への影響（1＝変わらない）。acc 加速、brk ブレーキ、hill 坂の重力、lat 曲がるときのふくらみ、fuel 燃費
  const NONE = { acc: 1, brk: 1, hill: 1, lat: 1, fuel: 1 };
  const DEF = {
    imoni: {
      name: '芋煮', icon: '🍲', bar: '芋煮', title: '芋煮をとどけよう', tag: 'こぼさない', phys: NONE,
      tip: '急ブレーキ・急発進・急ハンドルで汁がこぼれます。',
      intro: function (goal) { return '芋煮銀行から預かった大鍋を' + goal + 'へ。急ブレーキ・急ハンドルでこぼれます。道の上の具材も集めよう'; },
      third: 'こぼさず運ぶ', lost: '芋煮がこぼれた', gain: '汁', left: '残った汁', item: '具材', setWord: 'の具材がそろった！',
      goal: '芋煮会', unit: '杯', done: 'くばれました', limit: 8
    },
    cherry: {
      name: 'さくらんぼ', icon: '🍒', bar: '果実', title: 'さくらんぼをとどけよう', tag: '揺らさない', phys: NONE,
      tip: 'カーブの速さと、でこぼこの揺れで傷みます。ブレーキには少し強い荷です。',
      intro: function (goal) { return '木箱に並べたさくらんぼを' + goal + 'へ。カーブは推奨速度で、ゆったりと。道の端のでこぼこや、70 km/h をこえる振動でも傷みます'; },
      third: '傷めず運ぶ', lost: 'さくらんぼが傷んだ', gain: '果実', left: 'きれいな実', item: '集めた品種', setWord: '5品種の詰め合わせができた！',
      goal: '芋煮会のデザート', unit: 'パック', done: 'とどきました', limit: 8,
      sub: '5つの品種', set: ['sato', 'shuho', 'sayaka', 'napoleon', 'beniou'],
      ranks: ['粒ぞろい！ つやつやのまま届きました', '「まっかだね」と、みんな笑顔', '少し傷んだけれど、甘さはそのまま', '傷んだ実は、ジャムにしました', 'ほとんどジャムに…。次はカーブをゆっくり']
    },
    snow: {
      name: '月山の雪', icon: '⛄', bar: '雪', title: '月山の雪をとどけよう', tag: '溶ける前に', phys: NONE,
      tip: '時間がたつほど溶けます。青信号をつないで、止まらずに走りましょう。',
      intro: function (goal) { return '雪室で守っていた月山の雪だるまを' + goal + 'へ。時間がたつほど溶けます。青信号をつないで、止まらずに走ろう'; },
      third: '溶かさず運ぶ', lost: '雪がくずれた', gain: '雪', left: '残った雪', item: '集めた部品', setWord: '雪だるまの身じたくが完成！',
      goal: '海辺の雪だるま', unit: '人', done: 'と記念写真', limit: null,
      sub: '身じたくの5つ', set: ['baketsu', 'ninjin', 'sumi', 'muffler', 'tebukuro'],
      ranks: ['月山から、そのまま来たみたい！', '海辺の子どもたちが大よろこび', '少し小さくなったけれど、にっこり', '手のひらにのる大きさで到着', 'バケツの水に…。次は止まらずに走ろう']
    },
    rice: {
      name: '米俵', icon: '🌾', bar: '米俵', title: '米俵をとどけよう', tag: '早めのブレーキ', phys: { acc: 0.66, brk: 0.58, hill: 1.32, lat: 1.28, fuel: 1.18 },
      tip: '重くて止まりにくく、曲がるとふくらみます。横に振ると荷くずれします。',
      intro: function (goal) { return '山形の米をつめた俵を' + goal + 'へ。重いので、止まるのも曲がるのも早めに。横に振ると荷くずれします'; },
      third: '荷くずれなし', lost: '荷くずれ', gain: '米', left: 'きれいな俵', item: '集めた具', setWord: 'おにぎりの具がそろった！',
      goal: '芋煮会のおにぎり', unit: 'こ', done: 'にぎれました', limit: 8,
      sub: 'おにぎりの具', set: ['ume', 'sake', 'nori', 'yakimiso', 'seisai'],
      ranks: ['ほかほかの山盛り！ おかわり続出', '芋煮のおともに大人気', 'みんなに1こずつ行きわたりました', 'ちょっと小さめのおにぎりに', '俵がくずれて数こだけ…。カーブは手前で減速を']
    }
  };
  LIST.forEach(function (k) { DEF[k].id = k; });
  function def(id) { return DEF[id] || DEF.imoni; }
  function of(pot) { return def(pot && pot.cargo); }
  function valid(id) { return !!DEF[id]; }
  // 設定の値から、次の旅の荷を決める（以前の版の「芋煮をとどけよう：オフ」は「荷なし」として引き継ぐ）
  function chosen(settings) {
    if (settings && settings.cargo) return settings.cargo === 'none' ? null : (valid(settings.cargo) ? settings.cargo : 'imoni');
    return settings && settings.imoni === false ? null : 'imoni';
  }

  // ---------------------------------------------------------------- 1秒あたりに失う量（％/秒）と、その理由
  function over(v, lim) { return Math.max(0, v - lim); }
  // 雪が溶ける速さ：季節と場所で変わる
  const MELT = { spring: 0.040, summer: 0.055, autumn: 0.042, winter: 0.020 };
  function cool(s) { if (RT.inTunnel(s)) return 0.12; const q = Math.max(0, Math.min(1, Math.min((s - 12300) / 700, (20200 - s) / 700))); return 1 - 0.28 * q; }
  function melt(season, s, course) { return (MELT[season] || MELT.autumn) * cool(s) * (course && course.trial ? 2.6 : 1); }
  // q：横と前後にかかる力（m/s²、imoni.js のなめした値）
  function loss(sim, pot, q) {
    const st = sim.st, kmh = st.speed * 3.6, left = 0.30 + 0.70 * pot.soup / 100;      // 少なくなるほど、減り方もゆるやか
    if (pot.cargo === 'cherry') {
      const side = 2.2 * Math.pow(over(Math.abs(q.fx), 2.45), 1.35), brk = 0.42 * Math.pow(over(Math.abs(q.fz), 7.2), 1.15), rough = sim.shoulder && st.speed > 3 ? 4.2 : (sim.onRumble ? 1.7 : 0), shake = kmh > 70 ? (kmh - 70) * 0.022 : 0;
      const sum = side + brk + rough + shake; return { rate: Math.min(14, sum) * left, why: rough > side && rough > brk ? 'rough' : (side >= brk ? (side > shake ? 'corner' : 'speed') : 'brake') };
    }
    if (pot.cargo === 'snow') return { rate: melt(st.season, st.s, sim.course), why: 'time', quiet: true };
    if (pot.cargo === 'rice') {
      const side = 2.0 * Math.pow(over(Math.abs(q.fx), 3.05), 1.3), brk = 0.6 * Math.pow(over(Math.abs(q.fz), 7.6), 1.1), rough = sim.shoulder && st.speed > 6 ? 1.6 : 0;
      return { rate: Math.min(14, side + brk + rough) * left, why: rough > side ? 'rough' : (side >= brk ? 'shift' : 'brake') };
    }
    return null;                                                             // 芋煮は imoni.js の汁の揺れで決める
  }
  // 接触・衝突で失う量（amount は芋煮のときの量）
  function hit(pot, amount) { if (pot.cargo === 'cherry') return amount * 1.15; if (pot.cargo === 'snow') return amount * 0.75; if (pot.cargo === 'rice') return amount * 1.0; return null; }
  function phys(st) { return st && st.pot ? of(st.pot).phys : NONE; }

  // ---------------------------------------------------------------- 章の★の3つめ：荷ごとの合格ライン
  // 雪は「その章をすいすい走ったときに溶ける量」を季節ごとに見込んで決める。PAR：章のめやすの秒数（涼しい区間は短く数える）
  const PAR = { c1: 300, c2: 700, c3: 285, c4: 345, c5: 680, c6: 370 };
  function limit(pot, chapterId, season) { const d = of(pot); if (d.limit != null) return d.limit; return Math.round((MELT[season] || MELT.autumn) * (PAR[chapterId] || 300) * 10) / 10; }
  function checkText(pot, chapterId, season) { return of(pot).third + '（−' + String(limit(pot, chapterId, season)).replace(/\.0$/, '') + '% まで）'; }

  R13.cargo = { LIST: LIST, KINDS: KINDS, def: def, of: of, valid: valid, chosen: chosen, loss: loss, melt: melt, hit: hit, phys: phys, limit: limit, checkText: checkText, PAR: PAR, MELT: MELT, NONE: NONE };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
