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
  noteFcmShown(d.id, body);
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

/* ===== الضغط على الإشعار =====
   بنعلّم الرسالة «مقروءة» على السيرفر عشان اللوحة تعدّها فتحت على الموقع.
   الـService Worker ماعندهوش وصول لـlocalStorage، فالصفحة بتكتب معرّف الجهاز
   في كاش اسمه rafiq-fcm-meta بمفتاح /__rafiq_device، والـSW بيقراه من هنا. */
var ENDPOINT = 'https://script.google.com/macros/s/AKfycbywkw4ErvOcH2xutxxII1qzQ_ZEddTVx2EctLIENAtRGl7r9Xvvc3jcfJpVuDXBuM24WA/exec';
var APP_KEY = '6di3Dgqsob9lKsXlr53VM371Ch57j7jE6rJVD2H6';

/* بنعلّم إن FCM عرض الرسالة دي، عشان الـinbox poll في الصفحة مايعرضهاش
   تاني (كان خالد بيشوف نفس النص مرتين). العلامة في نفس الكاش اللي فيه
   معرّف الجهاز، فالصفحة والـSW بيشوفوا نفس الحاجة. */
function noteFcmShown(id, text) {
  try {
    var v = JSON.stringify({ id: String(id == null ? '' : id), text: String(text == null ? '' : text) });
    caches.open('rafiq-fcm-meta').then(function (c) {
      return c.put('/__rafiq_fcm_shown', new Response(v, { headers: { 'Content-Type': 'application/json' } }));
    }).catch(function () {});
  } catch (e) {}
}

function deviceFromCache() {
  return caches.open('rafiq-fcm-meta')
    .then(function (c) { return c.match('/__rafiq_device'); })
    .then(function (r) { return r ? r.text() : ''; })
    .catch(function () { return ''; });
}

function markSeen(id) {
  if (!id) return Promise.resolve(false);
  return deviceFromCache().then(function (dev) {
    var q = ENDPOINT + '?action=seen&k=' + APP_KEY + '&id=' + encodeURIComponent(id) +
      '&d=' + encodeURIComponent(dev || '') + '&pl=web&t=' + Date.now();
    return fetch(q, { mode: 'no-cors', cache: 'no-store' })
      .then(function () { return true; }, function () { return false; });
  }).catch(function () { return false; });
}

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var d = event.notification.data || {};
  var url = d.url || '/';
  event.waitUntil(Promise.all([
    markSeen(d.id || ''),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].url.indexOf(self.location.origin) === 0) { cs[i].focus(); return; }
      }
      return self.clients.openWindow(url);
    })
  ]));
});
