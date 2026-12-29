/* الأذان في المتصفح — صوت حقيقي بدل رسالة «متاح على الهاتف فقط»
   ------------------------------------------------------------------
   التطبيق بيشغّل الأذان من الخدمة الأصلية (Android)، والويب مكانش فيه أي
   صوت. الملف ده بيوصّل الصوت في المتصفح بثلاث حدود معروفة ومقبولة:
   ١) المتصفح بيرفض أي تشغيل صوت قبل تفاعل من المستخدم، فبنفتح القفل بتشغيل
      مكتوم ثم إيقاف عند أول لمسة (unlock).
   ٢) المؤقّت بيشتغل والموقع مفتوح بس؛ لو التاب اتقفل مفيش صوت — ده قيد
      المتصفح نفسه ومش بنحاول نلف حوله.
   ٣) لو التاب في الخلفية بنضيف إشعار نصي (Notification API) كخط إضافي.
*/
(function () {
  'use strict';
  var A = App._;

  /* ملفات الأذان: واحد لكل صوت في الإعدادات (نفس ترتيب ADHANS في p7-notes) */
  var FILES = {
    1: 'audio/adhan1.mp3',
    2: 'audio/adhan2.mp3',
    3: 'audio/adhan3.mp3',
    4: 'audio/adhan4.mp3',
    5: 'audio/adhan5.mp3',
    6: 'audio/adhan6.mp3',
    7: 'audio/adhan7.mp3',
    8: 'audio/adhan8.mp3',
    9: 'audio/adhan9.mp3',
    10: 'audio/adhan10.mp3',
    11: 'audio/adhan11.mp3',
    12: 'audio/adhan12.mp3',
    13: 'audio/adhan13.mp3'
  };

  var el = null;           /* عنصر <audio> واحد بيتعاد استخدامه */
  var unlocked = false;    /* المتصفح سمح بالتشغيل بعد تفاعل */
  var manual = false;      /* فيه أذان بيتشغّل دلوقتي بأمر صريح */
  var lastKey = '';        /* 'صلاة|وقت' لآخر أذان اتشغّل، عشان ما يتكررش */
  var tickTimer = null;
  var fireTimer = null;

  function settings() { return A.state().settings || {}; }

  function srcFor(id) { return FILES[id] || FILES[1]; }

  function audio() {
    if (!el) {
      el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      /* الملفات بتتحمّل من كاش الـSW، فالتشغيل بيشتغل أوفلاين بعد أول مرة */
      try { el.crossOrigin = null; } catch (e) {}
      /* لو الصوت اتوقف من بره التطبيق (زرار إيقاف الوسائط أو سحب الإشعار)
         بنعتبر الأذان خلص، فمافيش استئناف تلقائي */
      el.addEventListener('pause', function () { if (manual) manual = false; });
      el.addEventListener('ended', function () { manual = false; });
    }
    return el;
  }

  /* ---------- تشغيل بصوت الويب ----------
     الأذان بيتشغّل بـAudioContext بدل عنصر <audio>، لأن كروم على أندرويد بيعمل
     إشعار «مشغل وسائط» لأي <audio> شغال في الخلفية، وده اللي كان بيطلع لخالد
     ومش بيتحكم فيه. الصوت من Web Audio مالوش إشعار وسائط، فالإشعار الوحيد
     اللي بيظهر هو إشعارنا العادي اللي فيه زرار «إيقاف الأذان». */
  var actx = null, srcNode = null, bufs = {};

  function ctxGet() {
    if (actx) return actx;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { actx = new C({ sampleRate: 22050, latencyHint: 'playback' }); }
      catch (e) { actx = new C(); }
    } catch (e) { actx = null; }
    return actx;
  }

  /* بيرجّع true = شغّل، false = مفيش Web Audio، null = الملف لسه بيتحمّل */
  function playBuf(src) {
    var ctx = ctxGet();
    if (!ctx) return false;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    if (!bufs[src]) return null;
    try {
      if (srcNode) { try { srcNode.stop(); } catch (e) {} srcNode = null; }
      var node = ctx.createBufferSource();
      node.buffer = bufs[src];
      node.connect(ctx.destination);
      node.onended = function () { if (srcNode === node) { srcNode = null; manual = false; } };
      srcNode = node;
      node.start(0);
      return true;
    } catch (e) { return false; }
  }

  function loadBuf(src, cb) {
    var ctx = ctxGet();
    if (!ctx) { cb(false); return; }
    if (bufs[src]) { cb(true); return; }
    try {
      fetch(src, { cache: 'force-cache' }).then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) {
          return new Promise(function (res, rej) {
            try { ctx.decodeAudioData(ab, res, rej); } catch (e) { rej(e); }
          });
        })
        .then(function (b) { bufs[src] = b; cb(true); })
        .catch(function () { cb(false); });
    } catch (e) { cb(false); }
  }

  /* ---------- فتح قفل الصوت ----------
     أول تفاعل حقيقي من المستخدم بنشغّل الملف مكتوم لجزء من الثانية ونوقفه؛
     بعد كده المتصفح بيعتبر إن الصفحة «سمعت صوت بتفاعل» وبيسمح بالتشغيل
     التلقائي في نفس العنصر. بنعيد المحاولة مع كل لمسة لحد ما تنجح. */
  function unlock() {
    if (unlocked) return;
    /* Web Audio: أول لمسة بتفتح الـAudioContext، وبعدها التشغيل التلقائي مسموح */
    var ctx = ctxGet();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') ctx.resume();
        unlocked = true;
        return;
      } catch (e) {}
    }
    var a = audio();
    var want = srcFor(settings().adhanSound);
    if (!a.src || a.src.indexOf(want) < 0) a.src = want;
    a.muted = true;
    var p;
    try { p = a.play(); } catch (e) { a.muted = false; return; }
    if (p && p.then) {
      p.then(function () {
        /* لو المستخدم طلب أذان في نفس اللحظة، منقفلهوش: القفل بيتقفل بالصوت
           المكتوم بس، والأذان الحقيقي بيكمّل */
        if (!manual) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
        a.muted = false;
        unlocked = true;
      }).catch(function () {
        a.muted = false;   /* لسه محتاجين لمسة تانية */
      });
    } else {
      try { a.pause(); a.currentTime = 0; } catch (e) {}
      a.muted = false;
      unlocked = true;
    }
  }

  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, unlock, { passive: true, capture: true });
  });

  /* ---------- الإشعار (خط إضافي، مش أساس) ---------- */
  function askNotif() {
    try {
      if (!window.Notification || Notification.permission !== 'default') return;
      Notification.requestPermission();
    } catch (e) {}
  }

  /* إشعار عادي فيه زرار إيقاف. أزرار الإشعارات في الويب بتشتغل من الـService
     Worker بس (Notification العادي مابيدعمهاش)، فبنبعت الطلب للـworker وهو
     اللي بيعرضه. سحب الإشعار أو ضغط الزرار بيرجّع رسالة للصفحة توقف الصوت. */
  function notify(title, body, stopLabel) {
    try {
      if (!window.Notification || Notification.permission !== 'granted') return;
      if (!document.hidden) return;   /* الشاشة مفتوحة: الصوت كفاية */
      var ctrl = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (ctrl && ctrl.postMessage) {
        ctrl.postMessage({ type: 'soundNotify', title: title, body: body, stopLabel: stopLabel || 'إيقاف الصوت' });
        return;
      }
      var n = new Notification(title, { body: body, icon: 'icons/icon-192.png', tag: 'rafiq-sound' });
      n.onclose = function () { try { stop(); } catch (e) {} };
      setTimeout(function () { try { n.close(); } catch (e) {} }, 60000);
    } catch (e) {}
  }
  /* الـworker بيقولنا إن المستخدم داس «إيقاف» أو سحب الإشعار */
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        var d = ev.data || {};
        if (d.type === 'soundStop') { try { stop(); } catch (e) {} }
      });
    }
  } catch (e) {}

  /* ---------- التشغيل ---------- */
  function playSrc(src, why) {
    manual = true;
    var started = playBuf(src);
    if (started !== false) {
      if (started === null) {
        /* أول مرة: الملف بيتحمّل ويتفكّ، وبعدها بيشتغل لو المستخدم ما وقفش */
        loadBuf(src, function (ok) { if (ok && manual) playBuf(src); });
      }
      if (why === 'time' || why === 'remind') unlocked = true;
      return true;
    }
    var a = audio();
    if (!a.src || a.src.indexOf(src) < 0) a.src = src;
    a.muted = false;
    try { a.currentTime = 0; } catch (e) {}
    var p;
    try { p = a.play(); } catch (e) { return false; }
    if (p && p.catch) {
      p.catch(function () {
        /* المتصفح رفض: إما لسه مفيش تفاعل، أو الملف مش موجود */
        A.toast('المتصفح منع الصوت — دوس في الصفحة مرة وبعدها جرّب تاني');
      });
    }
    if (why === 'time' || why === 'remind') unlocked = true;
    return true;
  }
  function play(id, why) { return playSrc(srcFor(id), why); }

  function stop() {
    manual = false;
    if (srcNode) { try { srcNode.stop(); } catch (e) {} srcNode = null; }
    if (!el) return;
    try { el.pause(); el.currentTime = 0; } catch (e) {}
  }

  /* ---------- المواعيد ----------
     prayerInfo بترجّع الصلاة اللي جاية واللي فاتت على توقيت البلد المختار.
     المقارنة بتتم في نفس الإطار الزمني (zoneNow) فالفارق صحيح مهما كان
     توقيت الجهاز. */
  function info() {
    try { return A.prayerInfo ? A.prayerInfo() : null; } catch (e) { return null; }
  }

  function nowMs() {
    try { return (A.zoneNow ? A.zoneNow() : new Date()).getTime(); } catch (e) { return Date.now(); }
  }

  function tick() {
    var st = settings();
    var i = info();
    remTick(i);
    adhanTick(st, i);
    armNext();
  }

  function adhanTick(st, i) {
    if (!st.adhanOn) return;
    if (!i || !i.prev || !i.prev.at) return;
    var at = i.prev.at.getTime();
    var now = nowMs();
    var key = i.prev.k + '|' + at;
    /* نافذة دقيقتين: المؤقّت في التاب المخفي بيتأخر، والأذان ما يتشغّلش مرتين */
    if (now >= at && now - at < 120000 && key !== lastKey) {
      lastKey = key;
      var on = !st.adhanPer || st.adhanPer[i.prev.k] !== false;
      if (on) {
        play(st.adhanSound, 'time');
        notify('الأذان · ' + i.prev.n, 'حان الآن وقت صلاة ' + i.prev.n, 'إيقاف الأذان');
      }
    }
  }

  /* ---------- التذكير قبل الصلاة ----------
     تنبيه قبل الصلاة بعدد الدقائق اللي اختارها المستخدم، بنغمة مختارة.
     المؤقّت مستقل عن مفتاح الأذان: التذكير ليه إعداده الخاص، فلو الأذان
     مقفول التذكير بيفضل شغال. */
  var REMIND_SRC = 'audio/tadhkir.mp3';   /* آية «إِنَّ الصَّلَاةَ كَانَتْ…» — المنشاوي */
  var remKey = '';
  function remMin() { return +settings().reminderMin || 0; }
  function remSrc() {
    var w = settings().reminderSound || 'ayah';
    if (w === 'silent') return '';
    if (w === 'adhan') return srcFor(settings().adhanSound);
    return REMIND_SRC;
  }
  function remTick(i) {
    var mins = remMin();
    if (!mins || !i || !i.next || !i.next.at) return;
    var nx2 = i.next.at.getTime();
    var at = nx2 - mins * 60000;
    var now = nowMs();
    var key = i.next.k + '|' + at;
    /* بنقبل التأخير طول ما الصلاة نفسها ما جاتش. المؤقّت في التاب المخفي
       بيتأخر أو بيتوقف، وكانت نافذة الدقيقتين بتخلي التذكير يضيع خالص. */
    if (now >= at && now < nx2 && key !== remKey) {
      remKey = key;
      remFire(i, Math.max(1, Math.round((nx2 - now) / 60000)));
    }
  }
  function remFire(i, mins) {
    var n = i.next.n;
    var body = 'فاضل ' + A.arNum(mins) + ' دقيقة على صلاة ' + n;
    var src = remSrc();
    if (src) playSrc(src, 'remind');
    if (document.hidden) notify('تذكير · ' + n, body, 'إيقاف التذكير');
    else A.toast(body);
  }

  function armed() { return !!settings().adhanOn || remMin() > 0; }

  /* مؤقّت دقيق لأقرب حدث (الأذان أو التذكير)، بيتعاد ضبطه مع كل فحص */
  function armNext() {
    if (fireTimer) { clearTimeout(fireTimer); fireTimer = null; }
    if (!armed()) return;
    var i = info();
    if (!i || !i.next || !i.next.at) return;
    var nx = i.next.at.getTime();
    var ms = nx - nowMs();
    if (remMin()) {
      /* لو ميعاد التذكير عدّى خلاص، منستناهش تاني — كنا بنعمل حلقة مؤقّتات
         كل ثانية تقريبًا لحد ما الصلاة تدخل */
      var rms = nx - remMin() * 60000 - nowMs();
      if (rms > 0) ms = Math.min(ms, rms);
    }
    if (ms < 0) ms = 0;
    if (ms > 3600000) ms = 3600000;      /* نعيد الضبط كل ساعة كحد أقصى */
    fireTimer = setTimeout(tick, ms + 800);
  }

  function start() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(tick, 20000);
    armNext();
  }

  /* ---------- الواجهة ----------
     زرار «اسمع» في الإعدادات كان بيقول «الأذان متاح على الهاتف فقط».
     بنستبدل الدالة نفسها، فمش محتاجين نلمس ملف الإعدادات. */
  App.testAdhan = function (id) {
    var sid = id == null ? settings().adhanSound : id;
    askNotif();
    if (!unlocked) unlock();
    var ok = play(sid, 'test');
    if (ok) A.toast('بيشتغل الأذان — ده هو اللي هيشتغل في ميعاد الصلاة');
  };

  App.stopAdhan = function () { stop(); };

  /* اسمع نغمة التذكير من الإعدادات قبل ما تعتمدها */
  App.testReminder = function (which) {
    askNotif();
    if (!unlocked) unlock();
    var w = which || settings().reminderSound || 'ayah';
    var src = w === 'adhan' ? srcFor(settings().adhanSound) : (w === 'silent' ? '' : REMIND_SRC);
    if (!src) { A.toast('التذكير من غير صوت — هيوصلك إشعار بس'); return; }
    playSrc(src, 'test');
    A.toast('دي نغمة التذكير اللي هتشتغل قبل الصلاة');
  };

  /* اختبار/تشخيص التذكير من الكونسول */
  App.tadhkirWeb = {
    state: function () {
      return { min: remMin(), src: remSrc(), unlocked: unlocked,
               playing: !!(el && !el.paused), t: el ? el.currentTime : 0, key: remKey };
    },
    fire: function (name) { remFire({ next: { n: name || 'الظهر', k: 'dhuhr' } }, remMin() || 15); },
    tick: function () { tick(); },
    reset: function () { remKey = ''; stop(); }
  };


  /* طلب إذن الإشعارات من زرار «اسمح بالإشعارات» في الإعدادات */
  App.askNotif = function () { askNotif(); };

  /* لما المستخدم يغيّر صوت الأذان أو يقفل/يفتح الأذان */
  var setAdhan0 = App.setAdhan;
  App.setAdhan = function (id) {
    if (setAdhan0) setAdhan0.apply(App, arguments);
    stop();
    var a = audio();
    try { a.src = srcFor(id); } catch (e) {}
    if (!unlocked) unlock();
  };
  var toggle0 = App.toggleAdhan;
  App.toggleAdhan = function () {
    if (toggle0) toggle0.apply(App, arguments);
    if (settings().adhanOn) { askNotif(); start(); } else { stop(); }
  };

  /* التاب رجع للمقدمة: نعيد حساب المواعيد فورًا بدل ما نستنى الدورة */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { tick(); }
  });

  /* اختبار/تشخيص من الكونسول */
  App.adhanWeb = {
    state: function () {
      return { unlocked: unlocked, src: el ? el.src : '', playing: !!(el && !el.paused),
               web: !!srcNode, ctx: actx ? actx.state : 'none', lastKey: lastKey };
    },
    play: function (id) { return play(id == null ? settings().adhanSound : id, 'test'); },
    tick: tick,
    stop: stop,
    unlock: unlock,
    files: FILES
  };

  start();
})();
