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

  function checkMessages() {
    if (navigator.onLine === false) return Promise.resolve();   /* أوفلاين: الفحص هيرجع مع حدث online */
    var since = Number(ls(MSG_KEY) || 0) || 0;
    return getJson('action=inbox&k=' + KEY + '&since=' + since).then(function (d) {
      if (!d || !d.ok) return;
      var list = d.msgs || [];
      var latest = d.latest || since;
      if (!list.length) { ls(MSG_KEY, String(latest)); return; }
      /* أحدث رسالة بس هي اللي تظهر كإشعار (الباقي بيتعلّم مقروء) */
      var last = list[list.length - 1];
      showNotification('رفيق', last.text, 'rafiq-msg-' + last.id);
      ls(MSG_KEY, String(latest));
      list.forEach(function (m) {
        post(JSON.stringify({ key: KEY, t: 'seen', id: m.id, device: DEV, plat: PLAT }));
      });
    });
  }

  function enablePush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(false);
    return navigator.serviceWorker.register('sw.js').then(function (reg) {
      swReg = reg;
      return Notification.requestPermission();
    }).then(function (perm) {
      if (perm !== 'granted') return false;
      return swReg.pushManager.getSubscription().then(function (sub) {
        if (sub) return sub;
        var raw = atob(VAPID.replace(/-/g, '+').replace(/_/g, '/'));
        var buf = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
        return swReg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: buf });
      });
    }).then(function (sub) {
      if (!sub) return false;
      return postJson({ key: KEY, t: 'sub', endpoint: sub.endpoint, keys: { p256dh: sub.toJSON().keys.p256dh, auth: sub.toJSON().keys.auth }, device: DEV, plat: PLAT, ver: VER }).then(function () { return true; });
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
  }

  window.RafiqClient = {
    start: startTrack, stop: stopTrack, device: DEV, platform: PLAT,
    enablePush: enablePush, checkMessages: checkMessages, permissionGranted: permissionGranted
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
