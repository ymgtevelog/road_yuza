/* lang-en.js — 英語版の言葉（地名・コース・道の駅・車窓の案内・名所カード・クイズ）。
   英語で表示しているときだけ、画面に出す文を英語に置き換える。景色の看板に使う name は変えず、画面用の名前を ui に入れる（R13.nm が読む）。
   地名の書き方は、町や観光協会の英語の案内に合わせる（長音の記号は付けない：Oe、Shonai、Juroku Rakan Rocks）。 */
(function (G) {
  'use strict';
  const R13 = G.R13, RT = R13 && R13.route; if (!RT || !R13.en) return;
  const by = function (list, tab, f) { list.forEach(function (o) { const e = tab[f ? f(o) : o.id]; if (e) Object.assign(o, e); }); };

  // ---------------------------------------------------------------- 市町村・コース・季節
  by(RT.REGIONS, {
    yamagata:  { ui: 'Yamagata',  uiFull: 'Yamagata City', tag: 'The prefectural capital' },
    yamanobe:  { ui: 'Yamanobe',  uiFull: 'Yamanobe Town', tag: 'The knitwear town' },
    nakayama:  { ui: 'Nakayama',  uiFull: 'Nakayama Town', tag: 'In the Mogami River breeze' },
    sagae:     { ui: 'Sagae',     uiFull: 'Sagae City',    tag: 'Bright red cherry country' },
    oe:        { ui: 'Oe',        uiFull: 'Oe Town',       tag: 'Home of the Boat Song' },
    nishikawa: { ui: 'Nishikawa', uiFull: 'Nishikawa Town', tag: 'Blessed with Gassan snow' },
    tsuruoka:  { ui: 'Tsuruoka',  uiFull: 'Tsuruoka City', tag: 'Dewa Sanzan and hot springs' },
    mikawa:    { ui: 'Mikawa',    uiFull: 'Mikawa Town',   tag: 'Heart of the Shonai Plain' },
    shonai:    { ui: 'Shonai',    uiFull: 'Shonai Town',   tag: 'Rice and wind turbines' },
    sakata:    { ui: 'Sakata',    uiFull: 'Sakata City',   tag: 'Historic trading port' },
    yuza:      { ui: 'Yuza',      uiFull: 'Yuza Town',     tag: 'Mt. Chokai spring water' }
  });
  by(RT.COURSES, {
    full:       { name: 'Full Route', label: 'Yamagata → Yuza (Juroku Rakan Rocks)', guide: '34 km · 40–50 min' },
    machi:      { name: 'Yamagata City Short', label: 'Yamagata → Nakayama', guide: '7 km · 10–11 min' },
    mogamigawa: { name: 'Mogami River & Orchards', label: 'Nakayama → Oe', guide: '7 km · 8–10 min' },
    gassan:     { name: 'Over Mt. Gassan', label: 'Nishikawa → Tsuruoka', guide: '9 km · 10–13 min' },
    shonaiheiya: { name: 'Shonai Plain Road', label: 'Tsuruoka → Sakata', guide: '11 km · 12–15 min' },
    chokai:     { name: 'Mt. Chokai & the Sea', label: 'Sakata → Yuza (Juroku Rakan Rocks)', guide: '9 km · 10–12 min' }
  });
  Object.assign(RT.courseById('tutorial'), { name: 'Practice Drive', label: 'Yamagata, km 0–3', guide: 'about 5 min' });
  { const T = RT.courseById('trial'); Object.assign(T, { name: '5-Minute Trial', label: 'Five highlights, back to back', guide: 'about 5 min' });
    [['Nanoka-machi and Bunshokan', 'Pick up the load at Imoni Bank, then left at Bunshokan', 'Yamagata City'], ['Gassan Road', 'From the climbing lane into the forest bends', 'Nishikawa'],
      ['Out of Gassan Tunnel', 'Into Shonai, down a long slope', 'Tsuruoka'], ['Wind turbines of the Shonai Plain', 'Straight north through the rice paddies', 'Shonai'],
      ['Juroku Rakan Rocks', 'The Sea of Japan on your left, up to the hilltop goal', 'Yuza']].forEach(function (q, i) { Object.assign(T.legs[i], { name: q[0], sub: q[1], short: q[2] }); }); }
  by(RT.SEASONS, {
    spring: { name: 'Spring', label: 'Spring: snow on Mt. Gassan, canola in bloom' }, summer: { name: 'Summer', label: 'Summer: evening showers on the pass' },
    autumn: { name: 'Autumn', label: 'Autumn: fall colors on Gassan Road' }, winter: { name: 'Winter', label: 'Winter: over the snowy pass' }
  });
  Object.assign(RT.WEATHER_ZONES.summer, { name: 'Evening shower' }); Object.assign(RT.WEATHER_ZONES.winter, { name: 'Snow' });
  by(RT.TURNS, { '文翔館前': { ui: 'Bunshokan' }, '国道345号': { ui: 'Route 345' }, '十六羅漢岩': { ui: 'Juroku Rakan' } }, function (o) { return o.name; });
  RT.TUNNELS[0].ui = 'Gassan Tunnel';

  // ---------------------------------------------------------------- 道の駅・給油所・おみやげ（uiShort は、走行中の左上の案内）
  by(RT.STATIONS, {
    'eki-sagae':     { ui: 'Michi-no-Eki Sakuranbo', uiShort: 'Sakuranbo' }, 'eki-oe': { ui: 'Michi-no-Eki Funauta', uiShort: 'Funauta' },
    'eki-nishikawa': { ui: 'Michi-no-Eki Gassan Meisui', uiShort: 'Gassan Meisui' }, 'eki-gassan': { ui: 'Michi-no-Eki Rokujurigoe Kaido', uiShort: 'Rokujurigoe' },
    'eki-mikawa':    { ui: 'Michi-no-Eki Nanohana', uiShort: 'Nanohana' }, 'eki-shonai': { ui: 'Michi-no-Eki Shonai-mai', uiShort: 'Shonai-mai' },
    'eki-chokai':    { ui: 'Michi-no-Eki Iwagaki', uiShort: 'Iwagaki' },
    'fuel-nishikawa': { ui: 'Lake Gassan Fuel' }, 'fuel-tsuruoka': { ui: 'Tsuruoka Fuel' }, 'fuel-sakata': { ui: 'Sakata Fuel' }
  });
  { const I = {
    sakuranbo: ['Cherries', 'Sagae is cherry country. Take home a taste of its bright red early summer.'],
    lafrance:  ['La France pears', 'The signature fruit of Oe. Picked in autumn, then ripened until fragrant.'],
    meisui:    ['Gassan spring water', 'Snowmelt from Mt. Gassan, filtered by the beech forest. Michi-no-Eki Nishikawa has its own spring-water hall.'],
    yamabudo:  ['Mountain grape juice', 'Michi-no-Eki Gassan (Gassan Asahi Museum Village) has a research center for wild mountain grapes.'],
    nanohana:  ['Canola blossoms', '“Canola in spring, gold in autumn”: that is Mikawa. Its Michi-no-Eki hosts the canola flower festival.'],
    kome:      ['Shonai rice', 'Shonai Town is rice country, the birthplace of the celebrated Kamenoo.'],
    iwagaki:   ['Rock oysters', 'Wild oysters from the sea off Fukura in Yuza, where spring water from Mt. Chokai wells up from the seabed. At their best in summer.']
  }; Object.keys(I).forEach(function (k) { RT.ITEMS[k].ui = I[k][0]; RT.ITEMS[k].note = I[k][1]; }); }

  // ---------------------------------------------------------------- 絶景ポイント・車窓の案内（場所 s で引く）
  { const s = function (o) { return o.s; };
    by(RT.VISTAS, {
      1250:  { name: 'Bunshokan', sub: 'Former prefectural office and assembly hall, built in 1916' },
      8300:  { name: 'View of Mt. Gassan', sub: 'Beyond Sagae, Mt. Gassan (1,984 m) in the western sky' },
      12800: { name: 'Lake Gassan Great Fountain', sub: 'A 112 m jet on the lake of the Sagae Dam' },
      14900: { name: 'Gassan Road', sub: 'Through the beech forest to the tunnel at the pass' },
      16700: { name: 'Out of Gassan Tunnel', sub: 'From here it’s Shonai, downhill to Tsuruoka' },
      23600: { name: 'Wind turbines of the Shonai Plain', sub: 'Turning in the wind from the Sea of Japan' },
      26900: { name: 'Mogami River', sub: 'Near its mouth at Sakata, about to meet the sea' },
      29600: { name: 'Mt. Chokai', sub: 'Also called the “Dewa Fuji”, 2,236 m high' },
      33600: { name: 'The Sea of Japan and Juroku Rakan', sub: 'Buddhist figures carved in the shore rocks, famed for sunsets' }
    }, s);
    by(RT.SIGHTS, {
      120:   { text: 'Leaving Yamagata, the prefectural capital: north along one-way Nanoka-machi' },
      700:   { text: 'Nanoka-machi street, where the Hanagasa Festival parade runs' },
      1080:  { text: 'Imoni Bank (fictional) on the right corner, Bunshokan’s clock tower ahead' },
      1520:  { text: 'On the right: Bunshokan, the prefectural office built in 1916' },
      2180:  { text: 'Far to the left: Kajo Park, the site of Yamagata Castle' },
      2680:  { text: 'Into the countryside of the Yamagata Basin' },
      3100:  { text: 'Yamanobe is one of Japan’s leading knitwear towns' },
      4000:  { text: 'Far to the left: Mt. Shirataka' },
      5100:  { text: 'Nakayama, where the Mogami River breeze blows' },
      6600:  { text: 'Crossing the Mogami River', autumn: 'Imoni parties by the Mogami River. Some say imoni began here in Nakayama' },
      7100:  { text: 'Sagae City, the bright red town of cherries' },
      8500:  { text: 'Orchards, busy with cherry pickers in early summer' },
      9500:  { text: 'Far to the right: Mt. Gassan' },
      10100: { text: 'Oe: Aterazawa prospered from boats on the Mogami River' },
      10800: { text: 'On the left: the Mogami River. Tateyama Park looks down on its great bend' },
      12100: { text: 'Nishikawa: from here Gassan Road climbs over the pass' },
      12750: { text: 'On the left: Lake Gassan and its 112 m fountain' },
      13250: { text: 'Climbing lane: slower cars keep left' },
      14250: { text: 'Winding road: keep to the advised speed in the bends' },
      14980: { text: 'High on the right: Mt. Gassan' },
      15290: { text: 'Gassan Tunnel coming up' },
      16740: { text: 'You are in Tsuruoka now. Downhill from here' },
      17680: { text: 'In the valley on the left: the Bonji River gorge' },
      18560: { text: 'Gateway to the Dewa Sanzan: Mts. Haguro, Gassan and Yudono' },
      20250: { text: 'Ahead: the Shonai Plain and Mt. Chokai' },
      21100: { text: 'Mikawa: crossing the Aka River', autumn: 'Imoni parties by the Aka River, too. In Shonai it’s pork and miso' },
      22200: { text: 'Canola in spring, golden rice in autumn' },
      23100: { text: 'Shonai Town, birthplace of the celebrated Kamenoo rice' },
      23400: { text: 'On the right: big wind turbines among the paddies' },
      25100: { text: 'Sakata, a port made rich by the Kitamaebune trading ships' },
      26600: { text: 'Crossing the Mogami River near its mouth' },
      27500: { text: 'Far to the left: Sankyo Storehouses and Hiyoriyama Park' },
      29500: { text: 'Ahead: Mt. Chokai, known as the “Dewa Fuji”' },
      30100: { text: 'Yuza: mountain, sea and spring water' },
      31600: { text: 'Far to the right, at the foot of Mt. Chokai: Maruike-sama pond' },
      32400: { text: 'Gakko River, where salmon run in autumn' },
      32700: { text: 'Turn left past Michi-no-Eki Chokai Furatto, onto Route 345' },
      33200: { text: 'On the left: the Sea of Japan. On clear days you can see Tobishima Island' },
      33700: { text: 'Juroku Rakan are on the rocks below. Turn right ahead, up to the hilltop' }
    }, s); }

  // ---------------------------------------------------------------- 市町村の歌の題（ローマ字）
  if (R13.music) Object.assign(R13.music.TITLE, { yamagata: 'Yamagata Biyori', yamanobe: 'Yamanobe ☆ Omoshai Song', nakayama: 'Gurutto! Nakayama Shiki Meguri', sagae: 'Marugoto ♡ Sagae Biyori', oe: 'Oe Biyori',
    nishikawa: 'Nishikawa Wakuwaku Song', tsuruoka: 'Tsukaru Tsuruoka!', mikawa: 'Nakanaka Yarudesho! Mikawa-machi', shonai: 'Ryutto! Shonai-machi', sakata: 'Sakata Sanpo', yuza: 'Waku Waku! Yuza Paradise' });

  // ---------------------------------------------------------------- 名所カード（名前・ひとこと・説明・メモ）
  { const W = 'Where', N = 'Note', B = 'Best time', S = 'Season', H = 'Elevation', C = {
    'ym-bunsho': ['Bunshokan', 'The 1916 prefectural office facing Nanoka-machi',
      'The former Yamagata Prefectural Office and Assembly Hall, built in 1916 in an English Renaissance style and now an Important Cultural Property. The clock in its central tower is said to be the second-oldest tower clock still running in Japan, after the one in Sapporo.',
      [W, 'Hatago-machi, Yamagata City, at the north end of Nanoka-machi street'], [N, 'Admission is free']],
    'ym-kajo': ['Kajo Park (Yamagata Castle)', 'Castle of Mogami Yoshiaki, famed for cherry blossoms',
      'The site of Yamagata Castle, developed by the warlord Mogami Yoshiaki. The main east gate of the second bailey has been rebuilt, and the moat and stone walls remain. In spring, people gather to enjoy the cherry blossoms along the moat.',
      [W, 'Kajo-machi, Yamagata City, west of Yamagata Station'], [B, 'Cherry blossoms in mid-April']],
    'ym-imoni': ['Imoni parties', 'Big pots by the river: Yamagata’s taste of autumn',
      'Yamagata’s imoni is a stew of taro and beef simmered in soy sauce. In autumn, families and friends gather around a pot on the riverbank, and on the Mamigasaki River an imoni festival is cooked in a giant pot.',
      [S, 'September to October'], [N, 'In Shonai, the usual recipe is pork and miso']],
    'yb-knit': ['Yamanobe, the knitwear town', 'One of Japan’s leading makers of knitwear',
      'Yamanobe is one of Japan’s leading knitwear towns, and is said to be the birthplace of the summer knit. Workshops and factory outlets are dotted around town, with everything from fluffy sweaters to cool summer tops.',
      [W, 'Central Yamanobe'], [N, 'It is sung about in the town’s own song']],
    'yb-shirataka': ['Mt. Shirataka and Tamamushi Pond', 'Forest over half the town, and a pond that mirrors the sky',
      'About half of Yamanobe is forest. The top of Mt. Shirataka, to the southwest, looks out over the Yamagata Basin, and at its foot the still water of Tamamushi Pond reflects the sky and the trees.',
      [W, 'Southwest Yamanobe'], [B, 'Fresh green and fall colors']],
    'nk-kashiwakura': ['Former Kashiwakura Residence', 'A grand old family estate on a historic lane',
      'The estate of an old family in the Oka area of Nakayama, with a large main house and a row of storehouses. The lanes around it make a historic walk. In spring the “Odaruma” cherry tree blooms, and every season has its own look.',
      [W, 'Oka, Nakayama Town'], [N, 'It appears in the town’s song, too']],
    'nk-kabuto': ['Beetle sumo', '“Hakkeyoi!” Summer kicks off',
      'A summer favorite in Nakayama: sumo bouts between rhinoceros beetles. The beetles lock horns in a tiny ring while children and adults cheer them on with the referee’s call, “Hakkeyoi!”',
      [S, 'Summer'], [N, 'Nakayama is also known for cherries and plums']],
    'sg-cherry': ['Sagae, the bright red town', 'Cherry! Cherry! Sakuranbo!',
      'Sagae is cherry country. In early summer the orchards are heavy with red fruit and full of people picking their own. Michi-no-Eki Sagae is better known by its nickname, “Cherry Land”.',
      [B, 'June to early July'], [N, 'The setting of the city’s song']],
    'sg-jionji': ['Jionji Temple', 'An old temple said to date from the Nara period',
      'One of the oldest temples in Tohoku, said to have been founded in the Nara period (710–794). Its thatched main hall is an Important Cultural Property, and many Buddhist statues are preserved here, in quiet grounds among tall cedars.',
      [W, 'Jionji, Sagae City'], [B, 'Cherry blossoms in spring, fall colors in autumn']],
    'sg-river': ['Sagae River below Mt. Gassan', 'A clear stream from Mt. Gassan',
      'The Sagae River flows from the foot of Mt. Gassan, through the city of Sagae and into the Mogami River. From its banks you can look west to Mt. Gassan. From here on, Route 112 follows the river upstream toward the mountain.',
      [W, 'Western Sagae City'], [N, 'Upstream lies Lake Gassan, behind the Sagae Dam']],
    'oe-tateyama': ['Tateyama Park', 'High above a great bend of the Mogami River',
      'A hilltop park in Aterazawa, the center of Oe. Below it the Mogami River sweeps around in a wide arc, and the view takes in the town and the Asahi Mountains beyond.',
      [W, 'Aterazawa, Oe Town'], [N, 'The town’s signature fruit is the La France pear']],
    'oe-funauta': ['Aterazawa and the Boat Song', '“Yoe sano maggasho!”',
      'Aterazawa prospered as a landing for boats on the Mogami River. The boatmen’s call “Yoe sano maggasho!”, from the Mogami River Boat Song, lives on in the town’s song today.',
      [W, 'Aterazawa, Oe Town'], [N, 'The setting of the town’s song']],
    'nw-meisui': ['Snowmelt of Mt. Gassan', 'Water raised by the beech forest',
      'Snowmelt from Mt. Gassan soaks into the beech forest and wells up again after a long time. At the spring-water hall of Michi-no-Eki Nishikawa you can fill your own bottle. The town is known for wild greens in spring and mushrooms in autumn.',
      [W, 'Mizusawa, Nishikawa Town (Michi-no-Eki Nishikawa)'], [N, 'The town’s song is subtitled “Town blessed by snow”']],
    'nw-fountain': ['Lake Gassan Great Fountain', 'A 112 m jet to match Route 112',
      'A giant fountain on Lake Gassan, the reservoir of the Sagae Dam. The jet rises 112 m, in honor of Route 112 and of the dam, which is also 112 m high. You can watch it from the viewing plaza beside Route 112 on the north shore.',
      [W, 'Sunagozeki, Nishikawa Town (north shore of the lake)'], ['Period', 'Spring to autumn, once an hour']],
    'nw-hanagasa': ['Gassan Hanagasa Line', 'Gassan Road, one of 100 selected roads of Japan',
      'The nickname of Gassan Road on Route 112. It links Yamagata and Tsuruoka past the Dewa Sanzan mountains and was chosen as one of the “100 Selected Roads of Japan”. Fall colors in autumn, and very deep snow in winter.',
      ['Section', 'Nishikawa to Tsuruoka'], [N, 'Drive safely: keep to the advised speed in the bends']],
    'nw-gassan': ['Mt. Gassan', 'One of the Dewa Sanzan, with skiing into summer',
      'A sacred mountain 1,984 m high, one of the Dewa Sanzan (Three Mountains of Dewa) together with Mt. Haguro and Mt. Yudono. It is known for its deep snow, and for skiing from spring into summer.',
      [H, '1,984 m'], [N, 'Gassan Road crosses the southern foot of the mountain']],
    'tr-tamugimata': ['Tamugimata thatched houses', 'Thatched roofs shaped like a samurai helmet',
      'Multi-story farmhouses with helmet-shaped thatched roofs still stand in Tamugimata, a mountain hamlet on the old Rokujurigoe Kaido road. They were built for deep snow, with usable space right up under the roof.',
      [W, 'Tamugimata, Tsuruoka City'], [N, 'Travelers once crossed the pass on foot along the Rokujurigoe Kaido']],
    'tr-yudono': ['Mt. Yudono', 'One of the Dewa Sanzan, a mountain sanctuary',
      'A sacred mountain counted among the Dewa Sanzan with Mt. Gassan and Mt. Haguro. It is called the inner sanctuary of the three, and pilgrims have come here since ancient times.',
      [W, 'Tamugimata, Tsuruoka City (south of Gassan Road)'], [N, 'Closed off by snow in winter']],
    'tr-asahi': ['Gassan Asahi Museum Village', 'Mountain grape wine and an old road’s guard post',
      'The area around Michi-no-Eki Gassan, between Route 112 and the Bonji River gorge. You can watch wine and juice being made from wild mountain grapes, learn about the old Rokujurigoe Kaido road, and stop for soba noodles.',
      [W, 'Etchuyama, Tsuruoka City (Michi-no-Eki Gassan)'], [N, 'A tunnel of the old highway is now a wine cellar']],
    'tr-haguro': ['Five-Story Pagoda, Mt. Haguro', 'A National Treasure among the cedars',
      'Mt. Haguro is one of the Dewa Sanzan. Along its cedar-lined stone stairway of 2,446 steps stands a five-story pagoda, a National Treasure. The mountain is also known as a training ground for yamabushi, mountain ascetics.',
      [W, 'Haguro-machi, Tsuruoka City'], [N, 'The city’s song shouts “2,446 steps!”, too']],
    'tr-kamo': ['Kamo Aquarium', 'Jellyfish, softly floating',
      'An aquarium on the Sea of Japan in Kamo, Tsuruoka. Its many kinds of jellyfish, drifting softly, are wonderfully soothing. The coast and hills of Tsuruoka also have hot springs: Yunohama, Atsumi, Yutagawa and Yura.',
      [W, 'Kamo, Tsuruoka City (Sea of Japan coast)'], [N, 'A town where the sunset melts into the sea']],
    'mk-nanohana': ['Right in the middle of the Shonai Plain', 'Canola in spring, gold in autumn',
      'Mikawa has no mountains but a very wide sky: it lies right in the middle of the Shonai Plain. Canola blooms in spring and the rice turns gold in autumn. On clear days you can see Mt. Gassan and Mt. Chokai in the distance. Its Michi-no-Eki hosts the canola flower festival.',
      [B, 'Canola in early May'], [N, 'The setting of the town’s song']],
    'mk-denden': ['Nanohana Onsen Denden', 'A day-use hot spring at the Michi-no-Eki',
      'Nanohana Onsen Denden is a day-use hot spring at Michi-no-Eki Shonai-Mikawa. Take a break from the drive in a landscape of wide rice paddies.',
      [W, 'Yokoyama, Mikawa Town (Michi-no-Eki Shonai-Mikawa)'], [N, 'Iroribi-no-Sato is close by, too']],
    'sn-windmill': ['Shonai, town of wind turbines', 'The first town in Japan to sell wind power',
      'Shonai was the first town in Japan to sell electricity from wind power. Large turbines stand among the paddies, turning slowly in the wind of the Shonai Plain. You can see them from Michi-no-Eki Shonai as well.',
      [W, 'Farmland of Shonai Town'], [N, 'Taro and Hanako, two kappa statues, greet you at the Michi-no-Eki']],
    'sn-kamenoo': ['Birthplace of Kamenoo rice', 'Rice country, where rice tastes great',
      'Shonai Town is the birthplace of Kamenoo, a celebrated variety of rice. On a plain watered by the Mogami River and by the Tachiyazawa River from Mt. Gassan, the paddies go on and on.',
      [W, 'Shonai Town'], [N, 'The setting of the town’s song']],
    'sn-kiyokawa': ['Kiyokawa and Hachiro Kiyokawa', 'On the road of Basho and Yoshitsune',
      'Kiyokawa, on the bank of the Mogami River, was the home of Hachiro Kiyokawa, an activist in the last days of the shogunate. The poet Matsuo Basho and the warrior Minamoto no Yoshitsune are also said to have passed through.',
      [W, 'Kiyokawa, Shonai Town'], [N, 'It also thrived as a river port on the Mogami']],
    'sk-sankyo': ['Sankyo Storehouses', 'White-walled rice storehouses and zelkova trees',
      'A row of storehouses built in 1893 for the Sakata Rice Exchange. Behind the white walls and black boards runs a line of zelkova trees that gives shade and shelter from the wind. They became a National Historic Site in 2021.',
      [W, 'Sankyo-machi, Sakata City'], [N, 'The symbol of Sakata, city of rice']],
    'sk-hiyori': ['Hiyoriyama Park', 'Where the sun melts into the Sea of Japan',
      'A hilltop park above Sakata, a port once busy with Kitamaebune trading ships. It is famous for sunsets over the Sea of Japan and for its sweeping view of the harbor.',
      [W, 'On the hill above Sakata Port'], [N, 'It appears in the city’s song, too']],
    'sk-matsuri': ['Sakata Festival and kasafuku', 'Lions parade through the port town',
      'At the Sakata Festival, giant lions parade through the town. The port also keeps the tradition of kasafuku, colorful lucky charms hung beneath an umbrella. Don’t miss the wonton ramen and the seafood.',
      [W, 'Central Sakata'], [N, 'The trading ships brought the culture of Kyoto here']],
    'yz-chokai': ['Mt. Chokai', 'The “Dewa Fuji”, rising from the sea',
      'Mt. Chokai rises straight from the Sea of Japan to 2,236 m and is called the “Dewa Fuji”. The rain and snow that fall on it come out many years later as springs at its foot, the lifeblood of Yuza.',
      [H, '2,236 m'], [N, 'Yuza is a town of Mt. Chokai’s spring water']],
    'yz-maruike': ['Maruike-sama', 'An emerald pond of spring water',
      'A mysterious pond at the foot of Mt. Chokai, filled by spring water alone. Its emerald surface seems to draw you in. In late autumn, salmon swim up the Ushiwatari River that runs beside it.',
      [W, 'At the foot of Mt. Chokai, Yuza Town'], [N, 'The pond itself is worshipped as a deity']],
    'yz-kamaiso': ['Kamaiso Beach', 'Mt. Chokai’s water, rising through the sand',
      'Cold water of around 10 °C wells up all over the sand of this beach in Fukura. It is groundwater from Mt. Chokai, and one of the highlights of the Chokai-Tobishima Geopark.',
      [W, 'Fukura, Yuza Town'], [S, 'A swimming beach in summer']],
    'yz-futami': ['Dewa Futami', 'Wedded rocks joined by a sacred rope',
      'Two rocks joined by a sacred rope, on the shore south of the Juroku Rakan Rocks. They are named after the similar wedded rocks of Futami in Ise. In May and August the sun sets right between them.',
      [W, 'Fukura, Yuza Town'], [N, 'Famous for sunsets']],
    'yz-rakan': ['Juroku Rakan Rocks', '22 Buddhist figures carved in the shore rocks',
      'Kankai, a priest of Kaizenji Temple in Fukura, vowed to honor the fishermen lost in the rough Sea of Japan and to pray for safety on the water. Over about five years from 1864, 22 Buddhist figures, including the sixteen rakan (disciples of the Buddha), were carved into the rocks. They are magnificent in the light of sunset.',
      [W, 'Fukura, Yuza Town (below the hilltop parking lot at the goal)'], [N, 'The goal of The Road to YUZA']]
  }; R13.sights.CARDS.forEach(function (c) { const e = C[c.id]; if (e) Object.assign(c, { ui: e[0], short: e[1], body: e[2], info: e.slice(3) }); }); }

  // ---------------------------------------------------------------- ご当地クイズ（選択肢は、1つめが正解）
  { const Q = {
    sg1: ['What early-summer fruit makes Sagae the “bright red town”?', ['Cherries', 'Apples', 'Grapes'], 'Sagae is cherry country. Michi-no-Eki Sagae is nicknamed “Cherry Land”.'],
    sg2: ['Which old temple in Sagae is said to date from the Nara period?', ['Jionji', 'Risshakuji (Yamadera)', 'Jakushoji'], 'The main hall of Jionji is an Important Cultural Property. Risshakuji is in Yamagata City and Jakushoji in Tendo.'],
    sg3: ['Which river runs from the foot of Mt. Gassan through Sagae to the Mogami River?', ['Sagae River', 'Aka River', 'Gakko River'], 'The Sagae Dam (Lake Gassan) lies upstream. The Aka River is in Tsuruoka and Mikawa, the Gakko River in Yuza.'],
    sg4: ['Which of the Dewa Sanzan mountains can you see west of Sagae?', ['Mt. Gassan', 'Mt. Chokai', 'Mt. Zao'], 'Mt. Gassan is one of the Dewa Sanzan, with Mt. Haguro and Mt. Yudono.'],
    oe1: ['What is the signature fruit of Oe?', ['La France pears', 'Watermelons', 'Melons'], 'Oe grows La France pears. They are ripened after picking and are ready when fragrant.'],
    oe2: ['What did Aterazawa, the center of Oe, prosper from?', ['Boats on the Mogami River', 'Kitamaebune ships', 'Hot springs'], 'Aterazawa was a landing for boats going up and down the Mogami River. The Kitamaebune called at Sakata.'],
    oe3: ['Which folk song is known for the call “Yoe sano maggasho”?', ['Mogami River Boat Song', 'Hanagasa Ondo', 'Mamurogawa Ondo'], 'It was sung by the boatmen of the Mogami River.'],
    oe4: ['From which park in Oe can you look down on a great bend of the Mogami River?', ['Tateyama Park', 'Kajo Park', 'Hiyoriyama Park'], 'Kajo Park is in Yamagata City and Hiyoriyama Park in Sakata.'],
    nw1: ['How high is the jet of the Lake Gassan Great Fountain?', ['112 m', '56 m', '200 m'], 'It is 112 m, after Route 112 and the height of the dam, and is said to be the highest in Japan.'],
    nw2: ['Which dam created Lake Gassan?', ['Sagae Dam', 'Gassan Dam', 'Zao Dam'], 'Lake Gassan is the reservoir of the Sagae Dam. The Gassan Dam and its lake are in Tsuruoka.'],
    nw3: ['What is the nickname of Gassan Road on Route 112?', ['Gassan Hanagasa Line', 'Zao Echo Line', 'Chokai Blue Line'], 'It is one of the 100 Selected Roads of Japan. The Zao Echo Line is on Mt. Zao and the Chokai Blue Line on Mt. Chokai.'],
    nw4: ['How high is Mt. Gassan?', ['1,984 m', '2,236 m', '1,841 m'], '2,236 m is Mt. Chokai, and 1,841 m is Mt. Kumano in the Zao range.'],
    gs1: ['Which mountain is NOT one of the Dewa Sanzan?', ['Mt. Chokai', 'Mt. Haguro', 'Mt. Yudono'], 'The Dewa Sanzan are Mt. Gassan, Mt. Haguro and Mt. Yudono.'],
    gs2: ['How many stone steps lead through the cedars of Mt. Haguro?', ['2,446', '1,015', '888'], '1,015 is the well-known number of steps at Yamadera (Risshakuji) in Yamagata City.'],
    gs3: ['Which National Treasure stands among the cedars of Mt. Haguro?', ['A five-story pagoda', 'A three-story pagoda', 'A two-story pagoda'], 'The Five-Story Pagoda of Mt. Haguro is a National Treasure.'],
    gs4: ['Before Gassan Road there was the Rokujurigoe Kaido. Which mountain did Edo-period pilgrims walk it to reach?', ['Mt. Yudono', 'Mt. Zao', 'Mt. Chokai'], 'The Rokujurigoe Kaido linked the inland area with Shonai, and led pilgrims to Mt. Yudono, the inner sanctuary of the Dewa Sanzan.'],
    mk1: ['Mikawa’s song says the town is “right in the middle” of where?', ['The Shonai Plain', 'The Yamagata Basin', 'The Shinjo Basin'], 'On clear days you can see Mt. Gassan and Mt. Chokai from the town.'],
    mk2: ['Mikawa’s song goes “____ in spring, gold in autumn”. Which flower is it?', ['Canola', 'Safflower', 'Sunflower'], 'Michi-no-Eki Shonai-Mikawa hosts the canola flower festival.'],
    mk3: ['Mikawa means “three rivers”. Which one is NOT among the three in the town’s song?', ['Mogami River', 'Aka River', 'Fujishima River'], 'The song names the Aka, the Fujishima and the Oyama.'],
    mk4: ['Which day-use hot spring is at Michi-no-Eki Shonai-Mikawa?', ['Nanohana Onsen Denden', 'Yunohama Onsen', 'Akayu Onsen'], 'Yunohama Onsen is on the coast of Tsuruoka, and Akayu Onsen is in Nanyo City.'],
    sn1: ['Which celebrated Meiji-era rice was born in Shonai Town?', ['Kamenoo', 'Tsuyahime', 'Haenuki'], 'Tsuyahime and Haenuki were bred later in Yamagata Prefecture.'],
    sn2: ['Shonai was the first town in Japan to sell electricity from what?', ['Wind power', 'Solar power', 'Geothermal power'], 'Large wind turbines stand among its rice paddies.'],
    sn3: ['Which statues greet you at the entrance of Michi-no-Eki Shonai?', ['Taro and Hanako the kappa', 'A dragon and its child', 'A crane and a turtle'], 'They come from a local legend of kappa, river creatures. Pat them on the head for good luck.'],
    sn4: ['Who was born in Kiyokawa, Shonai Town, and formed the Roshigumi in the last days of the shogunate?', ['Hachiro Kiyokawa', 'Ryoma Sakamoto', 'Shinsaku Takasugi'], 'Kiyokawa lies on the Mogami River. Basho and Yoshitsune are said to have passed through.'],
    ck1: ['Which mountain, towering over Yuza, is called the “Dewa Fuji”?', ['Mt. Chokai', 'Mt. Gassan', 'Mt. Zao'], 'Mt. Chokai is 2,236 m high and rises straight from the Sea of Japan.'],
    ck2: ['How many Buddhist figures are carved at the Juroku Rakan Rocks?', ['22', '16', '33'], 'The sixteen rakan, plus Shaka, Monju, Fugen and others, make 22.'],
    ck3: ['Who vowed to have the Juroku Rakan Rocks carved?', ['Kankai of Kaizenji Temple', 'Matsuo Basho', 'Uesugi Yozan'], 'He made his vow in 1864, to honor fishermen lost at sea and to pray for safety on the water.'],
    ck4: ['In which Yuza event do visitors in straw coats go from house to house on winter nights?', ['Amahage', 'Namahage', 'Kasedori'], 'Namahage is from Oga in Akita Prefecture, and Kasedori from Kaminoyama City.'],
    ck5: ['What wells up through the sand of Kamaiso Beach?', ['Groundwater from Mt. Chokai', 'Hot spring water', 'Sea water'], 'Cold water of around 10 °C rises all over the beach, a highlight of the Chokai-Tobishima Geopark.']
  }; Object.keys(R13.quiz.QUIZ).forEach(function (k) { R13.quiz.QUIZ[k].forEach(function (q) { const e = Q[q.id]; if (e) { q.q = e[0]; q.a = e[1]; q.note = e[2]; } }); }); }
})(typeof window !== 'undefined' ? window : globalThis);
