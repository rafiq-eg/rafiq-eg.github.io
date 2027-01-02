/* Khaled Yousry — تنزيل المصحف أوفلاين.
   خطوط صفحات المصحف ٦٠٤ ملف (٩٣ ميجا) بتيجي من CDN وقت فتح الصفحة، فالصفحة
   اللي ما فتحتهاش قبل كده ما تفتحش من غير نت. هنا بننزّلهم كلهم بكاش مخصص
   (atr-qcf-fonts-v1) بيتحفظ بين تحديثات التطبيق، بتحميل متوازي وشريط تقدم،
   وبيكمّل من حيث وقف بعد أي إغلاق. */
(function () {
  'use strict';
  var A = App._;
  var CACHE = 'atr-qcf-fonts-v1';
  var CDN = 'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p%d.woff2';
  var TOTAL = 604;
  var K_DONE = 'atr.qcf.done';
  var K_BYTES = 'atr.qcf.bytes';
  var K_WIFI = 'atr.qcf.wifi';
  var CONC = 7;

  var st = { running: false, cancel: false, done: null, bytes: 0 };

  function loadDone() {
    if (st.done) return st.done;
    st.done = {};
    try {
      var arr = JSON.parse(localStorage.getItem(K_DONE) || '[]');
      for (var i = 0; i < arr.length; i++) st.done[arr[i]] = 1;
      st.bytes = +(localStorage.getItem(K_BYTES) || 0) || 0;
    } catch (e) {}
    return st.done;
  }
  function save() {
    try {
      var keys = [];
      for (var k in st.done) keys.push(+k);
      localStorage.setItem(K_DONE, JSON.stringify(keys));
      localStorage.setItem(K_BYTES, String(Math.round(st.bytes)));
    } catch (e) {}
  }
  function count() { var d = loadDone(), n = 0; for (var k in d) n++; return n; }

  /* المشكلة اللي خالد شافها: الملفات تكون متخزّنة فعلاً في الكاش، والعلامة في
     localStorage تكون ضاعت (أندرويد بيمسح التخزين المحلي مع تحديث/تنظيف، أو
     الـWebView بيفتح بأصل تاني) → الشاشة تقول «مش محفوظ» وتطلب تنزيل تاني
     و٩٣ ميجا موجودة أصلاً. الحل: الكاش هو المصدر، والعلامة بتتبني منه. */
  var syncing = false, syncedOnce = false;
  function pagesFromCache() {
    if (!window.caches || !caches.open) return Promise.resolve([]);
    return caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (reqs) {
      var out = [], seen = {};
      for (var i = 0; i < reqs.length; i++) {
        var m = /p(\d+)\.woff2(?:\?|$)/.exec(reqs[i].url);
        if (!m) continue;
        var p = +m[1];
        if (p >= 1 && p <= TOTAL && !seen[p]) { seen[p] = 1; out.push(p); }
      }
      return out;
    }).catch(function () { return []; });
  }
  function sizeOf(cache, page) {
    return cache.match(urlFor(page)).then(function (r) {
      if (!r) return 0;
      return +(r.headers.get('content-length') || 0) || 0;
    }).catch(function () { return 0; });
  }
  function syncFromCache(cb) {
    if (syncing) { if (cb) cb(0); return; }
    syncing = true;
    loadDone();
    pagesFromCache().then(function (pages) {
      var added = [];
      for (var i = 0; i < pages.length; i++) if (!st.done[pages[i]]) { st.done[pages[i]] = 1; added.push(pages[i]); }
      if (!added.length) { syncing = false; syncedOnce = true; if (cb) cb(0); return; }
      /* المقاس: من هيدر الملفات المتخزّنة، ولو مش موجود نقدّر ١٥٨ كيلو للصفحة */
      return caches.open(CACHE).then(function (cache) {
        var jobs = [], i;
        for (i = 0; i < added.length; i++) jobs.push(sizeOf(cache, added[i]));
        return Promise.all(jobs).then(function (sizes) {
          var sum = 0, unknown = 0;
          for (i = 0; i < sizes.length; i++) { if (sizes[i]) sum += sizes[i]; else unknown++; }
          st.bytes += sum + unknown * 158000;
          save();
          syncing = false; syncedOnce = true;
          try { paint(); } catch (e) {}
          if (cb) cb(added.length);
        });
      });
    }).catch(function () { syncing = false; syncedOnce = true; if (cb) cb(0); });
  }
  App.qcfSync = syncFromCache;
  function mb(bytes) { return (bytes / 1048576).toFixed(1); }
  /* الافتراضى: واي-فاي بس. التحميل التلقائى على بيانات الموبايل (٩٣ ميجا)
     كان بيبدأ لوحده من غير إذن — بقى لازم المستخدم يشيل العلامة بنفسه. */
  function wifiOnly() { return localStorage.getItem(K_WIFI) !== '0'; }
  function onWifi() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return true;                       /* مش عارفين: منمنعش */
    if (c.saveData) return false;
    if (!c.type && !c.effectiveType) return true;
    if (c.type) return c.type === 'wifi' || c.type === 'ethernet';
    return c.effectiveType === '4g';           /* تقريب: أسرع شبكة معروفة */
  }

  function paint() {
    var n = count();
    var pct = Math.round(n * 100 / TOTAL);
    var cnt = document.getElementById('qcfCount');
    var fill = document.getElementById('qcfFill');
    var hint = document.getElementById('qcfHint');
    var btn = document.getElementById('qcfStartBtn');
    if (cnt) cnt.textContent = 'نزّل ' + A.arNum(n) + ' من ' + A.arNum(TOTAL) + ' — ' + A.arNum(mb(st.bytes)) + ' ميجا · ' + A.arNum(pct) + '٪';
    if (fill) fill.style.width = pct + '%';
    if (hint) {
      hint.textContent = st.running
        ? ('بيتنزّل… ' + A.arNum(pct) + '% — سيب الشاشة مفتوحة أو ارجع كمّل بعدين، العدد محفوظ')
        : (n >= TOTAL ? 'المصحف كله محفوظ — بيفتح من غير نت' : 'مش محفوظ: ' + A.arNum(TOTAL - n) + ' صفحة محتاجة نت أول مرة');
    }
    var sline = document.getElementById('qcfStore');
    if (sline) sline.textContent = storageLine();
    if (btn) btn.textContent = st.running ? 'بيتنزّل…' : (n >= TOTAL ? 'تنزيل تاني (تأكيد)' : 'تنزيل المصحف (' + A.arNum(93) + ' ميجا)');
  }

  function urlFor(p) { return CDN.replace('%d', p); }

  /* ---------- التخزين: دائم قد الإمكان، ومن غير مسح تلقائي ---------- */
  var K_PERSIST = 'atr.storage.persist';
  var storage = { used: 0, quota: 0, persist: null };
  function readStorage(cb) {
    try {
      if (!navigator.storage || !navigator.storage.estimate) { if (cb) cb(); return; }
      navigator.storage.estimate().then(function (e) {
        storage.used = e.usage || 0; storage.quota = e.quota || 0;
        try {
          if (navigator.storage.persisted) navigator.storage.persisted().then(function (v) { storage.persist = !!v; if (cb) cb(); }).catch(function () { if (cb) cb(); });
          else if (cb) cb();
        } catch (e2) { if (cb) cb(); }
      }).catch(function () { if (cb) cb(); });
    } catch (e) { if (cb) cb(); }
  }
  function askPersist() {
    try {
      if (!navigator.storage || !navigator.storage.persist) return;
      navigator.storage.persist().then(function (ok) {
        storage.persist = !!ok;
        try { localStorage.setItem(K_PERSIST, ok ? '1' : '0'); } catch (e) {}
        paint();
      }).catch(function () {});
    } catch (e) {}
  }
  function storageLine() {
    if (!storage.quota) return 'التخزين: بنحسبه…';
    return 'التخزين: ' + A.arNum(mb(storage.used)) + ' ميجا مستخدمة من ' + A.arNum(Math.round(storage.quota / 1073741824)) +
      ' جيجا متاحة · ' + (storage.persist ? 'تخزين دائم مفعّل (مش بيتمسح لوحده)' : App.TX('المتصفح مش مدّي تخزين دائم', 'التخزين الدائم مش مفعّل'));
  }

  function start() {
    if (st.running) return;
    loadDone();
    /* قبل أي تنزيل: لو العلامة فاضية والملفات متخزّنة، بنعيد بناء العلامة من الكاش */
    if (!syncedOnce && count() === 0) { syncFromCache(function () { start(); }); return; }
    if (wifiOnly() && !onWifi()) {
      A.toast('التحميل على الواي فاي بس — شيل العلامة لو عايز تنزّل على بيانات الموبايل');
      return;
    }
    if (count() >= TOTAL) {
      /* إعادة التنزيل بتتأكد إن مفيش ملف ناقص، من غير ما تمسح الموجود */
      st.done = {}; save(); st.bytes = 0;
    }
    var queue = [];
    for (var p = 1; p <= TOTAL; p++) if (!st.done[p]) queue.push(p);
    if (!queue.length) { paint(); return; }
    st.running = true; st.cancel = false;
    askPersist();
    paint();
    A.toast('بدأ تنزيل خطوط المصحف');
    caches.open(CACHE).then(function (cache) {
      var idx = 0;
      function next() {
        if (st.cancel || idx >= queue.length) return Promise.resolve();
        var page = queue[idx++];
        var u = urlFor(page);
        /* مهلة لكل ملف: طلب واحد معلّق ما يقفلش الصف كله */
        function attempt(n) {
          var ctl = (window.AbortController) ? new AbortController() : null;
          var timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } }, 20000);
          return fetch(u, { mode: 'cors', signal: ctl ? ctl.signal : undefined }).then(function (r) {
            clearTimeout(timer);
            if (!r || !r.ok) throw new Error('bad');
            var size = +(r.headers.get('content-length') || 0) || 158000;
            return cache.put(u, r.clone()).then(function () {
              st.done[page] = 1;
              st.bytes += size;
              if (count() % 7 === 0) { save(); paint(); }
            });
          }).catch(function (e) {
            clearTimeout(timer);
            if (n < 2 && !st.cancel) { return new Promise(function (res) { setTimeout(res, 800); }).then(function () { return attempt(n + 1); }); }
          });
        }
        return attempt(1).then(next);
      }
      var ws = [];
      for (var k = 0; k < CONC; k++) ws.push(next());
      return Promise.all(ws);
    }).then(function () {
      st.running = false;
      save();
      paint();
      if (st.cancel) A.toast('اتوقف التنزيل — العدد محفوظ وهيكمّل من هنا');
      else {
        A.toast(count() >= TOTAL ? 'المصحف نزّل كله — بيفتح أوفلاين' : 'خلص اللي قدرنا عليه — الباقي هيكمّل تاني');
        /* كليب الجمعة: الـservice worker هو اللي بيكاشه في fetch handler بتاعه
           (كان هنا كاش باسم نسخة قديمة atr-athar-v145 بيتمسح مع كل تحديث). */
        fetch('jumua.mp4').catch(function () {});
      }
    }).catch(function () { st.running = false; paint(); });
  }

  function stop() {
    if (!st.running) { A.toast('مفيش تنزيل شغال'); return; }
    st.cancel = true;
    A.toast('بنوقف بعد الملفات اللي في إيدها…');
  }

  function clear() {
    if (st.running) { A.toast('استنى التنزيل يوقف الأول'); return; }
    caches.delete(CACHE).then(function () {
      st.done = {}; st.bytes = 0;
      try { localStorage.removeItem(K_DONE); localStorage.removeItem(K_BYTES); } catch (e) {}
      paint();
      A.toast('خطوط المصحف اتشالت من الجهاز');
    });
  }

  /* العلامة بتتحفظ برضه وقت الخروج، عشان آخر ٦ ملفات ما يضيعوش */
  try { window.addEventListener('pagehide', save); } catch (e) {}

  /* على البوت: لو العلامة أقل من الكاش، بنظبّطها من غير ما المستخدم يفتح حاجة */
  setTimeout(function () { if (count() < TOTAL) syncFromCache(null); }, 3000);


  /* ---------- تحميل تلقائي أول ما المصحف يتفتح + شريط غير مزعج ---------- */
  var autoTried = false, doneShown = 0;
  function curScreen() { try { return A.current || (App._ && App._.current) || window.__cur || ''; } catch (e) { return ''; } }
  function mushafHost() { return document.getElementById('s-mushaf'); }
  function barHTML(n) {
    var pct = Math.round(n * 100 / TOTAL);
    return '<div class="card" id="qcfBarCard" style="padding:10px 14px;margin-bottom:8px;background:var(--teal-tint)">' +
      '<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;font-size:12.5px;font-weight:700">' +
      (n >= TOTAL ? 'المصحف محمّل ✓ — بيفتح من غير نت' : 'جارٍ تحميل المصحف… ' + A.arNum(n) + ' من ' + A.arNum(TOTAL) + ' · ' + A.arNum(mb(st.bytes)) + ' ميجا') +
      '</div><div class="muted" style="font-size:11.5px">' + A.arNum(pct) + '٪</div></div>' +
      '<div dir="ltr" style="height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:6px">' +
      '<i style="display:block;height:100%;width:' + pct + '%;background:var(--teal);border-radius:99px;transition:width .2s linear"></i></div></div>';
  }
  function sheetOpen() {
    try {
      if (A.isSheetOpen && A.isSheetOpen()) return true;
      var w = document.getElementById('sheetWrap');
      if (!w) return false;
      var st = getComputedStyle(w);
      return st.display !== 'none' && st.visibility !== 'hidden' && +st.opacity !== 0;
    } catch (e) { return false; }
  }
  function ensureBar() {
    var host = mushafHost();
    var n = count();
    var x0 = document.getElementById('qcfBar');
    if (!host || sheetOpen()) { if (x0) x0.remove(); return; }
    var x = x0;
    if (n >= TOTAL && !st.running) {
      var e0 = document.getElementById('qcfBar'); if (e0) e0.remove();
      if (!doneShown) {
        doneShown = 1;
        var d = document.createElement('div');
        d.id = 'qcfDone';
        d.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 54px);z-index:45;background:var(--teal-tint);border:1px solid var(--line);border-radius:14px;padding:9px 14px;font:700 12.5px/1.7 Tajawal,system-ui,sans-serif;text-align:center;color:var(--ink)';
        d.textContent = 'المصحف محمّل ✓ — بيفتح من غير نت';
        document.body.appendChild(d);
        setTimeout(function () { if (d.parentNode) d.remove(); }, 5000);
      }
      return;
    }
    var el = document.getElementById('qcfBar');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qcfBar';
      el.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 54px);z-index:45;background:var(--card,#fff);border:1px solid var(--line);border-radius:14px;padding:9px 14px;box-shadow:0 6px 18px rgba(0,0,0,.08)';
      document.body.appendChild(el);
    }
    el.innerHTML = barHTML(n);
  }
  function autoRun() {
    if (autoTried) return;
    if (!mushafHost()) return;
    autoTried = true;
    loadDone();
    if (count() >= TOTAL || st.running) { ensureBar(); return; }
    /* مفيش تنزيل تلقائى: ٩٣ ميجا مش بتبدأ من غير طلب المستخدم — زرار
       «تنزيل المصحف» هو اللى بيبدأ. */
  }
  setInterval(function () {
    if (!mushafHost()) { autoTried = false; return; }
    autoRun();
    ensureBar();
  }, 900);


  /* الشاشة بتتبني من جديد مع كل render، فبنرجّع الشريط فورًا بعد الرسم */
  (function () {
    var r = A.render;
    if (typeof r === 'function' && !r.__qcfWrapped) {
      var w = function () {
        var out = r.apply(this, arguments);
        try { if (mushafHost()) ensureBar(); } catch (e) {}
        return out;
      };
      w.__qcfWrapped = 1;
      A.render = w;
      try { if (App._ && App._.render === r) App._.render = w; } catch (e) {}
    }
  })();

  App.qcfStart = start;
  App.qcfCancel = stop;
  App.qcfClear = clear;

  function panelHTML() {
    var n = count();
    var pct = Math.round(n * 100 / TOTAL);
    return '<div class="grp">المصحف أوفلاين</div>' +
      '<div style="padding:4px 0 0"><div style="font-size:14px;font-weight:700">خطوط الصفحات (' + A.arNum(TOTAL) + ' صفحة)</div>' +
        '<b id="qcfCount" style="display:block;font-size:12.5px;font-weight:600;color:var(--muted);margin-top:2px">نزّل ' + A.arNum(n) + ' من ' + A.arNum(TOTAL) + ' — ' + A.arNum(mb(st.bytes)) + ' ميجا · ' + A.arNum(pct) + '٪</b></div>' +
      '<div dir="ltr" style="height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin:6px 0 8px">' +
        '<i id="qcfFill" style="display:block;height:100%;width:' + pct + '%;background:var(--teal);border-radius:99px;transition:width .12s linear"></i></div>' +
      '<div class="muted" id="qcfStore" style="font-size:11px;line-height:1.7;margin:0 0 4px">' + storageLine() + '</div>' +
      '<div class="muted" id="qcfHint" style="font-size:11.5px;line-height:1.8;margin-bottom:8px">' +
        (n >= TOTAL ? 'المصحف كله محفوظ — بيفتح من غير نت' : 'مش محفوظ: ' + A.arNum(TOTAL - n) + ' صفحة محتاجة نت أول مرة') + '</div>' +
      '<label class="srow" style="cursor:pointer"><span>نزّل على الواي فاي بس</span>' +
        '<input type="checkbox" id="qcfWifi"' + (wifiOnly() ? ' checked' : '') + ' onchange="try{localStorage.setItem(\'atr.qcf.wifi\',this.checked?\'1\':\'0\')}catch(e){}"></label>' +
      '<button class="go" id="qcfStartBtn" data-act="qcfStart" data-arg="[]" style="margin-top:6px">تنزيل المصحف (' + A.arNum(93) + ' ميجا)</button>' +
      '<div class="row2" style="margin-top:8px">' +
        '<button class="opt" data-act="qcfCancel" data-arg="[]">إيقاف</button>' +
        '<button class="opt" data-act="qcfClear" data-arg="[]">مسح الخطوط</button>' +
      '</div>';
  }
  App.qcfPanelHTML = panelHTML;

  /* بنحط الجزء ده جوه شيت إعدادات المصحف نفسها */
  var orig = App.mushafSettings;
  App.mushafSettings = function () {
    if (orig) orig.apply(null, arguments);
    try {
      var sheet = document.getElementById('sheet');
      if (!sheet) return;
      var old = document.getElementById('qcfBox');
      if (old) old.remove();
      var box = document.createElement('div');
      box.id = 'qcfBox';
      box.innerHTML = panelHTML();
      var close = sheet.querySelector('button.go.ghost');
      if (close) sheet.insertBefore(box, close); else sheet.appendChild(box);
      loadDone();
      paint();
      /* الشيت مفتوح: لو العلامة ناقصة والكاش فيه ملفات، بنكمّلها من الكاش */
      syncFromCache(function () { paint(); });
      readStorage(function () { paint(); });
      askPersist();
      /* شريط التقدم بيتحدّث طول ما الشيت مفتوح */
      if (App.__qcfTimer) clearInterval(App.__qcfTimer);
      App.__qcfTicks = 0;
      App.__qcfTimer = setInterval(function () {
        if (!document.getElementById('qcfBox')) { clearInterval(App.__qcfTimer); App.__qcfTimer = null; return; }
        paint();
        /* مساحة التخزين بتتحدّث كل ~٥ ثواني وهي الشيت مفتوح */
        App.__qcfTicks++;
        if (App.__qcfTicks % 7 === 0) readStorage(function () { paint(); });
      }, 700);
    } catch (e) {}
  };
})();
