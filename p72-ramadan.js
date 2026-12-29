/* Khaled Yousry — شاشة «شهر رمضان»: آية الشهر + إمساكية رمضان ١٤٤٨ + جدول ختم القرآن.
   نص الآية بيتقرأ من بيانات القرآن اللي في الموقع نفسه (window.QURAN) — مش مكتوب باليد.
   مواقيت الإمساكية بتتحسب بنفس محرك مواقيت الصلاة بتاع الموقع (App._.timesFor) لنفس المدينة والإعدادات. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens) return;
  var A = App._;
  function S() { return A.state(); }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var HIJRI_Y = 1448, HIJRI_M = 9;   /* رمضان ١٤٤٨ */
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WD_FULL = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  /* ---------- تحويل التاريخ ---------- */
  function jdnOf(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
      Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromJdn(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }
  /* أيام رمضان من جدول أم القرى اللي في الموقع (data/hijri-uaq.js)
     البداية الافتراضية ٨ فبراير ٢٠٢٧، والمستخدم يقدر يحرّكها يوم قبل أو بعد
     (لو الرؤية أعلنت ٧ أو ٩ فبراير) — والأيام والتواريخ والمواقيت بتتحرك كلها معاها. */
  function baseStartJdn() {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return null;
    var idx = (HIJRI_Y - T.y0) * 12 + (HIJRI_M - 1);
    if (idx < 0 || idx + 1 >= T.m.length) return null;
    return { jdn: T.m[idx], count: T.m[idx + 1] - T.m[idx] };
  }
  function shiftDays() {
    var st = null;
    try { st = S(); } catch (e) { return 0; }
    var r = st && st.ramadan;
    var n = (r && typeof r.shift === 'number') ? r.shift : 0;
    if (!isFinite(n)) n = 0;
    n = Math.round(n);
    return n < -2 ? -2 : (n > 2 ? 2 : n);
  }
  function setShift(n) {
    var st = S();
    if (!st.ramadan || typeof st.ramadan !== 'object') st.ramadan = { shift: 0 };
    st.ramadan.shift = n < -2 ? -2 : (n > 2 ? 2 : n);
    try { A.save(); } catch (e) {}
  }
  function ramadanDays() {
    var b = baseStartJdn();
    if (!b) return [];
    var sh = shiftDays(), out = [];
    for (var i = 0; i < b.count; i++) {
      var g = fromJdn(b.jdn + sh + i);
      out.push({ hd: i + 1, y: g.y, m: g.m, d: g.d, date: new Date(g.y, g.m - 1, g.d, 12, 0, 0) });
    }
    return out;
  }
  /* يوم العيد = اليوم اللي بعد آخر يوم في رمضان (١ شوال) */
  function eidDate(days) {
    if (!days || !days.length) return null;
    var d = new Date(days[days.length - 1].date.getTime());
    d.setDate(d.getDate() + 1);
    return d;
  }

  /* ---------- الآية ---------- */
  function ayahCard() {
    var Q = window.QURAN;
    if (!Q || !Q.a || !Q.a[1] || !Q.a[1][184]) {
      return '<div class="card"><div class="hz-empty">نص الآية مش محمّل على الجهاز دلوقتي. افتح قسم المصحف مرة عشان بيانات القرآن تتحمّل.</div></div>';
    }
    var txt = String(Q.a[1][184]);
    var sname = (Q.s && Q.s[1] && Q.s[1][0]) ? String(Q.s[1][0]) : 'سورة البقرة';
    return '<div class="card" style="padding:0;overflow:hidden;border:1px solid var(--line)">' +
      '<div style="background:linear-gradient(135deg,var(--teal-tint,#E8F3EF),var(--card));padding:18px 16px 16px">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' +
          '<span style="display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:50%;background:var(--card);border:1px solid var(--line);color:var(--teal)">' + A.IC.moon + '</span>' +
          '<div style="font-family:QuranPage,Tajawal,sans-serif;font-size:13px;color:var(--muted)">' + esc(sname) + ' · آية ١٨٥</div>' +
        '</div>' +
        '<div dir="rtl" style="font-family:QuranPage,Tajawal,sans-serif;font-size:20px;line-height:2.15;text-align:center;color:var(--ink)">' +
          '﴿ ' + esc(txt) + ' ﴾' +
        '</div>' +
      '</div></div>';
  }

  /* ---------- الإمساكية ---------- */
  var SAL = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

  function imsInfoLine() {
    var c = A.city(), st = S();
    var mk = (st.settings && st.settings.method) ? String(st.settings.method) : 'egypt';
    var method = (window.Prayer && window.Prayer.METHODS && window.Prayer.METHODS[mk] && window.Prayer.METHODS[mk].name) ? String(window.Prayer.METHODS[mk].name) : mk;
    var madhab = (st.settings && st.settings.madhab === 'hanafi') ? 'الحنفي' : 'الجمهور';
    return esc(c.n) + ' · ' + esc(method) + ' · العصر: مذهب ' + madhab;
  }

  /* تبويبات صفحة رمضان — نفس الشريط في الشاشتين عشان التنقل ما يضيّعش */
  function tabsHTML(active) {
    function t(key, label) {
      var on = key === active;
      return '<button class="rd-tab' + (on ? ' on' : '') + '" data-act="go" data-arg="' + A.esc(JSON.stringify([key])) + '">' + label + '</button>';
    }
    return '<div class="rd-tabs">' + t('ramadan', 'شهر رمضان') + t('imsakiya', 'الإمساكية') + '</div>';
  }

  /* ---------- الشاشة: شهر رمضان ---------- */
  App.screens.ramadan = function () {
    var el = document.getElementById('s-ramadan');
    if (!el) return;
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(HIJRI_Y) + '</div><h1>شهر رمضان</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;home&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.moon + '</div></div>';
    out += tabsHTML('ramadan');
    out += ayahCard();

    var days = ramadanDays();
    try {
      if (App.khatmaCardHTML) {
        out += App.khatmaCardHTML('<div class="muted" style="font-size:11.5px;margin-top:10px;line-height:1.9">' +
          'في رمضان الجدول ده للختم خلال الشهر: اختار عدد الختمات اللي تناسبك، وعلّم قراءة كل يوم.' +
          (days.length ? ' الشهر ' + an(days.length) + ' يوم — يعني الختمة الواحدة بتاخد ' + an(Math.round(200 / days.length)) + ' صفحة في اليوم تقريبًا على ٥ صلوات.' : '') +
          '</div>');
      }
    } catch (e) {
      try { window.__ramadanErr = String(e && e.message || e); } catch (e2) {}
    }
    out += '<div style="height:14px"></div>';
    el.innerHTML = out;
  };

  /* ---------- الشاشة: الإمساكية (صفحة لوحدها، قائمة واحدة متصلة) ---------- */
  App.screens.imsakiya = function () {
    var el = document.getElementById('s-imsakiya');
    if (!el) return;
    var days = ramadanDays();
    var sh = shiftDays();
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(HIJRI_Y) + ' · ' + an(days.length || 29) + ' يوم</div><h1>الإمساكية</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;ramadan&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.moon + '</div></div>';
    out += tabsHTML('imsakiya');

    if (!days.length) {
      out += '<div class="card"><div class="hz-empty">جدول أم القرى مش محمّل، فمش قادر أحسب أيام رمضان.</div></div>';
      el.innerHTML = out;
      return;
    }

    var first = days[0], last = days[days.length - 1];
    var todayKey = A.ymd(new Date());

    out += '<div class="card ims-top">' +
      '<div class="ims-top-h"><h3>إمساكية رمضان ' + an(HIJRI_Y) + ' هـ</h3>' +
      '<span class="pill p-low">' + an(days.length) + ' يوم</span></div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.9">' + imsInfoLine() + '</div>' +
      '<div class="rd-start">' +
        '<div class="rd-start-l"><b>بداية رمضان: ' + WD_FULL[first.date.getDay()] + ' ' + an(first.d) + ' ' + AR_MONTHS[first.m - 1] + ' ' + an(first.y) + '</b>' +
        '<span>لو الرؤية أعلنت يوم قبل أو بعد، حرّكها من هنا وكل الأيام والمواقيت بتتحرك معاها</span></div>' +
        '<button data-act="imsShift" data-arg="[-1]" aria-label="قدّم يوم">− يوم</button>' +
        '<button data-act="imsShift" data-arg="[1]" aria-label="أخّر يوم">+ يوم</button>' +
      '</div>' +
      (sh ? '<button class="rd-reset" data-act="imsShift" data-arg="[0]">رجّع البداية الافتراضية (٨ فبراير)</button>' : '') +
      '</div>';

    for (var i = 0; i < days.length; i++) {
      var d = days[i], t = null;
      try { t = A.timesFor(d.date); } catch (e) { t = null; }
      var isToday = A.ymd(d.date) === todayKey;
      out += '<div class="ims-d' + (isToday ? ' on' : '') + '">' +
        '<div class="ims-dh">' +
          '<span class="ims-n">' + an(d.hd) + '</span>' +
          '<div class="ims-dt"><b>' + WD_FULL[d.date.getDay()] + '</b>' +
            '<span>' + an(d.d) + ' ' + AR_MONTHS[d.m - 1] + ' ' + an(d.y) + ' · ' + an(d.hd) + ' رمضان</span></div>' +
          (isToday ? '<span class="ims-today">النهاردة</span>' : '') +
        '</div>' +
        '<div class="ims-tt">' +
          SAL.map(function (x) {
            var v = t ? t[x[0]] : null;
            var key = (x[0] === 'fajr' || x[0] === 'maghrib') ? ' key' : '';
            return '<div class="ims-c' + key + '"><span>' + x[1] + '</span><b>' + (v == null ? '—' : A.fmtT(v)) + '</b></div>';
          }).join('') +
        '</div></div>';
    }

    /* ---------- كارت العيد ---------- */
    var ed = eidDate(days);
    var et = null;
    try { et = A.timesFor(ed); } catch (e) { et = null; }
    var eidH = et && et.sunrise != null ? (et.sunrise + 15 / 60) : null;
    out += '<div class="eid">' +
      '<div class="eid-ic">' + A.IC.moon + '</div>' +
      '<h3>عيد الفطر المبارك</h3>' +
      '<p>كل عام وأنتم بخير</p>' +
      '<div class="eid-t"><span>صلاة العيد · ' + esc(A.city().n) + '</span><b>' + (eidH == null ? '—' : A.fmtT(eidH)) + '</b></div>' +
      '<p style="margin-top:10px">' + an(1) + ' شوال ' + an(HIJRI_Y) + ' · ' + WD_FULL[ed.getDay()] + ' ' + an(ed.getDate()) + ' ' + AR_MONTHS[ed.getMonth()] + ' ' + an(ed.getFullYear()) +
      (et && et.sunrise != null ? ' · الشروق ' + A.fmtT(et.sunrise) : '') + '</p>' +
      '<p style="margin-top:6px;font-size:11px">التوقيت تقديري بعد شروق الشمس بربع ساعة، والتوقيت النهائي بيتعلن من دار الإفتاء والمسجد في محافظتك.</p>' +
      '</div>';

    out += '<div class="card" style="margin-top:12px"><div class="muted" style="font-size:11.5px;line-height:1.9">' +
      'المواقيت محسوبة لـ ' + esc(A.city().n) + ' بنفس محرك مواقيت الصلاة في الموقع. بداية الشهر بتتأكد بالرؤية، فممكن تفرق يوم قبل أو بعد.' +
      '</div></div><div style="height:14px"></div>';
    el.innerHTML = out;
  };

  App.action('imsShift', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { a = null; }
    var n = Array.isArray(a) ? Number(a[0]) : Number(arg);
    if (!isFinite(n)) return;
    setShift(n === 0 ? 0 : shiftDays() + n);
    try { App.render(); } catch (e) {}
  });


  /* للتشخيص */
  App.ramadanData = function () {
    var d = ramadanDays();
    return { hijri: HIJRI_Y + '/' + HIJRI_M, shift: shiftDays(), days: d.length, first: d.length ? A.ymd(d[0].date) : '', last: d.length ? A.ymd(d[d.length - 1].date) : '' };
  };
})();
