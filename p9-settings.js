/* Khaled Yousry — الإعدادات الكاملة + النسخ الاحتياطي */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var N = window.Android || null;

  var VERSION = '1.13.104';
  /* رقم النسخة لازم يبقى متاح لباقي الملفات (صف التسجيل بيبعته للسيرفر) */
  try { window.App.VERSION = VERSION; } catch (e) {}

  /* حالة إذن الإشعارات — بيستخدمها زرار «فعّل الإشعارات» في الإعدادات */
  function notifLabel() {
    if (!('Notification' in window)) return 'المتصفح مايدعمهاش';
    var p = window.Notification.permission;
    if (p === 'granted') return 'مفعّلة';
    if (p === 'denied') return 'متوقفة من المتصفح';
    return 'مش مفعّلة';
  }
  function notifAskable() {
    return ('Notification' in window) && window.Notification.permission !== 'granted' && !window.__RAFIQ_NATIVE;
  }
  if (App.action) App.action('notifEnable', function () {
    var C = window.RafiqClient;
    if (!C || !C.enablePush) return;
    try {
      var pr = C.enablePush();
      if (pr && pr.then) pr.then(function () { try { A.render(); } catch (e) {} }, function () { try { A.render(); } catch (e) {} });
    } catch (e) {}
  });


  /* ---------- إشعارات المناسبات: رمضان + العيدين ----------
     النصوص دي معتمدة من خالد بالحرف. الإشعار بيطلع الساعة ٨ الصبح يوم المناسبة،
     ولو الإشعارات مقفولة في المتصفح بيظهر نفس النص في شيت جوه التطبيق عشان ما يضيعش. */
  var OCC_HOUR = -1;   /* -1 = استخدم مغرب المدينة؛ رقم = تجاوز للتجربة بس */
  var OCC = [
    { key: 'newyear', name: 'رأس السنة الهجرية', title: 'رأس السنة الهجرية', m: 1, d: 1,
      text: '🌙 دخلت السنة الهجرية الجديدة. نسأل الله أن يجعلها سنة خيرٍ وبركة، وأن يعيننا على طاعته، وأن يغفر لنا ما مضى. وجدِّد النية: هجرةٌ من الذنب إلى الطاعة، كما كانت الهجرة بداية أمة. كل عام وأنتم بخير ❤️' },
    { key: 'ashura', name: 'عاشوراء وتاسوعاء', title: 'عاشوراء وتاسوعاء', m: 1, d: 9,
      text: '🌙 يوم عاشوراء. قال رسول الله ﷺ: «صيامُ يومِ عاشوراءَ أحتسبُ على الله أن يُكفِّرَ السنةَ التي قبله» رواه مسلم، ويُستحب أن يصوم تاسوعاء معه. لا تنسَ الصيام، نسأل الله أن يتقبّل منا ومنكم. كل عام وأنتم بخير ❤️' },
    { key: 'shaban', name: 'ليلة النصف من شعبان', title: 'ليلة النصف من شعبان', m: 8, d: 15,
      text: '🌙 ليلة النصف من شعبان. كان رسول الله ﷺ يصوم شعبان كلَّه، حتى كان يصومه إلا قليلًا رواه مسلم. لا تنسَ صيام يوم ١٥ شعبان، نسأل الله أن يغفر لنا ولكم. كل عام وأنتم بخير ❤️' },
    { key: 'ramadan', name: 'رمضان', title: 'رمضان مبارك', m: 9, d: 1,
      text: '🌙 هلّ رمضان، شهر الرحمة والقرآن. قال رسول الله ﷺ: «إذا جاء رمضان فُتِحَت أبواب الجنة» رواه البخاري ومسلم. أعاده الله علينا وعليكم، وتقبّل الله منا ومنكم، ونسأل الله أن يبلّغنا هذه الأيام أعوامًا عديدة وأزمنة مديدة. كل عام وأنتم بخير ❤️' },
    { key: 'qadr', name: 'ليلة القدر', title: 'ليلة القدر', m: 9, d: 27,
      text: '🌙 ليلة القدر، ليلةٌ خيرٌ من ألف شهر. قال رسول الله ﷺ: «من قام ليلة القدر إيمانًا واحتسابًا غُفِر له ما تقدَّم من ذنبه» رواه البخاري ومسلم. اللهم إنك عفوٌّ تحب العفو فاعفُ عنا، ونسأل الله أن يبلّغنا إياها. كل عام وأنتم بخير ❤️' },
    { key: 'fitr', name: 'عيد الفطر', title: 'عيد الفطر مبارك', m: 10, d: 1,
      text: 'تقبّل الله منا ومنكم صالح الأعمال 🌙 عيد فطر مبارك، أعاده الله علينا وعليكم بالخير واليمن والبركات، ونسأل الله أن يبلّغنا هذه الأيام أعوامًا عديدة وأزمنة مديدة. كل عام وأنتم بخير ❤️' },
    { key: 'ashr', name: 'عشر ذي الحجة', title: 'عشر ذي الحجة', m: 12, d: 1,
      text: '🌙 دخلت العشر من ذي الحجة. قال رسول الله ﷺ: «ما من أيامٍ العملُ الصالحُ فيهنّ أحبُّ إلى الله من هذه الأيام»، قالوا: يا رسول الله ولا الجهاد في سبيل الله؟ قال: «ولا الجهاد في سبيل الله، إلا رجلٌ خرج بنفسه وماله فلم يرجع من ذلك بشيء» رواه البخاري. نسأل الله أن يعيننا على ذكره وشكره وحسن عبادته. كل عام وأنتم بخير ❤️' },
    { key: 'arafah', name: 'يوم عرفة', title: 'يوم عرفة', m: 12, d: 9,
      text: '🌙 يوم عرفة. قال رسول الله ﷺ: «صِيَامُ يَوْمِ عَرَفَةَ، أَحْتَسِبُ عَلَى اللهِ أَنْ يُكَفِّرَ السَّنَةَ الَّتِي قَبْلَهُ، وَالسَّنَةَ الَّتِي بَعْدَهُ» رواه مسلم. لا تنسَ صيام يوم عرفة، نسأل الله أن يتقبّل من الحجاج، وأن يعتق رقابنا ورقابكم من النار. كل عام وأنتم بخير ❤️' },
    { key: 'adha', name: 'عيد الأضحى', title: 'عيد الأضحى مبارك', m: 12, d: 10,
      text: 'تقبّل الله منا ومنكم 🐏 عيد أضحى مبارك، أعاده الله علينا وعليكم بالخير واليمن والبركات، ونسأل الله أن يبلّغنا هذه الأيام أعوامًا عديدة وأزمنة مديدة. كل عام وأنتم بخير ❤️' }
  ];
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------- تذكيرات متكررة: صيام الاثنين والخميس + الأيام البيض ----------
     مش مواعيد ثابتة: الاثنين/الخميس بيتحسبوا من أيام الأسبوع، والأيام البيض من
     اليوم الهجري (١٣/١٤/١٥). الإشعار بيطلع بعد مغرب الليلة اللي قبل الصيام. */
  var RPT = [
    { key: 'fastwd', name: 'صيام الاثنين والخميس', title: 'صيام الاثنين والخميس' },
    { key: 'white', name: 'الأيام البيض', title: 'الأيام البيض' }
  ];
  var RPT_TXT = {
    mon: '🌙 غدًا يوم الاثنين، ويُستحب صيامه. كان رسول الله ﷺ يصوم الاثنين والخميس، وقال: «من صام يومًا في سبيل الله باعد الله وجهه عن النار سبعين خريفًا» رواه البخاري ومسلم. لا تنسَ الصيام، نسأل الله أن يتقبّل منا ومنكم.',
    thu: '🌙 غدًا يوم الخميس، ويُستحب صيامه. كان رسول الله ﷺ يصوم الاثنين والخميس، وقال: «من صام يومًا في سبيل الله باعد الله وجهه عن النار سبعين خريفًا» رواه البخاري ومسلم. لا تنسَ الصيام، نسأل الله أن يتقبّل منا ومنكم.',
    d13: '🌙 غدًا ١٣ من الشهر، وهي أول الأيام البيض. كان رسول الله ﷺ يصوم من كل شهر ثلاثة أيام، وقال: «من صام يومًا في سبيل الله باعد الله وجهه عن النار سبعين خريفًا» رواه البخاري ومسلم. لا تنسَ صيام ١٣ و١٤ و١٥، نسأل الله أن يتقبّل منا ومنكم.',
    d14: '🌙 غدًا ١٤ من الشهر، وهي ثاني الأيام البيض. كان رسول الله ﷺ يصوم من كل شهر ثلاثة أيام، وقال: «من صام يومًا في سبيل الله باعد الله وجهه عن النار سبعين خريفًا» رواه البخاري ومسلم. لا تنسَ صيام ١٣ و١٤ و١٥، نسأل الله أن يتقبّل منا ومنكم.',
    d15: '🌙 غدًا ١٥ من الشهر، وهي آخر الأيام البيض. كان رسول الله ﷺ يصوم من كل شهر ثلاثة أيام، وقال: «من صام يومًا في سبيل الله باعد الله وجهه عن النار سبعين خريفًا» رواه البخاري ومسلم. لا تنسَ صيام ١٣ و١٤ و١٥، نسأل الله أن يتقبّل منا ومنكم.'
  };
  var WD_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  /* أقرب يوم صيام جاي (بما فيه النهاردة لو لسه ما عدّاش) — لعرض التاريخ تحت التذكير */
  function rptNextDay(key) {
    var base = new Date();
    base.setHours(12, 0, 0, 0);
    for (var i = 0; i < 70; i++) {
      var d = new Date(base.getTime() + i * 86400000);
      if (key === 'fastwd') {
        var w = d.getDay();
        if (w === 1 || w === 4) return d;
      } else {
        var h = null;
        try { h = A.hijri(d); } catch (e) { h = null; }
        if (h && h.d >= 13 && h.d <= 15) return d;
      }
    }
    return null;
  }
  function rptLabel(key) {
    var d = rptNextDay(key);
    if (!d) return '';
    return WD_AR[d.getDay()] + ' ' + A.arNum(d.getDate()) + ' ' + AR_M[d.getMonth()] + ' ' + A.arNum(d.getFullYear());
  }
  /* أقرب موعد جاي لكل مناسبة — بيتحسب من تاريخ النهاردة وبيتخزن للجلسة */
  var occNextCache = null, occNextKey = '';
  function occNextMap() {
    var t = A.today();
    if (occNextCache && occNextKey === t) return occNextCache;
    var out = {}, found = 0, base = new Date();
    base.setHours(12, 0, 0, 0);
    for (var i = 0; i < 420 && found < OCC.length; i++) {
      var d = new Date(base.getTime() + i * 86400000), h = null;
      try { h = A.hijri(d); } catch (e) { h = null; }
      if (!h) continue;
      for (var k = 0; k < OCC.length; k++) {
        var o = OCC[k];
        if (out[o.key]) continue;
        if (h.m === o.m && h.d === o.d) { out[o.key] = d; found++; }
      }
    }
    occNextCache = out; occNextKey = t;
    return out;
  }
  /* المناسبات مرتبة زمنيًا حسب أقرب موعد ميلادي جاي */
  function occSorted() {
    var map = occNextMap();
    return OCC.slice().sort(function (a, b) {
      var da = map[a.key] ? map[a.key].getTime() : 9e15;
      var db = map[b.key] ? map[b.key].getTime() : 9e15;
      return da - db;
    });
  }
  function occDateLabel(key) {
    var d = occNextMap()[key];
    if (!d) return '';
    return A.arNum(d.getDate()) + ' ' + AR_M[d.getMonth()] + ' ' + A.arNum(d.getFullYear());
  }
  function occName(key) {
    for (var i = 0; i < OCC.length; i++) if (OCC[i].key === key) return OCC[i].name;
    for (var j = 0; j < RPT.length; j++) if (RPT[j].key === key) return RPT[j].name;
    return '';
  }
  function occState() {
    var st = S();
    if (!st.settings || typeof st.settings !== 'object') st.settings = {};
    var o = st.settings.occ;
    if (!o || typeof o !== 'object') o = st.settings.occ = {};
    for (var i = 0; i < OCC.length; i++) if (typeof o[OCC[i].key] !== 'boolean') o[OCC[i].key] = true;
    for (var j = 0; j < RPT.length; j++) if (typeof o[RPT[j].key] !== 'boolean') o[RPT[j].key] = true;
    if (!st.settings.occDone || typeof st.settings.occDone !== 'object') st.settings.occDone = {};
    return o;
  }
  function nowHours() {
    var n = new Date();
    return n.getHours() + n.getMinutes() / 60;
  }
  /* مغرب النهاردة بمواقيت المدينة المختارة في التطبيق (نفس محرك المواقيت) */
  function maghribHour() {
    if (OCC_HOUR >= 0) return OCC_HOUR;
    try {
      var t = A.timesFor ? A.timesFor(new Date()) : null;
      if (t && t.maghrib != null && isFinite(+t.maghrib)) return +t.maghrib;
    } catch (e) {}
    return 18.5;
  }
  /* الإشعار بيطلع بعد مغرب اليوم اللي قبل المناسبة: بنبص على تاريخ بكرة الهجري */
  function occDue() {
    if (nowHours() < maghribHour()) return [];
    var n0 = new Date();
    var tmr = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate() + 1, 12, 0, 0);
    var h = null;
    try { h = A.hijri ? A.hijri(tmr) : null; } catch (e) { h = null; }
    if (!h || !h.m || !h.d) return [];
    var occ = occState(), done = S().settings.occDone, out = [], tag = h.y + '-' + h.m + '-' + h.d;
    for (var i = 0; i < OCC.length; i++) {
      var o = OCC[i];
      if (!occ[o.key]) continue;
      if (h.m !== o.m || h.d !== o.d) continue;
      if (done[o.key] === tag) continue;
      out.push({ o: o, tag: tag });
    }
    /* التذكيرات المتكررة: بكرة يوم اثنين/خميس، أو بكرة ١٣/١٤/١٥ هجري */
    var wd = tmr.getDay(), wtxt = wd === 1 ? RPT_TXT.mon : (wd === 4 ? RPT_TXT.thu : null);
    if (wtxt && occ.fastwd && done.fastwd !== tag) {
      out.push({ o: { key: 'fastwd', name: 'صيام الاثنين والخميس', title: 'صيام الاثنين والخميس', text: wtxt, cta: 'تم' }, tag: tag });
    }
    if (occ.white) {
      var wdtxt = h.d === 13 ? RPT_TXT.d13 : (h.d === 14 ? RPT_TXT.d14 : (h.d === 15 ? RPT_TXT.d15 : null));
      if (wdtxt && done.white !== tag) {
        out.push({ o: { key: 'white', name: 'الأيام البيض', title: 'الأيام البيض', text: wdtxt, cta: 'تم' }, tag: tag });
      }
    }
    return out;
  }
  App.occShow = function (o) {
    if (!o) return;
    try {
      A.openSheet('<h3>' + (o.title || o.name) + '</h3>' +
        '<div class="card" style="background:var(--teal-tint);border:0;margin:10px 0 12px">' +
        '<div style="font-size:14px;line-height:2.05;font-weight:600">' + A.esc(o.text) + '</div></div>' +
        '<button class="go" data-act="closeSheet" data-arg="[]">' + A.esc(o.cta || 'كل عام وأنتم بخير') + '</button>');
    } catch (e) {}
  };
  function occNotify(o) {
    var sent = false;
    try {
      if (window.Notification && window.Notification.permission === 'granted') {
        var n = new window.Notification('رفيق · ' + o.name, { body: o.text, dir: 'rtl', lang: 'ar', tag: 'rafiq-occ-' + o.key });
        n.onclick = function () { try { window.focus(); } catch (e) {} try { n.close(); } catch (e) {} };
        sent = true;
      }
    } catch (e) { sent = false; }
    return sent;
  }
  function occRun() {
    var list = occDue();
    if (!list.length) return;
    var st = S();
    for (var i = 0; i < list.length; i++) {
      st.settings.occDone[list[i].o.key] = list[i].tag;
      occNotify(list[i].o);
    }
    try { A.save(); } catch (e) {}
    App.occShow(list[0].o);
  }
  App.occRun = occRun;
  App.occDebug = function (h) { if (typeof h === 'number') OCC_HOUR = h; return OCC_HOUR; };
  App.action('occToggle', function (arg) {
    var key = A.arg1 ? A.arg1(arg) : String(arg || '');
    var occ = occState();
    if (!key || !(key in occ)) return;
    occ[key] = !occ[key];
    try { A.save(); } catch (e) {}
    try { A.render(); } catch (e) {}
    try { A.toast(occ[key] ? 'إشعار ' + occName(key) + ' اتفتح' : 'إشعار ' + occName(key) + ' اتقفل'); } catch (e) {}
  });
  setTimeout(function () { try { occRun(); } catch (e) {} }, 2500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { try { occRun(); } catch (e) {} } });

  /* خيار «عاصمة بلدي»: الافتراضي لما المستخدم ما يختارش مدينة بنفسه */
  function autoCityLabel() {
    var cap = window.App && window.App._ && window.App._.capitalCity
      ? window.App._.capitalCity(window.App._.profileCountry()) : null;
    /* اسم المدينة بلغة الواجهة: A.city() بيرجّع الاسم المناسب للغة (وعاصمة
       البلد بالإنجليزي «Egypt · capital») */
    var shown = cap ? (A.city ? A.city().n : cap.n) : '';
    return 'عاصمة بلدي (تلقائي)' + (shown ? ' — ' + shown : '');
  }
  /* ضبط التاريخ الهجري يدوي: الإزاحة محفوظة في الإعدادات وبتتطبّق في A.hijri */
  function hijriShiftNow() {
    var n = parseInt(S().settings.hijriShift, 10);
    return isNaN(n) ? 0 : n;
  }
  function hijriShiftLabel() {
    var n = hijriShiftNow();
    if (!n) return 'مطابق لأم القرى';
    return (n > 0 ? '+' + A.arNum(n) : '−' + A.arNum(-n)) + ' يوم';
  }
  App.hijriStep = function (d) {
    var cur = hijriShiftNow();
    var next = (d === 0) ? 0 : Math.max(-5, Math.min(5, cur + d));
    S().settings.hijriShift = next;
    A.save(); A.render();
    if (next === cur) A.toast('أقصى ضبط ±٥ أيام');
    else A.toast('التاريخ الهجري: ' + A.hijriLabel(new Date()));
  };
  var PRAYERS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  /* خمس درجات و«طبيعي» في النص: هو اللي الصفحة بتترسم عليه أصلًا، والباقي
     معامل تكبير/تصغير على نوع الحرف والمسافة بين السطور مع بعض */
  var SIZES = [{ n: 'صغير', px: 18 }, { n: 'طبيعي', px: 20 }, { n: 'متوسط', px: 21.5 }, { n: 'كبير', px: 23 }, { n: 'كبير جدًا', px: 24.5 }];
  /* ١٠ مظاهر بس، ألوان هادية. كل مظهر ليه نسخة فاتحة ونسخة داكنة في
     style.css — والوضع (فاتح/داكن) مستقل تمامًا عن اختيار المظهر. */
  var PALETTES = [
    ['classic', 'كلاسيكي', '#2A8C70', '#FCF6E9', 'light'],
    ['sand', 'رملي', '#9A7434', '#FBF4E4', 'light'],
    ['sage', 'أخضر فاتح', '#4E7C5B', '#F6FAF4', 'light'],
    ['sky', 'أزرق فاتح', '#3D6E9E', '#F7FAFD', 'light'],
    ['rose', 'وردي هادئ', '#A6415A', '#FCF6F3', 'light'],
    ['night', 'ليل', '#141926', '#C3CFE4', 'dark'],
    ['charcoal', 'فحمي', '#1B1B1B', '#C9A24A', 'dark'],
    ['forest', 'أخضر غامق', '#14201B', '#9ED0AA', 'dark'],
    ['plum', 'بنفسجي', '#211727', '#D9B0D0', 'dark'],
    ['stone', 'رمادي دافئ', '#1D1B16', '#C9A86A', 'dark']
  ];
  function paletteChoices() {
    var selected = App.paletteId();
    return '<div class="palette-choices" role="group" aria-label="ألوان الواجهة">' + PALETTES.map(function (p) {
      var on = p[0] === selected;
      return '<button type="button" class="palette-choice' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-palette-choice="' + p[0] + '" data-act="palette" data-arg="' + p[0] + '">' +
        '<span class="palette-swatch" aria-hidden="true"><i style="background:' + p[2] + '"></i><i style="background:' + p[3] + '"></i></span>' +
        '<span class="palette-name">' + p[1] + '</span><span class="palette-check" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
    }).join('') + '</div>';
  }
  var REMIND = [[0, 'متوقف'], [5, '٥ دقائق'], [10, '١٠ دقائق'], [15, '١٥ دقيقة'], [30, 'نصف ساعة'], [45, '٤٥ دقيقة'], [60, 'ساعة']];
  /* صوت التذكير قبل الصلاة: آية «إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ
     كِتَابًا مَوْقُوتًا» بصوت المنشاوي (اختيار خالد)، أو صوت الأذان نفسه */
  var REMSOUNDS = [
    ['ayah', 'آية التذكير — محمد صديق المنشاوي'],
    ['adhan', 'نفس صوت الأذان المختار'],
    ['silent', 'بدون صوت (إشعار بس)']
  ];

  A.MUSHAF_SIZES = SIZES;

  /* ---------- small ui helpers ---------- */
  function seg(opts, cur, fn) {
    return '<div class="seg">' + opts.map(function (o) {
      return '<button class="' + (String(o[0]) === String(cur) ? 'on' : '') +
        '" data-act="' + fn + '" data-arg="[&quot;' + o[0] + '&quot;]">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  /* سويتش الإعدادات: بياخد اسم الفعل ووسائطه، مش نص كود */
  function sw(on, act, args) {
    var a = args ? JSON.stringify(args).replace(/"/g, '&quot;') : '[]';
    return '<button class="switch' + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + a + '"><i></i></button>';
  }
  function notifOk() {
    var ok = true;
    if (N && N.notificationsEnabled) { try { ok = N.notificationsEnabled(); } catch (e) {} }
    return ok;
  }

  /* ---------- كارت الأذان والتذكير ----------
     اتنقل من الإعدادات لشاشة مواقيت الصلاة (طلب خالد، ٢٩ ديسمبر). */
  App.adhanSettingsCard = function () {
    var st = S().settings;
    var adhans = window.App.ADHANS || [];
    var ok = notifOk();
    var perPrayer = PRAYERS.map(function (p) {
      return '<div class="srow"><span>' + p[1] + '</span>' + sw(!!st.adhanPer[p[0]], 'togglePer', [p[0]]) + '</div>';
    }).join('');
    var sounds = adhans.map(function (a) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + (st.adhanSound === a.id ? ' on' : '') + '" data-act="setAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '"></button>' +
          a.name + '</span>' +
        '<button class="btn-line mini" data-act="testAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '">اسمع</button></div>';
    }).join('');
    var remSounds = REMSOUNDS.map(function (r) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + ((st.reminderSound || 'ayah') === r[0] ? ' on' : '') + '" data-act="setReminderSound" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '"></button>' +
          r[1] + '</span>' +
        (r[0] === 'silent' ? '' : '<button class="btn-line mini" data-act="testReminder" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '">اسمع</button>') +
        '</div>';
    }).join('');
    return '<div class="card"><div class="card-h"><h3>الأذان والتذكير</h3>' +
      '<span class="pill ' + (st.adhanOn ? 'p-low' : 'p-mid') + '">' + (st.adhanOn ? 'الأذان مفعّل' : 'الأذان متوقف') + '</span></div>' +
      '<div class="srow"><span>الأذان مفعّل</span>' + sw(!!st.adhanOn, 'toggleAdhan') + '</div>' +
      '<div class="hint">' + A.t('يوقف هذا المفتاح الأذان لجميع الصلوات. يمكنك إيقافه لصلاة معيّنة من الخيارات أدناه.') + '</div>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 0">الصلوات التي يُفعّل لها الأذان؟</div>' +
      perPrayer +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">صوت الأذان</div>' +
      sounds +
      '<div class="srow"><span>تذكير قبل الصلاة</span>' +
        '<select onchange="App.setReminder(this.value)">' +
        REMIND.map(function (r) { return '<option value="' + r[0] + '"' + (st.reminderMin === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') +
        '</select></div>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">صوت التذكير</div>' +
      remSounds +
      '<div class="srow"><span>إشعارات التطبيق</span>' +
        '<span class="dot-badge' + (ok ? '' : ' bad') + '"><i></i>' + (ok ? 'مفعّلة' : 'غير مفعّلة') + '</span></div>' +
      (ok ? '' : '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="askNotif" data-arg="[]">اسمح بالإشعارات</button>') +
      '</div>';
  };

  /* ================= الإعدادات ================= */
  /* ---------- تبويبات الإعدادات ----------
     الشاشة كانت سكرول طويل؛ بقت ٥ تبويبات، والمحتوى نفسه ما اتغيّرش: كل عنوان
     .grp مع الكارت اللي تحته بيتلمّ في .msec ويتحدد تبويبه من اسم العنوان. */
  var MORE_TABS = [
    ['personal', 'بياناتي'],
    ['notif', 'الإشعارات'],
    ['prayer', 'الصلاة'],
    ['look', 'المظهر'],
    ['more', 'المزيد']
  ];
  var MORE_MAP = {
    'الشاشة الرئيسية': 'more',
    'تعديل البيانات الشخصية': 'personal',
    'الإشعارات': 'notif',
    'إشعارات المناسبات': 'notif',
    'تذكير الصيام': 'notif',
    'الصلاة والمواقيت': 'prayer',
    'التاريخ الهجري': 'prayer',
    'المظهر': 'look',
    'المصحف والتلاوة': 'more',
    'البيانات': 'more',
    'رأيك يهمنا': 'more',
    'استعادة': 'more',
    'عن التطبيق': 'more'
  };

  /* ---------- عن التطبيق ----------
     قسم جوه تبويب «المزيد»: الشعار، رسالة التطبيق، الصدقة الجارية،
     الاسم/الإصدار/آخر تحديث، إيه الجديد، الخصوصية، المصادر، تنبيه المواقيت،
     المطور، وزر المشاركة. */
  var AB_IC = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10" width="15" height="10.5" rx="3"/><path d="M8 10V7.4a4 4 0 0 1 8 0V10"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"/></svg>',
    flag: '<svg viewBox="0 0 22 15" aria-hidden="true"><rect width="22" height="15" fill="#000"/><rect y="5" width="22" height="5" fill="#fff"/><rect y="10" width="22" height="5" fill="#109D58"/><path d="M0 0 9 7.5 0 15Z" fill="#E4312B"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#E06B5B" d="M12 20.4S4 15.6 4 10.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8 2.8c0 5.2-8 10-8 10z"/></svg>'
  };
  function abLabel(icon, text) {
    return '<div class="grp2"><span class="g2i">' + icon + '</span><span>' + text + '</span></div>';
  }
  var SADAQA_MAP = '<svg class="sad-map" viewBox="0 0 100 272.4" aria-label="خريطة فلسطين" role="img"><defs><clipPath id="rafiqPalClip" clipPathUnits="userSpaceOnUse"><path d="M96.17 0.00 L96.33 0.16 L95.91 0.58 L95.91 1.84 L95.49 2.99 L94.07 4.30 L93.18 4.67 L93.44 5.35 L95.07 6.35 L93.18 8.87 L93.18 9.29 L95.17 10.86 L95.38 14.11 L96.75 14.85 L96.96 17.05 L95.59 19.25 L95.59 20.30 L97.90 21.25 L97.69 22.61 L98.43 28.91 L100.00 31.64 L100.00 32.37 L99.48 33.42 L98.85 33.74 L97.59 36.15 L97.27 36.99 L97.48 38.46 L96.96 40.14 L93.91 43.70 L92.55 45.80 L91.24 46.27 L88.51 47.95 L86.10 50.05 L85.36 50.37 L83.47 50.47 L80.69 53.15 L80.90 54.20 L81.43 54.51 L81.43 54.83 L81.01 54.93 L81.01 55.46 L81.32 55.98 L81.85 58.81 L81.69 59.08 L81.27 59.08 L81.06 59.60 L80.69 59.65 L81.01 61.02 L80.22 61.07 L80.17 61.65 L81.01 61.96 L81.85 63.12 L81.85 63.54 L81.37 63.69 L80.69 64.59 L80.69 65.01 L81.43 65.53 L81.43 65.95 L80.80 66.26 L81.01 66.89 L80.48 67.21 L80.59 67.73 L80.17 67.84 L80.59 68.89 L79.96 69.20 L79.96 69.83 L81.01 71.83 L80.75 72.09 L80.69 71.62 L80.22 71.56 L80.17 72.14 L80.48 72.67 L80.48 74.87 L81.01 75.81 L80.69 76.65 L80.69 78.33 L80.90 79.38 L81.43 80.22 L80.80 80.64 L80.69 81.27 L81.43 81.37 L80.48 84.84 L80.59 86.94 L79.96 87.46 L80.17 88.30 L79.22 90.08 L79.22 91.03 L79.75 91.76 L78.80 92.50 L78.49 93.65 L78.59 97.01 L79.22 98.48 L79.33 100.47 L79.85 101.63 L79.64 102.36 L78.70 102.78 L78.59 103.62 L79.96 108.76 L79.33 109.81 L79.33 110.44 L80.59 114.11 L78.70 116.21 L75.87 122.61 L74.82 128.80 L74.40 139.09 L73.35 142.13 L72.30 143.91 L72.30 144.54 L72.61 144.86 L72.51 146.33 L71.04 149.16 L71.04 150.31 L71.67 152.94 L73.45 157.03 L73.66 157.97 L73.56 159.65 L70.62 165.74 L70.30 167.52 L70.30 169.94 L69.67 171.09 L67.26 173.50 L66.53 174.97 L66.21 179.80 L64.32 181.90 L64.01 182.63 L63.06 187.04 L59.60 193.97 L56.98 202.47 L56.66 204.35 L55.61 206.98 L55.61 208.87 L56.77 210.86 L56.98 211.70 L56.87 212.96 L55.72 215.16 L55.30 218.42 L54.77 219.88 L54.77 222.09 L55.93 226.18 L55.93 228.59 L54.88 231.01 L52.36 234.89 L51.73 237.30 L51.73 238.35 L51.00 239.93 L50.58 242.24 L50.26 248.11 L47.01 257.24 L46.69 261.44 L46.27 262.80 L45.23 264.59 L44.81 266.37 L44.81 267.94 L42.29 272.35 L40.66 272.40 L38.82 268.78 L38.41 267.21 L38.51 262.07 L37.15 255.77 L32.00 241.29 L31.69 236.46 L23.71 213.27 L23.08 212.22 L20.20 209.65 L19.31 208.55 L19.20 207.19 L19.83 204.56 L19.83 203.52 L18.15 201.10 L17.84 197.11 L16.47 191.66 L7.56 167.94 L1.57 148.95 L0.00 145.80 L0.00 145.38 L0.89 144.81 L2.26 143.23 L4.72 141.08 L5.93 138.82 L8.71 136.88 L9.65 134.89 L14.27 130.06 L15.95 127.65 L17.00 125.55 L18.47 123.66 L24.13 114.11 L28.75 103.52 L30.33 100.89 L32.11 95.12 L32.00 93.76 L32.95 92.92 L37.78 77.91 L41.24 60.49 L41.97 58.18 L42.29 54.83 L42.60 54.09 L42.50 52.73 L43.86 47.48 L44.18 40.98 L44.70 39.61 L45.59 39.14 L46.43 39.24 L47.69 40.19 L48.95 40.29 L51.31 37.51 L52.05 34.26 L51.94 33.84 L51.21 33.42 L51.63 32.58 L52.05 28.07 L52.99 25.24 L52.78 23.45 L53.41 22.72 L53.31 21.98 L58.71 22.25 L59.44 21.62 L61.33 21.83 L63.33 21.09 L64.38 21.09 L65.69 21.98 L67.10 24.24 L68.36 24.24 L71.30 23.40 L74.24 22.14 L75.92 22.04 L76.50 20.51 L77.96 18.00 L78.28 16.32 L78.38 12.54 L78.70 11.28 L80.06 8.66 L80.75 8.50 L82.06 10.44 L82.95 11.12 L83.37 11.12 L84.26 10.23 L84.52 9.23 L85.05 8.92 L86.20 8.92 L86.67 8.03 L89.03 5.56 L91.66 5.14 L93.13 4.30 L94.23 3.20 L95.28 1.00 Z"/></clipPath></defs><g clip-path="url(#rafiqPalClip)"><rect x="0" y="0" width="100" height="90.80" fill="#0B0B0B"/><rect x="0" y="90.80" width="100" height="90.80" fill="#FFFFFF"/><rect x="0" y="181.60" width="100" height="90.80" fill="#109D58"/><path d="M0 0 L46.00 136.20 L0 272.40 Z" fill="#E4312B"/></g><path d="M96.17 0.00 L96.33 0.16 L95.91 0.58 L95.91 1.84 L95.49 2.99 L94.07 4.30 L93.18 4.67 L93.44 5.35 L95.07 6.35 L93.18 8.87 L93.18 9.29 L95.17 10.86 L95.38 14.11 L96.75 14.85 L96.96 17.05 L95.59 19.25 L95.59 20.30 L97.90 21.25 L97.69 22.61 L98.43 28.91 L100.00 31.64 L100.00 32.37 L99.48 33.42 L98.85 33.74 L97.59 36.15 L97.27 36.99 L97.48 38.46 L96.96 40.14 L93.91 43.70 L92.55 45.80 L91.24 46.27 L88.51 47.95 L86.10 50.05 L85.36 50.37 L83.47 50.47 L80.69 53.15 L80.90 54.20 L81.43 54.51 L81.43 54.83 L81.01 54.93 L81.01 55.46 L81.32 55.98 L81.85 58.81 L81.69 59.08 L81.27 59.08 L81.06 59.60 L80.69 59.65 L81.01 61.02 L80.22 61.07 L80.17 61.65 L81.01 61.96 L81.85 63.12 L81.85 63.54 L81.37 63.69 L80.69 64.59 L80.69 65.01 L81.43 65.53 L81.43 65.95 L80.80 66.26 L81.01 66.89 L80.48 67.21 L80.59 67.73 L80.17 67.84 L80.59 68.89 L79.96 69.20 L79.96 69.83 L81.01 71.83 L80.75 72.09 L80.69 71.62 L80.22 71.56 L80.17 72.14 L80.48 72.67 L80.48 74.87 L81.01 75.81 L80.69 76.65 L80.69 78.33 L80.90 79.38 L81.43 80.22 L80.80 80.64 L80.69 81.27 L81.43 81.37 L80.48 84.84 L80.59 86.94 L79.96 87.46 L80.17 88.30 L79.22 90.08 L79.22 91.03 L79.75 91.76 L78.80 92.50 L78.49 93.65 L78.59 97.01 L79.22 98.48 L79.33 100.47 L79.85 101.63 L79.64 102.36 L78.70 102.78 L78.59 103.62 L79.96 108.76 L79.33 109.81 L79.33 110.44 L80.59 114.11 L78.70 116.21 L75.87 122.61 L74.82 128.80 L74.40 139.09 L73.35 142.13 L72.30 143.91 L72.30 144.54 L72.61 144.86 L72.51 146.33 L71.04 149.16 L71.04 150.31 L71.67 152.94 L73.45 157.03 L73.66 157.97 L73.56 159.65 L70.62 165.74 L70.30 167.52 L70.30 169.94 L69.67 171.09 L67.26 173.50 L66.53 174.97 L66.21 179.80 L64.32 181.90 L64.01 182.63 L63.06 187.04 L59.60 193.97 L56.98 202.47 L56.66 204.35 L55.61 206.98 L55.61 208.87 L56.77 210.86 L56.98 211.70 L56.87 212.96 L55.72 215.16 L55.30 218.42 L54.77 219.88 L54.77 222.09 L55.93 226.18 L55.93 228.59 L54.88 231.01 L52.36 234.89 L51.73 237.30 L51.73 238.35 L51.00 239.93 L50.58 242.24 L50.26 248.11 L47.01 257.24 L46.69 261.44 L46.27 262.80 L45.23 264.59 L44.81 266.37 L44.81 267.94 L42.29 272.35 L40.66 272.40 L38.82 268.78 L38.41 267.21 L38.51 262.07 L37.15 255.77 L32.00 241.29 L31.69 236.46 L23.71 213.27 L23.08 212.22 L20.20 209.65 L19.31 208.55 L19.20 207.19 L19.83 204.56 L19.83 203.52 L18.15 201.10 L17.84 197.11 L16.47 191.66 L7.56 167.94 L1.57 148.95 L0.00 145.80 L0.00 145.38 L0.89 144.81 L2.26 143.23 L4.72 141.08 L5.93 138.82 L8.71 136.88 L9.65 134.89 L14.27 130.06 L15.95 127.65 L17.00 125.55 L18.47 123.66 L24.13 114.11 L28.75 103.52 L30.33 100.89 L32.11 95.12 L32.00 93.76 L32.95 92.92 L37.78 77.91 L41.24 60.49 L41.97 58.18 L42.29 54.83 L42.60 54.09 L42.50 52.73 L43.86 47.48 L44.18 40.98 L44.70 39.61 L45.59 39.14 L46.43 39.24 L47.69 40.19 L48.95 40.29 L51.31 37.51 L52.05 34.26 L51.94 33.84 L51.21 33.42 L51.63 32.58 L52.05 28.07 L52.99 25.24 L52.78 23.45 L53.41 22.72 L53.31 21.98 L58.71 22.25 L59.44 21.62 L61.33 21.83 L63.33 21.09 L64.38 21.09 L65.69 21.98 L67.10 24.24 L68.36 24.24 L71.30 23.40 L74.24 22.14 L75.92 22.04 L76.50 20.51 L77.96 18.00 L78.28 16.32 L78.38 12.54 L78.70 11.28 L80.06 8.66 L80.75 8.50 L82.06 10.44 L82.95 11.12 L83.37 11.12 L84.26 10.23 L84.52 9.23 L85.05 8.92 L86.20 8.92 L86.67 8.03 L89.03 5.56 L91.66 5.14 L93.13 4.30 L94.23 3.20 L95.28 1.00 Z" fill="none" stroke="#17241F" stroke-opacity=".5" stroke-width="1.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  var ABOUT_UPDATED = '2026-12-29';
  var ABOUT_UPDATES = [
    ['1.13.104', 'قسم «عن التطبيق» جوه «المزيد»: الإصدار وآخر تحديث وإيه الجديد والمصادر والخصوصية، وخريطة فلسطين بلون العلم.'],
    ['1.13.101', 'خانة اسم واحدة في «بياناتي»، تكتب فيها عربي أو إنجليزي.'],
    ['1.13.100', 'الأذان بيشتغل من غير مشغل صوت، وإشعاره فيه زرار «إيقاف الأذان».'],
    ['1.13.99', 'إعدادات الشاشة الرئيسية وإعدادات الفيديو اتنقلوا لتبويب «المزيد».'],
    ['1.13.97', 'مفتاح الاهتزاز في شاشة الأذكار وشاشة المسبحة، والاهتزاز نفسه اشتغل.'],
    ['1.13.94', 'الإعدادات بقت خمسة تبويبات: بياناتي · الإشعارات · الصلاة · المظهر · المزيد.'],
    ['1.13.91', 'تذكير الصيام: الاتنين والخميس والأيام البيض، وله إشعار لوحده.'],
    ['1.13.90', 'إشعارات المناسبات مرتبة بأقرب موعد جاي لكل مناسبة.']
  ];
  function aboutDate(iso) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var d = new Date(iso + 'T00:00:00');
    return A.arNum(d.getDate()) + ' ' + m[d.getMonth()] + ' ' + A.arNum(d.getFullYear());
  }
  function moreTab() {
    var st = S();
    if (!st.settings || typeof st.settings !== 'object') st.settings = {};
    var t = st.settings.moreTab;
    for (var i = 0; i < MORE_TABS.length; i++) if (MORE_TABS[i][0] === t) return t;
    return MORE_TABS[0][0];
  }
  function moreTabsHTML(act) {
    return MORE_TABS.map(function (t) {
      return '<button class="mtab' + (t[0] === act ? ' on' : '') + '" data-act="moreTab" data-tab="' + t[0] + '" ' +
        'data-arg="[&quot;' + t[0] + '&quot;]">' + t[1] + '</button>';
    }).join('');
  }
  function moreBuild(all) {
    var host = document.getElementById('s-more');
    if (!host) return;
    var act = moreTab();
    host.innerHTML = '<div id="more-wrap"></div>';
    var wrap = host.querySelector('#more-wrap');
    wrap.innerHTML = all;
    var hdr = wrap.querySelector('.hdr');
    var bar = document.createElement('div');
    bar.className = 'mtabs';
    bar.innerHTML = moreTabsHTML(act);
    if (hdr) hdr.parentNode.insertBefore(bar, hdr.nextSibling);
    else wrap.insertBefore(bar, wrap.firstChild);
    var kids = [].slice.call(wrap.children), cur = null;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k === bar || k === hdr) continue;
      if (k.classList && k.classList.contains('grp')) {
        cur = document.createElement('div');
        cur.className = 'msec';
        cur.setAttribute('data-tab', k.getAttribute('data-tab') || MORE_MAP[(k.textContent || '').trim()] || 'more');
        wrap.insertBefore(cur, k);
        cur.appendChild(k);
      } else if (cur) {
        cur.appendChild(k);
      }
    }
    var secs = wrap.querySelectorAll('.msec');
    for (var j = 0; j < secs.length; j++) {
      secs[j].style.display = secs[j].getAttribute('data-tab') === act ? '' : 'none';
    }
  }
  if (App.action) App.action('moreTab', function (arg) {
    var id = A.arg1 ? A.arg1(arg) : String(arg || '');
    var ok = false;
    for (var i = 0; i < MORE_TABS.length; i++) if (MORE_TABS[i][0] === id) ok = true;
    if (!ok) return;
    var st = S();
    if (!st.settings || typeof st.settings !== 'object') st.settings = {};
    st.settings.moreTab = id;
    try { A.save(); } catch (e) {}
    var host = document.getElementById('s-more');
    if (!host) return;
    var secs = host.querySelectorAll('.msec');
    for (var j = 0; j < secs.length; j++) secs[j].style.display = secs[j].getAttribute('data-tab') === id ? '' : 'none';
    var btns = host.querySelectorAll('.mtab');
    for (var k = 0; k < btns.length; k++) btns[k].classList.toggle('on', btns[k].getAttribute('data-tab') === id);
    try { window.scrollTo(0, 0); } catch (e) {}
  });

  if (App.action) App.action('aboutShare', function () {
    var url = location.origin + location.pathname;
    var text = 'رفيق — رفيقك في يومك: المصحف والأذكار ومواقيت الصلاة ومهامك وأهدافك في مكان واحد، على جهازك دون حساب ولا تتبّع.';
    if (navigator.share) {
      navigator.share({ title: 'رفيق', text: text, url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { A.toast('اتنسخ رابط التطبيق'); }, function () { A.toast(url); });
      return;
    }
    A.toast(url);
  });

  App.screens.more = function () {
    var st = S().settings;
    var adhans = window.App.ADHANS || [];
    var sizeIdx = Math.max(0, Math.min(SIZES.length - 1, st.mushafSize == null ? 1 : (st.mushafSize | 0)));
    var ok = notifOk();

    var perPrayer = PRAYERS.map(function (p) {
      /* الوسيط بيتحول لـJSON جوه sw()، فبنبعت الاسم نفسه مش بين علامات —
         الاقتباس الزيادة كان بيعمل مفتاح جديد اسمه "\"fajr\"" والمفتاح
         الحقيقي ما بيتغيرش، فالمفتاح كان بيرجع لحاله بعد كل ضغطة */
      return '<div class="srow"><span>' + p[1] + '</span>' + sw(!!st.adhanPer[p[0]], 'togglePer', [p[0]]) + '</div>';
    }).join('');

    var sounds = adhans.map(function (a) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + (st.adhanSound === a.id ? ' on' : '') + '" data-act="setAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '"></button>' +
          a.name + '</span>' +
        '<button class="btn-line mini" data-act="testAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '">اسمع</button></div>';
    }).join('');

    var remSounds = REMSOUNDS.map(function (r) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + ((st.reminderSound || 'ayah') === r[0] ? ' on' : '') + '" data-act="setReminderSound" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '"></button>' +
          r[1] + '</span>' +
        (r[0] === 'silent' ? '' : '<button class="btn-line mini" data-act="testReminder" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '">اسمع</button>') +
        '</div>';
    }).join('');

    var locState = st.locating ? 'locating' : (st.locState || (st.gps ? 'fixed' : ''));
    var locWhy = {
      denied: 'لم يُسمح بالوصول إلى الموقع',
      off: 'خدمة الموقع مقفولة على الهاتف',
      timeout: 'لم يصل موقع جديد',
      failed: 'تعذّر تحديد الموقع'
    }[locState];
    var locFallback = (st.gps && st.lat != null) ? 'المواقيت على آخر موقع محدد' : 'المواقيت على مدينتك المختارة';
    var locLine = locState === 'locating' ? 'جارٍ تحديد موقعك…'
      : locState === 'fixed' ? 'موقعك محدد' + (st.locAcc ? ' · دقة ≈ ' + A.arNum(Math.round(st.locAcc)) + ' م' : '')
      : locState === 'last' ? 'آخر موقع معروف' + (st.locAge ? ' قبل ' + A.arNum(Math.max(1, Math.round(st.locAge / 60000))) + ' دقيقة' : '')
      : locWhy ? locWhy + ' — ' + locFallback
      : locFallback;
    var gpsRow =
      '<div class="srow"><span>الموقع</span><b style="font-size:12.5px;color:var(--teal);max-width:60%;text-align:left;line-height:1.5">' + locLine + '</b></div>' +
      '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="useGps" data-arg="[]">' + (st.locating ? 'جارٍ التحديد…' : 'حدّد موقعي الآن') + '</button>' +
      (st.gps ? '<button class="btn-line" style="width:100%;margin-top:8px" data-act="useCity" data-arg="[]">استخدم مدينتي المختارة</button>' : '') +
      '<div class="hint">' + A.t("لو تعذّر تحديد الموقع تفضل المواقيت محسوبة من المدينة المختارة تحت.") + '</div>';

    var ALL =
      '<div class="hdr"><div><div class="sub">' + A.t('جميع أقسام التطبيق') + ' · ' + A.t('الإصدار') + ' ' + A.arNum(VERSION) + '</div><h1>' + A.t('الإعدادات') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.gear + '</div></div>' +

            '<div class="grp">تعديل البيانات الشخصية</div>' +
      App.ui.card(
        '<label class="ob-lbl">' + A.t('الاسم') + '</label>' +
        '<input class="ob-in" id="pf-name" type="text" dir="auto" value="' + A.esc((A.state().profile && A.state().profile.name) || '') + '" placeholder="اسمك — عربي أو إنجليزي">' +
        '<label class="ob-lbl" style="margin-top:12px">العمر</label>' +
        '<input class="ob-in" id="pf-age" type="number" min="5" max="120" inputmode="numeric" value="' + A.esc(String(window.App.profileAge ? window.App.profileAge() : '')) + '" placeholder="كام سنة">' +
        '<label class="ob-lbl" style="margin-top:12px">البلد</label>' +
        window.App.countryField('pf-country', (A.state().profile || {}).country) +
        '<button class="btn-teal" style="width:100%;margin-top:12px" data-act="saveProfile" data-arg="[]">حفظ</button>') +


'<div class="grp">الإشعارات</div>' +
      App.ui.card(
        '<div class="srow" style="border:0;padding-bottom:4px"><span>إشعارات الرسائل</span><b style="font-size:12.5px;color:var(--teal)">' + notifLabel() + '</b></div>' +
        (notifAskable() ? '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="notifEnable" data-arg="[]">فعّل الإشعارات</button>' : '') +
        '<div class="hint" style="margin-top:6px">لو الإشعارات متوقفة من المتصفح: علامة القفل جنب العنوان ← الإشعارات ← سماح.</div>'
      ) +
      '<div class="grp">إشعارات المناسبات</div>' +
      (function () {
        var occ = occState();
        return App.ui.card(
          '<div class="hint" style="margin:0 0 8px">الإشعار بيطلع بعد مغرب الليلة اللي قبل المناسبة بمواقيت مدينتك، والنص جاهز. تحت كل مناسبة أقرب موعد جاي ليها. لو إشعارات المتصفح مقفولة، النص بيظهر جوه التطبيق أول ما تفتحه الليلة دي.</div>' +
          occSorted().map(function (o) {
            var dl = occDateLabel(o.key);
            return '<div class="srow"><span>' + o.name + (dl ? '<span class="muted" style="font-size:11.5px;display:block">' + dl + '</span>' : '') + '</span>' +
              sw(occ[o.key], 'occToggle', [o.key]) + '</div>';
          }).join('')
        );
      })() +
      '<div class="grp">تذكير الصيام</div>' +
      (function () {
        var oc = occState();
        return App.ui.card(
          '<div class="hint" style="margin:0 0 8px">إشعار بعد مغرب الليلة اللي قبل الصيام بمواقيت مدينتك. تحت كل تذكير أقرب يوم جاي.</div>' +
          RPT.map(function (r) {
            var dl = rptLabel(r.key);
            return '<div class="srow"><span>' + r.name + (dl ? '<span class="muted" style="font-size:11.5px;display:block">' + dl + '</span>' : '') + '</span>' +
              sw(oc[r.key], 'occToggle', [r.key]) + '</div>';
          }).join('')
        );
      })() +
      '<div class="grp">المظهر</div>' +
      App.ui.card(App.ui.btn(A.t('تخصيص الرئيسية'), 'homeCustomize', { ghost: true, style: 'width:100%' })) +
      App.ui.card(
        '<div class="srow" style="border:0;padding-bottom:6px"><span>' + A.t('اللغة') + '</span></div>' +
        '<div class="chips" style="margin:0;padding:0 0 4px;flex-wrap:wrap;overflow:visible">' +
          (window.I18N_LANGS || [['ar', 'العربية']]).map(function (L) {
            return '<button class="chip' + ((A.state().settings.lang || 'ar') === L[0] ? ' on' : '') +
              '" data-act="setLang" data-arg="[&quot;' + L[0] + '&quot;]">' + L[1] + '</button>';
          }).join('') 
      ) +
        '<div class="hint" style="margin-top:0">' + A.t('الترجمة للواجهة والمحتوى. القرآن والتفسير بيفضلوا عربي في كل لغة، والسيرة النبوية عربي وإنجليزي.') + '</div>' +
        '<div class="srow" style="border:0;padding-bottom:6px;margin-top:10px"><span>وضع الشاشة</span></div>' +
        seg([['auto', 'حسب النظام'], ['light', 'فاتح'], ['dark', 'داكن']], st.theme || 'auto', 'setTheme') +
        '<div class="hint">' + A.t("«حسب النظام» يتبع التطبيق مظهر النظام تلقائيًا.") + '</div>' +
        '<div class="srow palette-heading"><span>ألوان الواجهة</span></div>' + paletteChoices() +
      '</div>' +

      '<div class="grp">الصلاة والمواقيت</div>' +
      App.ui.card(
        '<div class="srow"><span>المدينة (تُستخدم لو تعذّر تحديد الموقع)</span><select onchange="App.setCity(this.value)">' +
        '<option value=""' + ((!st.city || !A.CITIES[st.city]) ? ' selected' : '') + '>' + autoCityLabel() + '</option>' +
        Object.keys(A.CITIES).map(function (k) {
          return '<option value="' + k + '"' + (st.city === k && !st.gps ? ' selected' : '') + '>' + A.CITIES[k].n + '</option>';
        }).join('') + '</select></div>' +
        '<div class="srow"><span>طريقة الحساب</span><select onchange="App.setMethod(this.value)">' +
        Object.keys(window.Prayer.METHODS).map(function (k) {
          return '<option value="' + k + '"' + (st.method === k ? ' selected' : '') + '>' + window.Prayer.METHODS[k].name + '</option>';
        }).join('') + '</select></div>' +
        gpsRow +
        '<div class="srow"><span>نظام ٢٤ ساعة</span>' + sw(!!st.h24, 'toggle24') + '</div>' 
      ) +

      '<div class="grp">التاريخ الهجري</div>' +
      App.ui.card(
        '<div class="srow"><span>تاريخ اليوم</span>' +
          '<b style="font-size:13px">' + A.hijriLabel(new Date()) + '</b></div>' +
        '<div class="srow"><span>' + A.t('ضبط التاريخ الهجري يدوي') + '</span>' +
          '<span style="display:flex;align-items:center;gap:8px">' +
            '<button class="btn-line mini" style="white-space:nowrap" data-act="hijriStep" data-arg="[-1]">− يوم</button>' +
            '<b style="min-width:58px;text-align:center;font-size:12.5px">' + hijriShiftLabel() + '</b>' +
            '<button class="btn-line mini" style="white-space:nowrap" data-act="hijriStep" data-arg="[1]">+ يوم</button>' +
          '</span></div>' +
        (hijriShiftNow() ? '<button class="btn-line" style="width:100%;margin-top:8px" data-act="hijriStep" data-arg="[0]">' + A.t('إرجاع لتقويم أم القرى') + '</button>' : '') +
        '<div class="hint">' + A.t('التقويم أم القرى. لو بلدك متقدم أو متأخر يوم، ظبّطه من هنا وبيتطبّق في كل التطبيق.') + '</div>' 
      ) +

      '<div class="grp">الشاشة الرئيسية</div>' +
      App.ui.card(
        '<div class="rowlink" data-act="go" data-arg="[&quot;homecfg&quot;]"><span>إعدادات الشاشة الرئيسية</span>' + A.IC.chev + '</div>' +
        '<div class="rowlink" data-act="go" data-arg="[&quot;homevid&quot;]"><span>إعدادات الفيديو</span>' + A.IC.chev + '</div>' +
        '<div class="hint">التمدد والخلفية وشكل المؤقت ومقاطع أوقات الصلاة وفيديو الجمعة.</div>'
      ) +
      '<div class="grp">المصحف والتلاوة</div>' +
      App.ui.card(
        '<div class="rowlink" data-act="mushafSettings" data-arg="[]"><span>إعدادات المصحف</span><span class="val">حجم الخط · القارئ · المرجعيات</span></div>' +
        '<div class="hint">' + A.t('إعدادات القراءة نفسها موجودة جوّه المصحف كمان، من الترس اللي في شريط القارئ.') + '</div>' +
        '<div class="srow" style="border:0;padding-bottom:6px"><span>حجم خط المصحف</span></div>' +
        seg(SIZES.map(function (s, i) { return [i, s.n]; }), sizeIdx, 'App.setMushafSize') +
        '<div class="mushafPrev" style="font-size:' + SIZES[sizeIdx].px + 'px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' +
        '<div class="hint">' + A.t('نص المصحف متاح من دون إنترنت. تتطلب التلاوات غير المحفوظة اتصالًا بالإنترنت.') + '</div>' 
      ) +

      '<div class="grp">البيانات</div>' +
      App.ui.card(
        /* كارت النسخة الاحتياطية بالنص بيتملّى من p24-backup.js، عشان الصيغة
           تفضل نفس اللي التطبيق بيصدرها (JSON للحالة كلها) */
        '<div id="bk-card"></div>' +
        '<div class="rowlink" data-act="resetAll" data-arg="[]"><span class="danger">حذف كل البيانات</span>' + A.IC.chev + '</div>' +
        '<div class="hint">' + A.t('تشمل النسخة جميع المهام والأهداف والأذكار والمكتبة والمصروفات والإعدادات.') + '</div>' 
      ) +

      '<div class="grp">رأيك يهمنا</div>' +
      App.ui.card(
        '<div class="rowlink" data-act="fbOpen" data-arg="[]"><span>شكوى أو ملاحظة</span>' + A.IC.chev + '</div>' +
        '<div class="hint">اكتب لنا أي مشكلة أو اقتراح — بنقرا كل رسالة.</div>'
      ) +
      '<div class="grp">استعادة</div>' +
      App.ui.card(
        '<div class="rowlink" data-act="hcReset" data-arg="[]"><span>العودة إلى الإعدادات الافتراضية</span>' + A.IC.chev + '</div>' +
        '<div class="hint">' + A.t('ترجّع إعدادات الشاشة الرئيسية والفيديو (التمدد، الخلفية، المقاطع، شكل المؤقت) زي الأول. بياناتك التانية ما تتأثرش.') + '</div>'
      ) +

      '<div class="grp grp-about" data-tab="more"><span class="g2i">' + A.IC.spark + '</span><span>عــن الــتــطــبــيــق</span><span class="g2i">' + A.IC.spark + '</span></div>' +
      '<div class="about-hero"><img class="about-logo" src="icons/icon-192.png" alt="رفيق"></div>' +
      App.ui.card(
        '<div class="about-p">صُمِّم «رفيق» ليكون رفيقك.</div>' +
        '<div class="about-p">يجمع لك يومك في مكان واحد: المصحف بترتيل وتسميع وتفسير من كتب العلماء، والأذكار والمسبحة، ومواقيت الصلاة والأذان واتجاه القبلة، ومهامك وأهدافك وملاحظاتك ووِردك اليومي.</div>' +
        '<div class="about-p">كل ذلك على جهازك، دون حساب ولا تتبّع، ومعظمه يعمل دون إنترنت.</div>' +
        '<div class="about-p">غايته أن يخفّف عنك، ويعينك على وِردك ووقتك، وأن يبقى مجانيًا.</div>'
      ) +
      '<div class="about-rule"></div>' +
      '<div class="about-sadaqa">' +
        '<div class="sad-head"><span class="sad-flag">' + AB_IC.flag + '</span><span>صدقة جارية</span><span class="sad-heart">' + AB_IC.heart + '</span></div>' +
        SADAQA_MAP +
        '<div class="sad-text">وهذا العمل صدقة جارية عني وعن أهلي وأهلنا في غزة وفلسطين، وعن كل من ساهم في نشره، وعن جميع المسلمين، الأحياء منهم والأموات. نسأل الله القبول والإخلاص في العمل، وأن يتقبل منا صالح أعمالنا.</div>' +
      '</div>' +
      '<div class="about-rule"></div>' +
      abLabel(A.IC.books, 'المصادر') +
      App.ui.card(
        '<div class="about-src"><div class="as-l">المصحف والتفسير</div><div class="as-v">ابن كثير · السعدي · الواحدي</div></div>' +
        '<div class="about-src"><div class="as-l">المواقيت</div><div class="as-v">محسوبة فلكيًا على جهازك</div></div>'
      ) +
      abLabel(A.IC.icPrayer, 'المواقيت') +
      App.ui.card(
        '<div class="about-p" style="margin:0">المواقيت محسوبة على جهازك، وممكن تفرق دقيقة أو دقيقتين عن مسجدك.</div>'
      ) +
      abLabel(AB_IC.lock, 'الخصوصية') +
      App.ui.card(
        '<div class="srow"><span>بياناتك</span><b>على جهازك</b></div>' +
        '<div class="srow"><span>حساب</span><b>مفيش حساب</b></div>' +
        '<div class="srow"><span>تتبّع</span><b>مفيش تتبّع</b></div>'
      ) +
      abLabel(A.IC.spark, 'الإصدار') +
      App.ui.card(
        '<div class="srow"><span>الاسم</span><b>رفيق</b></div>' +
        '<div class="srow"><span>الإصدار</span><b>' + A.arDigits(VERSION) + '</b></div>' +
        '<div class="srow"><span>آخر تحديث</span><b>' + aboutDate(ABOUT_UPDATED) + '</b></div>' +
        '<div class="about-new-h">إيه الجديد</div>' +
        '<div class="about-new">' + ABOUT_UPDATES.map(function (u) {
          return '<div class="an-row"><span class="an-v">' + A.arDigits(u[0]) + '</span><span class="an-t">' + u[1] + '</span></div>';
        }).join('') + '</div>'
      ) +
      abLabel(AB_IC.user, 'المطور') +
      App.ui.card('<div class="about-dev"><div class="ad-n">خالد يسري</div><div class="ad-s">مطوّر «رفيق»</div></div>') +
      abLabel(A.IC.share, 'شارك التطبيق') +
      App.ui.card('<button class="btn-teal" style="width:100%" data-act="aboutShare" data-arg="[]">شارك التطبيق</button>');
    moreBuild(ALL);
  };

  /* ---------- setters ---------- */
  if (App.action) App.action('palette', function (id) {
    var btn = document.querySelector('[data-act="palette"][data-arg="' + id + '"]');
    if (btn) App.selectPalette(btn);
  });
  App.selectPalette = function (button) {
    var v = button && button.getAttribute('data-palette-choice');
    if (!PALETTES.some(function (p) { return p[0] === v; })) return;
    S().settings.palette = v;
    /* اختيار المظهر ما بيغيّرش الوضع (فاتح/داكن): كل مظهر ليه نسخة فاتحة
       ونسخة داكنة، والوضع بيفضل زي ما المستخدم معلّم عليه. */
    A.save(); App.applyTheme();
    var buttons = document.querySelectorAll('.palette-choice');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-palette-choice') === v;
      buttons[i].classList.toggle('on', on);
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      buttons[i].querySelector('.palette-check').textContent = on ? '✓' : '';
    }
  };
  App.setTheme = function (v) {
    S().settings.theme = v; A.save(); App.applyTheme(); A.render();
    A.toast(v === 'auto' ? 'سيتبع التطبيق مظهر النظام' : (v === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'));
  };
  App.toggleVibrate = function () {
    var st = S().settings;
    st.vibrate = st.vibrate === false;
    /* نفس مفتاح المسبحة: الشاشتين ما يتناقضوش */
    if (S().misbaha && typeof S().misbaha === 'object') S().misbaha.vibe = st.vibrate;
    A.save(); A.render();
    if (st.vibrate) { try { App.haptic(20); } catch (e) {} }
  };
  App.setMadhab = function (v) {
    S().settings.madhab = v; A.save(); App.syncNative(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.setReciter = function (v) {
    S().settings.reciter = +v; A.save(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.setMushafSize = function (v) {
    S().settings.mushafSize = +v; A.save();
    if (A._clearCache) A._clearCache();   /* كل صفحة بتترسم من جديد بالحجم الجديد */
    /* الشيت الأول وقبل الرسم: رسم شاشة المصحف ممكن يقفل الشيت، وساعتها
       refreshSheet بيرجع من غير ما يعمل حاجة — فالمعاينة والاختيار يفضلوا
       على حالهم لحد ما تخرج وتدخل تاني */
    if (A.refreshSheet) A.refreshSheet();
    A.render();
  };
  App.setReminder = function (v) {
    S().settings.reminderMin = +v; A.save(); App.syncNative(); A.render();
    A.toast(+v ? 'سيصلك تنبيه قبل الصلاة بـ' + (function (n) { return n; })(REMIND.filter(function (r) { return r[0] === +v; })[0][1]) : 'تم إيقاف التذكير');
  };
  App.setReminderSound = function (v) {
    S().settings.reminderSound = v; A.save();
    if (A.refreshSheet) A.refreshSheet();
    A.render();
    if (v !== 'silent') App.testReminder(v);
  };
  App.togglePer = function (k) {
    var st = S().settings;
    st.adhanPer[k] = !st.adhanPer[k];
    A.save(); App.syncNative(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.toggle24 = function () { var s = S().settings; s.h24 = !s.h24; A.save(); A.render(); if (A.refreshSheet) A.refreshSheet(); };
  App.setTasbeeh = function (v) { S().settings.tasbeehTarget = +v; A.save(); A.render(); if (A.refreshSheet) A.refreshSheet(); };

  /* ---------- backup / restore ---------- */
  function nativeHas(name) {
    if (!N) return false;
    try { return typeof N[name] === 'function'; } catch (e) { return false; }
  }

  App.backupNow = function () {
    if (!nativeHas('backupData')) { A.toast('النسخ الاحتياطي متاح على الهاتف فقط'); return; }
    var path = '';
    try { path = N.backupData(JSON.stringify(S())); } catch (e) { path = ''; }
    if (path) {
      A.render();
      A.toast('أُنشئت نسخة احتياطية: ' + path.split('/').pop());
    } else {
      A.toast('تعذّر حفظ النسخة — تحقّق من المساحة المتاحة على الهاتف');
    }
  };

  App.shareBackup = function () {
    if (!nativeHas('shareText')) { A.toast('المشاركة متاحة على الهاتف فقط'); return; }
    try { N.shareText(JSON.stringify(S())); } catch (e) { A.toast('المشاركة غير متاحة'); }
  };

  App.restoreSheet = function () {
    var items = [];
    if (nativeHas('listBackups')) {
      try { items = JSON.parse(N.listBackups() || '[]') || []; } catch (e) { items = []; }
    }
    var rows = '';
    for (var i = 0; i < items.length; i++) {
      rows += '<div class="listrow">' +
        '<div><div class="nm">' + A.esc(items[i].name) + '</div>' +
        '<div class="meta">' + A.esc(items[i].date || '') + ' · ' + A.arNum(Math.max(1, Math.round((items[i].size || 0) / 1024))) + ' كيلوبايت</div></div>' +
        '<button class="btn-teal mini" data-act="doRestore" data-arg="[&quot;' + A.esc(items[i].name) + '&quot;]">استرجع</button>' +
      '</div>';
    }
    if (!rows) rows = '<div class="empty">لا توجد نسخ احتياطية على الهاتف.<br>أنشئ نسخة أولًا من «إنشاء نسخة احتياطية».</div>';
    A.openSheet('<h3>استرجاع نسخة</h3>' + rows +
      '<div style="height:10px"></div>' +
      '<button class="go ghost" style="margin-top:8px" data-act="pasteRestore" data-arg="[]">استرجع من نص (لصق)</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.pasteRestore = function () {
    A.openSheet('<h3>استرجاع من نص</h3>' +
      '<div class="hint" style="margin:0 0 10px">الصق محتوى ملف النسخة الاحتياطي هنا.</div>' +
      '<textarea id="pasteBox" style="width:100%;height:120px;border:1px solid var(--line);border-radius:14px;padding:12px;' +
      'font-family:inherit;font-size:13px;background:var(--field);color:var(--ink);direction:ltr"></textarea>' +
      '<button class="go" style="margin-top:10px" data-act="doRestoreText" data-arg="[]">استرجع</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  function applyRestored(raw) {
    var n;
    try { n = JSON.parse(raw); } catch (e) { n = null; }
    /* a file that is not the app's own shape is refused whole: nothing of the
       current data is touched, so a bad file cannot cost a good state */
    if (!n || !A.validState(n)) { A.toast('ملف النسخة الاحتياطية غير صالح — بياناتك الحالية كما هي'); return false; }
    /* the state being replaced is kept as the fallback copy first */
    try {
      var cur = JSON.stringify(S());
      if (cur && cur.length > 10) localStorage.setItem('ky_v1_bak', cur);
    } catch (e) {}
    var d = A.defaults();
    for (var k in d) if (!(k in n)) n[k] = d[k];
    for (var j in d.settings) if (!(j in n.settings)) n.settings[j] = d.settings[j];
    if (!n.settings.adhanPer) n.settings.adhanPer = d.settings.adhanPer;
    A.applyState(n);
    App.applyTheme();
    App.syncNative();
    A.closeSheet();
    A.go('home');
    A.toast('استُعيدت البيانات');
    return true;
  }

  App.doRestore = function (name) {
    var raw = '';
    try { raw = N.readBackup(name) || ''; } catch (e) { raw = ''; }
    if (!raw) { A.toast('تعذّر قراءة هذه النسخة'); return; }
    if (!applyRestored(raw)) return;
  };

  App.doRestoreText = function () {
    var el = document.getElementById('pasteBox');
    var raw = el ? (el.value || '').trim() : '';
    if (!raw) { A.toast('ألصق النص أولًا'); return; }
    applyRestored(raw);
  };

  App.resetAll = function () {
    A.openSheet('<h3>حذف كل البيانات؟</h3>' +
      '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">سيؤدي هذا إلى حذف المهام والأهداف والعادات والأذكار والملاحظات والكتب والمصروفات والإعدادات. لا يمكن استعادتها من دون نسخة احتياطية.</div>' +
      '<button class="go" style="background:#C4574A" data-act="doReset" data-arg="[]">حذف جميع البيانات</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  App.doReset = function () {
    var d = A.defaults();
    d._seeded = false;
    A.applyState(d);
    App.applyTheme();
    App.syncNative();
    A.closeSheet();
    A.go('home');
    A.toast('حُذفت جميع البيانات — أُعيد ضبط التطبيق');
};
})();
