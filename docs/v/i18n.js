/* i18n.js — 画面の言語（日本語・英語）。いちばん先に読み込む。
   ・はじめは端末の言語に合わせる（日本語の端末は日本語、そのほかは英語）。タイトルの 🌐 と設定の「言語」で変えられる。
   ・変わるのは画面の文字だけ。車・バス・トラックの絵、看板・標識・店の名前など、景色の中の日本語はそのまま。
   ・プログラムの中の言葉は JE('日本語', 'English')、index.html の言葉は data-en="English" と、日本語の隣に英語を書く。
     地名・道の駅・名所カード・クイズ・車窓の案内など、表になっている言葉の英語は lang-en.js にまとめてある。
   ・日本語の文を直したら、隣の英語も直す。tests/i18n.test.js が、英語にした画面に日本語や、はみ出した文字が残っていないかを調べる。 */
(function (G) {
  'use strict';
  const R13 = G.R13 = G.R13 || {}, KEY = 'rty.settings.v1', web = typeof window !== 'undefined' && !!G.document;
  const host = G.AndroidHost && typeof G.AndroidHost.storageGet === 'function' ? G.AndroidHost : null;
  function read() { let s = null; try { s = host ? host.storageGet(KEY) : null; } catch (e) { } try { s = s || G.localStorage.getItem(KEY); } catch (e) { } try { return JSON.parse(s) || {}; } catch (e) { return {}; } }
  function write(v) { const s = JSON.stringify(Object.assign(read(), { lang: v })); try { if (host) host.storageSet(KEY, s); } catch (e) { } try { G.localStorage.setItem(KEY, s); } catch (e) { } }
  // 'auto'（端末に合わせる）・'ja'・'en' から、いま使う言語を決める
  function resolve(c) { return c === 'ja' || c === 'en' ? c : (/^ja\b/i.test((G.navigator && G.navigator.language) || '') ? 'ja' : 'en'); }

  let lang = 'ja';                                            // Node での計算の試験は日本語（R13_LANG で変えられる）
  if (web) {
    const q = /[?&]lang=(ja|en)\b/.exec(G.location.search || '');      // 紹介ページの「Play in English」など。選んだことにして覚える
    if (q) { write(q[1]); try { G.history.replaceState(null, '', G.location.pathname + G.location.hash); } catch (e) { } }
    lang = q ? q[1] : resolve(read().lang);
  } else if (G.R13_LANG) lang = G.R13_LANG;

  const en = lang === 'en';
  R13.lang = lang; R13.en = en;
  R13.JE = en ? function (ja, e) { return e; } : function (ja) { return ja; };
  // 名前：景色の看板にも使う日本語の name はそのままにして、画面に出すときだけ英語の ui を使う
  R13.nm = function (o) { return (o && o.ui) || (o ? o.name : ''); };
  R13.nmFull = function (r) { return r.uiFull || r.name + (r.muni || ''); };       // 市・町まで（鶴岡市 / Tsuruoka City）

  // 言語を変える：設定に残して、読み込み直す（変わらないときは何もしない）
  R13.setLang = function (c) { if (resolve(c) === lang) return false; try { G.location.reload(); } catch (e) { } return true; };

  if (web) {
    try { if (G.AndroidHost && G.AndroidHost.setLang) G.AndroidHost.setLang(lang); } catch (e) { }      // 共有の画面など、アプリ側の文も同じ言語に
    const d = G.document; d.documentElement.lang = lang; d.documentElement.classList.toggle('en', en);
    if (en) {
      d.querySelectorAll('[data-en]').forEach(function (e) { e.innerHTML = e.getAttribute('data-en'); });
      ['aria-label', 'placeholder', 'title'].forEach(function (a) { d.querySelectorAll('[data-en-' + a + ']').forEach(function (e) { e.setAttribute(a, e.getAttribute('data-en-' + a)); }); });
    }
  }
  if (typeof module !== 'undefined') module.exports = R13;
})(typeof window !== 'undefined' ? window : globalThis);
