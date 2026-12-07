// 訪問営業アプリ：画面をこの端末に残して、すぐ・電波がなくても開けるようにする（build_web.js が版の番号を入れる）
// 新しい版は裏で用意し、画面の「新しい版があります。押して更新」で入れ替える
const VER = '75dd77d545c6';
const CACHE = 'houmon-' + VER;
const SHELL = ['index.html', 'manifest.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'icon-maskable-192.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => { if (!self.registration.active) return self.skipWaiting(); }));  // 初めてのときはすぐ使う
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('houmon-') && k !== CACHE).map((k) => caches.delete(k)))));
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;  // サーバー（Apps Script）とのやり取りは触らない
  if (r.mode === 'navigate') {
    // 画面は端末に残したものをすぐ出す（?k= などは無視）。無ければ取りに行く
    e.respondWith(caches.open(CACHE).then((c) => c.match('index.html')).then((m) => m || fetch(r)));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true })).then((m) => m || fetch(r)));
});
