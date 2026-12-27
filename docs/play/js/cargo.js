/* cargo.js — 運ぶ荷を選ぶ。荷によって苦手なこと（＝気をつける運転）と、車の重さが変わる（計算だけ。Node でも動く）。
   ・芋煮　　　：急な動きで汁が波立ち、縁からこぼれる
   ・さくらんぼ：曲がる速さと路面の揺れで、実が傷む（ブレーキには少し強い）
   ・月山の雪　：時間で溶ける。止まらずに走るほど大きいまま届く（夏は早く、冬はゆっくり。月山のまわりとトンネルは涼しい）
   ・米俵　　　：重い。止まりにくく、坂をのぼりにくく、曲がるとふくらむ。横に振ると荷くずれする
   荷の残り（％）・集める具材・章の★・ゴールの受け取りは imoni.js と共通で、ここはそのちがいだけを決める。
   荷を預ける「芋煮銀行」と、ゴールの芋煮会はゲーム用の架空の設定。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {}, RT = R13.route;

  const LIST = ['imoni', 'cherry', 'snow', 'rice'];
  // 道の上で集める物（荷ごとに5種類。芋煮の具材は imoni.js）
  const KINDS = {
    sato:     { name: JE('佐藤錦', 'Sato Nishiki'),       note: JE('東根市の佐藤栄助さんが育てた、さくらんぼの代表', 'Bred by Eisuke Sato of Higashine, the classic Yamagata cherry') },
    shuho:    { name: JE('紅秀峰', 'Beni Shuho'),       note: JE('山形県が育てた、大粒で甘いおそめの品種', 'A large, sweet late cherry bred in Yamagata') },
    sayaka:   { name: JE('紅さやか', 'Beni Sayaka'),     note: JE('山形県生まれ。いちばん早くとれる', 'Bred in Yamagata, the first to ripen') },
    napoleon: { name: JE('ナポレオン', 'Napoleon'),   note: JE('佐藤錦の親にあたる、昔からの品種', 'An old favorite and a parent of Sato Nishiki') },
    beniou:   { name: JE('やまがた紅王', 'Yamagata Beniou'), note: JE('紅秀峰から生まれた、とびきり大きな品種', 'Born from Beni Shuho, an extra-large cherry') },
    baketsu:  { name: JE('バケツの帽子', 'Bucket hat'), note: JE('雪だるまの帽子に', 'A hat for the snowman') },
    ninjin:   { name: JE('にんじんの鼻', 'Carrot nose'), note: JE('これで顔がきまる', 'Now it has a face') },
    sumi:     { name: JE('炭の目', 'Charcoal eyes'),       note: JE('黒くて丸い、つぶらな目', 'Round, black and bright') },
    muffler:  { name: JE('マフラー', 'Scarf'),     note: JE('溶けそうでも、おしゃれに', 'Stylish, even while melting') },
    tebukuro: { name: JE('手ぶくろ', 'Mittens'),     note: JE('枝の手に、はめてあげよう', 'For its twig hands') },
    ume:      { name: JE('梅干し', 'Pickled plum'),       note: JE('おにぎりの定番', 'The classic rice ball filling') },
    sake:     { name: JE('鮭', 'Salmon'),           note: JE('遊佐の月光川は、秋に鮭がのぼる川', 'Salmon run up the Gakko River in Yuza every autumn') },
    nori:     { name: JE('のり', 'Nori seaweed'),         note: JE('ぱりっと巻いて', 'Wrapped nice and crisp') },
    yakimiso: { name: JE('みそ', 'Miso'),         note: JE('庄内には、みそおにぎりを青菜漬で包んであぶる「弁慶めし」がある', 'In Shonai, miso rice balls are wrapped in pickled greens and grilled: “Benkei-meshi”') },
    seisai:   { name: JE('青菜漬', 'Pickled greens'),       note: JE('「せいさいづけ」。山形の冬の漬物', 'Seisai-zuke, Yamagata’s winter pickle') }
  };

  // phys：車への影響（1＝変わらない）。acc 加速、brk ブレーキ、hill 坂の重力、lat 曲がるときのふくらみ、fuel 燃費
  const NONE = { acc: 1, brk: 1, hill: 1, lat: 1, fuel: 1 };
  const DEF = {
    imoni: {
      name: JE('芋煮', 'Imoni'), icon: '🍲', bar: JE('芋煮', 'Imoni'), title: JE('芋煮をとどけよう', 'Deliver the imoni!'), tag: JE('こぼさない', 'Don’t spill it'), phys: NONE,
      tip: JE('急ブレーキ・急発進・急ハンドルで汁がこぼれます。', 'Hard braking, fast starts and sharp steering spill the broth.'),
      intro: function (goal) { return JE('芋煮銀行から預かった大鍋を', 'Carry the big pot from Imoni Bank to ') + goal + JE('へ。急ブレーキ・急ハンドルでこぼれます。道の上の具材も集めよう', '. Hard braking and sharp steering spill it. Collect the ingredients on the road, too'); },
      third: JE('こぼさず運ぶ', 'No spills'), lost: JE('芋煮がこぼれた', 'Imoni spilled'), gain: JE('汁', 'Broth'), left: JE('残った汁', 'Broth left'), item: JE('具材', 'Ingredients'), setWord: JE('の具材がそろった！', ' ingredients complete!'),
      goal: JE('芋煮会', 'Imoni party'), unit: JE('杯', 'bowls'), done: JE('くばれました', 'served'), limit: 8
    },
    cherry: {
      name: JE('さくらんぼ', 'Cherries'), icon: '🍒', bar: JE('果実', 'Fruit'), title: JE('さくらんぼをとどけよう', 'Deliver the cherries!'), tag: JE('揺らさない', 'Don’t shake it'), phys: NONE,
      tip: JE('カーブの速さと、でこぼこの揺れで傷みます。ブレーキには少し強い荷です。', 'Fast bends and bumps bruise them. They can take a little more braking.'),
      intro: function (goal) { return JE('木箱に並べたさくらんぼを', 'Carry the boxed cherries to ') + goal + JE('へ。カーブは推奨速度で、ゆったりと。道の端のでこぼこや、70 km/h をこえる振動でも傷みます', '. Ease through the bends at the advised speed. Bumps at the road’s edge and vibration above 70 km/h bruise them, too'); },
      third: JE('傷めず運ぶ', 'No bruises'), lost: JE('さくらんぼが傷んだ', 'Cherries bruised'), gain: JE('果実', 'Fruit'), left: JE('きれいな実', 'Perfect cherries'), item: JE('集めた品種', 'Varieties'), setWord: JE('5品種の詰め合わせができた！', 'Five-variety gift box complete!'),
      goal: JE('芋煮会のデザート', 'Dessert for the imoni party'), unit: JE('パック', 'packs'), done: JE('とどきました', 'delivered'), limit: 8,
      sub: JE('5つの品種', 'Five varieties'), set: ['sato', 'shuho', 'sayaka', 'napoleon', 'beniou'],
      ranks: [JE('粒ぞろい！ つやつやのまま届きました', 'Flawless! They arrived shiny and fresh'), JE('「まっかだね」と、みんな笑顔', '“So red!” Smiles all around'), JE('少し傷んだけれど、甘さはそのまま', 'A little bruised, but just as sweet'), JE('傷んだ実は、ジャムにしました', 'The bruised ones became jam'), JE('ほとんどジャムに…。次はカーブをゆっくり', 'Mostly jam… Take the bends slowly next time')]
    },
    snow: {
      name: JE('月山の雪', 'Gassan snow'), icon: '⛄', bar: JE('雪', 'Snow'), title: JE('月山の雪をとどけよう', 'Deliver the Gassan snow!'), tag: JE('溶ける前に', 'Before it melts'), phys: NONE,
      tip: JE('時間がたつほど溶けます。青信号をつないで、止まらずに走りましょう。', 'It melts as time goes by. Link the green lights and keep rolling.'),
      intro: function (goal) { return JE('雪室で守っていた月山の雪だるまを', 'Carry the snowman from Mt. Gassan’s snow cellar to ') + goal + JE('へ。時間がたつほど溶けます。青信号をつないで、止まらずに走ろう', '. It melts as time goes by, so link the green lights and keep rolling'); },
      third: JE('溶かさず運ぶ', 'Don’t let it melt'), lost: JE('雪がくずれた', 'Snow crumbled'), gain: JE('雪', 'Snow'), left: JE('残った雪', 'Snow left'), item: JE('集めた部品', 'Parts'), setWord: JE('雪だるまの身じたくが完成！', 'The snowman is fully dressed!'),
      goal: JE('海辺の雪だるま', 'Snowman by the sea'), unit: JE('人', 'people'), done: JE('と記念写真', 'posed for a photo'), limit: null,
      sub: JE('身じたくの5つ', 'Five things to wear'), set: ['baketsu', 'ninjin', 'sumi', 'muffler', 'tebukuro'],
      ranks: [JE('月山から、そのまま来たみたい！', 'As if it came straight from the mountain!'), JE('海辺の子どもたちが大よろこび', 'The children on the beach are thrilled'), JE('少し小さくなったけれど、にっこり', 'A bit smaller, but still smiling'), JE('手のひらにのる大きさで到着', 'It arrived palm-sized'), JE('バケツの水に…。次は止まらずに走ろう', 'Just a bucket of water… Keep rolling next time')]
    },
    rice: {
      name: JE('米俵', 'Rice bales'), icon: '🌾', bar: JE('米俵', 'Rice'), title: JE('米俵をとどけよう', 'Deliver the rice!'), tag: JE('早めのブレーキ', 'Brake early'), phys: { acc: 0.66, brk: 0.58, hill: 1.32, lat: 1.28, fuel: 1.18 },
      tip: JE('重くて止まりにくく、曲がるとふくらみます。横に振ると荷くずれします。', 'Heavy: slow to stop and wide in the bends. Swinging sideways shifts the bales.'),
      intro: function (goal) { return JE('山形の米をつめた俵を', 'Carry the bales of Yamagata rice to ') + goal + JE('へ。重いので、止まるのも曲がるのも早めに。横に振ると荷くずれします', '. They are heavy, so brake and turn early. Swinging sideways shifts the load'); },
      third: JE('荷くずれなし', 'No shifting'), lost: JE('荷くずれ', 'Load shifted'), gain: JE('米', 'Rice'), left: JE('きれいな俵', 'Intact bales'), item: JE('集めた具', 'Fillings'), setWord: JE('おにぎりの具がそろった！', 'All the rice ball fillings found!'),
      goal: JE('芋煮会のおにぎり', 'Rice balls for the imoni party'), unit: JE('こ', 'rice balls'), done: JE('にぎれました', 'made'), limit: 8,
      sub: JE('おにぎりの具', 'Rice ball fillings'), set: ['ume', 'sake', 'nori', 'yakimiso', 'seisai'],
      ranks: [JE('ほかほかの山盛り！ おかわり続出', 'A steaming mountain of them! Everyone wants seconds'), JE('芋煮のおともに大人気', 'A big hit alongside the imoni'), JE('みんなに1こずつ行きわたりました', 'Just enough for one each'), JE('ちょっと小さめのおにぎりに', 'On the small side'), JE('俵がくずれて数こだけ…。カーブは手前で減速を', 'The bales fell apart, so only a few… Slow down before the bends')]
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
  function checkText(pot, chapterId, season) { return of(pot).third + JE('（−', ' (max −') + String(limit(pot, chapterId, season)).replace(/\.0$/, '') + JE('% まで）', '%)'); }

  R13.cargo = { LIST: LIST, KINDS: KINDS, def: def, of: of, valid: valid, chosen: chosen, loss: loss, melt: melt, hit: hit, phys: phys, limit: limit, checkText: checkText, PAR: PAR, MELT: MELT, NONE: NONE };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
