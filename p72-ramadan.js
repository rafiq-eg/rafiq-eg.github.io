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
  var WD_S = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];   /* أسماء الأيام مختصرة عشان الجدول يبان */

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
          '<div style="font-size:12.5px;color:var(--muted)">' + esc(sname) + ' · آية ١٨٥</div>' +
        '</div>' +
        '<div style="font-family:\'Amiri Quran\',\'Scheherazade New\',serif;font-size:19px;line-height:2.15;text-align:center;color:var(--ink)">' +
          esc(txt) +
        '</div>' +
        '<div style="text-align:center;margin-top:10px;font-size:12px;color:var(--muted)">﴿ ' + esc(txt.split(/\s+/).slice(0, 4).join(' ')) + ' ﴾</div>' +
      '</div></div>';
  }

  /* ---------- الإمساكية ---------- */
  function imsakiyaCard(days) {
    var c = A.city();
    var st = S();
    var mk = (st.settings && st.settings.method) ? String(st.settings.method) : 'egypt';
    var method = (window.Prayer && window.Prayer.METHODS && window.Prayer.METHODS[mk] && window.Prayer.METHODS[mk].name) ? String(window.Prayer.METHODS[mk].name) : mk;
    var madhab = (st.settings && st.settings.madhab === 'hanafi') ? 'الحنفي' : 'الجمهور';
    var todayKey = A.ymd(new Date());
    var h = '<div class="card"><div class="card-h"><h3>إمساكية رمضان ' + an(HIJRI_Y) + '</h3>' +
      '<span class="pill p-low">' + an(days.length) + ' يوم</span></div>' +
      '<div class="muted" style="font-size:12px;line-height:1.9;margin-bottom:8px">' + esc(c.n) + ' · طريقة الحساب: ' + esc(method) + ' · العصر: مذهب ' + madhab + '</div>' +
      '<div class="hz-tbl-wrap"><table class="hz-tbl" style="font-size:11px"><thead><tr>' +
      '<th>اليوم</th><th>رمضان</th><th>ميلادي</th><th>فجر</th><th>شروق</th><th>ظهر</th><th>عصر</th><th>مغرب</th><th>عشاء</th>' +
      '</tr></thead><tbody>';
    for (var i = 0; i < days.length; i++) {
      var d = days[i], t = null;
      try { t = A.timesFor(d.date); } catch (e) { t = null; }
      var isToday = A.ymd(d.date) === todayKey;
      h += '<tr class="' + (isToday ? 'on' : '') + '">' +
        '<td class="hz-tbl-n">' + WD_S[d.date.getDay()] + '</td>' +
        '<td style="white-space:nowrap">' + an(d.hd) + ' رمضان</td>' +
        '<td style="white-space:nowrap">' + an(d.d) + ' ' + AR_MONTHS[d.m - 1] + '</td>' +
        (t ? ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) {
          return '<td dir="ltr" style="white-space:nowrap">' + (t[k] == null ? '—' : A.fmtT(t[k])) + '</td>';
        }).join('') : '<td colspan="6">—</td>') +
        '</tr>';
    }
    h += '</tbody></table></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:10px;line-height:1.9">' +
      'المواقيت محسوبة لـ ' + esc(c.n) + ' بنفس محرك مواقيت الصلاة في الموقع. بداية الشهر بتتأكد بالرؤية، فممكن تفرق يوم قبل أو بعد.' +
      '</div></div>';
    return h;
  }

  /* ---------- الشاشة ---------- */
  App.screens.ramadan = function () {
    var el = document.getElementById('s-ramadan');
    if (!el) return;
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(HIJRI_Y) + '</div><h1>شهر رمضان</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;home&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.moon + '</div></div>';

    out += ayahCard();
    var days = ramadanDays();
    if (days.length) {
      out += imsakiyaCard(days);
    } else {
      out += '<div class="card"><div class="hz-empty">جدول أم القرى مش محمّل، فمش قادر أحسب أيام رمضان.</div></div>';
    }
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

  /* للتشخيص */
  App.ramadanData = function () {
    var d = ramadanDays();
    return { hijri: HIJRI_Y + '/' + HIJRI_M, days: d.length, first: d.length ? A.ymd(d[0].date) : '', last: d.length ? A.ymd(d[d.length - 1].date) : '' };
  };
})();
