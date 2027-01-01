/* Khaled Yousry — إضافات المصحف على الويب (بنفس أسماء وأسلوب التطبيق):
   ١) سرعة القراءة ٠٫٧٥× → ٢× بزر واحد في شريط المشغل، محفوظة في الإعدادات.
   ٢) MediaSession: تشغيل/إيقاف/التالي/السابق + mediaSync() و window.__mediaCmd.
   ٣) مدير التنزيل: مساحة مستخدمة/متاحة، حذف الكل للقارئ، وتحميل جزء (٣٠ جزء).
   ٤) الترجمة الإنجليزية (Pickthall ١٩٣٠) تحت الآية في شيت الآية.
   ٥) كارت «آية اليوم» فوق فهرس المصحف.
   كلها إضافات فوق الموجود: مفيش منطق قديم اتغيّر. */
(function () {
  'use strict';
  var App = window.App, A = App._, S = function () { return A.state(); };
  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }).replace('.', '٫'); }
  function recName(rec) { var r = (App.RECITERS || [])[rec] || {}; return r.short || r.name || ''; }
  function surahName(i) { try { return A.normName(window.QURAN.s[i][0]); } catch (e) { return 'سورة ' + (i + 1); } }
  /* out[k] = رقم أول آية في السورة ذات الفهرس k (من صفر)، وآخر عنصر = ٦٢٣٦.
     كان فيه صفر زيادة في الأول فكل سورة كانت بتاخد فهرس اللي قبلها. */
  function cum() {
    var out = [], n = 0, SS = (window.QURAN && window.QURAN.s) || [];
    for (var i = 0; i < SS.length; i++) { out.push(n); n += SS[i][2] || 0; }
    out.push(n);
    return out;
  }
  function gi(s, a) { return cum()[s] + a; }   /* s و a من صفر */

  /* ---------------- ١) السرعة ---------------- */
  var RATES = [0.75, 1, 1.25, 1.5, 2];
  function rate() { var r = +(S().settings.rate || 1); return RATES.indexOf(r) >= 0 ? r : 1; }
  App.audioRate = rate;
  App.rateLabel = function () { var r = rate(); return r === 1 ? '١×' : ar(r) + '×'; };
  function applyEls() {
    var r = rate(), els = document.querySelectorAll('audio');
    for (var i = 0; i < els.length; i++) { try { if (els[i].playbackRate !== r) els[i].playbackRate = r; } catch (e) {} }
  }
  setInterval(applyEls, 900);
  App.action('rateCycle', function () {
    var i = RATES.indexOf(rate());
    var next = RATES[(i + 1) % RATES.length];
    S().settings.rate = next; A.save();
    if (App.dcReset) App.dcReset();
    var p = App.playerNow && App.playerNow();
    applyEls();
    if (p && p.s != null && p.s >= 0) {
      try { App.mushafPlay(p.s, p.a > 0 ? p.a : 0, p.rec, p.mode); } catch (e) {}
    }
    A.render(); mediaSync();
    A.toast('سرعة القراءة ' + (next === 1 ? 'عادي ١×' : ar(next) + '×'));
  });
  /* محرك التشغيل: AudioContext للآيات و<audio> للسور الكاملة. بنظبط سرعة كل
     مصدر جديد، وبنقص مدة الـbuffer بنفس النسبة عشان جدولة الآيات (نهاية آية
     وبداية اللي بعدها) تفضل مضبوطة من غير فراغات. */
  var ACp = window.AudioContext || window.webkitAudioContext;
  if (ACp && !ACp.prototype.__atrRate) {
    var cbs = ACp.prototype.createBufferSource;
    ACp.prototype.createBufferSource = function () {
      var node = cbs.apply(this, arguments);
      try { node.playbackRate.value = rate(); } catch (e) {}
      return node;
    };
    /* مفيش لمس لـbuf.duration: المدة لازم تفضل مدة الملف الأصلية، والقسمة
       على السرعة بتحصل فى الجدولة (p5-mushaf: dur = المدة / السرعة). تقسيم
       duration هنا كان بيخلّى الجدولة تفتكر الآية أقصر وتقصّ آخرها. */
    ACp.prototype.__atrRate = true;
  }

  /* ---------------- ٢) MediaSession ---------------- */
  function clickAct(name) { var b = document.querySelector('[data-act="' + name + '"]'); if (b) { b.click(); return true; } return false; }
  /* إشعار المشغل في المتصفح بيظهر لما يكون فيه MediaSession مسجّل. فبنظبّط
     الميتاداتا والأزرار وقت تشغيل التلاوة بس، وأول ما يتقفل المشغل بنفضّي
     الكل — وبكده فيديو الرئيسية (مكتوم) وباقي الأصوات ما بيعملوش كنترولز
     في إشعار المتصفح. */
  var MEDIA_ACTS = ['play', 'pause', 'nexttrack', 'previoustrack', 'seekforward', 'seekbackward', 'stop'];
  window.mediaSync = function () {
    var p = App.playerNow && App.playerNow();
    var live = !!(p && p.s != null && p.s >= 0);
    if ('mediaSession' in navigator) {
      var ms = navigator.mediaSession;
      function set(a, fn) { try { ms.setActionHandler(a, fn); } catch (e) {} }
      if (live) {
        var rec = (App.RECITERS || [])[p.rec] || {}, art = [];
        if (rec.img) { try { art = [{ src: new URL(rec.img, location.href).href, sizes: '400x400', type: 'image/jpeg' }]; } catch (e) {} }
        try {
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: surahName(p.s) + (p.a >= 0 ? ' · آية ' + ar(p.a + 1) : ''),
            artist: recName(p.rec), album: 'رفيق', artwork: art
          });
        } catch (e) {}
        set('play', function () { window.__mediaCmd('play'); });
        set('pause', function () { window.__mediaCmd('pause'); });
        set('nexttrack', function () { window.__mediaCmd('next'); });
        set('previoustrack', function () { window.__mediaCmd('prev'); });
        set('seekforward', function () { window.__mediaCmd('next'); });
        set('seekbackward', function () { window.__mediaCmd('prev'); });
        set('stop', function () { window.__mediaCmd('stop'); });
      } else {
        try { ms.metadata = null; } catch (e) {}
        for (var mi = 0; mi < MEDIA_ACTS.length; mi++) set(MEDIA_ACTS[mi], null);
        try { ms.playbackState = 'none'; } catch (e) {}
      }
    }
    /* على أندرويد الأوامر بتروح للجسر؛ على الويب بنستخدم نفس أزرار المشغل */
    if (typeof window.Android !== 'undefined' && window.Android && window.Android.mediaState) {
      try { window.Android.mediaState(JSON.stringify(p || {})); } catch (e) {}
    }
    /* paintBar كانت بتتنادى وهي مش موجودة في المشروع، فالنداء كان بيرمي خطأ
       بيوقف باقي المزامنة. بنناديها بس لو موجودة. */
    try { if (typeof paintBar === 'function') paintBar(); } catch (e) {}
  };
  window.__mediaCmd = function (cmd) {
    if (typeof window.Android !== 'undefined' && window.Android && window.Android.mediaCmd) {
      try { return window.Android.mediaCmd(String(cmd)); } catch (e) {}
    }
    if (cmd === 'play' || cmd === 'pause') return clickAct('mushafToggle');
    if (cmd === 'next') return clickAct('mushafNext');
    if (cmd === 'prev') return clickAct('mushafPrev');
    if (cmd === 'stop') return clickAct('mushafStop');
    return false;
  };

  /* الشاشات بتنادي A.render (App._.render) مش App.render، فبنلف الاتنين،
     وكمان مؤقّت خفيف بيحدّث الشريط وكارت المساحة لما الشاشة تتغيّر */
  function afterRender() {
    try { applyEls(); window.mediaSync(); paintDlPlus(); } catch (e) {}
  }
  var seen = [];
  [['render', App], ['render', App._]].forEach(function (pair) {
    var holder = pair[1], key = pair[0];
    if (!holder || typeof holder[key] !== 'function') return;
    if (seen.indexOf(holder[key]) >= 0) return;
    var base = holder[key];
    seen.push(base);
    holder[key] = function () {
      var r = base.apply(holder, arguments);
      afterRender();
      return r;
    };
  });
  setInterval(function () { try { applyEls(); paintDlPlus(); } catch (e) {} }, 800);
  try { window.mediaSync(); } catch (e) {}

  /* ---------------- ٤) الترجمة الإنجليزية ---------------- */
  App.ayahEnHTML = function (s, a) {
    var T = window.TRANS_EN;
    if (!T || !T.a || !window.QURAN || !window.QURAN.s) return '';
    var txt = T.a[gi(s, a)];
    if (!txt) return '';
    return '<div class="en-tr" style="direction:ltr;text-align:left;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'font-size:13.5px;line-height:1.75;opacity:.82;margin:8px 2px 0;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,.045)">' +
      A.esc(txt) + '<div style="font-size:11px;opacity:.7;margin-top:4px">' + A.esc(T.s || 'Pickthall') + '</div></div>';
  };

  /* ---------------- ٥) آية اليوم ---------------- */
  App.ayaDayHTML = function () {
    if (!window.QURAN || !window.QURAN.a || !window.QURAN.s) return '';   /* المصحف بيتحمّل بعدين */
    var d = new Date();
    var seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    var idx = Math.abs((seed * 2654435761) % 6236);
    var c = cum(), s = 0;
    for (var i = 1; i <= 114; i++) { if (idx >= c[i - 1] && idx < c[i]) { s = i; break; } }
    if (!s) s = 1;
    var a = idx - c[s - 1];
    var txt = (window.QURAN.a[s - 1] || [])[a] || '';
    return '<div class="card" style="margin:8px 0 12px">' +
      '<div style="font-size:12px;font-weight:800;opacity:.7;margin-bottom:6px">آية اليوم</div>' +
      '<div class="quran-text" style="font-size:17px;line-height:2">' + A.esc(txt) + '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:8px">' +
        '<span class="muted" style="font-size:12px;flex:1">' + A.esc(surahName(s - 1)) + ' · آية ' + ar(a + 1) + '</span>' +
        '<button class="btn-teal" style="padding:6px 14px" data-act="ayaDayOpen" data-arg="' + App._.esc(JSON.stringify([s - 1, a])) + '">افتح</button>' +
      '</div></div>';
  };
  App.action('ayaDayOpen', function (arg) {
    var p = JSON.parse(arg || '[]');
    App.mushafPlay(p[0], p[1], 'one');
    try { App.go('mushaf'); } catch (e) {}
  });

  /* ---------------- ٣) مدير التنزيل ---------------- */
  function fmt(b) {
    if (!b && b !== 0) return '—';
    if (b >= 1073741824) return ar((b / 1073741824).toFixed(1)) + ' جيجا';
    if (b >= 1048576) return ar(Math.round(b / 1048576)) + ' ميجا';
    return ar(Math.round(b / 1024)) + ' ك.ب';
  }
  function juzFirstAyah(j) {
    var pages = (window.PAGES2 && window.PAGES2.p) || {}, starts = (window.PAGES2 && window.PAGES2.j) || [];
    var P = pages[starts[j - 1] || 1] || {}, lines = P.l || [];
    for (var i = 0; i < lines.length; i++) {
      var refs = lines[i][1] || [];
      if (refs.length && refs[0] && refs[0][0] > 0) return { s: refs[0][0], a: refs[0][1] };
    }
    return null;
  }
  function juzSurahs(j) {   /* سور الجزء من صفحات المصحف نفسها، مش قايمة مكتوبة بإيد */
    var a = juzFirstAyah(j), b = j === 30 ? null : juzFirstAyah(j + 1);
    if (!a) return [];
    var out = [a.s];
    if (!b) { for (var s2 = a.s + 1; s2 <= 114; s2++) out.push(s2); return out; }
    for (var s = a.s + 1; s <= b.s; s++) out.push(s);
    return out;
  }
  function dlCur() { try { return S().settings.reciter | 0; } catch (e) { return 0; } }
  function storageText() {
    var el = document.getElementById('dlPlusSpace');
    if (!el) return;
    if (!navigator.storage || !navigator.storage.estimate) { el.textContent = 'المتصفح ما بيديش بيانات المساحة.'; return; }
    navigator.storage.estimate().then(function (e) {
      var used = e.usage || 0, q = e.quota || 0;
      el.innerHTML = 'المستخدم <b>' + fmt(used) + '</b> · المتاح <b>' + fmt(Math.max(0, q - used)) + '</b>' +
        '<br><span style="opacity:.7">من إجمالي ' + fmt(q) + ' مسموح للموقع</span>';
    }).catch(function () { el.textContent = 'تعذّر قراءة المساحة.'; });
  }
  function paintDlPlus() {
    var box = document.getElementById('dlPlus');
    if (!box) return;
    if (App.mushafState && App.mushafState().tab !== 'dl') return;
    var rec = dlCur();
    if (box.getAttribute('data-rec') === String(rec)) { storageText(); return; }
    box.setAttribute('data-rec', String(rec));
    var jb = '';
    for (var j = 1; j <= 30; j++) jb += '<button class="chip" data-act="dlJuz" data-arg="[' + j + ']" style="min-width:44px">' + ar(j) + '</button>';
    box.innerHTML =
      '<div class="card" style="margin-top:10px">' +
        '<div style="font-size:13px;font-weight:800;margin-bottom:6px">مساحة المتصفح</div>' +
        '<div class="muted" id="dlPlusSpace" style="font-size:12px;line-height:1.9">بحساب المساحة…</div>' +
        '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">تحميل جزء</div>' +
        '<div class="chips" style="flex-wrap:wrap">' + jb + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="dlRecDelAll">حذف الكل — ' + A.esc(recName(rec)) + '</button>' +
      '</div>';
    storageText();
  }
  App.action('dlJuz', function (arg) {
    /* arg بيوصل كنص JSON زي "[30]" مش رقم، فـ+arg كانت بتطلع NaN والجزء
       بيرجع ١ دايمًا — الجزء اللي المستخدم دوس عليه هو اللي يتنزّل */
    var j = 1;
    try { var p = JSON.parse(arg); j = +p[0] || 1; } catch (e) { j = +arg || 1; }
    var rec = dlCur(), surahs = juzSurahs(j);
    if (!surahs.length) { A.toast('تعذّر تحديد سور الجزء'); return; }
    A.toast('بدأ تنزيل الجزء ' + ar(j) + ' — ' + ar(surahs.length) + ' سورة');
    var i = 0;
    (function next() {
      if (i >= surahs.length) { A.toast('خلص تنزيل الجزء ' + ar(j)); storageText(); return; }
      var s = surahs[i++];
      try { App.dlStart(rec, s); } catch (e) {}
      setTimeout(next, 1500);
    })();
  });
  App.action('dlRecDelAll', function () {
    var rec = dlCur();
    if (!confirm('تحذف كل تنزيلات ' + recName(rec) + ' من المتصفح؟')) return;
    for (var s = 1; s <= 114; s++) { try { App.dlDel(rec, s); } catch (e) {} }
    setTimeout(function () { storageText(); A.toast('اتمسح'); }, 1200);
  });
})();
