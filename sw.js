/* رفيق — Service Worker: إشعارات النظام + استقبال Push */
var EP = 'https://script.google.com/macros/s/AKfycbywkw4ErvOcH2xutxxII1qzQ_ZEddTVx2EctLIENAtRGl7r9Xvvc3jcfJpVuDXBuM24WA/exec';
var KEY = '6di3Dgqsob9lKsXlr53VM371Ch57j7jE6rJVD2H6';

self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  event.waitUntil(
    fetch(EP + '?action=inbox&k=' + KEY + '&since=0&t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var list = (d && d.msgs) || [];
        if (!list.length) return;
        var m = list[list.length - 1];
        return self.registration.showNotification('رفيق', {
          body: m.text,
          tag: 'rafiq-msg-' + m.id,
          dir: 'rtl',
          lang: 'ar',
          icon: 'icon-192.png',
          badge: 'icon-192.png',
          data: { url: '/' }
        });
      })
      .catch(function () {})
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf(self.location.origin) === 0) { cs[i].focus(); return; } }
      return self.clients.openWindow(url);
    })
  );
});
