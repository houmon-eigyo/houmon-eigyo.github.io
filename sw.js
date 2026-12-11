// 訪問営業アプリ：画面をこの端末に残して、すぐ・電波がなくても開けるようにする（build_web.js が版の番号を入れる）
// 新しい版は裏で用意し、画面の「新しい版があります。押して更新」で入れ替える
const VER = '3ad5a528267e';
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

// お知らせ：中身なしで届くので、サーバーに文面と「今日まだ報告していない数」を取りに行ってから出す
const API = 'https://script.google.com/macros/s/AKfycbz-rINy4RadVxikCMQM3QEPN-HFzZ4bo3OlkJW2sjoKM77E1ZNQcjZnokmEoYbgsh_e/exec';
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let m = { title: '訪問営業', body: '訪問予定が更新されました。アプリを開いて確かめてください。' };
    try {
      const r = await (await caches.open('hk-key')).match('k');
      const k = r ? await r.text() : '';
      if (k) {
        const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'api_pushMsg', args: [k] }) });
        const v = await res.json();
        if (v && v.ok && v.ok.title) m = v.ok;
      }
    } catch (x) { /* 文面が取れなくても、お知らせは出す */ }
    try { if (self.navigator.setAppBadge && typeof m.n === 'number') await (m.n ? self.navigator.setAppBadge(m.n) : self.navigator.clearAppBadge()); } catch (x) {}
    await self.registration.showNotification(m.title, { body: m.body, icon: 'icon-192.png', tag: 'houmon', renotify: true, data: { url: './?go=plans' } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => {
    for (const c of L) { if ('focus' in c) { c.postMessage('refresh'); return c.focus(); } }
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});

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
