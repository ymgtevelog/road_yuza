/* sights.js — 名所カード：The Road to YUZA の沿線11市町村の名所の紹介文と、プログラムで描くイラスト。
   写真を使う場合は www/sights/<id>.jpg を置き、www/sights/photos.js の一覧に id を書くと、イラストの代わりにその写真を表示する。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {};

  // s：カードを出す地点（m）。沿道の案内板はその少し先に立つ。
  const CARDS = [
    // ---------------- 山形市
    { id: 'ym-bunsho', region: 'yamagata', s: 900, name: '文翔館（山形県郷土館）', art: 'western',
      short: '大正5年の旧県庁舎。七日町通りの正面',
      body: '大正5年（1916）に建てられた旧山形県庁舎と旧県会議事堂。イギリス・ルネサンス様式を基調にした建物で、国の重要文化財です。中央の時計塔の塔時計は、今も動いているものとしては札幌の時計台に次いで国内で2番目に古いといわれます。',
      info: [['場所', '山形市旅篭町（七日町通りの北の正面）'], ['ひとこと', '館内は無料で見学できます']] },
    { id: 'ym-kajo', region: 'yamagata', s: 1750, name: '霞城公園（山形城跡）', art: 'castle', opt: { type: 'gate', sakura: true },
      short: '最上義光の山形城跡。桜の名所',
      body: '戦国武将・最上義光が整えた山形城の跡。二ノ丸の東大手門が復元され、お堀と石垣が残ります。春はお堀沿いの桜が咲きそろう、市民の花見の名所です。',
      info: [['場所', '山形市霞城町（山形駅の西）'], ['見ごろ', '桜は4月中旬']] },
    { id: 'ym-imoni', region: 'yamagata', s: 2350, name: '芋煮会', art: 'imoni',
      short: '秋の河原の大鍋。山形の秋の味',
      body: '里芋と牛肉を醤油で煮る山形の芋煮。秋には河原に家族や仲間が集まって鍋を囲みます。馬見ヶ崎川の河川敷では、大きな鍋で作る芋煮会のイベントも開かれます。',
      info: [['季節', '9月～10月'], ['ひとこと', '庄内では豚肉と味噌の芋煮が主流です']] },
    // ---------------- 山辺町
    { id: 'yb-knit', region: 'yamanobe', s: 3350, name: 'ニットのまち 山辺', art: 'silk',
      short: '全国有数のニット産地',
      body: '山辺町は全国有数のニットのまち。サマーニット発祥の地ともいわれ、町内には工房や直売の店が点在します。ふかふかのセーターから夏の涼しいニットまで、手に取って選べます。',
      info: [['場所', '山辺町の中心部'], ['ひとこと', '町の歌「やまのべ☆おもしゃいソング」でも歌われています']] },
    { id: 'yb-shirataka', region: 'yamanobe', s: 4200, name: '白鷹山と玉虫沼', art: 'lake', opt: { mountain: true },
      short: '森がまちの半分。空をうつす沼',
      body: '町の面積の半分ほどを森が占める山辺町。南西にそびえる白鷹山の頂からは山形盆地を見わたせ、ふもとの玉虫沼は静かな水面に空や木々をうつします。',
      info: [['場所', '山辺町の南西部'], ['見ごろ', '新緑と紅葉の季節']] },
    // ---------------- 中山町
    { id: 'nk-kashiwakura', region: 'nakayama', s: 5450, name: '旧柏倉家住宅', art: 'posttown',
      short: '歴史の小径に残る旧家の屋敷',
      body: '中山町岡に残る旧家の屋敷。大きな母屋と蔵が並び、まわりは歴史の小径として歩けます。春は「お達磨の桜」が咲き、季節ごとに表情を変えます。',
      info: [['場所', '中山町岡'], ['ひとこと', '町の歌「ぐるっと！なかやま四季めぐり」にも登場']] },
    { id: 'nk-kabuto', region: 'nakayama', s: 6200, name: 'かぶと虫相撲', art: 'kabuto',
      short: '「はっけよーい！」で夏が跳ねる',
      body: '中山町の夏の名物、かぶと虫どうしの相撲。土俵の上でかぶと虫が角を合わせ、「はっけよーい！」のかけ声で子どもも大人も盛り上がります。',
      info: [['季節', '夏'], ['ひとこと', '最上川の風がふく中山町。さくらんぼ・すももも名産']] },
    // ---------------- 寒河江市
    { id: 'sg-cherry', region: 'sagae', s: 7500, name: 'さくらんぼの「まっかな街」', art: 'cherry',
      short: 'チェリー！チェリー！さくらんぼ！',
      body: '寒河江市はさくらんぼの産地。初夏になると果樹園の枝が赤い実でいっぱいになり、さくらんぼ狩りの人でにぎわいます。道の駅 寒河江は「チェリーランド」の愛称で親しまれています。',
      info: [['見ごろ', '6月～7月上旬'], ['ひとこと', '市の歌「まるごと♡さがえ日和」の舞台']] },
    { id: 'sg-jionji', region: 'sagae', s: 8450, name: '本山慈恩寺', art: 'temple', opt: { cedar: true },
      short: '奈良時代の開山と伝わる古刹',
      body: '奈良時代の開山と伝わる、東北でも指折りの古いお寺。茅葺き屋根の本堂は国の重要文化財で、多くの仏像が守り伝えられています。杉木立に囲まれた静かな境内です。',
      info: [['場所', '寒河江市慈恩寺'], ['見ごろ', '春の桜、秋の紅葉']] },
    { id: 'sg-river', region: 'sagae', s: 9350, name: '月山を見上げる寒河江川', art: 'rapids',
      short: '月山から流れる清流',
      body: '月山のふもとから流れ下り、寒河江の市街地をぬけて最上川へ注ぐ寒河江川。川沿いからは西に月山を見上げられます。この先、国道112号は寒河江川をさかのぼるように月山へ向かいます。',
      info: [['場所', '寒河江市の西部'], ['ひとこと', '上流には寒河江ダムの月山湖']] },
    // ---------------- 大江町
    { id: 'oe-tateyama', region: 'oe', s: 10400, name: '楯山公園', art: 'sakurahill', opt: { river: true },
      short: '最上川の大きな流れを見下ろす',
      body: '大江町の中心・左沢（あてらざわ）の高台にある公園。眼下に最上川が大きく弧をえがいて流れ、町並みと朝日連峰まで見わたせます。',
      info: [['場所', '大江町左沢'], ['ひとこと', '町を代表する果物はラ・フランス']] },
    { id: 'oe-funauta', region: 'oe', s: 11350, name: '左沢と最上川舟唄', art: 'posttown', opt: { river: true },
      short: '「ヨーエ サノ マッガショ」',
      body: '最上川の舟運の河岸として栄えた左沢。船頭たちが歌った最上川舟唄の「ヨーエ サノ マッガショ」のかけ声が、今も町の歌に受けつがれています。',
      info: [['場所', '大江町左沢'], ['ひとこと', '町の歌「おおえ日和」の舞台']] },
    // ---------------- 西川町
    { id: 'nw-meisui', region: 'nishikawa', s: 12330, name: '月山の雪どけ水', art: 'beech',
      short: 'ブナの森がはぐくむ水',
      body: '月山の雪どけ水は、ブナの森にしみこみ、長い時間をかけて湧き出します。道の駅 にしかわには月山銘水館があり、月山の水をくむことができます。春は山菜、秋はきのこの里です。',
      info: [['場所', '西川町水沢（道の駅 にしかわ）'], ['ひとこと', '町の歌の副題は「雪の恵みの町」']] },
    { id: 'nw-fountain', region: 'nishikawa', s: 12880, name: '月山湖大噴水', art: 'fountain',
      short: '高さ112 m。国道112号にちなむ噴水',
      body: '寒河江ダムのダム湖・月山湖に上がる大噴水。打ち上げの高さは112 mで、国道112号やダムの高さにちなんだものです。寒河江ダムは堤の高さも112 m。北岸の国道112号沿いの展望広場から眺められます。',
      info: [['場所', '西川町砂子関（月山湖の北岸）'], ['期間', '春から秋（打ち上げは1時間ごと）']] },
    { id: 'nw-hanagasa', region: 'nishikawa', s: 13850, name: '月山花笠ライン', art: 'mountainroad',
      short: '日本の道100選の月山道路',
      body: '国道112号の月山道路の愛称。山形と鶴岡を結び、出羽三山をつなぐ道として「日本の道100選」にも選ばれています。秋は紅葉、冬は豪雪の峠道です。',
      info: [['区間', '西川町～鶴岡市'], ['ひとこと', 'カーブの推奨速度を守って安全運転で']] },
    { id: 'nw-gassan', region: 'nishikawa', s: 14900, name: '月山', art: 'mountain', opt: { snow: true },
      short: '出羽三山の一つ。夏スキーの山',
      body: '標高1,984 m。羽黒山・湯殿山とともに出羽三山に数えられる信仰の山です。豪雪で知られ、春から夏にかけてスキーが楽しめる山としても有名です。',
      info: [['標高', '1,984 m'], ['ひとこと', '月山道路は月山の南のふもとを越えていきます']] },
    // ---------------- 鶴岡市
    { id: 'tr-tamugimata', region: 'tsuruoka', s: 17150, name: '田麦俣の多層民家', art: 'kabutoya',
      short: '兜のような茅葺き屋根',
      body: '六十里越街道の山あいの集落・田麦俣に残る、兜の形をした茅葺き屋根の多層民家。雪の多い土地で、屋根裏まで使えるように工夫された造りです。',
      info: [['場所', '鶴岡市田麦俣'], ['ひとこと', '昔の旅人は六十里越街道を歩いて峠を越えました']] },
    { id: 'tr-yudono', region: 'tsuruoka', s: 18050, name: '湯殿山', art: 'shrine', opt: { cedar: true },
      short: '出羽三山の一つ。山の神域',
      body: '月山・羽黒山とともに出羽三山に数えられる霊山。出羽三山の奥の院ともいわれ、古くから多くの参拝者が訪れてきました。',
      info: [['場所', '鶴岡市田麦俣（月山道路から南へ）'], ['ひとこと', '冬は雪に閉ざされます']] },
    { id: 'tr-asahi', region: 'tsuruoka', s: 18950, name: '月山あさひ博物村', art: 'yamabudo',
      short: '山ぶどう研究所と六十里越番所',
      body: '国道112号と梵字川の渓谷の間にある道の駅 月山の一帯。山ぶどうを使ったワインやジュースの製造を見学できる「山ぶどう研究所」や、六十里越街道を紹介する「文化創造館ゆどのみち六十里越番所」、そば処などが集まっています。',
      info: [['場所', '鶴岡市越中山（道の駅 月山）'], ['ひとこと', '旧国道のトンネルはワインの貯蔵庫に']] },
    { id: 'tr-haguro', region: 'tsuruoka', s: 19750, name: '羽黒山五重塔', art: 'pagoda',
      short: '杉並木の中の国宝の塔',
      body: '出羽三山の一つ・羽黒山。杉並木の石段（2,446段）の途中に、国宝の五重塔が静かに立っています。山伏の修行の山としても知られます。',
      info: [['場所', '鶴岡市羽黒町'], ['ひとこと', '市の歌「つかるつるおか！」にも「2,446段！」']] },
    { id: 'tr-kamo', region: 'tsuruoka', s: 20400, name: '加茂水族館', art: 'jelly',
      short: 'クラゲがふわふわ',
      body: '日本海に面した鶴岡市加茂の水族館。たくさんの種類のクラゲが展示され、ふわふわと漂う姿にいやされます。鶴岡の海辺には湯野浜・あつみ・湯田川・由良の湯めぐりも。',
      info: [['場所', '鶴岡市加茂（日本海側）'], ['ひとこと', '夕陽が日本海にとろけるまち']] },
    // ---------------- 三川町
    { id: 'mk-nanohana', region: 'mikawa', s: 21500, name: '庄内平野のど真ん中', art: 'nanohana',
      short: '春は菜の花、秋は黄金',
      body: '山はないけど空が広い、庄内平野のど真ん中の三川町。春は菜の花、秋は黄金の稲穂。晴れた日は月山と鳥海山が遠くに見えます。道の駅 庄内みかわは菜の花まつりの会場にもなります。',
      info: [['見ごろ', '菜の花は5月上旬'], ['ひとこと', '町の歌「なかなかやるでしょ！三川町」']] },
    { id: 'mk-denden', region: 'mikawa', s: 22300, name: 'なの花温泉 田田', art: 'onsen', opt: { style: 'house', v: 2 },
      short: '道の駅の日帰り温泉',
      body: '道の駅 庄内みかわにある日帰り温泉「なの花温泉 田田（でんでん）」。ドライブの途中に、田んぼの広がる景色の中でひと息つけます。',
      info: [['場所', '三川町横山（道の駅 庄内みかわ）'], ['ひとこと', 'いろり火の里も近くにあります']] },
    // ---------------- 庄内町
    { id: 'sn-windmill', region: 'shonai', s: 23320, name: '風車のまち 庄内町', art: 'windmill',
      short: '日本で初めて風力発電で売電した町',
      body: '庄内町は、日本で初めて風力発電で売電した町。田んぼの中に大きな風車が並び、庄内平野の風を受けてゆっくりと回ります。道の駅 しょうないからも風車が見えます。',
      info: [['場所', '庄内町の田園地帯'], ['ひとこと', '道の駅では河童の太郎と花子がお出迎え']] },
    { id: 'sn-kamenoo', region: 'shonai', s: 23850, name: '亀ノ尾のふるさと', art: 'paddy',
      short: 'お米のふる里。ごはんがうまい',
      body: '庄内町は名米「亀ノ尾」が生まれた、お米のふるさと。最上川と月山から流れる立谷沢川がうるおす平野に、田んぼがどこまでも広がります。',
      info: [['場所', '庄内町'], ['ひとこと', '町の歌「りゅうっと！庄内町」']] },
    { id: 'sn-kiyokawa', region: 'shonai', s: 24400, name: '清川と清河八郎', art: 'posttown', opt: { river: true },
      short: '芭蕉も義経も通った道',
      body: '最上川のほとりの清川は、幕末の志士・清河八郎のふるさと。松尾芭蕉や源義経も通ったと伝わる、歴史のロマンが残る土地です。',
      info: [['場所', '庄内町清川'], ['ひとこと', '最上川舟運の港としても栄えました']] },
    // ---------------- 酒田市
    { id: 'sk-sankyo', region: 'sakata', s: 25600, name: '山居倉庫', art: 'warehouse',
      short: 'ケヤキ並木と白壁の米蔵',
      body: '明治26年（1893）に、酒田米穀取引所の付属倉庫として建てられた米蔵の群れ。白壁と黒い板張りの倉庫の裏に、日よけ・風よけのケヤキ並木が続きます。2021年に国の史跡になりました。',
      info: [['場所', '酒田市山居町'], ['ひとこと', 'お米のまち・酒田のシンボル']] },
    { id: 'sk-hiyori', region: 'sakata', s: 27000, name: '日和山公園', art: 'sunset',
      short: '夕日がとろける日本海',
      body: '北前船でにぎわった湊町・酒田を見下ろす高台の公園。日本海に沈む夕日の名所で、港と海を一望できます。',
      info: [['場所', '酒田市南新町'], ['ひとこと', '市の歌「さかたさんぽ」にも登場']] },
    { id: 'sk-matsuri', region: 'sakata', s: 28600, name: '酒田まつりと傘福', art: 'yatai',
      short: '獅子が練り歩く湊町のまつり',
      body: '大きな獅子が町を練り歩く酒田まつり。湊町には、傘の下に縁起物の飾りをつるす「傘福」が伝わり、華やかに揺れます。ワンタンのラーメンや海の幸もお楽しみに。',
      info: [['場所', '酒田市中心部'], ['ひとこと', '北前船が運んだ京の文化が息づく町']] },
    // ---------------- 遊佐町
    { id: 'yz-chokai', region: 'yuza', s: 30400, name: '鳥海山', art: 'mountain', opt: { cone: true, snow: true, sea: true },
      short: '日本海からそびえる出羽富士',
      body: '標高2,236 m。日本海から一気にそびえる姿から「出羽富士」と呼ばれます。山に降った雨と雪は長い年月をかけて麓に湧き出し、遊佐町の恵みの水になります。',
      info: [['標高', '2,236 m'], ['ひとこと', '遊佐町は鳥海山の湧き水の町']] },
    { id: 'yz-maruike', region: 'yuza', s: 31400, name: '丸池様', art: 'lake', opt: { emerald: true },
      short: 'エメラルド色の湧水の池',
      body: '鳥海山の麓にある、湧き水だけでできた神秘的な池。吸いこまれそうなエメラルド色の水面が広がります。となりを流れる牛渡川には、晩秋に鮭がのぼります。',
      info: [['場所', '遊佐町直世'], ['ひとこと', '池そのものが神様としてまつられています']] },
    { id: 'yz-kamaiso', region: 'yuza', s: 32100, name: '釜磯海岸', art: 'sunset', opt: { spring: true },
      short: '砂浜から湧く鳥海山の水',
      body: '吹浦の海岸の砂浜のあちこちから、10度前後の冷たい水が湧き出しています。鳥海山の伏流水で、「鳥海山・飛島ジオパーク」の見どころの一つです。',
      info: [['場所', '遊佐町吹浦'], ['季節', '夏は海水浴場']] },
    { id: 'yz-futami', region: 'yuza', s: 33250, name: '出羽二見', art: 'futami',
      short: 'しめ縄でむすばれた夫婦岩',
      body: '十六羅漢岩の南の磯にある、しめ縄が掛けられた夫婦岩。伊勢の二見の夫婦岩に似ていることからこの名で呼ばれ、5月と8月には二つの岩の間に夕日が沈みます。',
      info: [['場所', '遊佐町吹浦'], ['ひとこと', '夕日の名所']] },
    { id: 'yz-rakan', region: 'yuza', s: 33650, name: '十六羅漢岩', art: 'rakan',
      short: '海辺の岩に刻まれた22体の仏',
      body: '日本海の荒波で命を落とした漁師たちの供養と海の安全を願い、吹浦・海禅寺の寛海和尚が発願しました。元治元年（1864）から約5年をかけ、海岸の岩に十六羅漢など22体の仏像が刻まれています。夕日に染まる姿も見事です。',
      info: [['場所', '遊佐町吹浦（ゴールの高台の駐車場の下）'], ['ひとこと', 'The Road to YUZA のゴール']] }
  ];

  // ================================================================ イラスト（基準 320×200）
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const K = {
    sky: function (g, top, bot, h) { const gr = g.createLinearGradient(0, 0, 0, h || 200); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 320, 200); },
    sun: function (g, x, y, r, c) { const gr = g.createRadialGradient(x, y, 0, x, y, r * 3); gr.addColorStop(0, c || 'rgba(255,250,220,0.95)'); gr.addColorStop(0.33, 'rgba(255,245,200,0.5)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = gr; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); },
    cloud: function (g, x, y, s, a) { g.fillStyle = 'rgba(255,255,255,' + (a || 0.85) + ')'; [[0, 0, 16], [14, -5, 13], [28, 0, 15], [14, 5, 14], [-12, 4, 10]].forEach(function (c) { g.beginPath(); g.ellipse(x + c[0] * s, y + c[1] * s, c[2] * s, c[2] * s * 0.62, 0, 0, 6.283); g.fill(); }); },
    hills: function (g, y, amp, col, seed, snow) {
      const r = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, 200); let pts = [];
      for (let x = 0; x <= 320; x += 20) { const yy = y - amp * (0.3 + 0.7 * r()); pts.push([x, yy]); g.lineTo(x, yy); }
      g.lineTo(320, 200); g.closePath(); g.fill();
      if (snow) { g.fillStyle = snow; pts.forEach(function (p, i) { if (i === 0 || i === pts.length - 1) return; if (p[1] < pts[i - 1][1] && p[1] < pts[i + 1][1]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 9, p[1] + 9); g.lineTo(p[0] - 3, p[1] + 7); g.lineTo(p[0] + 2, p[1] + 11); g.lineTo(p[0] + 9, p[1] + 9); g.closePath(); g.fill(); } }); }
    },
    ground: function (g, y, col) { g.fillStyle = col; g.fillRect(0, y, 320, 200 - y); },
    water: function (g, y, h, top, bot) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, y, 320, h); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1; const r = rng(Math.round(y * 7 + h)); for (let i = 0; i < 16; i++) { const x = r() * 320, yy = y + 3 + r() * (h - 6), l = 8 + r() * 22; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + l, yy); g.stroke(); } },
    cedar: function (g, x, y, h, col) { g.fillStyle = '#5a4030'; g.fillRect(x - h * 0.035, y - h * 0.16, h * 0.07, h * 0.16); g.fillStyle = col || '#2f6a3c'; for (let i = 0; i < 3; i++) { const yy = y - h * 0.12 - i * h * 0.27, w = h * (0.26 - i * 0.055); g.beginPath(); g.moveTo(x, yy - h * 0.36); g.lineTo(x - w, yy); g.lineTo(x + w, yy); g.closePath(); g.fill(); } },
    tree: function (g, x, y, r, col, trunk) { g.fillStyle = trunk || '#6a4a34'; g.fillRect(x - r * 0.12, y - r * 0.9, r * 0.24, r * 0.9); g.fillStyle = col; [[0, -1.5, 1], [-0.7, -1.1, 0.75], [0.7, -1.1, 0.75], [0, -0.9, 0.8]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, 6.283); g.fill(); }); },
    sakura: function (g, x, y, r) { K.tree(g, x, y, r, '#f6bfd2', '#5a4034'); g.fillStyle = '#fde2ec'; [[-0.3, -1.7, 0.45], [0.5, -1.3, 0.4], [-0.7, -1.0, 0.35]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, 6.283); g.fill(); }); },
    petals: function (g, n, seed, col) { const r = rng(seed); g.fillStyle = col || 'rgba(255,225,235,0.9)'; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(r() * 320, r() * 200, 2.2, 1.2, r() * 3, 0, 6.283); g.fill(); } },
    // 入母屋・切妻の屋根（x 中心, y 軒, w 幅, h 高さ）
    roof: function (g, x, y, w, h, col, curve) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2 - (curve ? 5 : 2), y); g.quadraticCurveTo(x - w / 4, y - h * (curve ? 0.55 : 0.5), x - w * 0.12, y - h); g.lineTo(x + w * 0.12, y - h); g.quadraticCurveTo(x + w / 4, y - h * (curve ? 0.55 : 0.5), x + w / 2 + (curve ? 5 : 2), y); g.closePath(); g.fill(); },
    gable: function (g, x, y, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2 - 3, y); g.lineTo(x, y - h); g.lineTo(x + w / 2 + 3, y); g.closePath(); g.fill(); },
    torii: function (g, x, y, w, h, col) { g.fillStyle = col; const t = Math.max(2, w * 0.07); g.fillRect(x - w * 0.36, y - h, t, h); g.fillRect(x + w * 0.36 - t, y - h, t, h); g.fillRect(x - w * 0.5, y - h - t * 0.2, w, t * 1.1); g.fillRect(x - w * 0.42, y - h * 0.8, w * 0.84, t * 0.8); g.beginPath(); g.moveTo(x - w * 0.56, y - h - t * 1.3); g.quadraticCurveTo(x, y - h - t * 0.5, x + w * 0.56, y - h - t * 1.3); g.lineTo(x + w * 0.54, y - h - t * 0.2); g.lineTo(x - w * 0.54, y - h - t * 0.2); g.closePath(); g.fill(); },
    steam: function (g, x, y, s) { g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3 * s; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 7 * s, y); g.bezierCurveTo(x + i * 7 * s - 6 * s, y - 8 * s, x + i * 7 * s + 6 * s, y - 14 * s, x + i * 7 * s, y - 22 * s); g.stroke(); } },
    person: function (g, x, y, h, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y - h * 0.86, h * 0.14, 0, 6.283); g.fill(); g.fillRect(x - h * 0.13, y - h * 0.72, h * 0.26, h * 0.72); },
    rr: function (g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
    stone: function (g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 1; for (let yy = y + 6; yy < y + h; yy += 7) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } const r = rng(Math.round(x + y)); for (let yy = y; yy < y + h; yy += 7) for (let xx = x + r() * 12; xx < x + w; xx += 10 + r() * 8) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, Math.min(y + h, yy + 7)); g.stroke(); } }
  };

  const ART = {
    // ---------------- The Road to YUZA で追加した絵
    mountain: function (g, o) {
      K.sky(g, '#6fa8dc', '#e6f1f7'); K.cloud(g, 250, 40, 0.9);
      g.fillStyle = '#8fa7c0'; g.beginPath();
      if (o.cone) { g.moveTo(10, 150); g.lineTo(140, 38); g.lineTo(168, 34); g.lineTo(310, 150); }
      else { g.moveTo(0, 150); g.quadraticCurveTo(90, 60, 170, 52); g.quadraticCurveTo(250, 58, 320, 120); g.lineTo(320, 150); }
      g.closePath(); g.fill();
      if (o.snow) { g.fillStyle = '#f6f9fc'; g.beginPath();
        if (o.cone) { g.moveTo(112, 62); g.lineTo(140, 38); g.lineTo(168, 34); g.lineTo(198, 64); g.lineTo(180, 70); g.lineTo(160, 58); g.lineTo(140, 72); g.lineTo(126, 64); }
        else { g.moveTo(96, 82); g.quadraticCurveTo(130, 58, 170, 54); g.quadraticCurveTo(220, 58, 252, 80); g.lineTo(220, 86); g.lineTo(190, 72); g.lineTo(160, 84); g.lineTo(130, 76); }
        g.closePath(); g.fill(); }
      K.hills(g, 150, 22, '#5d8a4c', 21);
      if (o.sea) { K.water(g, 168, 32, '#4f86ad', '#2f5f84'); } else K.ground(g, 168, '#9bb36a');
      for (let i = 0; i < 6; i++) K.cedar(g, 20 + i * 56, 182, 40 + (i % 2) * 10, '#2f5f3a');
    },
    mountainroad: function (g) {
      K.sky(g, '#7fb3de', '#eef4f2'); K.hills(g, 110, 40, '#c87a2c', 3); K.hills(g, 140, 30, '#a5562a', 8);
      K.ground(g, 140, '#7a8a3e');
      g.fillStyle = '#55585c'; g.beginPath(); g.moveTo(110, 200); g.bezierCurveTo(130, 170, 250, 168, 220, 140); g.bezierCurveTo(200, 124, 120, 130, 150, 112); g.lineTo(162, 112); g.bezierCurveTo(140, 128, 220, 124, 236, 140); g.bezierCurveTo(262, 170, 170, 176, 170, 200); g.closePath(); g.fill();
      g.strokeStyle = '#f2c230'; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 200); g.bezierCurveTo(150, 176, 256, 170, 228, 140); g.bezierCurveTo(210, 126, 130, 130, 156, 112); g.stroke();
      g.strokeStyle = '#e8eaec'; g.lineWidth = 2; g.beginPath(); g.moveTo(170, 200); g.bezierCurveTo(176, 178, 266, 172, 240, 140); g.stroke();
      // カーブの警戒標識
      g.save(); g.translate(64, 150); g.rotate(Math.PI / 4); g.fillStyle = '#f5c518'; g.fillRect(-14, -14, 28, 28); g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(-12, -12, 24, 24); g.restore();
      g.fillStyle = '#888'; g.fillRect(63, 166, 2, 30);
      g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 160); g.lineTo(60, 150); g.quadraticCurveTo(60, 143, 68, 143); g.stroke();
    },
    fountain: function (g) {
      K.sky(g, '#7fb6e6', '#eef6fa'); K.hills(g, 120, 50, '#4f7f46', 4); K.hills(g, 132, 24, '#3f6f3c', 9);
      K.water(g, 132, 68, '#5f9fc0', '#3f7f9f');
      const gr = g.createLinearGradient(0, 10, 0, 132); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0.95)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(152, 132); g.quadraticCurveTo(156, 40, 160, 14); g.quadraticCurveTo(164, 40, 168, 132); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; [[150, 30, 16], [170, 22, 14], [160, 12, 12], [146, 50, 10], [176, 46, 10]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.283); g.fill(); });
      g.fillStyle = '#fff'; g.font = '800 15px sans-serif'; g.fillText('112 m', 178, 70);
    },
    beech: function (g) {
      K.sky(g, '#9fd0e8', '#eef8f2'); K.ground(g, 120, '#6f9a48');
      for (let i = 0; i < 9; i++) { const x = 10 + i * 38, h = 90 + (i % 3) * 14; g.fillStyle = '#d8d4c8'; g.fillRect(x - 3, 200 - h, 6, h); K.tree(g, x, 210 - h, 20, i % 2 ? '#7fb24a' : '#8cc152', '#d8d4c8'); }
      K.water(g, 172, 28, '#7fc0dc', '#4f9fc0');
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(80 + i * 40, 182 + (i % 2) * 6, 10, 2.5, 0, 0, 6.283); g.fill(); }
    },
    kabuto: function (g) {
      K.sky(g, '#9fd0f0', '#f4f8ec'); K.ground(g, 120, '#c9b07a');
      g.fillStyle = '#e8d7a8'; g.beginPath(); g.ellipse(160, 150, 120, 34, 0, 0, 6.283); g.fill(); g.strokeStyle = '#8a6a38'; g.lineWidth = 5; g.stroke();
      [[118, 140, 1], [202, 140, -1]].forEach(function (b) {
        g.save(); g.translate(b[0], b[1]); g.scale(b[2], 1);
        g.fillStyle = '#5a2e16'; g.beginPath(); g.ellipse(0, 0, 24, 14, 0, 0, 6.283); g.fill();
        g.fillStyle = '#3a1c0c'; g.beginPath(); g.ellipse(22, -4, 10, 8, 0, 0, 6.283); g.fill();
        g.strokeStyle = '#3a1c0c'; g.lineWidth = 5; g.beginPath(); g.moveTo(28, -8); g.quadraticCurveTo(44, -20, 40, -34); g.stroke();
        g.lineWidth = 2; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 10, 10); g.lineTo(i * 12, 22); g.stroke(); }
        g.restore();
      });
      g.fillStyle = '#c8402c'; g.font = '900 20px sans-serif'; g.fillText('はっけよーい！', 98, 60);
    },
    kabutoya: function (g) {
      K.sky(g, '#9cc3e0', '#eef3ee'); K.hills(g, 110, 40, '#3f6f3c', 12); K.ground(g, 150, '#8fa878');
      g.fillStyle = '#efe8d8'; g.fillRect(96, 110, 128, 44);
      g.fillStyle = '#8a7450'; g.beginPath(); g.moveTo(84, 112); g.lineTo(160, 34); g.lineTo(236, 112); g.closePath(); g.fill();
      g.fillStyle = '#efe8d8'; g.fillRect(140, 64, 40, 30); g.fillStyle = '#3a3026'; g.fillRect(146, 70, 12, 14); g.fillRect(162, 70, 12, 14);
      g.fillStyle = '#6f5c3e'; g.beginPath(); g.moveTo(136, 62); g.lineTo(160, 46); g.lineTo(184, 62); g.closePath(); g.fill();
      g.fillStyle = '#4a3226'; g.fillRect(150, 126, 20, 28);
      for (let i = 0; i < 6; i++) K.cedar(g, 14 + i * 60 - (i > 2 ? 0 : 0), 158, 70, '#2f5f3a');
    },
    yamabudo: function (g) {
      K.sky(g, '#a8cfe6', '#f2f4ea'); K.ground(g, 130, '#7a8a3e');
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 60); g.lineTo(300, 60); g.stroke();
      for (let x = 40; x < 300; x += 60) { g.fillStyle = '#5a7a2c'; [[0, 0, 18], [14, 8, 14], [-14, 8, 14]].forEach(function (c) { g.beginPath(); g.arc(x + c[0], 70 + c[1], c[2], 0, 6.283); g.fill(); });
        g.fillStyle = '#3a1f4a'; for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { g.beginPath(); g.arc(x - r * 4 + c * 8, 92 + r * 8, 4, 0, 6.283); g.fill(); } }
      g.fillStyle = '#6b1f3a'; g.fillRect(140, 136, 18, 40); g.fillRect(144, 126, 10, 12); g.fillStyle = '#f2e6c8'; g.fillRect(142, 148, 14, 14);
      g.fillStyle = '#7a3a5a'; g.fillRect(176, 146, 14, 30); g.fillStyle = '#f2e6c8'; g.fillRect(176, 154, 14, 10);
    },
    jelly: function (g) {
      const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, '#0a2a4a'); gr.addColorStop(1, '#03111f'); g.fillStyle = gr; g.fillRect(0, 0, 320, 200);
      [[80, 70, 26], [200, 50, 20], [250, 130, 30], [130, 140, 18], [40, 150, 14]].forEach(function (j, i) {
        g.fillStyle = ['rgba(255,200,230,0.75)', 'rgba(190,230,255,0.75)', 'rgba(255,240,200,0.7)'][i % 3];
        g.beginPath(); g.arc(j[0], j[1], j[2], Math.PI, 0); g.quadraticCurveTo(j[0] + j[2], j[1] + j[2] * 0.3, j[0], j[1] + j[2] * 0.2); g.quadraticCurveTo(j[0] - j[2], j[1] + j[2] * 0.3, j[0] - j[2], j[1]); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(j[0] + k * j[2] * 0.3, j[1] + 4); g.bezierCurveTo(j[0] + k * j[2] * 0.4 + 6, j[1] + j[2], j[0] + k * j[2] * 0.3 - 6, j[1] + j[2] * 1.6, j[0] + k * j[2] * 0.35, j[1] + j[2] * 2.2); g.stroke(); }
      });
    },
    nanohana: function (g) {
      K.sky(g, '#7fb6e6', '#eef6fa'); K.cloud(g, 70, 30, 0.9);
      g.fillStyle = '#9fb2c4'; g.beginPath(); g.moveTo(10, 110); g.lineTo(60, 80); g.lineTo(110, 110); g.closePath(); g.fill();
      g.fillStyle = '#b0bfcf'; g.beginPath(); g.moveTo(200, 110); g.quadraticCurveTo(250, 70, 300, 110); g.closePath(); g.fill();
      g.fillStyle = '#f2f6fa'; g.beginPath(); g.moveTo(50, 86); g.lineTo(60, 80); g.lineTo(70, 86); g.closePath(); g.fill();
      K.ground(g, 110, '#7fae4a');
      const r = rng(7); for (let i = 0; i < 520; i++) { const y = 112 + r() * 88, x = r() * 320; g.fillStyle = r() < 0.8 ? '#f2d726' : '#e8c81a'; g.beginPath(); g.arc(x, y, 1.5 + (y - 110) * 0.03, 0, 6.283); g.fill(); }
    },
    paddy: function (g) {
      K.sky(g, '#88bde6', '#f4f2e0'); K.hills(g, 112, 18, '#7f9ab4', 15);
      K.ground(g, 112, '#d8b94a');
      for (let y = 116; y < 200; y += 10) { g.strokeStyle = 'rgba(160,120,30,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.lineTo(320, y + 4); g.stroke(); }
      const r = rng(11); for (let i = 0; i < 160; i++) { const x = r() * 320, y = 120 + r() * 80; g.strokeStyle = '#b8902a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 8, x + 7, y - 6); g.stroke(); }
      // 風車
      g.fillStyle = '#f4f6f8'; g.fillRect(256, 40, 4, 74); g.beginPath(); g.arc(258, 40, 4, 0, 6.283); g.fill();
      [0, 2.09, 4.19].forEach(function (a) { g.save(); g.translate(258, 40); g.rotate(a + 0.3); g.fillRect(-2, -34, 4, 34); g.restore(); });
    },
    windmill: function (g) {
      K.sky(g, '#6fb0e8', '#eef6f6'); K.cloud(g, 60, 40, 1); K.cloud(g, 270, 30, 0.8);
      K.ground(g, 140, '#7fae4a');
      for (let y = 144; y < 200; y += 12) { g.strokeStyle = 'rgba(80,120,40,0.4)'; g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
      [[90, 150, 1], [180, 145, 0.75], [250, 142, 0.55]].forEach(function (w, i) {
        const s = w[2]; g.fillStyle = '#f4f6f8';
        g.beginPath(); g.moveTo(w[0] - 4 * s, w[1]); g.lineTo(w[0] - 2 * s, w[1] - 110 * s); g.lineTo(w[0] + 2 * s, w[1] - 110 * s); g.lineTo(w[0] + 4 * s, w[1]); g.closePath(); g.fill();
        g.fillRect(w[0] - 5 * s, w[1] - 116 * s, 10 * s, 8 * s);
        [0, 2.09, 4.19].forEach(function (a) { g.save(); g.translate(w[0], w[1] - 112 * s); g.rotate(a + i); g.beginPath(); g.moveTo(-3 * s, 0); g.lineTo(0, -58 * s); g.lineTo(4 * s, 0); g.closePath(); g.fill(); g.restore(); });
      });
    },
    warehouse: function (g) {
      K.sky(g, '#8fc0e6', '#f2f2ea'); K.ground(g, 150, '#9aa58a');
      for (let i = 0; i < 6; i++) K.tree(g, 30 + i * 52, 104, 26, '#3f6f30', '#5a4030');
      for (let i = 0; i < 5; i++) { const x = 12 + i * 62; g.fillStyle = '#f0ece2'; g.fillRect(x, 100, 56, 52); g.fillStyle = '#2e2c2a'; g.beginPath(); g.moveTo(x - 4, 102); g.lineTo(x + 28, 78); g.lineTo(x + 60, 102); g.closePath(); g.fill(); g.fillStyle = '#3a3836'; g.fillRect(x, 126, 56, 26); g.fillStyle = '#4a3a2a'; g.fillRect(x + 22, 118, 12, 34); }
      K.water(g, 168, 32, '#6f9fb8', '#4f7f9a');
    },
    sunset: function (g, o) {
      const gr = g.createLinearGradient(0, 0, 0, 130); gr.addColorStop(0, '#f6b26b'); gr.addColorStop(0.6, '#f9d27a'); gr.addColorStop(1, '#fbe3a8'); g.fillStyle = gr; g.fillRect(0, 0, 320, 130);
      K.sun(g, 160, 118, 18, 'rgba(255,170,90,1)');
      K.water(g, 124, 76, '#d8885a', '#5a5a7a');
      g.fillStyle = 'rgba(255,220,150,0.6)'; for (let i = 0; i < 8; i++) g.fillRect(150 - i * 3, 128 + i * 8, 20 + i * 6, 2);
      if (o.spring) { K.ground(g, 168, '#e6d6a8'); g.fillStyle = 'rgba(255,255,255,0.8)'; [[60, 178], [110, 186], [220, 180], [270, 190]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 9, 2.5, 0, 0, 6.283); g.fill(); }); }
      else { g.fillStyle = '#4a3a32'; g.beginPath(); g.moveTo(0, 200); g.lineTo(0, 150); g.lineTo(60, 140); g.lineTo(90, 170); g.lineTo(120, 200); g.closePath(); g.fill(); }
    },
    futami: function (g) {
      const gr = g.createLinearGradient(0, 0, 0, 130); gr.addColorStop(0, '#f2a65a'); gr.addColorStop(1, '#fbe0a0'); g.fillStyle = gr; g.fillRect(0, 0, 320, 130);
      K.sun(g, 160, 112, 14, 'rgba(255,170,90,1)');
      K.water(g, 120, 80, '#c8805a', '#4a5a7a');
      g.fillStyle = '#3e3630'; g.beginPath(); g.moveTo(96, 160); g.quadraticCurveTo(100, 70, 128, 66); g.quadraticCurveTo(146, 80, 146, 160); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(176, 160); g.quadraticCurveTo(178, 100, 198, 96); g.quadraticCurveTo(220, 110, 222, 160); g.closePath(); g.fill();
      g.strokeStyle = '#e8d29a'; g.lineWidth = 4; g.beginPath(); g.moveTo(138, 92); g.quadraticCurveTo(162, 104, 186, 106); g.stroke();
      g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(146 + i * 10, 98 + i * 2, 3, 8);
    },
    rakan: function (g) {
      K.sky(g, '#f6c27a', '#fbe8b8'); K.sun(g, 250, 96, 14, 'rgba(255,180,100,1)');
      K.water(g, 104, 96, '#7fa6c0', '#3f6f8f');
      g.fillStyle = '#4a433b'; g.beginPath(); g.moveTo(0, 200); g.lineTo(0, 120); g.lineTo(60, 106); g.lineTo(130, 118); g.lineTo(200, 140); g.lineTo(240, 200); g.closePath(); g.fill();
      g.fillStyle = '#5a5249'; g.beginPath(); g.moveTo(20, 200); g.lineTo(40, 140); g.lineTo(110, 134); g.lineTo(170, 160); g.lineTo(190, 200); g.closePath(); g.fill();
      const fig = function (x, y, s) { g.fillStyle = '#8a7d66'; g.beginPath(); g.ellipse(x, y, 6 * s, 9 * s, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(x, y - 12 * s, 5 * s, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.stroke(); };
      [[52, 150, 1.1], [80, 146, 1], [108, 152, 1.2], [136, 166, 1], [64, 176, 0.9], [96, 180, 1], [126, 186, 0.9], [30, 168, 0.8]].forEach(function (p) { fig(p[0], p[1], p[2]); });
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(230 + i * 14, 150 + (i % 2) * 10, 10, 2, 0, 0, 6.283); g.fill(); }
    },
    shrine: function (g, o) {
      K.sky(g, '#7fb6e6', '#e4f1f6'); K.cloud(g, 60, 34, 1); K.cloud(g, 230, 26, 0.8);
      K.hills(g, 120, 30, '#7aa27a', 5);
      for (let i = 0; i < 9; i++) K.cedar(g, 14 + i * 38, 130 + (i % 2) * 4, 86 + (i % 3) * 14, i % 2 ? '#2c6238' : '#356f40');
      K.ground(g, 128, '#b9c49a');
      g.fillStyle = '#d9d2c0'; g.beginPath(); g.moveTo(130, 200); g.lineTo(190, 200); g.lineTo(172, 128); g.lineTo(148, 128); g.closePath(); g.fill();   // 参道
      // 拝殿
      g.fillStyle = '#efe6d2'; g.fillRect(118, 96, 84, 34); g.fillStyle = '#7a4a34'; for (let x = 122; x < 200; x += 13) g.fillRect(x, 96, 3, 34); g.fillStyle = '#4a3226'; g.fillRect(150, 106, 20, 24);
      K.roof(g, 160, 98, 104, o.kaya ? 40 : 30, o.kaya ? '#8a7450' : '#3f6b62', true);
      if (o.kaya) { g.fillStyle = '#6f5c3e'; g.fillRect(146, 56, 28, 5); }
      g.fillStyle = '#c9a54a'; g.fillRect(157, 70, 6, 3);
      K.torii(g, 160, 176, 70, 50, o.kaya ? '#8e8a82' : '#c8402c');
      if (o.moat) { K.water(g, 178, 22, '#6f9fb8', '#4f7f9a'); g.fillStyle = '#c8402c'; g.fillRect(120, 172, 80, 6); g.fillRect(124, 166, 3, 10); g.fillRect(193, 166, 3, 10); g.fillStyle = '#d9d2c0'; g.fillRect(138, 178, 44, 22); }
      if (o.sakura) { K.sakura(g, 40, 176, 22); K.sakura(g, 284, 172, 24); K.sakura(g, 92, 150, 13); K.sakura(g, 232, 150, 14); K.petals(g, 26, 9); }
      if (o.rabbit) { g.fillStyle = '#fff'; [[262, 170], [276, 176], [248, 178]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 7, 5, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(p[0] + 5, p[1] - 8, 1.8, 5, 0.2, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(p[0] + 2, p[1] - 8, 1.8, 5, -0.2, 0, 6.283); g.fill(); g.fillStyle = '#c8402c'; g.fillRect(p[0] + 5, p[1] - 2, 1.6, 1.6); g.fillStyle = '#fff'; }); }
      if (o.sword) { g.strokeStyle = '#d8dde2'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 186); g.quadraticCurveTo(70, 160, 96, 150); g.stroke(); g.strokeStyle = '#3a2a22'; g.lineWidth = 5; g.beginPath(); g.moveTo(30, 194); g.lineTo(42, 184); g.stroke(); g.fillStyle = '#c9a54a'; g.fillRect(39, 181, 6, 6); }
    },
    mausoleum: function (g) {
      K.sky(g, '#9cc3e0', '#e9f2ee'); K.ground(g, 150, '#8fa878');
      for (let i = 0; i < 12; i++) K.cedar(g, 8 + i * 28, 150, 150 + (i % 3) * 18, i % 2 ? '#24583a' : '#2f6842');
      g.fillStyle = 'rgba(255,255,230,0.18)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(170, 0); g.lineTo(230, 200); g.lineTo(90, 200); g.closePath(); g.fill();   // 木もれ日
      g.fillStyle = '#cfc7b4'; g.fillRect(0, 168, 320, 32); g.fillStyle = '#bdb5a2'; g.fillRect(130, 150, 60, 50);
      for (let i = 0; i < 5; i++) { const x = 36 + i * 62, w = i === 2 ? 46 : 36, y = i === 2 ? 150 : 156; g.fillStyle = '#e9e2d0'; g.fillRect(x - w / 2 + 4, y - 22, w - 8, 22); g.fillStyle = '#5a4634'; g.fillRect(x - 4, y - 16, 8, 16); K.roof(g, x, y - 22, w, i === 2 ? 22 : 17, '#4f5a56', true); }
      g.fillStyle = '#8e8a82'; for (let i = 0; i < 6; i++) { g.fillRect(20 + i * 56, 176, 5, 16); g.fillRect(17 + i * 56, 172, 11, 5); }
    },
    onsen: function (g, o) {
      const river = o.style === 'river';
      if (river) {
        K.sky(g, '#2c3a66', '#e79a6a'); K.hills(g, 90, 46, '#3d4a5c', 3);
        // 両岸の木造旅館
        const inn = function (x, w, hh, base) { g.fillStyle = '#4a3528'; g.fillRect(x, base - hh, w, hh); for (let f = 0; f < Math.floor(hh / 20); f++) { g.fillStyle = '#ffd98a'; for (let xx = x + 5; xx < x + w - 6; xx += 11) g.fillRect(xx, base - hh + 6 + f * 20, 7, 10); g.fillStyle = '#2e2018'; g.fillRect(x - 2, base - hh + 18 + f * 20, w + 4, 2.5); } K.roof(g, x + w / 2, base - hh, w + 6, 14, '#26303a', true); };
        inn(4, 62, 82, 140); inn(70, 50, 62, 140); inn(204, 52, 68, 140); inn(258, 60, 86, 140);
        K.water(g, 140, 60, '#35507a', '#1f2f52');
        g.fillStyle = 'rgba(255,217,138,0.35)'; for (let i = 0; i < 9; i++) g.fillRect(18 + i * 34, 146, 6, 40);
        g.fillStyle = '#c8402c'; g.fillRect(110, 136, 100, 6); g.strokeStyle = '#c8402c'; g.lineWidth = 2; g.beginPath(); g.moveTo(110, 136); g.quadraticCurveTo(160, 120, 210, 136); g.stroke();
        [[120, 132], [200, 132], [66, 138], [254, 138]].forEach(function (p) { g.fillStyle = '#2a2a2a'; g.fillRect(p[0] - 1, p[1] - 18, 2, 18); K.sun(g, p[0], p[1] - 20, 5, 'rgba(255,225,150,0.95)'); });
        g.fillStyle = '#fff'; const r = rng(4); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.7; g.beginPath(); g.arc(r() * 320, r() * 200, 1.3, 0, 6.283); g.fill(); } g.globalAlpha = 1;
        K.steam(g, 160, 170, 1);
      } else {
        K.sky(g, '#86bbe8', '#f1ecd8'); K.cloud(g, 250, 30, 0.9); K.hills(g, 110, 34, '#7ea27c', 8);
        if (o.cherry) for (let i = 0; i < 6; i++) { K.tree(g, 20 + i * 56, 118, 11, '#4f8a3c'); g.fillStyle = '#d8322b'; g.beginPath(); g.arc(18 + i * 56, 106, 2, 0, 6.283); g.arc(26 + i * 56, 102, 2, 0, 6.283); g.fill(); }
        K.ground(g, 118, '#c9c4b2');
        const inn = function (x, w, hh, col) { g.fillStyle = col; g.fillRect(x, 150 - hh, w, hh); g.fillStyle = '#5a4634'; for (let f = 0; f < Math.floor(hh / 18); f++) for (let xx = x + 5; xx < x + w - 7; xx += 12) g.fillRect(xx, 150 - hh + 6 + f * 18, 8, 9); K.roof(g, x + w / 2, 150 - hh, w + 8, 16, '#4a4f58', true); };
        if (o.grape) { g.fillStyle = '#6fa04e'; g.beginPath(); g.moveTo(0, 118); g.quadraticCurveTo(90, 40, 200, 118); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(30 + i * 8, 112 - i * 9); g.quadraticCurveTo(96, 96 - i * 11, 170 - i * 8, 112 - i * 9); g.stroke(); } }
        const v = o.v | 0;
        if (v === 1) { inn(8, 120, 40, '#7a5a40'); inn(140, 70, 66, '#8a6848'); inn(220, 96, 44, '#7a5a40'); }
        else if (v === 2) { inn(10, 64, 78, '#e9e6de'); inn(84, 70, 52, '#d9d2c2'); inn(164, 60, 86, '#e9e6de'); inn(232, 80, 58, '#d9d2c2'); }
        else if (v === 3) { inn(20, 96, 46, '#efe6d2'); inn(128, 64, 58, '#c9a888'); inn(204, 104, 48, '#efe6d2'); }
        else { inn(16, 78, 54, '#efe6d2'); inn(110, 96, 72, '#e6d8be'); inn(226, 80, 50, '#efe6d2'); }
        g.fillStyle = '#b9b2a0'; g.fillRect(0, 150, 320, 50);
        // 足湯
        g.fillStyle = '#8a6a4a'; K.rr(g, 96, 160, 128, 30, 6); g.fill(); g.fillStyle = '#7fc0d0'; K.rr(g, 102, 165, 116, 20, 4); g.fill();
        K.steam(g, 130, 162, 1); K.steam(g, 190, 162, 0.9); K.steam(g, 60, 96, 0.8); K.steam(g, 262, 100, 0.8);
        K.person(g, 114, 168, 22, '#c8402c'); K.person(g, 206, 168, 22, '#2f6fc0');
        if (o.grape) { g.fillStyle = '#6b3a86'; [[30, 172], [44, 180], [270, 176], [286, 184]].forEach(function (p) { for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(p[0] + (k % 3) * 5 - 5, p[1] + Math.floor(k / 3) * 5 + (k === 5 ? 3 : 0), 3.2, 0, 6.283); g.fill(); } }); g.fillStyle = '#4f8a3c'; [[30, 166], [270, 170]].forEach(function (p) { g.beginPath(); g.ellipse(p[0] + 6, p[1], 8, 4, -0.4, 0, 6.283); g.fill(); }); }
        if (o.cherry) { [[34, 180], [282, 182]].forEach(function (c) { g.strokeStyle = '#7a9a3c'; g.lineWidth = 2; g.beginPath(); g.moveTo(c[0], c[1] - 22); g.lineTo(c[0] - 7, c[1] - 6); g.moveTo(c[0], c[1] - 22); g.lineTo(c[0] + 8, c[1] - 3); g.stroke(); g.fillStyle = '#d8232b'; g.beginPath(); g.arc(c[0] - 7, c[1], 7, 0, 6.283); g.arc(c[0] + 8, c[1] + 3, 7, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(c[0] - 9, c[1] - 2, 1.8, 0, 6.283); g.arc(c[0] + 6, c[1] + 1, 1.8, 0, 6.283); g.fill(); }); }
        if (o.koma) { g.fillStyle = '#e8c27a'; g.beginPath(); g.moveTo(262, 196); g.lineTo(300, 196); g.lineTo(296, 160); g.lineTo(281, 150); g.lineTo(266, 160); g.closePath(); g.fill(); g.fillStyle = '#222'; g.font = '900 17px sans-serif'; g.textAlign = 'center'; g.fillText('王', 281, 178); g.fillText('将', 281, 194); }
        if (o.crane) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(276, 170, 13, 8, -0.2, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(284, 166); g.quadraticCurveTo(292, 150, 288, 140); g.stroke(); g.fillStyle = '#c8402c'; g.beginPath(); g.arc(288, 139, 3, 0, 6.283); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(272, 176); g.lineTo(270, 196); g.moveTo(280, 176); g.lineTo(282, 196); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.moveTo(264, 168); g.lineTo(254, 174); g.lineTo(266, 174); g.fill(); }
        if (o.fireflies) { g.fillStyle = 'rgba(20,30,60,0.42)'; g.fillRect(0, 0, 320, 200); const r = rng(12); for (let i = 0; i < 22; i++) K.sun(g, r() * 320, 60 + r() * 130, 2.2, 'rgba(210,255,120,0.95)'); }
      }
    },
    temple: function (g, o) {
      K.sky(g, '#8cbfe8', '#eaf3ee'); K.cloud(g, 70, 30, 0.9);
      K.hills(g, 120, 40, '#6f9a70', 15);
      for (let i = 0; i < 10; i++) K.cedar(g, 6 + i * 35, 140 + (i % 2) * 6, 110 + (i % 3) * 16, i % 2 ? '#2a5e38' : '#356f42');
      K.ground(g, 140, '#a9b88a');
      // 石段
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#cfc8b6' : '#bdb6a4'; g.fillRect(132 - i * 4, 136 + i * 8, 56 + i * 8, 8); }
      // 本堂
      const wall = o.red ? '#b8402c' : '#e9dfc8';
      g.fillStyle = wall; g.fillRect(112, 88, 96, 48); g.fillStyle = '#5a3e2c'; for (let x = 116; x < 206; x += 15) g.fillRect(x, 88, 3.5, 48); g.fillStyle = '#3a2a20'; g.fillRect(146, 104, 28, 32);
      K.roof(g, 160, 92, 124, o.kaya ? 46 : 38, o.kaya ? '#8a7450' : (o.red ? '#3a4650' : '#4a5a54'), true);
      g.fillStyle = '#c9a54a'; g.beginPath(); g.arc(160, o.kaya ? 44 : 52, 3.5, 0, 6.283); g.fill();
      // 石灯籠
      [[98, 176], [222, 176]].forEach(function (p) { g.fillStyle = '#9a968c'; g.fillRect(p[0] - 3, p[1] - 22, 6, 22); g.fillRect(p[0] - 8, p[1] - 30, 16, 8); g.beginPath(); g.moveTo(p[0] - 11, p[1] - 30); g.lineTo(p[0], p[1] - 38); g.lineTo(p[0] + 11, p[1] - 30); g.fill(); g.fillStyle = '#ffe2a0'; g.fillRect(p[0] - 3, p[1] - 28, 6, 5); });
      if (o.red) { g.fillStyle = '#c8402c'; for (let i = 0; i < 5; i++) { g.fillRect(40 + i * 12, 170, 2, 24); g.fillRect(40 + i * 12, 170, 8, 9); } }
    },
    pagoda: function (g) {
      K.sky(g, '#86bce8', '#f0f0dc'); K.cloud(g, 236, 34, 1); K.hills(g, 118, 36, '#6f9a6c', 21);
      for (let i = 0; i < 7; i++) K.cedar(g, 190 + i * 22, 136, 86 + (i % 3) * 14, i % 2 ? '#2a5e38' : '#356f42');
      K.ground(g, 132, '#9cbf78'); K.water(g, 156, 44, '#7fb0c8', '#5f90aa');
      // 三重塔
      const x = 110;
      g.fillStyle = '#7a5a40'; g.fillRect(x - 1.5, 18, 3, 24);
      for (let i = 0; i < 3; i++) { const y = 62 + i * 30, w = 44 + i * 10; g.fillStyle = '#a04a32'; g.fillRect(x - w * 0.3, y, w * 0.6, 22); g.fillStyle = '#efe6d2'; g.fillRect(x - w * 0.3 + 4, y + 5, w * 0.6 - 8, 10); K.roof(g, x, y + 2, w + 14, 15, '#4a5650', true); }
      g.fillStyle = '#9a968c'; g.fillRect(x - 28, 146, 56, 8);
      g.fillStyle = 'rgba(160,74,50,0.3)'; g.fillRect(x - 12, 158, 24, 34);
      // 舞楽殿（茅葺き）
      g.fillStyle = '#7a5a40'; for (let xx = 34; xx <= 70; xx += 12) g.fillRect(xx - 46, 128, 3, 20); g.fillStyle = '#efe6d2'; g.fillRect(-12, 144, 40, 6);
      K.sakura(g, 46, 150, 16); K.sakura(g, 176, 148, 15);
    },
    house: function (g, o) {
      K.sky(g, '#8fc1ea', '#f3efdc'); K.cloud(g, 60, 30, 0.9); K.cloud(g, 250, 40, 0.7); K.hills(g, 116, 30, '#7ca47a', 31); K.ground(g, 130, '#a7c486');
      if (o.kind === 'hirosuke') {
        // 茅葺きの生家と、赤おに・青おに
        g.fillStyle = '#efe6d2'; g.fillRect(40, 104, 130, 44); g.fillStyle = '#5a4634'; g.fillRect(52, 118, 22, 30); g.fillRect(96, 116, 26, 16); g.fillRect(134, 116, 22, 16);
        K.roof(g, 105, 108, 154, 52, '#8a7450'); g.fillStyle = '#6f5c3e'; g.fillRect(84, 54, 42, 6);
        const oni = function (x, c) { g.fillStyle = c; g.beginPath(); g.arc(x, 150, 15, 0, 6.283); g.fill(); g.fillRect(x - 12, 160, 24, 30); g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(x - 8, 138); g.lineTo(x - 5, 126); g.lineTo(x - 2, 138); g.fill(); g.beginPath(); g.moveTo(x + 2, 138); g.lineTo(x + 5, 126); g.lineTo(x + 8, 138); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, 148, 3.2, 0, 6.283); g.arc(x + 5, 148, 3.2, 0, 6.283); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x - 5, 149, 1.5, 0, 6.283); g.arc(x + 5, 149, 1.5, 0, 6.283); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, 154, 5, 0.2, 2.9); g.stroke(); g.fillStyle = '#e8b02a'; g.fillRect(x - 12, 176, 24, 8); };
        oni(222, '#d8483a'); oni(270, '#3f7fd0');
      } else if (o.kind === 'mokichi') {
        g.fillStyle = '#e9e6de'; g.fillRect(60, 96, 170, 52); g.fillStyle = '#6a7a84'; g.fillRect(60, 90, 170, 8); g.fillStyle = '#44566a'; for (let x = 72; x < 220; x += 26) g.fillRect(x, 108, 16, 28); g.fillStyle = '#5a4634'; g.fillRect(134, 116, 22, 32);
        // 松と歌碑
        g.fillStyle = '#5a4030'; g.fillRect(262, 96, 6, 54); g.fillStyle = '#2f6842'; [[265, 88, 26, 9], [252, 104, 20, 7], [280, 110, 20, 7]].forEach(function (c) { g.beginPath(); g.ellipse(c[0], c[1], c[2], c[3], 0, 0, 6.283); g.fill(); });
        g.fillStyle = '#8e8a82'; K.rr(g, 14, 128, 34, 50, 6); g.fill(); g.fillStyle = '#3a3a3a'; for (let i = 0; i < 3; i++) g.fillRect(22 + i * 8, 136, 2.5, 32);
        K.hills(g, 62, 26, 'rgba(255,255,255,0)', 2);
      } else {
        // 蔵造りの商家と紅花
        g.fillStyle = '#f2efe6'; g.fillRect(70, 86, 150, 64); g.fillStyle = '#2f2a28'; g.fillRect(70, 126, 150, 24); g.fillStyle = '#3a3230'; g.fillRect(96, 100, 20, 22); g.fillRect(174, 100, 20, 22); g.fillStyle = '#5a4634'; g.fillRect(132, 112, 26, 38);
        K.gable(g, 145, 88, 160, 34, '#2e2a28');
        const r = rng(7); for (let i = 0; i < 46; i++) { const x = r() * 320, y = 160 + r() * 36; g.strokeStyle = '#4f8a3c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y); g.stroke(); g.fillStyle = r() < 0.7 ? '#f2a51c' : '#e2501c'; g.beginPath(); g.arc(x, y, 3.2, 0, 6.283); g.fill(); }
      }
    },
    sakurahill: function (g) {
      K.sky(g, '#86bce8', '#f6e9ee'); K.cloud(g, 250, 30, 0.9); K.hills(g, 110, 30, '#8fb088', 41);
      g.fillStyle = '#f2b6cc'; g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(160, 40, 320, 150); g.lineTo(320, 200); g.lineTo(0, 200); g.fill();
      const r = rng(3); for (let i = 0; i < 46; i++) { const x = r() * 320, t = Math.abs(x - 160) / 160, y = 62 + t * t * 86 + r() * 60; g.fillStyle = ['#fbd3e0', '#f6bfd2', '#fde6ee', '#f0a8c2'][i % 4]; g.beginPath(); g.arc(x, y, 9 + r() * 9, 0, 6.283); g.fill(); }
      g.fillStyle = '#d9d2c0'; g.beginPath(); g.moveTo(136, 200); g.lineTo(184, 200); g.lineTo(170, 120); g.lineTo(150, 120); g.fill();
      K.torii(g, 160, 168, 92, 72, '#a8a49a');
      K.petals(g, 40, 6);
    },
    sky: function (g) {
      K.sky(g, '#4f9ee0', '#dff0f4'); K.cloud(g, 60, 44, 1.1); K.cloud(g, 250, 26, 0.8);
      K.hills(g, 126, 30, '#8fb09a', 51);
      K.water(g, 128, 22, '#8fc0d8', '#6fa3be'); K.ground(g, 148, '#b8cf8a');
      // ぶどう畑の斜面
      g.fillStyle = '#5f9a44'; g.beginPath(); g.moveTo(0, 96); g.lineTo(150, 170); g.lineTo(0, 200); g.fill(); g.fillStyle = '#6fae4e'; g.beginPath(); g.moveTo(0, 200); g.lineTo(150, 170); g.lineTo(320, 200); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 108 + i * 10); g.lineTo(18 + i * 15, 118 + i * 8.4); g.stroke(); }
      g.fillStyle = '#6b3a86'; const r = rng(9); for (let i = 0; i < 20; i++) { const x = 20 + r() * 280, y = 178 + r() * 18; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + (k % 3) * 3 - 3, y + Math.floor(k / 3) * 3, 2, 0, 6.283); g.fill(); } }
      const para = function (x, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 22 * s, y); g.quadraticCurveTo(x, y - 20 * s, x + 22 * s, y); g.quadraticCurveTo(x, y - 8 * s, x - 22 * s, y); g.fill(); g.strokeStyle = 'rgba(40,40,40,0.6)'; g.lineWidth = 0.8; [-18, -6, 6, 18].forEach(function (d) { g.beginPath(); g.moveTo(x + d * s, y - 2 * s); g.lineTo(x, y + 22 * s); g.stroke(); }); g.fillStyle = '#30343a'; g.fillRect(x - 2 * s, y + 20 * s, 4 * s, 7 * s); };
      para(200, 70, 1.2, '#d8322b'); para(118, 46, 0.8, '#f2c230'); para(270, 96, 0.7, '#2f7fd0');
    },
    castle: function (g, o) {
      K.sky(g, '#7fb6e6', '#eef3e6'); K.cloud(g, 64, 30, 1); K.hills(g, 110, 44, '#8aa7b4', 61, '#f4f8fb');
      if (o.type === 'tenshu') {
        K.ground(g, 150, '#9cbf78'); K.stone(g, 96, 124, 128, 40, '#b0a894');
        const lvl = [[104, 98, 28], [84, 74, 26], [60, 52, 24]];
        lvl.forEach(function (l, i) { g.fillStyle = '#f4f1ea'; g.fillRect(160 - l[0] / 2, l[1], l[0], l[2]); g.fillStyle = '#3a3a3a'; for (let x = 160 - l[0] / 2 + 8; x < 160 + l[0] / 2 - 8; x += 14) g.fillRect(x, l[1] + 9, 5, 8); K.roof(g, 160, l[1] + 3, l[0] + 22, 15, '#4a5560', true); });
        K.gable(g, 160, 54, 52, 20, '#4a5560'); g.fillStyle = '#c9a54a'; g.fillRect(146, 32, 4, 5); g.fillRect(170, 32, 4, 5);
      } else if (o.type === 'gate') {
        K.water(g, 150, 50, '#7aa9c2', '#567f9a'); K.stone(g, 0, 118, 320, 34, '#b0a894');
        g.fillStyle = '#f4f1ea'; g.fillRect(96, 78, 128, 42); g.fillStyle = '#3a3230'; g.fillRect(96, 104, 128, 16); g.fillStyle = '#5a4634'; g.fillRect(140, 108, 40, 44); g.fillStyle = '#3a3a3a'; for (let x = 106; x < 216; x += 18) g.fillRect(x, 88, 8, 9);
        K.roof(g, 160, 80, 154, 26, '#4a5560', true);
        g.fillStyle = '#8a6a4a'; g.fillRect(132, 148, 56, 8); for (let x = 134; x < 188; x += 9) g.fillRect(x, 140, 2.5, 9); g.fillRect(132, 140, 56, 2.5);
        g.fillStyle = '#f4f1ea'; g.fillRect(0, 100, 96, 18); g.fillRect(224, 100, 96, 18); g.fillStyle = '#4a5560'; g.fillRect(0, 96, 96, 5); g.fillRect(224, 96, 96, 5);
      } else {
        K.ground(g, 120, '#9cbf78'); K.stone(g, 0, 122, 320, 34, '#b0a894'); K.water(g, 156, 44, '#7aa9c2', '#567f9a');
        g.fillStyle = '#c8402c'; g.fillRect(124, 150, 72, 6); g.strokeStyle = '#c8402c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(124, 150); g.quadraticCurveTo(160, 136, 196, 150); g.stroke();
        g.fillStyle = '#efe6d2'; g.fillRect(138, 92, 44, 28); K.roof(g, 160, 94, 62, 20, '#4a5a54', true); K.torii(g, 160, 122, 30, 22, '#c8402c');
      }
      if (o.sakura) { [[30, 150, 22], [70, 142, 17], [252, 142, 18], [294, 150, 23]].forEach(function (p) { K.sakura(g, p[0], p[1] - (o.type === 'tenshu' ? -6 : 26), p[2]); }); K.petals(g, 34, 13); }
    },
    posttown: function (g) {
      K.sky(g, '#8cc0e8', '#f1efda'); K.cloud(g, 240, 30, 0.9); K.hills(g, 112, 50, '#6f9a6c', 71); K.ground(g, 128, '#a9c486');
      const kaya = function (x, w) { g.fillStyle = '#efe6d2'; g.fillRect(x - w / 2 + 6, 104, w - 12, 30); g.fillStyle = '#5a4634'; g.fillRect(x - 8, 114, 16, 20); g.fillRect(x - w / 2 + 12, 112, 12, 10); K.roof(g, x, 108, w, 44, '#8a7450'); g.fillStyle = '#6f5c3e'; g.fillRect(x - w * 0.14, 62, w * 0.28, 5); };
      kaya(64, 104); kaya(250, 112);
      K.water(g, 150, 50, '#86b6cc', '#6496b0');
      // 石のアーチ橋
      g.fillStyle = '#a8a294'; g.beginPath(); g.moveTo(92, 150); g.lineTo(228, 150); g.lineTo(228, 176); g.quadraticCurveTo(160, 96, 92, 176); g.closePath(); g.fill();
      g.fillStyle = '#8e887a'; g.fillRect(88, 140, 144, 8); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + i * 0.095); g.beginPath(); g.moveTo(160 - Math.cos(a) * 62, 176 - Math.sin(a) * 34); g.lineTo(160 - Math.cos(a) * 70, 176 - Math.sin(a) * 40); g.stroke(); }
      K.person(g, 150, 140, 16, '#3a4a6a'); g.fillStyle = '#e8d28a'; g.beginPath(); g.moveTo(141, 126); g.lineTo(159, 126); g.lineTo(150, 120); g.fill();
    },
    juhyo: function (g) {
      K.sky(g, '#3f86d6', '#cfe6f6'); K.sun(g, 262, 40, 12);
      K.hills(g, 104, 30, '#dfeaf2', 81); g.fillStyle = '#f6fafd'; g.beginPath(); g.moveTo(0, 130); g.quadraticCurveTo(160, 90, 320, 136); g.lineTo(320, 200); g.lineTo(0, 200); g.fill();
      const monster = function (x, y, s) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - 16 * s, y); g.quadraticCurveTo(x - 20 * s, y - 26 * s, x - 9 * s, y - 34 * s); g.quadraticCurveTo(x - 12 * s, y - 50 * s, x, y - 58 * s); g.quadraticCurveTo(x + 11 * s, y - 48 * s, x + 8 * s, y - 34 * s); g.quadraticCurveTo(x + 21 * s, y - 24 * s, x + 16 * s, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(150,190,225,0.55)'; g.beginPath(); g.moveTo(x + 2 * s, y); g.quadraticCurveTo(x + 12 * s, y - 24 * s, x + 3 * s, y - 52 * s); g.quadraticCurveTo(x + 11 * s, y - 46 * s, x + 8 * s, y - 34 * s); g.quadraticCurveTo(x + 21 * s, y - 24 * s, x + 16 * s, y); g.fill(); };
      [[40, 150, 0.7], [96, 142, 0.6], [150, 150, 0.8], [210, 140, 0.6], [270, 152, 0.75], [62, 196, 1.3], [158, 198, 1.5], [258, 196, 1.25]].forEach(function (m) { monster(m[0], m[1], m[2]); });
      // ロープウェイ
      g.strokeStyle = '#444'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 40); g.lineTo(320, 86); g.stroke();
      g.fillStyle = '#d8322b'; K.rr(g, 120, 62, 30, 20, 4); g.fill(); g.fillStyle = '#cfe6f6'; g.fillRect(124, 66, 22, 8); g.strokeStyle = '#444'; g.beginPath(); g.moveTo(135, 58); g.lineTo(135, 62); g.stroke();
    },
    western: function (g) {
      K.sky(g, '#7fb6e6', '#eef0e2'); K.cloud(g, 60, 30, 0.9); K.cloud(g, 262, 44, 0.7); K.ground(g, 156, '#b8b2a2');
      g.fillStyle = '#d9d2c2'; g.fillRect(20, 84, 280, 74); g.fillStyle = '#b8a890'; g.fillRect(20, 114, 280, 4); g.fillRect(20, 84, 280, 5);
      g.fillStyle = '#4a5a6a'; g.fillRect(14, 76, 292, 10);
      for (let x = 30; x < 296; x += 22) { if (x > 136 && x < 180) continue; g.fillStyle = '#44566a'; K.rr(g, x, 92, 11, 18, 5); g.fill(); g.fillRect(x, 124, 11, 22); }
      // 中央の時計塔
      g.fillStyle = '#d9d2c2'; g.fillRect(132, 62, 56, 96); g.fillStyle = '#c8bca4'; g.fillRect(140, 30, 40, 34); g.fillStyle = '#4a5a6a'; g.beginPath(); g.moveTo(136, 30); g.lineTo(160, 6); g.lineTo(184, 30); g.fill(); g.fillRect(158.5, 0, 3, 8);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 46, 11, 0, 6.283); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(160, 46); g.lineTo(160, 38); g.moveTo(160, 46); g.lineTo(166, 49); g.stroke();
      g.fillStyle = '#5a4634'; K.rr(g, 148, 122, 24, 36, 10); g.fill(); g.fillStyle = '#c8bca4'; g.fillRect(136, 110, 48, 5);
      K.tree(g, 30, 176, 12, '#4f8a3c'); K.tree(g, 292, 176, 12, '#4f8a3c');
      g.fillStyle = '#9a948a'; g.fillRect(0, 176, 320, 24); g.fillStyle = '#c8402c'; g.fillRect(120, 176, 80, 24);
    },
    imoni: function (g) {
      K.sky(g, '#7fb6e6', '#f2ecd6'); K.cloud(g, 250, 28, 0.9); K.hills(g, 100, 40, '#b9803a', 91); K.hills(g, 112, 22, '#d09a3a', 92);
      K.water(g, 110, 26, '#86b6cc', '#6496b0'); K.ground(g, 132, '#cbbf9c');
      // 大鍋
      g.fillStyle = '#8e8a82'; g.fillRect(96, 168, 128, 14); g.fillStyle = '#2c2f33'; g.beginPath(); g.moveTo(84, 124); g.lineTo(236, 124); g.quadraticCurveTo(232, 168, 204, 170); g.lineTo(116, 170); g.quadraticCurveTo(88, 168, 84, 124); g.fill();
      g.fillStyle = '#7a4a22'; g.beginPath(); g.ellipse(160, 124, 76, 12, 0, 0, 6.283); g.fill(); g.fillStyle = '#e8dcc0'; const r = rng(5); for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(100 + r() * 120, 120 + r() * 8, 4.5, 0, 6.283); g.fill(); } g.fillStyle = '#6fae4e'; for (let i = 0; i < 9; i++) g.fillRect(100 + r() * 118, 120 + r() * 7, 9, 2.5);
      K.steam(g, 130, 112, 1.5); K.steam(g, 190, 114, 1.4);
      // 重機（バックホー）
      g.fillStyle = '#f2b21c'; K.rr(g, 250, 132, 46, 24, 4); g.fill(); g.fillStyle = '#333'; K.rr(g, 244, 156, 58, 12, 6); g.fill(); g.fillStyle = '#cfe6f6'; g.fillRect(276, 136, 16, 12);
      g.strokeStyle = '#f2b21c'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(256, 136); g.lineTo(232, 84); g.lineTo(204, 108); g.stroke(); g.fillStyle = '#8e8a82'; g.beginPath(); g.moveTo(196, 104); g.lineTo(212, 104); g.lineTo(208, 120); g.lineTo(198, 120); g.fill();
      for (let i = 0; i < 7; i++) K.person(g, 16 + i * 11, 190 - (i % 2) * 5, 20, ['#c8402c', '#2f6fc0', '#2f8a4a', '#e8872a'][i % 4]);
      g.fillStyle = '#2f6fc0'; g.fillRect(20, 142, 44, 4); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(16, 142); g.lineTo(42, 126); g.lineTo(68, 142); g.fill();
    },
    cliff: function (g) {
      K.sky(g, '#86bce8', '#f0f0dc'); K.cloud(g, 250, 30, 0.9); K.hills(g, 150, 50, '#7ca47a', 101);
      // 岩山
      g.fillStyle = '#9a968a'; g.beginPath(); g.moveTo(40, 200); g.lineTo(60, 110); g.lineTo(96, 96); g.lineTo(112, 54); g.lineTo(150, 44); g.lineTo(172, 70); g.lineTo(206, 62); g.lineTo(236, 104); g.lineTo(270, 120); g.lineTo(290, 200); g.fill();
      g.fillStyle = '#868276'; g.beginPath(); g.moveTo(112, 54); g.lineTo(128, 120); g.lineTo(96, 96); g.fill(); g.beginPath(); g.moveTo(172, 70); g.lineTo(190, 140); g.lineTo(206, 62); g.fill(); g.beginPath(); g.moveTo(236, 104); g.lineTo(226, 170); g.lineTo(270, 120); g.fill();
      [[70, 150, 60], [96, 176, 54], [250, 170, 60], [210, 190, 46], [150, 186, 50], [40, 190, 50], [286, 196, 54]].forEach(function (c, i) { K.cedar(g, c[0], c[1], c[2], i % 2 ? '#2a5e38' : '#356f42'); });
      // 納経堂（赤い小堂）と開山堂
      g.fillStyle = '#b8402c'; g.fillRect(122, 34, 18, 14); K.roof(g, 131, 36, 26, 10, '#3a4650', true);
      g.fillStyle = '#efe6d2'; g.fillRect(150, 30, 24, 16); K.roof(g, 162, 32, 34, 12, '#4a5a54', true);
      // 五大堂（張り出した舞台）
      g.fillStyle = '#7a5a40'; g.fillRect(196, 48, 30, 14); K.roof(g, 211, 50, 40, 11, '#4a5a54', true); g.strokeStyle = '#7a5a40'; g.lineWidth = 2; for (let x = 198; x <= 226; x += 7) { g.beginPath(); g.moveTo(x, 62); g.lineTo(x, 80); g.stroke(); }
      // 石段
      g.strokeStyle = '#d9d2c0'; g.lineWidth = 4; g.beginPath(); g.moveTo(170, 200); g.lineTo(150, 160); g.lineTo(176, 130); g.lineTo(150, 100); g.lineTo(160, 76); g.stroke();
    },
    shogi: function (g) {
      K.sky(g, '#86bce8', '#f6e9ee'); K.hills(g, 104, 30, '#8fb088', 111);
      [[20, 118, 20], [70, 110, 22], [124, 104, 20], [196, 104, 20], [250, 110, 22], [300, 118, 20]].forEach(function (p) { K.sakura(g, p[0], p[1], p[2]); });
      K.ground(g, 112, '#a9c486');
      // 将棋盤（遠近）
      g.fillStyle = '#e8c88a'; g.beginPath(); g.moveTo(96, 120); g.lineTo(224, 120); g.lineTo(292, 196); g.lineTo(28, 196); g.fill();
      g.strokeStyle = '#7a5a34'; g.lineWidth = 1; for (let i = 0; i <= 6; i++) { const t = i / 6; g.beginPath(); g.moveTo(96 + t * 128, 120); g.lineTo(28 + t * 264, 196); g.stroke(); const y = 120 + t * t * 76 * 0.35 + t * 76 * 0.65, xl = 96 - (y - 120) / 76 * 68, xr = 224 + (y - 120) / 76 * 68; g.beginPath(); g.moveTo(xl, y); g.lineTo(xr, y); g.stroke(); }
      const koma = function (x, y, s, ch) { g.fillStyle = '#f0d49a'; g.beginPath(); g.moveTo(x - 9 * s, y); g.lineTo(x + 9 * s, y); g.lineTo(x + 7 * s, y - 17 * s); g.lineTo(x, y - 22 * s); g.lineTo(x - 7 * s, y - 17 * s); g.closePath(); g.fill(); g.fillStyle = '#222'; g.font = '900 ' + Math.round(11 * s) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(ch, x, y - 5 * s); };
      const samurai = function (x, y, s, c) { K.person(g, x, y, 26 * s, c); g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(x - 8 * s, y - 24 * s); g.lineTo(x, y - 34 * s); g.lineTo(x + 8 * s, y - 24 * s); g.fill(); g.fillStyle = '#c9a54a'; g.fillRect(x - 1 * s, y - 36 * s, 2 * s, 5 * s); };
      samurai(120, 150, 0.7, '#c8402c'); samurai(160, 148, 0.7, '#c8402c'); samurai(200, 150, 0.7, '#c8402c');
      samurai(86, 190, 1.05, '#2f5fa8'); samurai(160, 192, 1.1, '#2f5fa8'); samurai(236, 190, 1.05, '#2f5fa8');
      koma(128, 174, 0.9, '歩'); koma(196, 172, 0.9, '金'); koma(160, 136, 0.6, '王');
      K.petals(g, 38, 17);
    },
    tree: function (g) {
      K.sky(g, '#86bce8', '#eef3e0'); K.cloud(g, 40, 26, 0.8); K.cloud(g, 270, 34, 0.9); K.ground(g, 160, '#c9c0a4');
      g.fillStyle = '#efe9da'; g.fillRect(0, 118, 96, 44); g.fillStyle = '#7a8a94'; g.fillRect(0, 112, 96, 7); g.fillStyle = '#44566a'; for (let x = 6; x < 90; x += 15) { g.fillRect(x, 126, 9, 9); g.fillRect(x, 142, 9, 9); }
      // 幹
      g.fillStyle = '#5a4030'; g.beginPath(); g.moveTo(130, 176); g.quadraticCurveTo(148, 150, 142, 96); g.lineTo(184, 96); g.quadraticCurveTo(178, 150, 204, 176); g.fill();
      g.fillStyle = '#4a3226'; g.beginPath(); g.moveTo(160, 176); g.quadraticCurveTo(166, 140, 160, 100); g.lineTo(170, 100); g.quadraticCurveTo(176, 140, 190, 176); g.fill();
      g.strokeStyle = '#5a4030'; g.lineWidth = 9; g.lineCap = 'round'; [[150, 100, 96, 66], [172, 100, 232, 62], [160, 98, 162, 44]].forEach(function (b) { g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.stroke(); });
      const r = rng(11); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1; const x = 164 + Math.cos(a) * d * 116, y = 62 + Math.sin(a) * d * 52; g.fillStyle = ['#4f8a3c', '#5f9a44', '#3f7a34', '#6fae4e'][i % 4]; g.beginPath(); g.arc(x, y, 14 + r() * 10, 0, 6.283); g.fill(); }
      // しめ縄と子ども
      g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; g.beginPath(); g.moveTo(140, 132); g.quadraticCurveTo(162, 142, 186, 132); g.stroke(); g.fillStyle = '#fff'; [150, 162, 174].forEach(function (x) { g.fillRect(x, 136, 3, 8); });
      K.person(g, 232, 182, 18, '#d8322b'); K.person(g, 250, 184, 16, '#2f6fc0'); K.person(g, 100, 184, 17, '#f2c230');
    },
    cherry: function (g) {
      K.sky(g, '#8cc4ee', '#eef6e0'); K.hills(g, 150, 30, '#8fb88a', 121); K.ground(g, 150, '#9cc878');
      for (let i = 0; i < 6; i++) K.tree(g, 20 + i * 56, 168, 13, '#4f8a3c');
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 118, 320, 5);
      // 枝とさくらんぼ
      g.strokeStyle = '#6a4a34'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(140, 34, 320, 12); g.stroke();
      const leaf = function (x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#4f9a3c'; g.beginPath(); g.ellipse(18, 0, 20, 8, 0, 0, 6.283); g.fill(); g.strokeStyle = '#3a7a2c'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(36, 0); g.stroke(); g.restore(); };
      leaf(60, 30, 0.5); leaf(150, 30, -0.4); leaf(230, 22, 0.7); leaf(110, 30, 2.4); leaf(280, 16, 2.3);
      const pair = function (x, y, l, d) { g.strokeStyle = '#7a9a3c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - d * 0.4, y + l * 0.6, x - d, y + l); g.moveTo(x, y); g.quadraticCurveTo(x + d * 0.5, y + l * 0.6, x + d, y + l + 6); g.stroke();
        [[x - d, y + l + 12], [x + d, y + l + 18]].forEach(function (c) { const gr = g.createRadialGradient(c[0] - 4, c[1] - 5, 2, c[0], c[1], 15); gr.addColorStop(0, '#ff8a7a'); gr.addColorStop(0.5, '#e02a2a'); gr.addColorStop(1, '#a8141c'); g.fillStyle = gr; g.beginPath(); g.arc(c[0], c[1], 14, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(c[0] - 5, c[1] - 6, 3, 1.8, -0.6, 0, 6.283); g.fill(); }); };
      pair(80, 32, 46, 16); pair(170, 30, 60, 18); pair(256, 22, 44, 15);
    },
    rapids: function (g) {
      K.sky(g, '#86bce8', '#eef3e0'); K.cloud(g, 60, 26, 0.9); K.hills(g, 96, 46, '#5f9462', 131); K.hills(g, 108, 26, '#7fae6c', 132);
      K.water(g, 104, 96, '#5f9fc0', '#2f6f96');
      g.fillStyle = '#7a766c'; [[40, 150, 26, 12], [110, 126, 18, 8], [250, 140, 30, 13], [200, 176, 22, 10], [290, 186, 26, 11]].forEach(function (r) { g.beginPath(); g.ellipse(r[0], r[1], r[2], r[3], 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.5; g.beginPath(); g.arc(r[0], r[1] + 3, r[2] + 4, 0.2, 2.9); g.stroke(); });
      // 舟下りの舟
      g.fillStyle = '#7a5230'; g.beginPath(); g.moveTo(108, 158); g.lineTo(206, 158); g.quadraticCurveTo(216, 158, 222, 148); g.lineTo(96, 148); g.quadraticCurveTo(100, 158, 108, 158); g.fill();
      g.fillStyle = '#f2ead8'; g.fillRect(124, 126, 66, 6); g.fillStyle = '#7a5a40'; g.fillRect(126, 132, 2.5, 16); g.fillRect(186, 132, 2.5, 16);
      for (let i = 0; i < 4; i++) K.person(g, 140 + i * 13, 150, 15, ['#c8402c', '#2f6fc0', '#f2c230', '#2f8a4a'][i]);
      K.person(g, 208, 148, 20, '#2a3a5a'); g.fillStyle = '#e8d28a'; g.beginPath(); g.moveTo(199, 130); g.lineTo(217, 130); g.lineTo(208, 124); g.fill(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(214, 124); g.lineTo(236, 176); g.stroke();
    },
    rose: function (g) {
      K.sky(g, '#86bce8', '#f3efe0'); K.cloud(g, 250, 28, 0.9); K.hills(g, 110, 34, '#6f9a6c', 141); K.ground(g, 118, '#8fc070');
      g.fillStyle = '#d9d2c0'; g.beginPath(); g.moveTo(128, 200); g.lineTo(192, 200); g.lineTo(170, 118); g.lineTo(150, 118); g.fill();
      const r = rng(13);
      for (let k = 0; k < 3; k++) { const y = 150 + k * 22, w = 46 + k * 18, x = 160; g.strokeStyle = '#3f7a34'; g.lineWidth = 5 + k * 1.5; g.beginPath(); g.moveTo(x - w, y + 30); g.lineTo(x - w, y - 20 - k * 6); g.quadraticCurveTo(x, y - 62 - k * 14, x + w, y - 20 - k * 6); g.lineTo(x + w, y + 30); g.stroke(); for (let i = 0; i < 26 + k * 8; i++) { const t = r(), a = Math.PI * t, px = x - Math.cos(a) * w, py = y - 20 - k * 6 - Math.sin(a) * (40 + k * 8) + (t < 0.12 || t > 0.88 ? r() * 40 : 0); g.fillStyle = ['#e02a4a', '#f06a8a', '#ffd0dc', '#f2c230', '#fff'][Math.floor(r() * 5)]; g.beginPath(); g.arc(px + (r() - 0.5) * 6, py + (r() - 0.5) * 6, 3 + k, 0, 6.283); g.fill(); } }
      for (let i = 0; i < 90; i++) { const x = r() * 320; if (x > 126 && x < 194) continue; const y = 126 + r() * 72; g.fillStyle = '#3f7a34'; g.beginPath(); g.arc(x, y + 3, 5, 0, 6.283); g.fill(); g.fillStyle = ['#e02a4a', '#f06a8a', '#ffd0dc', '#f2c230', '#fff', '#f08a3a'][Math.floor(r() * 6)]; g.beginPath(); g.arc(x, y, 3.6, 0, 6.283); g.fill(); }
    },
    kashi: function (g) {
      K.sky(g, '#86bce8', '#f1efda'); K.cloud(g, 60, 28, 0.9); K.hills(g, 100, 40, '#6f9a6c', 151); K.ground(g, 104, '#9cbf78');
      // 塀蔵（白壁と瓦）
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 96, 320, 34); g.fillStyle = '#3a3a3e'; g.fillRect(0, 118, 320, 12); g.fillStyle = '#4a4f58'; g.fillRect(0, 90, 320, 7);
      for (let x = 20; x < 320; x += 62) { g.fillStyle = '#f4f1ea'; g.fillRect(x, 74, 34, 24); K.gable(g, x + 17, 76, 36, 14, '#4a4f58'); g.fillStyle = '#3a3a3e'; g.fillRect(x + 12, 84, 10, 10); }
      g.fillStyle = '#b0a894'; g.fillRect(0, 130, 320, 10);
      K.water(g, 140, 60, '#7fb0c8', '#4f84a2');
      // ひらた舟
      g.fillStyle = '#7a5230'; g.beginPath(); g.moveTo(96, 176); g.lineTo(214, 176); g.quadraticCurveTo(232, 172, 238, 160); g.lineTo(84, 160); g.quadraticCurveTo(86, 172, 96, 176); g.fill();
      g.fillStyle = '#5a4030'; g.fillRect(158, 96, 3, 66); g.fillStyle = '#f2ead8'; g.fillRect(128, 100, 64, 46); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let x = 140; x < 192; x += 12) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 146); g.stroke(); }
      g.fillStyle = '#e8c88a'; [100, 114, 204, 218].forEach(function (x) { K.rr(g, x, 150, 12, 10, 3); g.fill(); });
      K.person(g, 228, 160, 18, '#2a3a5a');
    },
    soba: function (g) {
      K.sky(g, '#e9dcc0', '#d9c8a4'); g.fillStyle = '#7a5a3c'; g.fillRect(0, 0, 320, 200); g.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < 200; y += 14) g.fillRect(0, y, 320, 2);
      // 板（長い木の箱）
      g.fillStyle = '#c9a26a'; K.rr(g, 24, 46, 212, 112, 8); g.fill(); g.fillStyle = '#b08a52'; K.rr(g, 34, 56, 192, 92, 4); g.fill();
      const r = rng(17); g.lineCap = 'round';
      for (let m = 0; m < 5; m++) { const cx = 62 + m * 34, cy = 102 + (m % 2) * 6; for (let i = 0; i < 26; i++) { g.strokeStyle = ['#b9a88a', '#a8977a', '#c9b89a', '#9a8a70'][i % 4]; g.lineWidth = 2.2; g.beginPath(); const a = r() * 6.283, rr2 = 8 + r() * 14; g.ellipse(cx + (r() - 0.5) * 8, cy + (r() - 0.5) * 16, rr2, rr2 * (0.5 + r() * 0.4), a, 0, 4.5 + r()); g.stroke(); } }
      // そば猪口と薬味、箸
      g.fillStyle = '#2f4a6a'; g.beginPath(); g.moveTo(250, 78); g.lineTo(304, 78); g.lineTo(296, 122); g.lineTo(258, 122); g.fill(); g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(277, 78, 27, 7, 0, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.fillRect(262, 92, 30, 3);
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(276, 150, 24, 9, 0, 0, 6.283); g.fill(); g.fillStyle = '#6fae4e'; for (let i = 0; i < 14; i++) g.fillRect(260 + r() * 30, 145 + r() * 8, 5, 2); g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(292, 148, 5, 0, 6.283); g.fill();
      g.strokeStyle = '#3a2a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 178); g.lineTo(230, 170); g.moveTo(40, 186); g.lineTo(230, 178); g.stroke();
    },
    lake: function (g, o) {
      K.sky(g, '#7fb6e6', '#eef3e0'); K.cloud(g, 70, 30, 1); K.cloud(g, 250, 40, 0.8); K.hills(g, 104, 40, '#6f9a6c', 161, null); K.hills(g, 112, 20, '#8fb880', 162);
      if (o && o.mountain) { g.fillStyle = '#5f8a5c'; g.beginPath(); g.moveTo(60, 112); g.quadraticCurveTo(170, 20, 290, 112); g.closePath(); g.fill(); }
      if (o && o.emerald) K.water(g, 112, 56, '#3fbfa6', '#1f8a7a'); else K.water(g, 112, 56, '#8fc4dc', '#5f9ab8');
      K.ground(g, 166, '#9cc878');
      for (let i = 0; i < 5; i++) K.tree(g, 10 + i * 20, 170, 9, '#4f8a3c'); for (let i = 0; i < 4; i++) K.tree(g, 250 + i * 22, 172, 10, '#4f8a3c');
      if (o && o.hanagasa) {
        const dancer = function (x, y, s, a) { K.person(g, x, y, 34 * s, '#f4f1ea'); g.fillStyle = '#2f5fa8'; g.fillRect(x - 5 * s, y - 16 * s, 10 * s, 5 * s); g.save(); g.translate(x + 14 * s, y - 34 * s); g.rotate(a); g.fillStyle = '#e8d28a'; g.beginPath(); g.ellipse(0, 0, 15 * s, 5 * s, 0, 0, 6.283); g.fill(); g.fillStyle = '#d8322b'; [-9, -3, 3, 9].forEach(function (d) { g.beginPath(); g.arc(d * s, -1 * s, 3 * s, 0, 6.283); g.fill(); }); g.restore(); g.strokeStyle = '#f4f1ea'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x + 3 * s, y - 22 * s); g.lineTo(x + 12 * s, y - 32 * s); g.stroke(); };
        dancer(92, 200, 1.7, -0.4); dancer(160, 202, 1.8, 0.2); dancer(228, 200, 1.7, -0.3);
      }
    },
    dogu: function (g) {
      const gr = g.createRadialGradient(160, 96, 10, 160, 100, 190); gr.addColorStop(0, '#3a4a6a'); gr.addColorStop(1, '#141c2c'); g.fillStyle = gr; g.fillRect(0, 0, 320, 200);
      g.strokeStyle = 'rgba(200,160,110,0.22)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); for (let x = 0; x <= 320; x += 8) { const y = 16 + i * 34 + Math.sin(x / 18 + i) * 7; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
      K.sun(g, 160, 80, 38, 'rgba(255,230,180,0.28)');
      // 縄文の女神（正面）
      g.fillStyle = '#b98558';
      g.beginPath(); g.moveTo(138, 44); g.quadraticCurveTo(160, 20, 182, 44); g.lineTo(178, 50); g.lineTo(142, 50); g.fill();               // 頭（半円の帽子形）
      g.fillRect(154, 50, 12, 10);                                                                                                         // 首
      g.beginPath(); g.moveTo(118, 60); g.lineTo(202, 60); g.lineTo(196, 72); g.lineTo(176, 76); g.lineTo(172, 108); g.lineTo(148, 108); g.lineTo(144, 76); g.lineTo(124, 72); g.fill();   // 肩と胴
      g.beginPath(); g.moveTo(140, 108); g.lineTo(180, 108); g.lineTo(190, 128); g.lineTo(130, 128); g.fill();                             // 腰
      g.beginPath(); g.moveTo(132, 128); g.lineTo(188, 128); g.lineTo(184, 188); g.lineTo(162, 188); g.lineTo(160, 140); g.lineTo(158, 188); g.lineTo(136, 188); g.fill();   // 脚
      g.fillStyle = '#9a6a42'; g.beginPath(); g.moveTo(160, 108); g.lineTo(190, 128); g.lineTo(186, 188); g.lineTo(172, 188); g.lineTo(170, 120); g.fill();
      g.strokeStyle = '#7a4a2a'; g.lineWidth = 1.5; for (let y = 136; y < 186; y += 7) { g.beginPath(); g.moveTo(138, y); g.lineTo(156, y); g.moveTo(164, y); g.lineTo(182, y); g.stroke(); }
      g.beginPath(); g.moveTo(148, 84); g.lineTo(160, 92); g.lineTo(172, 84); g.stroke();
      g.fillStyle = '#7a4a2a'; g.fillRect(124, 188, 72, 6);
    },
    ayu: function (g) {
      K.sky(g, '#8cc4ee', '#eef6e0'); K.hills(g, 70, 40, '#5f9462', 171); K.hills(g, 84, 22, '#7fae6c', 172);
      const gr = g.createLinearGradient(0, 80, 0, 200); gr.addColorStop(0, '#8fd0dc'); gr.addColorStop(1, '#3f94a8'); g.fillStyle = gr; g.fillRect(0, 80, 320, 120);
      g.fillStyle = 'rgba(120,110,90,0.5)'; const r = rng(19); for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * 320, 120 + r() * 80, 8 + r() * 12, 4 + r() * 5, 0, 0, 6.283); g.fill(); }
      const fish = function (x, y, s, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#b8c49a'; g.beginPath(); g.moveTo(-30 * s, 0); g.quadraticCurveTo(-8 * s, -11 * s, 26 * s, -2 * s); g.quadraticCurveTo(-8 * s, 11 * s, -30 * s, 0); g.fill(); g.fillStyle = '#e8e6c8'; g.beginPath(); g.moveTo(-28 * s, 1 * s); g.quadraticCurveTo(-8 * s, 9 * s, 24 * s, 0); g.quadraticCurveTo(-8 * s, 4 * s, -28 * s, 1 * s); g.fill(); g.fillStyle = '#b8c49a'; g.beginPath(); g.moveTo(24 * s, -1 * s); g.lineTo(38 * s, -9 * s); g.lineTo(34 * s, 0); g.lineTo(38 * s, 8 * s); g.fill(); g.fillStyle = '#e8c83a'; g.beginPath(); g.ellipse(-14 * s, 1 * s, 4 * s, 2.4 * s, 0, 0, 6.283); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(-23 * s, -1.5 * s, 1.5 * s, 0, 6.283); g.fill(); g.restore(); };
      fish(100, 130, 1.1, 0.1); fish(206, 150, 1.3, -0.12); fish(140, 180, 0.9, 0.05); fish(262, 116, 0.8, 0.2);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const x = r() * 320, y = 86 + r() * 110; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 3, x + 26, y); g.stroke(); }
      K.person(g, 40, 100, 22, '#3a4a5a'); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(44, 84); g.lineTo(110, 40); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(110, 40); g.lineTo(104, 122); g.stroke();
    },
    yatai: function (g) {
      K.sky(g, '#1c2550', '#5a3a6a'); const r = rng(23); g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(r() * 320, r() * 80, 1.5, 1.5); } g.globalAlpha = 1;
      g.fillStyle = '#2a2440'; g.fillRect(0, 120, 320, 80); g.fillStyle = '#3a3050'; g.fillRect(0, 96, 70, 30); g.fillRect(250, 100, 70, 26);
      // 山車
      g.fillStyle = '#7a1c1c'; g.fillRect(84, 138, 152, 26); g.fillStyle = '#c9a54a'; g.fillRect(84, 138, 152, 4); g.fillRect(84, 160, 152, 4);
      g.fillStyle = '#2a2a2a'; [112, 208].forEach(function (x) { g.beginPath(); g.arc(x, 172, 16, 0, 6.283); g.fill(); g.fillStyle = '#c9a54a'; g.beginPath(); g.arc(x, 172, 5, 0, 6.283); g.fill(); g.fillStyle = '#2a2a2a'; });
      g.fillStyle = '#6a8a5a'; g.beginPath(); g.moveTo(90, 138); g.quadraticCurveTo(120, 60, 160, 78); g.quadraticCurveTo(210, 50, 232, 138); g.fill();          // 山（岩と松）
      g.fillStyle = '#8fb06a'; g.beginPath(); g.arc(128, 96, 16, 0, 6.283); g.arc(196, 86, 18, 0, 6.283); g.fill();
      g.fillStyle = '#f6bfd2'; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(96 + r() * 130, 70 + r() * 50, 4, 0, 6.283); g.fill(); }                      // 桜
      const fig = function (x, y, c) { K.person(g, x, y, 30, c); g.fillStyle = '#c9a54a'; g.fillRect(x - 6, y - 34, 12, 4); g.fillStyle = '#f2e0c8'; g.beginPath(); g.arc(x, y - 26, 4, 0, 6.283); g.fill(); };
      fig(140, 138, '#c8402c'); fig(178, 138, '#2f5fa8');
      g.strokeStyle = '#d8dde2'; g.lineWidth = 2; g.beginPath(); g.moveTo(146, 120); g.lineTo(166, 100); g.stroke();
      // ちょうちん
      for (let i = 0; i < 9; i++) { const x = 20 + i * 35, y = 30 + Math.sin(i * 0.8) * 5; K.sun(g, x, y, 6, 'rgba(255,200,120,0.9)'); g.fillStyle = '#f08a3a'; g.beginPath(); g.ellipse(x, y, 5, 7, 0, 0, 6.283); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(160, 40, 320, 26); g.stroke();
      for (let i = 0; i < 12; i++) K.person(g, 12 + i * 27, 198 - (i % 2) * 4, 20, ['#f4f1ea', '#2f5fa8', '#c8402c'][i % 3]);
    },
    silk: function (g) {
      K.sky(g, '#86bce8', '#eef3e0'); K.cloud(g, 250, 28, 0.9); K.ground(g, 150, '#9cc878');
      for (let i = 0; i < 4; i++) K.tree(g, 30 + i * 90, 150, 30, i % 2 ? '#3f7a34' : '#4f8a3c');
      const bld = function (x, w, hh) { g.fillStyle = '#e9e2cf'; g.fillRect(x, 150 - hh, w, hh); g.fillStyle = '#b8ae96'; for (let y = 150 - hh + 6; y < 150; y += 6) g.fillRect(x, y, w, 1); g.fillStyle = '#5a6a5a'; for (let xx = x + 8; xx < x + w - 10; xx += 16) { g.fillRect(xx, 150 - hh + 12, 9, 14); if (hh > 50) g.fillRect(xx, 150 - hh + 36, 9, 14); } K.gable(g, x + w / 2, 150 - hh, w, 20, '#7a4a3a'); };
      bld(40, 110, 62); bld(176, 96, 46);
      g.fillStyle = '#7a4a3a'; g.fillRect(84, 56, 22, 14); K.gable(g, 95, 58, 26, 9, '#5a3a2e');
      g.fillStyle = '#d9d2c0'; g.fillRect(0, 168, 320, 32);
      // 繭
      g.fillStyle = '#fff'; [[270, 182], [288, 186], [278, 192]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 9, 5.5, 0.3, 0, 6.283); g.fill(); });
    },
    kanetown: function (g) {
      K.sky(g, '#86bce8', '#eef3e0'); K.cloud(g, 60, 26, 0.9);
      g.fillStyle = '#356f42'; g.beginPath(); g.moveTo(0, 110); g.lineTo(60, 44); g.lineTo(120, 110); g.fill(); g.fillStyle = '#2f6840'; g.beginPath(); g.moveTo(96, 110); g.lineTo(170, 28); g.lineTo(244, 110); g.fill(); g.fillStyle = '#3a7446'; g.beginPath(); g.moveTo(214, 110); g.lineTo(276, 52); g.lineTo(320, 96); g.lineTo(320, 110); g.fill();   // 金山三峰
      K.ground(g, 110, '#b9b4a4');
      const hs = function (x, w, hh) { g.fillStyle = '#f4f1ea'; g.fillRect(x, 150 - hh, w, hh); g.fillStyle = '#5a4636'; g.fillRect(x, 150 - hh * 0.38, w, hh * 0.38); g.fillStyle = '#3a3230'; for (let xx = x + 8; xx < x + w - 10; xx += 18) g.fillRect(xx, 150 - hh + 10, 10, 11); g.strokeStyle = '#5a4636'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 150 - hh + 3); g.lineTo(x + w, 150 - hh + 3); g.stroke(); K.gable(g, x + w / 2, 150 - hh, w + 8, hh * 0.52, '#2e2a28'); g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(x + w * 0.3, 150 - hh); g.lineTo(x + w / 2, 150 - hh - hh * 0.3); g.lineTo(x + w * 0.7, 150 - hh); g.fill(); };
      hs(8, 86, 52); hs(112, 96, 60); hs(226, 88, 50);
      g.fillStyle = '#9a968c'; g.fillRect(0, 150, 320, 10); K.water(g, 160, 18, '#7fb6cc', '#5f96b0'); g.fillStyle = '#9a968c'; g.fillRect(0, 178, 320, 22);
      [[60, 168, '#e8502a'], [150, 170, '#f4f1ea'], [230, 167, '#f2b21c']].forEach(function (k) { g.fillStyle = k[2]; g.beginPath(); g.ellipse(k[0], k[1], 9, 3.4, 0, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(k[0] + 8, k[1]); g.lineTo(k[0] + 14, k[1] - 4); g.lineTo(k[0] + 14, k[1] + 4); g.fill(); });
    },
    koi: function (g) {
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 320, 60); g.fillStyle = '#5a4636'; g.fillRect(0, 34, 320, 26); g.fillStyle = '#2e2a28'; g.fillRect(0, 0, 320, 8);
      K.stone(g, 0, 60, 320, 26, '#a8a294');
      const gr = g.createLinearGradient(0, 86, 0, 200); gr.addColorStop(0, '#7fc0c8'); gr.addColorStop(1, '#3f8a96'); g.fillStyle = gr; g.fillRect(0, 86, 320, 92);
      K.stone(g, 0, 178, 320, 22, '#a8a294');
      const koi = function (x, y, s, a, c1, c2) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c1; g.beginPath(); g.moveTo(-34 * s, 0); g.quadraticCurveTo(-12 * s, -15 * s, 22 * s, -4 * s); g.lineTo(40 * s, -13 * s); g.lineTo(36 * s, 0); g.lineTo(40 * s, 13 * s); g.lineTo(22 * s, 4 * s); g.quadraticCurveTo(-12 * s, 15 * s, -34 * s, 0); g.fill(); g.fillStyle = c2; g.beginPath(); g.ellipse(-12 * s, -1 * s, 10 * s, 6 * s, 0.3, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(10 * s, 1 * s, 7 * s, 4 * s, -0.2, 0, 6.283); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(-26 * s, -3 * s, 1.6 * s, 0, 6.283); g.arc(-26 * s, 3 * s, 1.6 * s, 0, 6.283); g.fill(); g.restore(); };
      koi(86, 116, 1.1, 0.12, '#f4f1ea', '#e8402a'); koi(212, 134, 1.3, -0.1, '#f2a51c', '#f4f1ea'); koi(140, 158, 0.9, 0.06, '#e8402a', '#f08a3a'); koi(270, 104, 0.8, 0.2, '#f4f1ea', '#222');
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; const r = rng(29); for (let i = 0; i < 16; i++) { const x = r() * 320, y = 92 + r() * 80; g.beginPath(); g.ellipse(x, y, 10 + r() * 8, 3, 0, 0, 6.283); g.stroke(); }
    },
    cedar: function (g) {
      K.sky(g, '#a9d0ea', '#eef6e6'); g.fillStyle = '#356f42'; g.fillRect(0, 0, 320, 80); g.fillStyle = '#2a5e38'; const r = rng(31);
      for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * 320, r() * 70, 20 + r() * 20, 0, 6.283); g.fill(); }
      g.fillStyle = 'rgba(255,255,220,0.2)'; g.beginPath(); g.moveTo(190, 0); g.lineTo(240, 0); g.lineTo(180, 200); g.lineTo(90, 200); g.fill();
      K.ground(g, 170, '#6f8a52'); g.fillStyle = '#8a7a5a'; g.beginPath(); g.moveTo(130, 200); g.lineTo(196, 200); g.lineTo(170, 150); g.lineTo(156, 150); g.fill();
      [[20, 14], [64, 20], [108, 13], [224, 22], [268, 15], [306, 18]].forEach(function (t, i) { const gr = g.createLinearGradient(t[0] - t[1] / 2, 0, t[0] + t[1] / 2, 0); gr.addColorStop(0, '#5a4030'); gr.addColorStop(0.5, '#8a6a4c'); gr.addColorStop(1, '#4a3226'); g.fillStyle = gr; g.fillRect(t[0] - t[1] / 2, 0, t[1], 180 + (i % 2) * 8); });
      for (let i = 0; i < 12; i++) { g.fillStyle = '#4f8a3c'; g.beginPath(); g.ellipse(r() * 320, 176 + r() * 20, 12, 5, 0, 0, 6.283); g.fill(); }
      K.person(g, 163, 186, 15, '#d8322b');
    }
  };

  // ================================================================ 描画と写真の差し替え
  const photos = {};                    // id → Image（www/sights/photos.js の一覧にある写真）
  function preloadPhotos() {
    if (typeof Image === 'undefined') return;
    const list = R13.sightPhotos || [];
    CARDS.forEach(function (c) {
      if (list.indexOf(c.id) < 0) return;
      const im = new Image();
      im.onload = function () { if (im.naturalWidth > 16) { photos[c.id] = im; cache = {}; if (R13.sights.onPhoto) R13.sights.onPhoto(c.id); } };
      im.onerror = function () {};
      im.src = 'sights/' + c.id + '.jpg';
    });
  }
  // カードの絵を (x, y, w, h) に描く
  function draw(ctx, card, x, y, w, h) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const ph = photos[card.id];
    if (ph) {
      const r = Math.max(w / ph.naturalWidth, h / ph.naturalHeight), sw = w / r, sh = h / r;
      ctx.drawImage(ph, (ph.naturalWidth - sw) / 2, (ph.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
    } else {
      const r = Math.max(w / 320, h / 200);
      ctx.translate(x + (w - 320 * r) / 2, y + (h - 200 * r) / 2); ctx.scale(r, r);
      ctx.lineCap = 'butt'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
      (ART[card.art] || ART.lake)(ctx, card.opt || {});
    }
    ctx.restore();
  }
  let cache = {};
  // data URL（サムネイル・詳細用）
  function dataUrl(card, w, h) {
    const key = card.id + ':' + w + 'x' + h;
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), card, 0, 0, w, h);
    return (cache[key] = c.toDataURL('image/jpeg', 0.86));
  }

  // ================================================================ 沿道の案内板の位置
  // カードの地点の少し先で、トンネル・橋・交差点・道の駅・ほかの標識と重ならない場所を探す
  function boardSpots(RT) {
    const taken = [];
    RT.REGIONS.forEach(function (r) { taken.push(r.start - 30, r.start - 1000); });
    RT.CAMERAS.forEach(function (c) { taken.push(c.s - 300, c.s - 600, c.s); });
    RT.YELLOW_ZONES.forEach(function (z) { taken.push(z[0] - 20); });
    RT.SWITCHES.forEach(function (w) { taken.push(w.s - 500); });
    RT.STATIONS.forEach(function (st) { taken.push(st.s - 800, st.s - 300, st.s - 40); });
    RT.RIVERS.forEach(function (rv) { taken.push(rv.s - rv.half - 26); });
    for (let s = 300; s < RT.TOTAL; s += 1600) taken.push(s);
    const ok = function (s) {
      if (s < 40 || s > RT.TOTAL - 60) return false;
      for (const t of RT.TUNNELS) if (s > t.start - 110 && s < t.end + 110) return false;
      for (const rv of RT.RIVERS) if (Math.abs(s - rv.s) < rv.half + 50 + (rv.bank || 0)) return false;
      for (const sg of RT.SIGNALS) if (s > sg.s - 45 && s < sg.s + 70) return false;
      if (R13.crossroads && R13.crossroads.near(s, -1, 5)) return false;
      for (const st of RT.STATIONS) if (Math.abs(s - st.s) < 215) return false;
      for (const t of taken) if (Math.abs(s - t) < 32) return false;
      return true;
    };
    const out = {};
    CARDS.forEach(function (c) {
      let found = null;
      for (let d = 90; d <= 420 && found == null; d += 10) if (ok(c.s + d)) found = c.s + d;
      if (found == null) for (let d = 80; d >= -200 && found == null; d -= 10) if (ok(c.s + d)) found = c.s + d;
      if (found != null) { out[c.id] = found; taken.push(found); }
    });
    return out;
  }

  const byId = {}; CARDS.forEach(function (c) { byId[c.id] = c; });
  R13.sights = {
    CARDS: CARDS, byId: byId, ART: ART, draw: draw, dataUrl: dataUrl, preloadPhotos: preloadPhotos, boardSpots: boardSpots, photos: photos,
    forRegion: function (id) { return CARDS.filter(function (c) { return c.region === id; }); }
  };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
