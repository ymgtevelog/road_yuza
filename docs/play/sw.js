/* The Road to YUZA ブラウザ版の service worker：一度開いたファイルを端末に保存し、電波がなくても遊べるようにする。
   版が変わると CACHE の名前が変わり、古い保存は消える。 */
const CACHE = 'rty-1.0.0-202612272130';
const CORE = ["./", "css/style.css", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "js/ambience.js", "js/audio-engine.js", "js/audio.js", "js/bodykit.js", "js/bus-view.js", "js/bus.js", "js/canopy-data.js", "js/cargo-view.js", "js/cargo.js", "js/carmodel.js", "js/city-hero.js", "js/city-karaoke.js", "js/city.js", "js/crossroads-view.js", "js/crossroads.js", "js/data-control.js", "js/events-audio.js", "js/events-view.js", "js/events.js", "js/finale.js", "js/flora-data.js", "js/flora.js", "js/game.js", "js/garage.js", "js/gassan.js", "js/ghost.js", "js/i18n.js", "js/imoni-view.js", "js/imoni.js", "js/journey.js", "js/landscape.js", "js/lang-en.js", "js/music.js", "js/nature.js", "js/night.js", "js/npcmodels.js", "js/parked.js", "js/postfx.js", "js/qr.js", "js/quiz.js", "js/radar.js", "js/records.js", "js/renderer.js", "js/replay.js", "js/roadside.js", "js/roadwork-view.js", "js/roadwork.js", "js/route-data.js", "js/seasonal.js", "js/sights.js", "js/signplan.js", "js/simulation.js", "js/skyline.js", "js/terrain-data.js", "js/timeofday.js", "js/town-data.js", "js/townscape.js", "js/traffic-rules.js", "js/train.js", "js/trial.js", "js/vendor/qrcode-generator.js", "js/verify-code.js", "js/visuals.js", "js/web-host.js", "js/wildlife.js", "js/wind-view.js", "lib/three.min.js", "manifest.webmanifest", "sights/photos.js"];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('rty-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 音声は Range 要求で読まれることがあるため、保存済みならそのまま返し、なければ通常どおり読み込んで保存する
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit && !req.headers.get('range')) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') c.put(req, res.clone());
        return res;
      }).catch(function () { return hit || (req.mode === 'navigate' ? c.match('./index.html') : Response.error()); });
    });
  }));
});
