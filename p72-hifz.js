/* Khaled Yousry — خطط حفظ القرآن (سنة / سنتين / ٣ سنين) + جدول ختم القرآن.
   مصدر خطط الحفظ: منشور «رِفقة إلى الختمة» (خطة سنتين) — ٢٤ شهر، كل شهر ٢٨ يوم، مصحف ٦٠٤ صفحة،
   ونفس الهيكل اتعمم على سنة و٣ سنين. جدول الختم: صورة الجدول اللي خالد بعتها (٤ صفحات لكل صلاة للختمة الواحدة).
   مفيش سور/آيات غير الشهر الأول (ده اللي موجود في المصدر). */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens) return;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t ? A.t(x) : x; }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function dayKey(d) { return A.ymd(d || new Date()); }

  var TOTAL = 604;      /* صفحات المصحف المدني */
  var DAYS = 28;        /* أيام الشهر في الخطة */
  var NEW_DAYS = 20;    /* ٥ أيام حفظ في الأسبوع × ٤ أسابيع */

  /* ---------- توزيع الصفحات على الشهور (متصل، بدون فراغ أو تكرار) ---------- */
  function splitRanges(total, months) {
    var base = Math.floor(total / months), rem = total - base * months;
    var out = [], page = 1, acc = 0;
    for (var i = 0; i < months; i++) {
      var n = base;
      acc += rem;
      if (acc >= months) { n += 1; acc -= months; }
      out.push({ idx: i, from: page, to: page + n - 1, count: n });
      page += n;
    }
    return out;
  }

  /* ---------- بناء شهر: ٢٨ يوم (٥ حفظ + تسميع + بدون جديد) × ٤ أسابيع ----------
     نمط المصدر: كل أسبوع ٦ أو ٧ صفحات.
     أسبوع ٧ صفحات: ١ / ٢ / ١ / ٢ / ١   — أسبوع ٦ صفحات: ١ / ١ / ٢ / ١ / ١
     (زي الشهر الأول في المصدر بالحرف: ١ ، ٢-٣ ، ٤ ، ٥-٦ ، ٧ | ٨ ، ٩ ، ١٠-١١ ، ١٢ ، ١٣ …) */
  var WEEK_PAT = {
    7: [1, 2, 1, 2, 1],
    6: [1, 1, 2, 1, 1],
    5: [1, 1, 1, 1, 1]
  };
  /* توزيع صفحات الأسبوع على ٥ أيام لما يكون غير ٦ أو ٧ */
  function weekPattern(t) {
    if (WEEK_PAT[t]) return WEEK_PAT[t].slice();
    var q = Math.floor(t / 5), r = t - q * 5, out = [q, q, q, q, q];
    var spots = { 1: [2], 2: [1, 3], 3: [1, 2, 3], 4: [0, 1, 2, 3] }[r] || [];
    for (var i = 0; i < spots.length; i++) out[spots[i]] += 1;
    return out;
  }
  function buildMonth(r) {
    var days = [], page = r.from;
    var base = Math.floor(r.count / 4), rem = r.count - base * 4;
    /* الزيادة تتوزع على الأسابيع ١ و٣ الأول (٧ ، ٦ ، ٧ ، ٦) زي المصدر */
    var extra = [0, 0, 0, 0], order = [0, 2, 1, 3];
    for (var e = 0; e < rem; e++) extra[order[e]] = 1;
    for (var w = 0; w < 4; w++) {
      var weekFrom = page, weekCount = 0;
      var pat = weekPattern(base + extra[w]);
      for (var d = 0; d < 5; d++) {
        var n = pat[d];
        if (n <= 0) {
          days.push({ kind: 'rest', week: w + 1, day: d + 1 });
          continue;
        }
        days.push({ kind: 'new', week: w + 1, day: d + 1, from: page, to: page + n - 1, count: n });
        page += n; weekCount += n;
      }
      days.push({ kind: 'review', week: w + 1, day: 6, from: weekFrom, to: page - 1, count: weekCount });
      days.push({ kind: 'rest', week: w + 1, day: 7 });
    }
    return { from: r.from, to: r.to, count: r.count, days: days };
  }

  /* ---------- مدى الشهور لخطة السنتين (من المصدر، شهر بشهر) ---------- */
  var Y2 = [[1, 26], [27, 52], [53, 77], [78, 102], [103, 127], [128, 152], [153, 177], [178, 202],
            [203, 227], [228, 252], [253, 277], [278, 302], [303, 328], [329, 354], [355, 379], [380, 404],
            [405, 429], [430, 454], [455, 479], [480, 504], [505, 529], [530, 554], [555, 579], [580, 604]];

  function buildY2() {
    return Y2.map(function (r, i) { return buildMonth({ idx: i, from: r[0], to: r[1], count: r[1] - r[0] + 1 }); });
  }

  var PLANS = {
    y1: { id: 'y1', name: 'خطة سنة', dur: 'سنة واحدة', months: splitRanges(TOTAL, 12).map(buildMonth) },
    y2: { id: 'y2', name: 'خطة سنتين', dur: 'سنتان', months: buildY2() },
    y3: { id: 'y3', name: 'خطة ٣ سنين', dur: 'ثلاث سنوات', months: splitRanges(TOTAL, 36).map(buildMonth) }
  };
  var PLAN_ORDER = ['y1', 'y2', 'y3'];

  /* تفصيل الشهر الأول (سورة وآيات) — من المصدر، لخطة السنتين بس */
  var M1_DETAIL = [
    'الفاتحة: ١ إلى ٧', 'البقرة: ١ إلى ١٦', 'البقرة: ١٧ إلى ٢٤', 'البقرة: ٢٥ إلى ٣٧', 'البقرة: ٣٨ إلى ٤٨',
    'تسميع ورد الأسبوع ومراجعة مواضع الخطأ', 'بدون جديد — تعويض ما فات، أو تثبيت أصعب موضع',
    'البقرة: ٤٩ إلى ٥٧', 'البقرة: ٥٨ إلى ٦١', 'البقرة: ٦٢ إلى ٧٦', 'البقرة: ٧٧ إلى ٨٣', 'البقرة: ٨٤ إلى ٨٨',
    'تسميع ورد الأسبوع ومراجعة مواضع الخطأ', 'بدون جديد — تعويض ما فات، أو تثبيت أصعب موضع',
    'البقرة: ٨٩ إلى ٩٣', 'البقرة: ٩٤ إلى ١٠٥', 'البقرة: ١٠٦ إلى ١١٢', 'البقرة: ١١٣ إلى ١٢٦', 'البقرة: ١٢٧ إلى ١٣٤',
    'تسميع ورد الأسبوع ومراجعة مواضع الخطأ', 'بدون جديد — تعويض ما فات، أو تثبيت أصعب موضع',
    'البقرة: ١٣٥ إلى ١٤١', 'البقرة: ١٤٢ إلى ١٤٥', 'البقرة: ١٤٦ إلى ١٦٣', 'البقرة: ١٦٤ إلى ١٦٩', 'البقرة: ١٧٠ إلى ١٧٦',
    'تسميع ورد الأسبوع ومراجعة مواضع الخطأ', 'بدون جديد — تعويض ما فات، أو تثبيت أصعب موضع'
  ];

  /* ---------- جدول ختم القرآن (قراءة) ---------- */
  var KHATMA = [
    { n: 1, per: 4, total: 20 }, { n: 2, per: 8, total: 40 }, { n: 3, per: 12, total: 60 },
    { n: 4, per: 16, total: 80 }, { n: 5, per: 20, total: 100 }, { n: 6, per: 24, total: 120 },
    { n: 7, per: 28, total: 140 }, { n: 8, per: 32, total: 160 }, { n: 9, per: 36, total: 180 },
    { n: 10, per: 40, total: 200 }
  ];
  var SALAT = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];

  /* ---------- الحالة ---------- */
  function H() {
    var s = S();
    if (!s.hifz || typeof s.hifz !== 'object') s.hifz = {};
    var h = s.hifz;
    if (!h.planDone || typeof h.planDone !== 'object') h.planDone = {};
    if (!h.khatma || typeof h.khatma !== 'object') h.khatma = { row: -1, log: {} };
    if (!h.khatma.log || typeof h.khatma.log !== 'object') h.khatma.log = {};
    return h;
  }
  function plan() { return PLANS[H().planId] || null; }
  function doneCount(pid) {
    var d = H().planDone, n = 0;
    for (var k in d) if (d[k] && k.indexOf(pid + ':') === 0) n++;
    return n;
  }
  function isDone(pid, m, d) { return !!H().planDone[pid + ':' + m + ':' + d]; }
  function totalDays(p) { return p.months.length * DAYS; }
  function khatmaRow() {
    var k = H().khatma;
    return (k.row >= 0 && k.row < KHATMA.length) ? KHATMA[k.row] : null;
  }
  function khatmaName(r) {
    if (r.n === 1) return 'مرة واحدة';
    if (r.n === 2) return 'مرتين';
    return an(r.n) + ' مرات';
  }

  /* اليوم الحالي في الخطة: من تاريخ البداية (يوم بيوم)، أو أول يوم لسه متعلمش */
  function todaySlot() {
    var h = H(), p = plan();
    if (!p) return null;
    var idx = -1;
    if (h.startedAt) {
      var d0 = new Date(h.startedAt + 'T00:00:00');
      var now = new Date();
      var diff = Math.floor((new Date(dayKey(now) + 'T00:00:00') - d0) / 86400000);
      if (diff >= 0) idx = diff;
    }
    if (idx < 0) {
      /* مفيش بداية: أول يوم مش متعلّم */
      for (var m = 0; m < p.months.length && idx < 0; m++)
        for (var d = 0; d < p.months[m].days.length; d++)
          if (!isDone(p.id, m, d)) { idx = m * DAYS + d; break; }
    }
    if (idx < 0) return null;
    var mi = Math.floor(idx / DAYS), di = idx % DAYS;
    if (mi >= p.months.length) return null;
    return { m: mi, d: di, day: p.months[mi].days[di] };
  }

  function startLabel(iso) {
    try { if (A.dateLabel) return A.dateLabel(new Date(iso + 'T00:00:00')); } catch (e) {}
    return iso;
  }

  var openMonth = -1;

  /* ---------- أحداث ---------- */
  App.action('hifzPick', function (arg) {
    var id = String(A.arg1(arg) || '');
    if (!PLANS[id]) return;
    H().planId = id;
    openMonth = -1;
    A.save(); App.render();
  });

  App.action('hifzStart', function () {
    var h = H();
    if (!h.planId) { try { A.toast('اختار الخطة الأول'); } catch (e) {} return; }
    if (h.startedAt) { try { A.toast('الخطة شغالة بالفعل'); } catch (e) {} return; }
    h.startedAt = dayKey();
    A.save(); App.render();
    try { A.toast('اتبدأت الخطة — بالتوفيق'); } catch (e) {}
  });

  App.action('hifzMonth', function (arg) {
    var i = +A.arg1(arg);
    openMonth = (openMonth === i) ? -1 : i;
    App.render();
  });

  App.action('hifzDay', function (arg) {
    /* الوسيط هنا مصفوفة [شهر, يوم] — arg1 بيرجع أول عنصر بس */
    var a;
    try { a = (typeof arg === 'string') ? JSON.parse(arg || '[]') : arg; } catch (e) { a = null; }
    if (!a || typeof a !== 'object') a = [];
    var m = +a[0], d = +a[1], h = H(), p = plan();
    if (!p || isNaN(m) || isNaN(d)) return;
    var k = p.id + ':' + m + ':' + d;
    if (h.planDone[k]) delete h.planDone[k]; else h.planDone[k] = 1;
    A.save(); App.render();
  });

  App.action('hifzReset', function () {
    if (!confirm('تصفّر تقدم الخطة؟ ده بيمسح كل الأيام اللي علّمتها.')) return;
    var h = H();
    h.planDone = {}; h.startedAt = '';
    A.save(); App.render();
    try { A.toast('اتصفّر تقدم الخطة'); } catch (e) {}
  });

  App.action('hifzKhatma', function (arg) {
    var i = +A.arg1(arg);
    if (!(i >= 0 && i < KHATMA.length)) return;
    H().khatma.row = i;
    A.save(); App.render();
    try { A.toast('خطتك: ' + khatmaName(KHATMA[i]) + ' — ' + an(KHATMA[i].total) + ' صفحة في اليوم'); } catch (e) {}
  });

  App.action('hifzKhatmaStep', function (arg) {
    var k = H().khatma, row = khatmaRow();
    if (!row) { try { A.toast('اختار صف من الجدول الأول'); } catch (e) {} return; }
    var t = dayKey();
    k.log[t] = Math.max(0, (+k.log[t] || 0) + (+A.arg1(arg)));
    A.save(); App.render();
  });

  App.action('hifzKhatmaDone', function () {
    var k = H().khatma, row = khatmaRow();
    if (!row) return;
    k.log[dayKey()] = row.total;
    A.save(); App.render();
    try { A.toast('تسجّل إجمالي اليوم كامل'); } catch (e) {}
  });

  /* ---------- الشاشة ---------- */
  App.screens.hifz = function () {
    var el = document.getElementById('s-hifz');
    if (!el) return;
    var h = H(), p = plan(), today = dayKey();
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">حفظ القرآن</div><h1>خطط الحفظ</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;quran&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.book + '</div></div>';

    /* اختيار الخطة */
    out += '<div class="card"><div class="card-h"><h3>اختار خطتك</h3>' +
      (p ? '<span class="pill p-low">' + esc(p.name) + '</span>' : '') + '</div>';
    for (var i = 0; i < PLAN_ORDER.length; i++) {
      var pl = PLANS[PLAN_ORDER[i]], on = h.planId === pl.id;
      var dn = doneCount(pl.id), tt = totalDays(pl);
      out += '<button class="hz-plan' + (on ? ' on' : '') + '" data-act="hifzPick" data-arg="' + A.esc(JSON.stringify([pl.id])) + '">' +
        '<span class="hz-plan-tx"><b>' + esc(pl.name) + '</b><small>' + esc(pl.dur) + ' · ' + an(pl.months.length) + ' شهر · ٢٨ يوم/شهر</small></span>' +
        '<span class="hz-plan-ck">' + (on ? (dn ? an(dn) + ' / ' + an(tt) : 'مختارة') : (dn ? an(dn) + ' / ' + an(tt) : '')) + '</span></button>';
    }
    out += '</div>';

    if (p) {
      /* ورد النهاردة */
      var ts = todaySlot();
      out += '<div class="card"><div class="card-h"><h3>ورد النهاردة</h3>' +
        (h.startedAt ? '<span class="pill p-low">بدأت ' + esc(startLabel(h.startedAt)) + '</span>'
                     : '<span class="pill p-mid">لسه ما بدأتش</span>') + '</div>';
      if (ts) {
        var dd = ts.day;
        out += '<div class="hz-today2' + (isDone(p.id, ts.m, ts.d) ? ' on' : '') + '">' +
          '<div class="hz-today2-h"><b>' + (dd.kind === 'new' ? ('صفحة ' + an(dd.from) + (dd.count > 1 ? ' إلى ' + an(dd.to) : ''))
            : dd.kind === 'review' ? 'تسميع ورد الأسبوع' : 'بدون جديد') + '</b>' +
          '<span>الشهر ' + an(ts.m + 1) + ' · الأسبوع ' + an(dd.week) + ' · اليوم ' + an(dd.day) + '</span></div>' +
          (dd.kind === 'new' ? '<div class="muted" style="font-size:12px;margin-top:4px">' + an(dd.count) + ' صفحة جديدة' +
            (p.id === 'y2' && ts.m === 0 ? ' · ' + M1_DETAIL[ts.d] : '') + '</div>'
            : dd.kind === 'review' ? '<div class="muted" style="font-size:12px;margin-top:4px">صفحات ' + an(dd.from) + ' إلى ' + an(dd.to) + ' (' + an(dd.count) + ' صفحة)</div>'
            : '<div class="muted" style="font-size:12px;margin-top:4px">تعويض ما فات أو تثبيت أصعب موضع</div>') +
          '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="hifzDay" data-arg="' +
            A.esc(JSON.stringify([ts.m, ts.d])) + '">' + (isDone(p.id, ts.m, ts.d) ? 'تم — دوس للإلغاء' : 'علّم «تم»') + '</button></div>';
      } else {
        out += '<div class="hz-empty">الخطة كاملة متعلّمة — بارك الله فيك. تقدر تصفّر التقدم من تحت.</div>';
      }
      if (!h.startedAt) {
        out += '<button class="btn-line" style="width:100%;margin-top:10px" data-act="hifzStart" data-arg="[]">ابدأ الخطة من النهاردة</button>';
      }
      out += '</div>';

      /* الشهور */
      out += '<div class="card"><div class="card-h"><h3>شهور ' + esc(p.name) + '</h3>' +
        '<span class="pill p-mid">' + an(doneCount(p.id)) + ' / ' + an(totalDays(p)) + ' يوم</span></div>';
      var lastYear = 0;
      for (var m = 0; m < p.months.length; m++) {
        var mo = p.months[m], yr = Math.floor(m / 12) + 1;
        if (yr !== lastYear) {
          lastYear = yr;
          if (p.months.length > 12) out += '<div class="hz-year">السنة ' + an(yr) + '</div>';
        }
        var md = 0;
        for (var d0 = 0; d0 < mo.days.length; d0++) if (isDone(p.id, m, d0)) md++;
        var isOpen = openMonth === m;
        out += '<button class="hz-month' + (isOpen ? ' open' : '') + '" data-act="hifzMonth" data-arg="' + A.esc(JSON.stringify([m])) + '">' +
          '<span class="hz-month-tx"><b>الشهر ' + an(m + 1) + '</b><small>ص ' + an(mo.from) + ' – ' + an(mo.to) + ' · ' + an(mo.count) + ' صفحة</small></span>' +
          '<span class="hz-month-pr">' + an(md) + '/' + an(DAYS) + '</span>' +
          '<span class="hz-month-ch">' + (isOpen ? '▴' : '▾') + '</span></button>';
        if (isOpen) {
          out += '<div class="hz-days">';
          for (var d1 = 0; d1 < mo.days.length; d1++) {
            var dy = mo.days[d1], done = isDone(p.id, m, d1);
            var main = dy.kind === 'new' ? ('صفحة ' + an(dy.from) + (dy.count > 1 ? ' إلى ' + an(dy.to) : ''))
              : dy.kind === 'review' ? 'تسميع ورد الأسبوع' : 'بدون جديد';
            var sub = dy.kind === 'new' ? (an(dy.count) + ' صفحة' + (p.id === 'y2' && m === 0 ? ' · ' + M1_DETAIL[d1] : ''))
              : dy.kind === 'review' ? ('صفحات ' + an(dy.from) + ' – ' + an(dy.to)) : 'تعويض أو تثبيت';
            out += '<button class="hz-day' + (done ? ' done' : '') + '" data-act="hifzDay" data-arg="' + A.esc(JSON.stringify([m, d1])) + '">' +
              '<span class="hz-day-n">' + (done ? '✓' : an(dy.day)) + '</span>' +
              '<span class="hz-day-tx"><b>' + main + '</b><small>الأسبوع ' + an(dy.week) + ' · ' + sub + '</small></span></button>';
          }
          out += '</div>';
        }
      }
      out += '</div>';
    }

    /* جدول ختم القرآن */
    var kk = h.khatma, krow = khatmaRow(), kpages = +kk.log[today] || 0, ktarget = krow ? krow.total : 0;
    var kpct = ktarget ? Math.min(1, kpages / ktarget) : 0;
    out += '<div class="card"><div class="card-h"><h3>جدول ختم القرآن</h3>' +
      (krow ? '<span class="pill p-low">' + khatmaName(krow) + '</span>' : '<span class="pill p-mid">' + an(KHATMA.length) + ' صفوف</span>') + '</div>' +
      '<div class="hz-tbl-wrap"><table class="hz-tbl"><thead><tr><th>الختمات</th>' +
      SALAT.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '<th>اليوم</th><th>الأجزاء</th></tr></thead><tbody>';
    for (var q = 0; q < KHATMA.length; q++) {
      var r = KHATMA[q];
      out += '<tr class="' + (kk.row === q ? 'on' : '') + '" data-act="hifzKhatma" data-arg="' + A.esc(JSON.stringify([q])) + '">' +
        '<td class="hz-tbl-n">' + khatmaName(r) + '</td>' +
        SALAT.map(function () { return '<td>' + an(r.per) + '</td>'; }).join('') +
        '<td class="hz-tbl-t">' + an(r.total) + '</td>' +
        '<td class="hz-tbl-j">' + an(r.total / 20) + '</td></tr>';
    }
    out += '</tbody></table></div>';
    if (!krow) {
      out += '<div class="hz-empty" style="margin-top:10px">دوس على أي صف في الجدول عشان يبقى خطتك، وبعدها تتابع قراءتك اليومية هنا.</div>';
    } else {
      out += '<div class="hz-kh"><div class="hz-kh-h"><b>قراءة النهاردة</b><span>' + an(kpages) + ' / ' + an(ktarget) + ' صفحة</span></div>' +
        '<div class="bar" style="margin:8px 0 10px"><i style="width:' + (kpct * 100).toFixed(0) + '%"></i></div>' +
        '<div class="hz-kh-btns">' +
        '<button class="btn-line" data-act="hifzKhatmaStep" data-arg="[-1]">− صفحة</button>' +
        '<button class="btn-teal" data-act="hifzKhatmaStep" data-arg="[1]">+ صفحة</button>' +
        '<button class="btn-line" data-act="hifzKhatmaDone" data-arg="[]">خلصت اليوم</button></div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:8px">' +
        (kpages >= ktarget ? 'أتممت إجمالي اليوم لخطتك، بارك الله فيك.'
          : 'باقي ' + an(Math.max(0, ktarget - kpages)) + ' صفحة على إجمالي اليوم (' + an(krow.per) + ' صفحة بعد كل صلاة).') +
        '</div></div>';
    }
    out += '<div class="muted" style="font-size:11.5px;margin-top:10px;line-height:1.9">الجدول ده للختم والقراءة، وخطط الحفظ فوق حاجة تانية.</div></div>';

    /* الربط بالورد */
    var wd = S().wird || {};
    out += '<div class="card"><div class="card-h"><h3>ورد القرآن</h3>' +
      (wd.amount ? '<span class="pill p-low">' + an(wd.pages || 0) + ' / ' + an(wd.amount) + '</span>' : '') + '</div>' +
      '<div class="hz-empty" style="margin-bottom:10px">الورد اليومي في قسم القرآن، والتقدم هنا بيتابع الحفظ والخطة لوحدهم.</div>' +
      '<button class="btn-teal" style="width:100%" data-act="go" data-arg="[&quot;quran&quot;]">افتح ورد القرآن</button></div>';

    out += '<div style="display:flex;justify-content:center;margin:6px 0 18px">' +
      '<button class="hz-reset" data-act="hifzReset" data-arg="[]">تصفير تقدم الخطة</button></div>';

    el.innerHTML = out;
  };

  /* مدخل من قسم القرآن */
  var baseQuran = App.screens.quran;
  if (baseQuran) {
    App.screens.quran = function () {
      baseQuran.apply(this, arguments);
      var el = document.getElementById('s-quran');
      if (!el || el.querySelector('.hz-entry')) return;
      var h = H(), p = plan();
      var card = document.createElement('div');
      card.className = 'card hz-entry';
      card.innerHTML = '<div class="card-h"><h3>خطط حفظ القرآن</h3>' +
        (p ? '<span class="pill p-low">' + esc(p.name) + '</span>' : '<span class="pill p-mid">٣ خطط</span>') + '</div>' +
        '<div class="muted" style="font-size:13px;line-height:1.9">خطة سنة، سنتين، و٣ سنين — ٦٠٤ صفحة، كل شهر ٢٨ يوم. ومعاها جدول ختم القرآن.</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;hifz&quot;]">افتح الخطط</button>';
      el.appendChild(card);
    };
  }

  /* للتشخيص والاختبار */
  App.hzData = function () {
    var out = {};
    PLAN_ORDER.forEach(function (k) {
      var p = PLANS[k];
      out[k] = p.months.map(function (m) {
        var sum = 0;
        m.days.forEach(function (d) { if (d.kind === 'new') sum += d.count; });
        return { from: m.from, to: m.to, count: m.count, newPages: sum, days: m.days.length, detail: m.days };
      });
    });
    return out;
  };
})();
