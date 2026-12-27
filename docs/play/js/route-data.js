/* route-data.js — The Road to YUZA（山形ドライブ R112）：地域、距離、車線（自車側・対向側）、右左折、カーブ、勾配、信号、道の駅、給油所、取締り
 * 道路の形・施設配置・距離・取締りはゲーム用に構成したものです（「34 km」はゲーム内の長さ）。
 * ルート：山形市（文翔館）→ 山辺町 → 中山町 → 寒河江市 → 大江町 → 西川町（月山道路）→ 鶴岡市 → 三川町 → 庄内町 → 酒田市 → 遊佐町（十六羅漢岩）
 * 道路標識：基本は国道112号 → 国道7号。山辺町・大江町は R112 が厳密には通らないため R458、庄内町は R7・R112 とも通らないため R47 の標識を立てる。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {};

  const LANE_W = 3.5;           // m
  const SHOULDER = 2.4;         // paved shoulder outside the edge line (m)
  const TOTAL = 34000;          // 全行程 m（ゲーム内の長さ）
  const WIDTH_BLEND = 350;      // 道路幅は切替点の350 m手前から滑らかに変化（右左折の交差点では短く）
  const ROAD_END = TOTAL + 22;  // ゴールの駐車場の先端（これより先は道路を描かない）
  const GAME_NAME = 'The Road to YUZA';
  const GAME_SUB = '山形ドライブ R112';

  // road：その町で立てる国道の標識番号
  const REGIONS = [
    { id: 'yamagata',  tag: '県都・文翔館のまち',         muni: '市', name: '山形',   kana: 'やまがた',   en: 'YAMAGATA',  start: 0,     end: 3000,  land: 'city',     road: '112' },
    { id: 'yamanobe',  tag: 'ニットと白鷹山のまち',       muni: '町', name: '山辺',   kana: 'やまのべ',   en: 'YAMANOBE',  start: 3000,  end: 5000,  land: 'town',     road: '458' },
    { id: 'nakayama',  tag: '最上川の風がふくまち',       muni: '町', name: '中山',   kana: 'なかやま',   en: 'NAKAYAMA',  start: 5000,  end: 7000,  land: 'rice',     road: '112' },
    { id: 'sagae',     tag: 'さくらんぼの「まっかな街」', muni: '市', name: '寒河江', kana: 'さがえ',     en: 'SAGAE',     start: 7000,  end: 10000, land: 'orchard',  road: '112' },
    { id: 'oe',        tag: '最上川舟唄がひびくまち',     muni: '町', name: '大江',   kana: 'おおえ',     en: 'OE',        start: 10000, end: 12000, land: 'orchard',  road: '458' },
    { id: 'nishikawa', tag: '月山と雪の恵みの町',         muni: '町', name: '西川',   kana: 'にしかわ',   en: 'NISHIKAWA', start: 12000, end: 16000, land: 'mountain', road: '112' },
    { id: 'tsuruoka',  tag: '出羽三山と湯のまち',         muni: '市', name: '鶴岡',   kana: 'つるおか',   en: 'TSURUOKA',  start: 16000, end: 21000, land: 'mountain', road: '112' },
    { id: 'mikawa',    tag: '庄内平野のど真ん中',         muni: '町', name: '三川',   kana: 'みかわ',     en: 'MIKAWA',    start: 21000, end: 23000, land: 'rice',     road: '7' },
    { id: 'shonai',    tag: '亀ノ尾と風車のまち',         muni: '町', name: '庄内',   kana: 'しょうない', en: 'SHONAI',    start: 23000, end: 25000, land: 'rice',     road: '47' },
    { id: 'sakata',    tag: '北前船の湊町',               muni: '市', name: '酒田',   kana: 'さかた',     en: 'SAKATA',    start: 25000, end: 30000, land: 'town',     road: '7' },
    { id: 'yuza',      tag: '鳥海山と湧き水のまち',       muni: '町', name: '遊佐',   kana: 'ゆざ',       en: 'YUZA',      start: 30000, end: 34000, land: 'rice',     road: '7' }
  ];
  // 方面案内標識に出す主なまち
  const MAJOR = ['sagae', 'tsuruoka', 'sakata', 'yuza'];

  // 短時間コース（全行程上の範囲）。短時間コースは到着先の地域の入口で終了。
  const COURSES = [
    { id: 'full',       name: '全行程',             label: '山形 → 遊佐（十六羅漢岩）', start: 0,     end: TOTAL, guide: '34 km　40～50分', full: true },
    { id: 'machi',      name: '山形まちなかショート', label: '山形 → 中山',   start: 0,     end: 7000,  guide: '7 km　10～11分' },
    { id: 'mogamigawa', name: '最上川と果樹の里',   label: '中山 → 大江',   start: 5000,  end: 12000, guide: '7 km　8～10分' },
    { id: 'gassan',     name: '月山越え',           label: '西川 → 鶴岡',   start: 12000, end: 21000, guide: '9 km　10～13分' },
    { id: 'shonaiheiya', name: '庄内平野の道',      label: '鶴岡 → 酒田',   start: 18600, end: 30000, guide: '11 km　12～15分' },
    { id: 'chokai',     name: '鳥海山と日本海',     label: '酒田 → 遊佐（十六羅漢岩）', start: 25000, end: TOTAL, guide: '9 km　10～12分' },
    // おためし便：見せ場だけを暗転でつなぐ、約5分のコース。legs：[はじめ, おわり]、v：走りだしの速さ（km/h）
    //   途中保存はせず、いま保存している旅はそのまま残す。名前を登録していなくても走れる
    { id: 'trial', name: 'おためし便', label: '5つの名場面をつなぐ', start: 1070, end: TOTAL, guide: '約5分', trial: true, legs: [
      { a: 1070,  b: 1590,  v: 34, name: '七日町と文翔館',     sub: '芋煮銀行で荷を預かって、文翔館を左へ', short: '山形市' },
      { a: 13780, b: 14925, v: 50, name: '月山道路',           sub: '登坂車線から、森のカーブへ', short: '西川町' },
      { a: 16510, b: 17170, v: 52, name: '月山トンネルを抜けて', sub: 'ここから庄内。長い下り坂', short: '鶴岡市' },
      { a: 23290, b: 23930, v: 48, name: '庄内平野の風車',     sub: '田んぼの中を、まっすぐ北へ', short: '庄内町' },
      { a: 33170, b: TOTAL, v: 46, name: '十六羅漢岩',         sub: '日本海を左に見て、ゴールの高台へ', short: '遊佐町' }
    ] },
    // チュートリアル（練習用：記録・解放ポイント・図鑑には反映しない）。文翔館前の左折を含む
    { id: 'tutorial',   name: 'はじめてのドライブ', label: '山形 0～3 km', start: 0, end: 3000, guide: '約5分', practice: true }
  ];

  // 片側交互通行の工事（月山道路の下りに1か所）：谷側＝左の車線をふさぎ、対向車線を交互に通る。
  //   sA／sB：こちら側／向こう側の停止線、t0〜a：左の車線がせばまる所、a〜b：ふさがっている所、b〜t1：もとの車線へ戻る所
  const WORK = { sA: 18130, t0: 18138, a: 18162, b: 18232, t1: 18254, sB: 18262, notice: [17826, 18030] };
  // 庄内町の風の区間：春〜秋は「清川だし」（東南東から。進行方向の右から左へ押す）、冬は季節風の地吹雪（左から右へ）
  //   fences：国道の防雪柵がある所（冬の左側）。柵のうしろは風が弱まり、切れ目で急に吹きつける
  const WIND = { a: 23090, b: 24900, ramp: 90, fences: [[23030, 23210], [23250, 23370], [23670, 23790], [24420, 24560]] };

  // ---- 季節と天候区間 ----
  const SEASONS = [
    { id: 'spring', name: '春', label: '春　残雪の月山と菜の花', icon: '🌸' },
    { id: 'summer', name: '夏', label: '夏　峠の夕立',           icon: '🌻' },
    { id: 'autumn', name: '秋', label: '秋　紅葉の月山道路',     icon: '🍁' },
    { id: 'winter', name: '冬', label: '冬　雪の峠越え',         icon: '⛄' }
  ];
  // 夏は月山道路の下り（鶴岡側）で夕立、冬は月山道路の峠付近で降雪。区間内は滑りやすくなる。
  const WEATHER_ZONES = {
    summer: { type: 'storm', name: '夕立', start: 16840, end: 19740, grip: 0.72, advise: 40 },
    winter: { type: 'snow',  name: '降雪', start: 13400, end: 19140, grip: 0.5,  advise: 35 }
  };
  const WEATHER_RAMP = 300;
  function seasonById(id) { for (const x of SEASONS) if (x.id === id) return x; return SEASONS[2]; }
  // 天候の強さ w (0..1) と路面グリップ
  function weatherAt(season, s) {
    const z = WEATHER_ZONES[season];
    if (!z) return { type: null, w: 0, grip: 1, zone: null };
    let w = 0;
    if (s > z.start - WEATHER_RAMP && s < z.end + WEATHER_RAMP) {
      w = Math.min(1, (s - (z.start - WEATHER_RAMP)) / WEATHER_RAMP, ((z.end + WEATHER_RAMP) - s) / WEATHER_RAMP);
      w = Math.max(0, w);
    }
    if (inTunnel(s)) w = 0;
    return { type: w > 0 ? z.type : null, w: w, grip: 1 - (1 - z.grip) * Math.min(1, w), zone: z };
  }

  // ---- 道路線形：名前のついたカーブと右左折（角度で指定。+ = 右、- = 左。度）----
  //   turn：交差点の右左折（徐行して曲がる）。sign：カーブの推奨速度の標識を立てる
  const D2R = Math.PI / 180;
  const CURVES = [
    // 山形市：七日町の一方通行を北へ直進し、文翔館の正面の交差点で左折（西へ）
    { c: 1412, len: 34, deg: -90, turn: true, name: '文翔館前', dir: 'L', ease: 5 },
    // 村山の平野部：ゆるやかなカーブ
    { c: 2620, len: 620, deg: -28 },
    { c: 4300, len: 420, deg: +14 }, { c: 5300, len: 420, deg: -14 },
    { c: 8100, len: 520, deg: +16 }, { c: 9560, len: 460, deg: -25 },
    { c: 10350, len: 300, deg: -24 }, { c: 11500, len: 300, deg: +24 },
    // 西川町：月山湖の北岸
    { c: 12900, len: 340, deg: +18 }, { c: 13380, len: 340, deg: -18 },
    // 登坂車線の区間
    { c: 13700, len: 300, deg: +28 }, { c: 14000, len: 300, deg: -28 },
    // 月山道路の上り（ワインディング）
    { c: 14300, len: 70,  deg: +40, sign: true }, { c: 14550, len: 110, deg: -80, sign: true },
    { c: 14820, len: 110, deg: +80, sign: true }, { c: 15140, len: 70,  deg: -40, sign: true },
    // 月山トンネルを抜けて鶴岡市側の下り（ワインディング）
    { c: 16840, len: 80,  deg: +45, sign: true }, { c: 17090, len: 115, deg: -90, sign: true },
    { c: 17360, len: 105, deg: +90, sign: true }, { c: 17620, len: 100, deg: -90, sign: true },
    { c: 17970, len: 240, deg: +60 }, { c: 18400, len: 220, deg: -15 },
    { c: 19440, len: 260, deg: -20 }, { c: 19940, len: 260, deg: +20 },
    // 庄内平野へ：北へ向きを変える
    { c: 20450, len: 300, deg: +75 },
    { c: 22600, len: 420, deg: +55 }, { c: 24700, len: 520, deg: -80 }, { c: 27900, len: 420, deg: +40 },
    { c: 30500, len: 400, deg: -8 }, { c: 31500, len: 400, deg: +8 },
    // 遊佐町：道の駅 鳥海 ふらっとを越えた先で左折して国道345号へ → 海沿いを北へ → 右折し、さらに右カーブで回り込んで高台の駐車場へ（海を正面に見てゴール）
    { c: 32812, len: 30, deg: -90, turn: true, name: '国道345号', dir: 'L', ease: 5 },
    { c: 33080, len: 150, deg: +90, sign: true },
    { c: 33812, len: 30, deg: +90, turn: true, name: '十六羅漢岩', dir: 'R', ease: 5 },
    { c: 33935, len: 86, deg: +180, sign: true, loop: true }
  ];
  const ADV_LAT = 2.2;          // 推奨速度の目安とする横方向の加速度（m/s²）
  CURVES.forEach(function (cv) {
    if (cv.ease == null) cv.ease = cv.len > 250 ? Math.min(140, cv.len * 0.3) : Math.min(40, cv.len * 0.28);
    cv.start = cv.c - cv.len / 2; cv.end = cv.c + cv.len / 2;
    let area = 0; for (let s = cv.start; s < cv.end; s += 0.5) area += curveWeight(cv, s + 0.25) * 0.5;
    cv.k = cv.deg * D2R / area;
    const R = 1 / Math.abs(cv.k);
    if (cv.turn) cv.adv = 20;
    else { const v = Math.sqrt(ADV_LAT * R) * 3.6; cv.adv = Math.floor(v / 5) * 5; if (cv.adv >= 60) cv.adv = null; }
    cv.R = R;
    cv.right = cv.deg > 0;
  });
  function curveWeight(cv, s) {
    const a = cv.c - cv.len / 2, b = cv.c + cv.len / 2;
    if (s <= a || s >= b) return 0;
    const e = Math.min(1, (s - a) / cv.ease, (b - s) / cv.ease);
    return e * e * (3 - 2 * e);
  }
  const TURNS = CURVES.filter(function (c) { return c.turn; });
  const CURVE_SIGNS = CURVES.filter(function (c) { return !c.turn && c.adv; });
  function turnAt(s) { for (const t of TURNS) if (s >= t.start - 2 && s <= t.end + 2) return t; return null; }
  function curveAt(s) { for (const c of CURVES) if (s >= c.start && s <= c.end) return c; return null; }
  // 前方の注意すべきカーブ・右左折（d 以内）
  function nextBend(s, d) {
    for (const c of CURVES) { if (!c.adv) continue; if (c.end > s && c.start - s < d) return c; }
    return null;
  }
  // ペダルを離したときの巡航速度（km/h）：右左折の手前は徐行、標識のあるカーブは推奨速度まで下げる
  // 月山道路（西川町・鶴岡市）：流れのよい道にするための、周りの車の数と速さ
  const GASSAN = { a: 12000, b: 21000, top: 16040, cars: { winter: 0.2, other: 0.5 } };
  function inGassan(s) { return s >= GASSAN.a && s < GASSAN.b; }
  // 周りの車の速さ km/h。u：車ごとの速さの好み 0〜1、heavy：トラック・バス。区間の外は null
  //   直線　上り 55〜65（冬 50〜55）、下り 55〜70（冬 45〜50）／推奨速度の標識のあるカーブ 45（冬の下り 35）
  function gassanFlow(season, s, dir, u, heavy) {
    if (!inGassan(s)) return null;
    const winter = season === 'winter', up = dir > 0 ? s < GASSAN.top : s > GASSAN.top, a = up ? (winter ? [50, 55] : [55, 65]) : (winter ? [45, 50] : [55, 70]);
    let v = a[0] + (a[1] - a[0]) * (heavy ? 0 : u); if (heavy && up && laneCount(s, dir) > 1) v = winter ? 40 : 46;      // 登坂車線の大型車だけは遅い（右の車線から追い越せる）
    const vc = (winter && !up ? 35 : 45) / 3.6;
    for (const c of CURVES) {
      if (!c.adv || c.turn) continue; const d = dir > 0 ? c.start - 10 - s : s - c.end - 10, past = dir > 0 ? s > c.end - 8 : s < c.start + 8;
      if (!past && d < 170) v = Math.min(v, Math.sqrt(vc * vc + 2 * 0.9 * Math.max(0, d)) * 3.6);                            // 手前から、なめらかに落とす
    }
    return v;
  }
  // winter：冬の月山道路では、ペダルを離したときの巡航を 50 km/h に
  function cruiseKmhAt(s, assist, winter) {
    let v = winter ? 60 - 10 * Math.max(0, Math.min(1, (s - GASSAN.a) / 120, (GASSAN.b - s) / 120)) : 60;
    for (const c of CURVES) {
      if (!c.adv) continue;
      if (c.turn) { if (s > c.start - 70 && s < c.end + 4) v = Math.min(v, c.adv); }
      else if (assist && s > c.start - 90 && s < c.end - 10) v = Math.min(v, c.adv);
    }
    return v;
  }

  // トンネル（ゲーム用の架空名称）
  const TUNNELS = [
    { start: 15440, end: 16640, name: '月山トンネル', en: 'Gassan Tunnel' }
  ];
  function inTunnel(s) { for (const t of TUNNELS) if (s >= t.start && s <= t.end) return true; return false; }
  function tunnelAt(s) { for (const t of TUNNELS) if (s >= t.start && s <= t.end) return t; return null; }

  // 月山道路のスノーシェッド（谷側が柱、山側が壁の雪よけの屋根）。カーブの間のまっすぐな所に
  const SHEDS = [{ start: 14360, end: 14480 }, { start: 17180, end: 17290 }, { start: 18690, end: 18820 }];
  function inShed(s, pad) { pad = pad || 0; for (const d of SHEDS) if (s >= d.start - pad && s <= d.end + pad) return d; return null; }
  // 月山道路の山側（右）の擁壁：[はじまり, おわり, 高さ m, 上に雪崩予防の柵があるか]
  const WALLS = [[12760, 12900, 3.0, 1], [13110, 13290, 3.4, 1], [13420, 13550, 2.6, 0], [13610, 13810, 3.8, 1], [13910, 14130, 3.6, 1], [14170, 14335, 3.2, 1],
    [14505, 14610, 2.8, 0], [14650, 14750, 3.2, 1], [14890, 15100, 3.4, 1], [16760, 16890, 3.2, 1], [16940, 17025, 2.8, 0], [17050, 17160, 3.6, 1],
    [17315, 17430, 3.4, 1], [17500, 17565, 2.8, 0], [17585, 17710, 3.4, 1], [17800, 18040, 3.0, 1], [18160, 18280, 3.6, 0], [18400, 18610, 3.2, 1]];
  function wallAt(s) {                                       // 擁壁（とシェッドの裏込め）の高さ。両端はすりつける
    if (s < 12700 || s > 18900) return 0;
    for (const w of WALLS) if (s > w[0] && s < w[1]) return w[2] * smooth(Math.min(1, Math.min(s - w[0], w[1] - s) / 9));
    for (const d of SHEDS) if (s > d.start - 8 && s < d.end + 8) return 5.4 * smooth(Math.min(1, Math.min(s - d.start + 8, d.end + 8 - s) / 10));
    return 0;
  }

  // 月山トンネルの前後で、左の谷が山へ変わる度合い（0＝谷、1＝山）
  function valleyHead(s) { return s > 14700 && s <= 15440 ? smooth((s - 14740) / 580) : (s >= 16640 && s < 17090 ? 1 - smooth((s - 16680) / 380) : 0); }

  // 信号（turn：右左折の交差点の信号。停止線の先で曲がる）
  const SIGNAL_DEFS = [
    { s: 350 }, { s: 1150 }, { s: 1376, turn: true }, { s: 2050 },
    { s: 4100 }, { s: 6350 }, { s: 7700 }, { s: 8350 }, { s: 9480 }, { s: 10550 },
    { s: 21550 }, { s: 22400 }, { s: 23500 }, { s: 24700 },
    { s: 25600 }, { s: 26300 }, { s: 27300 }, { s: 28400 }, { s: 29300 }, { s: 31000 }
  ];
  const SIGNALS = SIGNAL_DEFS.map(function (d, i) {
    const green = 20 + ((i * 7) % 5);        // 20..24
    const yellow = 2;
    // 赤：6〜9秒。歩く人が横断歩道を渡る山形市のまちなか（七日町・文翔館前・官庁街）は、渡りきれるように 13〜15 秒
    const red = d.s < 3000 ? 13 + ((i * 3) % 3) : 6 + ((i * 3) % 4);
    const cycle = green + yellow + red;
    const offset = (i * 13.7) % cycle;
    return { id: i, s: d.s, turn: !!d.turn, green: green, yellow: yellow, red: red, cycle: cycle, offset: offset };
  });

  // 道の駅（7）と給油所（3）
  const STATIONS = [
    { id: 'eki-sagae',     type: 'eki',  s: 8850,  name: '道の駅 さくらんぼ',   short: 'さくらんぼ', item: 'sakuranbo', region: 'sagae',     real: '道の駅 寒河江（チェリーランド）' },
    { id: 'eki-oe',        type: 'eki',  s: 11050, name: '道の駅 舟唄',       short: '舟唄',       item: 'lafrance', region: 'oe',        real: '道の駅 おおえ' },
    { id: 'eki-nishikawa', type: 'eki',  s: 12400, name: '道の駅 月山の銘水',   short: '月山の銘水', item: 'meisui',    region: 'nishikawa', real: '道の駅 にしかわ（月山銘水館）' },
    { id: 'fuel-nishikawa', type: 'fuel', s: 13000, name: '月山湖フューエル', short: '月山湖', region: 'nishikawa' },
    { id: 'eki-gassan',    type: 'eki',  s: 19240, name: '道の駅 六十里越街道', short: '六十里越街道', item: 'yamabudo',  region: 'tsuruoka',  real: '道の駅 月山（月山あさひ博物村）' },
    { id: 'fuel-tsuruoka', type: 'fuel', s: 20700, name: '鶴岡フューエル',   short: '鶴岡',   region: 'tsuruoka' },
    { id: 'eki-mikawa',    type: 'eki',  s: 21950, name: '道の駅 菜の花',       short: '菜の花',     item: 'nanohana',  region: 'mikawa',    real: '道の駅 庄内みかわ' },
    { id: 'eki-shonai',    type: 'eki',  s: 24100, name: '道の駅 庄内米',       short: '庄内米',     item: 'kome',      region: 'shonai',    real: '道の駅 しょうない' },
    { id: 'fuel-sakata',   type: 'fuel', s: 27850, name: '酒田フューエル',   short: '酒田',   region: 'sakata' },
    { id: 'eki-chokai',    type: 'eki',  s: 32600, name: '道の駅 岩ガキ',       short: '岩ガキ',     item: 'iwagaki',   region: 'yuza',      real: '道の駅 鳥海 ふらっと' }
  ];

  const ITEMS = {
    sakuranbo: { name: 'さくらんぼ',       station: 'eki-sagae',     icon: '🍒', note: '寒河江市はさくらんぼの産地。初夏の「まっかな街」をおみやげに。' },
    lafrance:  { name: 'ラ・フランス',     station: 'eki-oe',        icon: '🍐', note: '大江町を代表する果物。秋に収穫し、追熟させて香りが立ったら食べごろ。' },
    meisui:    { name: '月山の銘水',       station: 'eki-nishikawa', icon: '💧', note: '月山の雪どけ水がブナの森をくぐって湧く水。道の駅 にしかわには月山銘水館がある。' },
    yamabudo:  { name: '山ぶどうジュース', station: 'eki-gassan',    icon: '🍇', note: '道の駅 月山（月山あさひ博物村）には、山ぶどう研究所がある。' },
    nanohana:  { name: '菜の花',           station: 'eki-mikawa',    icon: '🌼', note: '「春は菜の花 秋は黄金」の三川町。道の駅 庄内みかわは菜の花まつりの会場にもなる。' },
    kome:      { name: '庄内米',           station: 'eki-shonai',    icon: '🍚', note: '庄内町は名米「亀ノ尾」が生まれた、お米のふるさと。' },
    iwagaki:   { name: '岩ガキ',           station: 'eki-chokai',    icon: '🦪', note: '鳥海山の伏流水が海底から湧く遊佐町吹浦の海で育つ、夏が旬の天然岩ガキ。' }
  };

  // 自動速度取締り：計測点と看板（600 m前・300 m前）
  const CAMERAS = [
    { id: 'cam1', s: 9850 },
    { id: 'cam2', s: 30800 }
  ];
  const SPEED_LIMIT_KMH = 60;
  const CAMERA_TRIGGER_KMH = 63;   // 63 km/hちょうどでは減点しない

  // 中央線の規制区間（黄色の実線）。それ以外は白の破線。
  //   月山道路：登坂車線の区間（追い越しは登坂車線で）、登坂車線の終わりからヘアピンまで、
  //   下りのヘアピンが続く区間（3か所）は追い越し禁止。片側1車線の区間（月山トンネル内を含む）の約2/3は追い越しできる
  //   2026-12-24：全体で 5,660 m → 4,400 m（約2割減）。見通しのよい直線は追い越せるようにし、急なカーブ・ヘアピンは残す
  const YELLOW_ZONES = [
    [4500, 4700], [10950, 11290],
    [13200, 14150], [14150, 14550], [14550, 15290], [17030, 17460],
    [23240, 23540], [30420, 30680], [31700, 32080], [33000, 33400]
  ];

  function regionIndexAt(s) {
    if (s < 0) return 0;
    for (let i = 0; i < REGIONS.length; i++) if (s < REGIONS[i].end) return i;
    return REGIONS.length - 1;
  }
  function regionAt(s) { return REGIONS[regionIndexAt(s)]; }
  function routeNoAt(s) { return regionAt(Math.max(0, Math.min(TOTAL - 1, s))).road; }

  // 車線計画（地域の入口からの距離 m、自車側の車線数、対向側の車線数）
  //  山形市：七日町の一方通行（片側2車線・対向なし）→ 文翔館前で左折 → 片側2車線 → 片側1車線
  //  西川町：月山道路の登坂車線（上り2・下り1）を2か所。4つ目の値は車線数が変わるまでの長さ（m、省略時 350）
  const LANE_PLAN = {
    yamagata:  [[0, 2, 0], [1432, 2, 2], [2550, 1, 1]],
    yamanobe:  [[0, 1, 1]],
    nakayama:  [[0, 1, 1], [900, 2, 2]],
    sagae:     [[0, 2, 2], [2250, 1, 1, 290]],
    oe:        [[0, 1, 1]],
    nishikawa: [[0, 1, 1], [1300, 2, 1, 250], [2150, 1, 1, 250], [2750, 2, 1, 200], [3290, 1, 1, 250]],
    tsuruoka:  [[0, 1, 1], [4100, 2, 2]],
    mikawa:    [[0, 2, 2]],
    shonai:    [[0, 1, 1], [1000, 2, 2]],
    sakata:    [[0, 2, 2]],
    yuza:      [[0, 1, 1]]
  };
  REGIONS.forEach(function (r) { r.plan = LANE_PLAN[r.id] || [[0, 1, 1]]; r.lanes = r.plan[0][1]; });
  function planEntry(s) {
    const r = regionAt(s);
    const off = s - r.start;
    let e = r.plan[0];
    for (const p of r.plan) if (off >= p[0]) e = p;
    return e;
  }
  function lanesAt(s) { return planEntry(s)[1]; }
  function oppLanesAt(s) { return planEntry(s)[2]; }
  function laneCount(s, dir) { return dir > 0 ? lanesAt(s) : oppLanesAt(s); }

  // 車線数の切替点（自車側 SWITCHES、対向側 OPP_SWITCHES）。右左折の交差点での切替は幅を短く変える
  function buildSwitches(col) {
    const out = [];
    let prev = planEntry(0)[col];
    REGIONS.forEach(function (r) {
      r.plan.forEach(function (p) {
        const at = r.start + p[0];
        if (at <= 0) return;
        const after = planEntry(at + 0.01)[col];
        if (after !== prev) {
          let blend = p[3] || WIDTH_BLEND;
          for (const t of TURNS) if (Math.abs(at - t.end) < 60) blend = 20;
          out.push({ s: at, from: prev, to: after, blend: blend });
        }
        prev = after;
      });
    });
    return out;
  }
  const SWITCHES = buildSwitches(1);
  const OPP_SWITCHES = buildSwitches(2);

  // ---- 景観プラン ----
  // [開始 m, 左, 右, {opt}]。進行方向に対して左・右。山形市の文翔館までは北向き、左折して西向き、鶴岡の先で北向き。
  //  既存：strip suburb town city onsen kanetown industrial rice soba field cherry orchard grape grapehill hill forest lake riverside
  //  R112 で追加：mountain（山側の斜面）valley（谷側）sea（日本海の海岸）wind（田んぼと風車）
  const SCENE_PLAN = [
    // 山形市：七日町の一方通行（中心市街地）→ 文翔館前で左折 → 西へ。郊外のロードサイド、田園へ
    [-2000, 'city',     'city'],
    [1450,  'city',     'city'],
    [2200,  'town',     'strip'],
    [2600,  'rice',     'suburb'],
    // 山辺町：まちなかと田園、南に白鷹山へ続く山並み
    [3000,  'town',     'rice'],
    [3700,  'rice',     'town'],
    [4400,  'hill',     'rice'],
    // 中山町：田園から最上川へ
    [5000,  'rice',     'rice'],
    [5600,  'town',     'rice'],
    [6300,  'rice',     'rice'],
    // 寒河江市：さくらんぼ畑と市街地
    [7000,  'strip',    'strip'],
    [7700,  'town',     'cherry'],
    [8400,  'cherry',   'cherry'],
    [9200,  'suburb',   'cherry'],
    [9500,  'rice',     'cherry'],
    // 大江町：最上川沿いの果樹の里
    [10000, 'orchard',  'orchard'],
    [10600, 'riverside', 'town'],
    [11300, 'hill',     'mountain'],
    // 西川町：月山湖の北岸から月山道路へ（左＝谷側、右＝山側）
    [12000, 'hill',     'forest'],
    [12300, 'town',     'forest'],
    [12700, 'lake',     'mountain'],
    [13300, 'valley',   'mountain'],
    [15290, 'mountain', 'mountain'],
    // 鶴岡市：月山トンネルを抜けて下る（左＝谷側（梵字川）、右＝山側）
    [16690, 'valley',   'mountain'],
    [18900, 'forest',   'hill'],
    [19640, 'hill',     'forest'],
    [20100, 'rice',     'hill'],
    [20600, 'rice',     'rice'],
    // 三川町：庄内平野のど真ん中
    [21000, 'rice',     'rice'],
    [21700, 'strip',    'rice'],
    [22300, 'rice',     'rice'],
    // 庄内町：田んぼの中の風車
    [23000, 'rice',     'wind'],
    [23800, 'town',     'wind'],
    [24400, 'rice',     'wind'],
    // 酒田市：湊町。最上川を渡る
    [25000, 'suburb',   'strip'],
    [25800, 'strip',    'town'],
    [26500, 'town',     'suburb'],
    [27300, 'strip',    'strip'],
    [28200, 'suburb',   'rice'],
    [29200, 'rice',     'rice'],
    // 遊佐町：鳥海山を正面に田園、吹浦のまち、国道345号の海沿い、十六羅漢岩の高台
    [30000, 'rice',     'rice'],
    [31000, 'town',     'rice'],
    [31700, 'rice',     'rice'],
    [32200, 'town',     'hill'],
    [32830, 'town',     'hill'],
    [33000, 'sea',      'hill'],
    [33790, 'hill',     'hill']
  ];
  function sceneIndexAt(s) {
    let lo = 0, hi = SCENE_PLAN.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SCENE_PLAN[m][0] <= s) lo = m; else hi = m - 1; }
    return lo;
  }
  function landAt(s, side) { return SCENE_PLAN[sceneIndexAt(s)][side > 0 ? 2 : 1]; }
  function sceneOptAt(s) { return SCENE_PLAN[sceneIndexAt(s)][3] || {}; }
  const SCENE_BLEND = 50;
  function landBlend(s, side, out) {
    out = out || {};
    const i = sceneIndexAt(s), col = side > 0 ? 2 : 1;
    const cur = SCENE_PLAN[i];
    out.a = cur[col]; out.b = cur[col]; out.t = 0;
    const next = SCENE_PLAN[i + 1];
    if (next && next[0] - s < SCENE_BLEND) { out.b = next[col]; out.t = 0.5 * smooth(1 - (next[0] - s) / SCENE_BLEND); }
    else if (i > 0 && s - cur[0] < SCENE_BLEND) { out.a = SCENE_PLAN[i - 1][col]; out.b = cur[col]; out.t = 0.5 + 0.5 * smooth((s - cur[0]) / SCENE_BLEND); }
    return out;
  }

  // 渡る川（橋）。half = 水面の半分の長さ m
  const RIVERS = [
    { s: 6800,  half: 52, name: '最上川', en: 'Mogami River', bank: 30 },
    { s: 21260, half: 42, name: '赤川',   en: 'Aka River',    bank: 16 },
    { s: 26800, half: 62, name: '最上川', en: 'Mogami River', bank: 30 },
    { s: 32300, half: 26, name: '月光川', en: 'Gakko River' }
  ];
  const RIVER_RAMP = 12;
  // 路肩のランブルストリップス（外側線の外のでこぼこ。はみ出すと音と振動で知らせる）：郊外・田園・山あいの道。
  // まちなか・一方通行・トンネル・橋・駐車帯（道の駅・給油所）・交差点のまわりにはない
  const RUMBLE_OFF = { city: 1, town: 1, strip: 1, suburb: 1, onsen: 1, kanetown: 1, industrial: 1, sea: 1 };
  function rumbleAt(s) {
    if (s < 2700 || s > 32700) return false;
    if (RUMBLE_OFF[landAt(s, -1)] || isOneWay(s) || inTunnel(s) || riverAt(s)) return false;
    for (const t of TUNNELS) if (s > t.start - 30 && s < t.end + 30) return false;
    for (const st of STATIONS) if (Math.abs(s - st.s) < 150) return false;
    for (const sg of SIGNALS) if (s > sg.s - 45 && s < sg.s + 40) return false;
    for (const t of TURNS) if (s > t.start - 60 && s < t.end + 60) return false;
    return true;
  }
  function riverAt(s) {
    for (const rv of RIVERS) {
      const d = Math.abs(s - rv.s);
      if (d < rv.half + RIVER_RAMP) return d <= rv.half ? 1 : smooth(1 - (d - rv.half) / RIVER_RAMP);
    }
    return 0;
  }
  function inRiver(s, margin) {
    for (const rv of RIVERS) if (Math.abs(s - rv.s) < rv.half + RIVER_RAMP + (margin || 0)) return rv;
    return null;
  }
  function riverClear(s) {
    for (const rv of RIVERS) if (Math.abs(s - rv.s) < rv.half + RIVER_RAMP + 8 + (rv.bank || 0)) return rv;
    return null;
  }

  // 車窓の見どころ（通過時に案内を表示）。side: -1 左, 1 右, 0 正面・両側
  // 絶景ポイント：通過するとテロップと少し引いた「絶景カメラ」。直前 300 m を違反なく走っていれば加点
  const VISTAS = [
    { s: 1250,  name: '文翔館',             sub: '大正5年に建てられた旧県庁舎と県会議事堂' },
    { s: 8300,  name: '月山を望む',         sub: '寒河江の先、西の空に月山（1,984 m）' },
    { s: 12800, name: '月山湖大噴水',       sub: '寒河江ダムの湖に上がる、高さ112 mの噴水' },
    { s: 14900, name: '月山道路',           sub: 'ブナの森を抜けて、峠のトンネルへ' },
    { s: 16700, name: '月山トンネルを抜けて', sub: 'ここから庄内。鶴岡市へ下っていく' },
    { s: 23600, name: '庄内平野の風車',     sub: '日本海からの風を受けて回る風車' },
    { s: 26900, name: '最上川',             sub: '河口の酒田へ。まもなく日本海に注ぐ' },
    { s: 29600, name: '鳥海山',             sub: '出羽富士とも呼ばれる、標高2,236 mの山' },
    { s: 33600, name: '日本海と十六羅漢岩', sub: '海辺の岩に刻まれた羅漢像。夕日の名所' }
  ];

  const SIGHTS = [
    { s: 120,   side: 0,  text: '県都・山形市を出発　七日町の一方通行を北へ' },
    { s: 700,   side: 0,  text: '七日町大通り　花笠まつりのパレードの道' },
    { s: 1080,  side: 1,  text: '右の角に芋煮銀行 本店（架空）　正面に文翔館の時計塔' },
    { s: 1520,  side: 1,  text: '右手は文翔館　大正5年に建てられた旧県庁舎' },
    { s: 2180,  side: -1, text: '左手奥に霞城公園（山形城跡）' },
    { s: 2680,  side: 0,  text: '山形盆地の田園へ' },
    { s: 3100,  side: 0,  text: '山辺町は全国有数のニットのまち' },
    { s: 4000,  side: -1, text: '左手の奥に白鷹山' },
    { s: 5100,  side: 0,  text: '中山町　最上川の風がふくまち' },
    { s: 6600,  side: 0,  text: '最上川を渡ります', autumn: '最上川の河原で芋煮会　中山町は発祥の地ともいわれます' },
    { s: 7100,  side: 0,  text: 'さくらんぼの「まっかな街」寒河江市' },
    { s: 8500,  side: 1,  text: '初夏はさくらんぼ狩りでにぎわう果樹園' },
    { s: 9500,  side: 1,  text: '右手の奥に月山' },
    { s: 10100, side: 0,  text: '大江町　最上川舟運で栄えた左沢（あてらざわ）' },
    { s: 10800, side: -1, text: '左手は最上川　楯山公園から大きく曲がる流れを一望' },
    { s: 12100, side: 0,  text: '西川町　ここから月山道路の峠越えへ' },
    { s: 12750, side: -1, text: '左手に月山湖　高さ112 mの大噴水' },
    { s: 13250, side: 0,  text: '登坂車線　遅い車は左車線へ' },
    { s: 14250, side: 0,  text: 'ワインディングロード　カーブの推奨速度を守って' },
    { s: 14980, side: 1,  text: '右手の上に月山' },
    { s: 15290, side: 0,  text: 'まもなく月山トンネル' },
    { s: 16740, side: 0,  text: '鶴岡市に入りました　ここから下り坂' },
    { s: 17680, side: -1, text: '左手の谷は梵字川の渓谷' },
    { s: 18560, side: 0,  text: '出羽三山（羽黒山・月山・湯殿山）の玄関口' },
    { s: 20250, side: 0,  text: '正面に庄内平野と鳥海山' },
    { s: 21100, side: 0,  text: '三川町　赤川を渡ります', autumn: '赤川の河原でも芋煮会　庄内は豚肉とみそ味' },
    { s: 22200, side: 0,  text: '春は菜の花　秋は黄金の稲穂' },
    { s: 23100, side: 0,  text: '庄内町　名米「亀ノ尾」のふるさと' },
    { s: 23400, side: 1,  text: '右手の田んぼに大きな風車' },
    { s: 25100, side: 0,  text: '酒田市　北前船で栄えた湊町' },
    { s: 26600, side: 0,  text: '最上川の河口近くを渡ります' },
    { s: 27500, side: -1, text: '左手の奥に山居倉庫と日和山公園' },
    { s: 29500, side: 0,  text: '正面に鳥海山　「出羽富士」と呼ばれる山' },
    { s: 30100, side: 0,  text: '遊佐町　山も海も湧き水も' },
    { s: 31600, side: 1,  text: '右手奥の鳥海山の麓に丸池様' },
    { s: 32400, side: 0,  text: '月光川　秋には鮭がのぼる川' },
    { s: 32700, side: -1, text: '道の駅 鳥海 ふらっとの先で左折　国道345号へ' },
    { s: 33200, side: -1, text: '左手に日本海　晴れた日は飛島も' },
    { s: 33700, side: -1, text: '岩場に十六羅漢岩　この先を右折して高台へ' }
  ];

  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  // 連続的な片側車線数（道路幅計算用）。dir > 0 自車側、< 0 対向側
  function laneWidthCount(s, dir) {
    const opp = dir != null && dir < 0;
    const list = opp ? OPP_SWITCHES : SWITCHES;
    const n = opp ? oppLanesAt(s) : lanesAt(s);
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (s >= w.s - w.blend && s < w.s) {
        const t = smooth((s - (w.s - w.blend)) / w.blend);
        return w.from + (w.to - w.from) * t;
      }
    }
    return n;
  }
  function halfWidth(s) { return laneWidthCount(s, 1) * LANE_W; }          // 自車側（左）の幅
  function halfWidthR(s) { return laneWidthCount(s, -1) * LANE_W; }        // 対向側（右）の幅
  function edgeW(s, side) { return side > 0 ? halfWidthR(s) : halfWidth(s); }
  function nextSwitch(s) {
    for (let i = 0; i < SWITCHES.length; i++) if (SWITCHES[i].s > s) return SWITCHES[i];
    return null;
  }
  function isYellow(s) {
    for (let i = 0; i < YELLOW_ZONES.length; i++) {
      const z = YELLOW_ZONES[i];
      if (s >= z[0] && s < z[1]) return true;
    }
    return false;
  }
  function isOneWay(s) { return oppLanesAt(s) === 0; }

  // 信号状態 0=青 1=黄 2=赤
  function signalState(sig, t) {
    const p = ((t + sig.offset) % sig.cycle + sig.cycle) % sig.cycle;
    if (p < sig.green) return 0;
    if (p < sig.green + sig.yellow) return 1;
    return 2;
  }

  // 青信号ガイド：停止線まで d m。25〜60 km/h のうち、青の間に停止線へ着く速さの幅（いちばん早く通れるもの）。なければ null
  function greenAdvice(sig, t, d) {
    const p = ((t + sig.offset) % sig.cycle + sig.cycle) % sig.cycle, V0 = 25 / 3.6, V1 = SPEED_LIMIT_KMH / 3.6;
    for (let k = 0; k < 3; k++) {
      const a = k * sig.cycle - p + 1.2, b = k * sig.cycle - p + sig.green - 0.8;        // 青に変わって 1.2 秒後から、黄色になる 0.8 秒前まで
      if (b <= 0.4) continue;
      const lo = Math.max(V0, d / b), hi = a > 0 ? Math.min(V1, d / a) : V1;
      if (hi - lo >= 1.1) return { lo: lo * 3.6, hi: hi * 3.6, wait: a > 0 };
    }
    return null;
  }

  function lateralOfLane(lane, dir) {
    // dir +1 = 自車と同方向（中央線の左側＝負の横位置）, -1 = 対向
    return dir > 0 ? -(lane + 0.5) * LANE_W : (lane + 0.5) * LANE_W;
  }

  function courseById(id) {
    for (let i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i];
    return COURSES[0];
  }
  function courseSegments(course) {
    const segs = [];
    if (course.legs) { course.legs.forEach(function (l) { segs.push({ region: regionAt(l.a + 1).id, name: l.name, start: l.a, end: l.b, length: l.b - l.a }); }); return segs; }
    REGIONS.forEach(function (r) {
      const a = Math.max(r.start, course.start), b = Math.min(r.end, course.end);
      if (b - a > 1) segs.push({ region: r.id, name: r.name, ui: r.ui, start: a, end: b, length: b - a });
    });
    return segs;
  }
  function inCourse(course, s) {
    if (course.legs) { for (const l of course.legs) if (s >= l.a && s < l.b) return true; return false; }
    return s >= course.start && s < course.end;
  }
  // 走る長さと、s までに走った距離（おためし便は、とばした区間を数えない）
  function courseLength(course) { return course.legs ? course.legs.reduce(function (t, l) { return t + l.b - l.a; }, 0) : course.end - course.start; }
  function courseDist(course, s) {
    if (!course.legs) return s - course.start;
    let t = 0; for (const l of course.legs) { if (s < l.a) break; t += Math.min(s, l.b) - l.a; } return t;
  }
  function courseFeatures(course) {
    const segs = courseSegments(course);
    return {
      signals: SIGNALS.filter(function (x) { return inCourse(course, x.s); }).length,
      ekis: STATIONS.filter(function (x) { return x.type === 'eki' && inCourse(course, x.s); }).length,
      fuels: STATIONS.filter(function (x) { return x.type === 'fuel' && inCourse(course, x.s); }).length,
      bends: CURVES.filter(function (x) { return x.adv && !x.turn && inCourse(course, x.c); }).length,
      turns: TURNS.filter(function (x) { return inCourse(course, x.c); }).length,
      climb: inCourse(course, 13300),
      vistas: VISTAS.filter(function (x) { return inCourse(course, x.s); }).length,
      regions: segs.length,
      length: courseLength(course)
    };
  }
  // 標準タイム：区間距離を平均70 km/hで走る時間＋12秒。月山道路の区間（西川・鶴岡）は推奨速度に合わせて平均52 km/h
  function standardTime(lengthM, regionId) {
    const v = (regionId === 'nishikawa' || regionId === 'tsuruoka') ? 52 : 70;
    return lengthM / (v / 3.6) + 12;
  }

  // ---- 道路の形（曲率・高さ）: ゲーム用の線形 ----
  // 平野部にはゆるい揺らぎを加え、右左折・月山道路・海沿いの前後では揺らぎを消す
  const CALM = [[1050, 1800], [11900, 21300], [32450, 35000]];
  function calmAt(s) {
    let w = 0;
    for (const z of CALM) {
      if (s > z[0] - 300 && s < z[1] + 300) w = Math.max(w, Math.min(1, (s - (z[0] - 300)) / 300, ((z[1] + 300) - s) / 300));
    }
    return Math.max(0, Math.min(1, w));
  }
  // 平野部のゆるい揺らぎ。道のりを詰めた所（2200・9300・21000 m）で位相をなめらかにつなぐ
  function wobbleAt(q) { return 0.0006 * Math.sin(q / 610 + 0.4) + 0.0004 * Math.sin(q / 297 + 1.3); }
  const PHASE = [[-1e9, 0], [2200, 1000], [9300, 2000], [21000, 4000]];
  function wobble(s) {
    let i = PHASE.length - 1; while (i > 0 && s < PHASE[i][0] + 90) i--;
    const a = PHASE[i], b = PHASE[i + 1];
    if (!b || s < b[0] - 90) return wobbleAt(s + a[1]);
    const t = smooth((s - b[0] + 90) / 180); return wobbleAt(s + a[1]) * (1 - t) + wobbleAt(s + b[1]) * t;
  }
  function curvature(s) {
    let base = wobble(s);
    if (s < 1400) base = 0;                                           // 七日町の一方通行はまっすぐ
    let feat = 0, wmax = 0;
    for (const cv of CURVES) {
      const near = Math.abs(s - cv.c) - cv.len / 2;
      if (near < 260) wmax = Math.max(wmax, Math.min(1, 1 - near / 260));
      feat += cv.k * curveWeight(cv, s);
    }
    return base * (1 - Math.max(0, Math.min(1, wmax))) * (1 - calmAt(s)) + feat;
  }
  // 高さ：大きな起伏（月山道路の峠）＋地域ごとの小さな起伏
  const MACRO = [
    [-3000, 0], [1400, 1], [3000, 3], [6500, 0], [7100, -2], [10000, 0], [11800, 4], [12600, 14], [13200, 22],
    [15440, 128], [16040, 132], [16640, 127], [20100, 22], [21000, 4], [32600, 3], [32850, 4], [33000, 2],
    [33780, 3], [33840, 3.5], [33990, 12.5], [38000, 12.5]
  ];
  function macroAt(s) {
    if (s <= MACRO[0][0]) return MACRO[0][1];
    for (let i = 0; i < MACRO.length - 1; i++) {
      const a = MACRO[i], b = MACRO[i + 1];
      if (s <= b[0]) { const t = (s - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
    }
    return MACRO[MACRO.length - 1][1];
  }
  const LAND_RELIEF = { city: 1.2, town: 2.5, orchard: 4, rice: 2, hill: 10, forest: 12, mountain: 2.5 };
  function reliefAt(s) {
    const BL = 600;
    let num = 0, den = 0;
    for (const r of REGIONS) {
      const a = r.start - BL, b = r.end + BL;
      if (s < a || s > b) continue;
      let w = 1;
      if (s < r.start + BL) w = Math.min(w, (s - a) / (2 * BL));
      if (s > r.end - BL) w = Math.min(w, (b - s) / (2 * BL));
      w = Math.max(0, Math.min(1, w)); w = w * w * (3 - 2 * w);
      num += w * (LAND_RELIEF[r.land] || 3); den += w;
    }
    let A = den > 0 ? num / den : 3;
    A *= 1 - 0.85 * calmAt(s);                                       // 右左折・海沿いの前後は平ら
    return A;
  }
  function elevationRaw(s) {
    const A = reliefAt(s);
    return macroAt(s) + A * Math.sin(s / 760 + 0.7) + A * 0.25 * Math.sin(s / 310 + 2.0);
  }
  function elevation(s) {
    if (!PATH) buildPath();
    let f = (s - PATH_MIN) / PATH_STEP; if (f < 0) f = 0; if (f > PATH.n - 2) f = PATH.n - 2;
    const i = Math.floor(f), t = f - i; return PATH.Y[i] + (PATH.Y[i + 1] - PATH.Y[i]) * t;
  }
  // 勾配（上り＋、下り−）
  function gradeAt(s) { return (elevation(s + 6) - elevation(s - 6)) / 12; }

  const PATH_STEP = 2, PATH_MIN = -2000, PATH_MAX = TOTAL + 2000;
  let PATH = null;
  function buildPath() {
    const n = Math.floor((PATH_MAX - PATH_MIN) / PATH_STEP) + 2;
    const X = new Float64Array(n), Z = new Float64Array(n), H = new Float64Array(n), Y = new Float64Array(n);
    const i0 = Math.round(-PATH_MIN / PATH_STEP);
    X[i0] = 0; Z[i0] = 0; H[i0] = 0;
    for (let i = i0 + 1; i < n; i++) {
      const s = PATH_MIN + i * PATH_STEP;
      H[i] = H[i - 1] + curvature(s - PATH_STEP / 2) * PATH_STEP;
      const hm = (H[i] + H[i - 1]) / 2;
      X[i] = X[i - 1] + Math.sin(hm) * PATH_STEP;
      Z[i] = Z[i - 1] - Math.cos(hm) * PATH_STEP;
    }
    for (let i = i0 - 1; i >= 0; i--) {
      const s = PATH_MIN + i * PATH_STEP;
      H[i] = H[i + 1] - curvature(s + PATH_STEP / 2) * PATH_STEP;
      const hm = (H[i] + H[i + 1]) / 2;
      X[i] = X[i + 1] - Math.sin(hm) * PATH_STEP;
      Z[i] = Z[i + 1] + Math.cos(hm) * PATH_STEP;
    }
    const Y0 = new Float64Array(n);
    for (let i = 0; i < n; i++) Y0[i] = elevationRaw(PATH_MIN + i * PATH_STEP);
    // 移動平均（±60 m）で坂の変わり目をなめらかに
    const W = 30;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - W), b = Math.min(n - 1, i + W);
      let sum = 0; for (let j = a; j <= b; j++) sum += Y0[j];
      Y[i] = sum / (b - a + 1);
    }
    PATH = { X: X, Z: Z, H: H, Y: Y, n: n };
    buildGrid();
  }

  function pointAt(s, lat, out) {
    if (!PATH) buildPath();
    out = out || {};
    let f = (s - PATH_MIN) / PATH_STEP;
    if (f < 0) f = 0;
    if (f > PATH.n - 2) f = PATH.n - 2;
    const i = Math.floor(f), t = f - i;
    const x = PATH.X[i] + (PATH.X[i + 1] - PATH.X[i]) * t;
    const z = PATH.Z[i] + (PATH.Z[i + 1] - PATH.Z[i]) * t;
    const h = PATH.H[i] + (PATH.H[i + 1] - PATH.H[i]) * t;
    const y = PATH.Y[i] + (PATH.Y[i + 1] - PATH.Y[i]) * t;
    lat = lat || 0;
    out.x = x + Math.cos(h) * lat;
    out.z = z + Math.sin(h) * lat;
    out.y = y;
    out.h = h;
    return out;
  }

  // ---- 道路どうしが近い場所（右左折・ワインディング・ゴールの回り込み）の重なりを防ぐ ----
  // 沿道の地面と建物・木は、その地点の道路がいちばん近い範囲（ボロノイ領域）だけに置く。
  const GRID_STEP = 6, CELL = 48;
  let GRID = null, COMPLEX = null;
  function buildGrid() {
    GRID = new Map();
    const pts = [];
    for (let s = -600; s <= ROAD_END; s += GRID_STEP) {
      const p = pointAt(s, 0, {});
      pts.push(s, p.x, p.z);
      const key = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
      let a = GRID.get(key); if (!a) { a = []; GRID.set(key, a); }
      a.push(pts.length - 3);
    }
    GRID.pts = pts;
    // 「重なりの起こりうる区間」：前後 700 m で向きが 60°以上変わるところ
    COMPLEX = [];
    for (let s = -2000; s < TOTAL + 2000; s += 100) {
      let hmin = Infinity, hmax = -Infinity;
      for (let q = s - 700; q <= s + 800; q += 20) { const h = pointAt(q, 0, _pt).h; if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
      COMPLEX.push(hmax - hmin > 1.05);
    }
  }
  const _pt = {};
  function isComplex(s) {
    if (!PATH) buildPath();
    const i = Math.floor((s + 2000) / 100);
    return i >= 0 && i < COMPLEX.length ? COMPLEX[i] : false;
  }
  const _pc = {};
  // 地点 (s, lat) が、その地点の道路のボロノイ領域の中にあるか（margin m の余裕をもって）
  function ownCell(s, lat, margin) {
    if (!isComplex(s)) return true;
    const r = Math.abs(lat);
    if (r < 1) return true;
    margin = margin == null ? 1.5 : margin;
    const P = pointAt(s, lat, _pc);
    const pts = GRID.pts, rr = r - margin;
    if (rr <= 0) return true;
    const cx0 = Math.floor((P.x - rr) / CELL), cx1 = Math.floor((P.x + rr) / CELL);
    const cz0 = Math.floor((P.z - rr) / CELL), cz1 = Math.floor((P.z + rr) / CELL);
    // その地点の道路より近い道路の点があれば、別の区間の領域（中心線のボロノイ分割）
    const rr2 = rr * rr;
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const a = GRID.get(cx + ',' + cz); if (!a) continue;
      for (let j = 0; j < a.length; j++) {
        const k = a[j];
        const dx = pts[k + 1] - P.x, dz = pts[k + 2] - P.z;
        if (dx * dx + dz * dz < rr2) return false;
      }
    }
    return true;
  }
  // 横方向に地面を広げてよい距離（中心線から m）。重ならない区間は無制限
  const FREE_CACHE = new Map();
  function freeLat(s, side) {
    if (!isComplex(s)) return 1e9;
    const key = Math.round(s / 2) * 2 + (side > 0 ? 0.5 : 0);
    const c = FREE_CACHE.get(key); if (c != null) return c;
    let lo = 0, hi = 240;
    if (ownCell(s, side * hi, 0.5)) { FREE_CACHE.set(key, 1e9); return 1e9; }
    for (let it = 0; it < 9; it++) { const m = (lo + hi) / 2; if (ownCell(s, side * m, 0.5)) lo = m; else hi = m; }
    FREE_CACHE.set(key, lo);
    return lo;
  }

  // ---- 遠景 ----
  // 遠くの山並みの見え方（区間ごと）。方角は進行方向に関係なく東西南北で固定（a：0＝東、π/2＝南、π＝西、3π/2＝北）
  //   村山盆地：東に蔵王連峰、西に月山・朝日連峰 ／ 月山道路：北に月山 ／ 庄内平野：北に鳥海山、東に月山・出羽三山、西は日本海
  const MOUNT_PROFILES = [
    { from: -9999, peaks: [{ a: 0.0, w: 0.28, h: 330 }, { a: 3.55, w: 0.3, h: 430 }, { a: 2.75, w: 0.35, h: 240 }], base: 1, sea: null },
    { from: 12800, peaks: [{ a: 4.9, w: 0.45, h: 520 }, { a: 2.0, w: 0.45, h: 300 }, { a: 0.3, w: 0.3, h: 160 }], base: 1, sea: null },
    { from: 20200, peaks: [{ a: 4.71, w: 0.22, h: 560, cone: true }, { a: 0.35, w: 0.38, h: 400 }, { a: 1.2, w: 0.3, h: 230 }], base: 0.7, sea: { a: 3.14, w: 1.05 } }
  ];
  function mountProfileAt(s) { let p = MOUNT_PROFILES[0]; for (const m of MOUNT_PROFILES) if (s >= m.from) p = m; return p; }
  // 遠景の地面をどれだけ下げるか（谷の底が見えるように）
  function farDrop(s) { return (s > 12500 && s < 20500) ? 70 : 6; }
  // 日本海（遠景の海面）：庄内平野の西側。world 座標で x がこの線より西が海
  let SEA = null;
  function seaInfo() {
    if (SEA) return SEA;
    if (!PATH) buildPath();
    const p = pointAt(33400, -40, {});
    return (SEA = { x: p.x, y: 0.6, fromS: 20000 });
  }

  // 沿線の目印（renderer の _landmark で描く）。lat：負＝左、正＝右
  const LANDMARKS = [
    { s: 1412, lat: 0, kind: 'bunshokan' },                                  // 文翔館（七日町通りの正面）
    { s: 2260, lat: -260, kind: 'mount', r: 150, h: 40, col: 'pine' },      // 霞城公園の森（遠景）
    { s: 4000, lat: -620, kind: 'mount', r: 420, h: 210, col: 'wood' },     // 白鷹山へ続く山並み
    { s: 10700, lat: -150, kind: 'mount', r: 120, h: 58, col: 'sakura' },   // 楯山公園
    { s: 12950, lat: -120, kind: 'fountain' },                               // 月山湖大噴水
    { s: 23250, lat: 72, kind: 'windmill' }, { s: 23600, lat: 118, kind: 'windmill' }, { s: 23950, lat: 84, kind: 'windmill' },
    { s: 24400, lat: 150, kind: 'windmill' }, { s: 24800, lat: 96, kind: 'windmill' },
    { s: 27400, lat: -360, kind: 'sankyo' },                                 // 山居倉庫（遠景）
    { s: 33560, lat: -62, kind: 'futami' },                                  // 出羽二見
    { s: 33740, lat: -40, kind: 'rakan' },                                   // 十六羅漢岩
    { s: TOTAL, lat: 0, kind: 'goalpark' }                                   // 高台の駐車場
  ];

  // 道のりの版。距離や区間を変えたら増やす（records.js が、距離の合わなくなったタイム・ゴースト・途中保存だけを整理する）
  const LAYOUT = 2;                        // 1：38 km、2：34 km（山形 3・寒河江 3・西川 4・鶴岡 5 km）

  R13.route = {
    GAME_NAME: GAME_NAME, GAME_SUB: GAME_SUB, LANE_W: LANE_W, SHOULDER: SHOULDER, TOTAL: TOTAL, ROAD_END: ROAD_END, WIDTH_BLEND: WIDTH_BLEND,
    REGIONS: REGIONS, MAJOR: MAJOR, COURSES: COURSES, SIGNALS: SIGNALS, STATIONS: STATIONS, ITEMS: ITEMS,
    CAMERAS: CAMERAS, YELLOW_ZONES: YELLOW_ZONES, SWITCHES: SWITCHES, OPP_SWITCHES: OPP_SWITCHES,
    greenAdvice: greenAdvice, SPEED_LIMIT_KMH: SPEED_LIMIT_KMH, CAMERA_TRIGGER_KMH: CAMERA_TRIGGER_KMH,
    regionAt: regionAt, regionIndexAt: regionIndexAt, routeNoAt: routeNoAt,
    lanesAt: lanesAt, oppLanesAt: oppLanesAt, laneCount: laneCount, isOneWay: isOneWay,
    landAt: landAt, laneWidthCount: laneWidthCount,
    halfWidth: halfWidth, halfWidthR: halfWidthR, edgeW: edgeW, nextSwitch: nextSwitch, isYellow: isYellow, signalState: signalState,
    lateralOfLane: lateralOfLane, courseById: courseById, courseSegments: courseSegments,
    courseFeatures: courseFeatures, inCourse: inCourse, courseLength: courseLength, courseDist: courseDist, standardTime: standardTime, WORK: WORK, WIND: WIND,
    curvature: curvature, elevation: elevation, gradeAt: gradeAt, pointAt: pointAt,
    SEASONS: SEASONS, WEATHER_ZONES: WEATHER_ZONES, seasonById: seasonById, weatherAt: weatherAt,
    CURVES: CURVES, TURNS: TURNS, CURVE_SIGNS: CURVE_SIGNS, turnAt: turnAt, curveAt: curveAt, nextBend: nextBend, cruiseKmhAt: cruiseKmhAt, GASSAN: GASSAN, inGassan: inGassan, gassanFlow: gassanFlow,
    TUNNELS: TUNNELS, SHEDS: SHEDS, inShed: inShed, WALLS: WALLS, wallAt: wallAt, valleyHead: valleyHead, inTunnel: inTunnel, tunnelAt: tunnelAt,
    SCENE_PLAN: SCENE_PLAN, sceneIndexAt: sceneIndexAt, sceneOptAt: sceneOptAt, landBlend: landBlend,
    RIVERS: RIVERS, riverAt: riverAt, rumbleAt: rumbleAt, inRiver: inRiver, riverClear: riverClear, SIGHTS: SIGHTS, VISTAS: VISTAS,
    isComplex: isComplex, ownCell: ownCell, freeLat: freeLat,
    MOUNT_PROFILES: MOUNT_PROFILES, mountProfileAt: mountProfileAt, farDrop: farDrop, seaInfo: seaInfo, LANDMARKS: LANDMARKS, LAYOUT: LAYOUT
  };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
