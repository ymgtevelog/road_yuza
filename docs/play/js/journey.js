/* journey.js — コース、ミッション、コンボ */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {};

  const MISSION_DEFS = {
    careful: { title: JE('丁寧な連続走行', 'Careful streak'), icon: '🛣' },
    fuel:    { title: JE('区間燃費', 'Section economy'),       icon: '⛽' },
    combo:   { title: JE('コンボ', 'Combo'),         icon: '✨' },
    signal:  { title: JE('信号待ち', 'Red light'),       icon: '🚦' },
    souvenir:{ title: JE('おみやげ', 'Souvenir'),       icon: '🎁' },
    refuel:  { title: JE('給油', 'Refuel'),           icon: '🛢' },
    town:    { title: JE('次のまち', 'Next town'),       icon: '🏘' },
    corner:  { title: JE('コーナリング', 'Cornering'),   icon: '↪' },
    climb:   { title: JE('登坂車線', 'Climbing lane'),       icon: '⛰' },
    turn:    { title: JE('右左折', 'Turning'),         icon: '↰' },
    truck:   { title: JE('配送トラック', 'Delivery trucks'),   icon: '🚚' },
    bus:     { title: JE('芋煮交通', 'Imoni Kotsu bus'),       icon: '🚌' },
    vista:   { title: JE('絶景ポイント', 'Scenic views'),   icon: '🏞' },
    wild:    { title: JE('生きもの', 'Wildlife'),       icon: '🐾' },
    wave:    { title: JE('グリーンウェーブ', 'Green wave'), icon: '🚦' },
    event:   { title: JE('道の出来事', 'Road events'),     icon: '🚑' }
  };
  const MISSION_BONUS = 800;

  function carefulTarget(lengthM) {
    return Math.min(1800, Math.max(100, Math.round(lengthM / 3 / 100) * 100));
  }

  function missionText(m) {
    switch (m.id) {
      case 'careful': return m.target.toLocaleString('ja-JP') + JE(' mを違反・事故なく連続走行', ' m in a row without a violation or accident');
      case 'fuel': return JE('1区間で燃費 8 km/L以上', '8 km/L or better in one section');
      case 'combo': return JE('ドライブコンボ 1.1倍に到達', 'Reach a 1.1× drive combo');
      case 'signal': return JE('赤信号で待ってから青で出発', 'Wait at a red light, then go on green');
      case 'wave': return JE('止まらずに、青信号を3つ続けて通過', 'Pass three green lights in a row without stopping');
      case 'souvenir': return JE('道の駅でおみやげを1つ取得', 'Get a souvenir at a Michi-no-Eki');
      case 'refuel': return JE('給油所で1回給油', 'Refuel once at a gas station');
      case 'town': return JE('新しい地域へ到達', 'Reach a new town');
      case 'corner': return JE('カーブを ', 'Take ') + m.target + JE(' 回きれいに抜ける', ' bends cleanly');
      case 'climb': return JE('登坂車線で1台追い越す', 'Pass a car on a climbing lane');
      case 'turn': return JE('交差点を丁寧に右左折', 'Make a careful turn at a junction');
      case 'truck': return JE('配送トラック（庄内青果便・鮮魚便・米穀便）を追い越す', 'Pass a delivery truck (Shonai Produce, Fish or Rice)');
      case 'bus': return JE('山形市内のバス停から出る路線バスに道をゆずる', 'Give way to a bus leaving its stop in Yamagata City');
      case 'vista': return JE('絶景ポイントを ', 'Pass ') + m.target + JE(' か所、安全運転で通過', ' scenic views while driving safely');
      case 'event': return JE('道の出来事（救急車・農機・工事・横風など）を ', 'Handle ') + m.target + JE(' つ、ていねいに通る', ' road events with care (ambulance, farm vehicle, roadwork, wind…)');
      case 'wild': return JE('沿道の生きものを ', 'Spot roadside wildlife: ') + m.target + JE(' 回見つける', ' times');
    }
    return '';
  }

  function feasibleMissions(course) {
    const f = R13.route.courseFeatures(course);
    const list = ['careful', 'fuel', 'combo'];
    if (f.signals > 0) list.push('signal');
    if (f.signals >= 5) list.push('wave');
    if (f.ekis > 0) list.push('souvenir');
    if (f.fuels > 0) list.push('refuel');
    if (f.regions > 1 && !course.legs) list.push('town');
    if (f.bends >= 5) list.push('corner');
    if (f.climb) list.push('climb');
    if (f.turns > 0) list.push('turn');
    if (f.length >= 6000) list.push('truck');
    if (R13.bus && course.start < 500 && course.end > 2500) list.push('bus');
    if (f.vistas >= 2) list.push('vista');
    if (R13.wildlife && R13.wildlife.serowSpots(course) >= 3) list.push('wild');
    if (R13.events && !course.legs && eventSpots(course) >= 3) list.push('event');
    return list;
  }

  // コースの中で出会える、道の出来事のめやすの数
  function eventSpots(course) {
    const RT = R13.route, W = RT.WORK, V = RT.WIND;
    return R13.events.SLOTS.filter(function (q) { return q[0] > course.start + 120 && q[1] < course.end - 480; }).length + (RT.inCourse(course, W.sA) && RT.inCourse(course, W.sB) ? 1 : 0) + (RT.inCourse(course, V.a) && RT.inCourse(course, V.b) ? 1 : 0);
  }

  function comboKey(ids) { return ids.slice().sort().join(','); }

  // 選択コース内で達成可能な候補から3種類。同じドライバーの直前と同じ組合せを避ける。
  function drawMissions(course, lastKey, rnd) {
    rnd = rnd || Math.random;
    const cand = feasibleMissions(course);
    let pick = null;
    for (let tries = 0; tries < 40; tries++) {
      const pool = cand.slice();
      const ids = [];
      while (ids.length < 3 && pool.length) ids.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      pick = ids;
      if (comboKey(ids) !== lastKey) break;
    }
    const len = R13.route.courseLength(course);
    return pick.map(function (id) {
      return { id: id, target: id === 'careful' ? carefulTarget(len) : (id === 'event' ? 2 : id === 'corner' ? (course.legs ? 3 : 5) : (id === 'vista' ? Math.min(3, R13.route.courseFeatures(course).vistas) : (id === 'wild' ? 1 : 0))), done: false, n: 0 };
    });
  }

  // コンボ倍率：1,000 mごとに0.1倍、最大1.5倍
  function comboMultiplier(dist) {
    const step = Math.min(5, Math.floor(Math.max(0, dist) / 1000));
    return Math.round((1 + step * 0.1) * 10) / 10;
  }

  R13.journey = { MISSION_DEFS: MISSION_DEFS, MISSION_BONUS: MISSION_BONUS, carefulTarget: carefulTarget,
    missionText: missionText, feasibleMissions: feasibleMissions, drawMissions: drawMissions,
    comboKey: comboKey, comboMultiplier: comboMultiplier };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
