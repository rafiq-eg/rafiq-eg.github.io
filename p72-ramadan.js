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
  /* أيام رمضان من جدول أم القرى اللي في الموقع (data/hijri-uaq.js) */
  function ramadanDays() {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return [];
    var idx = (HIJRI_Y - T.y0) * 12 + (HIJRI_M - 1);
    if (idx < 0 || idx + 1 >= T.m.length) return [];
    var start = T.m[idx], end = T.m[idx + 1], out = [];
    for (var j = start; j < end; j++) {
      var g = fromJdn(j);
      out.push({ hd: j - start + 1, y: g.y, m: g.m, d: g.d, date: new Date(g.y, g.m - 1, g.d, 12, 0, 0) });
    }
    return out;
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
  var imsM = 0;   /* الشهر المعروض في الإمساكية: 0 = فبراير، 1 = مارس */

  function monthsOf(days) {
    var out = [];
    for (var i = 0; i < days.length; i++) {
      var k = days[i].y * 100 + days[i].m;
      if (out.indexOf(k) < 0) out.push(k);
    }
    return out;
  }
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

  /* ---------- الشاشة: الإمساكية (صفحة لوحدها) ---------- */
  App.screens.imsakiya = function () {
    var el = document.getElementById('s-imsakiya');
    if (!el) return;
    var days = ramadanDays();
    var months = monthsOf(days);
    if (imsM >= months.length) imsM = 0;
    var mkey = months.length ? months[imsM] : 0;
    var mdays = days.filter(function (d) { return d.y * 100 + d.m === mkey; });
    var todayKey = A.ymd(new Date());

    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(HIJRI_Y) + ' · ' + an(days.length) + ' يوم</div><h1>الإمساكية</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;ramadan&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.moon + '</div></div>';
    out += tabsHTML('imsakiya');

    if (!days.length) {
      out += '<div class="card"><div class="hz-empty">جدول أم القرى مش محمّل، فمش قادر أحسب أيام رمضان.</div></div>';
      el.innerHTML = out;
      return;
    }

    out += '<div class="card ims-top"><div class="ims-top-h"><h3>إمساكية رمضان ' + an(HIJRI_Y) + ' هـ</h3>' +
      '<span class="pill p-low">' + an(days.length) + ' يوم</span></div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.9">' + esc(AR_MONTHS[days[0].m - 1]) + ' – ' + esc(AR_MONTHS[days[days.length - 1].m - 1]) + ' ' + an(days[days.length - 1].y) + ' · ' + imsInfoLine() + '</div>' +
      '<div class="rd-mnav">' + months.map(function (k, i) {
        var m = k % 100, y = Math.floor(k / 100);
        return '<button class="' + (i === imsM ? 'on' : '') + '" data-act="imsMonth" data-arg="' + A.esc(JSON.stringify([i])) + '">' + AR_MONTHS[m - 1] + ' ' + an(y) + '</button>';
      }).join('') + '</div></div>';

    for (var i = 0; i < mdays.length; i++) {
      var d = mdays[i], t = null;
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

    out += '<div class="card" style="margin-top:12px"><div class="muted" style="font-size:11.5px;line-height:1.9">' +
      'المواقيت محسوبة لـ ' + esc(A.city().n) + ' بنفس محرك مواقيت الصلاة في الموقع. بداية الشهر بتتأكد بالرؤية، فممكن تفرق يوم قبل أو بعد.' +
      '</div></div><div style="height:14px"></div>';
    el.innerHTML = out;
  };

  App.action('imsMonth', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { a = null; }
    var i = Array.isArray(a) ? Number(a[0]) : Number(arg);
    if (!isFinite(i)) return;
    imsM = i;
    try { App.render(); } catch (e) {}
    window.scrollTo(0, 0);
  });

  /* للتشخيص */
  App.ramadanData = function () {
    var d = ramadanDays();
    return { hijri: HIJRI_Y + '/' + HIJRI_M, days: d.length, first: d.length ? A.ymd(d[0].date) : '', last: d.length ? A.ymd(d[d.length - 1].date) : '' };
  };
})();
