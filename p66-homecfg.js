/* Khaled Yousry — إعدادات الشاشة الرئيسية وإعدادات الفيديو (الموقع).
   نفس مفاتيح التطبيق بالحرف: localStorage['rafiq.home.v1'] بصيغة JSON،
   والملفات المرفوعة Blob في IndexedDB باسم rafiq-home / store f.
   كل حاجة بتتحكم في نفس كارت الصلاة في الرئيسية (مش طبقة فوقه). */
(function () {
  'use strict';
  var A = App._;
  var KEY = 'rafiq.home.v1';
  var IDB_NAME = 'rafiq-home', IDB_STORE = 'f';

  /* خمس خلفيات بس (زي التطبيق) — الملفات m1..m5 والسطر اللي تحت الشبكة
     بيفضل فيه مصدر الصورة وترخيصها. */
  var WALLS = [
    ['wall/m1.jpg', 'مسجد'], ['wall/m2.jpg', 'سحاب'], ['wall/m3.jpg', 'بحر'],
    ['wall/m4.jpg', 'وادي'], ['wall/m5.jpg', 'جبال'],
    ['wall/m6.jpg', 'ليل ونجوم'], ['wall/m7.jpg', 'مطر'], ['wall/m8.jpg', 'غروب'],
    ['wall/m9.jpg', 'ضباب'], ['wall/m10.jpg', 'بحر بعد العاصفة']
  ];
  /* سطر المصدر/الترخيص — بيتكتب مع الصور، ولو فاضي ما بيتعرضش */
  var WALL_CREDIT = 'الصور من ويكيميديا كومنز — مسجد (CC0) · سحاب (CC0) · بحر (CC BY 4.0) · وادي (CC BY 3.0) · جبال (CC BY 4.0) · ليل ونجوم (CC0) · مطر (CC0) · غروب (CC0) · ضباب (CC BY-SA 4.0) · بحر بعد العاصفة (CC BY-SA 4.0)';

  var SCALES = [['low', 'مضغوط', 132], ['med', 'متوسط', 186], ['high', 'ممتد', 294]];
  var PX_MIN = 120, PX_MAX = 320, PX_STEP = 6;
  var BGS = [['video', 'فيديو'], ['still', 'صورة ثابتة']];
  var STYLES = [
    ['ring', 'حلقة'], ['big', 'أرقام كبيرة'], ['bar', 'شريط أفقي'], ['mini', 'مصغّر'],
    ['cols', 'أعمدة'], ['pie', 'قرص مملوء'], ['side', 'شريط جانبي'], ['pill', 'شريحة']
  ];
  var SLOTS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  var DEFAULT_CLIP = { fajr: 'card-fajr.mp4', dhuhr: 'card-dhuhr.mp4', maghrib: 'card-maghrib.mp4', isha: 'card-isha.mp4' };
  var PRAYER_KEYS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  var DAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  var DEF = {
    scale: 'med', px: 186, bg: 'video',
    auto: true, sound: false, loop: true, cd: true,
    style: 'ring', wall: 'wall/m1.jpg', logo: 'rafiq', logoScale: 100, clips: {},
    wins: [{ id: 'jumua', fd: 4, fa: 'maghrib', td: 5, ta: 'maghrib', clip: true, clipName: 'jumua.mp4', url: 'jumua.mp4', off: false }],
    seeded: 1
  };

  /* ---------- التخزين ---------- */
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }
  function cfg() {
    var o = read() || {};
    var c = {};
    for (var k in DEF) c[k] = (o[k] === undefined ? DEF[k] : o[k]);
    if (!c.clips || typeof c.clips !== 'object') c.clips = {};
    if (!Array.isArray(c.wins)) c.wins = DEF.wins.slice();
    var px = parseInt(c.px, 10);
    c.px = isNaN(px) ? DEF.px : Math.max(PX_MIN, Math.min(PX_MAX, px));
    if (!c.wall) c.wall = DEF.wall;
    if (!c.style) c.style = DEF.style;
    if (c.bg !== 'video' && c.bg !== 'still') c.bg = DEF.bg;  /* «مشهد متحرك» اتشال: أي قيمة قديمة ترجع للافتراضي */
    return c;
  }
  function write(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  }
  function patch(obj) {
    var c = cfg();
    for (var k in obj) c[k] = obj[k];
    write(c);
    return c;
  }

  /* ---------- IndexedDB: ملفات مرفوعة ---------- */
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no idb')); return; }
      var r = indexedDB.open(IDB_NAME, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbPut(key, blob) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(blob, key);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  function idbGet(key) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(IDB_STORE, 'readonly');
        var q = tx.objectStore(IDB_STORE).get(key);
        q.onsuccess = function () { res(q.result || null); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }

  var blobURL = {}, loading = {};
  function blobFor(key, done) {
    if (blobURL[key]) { done(blobURL[key]); return; }
    if (loading[key]) { loading[key].push(done); return; }
    loading[key] = [done];
    idbGet(key).then(function (b) {
      if (!b) throw new Error('missing');
      blobURL[key] = URL.createObjectURL(b);
      var q = loading[key] || []; delete loading[key];
      for (var i = 0; i < q.length; i++) q[i](blobURL[key]);
      try { A.render(); } catch (e) {}
    }, function () {
      var q = loading[key] || []; delete loading[key];
      for (var i = 0; i < q.length; i++) q[i]('');
    });
  }

  /* ---------- نوافذ الوقت (زي التطبيق) ---------- */
  function atDate(base, dayOffset, hourDec) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, 0, 0, 0, 0);
    return new Date(d.getTime() + Math.round((hourDec || 0) * 3600000));
  }
  function winRange(w, z) {
    var sun = new Date(z.getFullYear(), z.getMonth(), z.getDate() - z.getDay());
    var dS = new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + (w.fd | 0));
    var dE = new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + (w.td | 0));
    var tS = A.timesFor(dS) || {}, tE = A.timesFor(dE) || {};
    var s = atDate(sun, w.fd | 0, tS[w.fa]);
    var e = atDate(sun, w.td | 0, tE[w.ta]);
    if (e.getTime() <= s.getTime()) e = new Date(e.getTime() + 7 * 86400000);
    return [s, e];
  }
  function winCovers(w, z) {
    if (!w || w.off) return false;
    var r;
    try { r = winRange(w, z); } catch (e) { return false; }
    var t = z.getTime(), s = r[0].getTime(), e = r[1].getTime();
    if (t >= s && t < e) return true;
    /* نافذة الأسبوع اللي فات كمان: نافذة بتبدأ متأخر في الأسبوع بتخلص في اللي بعده */
    return t >= s - 7 * 86400000 && t < e - 7 * 86400000;
  }
  function activeWin(z) {
    var c = cfg();
    for (var i = 0; i < c.wins.length; i++) {
      var w = c.wins[i];
      if (w && w.clip && !w.off && winCovers(w, z)) return w;
    }
    return null;
  }

  /* ---------- المقاطع ---------- */
  function clipOfSlot(slot) {
    var c = cfg();
    var v = c.clips[slot];
    if (!v) return DEFAULT_CLIP[slot];
    if (typeof v === 'string') return v;
    if (v.blob) {
      var url = blobURL['hsclip:' + slot] || '';
      if (!url) blobFor('hsclip:' + slot, function () {});
      return url;
    }
    return v.name || DEFAULT_CLIP[slot];
  }
  function clipOfWin(w) {
    if (!w) return '';
    if (w.blob) {
      var key = 'hswin:' + w.id;
      var url = blobURL[key] || '';
      if (!url) blobFor(key, function () {});
      return url;
    }
    return w.url || w.clipName || '';
  }
  /* النافذة اللي غطّت الوقت الحالي تغلب مقطع الصلاة */
  function clipNow() {
    var z = (A.zoneNow ? A.zoneNow() : new Date());
    var w = activeWin(z);
    if (w) {
      var u = clipOfWin(w);
      if (u) return u;
    }
    return clipOfSlot(currentWin());
  }
  function currentWin() {
    var pi = A.prayerInfo(), now = Date.now(), at = {};
    for (var i = 0; i < pi.list.length; i++) at[pi.list[i].k] = pi.list[i].at.getTime();
    if (now < at.fajr) return 'isha';
    if (now < at.dhuhr) return 'fajr';
    if (now < at.maghrib) return 'dhuhr';
    if (now < at.isha) return 'maghrib';
    return 'isha';
  }

  /* ---------- الخلفية ---------- */
  function wallURL() {
    var c = cfg();
    if (c.wall === 'hswall' || c.wall === 'blob') {
      var u = blobURL['hswall'] || '';
      if (!u) blobFor('hswall', function () {});
      return u || 'wall/m1.jpg';
    }
    return c.wall || 'wall/m1.jpg';
  }

  /* ---------- العدّاد: ٨ أشكال ---------- */
  function fmt(secs) {
    secs = Math.max(0, Math.floor(secs || 0));
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return A.arNum(p2(Math.floor(secs / 3600)) + ':' + p2(Math.floor(secs % 3600 / 60)) + ':' + p2(secs % 60));
  }
  function timerHTML(pi, ringHTML) {
    var c = cfg(), left = pi.left / 1000, pct = Math.max(0, Math.min(1, 1 - pi.pct));
    var txt = fmt(left), cd = ' data-cd="1" dir="ltr"';
    switch (c.style) {
      case 'big':
        return '<div class="hc-big hc-panel"' + cd + '>' + txt + '</div>';
      case 'bar':
        return '<div class="hc-bar hc-panel"><div class="hc-bar-t">' + txt + '</div>' +
          '<div class="hc-bar-r"><i data-hc-pct="' + pct.toFixed(4) + '"></i></div></div>';
      case 'mini':
        return '<div class="hc-mini"><span class="hc-mini-t"' + cd + '>' + txt + '</span>' +
          '<span class="hc-mini-l">متبقٍ على الأذان</span></div>';
      case 'cols':
        var n = 12, on = Math.round(pct * n), seg = '';
        for (var i = 0; i < n; i++) seg += '<i' + (i < on ? ' class="on"' : '') + '></i>';
        return '<div class="hc-bars hc-panel"><div class="hc-seg">' + seg + '</div>' +
          '<span class="hc-bars-t"' + cd + '>' + txt + '</span></div>';
      case 'pie':
        /* قرص مملوء: قطاع بيتكبر مع الوقت، مش حلقة — زي التطبيق */
        var r2 = 40, ang = pct * 360, rad = ang * Math.PI / 180;
        var ex = 50 + r2 * Math.sin(rad), ey = 50 - r2 * Math.cos(rad);
        var big = ang > 180 ? 1 : 0;
        var wedge = pct <= 0.001 ? '' : (pct >= 0.999
          ? '<circle cx="50" cy="50" r="' + r2 + '" fill="#F2C96D"/>'
          : '<path class="hc-pie" data-hc-pie="' + pct.toFixed(4) + '" d="M50 50 L50 ' + (50 - r2) + ' A' + r2 + ' ' + r2 +
            ' 0 ' + big + ' 1 ' + ex.toFixed(2) + ' ' + ey.toFixed(2) + ' Z" fill="#F2C96D"/>');
        return '<div class="hc-dial hc-panel"><svg viewBox="0 0 100 100" aria-hidden="true">' +
          '<circle cx="50" cy="50" r="' + r2 + '" fill="rgba(255,255,255,.18)"/>' + wedge + '</svg>' +
          '<span class="hc-dial-t"' + cd + '>' + txt + '</span></div>';
      case 'side':
        return '<div class="hc-side"><i data-hc-pct="' + pct.toFixed(4) + '"></i>' +
          '<span class="hc-side-t"' + cd + '>' + txt + '</span></div>';
      case 'pill':
        return '<div class="hc-chip"><span class="hc-chip-l">متبقٍ</span><span class="hc-chip-t"' + cd + '>' + txt + '</span></div>';
      default:
        return ringHTML;
    }
  }

  /* ---------- عناصر الواجهة ---------- */
  function sw(on, act, arg) {
    return '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') +
      '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify(arg || [])) + '"><i></i></button>';
  }
  function chips(list, cur, act) {
    return '<div class="hc-chips">' + list.map(function (it) {
      return '<button class="hc-chipb' + (cur === it[0] ? ' on' : '') + '" data-act="' + act +
        '" data-arg="' + A.esc(JSON.stringify([it[0]])) + '">' + it[1] + '</button>';
    }).join('') + '</div>';
  }
  function scaleOf(px) { return px <= 156 ? 'low' : (px >= 246 ? 'high' : 'med'); }
  function previewHTML() {
    var c = cfg(), pi = A.prayerInfo();
    var defRing = '<div class="hc-ringmini"><span class="hc-prev-cd">' + fmt(pi.left / 1000) + '</span></div>';
    var shape = c.cd ? timerHTML(pi, defRing) : '';
    var bg = c.bg === 'still'
      ? 'background-image:url(' + wallURL() + ');background-size:cover;background-position:center;'
      : 'background:linear-gradient(165deg,#12203a,#1c3455);';
    return '<div class="hc-prev" style="height:' + c.px + 'px;' + bg + '">' +
      '<div class="hc-prev-in">' +
        '<div class="hc-prev-r"><span class="hc-prev-l">الصلاة التالية</span>' +
        '<b class="hc-prev-n">' + A.esc(pi.next.n) + '</b>' +
        '<span class="hc-prev-t">' + (A.fmtT ? A.fmtT(pi.next.h) : '') + '</span></div>' +
        '<div class="hc-prev-shape">' + shape + '</div>' +
      '</div></div>' +
      '<div class="hc-prev-cap">معاينة — الارتفاع ' + A.arNum(c.px) + ' بكسل' +
        (c.bg === 'video' ? ' · الفيديو نفسه بيظهر في الرئيسية' : '') + '</div>';
  }
  function shapeIcon(id) {
    var s = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">';
    if (id === 'ring') return s + '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>';
    if (id === 'big') return s + '<path d="M4 9h3l2-2v10"/><path d="M12 17h4M12 13h4M12 9h4"/></svg>';
    if (id === 'bar') return s + '<rect x="3" y="10" width="18" height="4" rx="2"/><path d="M3 17h9"/></svg>';
    if (id === 'mini') return s + '<rect x="7" y="7" width="10" height="10" rx="3"/></svg>';
    if (id === 'cols') return s + '<path d="M5 19V9M9 19V5M13 19v-7M17 19V7M21 19v-4"/>';
    if (id === 'pie') return s + '<circle cx="12" cy="12" r="8"/><path d="M12 12V4a8 8 0 0 1 8 8z"/>';
    if (id === 'side') return s + '<rect x="3" y="6" width="4" height="12" rx="2"/><path d="M10 9h9M10 13h6M10 17h8"/>';
    return s + '<rect x="3" y="8" width="18" height="8" rx="4"/></svg>';
  }
  function wallGrid() {
    var c = cfg();
    return '<div class="hc-presets">' + WALLS.map(function (w) {
      return '<button class="hc-pre' + (c.wall === w[0] ? ' on' : '') + '" style="background-image:url(' + w[0] + ')" ' +
        'data-act="hcWall" data-arg="' + A.esc(JSON.stringify([w[0]])) + '" aria-label="' + w[1] + '"><span>' + w[1] + '</span></button>';
    }).join('') + '</div>' +
      (WALL_CREDIT ? '<div class="hc-credit">' + A.esc(WALL_CREDIT) + '</div>' : '');
  }

  App.screens.homecfg = function () {
    var el = document.getElementById('s-homecfg');
    if (!el) return;
    var c = cfg();
    var h = '<div class="hdr hc-hdr"><div><div class="sub">تتحكم في كارت الصلاة</div><h1>إعدادات الشاشة الرئيسية</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;more&quot;]" aria-label="رجوع للإعدادات">' + A.IC.chev + '</button></div>';
    h += '<div class="card">' + previewHTML() + '</div>';

    /* ٠) أيقونة رفيق: رفع صورة من الجهاز + الحجم */
    var lu = logoURL(), lp = logoScale();
    h += '<div class="card"><div class="card-h"><h3>أيقونة رفيق</h3><span class="pill" id="hc-logo-pct">' + A.arNum(lp) + '٪</span></div>' +
      '<div class="hc-logo-prev">' + (lu
        ? '<img src="' + lu + '" alt="أيقونة رفيق" style="width:' + Math.round(lp * 0.6) + 'px;height:auto;display:block;margin:0 auto">'
        : '<img src="icons/icon-192.png" alt="أيقونة رفيق" style="width:' + Math.round(lp * 0.6) + 'px;height:auto;display:block;margin:0 auto">') + '</div>' +
      '<label class="hc-up"><input type="file" accept="image/*" onchange="App.hcLogoUp(this)"><span>ارفع صورة من جهازك</span></label>' +
      (lu ? '<button class="hc-go" style="width:100%;margin-top:8px" data-act="hcLogoClear" data-arg="[]">إرجاع أيقونة رفيق</button>' : '') +
      '<div class="hc-sub">حجم الأيقونة</div>' +
      '<input class="hc-range" dir="rtl" type="range" min="50" max="120" step="5" value="' + lp + '" ' +
      'oninput="App.hcLogoScale(this.value,0)" onchange="App.hcLogoScale(this.value,1)" aria-label="حجم أيقونة رفيق">' +
      '<div class="hc-note">علم فلسطين تحت الأيقونة ما بيتغيّرش.</div></div>';

    /* ١) التمدد */
    h += '<div class="card"><div class="card-h"><h3>التمدد</h3><span class="pill">' + A.arNum(c.px) + ' بكسل</span></div>' +
      chips(SCALES, scaleOf(c.px), 'hcScale') +
      '<input class="hc-range" dir="rtl" type="range" min="' + PX_MIN + '" max="' + PX_MAX + '" step="' + PX_STEP + '" value="' + c.px + '" ' +
      'oninput="App.hcRange(this.value,0)" onchange="App.hcRange(this.value,1)" aria-label="ارتفاع كارت الصلاة">' +
      '<div class="hc-ends"><span>' + A.arNum(PX_MIN) + '</span><span>' + A.arNum(PX_MAX) + '</span></div></div>';

    /* ٢) الخلفية */
    h += '<div class="card"><div class="card-h"><h3>الخلفية</h3></div>' + chips(BGS, c.bg, 'hcBg');
    if (c.bg === 'still') {
      h += '<div class="hc-sub">خلفيات جاهزة</div>' + wallGrid() +
        '<label class="hc-up"><input type="file" accept="image/*" onchange="App.hcWallUp(this)"><span>رفع صورة ثابتة</span></label>';
      if (c.wall === 'hswall') h += '<div class="hc-upimg"><img src="' + wallURL() + '" alt="الصورة المرفوعة"><button class="hc-del" data-act="hcWallClear" data-arg="[]">حذف</button></div>';
    } else {
      h += '<div class="hc-note">كليب لكل وقت صلاة، وبتغيّره من «إعدادات الفيديو» تحت.</div>';
    }
    h += '</div>';

    /* ٣) الفيديو — بيظهر بس لما الخلفية فيديو */
    if (c.bg === 'video') {
      h += '<div class="card"><div class="card-h"><h3>الفيديو</h3></div>' +
        '<div class="srow"><span>تشغيل تلقائي</span>' + sw(c.auto, 'hcTgl', ['auto']) + '</div>' +
        '<div class="srow"><span>الصوت</span>' + sw(c.sound, 'hcTgl', ['sound']) + '</div>' +
        '<div class="srow"><span>إعادة بلا نهاية</span>' + sw(c.loop, 'hcTgl', ['loop']) + '</div>' +
        '<div class="srow"><span>عدّاد الأذان</span>' + sw(c.cd, 'hcTgl', ['cd']) + '</div></div>';
    } else {
      h += '<div class="card"><div class="card-h"><h3>عدّاد الأذان</h3></div>' +
        '<div class="srow"><span>عدّاد الأذان ظاهر</span>' + sw(c.cd, 'hcTgl', ['cd']) + '</div>' +
        '<div class="hc-note">بيتحكم في عدّاد الأذان اللي بيظهر في كارت الصلاة.</div></div>';
    }

    /* ٤) شكل المؤقت */
    h += '<div class="card"><div class="card-h"><h3>شكل المؤقت</h3></div><div class="hc-shapes">' +
      STYLES.map(function (s) {
        return '<button class="hc-shb' + (c.style === s[0] ? ' on' : '') + '" data-act="hcStyle" data-arg="' +
          A.esc(JSON.stringify([s[0]])) + '"><span class="hc-shp">' + shapeIcon(s[0]) + '</span><span>' + s[1] + '</span></button>';
      }).join('') + '</div></div>';

    /* ٥) إعدادات الفيديو */
    h += '<div class="card"><div class="card-h"><h3>إعدادات الفيديو</h3></div>' +
      '<div class="srow" style="border:0"><span>مقاطع أوقات الصلاة ونوافذ الوقت<i class="hc-clipn">٤ مقاطع + فيديو الجمعة</i></span>' +
      '<button class="hc-go" data-act="go" data-arg="[&quot;homevid&quot;]">افتح</button></div></div>';

    /* ٦) إعادة الضبط */
    h += '<div class="card"><div class="srow" style="border:0"><span>استعادة الإعدادات الافتراضية<i class="hc-clipn">التمدد متوسط · فيديو · حلقة</i></span>' +
      '<button class="hc-go" data-act="hcReset" data-arg="[]">استعادة</button></div></div>';
    el.innerHTML = h;
  };

  /* ---------- شاشة إعدادات الفيديو ---------- */
  function winLabel(w) {
    var fa = (PRAYER_KEYS.filter(function (p) { return p[0] === w.fa; })[0] || ['', w.fa])[1];
    var ta = (PRAYER_KEYS.filter(function (p) { return p[0] === w.ta; })[0] || ['', w.ta])[1];
    return DAYS[w.fd | 0] + ' ' + fa + ' ← ' + DAYS[w.td | 0] + ' ' + ta;
  }
  function friendly(n) {
    if (n === 'jumua.mp4') return 'كليب الجمعة';
    if (n === 'card-fajr.mp4') return 'كليب الفجر';
    if (n === 'card-dhuhr.mp4') return 'كليب الظهر';
    if (n === 'card-maghrib.mp4') return 'كليب المغرب';
    if (n === 'card-isha.mp4') return 'كليب العشاء';
    return n;
  }
  function clipName(v, slot) {
    if (!v) return friendly(DEFAULT_CLIP[slot]) + ' · افتراضي';
    if (v.blob) return 'مقطع مرفوع من جهازك';
    var n = v.name || '';
    if (n === DEFAULT_CLIP[slot]) return friendly(n) + ' · افتراضي';
    return friendly(n);
  }
  App.screens.homevid = function () {
    var el = document.getElementById('s-homevid');
    if (!el) return;
    var c = cfg();
    var h = '<div class="hdr hc-hdr"><div><div class="sub">مقاطع أوقات الصلاة</div><h1>إعدادات الفيديو</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;homecfg&quot;]" aria-label="رجوع">' + A.IC.chev + '</button></div>';

    h += '<div class="card"><div class="card-h"><h3>مقاطع أوقات الصلاة</h3></div>';
    SLOTS.forEach(function (s) {
      var v = c.clips[s[0]];
      h += '<div class="srow hc-clip"><span>' + s[1] + '<i class="hc-clipn">' + A.esc(clipName(v, s[0])) + '</i></span>' +
        '<button class="hc-go" data-act="hcClip" data-arg="' + A.esc(JSON.stringify([s[0]])) + '">تغيير</button></div>';
    });
    h += '<div class="hc-note">العصر داخل مقطع الظهر ← المغرب، زي التطبيق.</div></div>';

    h += '<div class="card"><div class="card-h"><h3>ضيف مقطع</h3></div>' +
      '<div class="hc-note" style="margin-top:0">المقطع المرفوع بيتحفظ في الجهاز (IndexedDB) ويفضل بعد إعادة التحميل.</div>' +
      '<label class="hc-up"><input type="file" accept="video/*" onchange="App.hcClipUp(this)"><span>اختر مقطع فيديو من جهازك</span></label></div>';

    /* فيديو الجمعة: بند مستقل (خالد طلبه لوحده)، مش جوه نوافذ الوقت */
    var fw = c.wins.filter(function (w) { return w.id === 'jumua'; })[0] || DEF.wins[0];
    h += '<div class="card"><div class="card-h"><h3>فيديو الجمعة</h3>' + sw(!fw.off, 'hcWinOff', ['jumua']) + '</div>' +
      '<div class="hc-note" style="margin-top:0">من ' + winLabel(fw) + ' يبقى كليب الجمعة هو كليب الكارت بدل كليب الوقت.</div>' +
      '<div class="srow hc-clip" style="border:0"><span>المقطع<i class="hc-clipn">' +
        A.esc(fw.blob ? 'مقطع مرفوع من جهازك' : friendly(fw.clipName || 'jumua.mp4')) + '</i></span>' +
        '<button class="hc-go" data-act="hcWinClip" data-arg="' + A.esc(JSON.stringify(['jumua'])) + '">تغيير</button></div></div>';

    h += '<div class="card"><div class="srow" style="border:0"><span>الخلفية والصورة الثابتة</span>' +
      '<button class="hc-go" data-act="go" data-arg="[&quot;homecfg&quot;]">من إعدادات الشاشة</button></div></div>';
    h += '<div class="card"><div class="card-h"><h3>العودة إلى الإعدادات الافتراضية</h3></div>' +
      '<div class="hc-note" style="margin-top:0">بيمسح كل إعدادات الشاشة الرئيسية والفيديو (المفتاح rafiq.home.v1) ويرجّعها زي الأول.</div>' +
      '<button class="hc-go" style="width:100%;margin-top:10px" data-act="hcReset" data-arg="[]">استعادة الإعدادات الافتراضية</button></div>';
    el.innerHTML = h;
  };

  /* ---------- الأفعال ---------- */
  function rerender() { try { A.render(); } catch (e) {} }
  App.hcScale = function (id) {
    var px = 186;
    for (var i = 0; i < SCALES.length; i++) if (SCALES[i][0] === id) px = SCALES[i][2];
    patch({ scale: id, px: px });
    rerender();
  };
  App.hcRange = function (v, commit) {
    var n = Math.max(PX_MIN, Math.min(PX_MAX, Math.round((parseInt(v, 10) || 186) / PX_STEP) * PX_STEP));
    patch({ px: n, scale: scaleOf(n) });
    if (commit) { rerender(); return; }
    var pv = document.querySelector('#s-homecfg .hc-prev');
    if (pv) pv.style.height = n + 'px';
    var cap = document.querySelector('#s-homecfg .hc-prev-cap');
    if (cap) cap.textContent = 'معاينة — الارتفاع ' + A.arNum(n) + ' بكسل';
    var pill = document.querySelector('#s-homecfg .card-h .pill');
    if (pill) pill.textContent = A.arNum(n) + ' بكسل';
  };
  App.hcBg = function (id) { patch({ bg: id }); rerender(); };
  /* ---------- أيقونة رفيق: صورة من الجهاز + حجمها (علم فلسطين ما يتلمسش) ---------- */
  function logoScale() {
    var v = cfg().logoScale | 0;
    return (v >= 50 && v <= 120) ? v : 100;
  }
  function logoCSS(p) {
    return 'min(' + Math.round(64 * p / 100) + 'vw,' + Math.round(44 * p / 100) + 'vh,' + Math.round(420 * p / 100) + 'px)';
  }
  function logoURL() {
    if (cfg().logo !== 'hslogo') return '';
    var u = blobURL['hslogo'] || '';
    if (!u) blobFor('hslogo', function () { applyLogo(); });
    return u;
  }
  function applyLogo() {
    var svg = document.getElementById('rfLogo');
    if (!svg) return;
    var u = logoURL(), p = logoScale();
    var img = document.getElementById('rfLogoImg');
    if (u) {
      if (!img) {
        img = document.createElement('img');
        img.id = 'rfLogoImg'; img.className = 'rf-logo'; img.alt = 'رفيق';
        img.style.cssText = 'object-fit:contain;display:block;height:auto';
        svg.parentNode.insertBefore(img, svg);
      }
      img.src = u;
      img.style.width = logoCSS(p);
      svg.style.display = 'none';
    } else {
      if (img) img.parentNode.removeChild(img);
      svg.style.display = '';
      svg.style.width = p === 100 ? '' : logoCSS(p);
    }
  }
  App._applyLogo = applyLogo;
  try { applyLogo(); } catch (e) {}
  if (document.readyState !== 'complete') {
    document.addEventListener('DOMContentLoaded', function () { try { applyLogo(); } catch (e) {} });
  }

  App.hcLogoUp = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        try {
          var maxW = 512, sc = Math.min(1, maxW / (im.width || maxW));
          var cv = document.createElement('canvas');
          cv.width = Math.round((im.width || maxW) * sc);
          cv.height = Math.round((im.height || maxW) * sc);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (!b) { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e) {} return; }
            idbPut('hslogo', b).then(function () {
              delete blobURL['hslogo'];
              patch({ logo: 'hslogo' });
              blobFor('hslogo', function () { applyLogo(); rerender(); });
              try { A.toast('الأيقونة اتغيرت'); } catch (e) {}
            }, function () { try { A.toast('مش قادر أحفظ الصورة'); } catch (e) {} });
          }, 'image/png');
        } catch (e) { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e2) {} }
      };
      im.onerror = function () { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e) {} };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  };
  App.hcLogoClear = function () {
    patch({ logo: 'rafiq' });
    applyLogo(); rerender();
    try { A.toast('رجعت أيقونة رفيق'); } catch (e) {}
  };
  App.hcLogoScale = function (v, done) {
    var n = parseInt(v, 10); if (!(n >= 50 && n <= 120)) n = 100;
    patch({ logoScale: n });
    var lab = document.getElementById('hc-logo-pct');
    if (lab) lab.textContent = A.arNum(n) + '٪';
    applyLogo();
    if (done) rerender();
  };

  App.hcReset = function (skipAsk) {
    /* استعادة الافتراضي: بيمسح المفتاح نفسه ويرجع لافتراضيات التطبيق */
    if (skipAsk !== 0 && !confirm('ترجع إعدادات الشاشة الرئيسية والفيديو للافتراضي؟')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    ['hswall'].forEach(function (k) { delete blobURL[k]; });
    rerender();
    try { A.toast('رجعت الإعدادات الافتراضية'); } catch (e) {}
  };
  App.hcWall = function (w) { patch({ wall: w, bg: 'still' }); rerender(); };
  App.hcWallClear = function () { patch({ wall: 'wall/m1.jpg' }); rerender(); };
  App.hcStyle = function (id) { patch({ style: id }); rerender(); };
  App.hcTgl = function (k) {
    var c = cfg();
    var o = {}; o[k] = !c[k];
    patch(o);
    rerender();
    if (k === 'sound') {
      try { if (App.cardSound) { App.cardSound.on = !!o.sound; App.cardSound.paint(); App.cardSound.attach(); } } catch (e) {}
    }
  };

  /* صورة الخلفية: بتتصغّر قبل الحفظ */
  App.hcWallUp = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var maxW = 1080, sc = Math.min(1, maxW / (img.width || maxW));
          var cv = document.createElement('canvas');
          cv.width = Math.round((img.width || maxW) * sc);
          cv.height = Math.round((img.height || maxW) * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (!b) { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e) {} return; }
            idbPut('hswall', b).then(function () {
              delete blobURL['hswall'];
              patch({ wall: 'hswall', bg: 'still' });
              rerender();
              try { A.toast('الصورة اتظبطت'); } catch (e) {}
            }, function () { try { A.toast('مش قادر أحفظ الصورة'); } catch (e) {} });
          }, 'image/jpeg', 0.8);
        } catch (e) { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e2) {} }
      };
      img.onerror = function () { try { A.toast('مش قادر أقرا الصورة دي'); } catch (e) {} };
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
  };

  /* مقطع مرفوع لخانة وقت */
  var clipTarget = 'fajr';
  function saveClip(slot, file, cb) {
    idbPut('hsclip:' + slot, file).then(function () {
      delete blobURL['hsclip:' + slot];
      var c = cfg();
      c.clips[slot] = { name: file.name || 'clip.mp4', blob: true };
      write(c);
      cb(true);
    }, function () { cb(false); });
  }
  App.hcClip = function (slot) {
    clipTarget = slot;
    var c = cfg(), v = c.clips[slot];
    var h = '<div class="sheet-h">مقطع ' + (SLOTS.filter(function (s) { return s[0] === slot; })[0] || ['', slot])[1] + '</div>';
    h += '<button class="opt wide' + (!v ? ' on' : '') + '" data-act="hcClipSet" data-arg="' + A.esc(JSON.stringify([DEFAULT_CLIP[slot]])) + '">' + friendly(DEFAULT_CLIP[slot]) + ' (افتراضي)</button>';
    ['card-fajr.mp4', 'card-dhuhr.mp4', 'card-maghrib.mp4', 'card-isha.mp4', 'jumua.mp4'].map(function (s) {
      return s;
    }).forEach(function (s) {
      if (s === DEFAULT_CLIP[slot]) return;
      h += '<button class="opt wide' + (v && v.name === s ? ' on' : '') + '" data-act="hcClipSet" data-arg="' + A.esc(JSON.stringify([s])) + '">' + friendly(s) + '</button>';
    });
    h += '<div class="hc-sub">أو ارفع مقطع من جهازك</div>' +
      '<label class="hc-up"><input type="file" accept="video/*" onchange="App.hcClipUp(this)"><span>اختر مقطع فيديو</span></label>' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">إغلاق</button>';
    A.openSheet(h);
  };
  App.hcClipSet = function (src) {
    var c = cfg();
    c.clips[clipTarget] = { name: src };
    write(c);
    try { A.closeSheet(); } catch (e) {}
    rerender();
  };
  App.hcClipUp = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    saveClip(clipTarget, f, function (ok) {
      try { A.closeSheet(); } catch (e) {}
      rerender();
      try { A.toast(ok ? 'المقطع اتحفظ' : 'مش قادر أحفظ المقطع'); } catch (e) {}
    });
  };
  App.hcWinOff = function (id) {
    var c = cfg();
    for (var i = 0; i < c.wins.length; i++) if (c.wins[i].id === id) c.wins[i].off = !c.wins[i].off;
    write(c); rerender();
  };
  App.hcWinClip = function (id) {
    var c = cfg(), w = null;
    for (var i = 0; i < c.wins.length; i++) if (c.wins[i].id === id) w = c.wins[i];
    if (!w) return;
    var h = '<div class="sheet-h">مقطع النافذة</div>' +
      ['jumua.mp4', 'card-fajr.mp4', 'card-dhuhr.mp4', 'card-maghrib.mp4', 'card-isha.mp4'].map(function (s) {
        return '<button class="opt wide' + ((w.clipName || w.url) === s && !w.blob ? ' on' : '') + '" data-act="hcWinSet" data-arg="' +
          A.esc(JSON.stringify([s])) + '">' + friendly(s) + '</button>';
      }).join('') +
      '<label class="hc-up"><input type="file" accept="video/*" onchange="App.hcWinUp(this)"><span>ارفع مقطع من جهازك</span></label>' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">إغلاق</button>';
    winTarget = id;
    A.openSheet(h);
  };
  var winTarget = 'jumua';
  function winPatch(id, obj) {
    var c = cfg();
    for (var i = 0; i < c.wins.length; i++) if (c.wins[i].id === id) {
      for (var k in obj) c.wins[i][k] = obj[k];
    }
    write(c);
  }
  App.hcWinSet = function (s) {
    winPatch(winTarget, { clipName: s, url: s, blob: false });
    try { A.closeSheet(); } catch (e) {}
    rerender();
  };
  App.hcWinUp = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    idbPut('hswin:' + winTarget, f).then(function () {
      delete blobURL['hswin:' + winTarget];
      winPatch(winTarget, { clipName: f.name || 'clip.mp4', blob: true });
      try { A.closeSheet(); } catch (e) {}
      rerender();
    }, function () { try { A.toast('مش قادر أحفظ المقطع'); } catch (e) {} });
  };

  /* ---------- مدخلين في شاشة الإعدادات ---------- */
  var moreBase = App.screens.more;
  if (moreBase) App.screens.more = function () {
    moreBase();
    var el = document.getElementById('s-more');
    if (!el) return;
    var card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = '<div class="card-h"><h3>الشاشة الرئيسية</h3></div>' +
      '<div class="srow"><span>إعدادات الشاشة الرئيسية<i class="hc-clipn">التمدد والخلفية وشكل المؤقت</i></span>' +
        '<button class="hc-go" data-act="go" data-arg="[&quot;homecfg&quot;]">افتح</button></div>' +
      '<div class="srow" style="border:0"><span>إعدادات الفيديو<i class="hc-clipn">مقاطع أوقات الصلاة ونوافذ الوقت</i></span>' +
        '<button class="hc-go" data-act="go" data-arg="[&quot;homevid&quot;]">افتح</button></div>';
    el.appendChild(card);
  };

  /* ---------- اللي app.js بينادي عليه ---------- */
  App.homeCfg = {
    get: cfg,
    bg: function () { return cfg().bg; },
    img: function () { return wallURL(); },
    adhan: function () { return !!cfg().cd; },
    autoplay: function () { return !!cfg().auto; },
    loop: function () { return !!cfg().loop; },
    sound: function () { return !!cfg().sound; },
    heightPx: function () { return cfg().px; },
    heroStyle: function () { var c = cfg(); return '--hcfg-h:' + c.px + 'px;min-height:' + c.px + 'px;'; },
    clipFor: function () { return clipNow(); },
    timerHTML: timerHTML,
    applyVideo: function (v) {
      if (!v) return;
      var c = cfg();
      try { v.loop = !!c.loop; } catch (e) {}
      try { v.muted = !c.sound; v.volume = c.sound ? 1 : 0; } catch (e) {}
      if (!c.auto) { try { v.pause(); } catch (e) {} }
    },
    tick: function () {
      var heroes = document.querySelectorAll('[data-prayer-hero]');
      if (!heroes.length) return;
      var pi = A.prayerInfo(), pct = Math.max(0, Math.min(1, 1 - pi.pct));
      for (var i = 0; i < heroes.length; i++) {
        var els = heroes[i].querySelectorAll('[data-hc-pct]');
        for (var j = 0; j < els.length; j++) {
          var e = els[j];
          if (e.tagName === 'I') e.style.height = (pct * 100).toFixed(1) + '%';
          else e.style.width = (pct * 100).toFixed(1) + '%';
        }
        var pies = heroes[i].querySelectorAll('[data-hc-pie]');
        for (var k = 0; k < pies.length; k++) {
          var rr = 40, ang = pct * 360, rad = ang * Math.PI / 180;
          var ex = 50 + rr * Math.sin(rad), ey = 50 - rr * Math.cos(rad);
          pies[k].setAttribute('d', 'M50 50 L50 ' + (50 - rr) + ' A' + rr + ' ' + rr + ' 0 ' + (ang > 180 ? 1 : 0) + ' 1 ' + ex.toFixed(2) + ' ' + ey.toFixed(2) + ' Z');
        }
      }
    }
  };
  setInterval(function () { try { App.homeCfg.tick(); } catch (e) {} }, 1000);
})();
