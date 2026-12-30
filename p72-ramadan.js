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

  var HIJRI_Y = 1448, HIJRI_M = 9;   /* رمضان ١٤٤٨ (الافتراضي) */
  var HY_MIN = 1448, HY_MAX = 1457;  /* إمساكية ١٠ سنين قدام */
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
  /* السنة الهجرية المختارة من الإمساكية (١٤٤٨–١٤٥٧) */
  function hijriYear() {
    var st = null;
    try { st = S(); } catch (e) { return HIJRI_Y; }
    var y = st && st.ramadan && +st.ramadan.hy;
    if (!isFinite(y) || !y) return HIJRI_Y;
    y = Math.round(y);
    return y < HY_MIN ? HY_MIN : (y > HY_MAX ? HY_MAX : y);
  }
  function setHijriYear(y) {
    var st = S();
    if (!st.ramadan || typeof st.ramadan !== 'object') st.ramadan = {};
    y = Math.round(+y || HIJRI_Y);
    st.ramadan.hy = y < HY_MIN ? HY_MIN : (y > HY_MAX ? HY_MAX : y);
    try { A.save(); } catch (e) {}
  }
  /* السنة الميلادية اللي رمضان بتبدأ فيها */
  function gregYearFor(hy) {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return null;
    var idx = (hy - T.y0) * 12 + (HIJRI_M - 1);
    if (idx < 0 || idx >= T.m.length) return null;
    return fromJdn(T.m[idx]).y;
  }
  function baseStartJdn() {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return null;
    var idx = (hijriYear() - T.y0) * 12 + (HIJRI_M - 1);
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
  /* طول الشهر: ٢٩ يوم افتراضيًا، والمستخدم يقدر يخليه ٣٠ بضغطة (لو رمضان طلع ٣٠) */
  function monthLen() {
    var st = null;
    try { st = S(); } catch (e) { return 29; }
    var r = st && st.ramadan;
    var n = (r && typeof r.days === 'number') ? r.days : 29;
    return n === 30 ? 30 : 29;
  }
  function setMonthLen(n) {
    var st = S();
    if (!st.ramadan || typeof st.ramadan !== 'object') st.ramadan = { shift: 0 };
    st.ramadan.days = (n === 30) ? 30 : 29;
    try { A.save(); } catch (e) {}
  }
  function ramadanDays() {
    var b = baseStartJdn();
    if (!b) return [];
    var sh = shiftDays(), out = [], cnt = monthLen();
    if (b.count > cnt) cnt = b.count;   /* جدول أم القرى ممكن يقول ٣٠ */
    for (var i = 0; i < cnt; i++) {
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

  /* ---------- مدن المواقيت (٤٩ بلد عربي/إسلامي) ---------- */
  var PC = window.PCITIES || { countries: [], cities: {} };
  function ctryName(cc) {
    for (var i = 0; i < PC.countries.length; i++) if (PC.countries[i][0] === cc) return PC.countries[i][1];
    return cc;
  }
  function ctryMethod(cc) {
    for (var i = 0; i < PC.countries.length; i++) if (PC.countries[i][0] === cc) return PC.countries[i][2];
    return 'mwl';
  }
  function mName(key) {
    var M = window.Prayer && window.Prayer.METHODS;
    return (M && M[key] && M[key].name) ? String(M[key].name) : String(key || '');
  }
  function pickedCity() {
    var st = null;
    try { st = S(); } catch (e) { return null; }
    var c = st && st.ramadan && st.ramadan.city;
    return (c && typeof c === 'object' && c.lat != null && c.lng != null) ? c : null;
  }
  function setPickedCity(c) {
    var st = S();
    if (!st.ramadan || typeof st.ramadan !== 'object') st.ramadan = { shift: 0 };
    st.ramadan.city = c;
    try { A.save(); } catch (e) {}
  }
  /* المدينة الفعالة: اللي اختارها بنفسه، وإلا مدينة الموقع/الإعدادات زي ما هي */
  function effCity() {
    var p = pickedCity();
    if (p) return p;
    var c = A.city(), st = S();
    return { ar: c.n, lat: c.lat, lng: c.lng, tz: null, cc: '', own: true,
             m: (st.settings && st.settings.method) || 'egypt' };
  }
  function tzOffset(tz, date) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var p = {};
      dtf.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
      return (asUTC - date.getTime()) / 3600000;
    } catch (e) { return null; }
  }
  function timesAt(city, date) {
    if (!city || city.own) { try { return A.timesFor(date); } catch (e) { return null; } }
    var tz = tzOffset(city.tz, date);
    if (tz == null) { try { return A.timesFor(date); } catch (e) { return null; } }
    var st = S();
    return window.Prayer.compute({
      lat: city.lat, lng: city.lng, tz: tz,
      year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
      method: city.m || ctryMethod(city.cc),
      asr: (st.settings && st.settings.madhab === 'hanafi') ? 2 : 1
    });
  }
  /* شيت اختيار المدينة */
  function pickSheet(cc) {
    var wrap = document.getElementById('rd-pick');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'rd-pick';
      wrap.className = 'pick-ov';
      document.body.appendChild(wrap);
    }
    var cur = pickedCity();
    var sel = cc || (cur && cur.cc) || 'EG';
    var list = (PC.cities[sel] || []);
    wrap.innerHTML = '<div class="pick-sheet">' +
      '<div class="pick-h"><b>المدينة والمواقيت</b><button data-act="pickClose" aria-label="قفل">✕</button></div>' +
      '<select class="pick-sel" id="rd-pick-cc">' + PC.countries.map(function (c) {
        return '<option value="' + c[0] + '"' + (c[0] === sel ? ' selected' : '') + '>' + c[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="pick-l">' + list.map(function (c, i) {
        var on = cur && cur.cc === sel && cur.ar === c[0];
        return '<button class="' + (on ? 'on' : '') + '" data-act="pickCity" data-arg="' + A.esc(JSON.stringify([sel, i])) + '">' + c[0] + '</button>';
      }).join('') + '</div>' +
      '<div class="muted pick-n">المواقيت الرسمية بترجع لدار الإفتاء في بلدك.</div>' +
      '</div>';
    wrap.classList.add('on');
    var selEl = wrap.querySelector('#rd-pick-cc');
    if (selEl) selEl.addEventListener('change', function () { pickSheet(selEl.value); });
  }
  App.action('pickOpen', function () { pickSheet(); });
  App.action('pickClose', function () {
    var w = document.getElementById('rd-pick');
    if (w) w.classList.remove('on');
  });
  App.action('pickCity', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { return; }
    if (!Array.isArray(a)) return;
    var cc = String(a[0]), i = Number(a[1]);
    var row = (PC.cities[cc] || [])[i];
    if (!row) return;
    setPickedCity({ ar: row[0], lat: row[1], lng: row[2], tz: row[3], cc: cc, m: ctryMethod(cc) });
    var w = document.getElementById('rd-pick');
    if (w) w.classList.remove('on');
    try { App.render(); } catch (e) {}
  });

  function imsInfoLine() {
    var c = effCity(), st = S();
    var madhab = (st.settings && st.settings.madhab === 'hanafi') ? 'الحنفي' : 'الجمهور';
    var m = c.own ? ((st.settings && st.settings.method) || 'egypt') : (c.m || ctryMethod(c.cc));
    return esc(c.ar) + (c.cc ? ' · ' + esc(ctryName(c.cc)) : '') + ' · ' + esc(mName(m)) + ' · العصر: مذهب ' + madhab;
  }

  /* تبويبات صفحة رمضان — نفس الشريط في الشاشتين عشان التنقل ما يضيّعش */
  function tabsHTML(active) {
    function t(key, label) {
      var on = key === active;
      return '<button class="rd-tab' + (on ? ' on' : '') + '" data-act="go" data-arg="' + A.esc(JSON.stringify([key])) + '">' + label + '</button>';
    }
    return '<div class="rd-tabs">' + t('ramadan', 'شهر رمضان') + t('imsakiya', 'الإمساكية') + t('ramadanplanner', 'بلانر رمضان') + '</div>';
  }


  /* ---------- الختمة والورد فى رمضان: سجل مستقل تمامًا عن ورد القرآن ----------
     الختمة والورد هنا ليهم حالتهم الخاصة (st.ramadan) — مش بيشاركوا ورد القرآن
     لا فى السجل ولا فى التقدم. بنعمل كده بتبديل الحالة لحظة الرسم أو الضغط
     وبعدين نرجّعها، فكل حسابات الورد بتشتغل زى ما هى من غير ما تتغيّر. */
  var RD_ACTS = ['hifzKhatma', 'hifzKhatmaStep', 'hifzKhatmaDone', 'wirdLogOpts', 'wirdDayPick', 'wirdDayDel',
    'wirdLogClearAsk', 'wirdLogClear', 'wirdNewKhatma', 'wirdNewKhatmaGo', 'wirdStartEdit', 'wirdStartSave',
    'wirdDateOpen', 'wirdDatePick', 'closeSheet', 'backdrop'];
  function rdSpace() {
    var st = A.state();
    if (!st.ramadan || typeof st.ramadan !== 'object' || Array.isArray(st.ramadan)) st.ramadan = {};
    var r = st.ramadan;
    if (!r.wird || typeof r.wird !== 'object' || Array.isArray(r.wird)) r.wird = {};
    if (!r.khatma || typeof r.khatma !== 'object' || Array.isArray(r.khatma)) r.khatma = { row: null, log: {} };
    if (!r.khatma.log || typeof r.khatma.log !== 'object') r.khatma.log = {};
    if (!r.wird.days || typeof r.wird.days !== 'object') r.wird.days = {};
    return r;
  }
  var rdMain = null;
  function rdEnter() {
    if (rdMain) return;
    var st = A.state(), r = rdSpace();
    if (!st.hifz || typeof st.hifz !== 'object') st.hifz = {};
    rdMain = { w: st.wird, k: st.hifz.khatma, save: A.save, dirty: false };
    st.wird = r.wird;
    st.hifz.khatma = r.khatma;
    try { App._rdOn = 1; } catch (e) {}
    A.save = function () { if (rdMain) rdMain.dirty = true; };
  }
  function rdExit() {
    if (!rdMain) return;
    var st = A.state(), m = rdMain;
    rdMain = null;
    st.wird = m.w;
    if (!st.hifz || typeof st.hifz !== 'object') st.hifz = {};
    st.hifz.khatma = m.k;
    A.save = m.save;
    try { App._rdOn = 0; } catch (e) {}
    if (m.dirty) { try { A.save(); } catch (e) {} }
    var sh = document.querySelector('.sheet');
    if (sh && sh.innerHTML) sh.setAttribute('data-rd', '1');
  }
  function withRd(fn) { rdEnter(); try { return fn(); } finally { rdExit(); } }
  function rdHTML() {
    return withRd(function () {
      var h = '';
      if (App.khatmaCardHTML) h += App.khatmaCardHTML('');
      if (App.wirdCardHTML) h += App.wirdCardHTML();
      /* المصحف بيسجّل فى ورد القرآن، فمفيش زرار قارئ هنا */
      h = h.replace(/<button[^>]*data-act="wirdReaderOpen"[^>]*>[^<]*<\/button>/g, '');
      return h;
    });
  }
  /* كل ضغطة جوه رمضان (أو جوه شيت اتفتح منها) بتتنفّذ على حالة رمضان */
  function rdCtx(el) {
    return !!(el.closest('#s-ramadan') || el.closest('.sheet[data-rd="1"]'));
  }
  function rdCap(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-act]');
    var sh = document.querySelector('.sheet');
    var inSheet = !!t.closest('.sheet[data-rd="1"]');
    if (!el) {
      if (inSheet) { rdEnter(); setTimeout(rdExit, 0); }
      return;
    }
    if (!rdCtx(el)) { if (sh) sh.removeAttribute('data-rd'); return; }
    if (RD_ACTS.indexOf(el.getAttribute('data-act')) < 0) return;
    rdEnter();
    setTimeout(rdExit, 0);
  }
  document.addEventListener('click', rdCap, true);
  document.addEventListener('change', rdCap, true);
  document.addEventListener('input', rdCap, true);

  /* ---------- الشاشة: شهر رمضان ---------- */
  App.screens.ramadan = function () {
    var el = document.getElementById('s-ramadan');
    if (!el) return;
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(hijriYear()) + ' هـ · ' + an(gregYearFor(hijriYear()) || '') + '</div><h1>شهر رمضان</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;home&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.moon + '</div></div>';
    out += tabsHTML('ramadan');
    out += ayahCard();
    out += '<div class="card rd-had"><div class="rd-had-t">قال رسول الله ﷺ:</div>' +
      '<div class="rd-had-b">«مَن قَرَأَ حَرْفًا مِن كِتابِ اللَّهِ فَلَهُ به حَسَنَةٌ، والحَسَنَةُ بعَشْرِ أمْثالِها، لا أقُولُ: الم حَرْفٌ، ولَكِنْ ألِفٌ حَرْفٌ، ولامٌ حَرْفٌ، ومِيمٌ حَرْفٌ»</div></div>';

    var days = ramadanDays();
    try {
      out += rdHTML();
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
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">رمضان ' + an(hijriYear()) + ' هـ · ' + an(gregYearFor(hijriYear()) || '') + ' · ' + an(days.length || 29) + ' يوم</div><h1>الإمساكية</h1></div>' +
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
      '<div class="ims-top-h"><h3>إمساكية رمضان ' + an(hijriYear()) + ' هـ</h3>' +
      '<span class="pill p-low">' + an(days.length) + ' يوم</span></div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.9">' + imsInfoLine() + '</div>' +
      '<button class="rd-city" data-act="pickOpen">' + A.IC.pin + '<span>المدينة: ' + esc(effCity().ar) + '</span><b>تغيير</b></button>' +
      '<button class="rd-city" data-act="imsYearOpen">' + (A.IC.moon || '') + '<span>السنة: رمضان ' + an(hijriYear()) + ' هـ · ' + an(gregYearFor(hijriYear()) || '') + '</span><b>' + (A.IC.down || '') + '</b></button>' +
      '<div class="rd-start">' +
        '<div class="rd-start-l"><b>بداية رمضان: ' + WD_FULL[first.date.getDay()] + ' ' + an(first.d) + ' ' + AR_MONTHS[first.m - 1] + ' ' + an(first.y) + '</b>' +
        '<span>لو الرؤية أعلنت يوم قبل أو بعد، حرّكها من هنا وكل الأيام والمواقيت بتتحرك معاها</span></div>' +
        '<button data-act="imsShift" data-arg="[-1]" aria-label="قدّم يوم">− يوم</button>' +
        '<button data-act="imsShift" data-arg="[1]" aria-label="أخّر يوم">+ يوم</button>' +
      '</div>' +
      '<div class="rd-len"><span>طول الشهر</span>' +
        '<button class="' + (monthLen() === 29 ? 'on' : '') + '" data-act="imsLen" data-arg="[29]">٢٩ يوم</button>' +
        '<button class="' + (monthLen() === 30 ? 'on' : '') + '" data-act="imsLen" data-arg="[30]">٣٠ يوم</button>' +
      '</div>' +
      (sh ? '<button class="rd-reset" data-act="imsShift" data-arg="[0]">رجّع البداية الافتراضية (' + esc(defStartLabel()) + ')</button>' : '') +
      '</div>';

    var city = effCity();
    for (var i = 0; i < days.length; i++) {
      var d = days[i], t = timesAt(city, d.date);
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
    var et = timesAt(city, ed);
    var eidH = et && et.sunrise != null ? (et.sunrise + 15 / 60) : null;
    out += '<div class="eid">' +
      '<div class="eid-ic">' + A.IC.moon + '</div>' +
      '<h3>عيد الفطر المبارك</h3>' +
      '<p>كل عام وأنتم بخير</p>' +
      '<div class="eid-t"><span>صلاة العيد · ' + esc(city.ar) + '</span><b>' + (eidH == null ? '—' : A.fmtT(eidH)) + '</b></div>' +
      '<p style="margin-top:10px">' + an(1) + ' شوال ' + an(hijriYear()) + ' · ' + WD_FULL[ed.getDay()] + ' ' + an(ed.getDate()) + ' ' + AR_MONTHS[ed.getMonth()] + ' ' + an(ed.getFullYear()) +
      (et && et.sunrise != null ? ' · الشروق ' + A.fmtT(et.sunrise) : '') + '</p>' +
      '<p style="margin-top:6px;font-size:11px">التوقيت تقديري بعد شروق الشمس بربع ساعة، والتوقيت النهائي بيتعلن من دار الإفتاء والمسجد في محافظتك.</p>' +
      '</div>';

    out += '<div class="card" style="margin-top:12px"><div class="muted" style="font-size:11.5px;line-height:1.9">' +
      'بداية الشهر بتتأكد بالرؤية، فممكن تفرق يوم قبل أو بعد.' +
      '</div></div><div style="height:14px"></div>';
    el.innerHTML = out;
  };

  /* تاريخ البداية الافتراضي للسنة المختارة (من غير تحريك) */
  function defStartLabel() {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return '';
    var idx = (hijriYear() - T.y0) * 12 + (HIJRI_M - 1);
    if (idx < 0 || idx >= T.m.length) return '';
    var g = fromJdn(T.m[idx]);
    return an(g.d) + ' ' + AR_MONTHS[g.m - 1];
  }
  /* اختيار السنة: ١٠ سنين هجرية والميلادي المقابل لكل واحدة */
  App.action('imsYearOpen', function () {
    var cur = hijriYear(), h = '<h3>اختار سنة الإمساكية</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:8px">إمساكية رمضان لعشر سنين قدام — الهجري والميلادي المقابل.</div>' +
      '<div class="sh-list">';
    for (var y = HY_MIN; y <= HY_MAX; y++) {
      h += '<button class="sh-row' + (y === cur ? ' on' : '') + '" data-act="imsYearSet" data-arg="[' + y + ']">' +
        '<span class="sh-row-tx"><b>رمضان ' + an(y) + ' هـ</b><span>' + an(gregYearFor(y) || '') + ' ميلادي</span></span>' +
        (y === cur ? '<span class="sh-row-ic">' + (A.IC.check || '') + '</span>' : '') +
        '</button>';
    }
    h += '</div><button class="sh-cancel" data-act="closeSheet" data-arg="[]">إلغاء</button>';
    A.openSheet(h);
  });
  App.action('imsYearSet', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { a = null; }
    var y = Array.isArray(a) ? Number(a[0]) : Number(arg);
    if (!isFinite(y)) return;
    setHijriYear(y);
    try { A.closeSheet(); } catch (e) {}
    try { App.render(); } catch (e) {}
  });

  App.action('imsLen', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { a = null; }
    var n = Array.isArray(a) ? Number(a[0]) : Number(arg);
    if (!isFinite(n)) return;
    setMonthLen(n);
    try { App.render(); } catch (e) {}
  });

  App.action('imsShift', function (arg) {
    var a = null;
    try { a = JSON.parse(arg); } catch (e) { a = null; }
    var n = Array.isArray(a) ? Number(a[0]) : Number(arg);
    if (!isFinite(n)) return;
    setShift(n === 0 ? 0 : shiftDays() + n);
    try { App.render(); } catch (e) {}
  });


  /* مواضع مشتركة مع بلانر رمضان (p75) عشان يحسب بنفس الأيام والمواقيت */
  App.rdDays = ramadanDays;
  App.rdCity = effCity;
  App.rdTimesAt = timesAt;
  App.rdHijri = hijriYear;

  /* للتشخيص */
  App.ramadanData = function () {
    var d = ramadanDays();
    return { hijri: hijriYear() + '/' + HIJRI_M, shift: shiftDays(), len: monthLen(), days: d.length, first: d.length ? A.ymd(d[0].date) : '', last: d.length ? A.ymd(d[d.length - 1].date) : '' };
  };
})();
