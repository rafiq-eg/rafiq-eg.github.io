/* رفيق — عميل واحد للموقع: قياس الاستخدام + إشعارات الرسائل.
 *
 * التركيب:  <script src="rafiq-client.js" defer></script>   (قبل </body>)
 * في التطبيق (WebView):  <script>window.__RAFIQ_PLATFORM='app';window.__RAFIQ_VERSION='1.12.106';</script>
 *                        قبل تحميل الملف.
 */
(function () {
  /* التطبيق بيحمّل نفس الصفحة في WebView — لو التطبيق الأصلي شغال، العميل ده ما يشتغلش خالص
     (عشان مايتعدّدش القياس مرتين، ومايتسجّلش إشعارات مقروءة من غير ما تتعرض) */
  if (window.__RAFIQ_NATIVE) return;

  var EP = 'https://script.google.com/macros/s/AKfycbywkw4ErvOcH2xutxxII1qzQ_ZEddTVx2EctLIENAtRGl7r9Xvvc3jcfJpVuDXBuM24WA/exec';
  var KEY = '6di3Dgqsob9lKsXlr53VM371Ch57j7jE6rJVD2H6';
  var VAPID = 'BK4vrd_AtRsr5spkwkiesCnY3tx3AohofJDKLOGo1k3Cz3xBQGDywbGklIjGQAC_agvvgfMpH6kNJQhqIOlZwHI';
  var DEV_KEY = 'rafiq-dev-id', MSG_KEY = 'rafiq-msg-last';
  var BEAT = 60, IDLE_MS = 5 * 60000;

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  function deviceId() {
    var v = ls(DEV_KEY);
    if (!v) { v = 'd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); ls(DEV_KEY, v); }
    return v;
  }

  var DEV = deviceId();
  var SID = 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  var PLAT = (window.__RAFIQ_PLATFORM === 'app' || /rafiqapp/i.test(navigator.userAgent || '')) ? 'app' : 'web';
  var VER = String(window.__RAFIQ_VERSION || window.APP_VERSION || '');

  function post(body) {
    try {
      if (navigator.sendBeacon) {
        if (navigator.sendBeacon(EP, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return;
      }
    } catch (e) {}
    try {
      fetch(EP, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    } catch (e) {}
  }
  function postJson(body) {
    return fetch(EP, { method: 'POST', mode: 'cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.text(); }).then(function (t) { try { return JSON.parse(t); } catch (e) { return null; } });
  }
  function getJson(qs) {
    return fetch(EP + '?' + qs + '&t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.text(); }).then(function (t) { try { return JSON.parse(t); } catch (e) { return null; } });
  }

  /* ---------- ١) قياس الاستخدام ---------- */
  var acc = 0, lastTick = Date.now(), lastAct = Date.now(), started = false, timer = null;

  function send(ev, dur) {
    post(JSON.stringify({ key: KEY, t: 'track', device: DEV, sid: SID, plat: PLAT, ver: VER, ev: ev, dur: dur || 0, page: (location.pathname || '/').slice(0, 60) }));
  }
  function tick() {
    var t = Date.now();
    if (!document.hidden && (t - lastAct) < IDLE_MS) acc += (t - lastTick);
    lastTick = t;
  }
  function flush(ev) {
    tick();
    var s = Math.floor(acc / 1000);
    if (s > 0) { acc -= s * 1000; send(ev, s); }
  }
  function act() { lastAct = Date.now(); }

  ['mousedown', 'keydown', 'touchstart', 'scroll'].forEach(function (n) { window.addEventListener(n, act, { passive: true }); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flush('end');
    else { lastTick = Date.now(); act(); send('resume', 0); }
  });
  window.addEventListener('pagehide', function () { flush('end'); });
  window.addEventListener('beforeunload', function () { flush('end'); });

  function startTrack() {
    if (started) return;
    started = true; lastTick = Date.now(); act(); send('start', 0);
    timer = setInterval(function () { if (!document.hidden) flush('beat'); }, BEAT * 1000);
  }
  function stopTrack() { flush('end'); if (timer) { clearInterval(timer); timer = null; } started = false; }

  /* ---------- ٢) الرسائل + إشعارات النظام ---------- */
  var swReg = null;

  function showNotification(title, body, tag) {
    var opts = { body: body, tag: tag || 'rafiq', dir: 'rtl', lang: 'ar', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: location.href } };
    if (swReg && swReg.showNotification) { swReg.showNotification(title, opts); return; }
    try { if (window.Notification && Notification.permission === 'granted') new Notification(title, opts); } catch (e) {}
  }

  /* نفس تنضيف الـSW: السيرفر بيحط «رفيق » في أول النص، فالعنوان والجسم
     بيطلعوا متطابقين. العنوان يبقى اسم التطبيق والجسم نص الرسالة. */
  function notifyText(title, body) {
    var NAME = 'رفيق';
    var t = String(title == null ? '' : title).trim();
    var raw = String(body == null ? '' : body).trim();
    var b = raw;
    if (b.indexOf(NAME + ' ') === 0) b = b.slice(NAME.length + 1).trim();
    if (!t || t === raw || t === b || t === NAME + ' ' + b) t = NAME;
    return { title: t, body: b };
  }

  /* آخر رسالة عرضها FCM (الـSW وقت ما التطبيق في الخلفية، أو onMessage
     والصفحة مفتوحة). الـinbox poll بيقرا العلامة دي عشان مايعرضش نفس
     الرسالة تاني — كان بيطلع إشعارين لنفس النص. */
  var FCM_SHOWN_KEY = '/__rafiq_fcm_shown';

  function fcmShown() {
    try {
      return caches.open('rafiq-fcm-meta')
        .then(function (c) { return c.match(FCM_SHOWN_KEY); })
        .then(function (r) { return r ? r.json() : null; })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  function noteFcmShown(id, text) {
    try {
      var v = JSON.stringify({ id: String(id == null ? '' : id), text: String(text == null ? '' : text) });
      caches.open('rafiq-fcm-meta').then(function (c) {
        return c.put(FCM_SHOWN_KEY, new Response(v, { headers: { 'Content-Type': 'application/json' } }));
      }).catch(function () {});
    } catch (e) {}
  }

  function checkMessages() {
    if (navigator.onLine === false) return Promise.resolve();   /* أوفلاين: الفحص هيرجع مع حدث online */
    var since = Number(ls(MSG_KEY) || 0) || 0;
    return getJson('action=inbox&k=' + KEY + '&since=' + since + '&dev=' + encodeURIComponent(DEV)).then(function (d) {
      if (!d || !d.ok) return;
      var list = d.msgs || [];
      var latest = d.latest || since;
      if (!list.length) { ls(MSG_KEY, String(latest)); return; }
      /* أحدث رسالة بس هي اللي تظهر كإشعار (الباقي بيتعلّم مقروء) */
      var last = list[list.length - 1];
      return fcmShown().then(function (shown) {
        var dup = !!(shown && ((shown.id && String(shown.id) === String(last.id)) ||
                               (shown.text && shown.text === String(last.text || ''))));
        /* لو FCM عرضها، ما نعرضهاش تاني */
        if (!dup) { var cl = notifyText('رفيق', last.text); showNotification(cl.title, cl.body, 'rafiq-msg-' + last.id); }
        ls(MSG_KEY, String(latest));
        list.forEach(function (m) {
          post(JSON.stringify({ key: KEY, t: 'seen', id: m.id, device: DEV, plat: PLAT }));
        });
      });
    });
  }

  /* ===== FCM (فايربيز) — توكن حقيقي من السيرفر =====
     بيربط على Service Worker بنطاق منفصل عشان مايتعارضش مع sw.js بتاع
     الموقع. الـWeb Push القديم (enablePush تحت) بيفضل شغال كاحتياطي. */
  var FCM_CFG = {
    apiKey: 'AIzaSyB1Kw4DRQJvaltQLjLNJyW2WUmrehmSEt8',
    authDomain: 'rafiq-eg-bc0d8.firebaseapp.com',
    projectId: 'rafiq-eg-bc0d8',
    storageBucket: 'rafiq-eg-bc0d8.firebasestorage.app',
    messagingSenderId: '990988662906',
    appId: '1:990988662906:web:f4bfbe3f999ae9e44f23c3'
  };
  var FCM_VAPID = 'BGlBMsbkul8ozrh41VNcPONU0tR2OOP9BGhQXve_eGW9P1Z85w6pH8YuhAzuL7nKMGWiRF1Ucoc8NsldTSD_ieo';
  var FCM_SCOPE = '/firebase-cloud-messaging-push-scope';
  var FCM_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var fcmReady = null;

  function loadSdk(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('sdk')); };
      document.head.appendChild(s);
    });
  }

  /* معرّف الجهاز لازم يبقى متاح للـService Worker بتاع FCM (ماعندهوش
     localStorage) عشان لما المستخدم يدوس على الإشعار يبعت «seen» بالجهاز الصح. */
  function shareDeviceWithSw() {
    try {
      if (!('caches' in window)) return;
      caches.open('rafiq-fcm-meta').then(function (c) {
        return c.put('/__rafiq_device', new Response(String(DEV), { headers: { 'Content-Type': 'text/plain' } }));
      }).catch(function () {});
    } catch (e) {}
  }

  function fcmInit() {
    if (fcmReady) return fcmReady;
    if (!('serviceWorker' in navigator) || !('Notification' in window) || !window.isSecureContext) {
      fcmReady = Promise.resolve(false);
      return fcmReady;
    }
    shareDeviceWithSw();
    fcmReady = navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: FCM_SCOPE })
      .then(function (reg) {
        return loadSdk(FCM_SDK + 'firebase-app-compat.js')
          .then(function () { return loadSdk(FCM_SDK + 'firebase-messaging-compat.js'); })
          .then(function () { return reg; });
      })
      .then(function (reg) {
        var app = (window.firebase.apps && window.firebase.apps.length) ? window.firebase.app() : window.firebase.initializeApp(FCM_CFG);
        var msg = window.firebase.messaging(app);
        /* الصفحة مفتوحة: FCM مابيبعتش للـSW وقتها، فبنعرض الإشعار هنا مرة واحدة */
        try {
          msg.onMessage(function (p) {
            var n = (p && p.notification) || {};
            var dd = (p && p.data) || {};
            var cl = notifyText(n.title || dd.title || 'رفيق', n.body || dd.body || '');
            if (!cl.body) return;
            noteFcmShown(dd.id, cl.body);
            showNotification(cl.title, cl.body, 'rafiq-fcm-' + (dd.id || Date.now()));
          });
        } catch (e) {}
        return msg.getToken({ vapidKey: FCM_VAPID, serviceWorkerRegistration: reg });
      })
      .then(function (token) {
        if (!token) return false;
        ls('rafiq-fcm-token', token);
        return postJson({ key: KEY, t: 'token', device: DEV, plat: PLAT, ver: VER, token: token })
          .then(function () { return true; }, function () { return false; });
      })
      .catch(function () { return false; });
    return fcmReady;
  }
  window.RafiqFcm = { init: fcmInit };

  /* القناة القديمة (Web Push) اتقفلت: FCM بس هو اللي بيوصل إشعارات الموقع.
     كان الجهاز بيسجّل الاتنين، فالسيرفر يبعت لنفس الرسالة مرتين على نفس
     الموبايل. الدالة دي بقت بتطلب الإذن (لو لسه محتاج) وبعدها تنادي FCM،
     وبتلغي أي اشتراك Web Push قديم متسجّل على الجهاز. */
  function enablePush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(false);
    return navigator.serviceWorker.register('sw.js').then(function (reg) {
      swReg = reg;
      return Notification.requestPermission();
    }).then(function (perm) {
      if (perm !== 'granted') return false;
      try {
        swReg.pushManager.getSubscription().then(function (sub) {
          if (sub) { try { sub.unsubscribe(); } catch (e) {} }
        }).catch(function () {});
      } catch (e) {}
      try { fcmInit(); } catch (e) {}
      return true;
    }).catch(function () { return false; });
  }

  function permissionGranted() { return ('Notification' in window) && Notification.permission === 'granted'; }

  function boot() {
    startTrack();
    checkMessages();
    /* كل ٥ ثواني والتاب ظاهر بس (نفس إيقاع التطبيق)؛ ولما التاب يرجع أو النت
       يرجع، فحص فوري. لما التاب يبقى في الخلفية مفيش أي طلب. */
    setInterval(function () { if (!document.hidden) checkMessages(); }, 5000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkMessages(); });
    window.addEventListener('online', function () { checkMessages(); });
    window.addEventListener('focus', function () { if (!document.hidden) checkMessages(); });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(function (reg) { swReg = reg; }).catch(function () {});
    }
    if (permissionGranted()) enablePush();
    else if ('Notification' in window && Notification.permission === 'default') {
      /* لسه ما اتقررش: بنطلبه عند أول لمسة من المستخدم (المتصفحات بترفض
         طلب الإذن من غير لمسة). لو الصفحة فيها p63 هو اللي بيتولى، الطلب
         التاني بيبقى بلا أثر لأن الإذن بيكون اتقرر. */
      var askOnce = function () {
        window.removeEventListener('pointerdown', askOnce, true);
        window.removeEventListener('keydown', askOnce, true);
        if (Notification.permission === 'default') { try { enablePush(); } catch (e) {} }
      };
      window.addEventListener('pointerdown', askOnce, true);
      window.addEventListener('keydown', askOnce, true);
    }
    /* FCM: بعد إذن الإشعارات، وبعد ما الصفحة تهدى شوية */
    setTimeout(function () {
      if (permissionGranted()) { try { fcmInit(); } catch (e) {} }
    }, 1500);
  }

  window.RafiqClient = {
    start: startTrack, stop: stopTrack, device: DEV, platform: PLAT,
    enablePush: enablePush, checkMessages: checkMessages, permissionGranted: permissionGranted
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
