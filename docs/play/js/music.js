/* music.js — BGM「山形たびめぐり音楽帳」の紹介と、YouTube へのリンク（制作・発信：山形イベログ）。
   ゲーム自体は通信しない。リンクは端末の YouTube アプリまたはブラウザで開く。 */
(function (G) {
  'use strict';
  const JE = (G.R13 && G.R13.JE) || function (ja) { return ja; };      // 画面の言葉：JE('日本語', 'English')（i18n.js）
  const R13 = G.R13 = G.R13 || {};
  const CHANNEL = { name: JE('山形イベログ', 'Yamagata Evelog'), handle: '@ymgt_evelog', url: 'https://www.youtube.com/@ymgt_evelog' };
  const PLAYLIST = { name: JE('山形たびめぐり音楽帳', 'Yamagata Journey Songbook'), url: 'https://www.youtube.com/playlist?list=PLCg-62_Qkruc' };
  // 市町村ソングの MV（ルートの並び順。自治体ソング／山形たびめぐり音楽帳_R112ピックアップ.xlsx より）
  const MV = {
    yamagata:  'https://www.youtube.com/watch?v=MbpH4DH5yM0',   // やまがた日和（びより）
    yamanobe:  'https://www.youtube.com/watch?v=dZNt319QBlc',   // やまのべ☆おもしゃいソング
    nakayama:  'https://www.youtube.com/watch?v=E9RrnUKMSb4',   // ぐるっと！なかやま四季めぐり
    sagae:     'https://www.youtube.com/watch?v=ZKvXWhviSvg',   // まるごと♡さがえ日和
    oe:        'https://www.youtube.com/watch?v=k8UdD68sYeI',   // おおえ日和（びより）
    nishikawa: 'https://www.youtube.com/watch?v=ORnZXndRHeQ',   // にしかわわくわくソング
    tsuruoka:  'https://www.youtube.com/watch?v=VDXssh_9u30',   // つかるつるおか！
    mikawa:    'https://www.youtube.com/watch?v=UfwkupmFsqU',   // なかなかやるでしょ！三川町
    shonai:    'https://www.youtube.com/watch?v=C_3ZHzd9QoM',   // りゅうっと！庄内町
    sakata:    'https://www.youtube.com/watch?v=mYGgygK9GnU',   // さかたさんぽ
    yuza:      'https://www.youtube.com/watch?v=YZm7iDWLaGA'    // 遊佐パラダイス
  };
  const TITLE = {
    yamagata: 'やまがた日和（びより）', yamanobe: 'やまのべ☆おもしゃいソング', nakayama: 'ぐるっと！なかやま四季めぐり', sagae: 'まるごと♡さがえ日和',
    oe: 'おおえ日和（びより）', nishikawa: 'にしかわわくわくソング', tsuruoka: 'つかるつるおか！', mikawa: 'なかなかやるでしょ！三川町',
    shonai: 'りゅうっと！庄内町', sakata: 'さかたさんぽ', yuza: '湧く湧く！ゆざパラダイス'
  };
  // このアプリのプライバシーポリシー（GitHub Pages）
  const SITE = 'https://ymgtevelog.github.io/road_yuza/';
  const PRIVACY = SITE + JE('privacy.html', 'privacy.html#en');
  // 開いてよいリンク（YouTube と、このアプリの GitHub Pages・リポジトリのみ）
  function allowed(url) { return /^https:\/\/(www\.|m\.)?youtube\.com\/[^\s"'<>]*$/.test(url) || /^https:\/\/youtu\.be\/[^\s"'<>]*$/.test(url) ||
    /^https:\/\/(ymgtevelog\.github\.io|github\.com\/ymgtevelog)\/(road_yuza|yamagata_r13)(\/[^\s"'<>]*)?$/.test(url); }
  // 外部アプリで開く。Android はホスト経由、ブラウザは新しいタブ。
  function open(url) {
    if (!allowed(url)) return false;
    const host = G.AndroidHost;
    if (host && host.openUrl) { try { return host.openUrl(url) !== false; } catch (e) { return false; } }
    try { const w = G.open(url, '_blank', 'noopener'); return !!w || true; } catch (e) { return false; }
  }
  const AREA = { yamagata: JE('村山', 'Murayama'), yamanobe: JE('村山', 'Murayama'), nakayama: JE('村山', 'Murayama'), sagae: JE('村山', 'Murayama'), oe: JE('村山', 'Murayama'), nishikawa: JE('村山', 'Murayama'),
    tsuruoka: JE('庄内', 'Shonai'), mikawa: JE('庄内', 'Shonai'), shonai: JE('庄内', 'Shonai'), sakata: JE('庄内', 'Shonai'), yuza: JE('庄内', 'Shonai') };
  const TUTORIAL = 'https://www.youtube.com/watch?v=6t1lnP3KmEM';   // 操作説明の動画（約90秒）。タイトル画面・遊び方（index.html）と、紹介ページ（site/road_yuza/）も同じ動画
  R13.music = { SITE: SITE, TITLE: TITLE, CHANNEL: CHANNEL, PLAYLIST: PLAYLIST, PRIVACY: PRIVACY, TUTORIAL: TUTORIAL, MV: MV, AREA: AREA, allowed: allowed, open: open };
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
