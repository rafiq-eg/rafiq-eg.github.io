/* رفيق — Service Worker لإشعارات FCM على الموقع.
   نطاقه منفصل (/firebase-cloud-messaging-push-scope) عشان مايتعارضش مع sw.js
   بتاع الموقع (الكاش والأوفلاين والـWeb Push القديم). FCM بيربط التوكن
   بالـregistration دي بالتحديد، فالـsw.js بتاع الموقع بيفضل زي ما هو. */
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyB1Kw4DRQJvaltQLjLNJyW2WUmrehmSEt8',
  authDomain: 'rafiq-eg-bc0d8.firebaseapp.com',
  projectId: 'rafiq-eg-bc0d8',
  storageBucket: 'rafiq-eg-bc0d8.firebasestorage.app',
  messagingSenderId: '990988662906',
  appId: '1:990988662906:web:f4bfbe3f999ae9e44f23c3'
});

var messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
  var n = (payload && payload.notification) || {};
  var d = (payload && payload.data) || {};
  var title = n.title || d.title || 'رفيق';
  var body = n.body || d.body || '';
  if (!body) return;
  return self.registration.showNotification(title, {
    body: body,
    dir: 'rtl',
    lang: 'ar',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'rafiq-fcm-' + (d.id || Date.now()),
    data: { url: '/' }
  });
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].url.indexOf(self.location.origin) === 0) { cs[i].focus(); return; }
    }
    return self.clients.openWindow(url);
  }));
});
