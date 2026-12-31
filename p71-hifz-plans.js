/* Khaled Yousry — خطط حفظ القرآن (سنة / سنتين / ٣ سنين) + جدول ختم القرآن.
   مصدر خطط الحفظ: منشور «رِفقة إلى الختمة» (خطة سنتين) — ٢٤ شهر، كل شهر ٢٨ يوم، مصحف ٦٠٤ صفحة،
   ونفس الهيكل اتعمم على سنة و٣ سنين. جدول الختم: صورة الجدول اللي خالد بعتها (٤ صفحات لكل صلاة للختمة الواحدة).
   مفيش سور/آيات غير الشهر الأول (ده اللي موجود في المصدر).

   v1.13.63 — كل خطة بقت تبويب لوحده وليها صفحة كاملة:
   تبويب سنة / سنتين / ٣ سنين → صفحة الخطة (نظرة عامة + ورد النهاردة + الجاي + خيارات + قاعدة الخطة + التقسيم الكامل). */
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
  /* رقم عشري بالعربي: ٢٫٥ */
  function dec(x) {
    var w = Math.floor(x + 1e-9), f = Math.round((x - w) * 10);
    return an(w) + (f ? '٫' + an(f) : '');
  }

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
  var PLAN_TAB = { y1: 'سنة', y2: 'سنتين', y3: '٣ سنين' };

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
    if (!h.start || typeof h.start !== 'object') h.start = {};
    if (!h.view || typeof h.view !== 'object') h.view = {};
    if (!h.filter || typeof h.filter !== 'object') h.filter = {};
    if (!h.open || typeof h.open !== 'object') h.open = {};
    if (!h.openW || typeof h.openW !== 'object') h.openW = {};
    if (!h.dir || typeof h.dir !== 'object') h.dir = {};
    if (!h.dayM || typeof h.dayM !== 'object') h.dayM = {};
    if (!h.dirAsk || typeof h.dirAsk !== 'object') h.dirAsk = {};
    if (h.showRest == null) h.showRest = 1;
    return h;
  }
  function plan(id) { return PLANS[id] || PLANS[H().planId] || null; }
  function planId() {
    var id = H().planId;
    return PLANS[id] ? id : 'y2';
  }
  /* اتجاه الخطة: «فاتحة → ناس» (الافتراضي) أو «ناس → فاتحة».
     الصفحات في العكس بتتبدل: صفحة ١ في الخطة = صفحة ٦٠٤ في المصحف. */
  function revDir(pid) { var d = H().dir; return !!(d && d[pid] === 'r'); }
  function mapD(pid, dy) {
    if (!dy || !revDir(pid)) return dy;
    var o = {}, k;
    for (k in dy) o[k] = dy[k];
    o.from = TOTAL + 1 - dy.to;
    o.to = TOTAL + 1 - dy.from;
    return o;
  }
  /* مدى الخطة كامل بترتيب الاتجاه: (١ → ٦٠٤) أو (٦٠٤ → ١) */
  function planSpan(pid) {
    var p = PLANS[pid];
    var f = p.months[0].from, l = p.months[p.months.length - 1].to;
    return revDir(pid) ? { from: l, to: f } : { from: f, to: l };
  }
  /* سطر مدى الخطة: «الفاتحة: ١ إلى آخر السورة · الناس: ١ إلى ٦»
     أو في العكس: «من الناس: ٦ رجوعًا إلى الفاتحة: ١» */
  function spanLine(pid) {
    var sp = planSpan(pid);
    if (!revDir(pid)) return ayahRange(sp.from, sp.to);
    var a = pageEnds(sp.from), b = pageEnds(sp.to);
    if (!a || !b) return '';
    return 'من ' + suraName(a.s2) + ': ' + an(a.a2) + ' رجوعًا إلى ' + suraName(b.s1) + ': ' + an(b.a1);
  }
  function mapR(pid, from, to) {
    return revDir(pid) ? { from: TOTAL + 1 - to, to: TOTAL + 1 - from } : { from: from, to: to };
  }
  function doneCount(pid) {
    var d = H().planDone, pre = dpref(pid), n = 0;
    for (var k in d) if (d[k] && k.indexOf(pre) === 0) n++;
    return n;
  }
  /* التقدم لكل اتجاه لوحده: العادي بالمفتاح القديم، والعكسي بمفتاح @r */
  function dpref(pid) { return pid + (revDir(pid) ? '@r' : '') + ':'; }
  function isDone(pid, m, d) { return !!H().planDone[dpref(pid) + m + ':' + d]; }
  function totalDays(p) { return p.months.length * DAYS; }
  function newDayCount(p) { return p.months.length * NEW_DAYS; }
  /* الصفحات المحفوظة فعلاً: مجموع صفحات الأيام اللي متعلّمة */
  function pagesDone(pid) {
    var p = PLANS[pid]; if (!p) return 0;
    var n = 0;
    for (var m = 0; m < p.months.length; m++)
      for (var d = 0; d < p.months[m].days.length; d++) {
        var dy = p.months[m].days[d];
        if (dy.kind === 'new' && isDone(pid, m, d)) n += dy.count;
      }
    return n;
  }
  function khatmaRow() {
    var k = H().khatma;
    return (k.row >= 0 && k.row < KHATMA.length) ? KHATMA[k.row] : null;
  }
  function khatmaName(r) {
    if (r.n === 1) return 'مرة واحدة';
    if (r.n === 2) return 'مرتين';
    return an(r.n) + ' مرات';
  }
  /* ---------- عداد الحسنات: أساس واحد للقسمين ----------
     حديث ابن مسعود «مَن قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها…»
     (رواه الترمذي وصححه الألباني) · عدد حروف القرآن ٣٢٣٬٦٧١ (عدّ ابن عباس كما في الإتقان)
     → الختمة = ٣٬٢٣٦٬٧١٠ حسنة. الرقم تقريبي لأن عدد الحروف مختلف فيه، والحروف
     مش موزّعة بالتساوي على الأجزاء/الصفحات، فحساب اللي اتقرأ نسبي. */
  var Q_LETTERS = 323671, H_KHATMA = Q_LETTERS * 10;
  function fmtThousands(n) {
    var x = Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return A.arNum ? A.arNum(x) : x;
  }
  App.hasanatBlock = function (o) {
    var n = Math.max(1, Math.round(+o.n || 1));
    var unit = (o.unit === 'page') ? 'page' : 'juz';
    var perUnit = H_KHATMA / (unit === 'page' ? TOTAL : 30);
    var unitWord = unit === 'page' ? 'صفحة' : 'جزء';
    var totalUnits = Math.max(0, Math.round(+o.unitTotal || 0));
    var done = Math.max(0, Math.round(+o.done || 0));
    var lab = o.label || khatmaName({ n: n });
    var h = '<div class="rdp-has">' +
      '<div class="rdp-has-l">حسنات ' + lab + ' — تقريبًا</div>' +
      '<div class="rdp-has-v">حوالي ' + fmtThousands(n * H_KHATMA) + ' حسنة</div>' +
      '<div class="rdp-has-s">' + (unit === 'page' ? 'حصتك من الصفحات اللي قرأتها: ' : 'حصتك من الأجزاء اللي علّمتها: ') +
      (done ? ('حوالي ' + fmtThousands(done * perUnit) + ' حسنة (' + A.arNum(done) + ' من ' + A.arNum(totalUnits) + ' ' + unitWord + ')') : 'لسه مفيش') +
      '</div>' +
      '<div class="rdp-has-n">الأساس: حديث ابن مسعود «مَن قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها، لا أقول الم حرف، ولكن ألف حرف ولام حرف وميم حرف» — رواه الترمذي وصححه الألباني · عدد حروف القرآن ٣٢٣٬٦٧١ · الرقم تقريبي لأن عدد الحروف مختلف فيه، والحروف مش موزّعة بالتساوي على الأجزاء والصفحات، فحساب اللي قرأته نسبي وتقريبي.</div>' +
      '</div>';
    return h;
  };

  /* عدد الختمات المختار من جدول ختم القرآن — مصدر واحد تستخدمه خطة رمضان (p75) */
  App.hzKhatmaN = function () {
    var r = khatmaRow();
    return r ? r.n : 1;
  };
  /* نفس صفوف جدول ختم القرآن (مرة واحدة … ١٠ مرات) عشان خطة رمضان تعرضها بنفسها */
  App.hzKhatmaOpts = function () {
    var out = [];
    for (var i = 0; i < KHATMA.length; i++) out.push({ i: i, n: KHATMA[i].n });
    return out;
  };
  App.hzKhatmaRow = function () {
    var r = khatmaRow();
    return r ? H().khatma.row : -1;
  };

  /* ---------- ورد القرآن تابع لعدد الختمات ----------
     الختمة الواحدة = ٤ صفحات بعد كل صلاة = ٢٠ صفحة في اليوم.
     فالمقدار اليومي = ٢٠ × عدد الختمات، والإجمالي = ٦٠٤ × عدد الختمات،
     والمدة = الإجمالي ÷ المقدار اليومي (٦٠٤ ÷ ٢٠ = ٣١ يوم لكل عدد ختمات). */
  var PPD = 20;
  function wirdPlan() {
    var st = S(), wd = st.wird;
    if (!wd || typeof wd !== 'object' || Array.isArray(wd)) wd = st.wird = {};
    var p = wd.plan;
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      p = wd.plan = { unit: 'page', total: TOTAL, days: 31, start: A.today(), amount: PPD };
    }
    return p;
  }
  function syncWird(n) {
    n = Math.max(1, Math.round(+n || 1));
    var p = wirdPlan();
    var amount = PPD * n, total = TOTAL * n, days = Math.max(1, Math.ceil(total / amount));
    var changed = (p.amount !== amount || p.total !== total || p.days !== days || p.unit !== 'page');
    p.unit = 'page'; p.amount = amount; p.total = total; p.days = days;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.start || '')) p.start = A.today();
    if (changed) p.since = A.today();
    return changed;
  }
  App.hzWirdSync = syncWird;
  /* قراءة النهاردة في جدول الختمة وكارت الورد من نفس المصدر (أيام الورد) */
  function wirdDays() {
    var st = S(), wd = st.wird;
    if (!wd || typeof wd !== 'object' || Array.isArray(wd)) wd = st.wird = {};
    if (!wd.days || typeof wd.days !== 'object') wd.days = {};
    return wd.days;
  }
  function setWirdToday(v) {
    var wd = S().wird, d = wirdDays(), t = A.today();
    d[t] = Math.max(0, +v || 0);
    wd.pages = d[t]; wd.date = t;
  }

  /* ---------- حساب الورد يوم بيوم ----------
     المطلوب النهاردة = الباقي من الخطة ÷ الأيام الباقية (بما فيها النهاردة).
     فلو قصّر يوم، رقم بكرة بيكبر لوحده عشان يلحق الخطة، ولو زاد، رقم بكرة بيصغر.
     الإجمالي والمدة ما بيتغيروش. */
  function wirdCalc() {
    var p = wirdPlan(), days = wirdDays(), today = A.today();
    var D = Math.max(1, +p.days || 31), total = Math.max(1, +p.total || TOTAL);
    var start = /^\d{4}-\d{2}-\d{2}$/.test(p.start || '') ? p.start : today;
    var idx = Math.max(0, diffDays(start, today) || 0);
    var readBefore = 0, i;
    for (i = 0; i < idx; i++) readBefore += (+days[addDaysIso(start, i)] || 0);
    var todayRead = +days[today] || 0;
    var daysLeft = Math.max(1, D - idx);
    var required = Math.max(1, Math.ceil(Math.max(0, total - readBefore) / daysLeft));
    var leftAfter = Math.max(1, D - idx - 1);
    var nextReq = Math.max(1, Math.ceil(Math.max(0, total - readBefore - todayRead) / leftAfter));
    var done = readBefore + todayRead;
    return {
      p: p, days: days, today: today, start: start, D: D, total: total, idx: idx,
      readBefore: readBefore, todayRead: todayRead, daysLeft: daysLeft,
      required: required, nextReq: nextReq, done: done,
      left: Math.max(0, total - done), pct: Math.min(1, done / Math.max(1, total))
    };
  }
  App.wirdCalc = wirdCalc;

  /* سجل الأيام: تاريخ اليوم + المطلوب فيه + اللي اتقرأ فعلًا */
  function wirdLogRows() {
    var c = wirdCalc(), out = [], rb = 0, i;
    var last = Math.min(c.idx, 200);
    for (i = 0; i <= last; i++) {
      var key = addDaysIso(c.start, i);
      var read = +c.days[key] || 0;
      var left = Math.max(1, c.D - i);
      var req = Math.max(1, Math.ceil(Math.max(0, c.total - rb) / left));
      out.push({ key: key, i: i, read: read, req: req, today: (i === c.idx) });
      rb += read;
    }
    return out;
  }
  App.wirdLogRows = wirdLogRows;

  /* الصفحة اللى عليه الدور فيها فى المصحف (بتلف على ٦٠٤ صفحة مع كل ختمة) */
  function wirdDuePage() {
    var c = wirdCalc();
    return Math.max(1, Math.min(TOTAL, (c.done % TOTAL) + 1));
  }
  App.wirdDuePage = wirdDuePage;

  /* تسجيل صفحة اتقرأت فى قارئ الورد — مرة واحدة لكل صفحة فى اليوم */
  function recordWirdPage(pn) {
    var wd = S().wird, days = wirdDays(), t = A.today();
    if (!wd.seen || typeof wd.seen !== 'object') wd.seen = {};
    var list = wd.seen[t];
    if (!Array.isArray(list)) list = wd.seen[t] = [];
    if (list.indexOf(pn) >= 0) return false;
    list.push(pn);
    days[t] = (+days[t] || 0) + 1;
    wd.pages = days[t]; wd.date = t;
    A.save();
    return true;
  }


  /* ---------- تفاصيل الآيات: صفحة ← سورة وآية ----------
     المصدر: بيانات صفحات المصحف في الموقع نفسه (window.PAGES2.p[page].l)،
     فالنطاق المعروض هو نفس اللي هيتحفظ في المصحف بالظبط. */
  var SURA_NAMES = null;
  function cleanSura(x) {
    return String(x || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/\u0671/g, 'ا')
      .replace(/^\s*سورة\s*/, '')
      .trim();
  }
  function suraName(n) {
    try {
      if (!SURA_NAMES) {
        SURA_NAMES = [];
        var q = window.QURAN;
        if (q && q.s) for (var i = 0; i < q.s.length; i++) SURA_NAMES.push(cleanSura(q.s[i][0]));
      }
      return SURA_NAMES[n - 1] || ('سورة ' + an(n));
    } catch (e) { return 'سورة ' + an(n); }
  }
  function pageEnds(pn) {
    try {
      /* جدول مختصر جاهز (data/page-ayah.js) — أوفلاين ومش محتاج تحميل بيانات المصحف */
      var T = window.PAGEAYAH;
      if (T && T[pn - 1] && T[pn - 1][0]) {
        var r = T[pn - 1];
        return { s1: r[0], a1: r[1], s2: r[2], a2: r[3] };
      }
      var P = window.PAGES2 && window.PAGES2.p ? window.PAGES2.p[String(pn)] : null;
      if (!P || !P.l) return null;
      var first = null, last = null;
      for (var i = 0; i < P.l.length; i++) {
        var segs = P.l[i][1];
        if (!segs || !segs.length) continue;
        if (!first) first = segs[0];
        last = segs[segs.length - 1];
      }
      if (!first || !last) return null;
      return { s1: first[0], a1: first[1], s2: last[0], a2: last[1] };
    } catch (e) { return null; }
  }
  /* «البقرة: ١ إلى ١٦» أو «العاديات: ٦ إلى آخر السورة · التكاثر: ١ إلى ٨» */
  function ayahRange(from, to) {
    var a = pageEnds(from), b = pageEnds(to || from);
    if (!a || !b) return '';
    if (a.s1 === b.s2) return suraName(a.s1) + ': ' + an(a.a1) + (b.a2 > a.a1 ? ' إلى ' + an(b.a2) : '');
    return suraName(a.s1) + ': ' + an(a.a1) + ' إلى آخر السورة · ' + suraName(b.s2) + ': ١ إلى ' + an(b.a2);
  }

  /* ---------- تواريخ ---------- */
  function dnum(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return NaN;
    return new Date(+p[0], +p[1] - 1, +p[2]).getTime();
  }
  function diffDays(a, b) {
    var x = dnum(a), y = dnum(b);
    if (isNaN(x) || isNaN(y)) return NaN;
    return Math.round((y - x) / 86400000);
  }
  function fullDate(iso) {
    var d = new Date(dnum(iso));
    if (isNaN(d.getTime())) return '';
    var s = '';
    try { s = A.dateLabel(d); } catch (e) { s = iso; }
    return s + ' ' + an(d.getFullYear());
  }
  function addDaysIso(iso, n) {
    var d = new Date(dnum(iso) + n * 86400000);
    return dayKey(d);
  }

  /* ---------- بداية الخطة لكل خطة ---------- */
  function planStart(pid) {
    var h = H();
    if (h.start[pid]) return h.start[pid];
    if (h.startedAt && planId() === pid) return h.startedAt;
    return '';
  }
  function setStart(pid, iso) {
    var h = H();
    if (iso) { h.start[pid] = iso; h.planId = pid; if (!h.startedAt) h.startedAt = iso; }
    else { h.start[pid] = ''; if (planId() === pid) h.startedAt = ''; }
    A.save();
    try { App.render(); } catch (e) {}
  }

  /* ---------- موضع اليوم في الخطة ---------- */
  function slotAt(pid, idx) {
    var p = PLANS[pid];
    if (!p || idx < 0) return null;
    var total = p.months.length * DAYS;
    if (idx >= total) return null;
    var m = Math.floor(idx / DAYS), d = idx % DAYS;
    return { m: m, d: d, idx: idx, day: p.months[m].days[d] };
  }
  function todaySlot(pid) {
    var p = PLANS[pid];
    if (!p) return null;
    var st = planStart(pid), idx = -1;
    if (st) {
      var diff = diffDays(st, dayKey());
      if (diff >= 0) idx = diff;
    }
    if (idx < 0) {
      for (var m = 0; m < p.months.length && idx < 0; m++)
        for (var d = 0; d < p.months[m].days.length; d++)
          if (!isDone(pid, m, d)) { idx = m * DAYS + d; break; }
    }
    return slotAt(pid, idx);
  }
  /* كام يوم حفظ فات من غير ما يتعلّم */
  function behindCount(pid, ts) {
    var p = PLANS[pid];
    if (!p || !ts || !planStart(pid)) return 0;
    var n = 0;
    for (var i = 0; i < ts.idx; i++) {
      var m = Math.floor(i / DAYS), d = i % DAYS;
      if (p.months[m].days[d].kind === 'new' && !isDone(pid, m, d)) n++;
    }
    return n;
  }
  function doneInMonth(pid, m) {
    var p = PLANS[pid], n = 0;
    if (!p || !p.months[m]) return 0;
    for (var d = 0; d < p.months[m].days.length; d++) if (isDone(pid, m, d)) n++;
    return n;
  }
  function weeksOf(mo) {
    var out = [];
    for (var w = 1; w <= 4; w++) {
      var ds = [];
      for (var i = 0; i < mo.days.length; i++) if (mo.days[i].week === w) ds.push({ dy: mo.days[i], i: i });
      var nw = ds.filter(function (x) { return x.dy.kind === 'new'; });
      if (!nw.length) continue;
      var count = 0;
      for (var j = 0; j < nw.length; j++) count += nw[j].dy.count;
      out.push({ w: w, from: nw[0].dy.from, to: nw[nw.length - 1].dy.to, count: count, days: ds });
    }
    return out;
  }
  function weekDone(pid, m, days) {
    var n = 0;
    for (var i = 0; i < days.length; i++) if (days[i].dy.kind === 'new' && isDone(pid, m, days[i].i)) n++;
    return n;
  }

  /* ---------- الأحداث ---------- */
  function argArr(arg) {
    var a;
    try { a = (typeof arg === 'string') ? JSON.parse(arg || '[]') : arg; } catch (e) { a = null; }
    if (!a || typeof a !== 'object') a = [];
    return a;
  }

  App.action('hzGo', function (arg) {
    var id = String(A.arg1(arg) || '');
    if (!PLANS[id]) return;
    H().planId = id;
    A.save();
    try { App.go('hz' + id); } catch (e) {}
  });

  App.action('hzStart', function (arg) {
    var id = String(A.arg1(arg) || planId());
    if (!PLANS[id]) return;
    setStart(id, dayKey());
    try { A.toast('الخطة بدأت من النهاردة — بالتوفيق'); } catch (e) {}
  });

  App.hzStartSet = function (id, v) {
    if (!PLANS[id]) return;
    if (!v) { setStart(id, ''); return; }
    setStart(id, String(v));
    try { A.toast('تاريخ البداية اتظبط'); } catch (e) {}
  };
  App.hzStartClear = function (id) { setStart(id, ''); };

  App.action('hzView', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), v = String(a[1] || 'm');
    if (!PLANS[id]) return;
    H().view[id] = v;
    A.save(); App.render();
  });

  App.action('hzFilter', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), f = String(a[1] || 'all');
    if (!PLANS[id]) return;
    var h = H();
    h.filter[id] = f;
    /* «الحالي» بيوديك على شهر النهاردة في العرض اللي فيه تنقّل بين الشهور */
    if (f === 'now') {
      var ts = todaySlot(id);
      if (ts) h.dayM[id] = ts.m;
    }
    A.save(); App.render();
  });

  /* تغيير الاتجاه محتاج تأكيد: بنسأل الأول، والتغيير بيتم بعد «أيوه» */
  App.action('hzDir', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), v = String(a[1] || 'f') === 'r' ? 'r' : 'f';
    if (!PLANS[id]) return;
    var h = H();
    if (v === (revDir(id) ? 'r' : 'f')) { delete h.dirAsk[id]; A.save(); App.render(); return; }
    h.dirAsk[id] = v;
    A.save(); App.render();
  });

  App.action('hzDirOk', function (arg) {
    var id = String(A.arg1(arg) || planId()), h = H();
    if (!PLANS[id] || !h.dirAsk || !h.dirAsk[id]) return;
    h.dir[id] = h.dirAsk[id] === 'r' ? 'r' : 'f';
    delete h.dirAsk[id];
    A.save(); App.render();
    try { A.toast('اتغيّر اتجاه الخطة'); } catch (e) {}
  });

  App.action('hzDirCancel', function (arg) {
    var id = String(A.arg1(arg) || planId()), h = H();
    if (h.dirAsk) delete h.dirAsk[id];
    A.save(); App.render();
  });

  App.action('hzDayM', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), m = +a[1];
    var p = PLANS[id]; if (!p) return;
    if (isNaN(m)) return;
    m = Math.max(0, Math.min(p.months.length - 1, m));
    H().dayM[id] = m;
    A.save(); App.render();
  });

  App.action('hzRest', function () {
    var h = H();
    h.showRest = h.showRest ? 0 : 1;
    A.save(); App.render();
  });

  App.action('hzMonth', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), m = +a[1];
    var h = H();
    h.open[id] = (h.open[id] === m) ? -1 : m;
    A.save(); App.render();
  });

  App.action('hzWeek', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), k = String(a[1] || '');
    var h = H();
    h.openW[id] = (h.openW[id] === k) ? '' : k;
    A.save(); App.render();
  });

  App.action('hzDay', function (arg) {
    var a = argArr(arg), id = String(a[0] || planId()), m = +a[1], d = +a[2];
    if (!PLANS[id] || isNaN(m) || isNaN(d)) return;
    var k = dpref(id) + m + ':' + d, h = H();
    if (h.planDone[k]) delete h.planDone[k]; else h.planDone[k] = 1;
    A.save(); App.render();
  });

  App.action('hzReset', function (arg) {
    var id = String(A.arg1(arg) || planId());
    if (!PLANS[id]) return;
    if (!confirm('تصفّر تقدم ' + PLANS[id].name + ' في الاتجاه الحالي؟ ده بيمسح الأيام اللي علّمتها فيه بس.')) return;
    var h = H(), pre = dpref(id);
    for (var k in h.planDone) if (k.indexOf(pre) === 0) delete h.planDone[k];
    h.start[id] = ''; h.startedAt = '';
    A.save(); App.render();
    try { A.toast('اتصفّر تقدم الاتجاه ده'); } catch (e) {}
  });

  /* ---------- توافق مع الشاشة القديمة ---------- */
  App.action('hifzPick', function (arg) {
    var id = String(A.arg1(arg) || '');
    if (!PLANS[id]) return;
    H().planId = id;
    A.save(); App.render();
  });
  App.action('hifzStart', function () {
    var id = planId();
    setStart(id, dayKey());
    try { A.toast('اتبدأت الخطة — بالتوفيق'); } catch (e) {}
  });
  App.action('hifzDay', function (arg) {
    var a = argArr(arg), id = planId(), m = +a[0], d = +a[1];
    if (!PLANS[id] || isNaN(m) || isNaN(d)) return;
    var k = id + ':' + m + ':' + d, h = H();
    if (h.planDone[k]) delete h.planDone[k]; else h.planDone[k] = 1;
    A.save(); App.render();
  });
  App.action('hifzMonth', function (arg) {
    var m = +A.arg1(arg), id = planId(), h = H();
    h.open[id] = (h.open[id] === m) ? -1 : m;
    A.save(); App.render();
  });
  App.action('hifzReset', function () {
    var id = planId(), h = H();
    if (!confirm('تصفّر تقدم الخطة في الاتجاه الحالي؟ ده بيمسح الأيام اللي علّمتها فيه بس.')) return;
    var pre = dpref(id);
    for (var k in h.planDone) if (k.indexOf(pre) === 0) delete h.planDone[k];
    h.start[id] = ''; h.startedAt = '';
    A.save(); App.render();
    try { A.toast('اتصفّر تقدم الخطة'); } catch (e) {}
  });

  App.action('hifzKhatma', function (arg) {
    var i = +A.arg1(arg);
    if (!(i >= 0 && i < KHATMA.length)) return;
    H().khatma.row = i;
    syncWird(KHATMA[i].n);
    A.save(); App.render();
    try { A.toast('خطتك: ' + khatmaName(KHATMA[i]) + ' — ' + an(KHATMA[i].total) + ' صفحة في اليوم'); } catch (e) {}
  });
  App.action('hifzKhatmaStep', function (arg) {
    var row = khatmaRow();
    if (!row) { try { A.toast('اختار صف من الجدول الأول'); } catch (e) {} return; }
    var d = wirdDays(), t = A.today();
    setWirdToday((+d[t] || 0) + (+A.arg1(arg)));
    A.save(); App.render();
  });
  App.action('hifzKhatmaDone', function () {
    var row = khatmaRow();
    if (!row) return;
    setWirdToday(row.total);
    A.save(); App.render();
    try { A.toast('تسجّل إجمالي اليوم كامل'); } catch (e) {}
  });

  /* ---------- جدول ختم القرآن ---------- */
  function khatmaCardHTML(note) {
    var st = H(), kk = st.khatma, krow = khatmaRow(), c = wirdCalc(), h = '';
    var kpages = c.todayRead, ktarget = c.required;
    var kpct = ktarget ? Math.min(1, kpages / ktarget) : 0;
    h += '<div class="card"><div class="card-h"><h3>جدول ختم القرآن <span class="hz-word">قراءة</span></h3>' +
      (krow ? '<span class="pill p-low">' + khatmaName(krow) + '</span>' : '<span class="pill p-mid">' + an(KHATMA.length) + ' صفوف</span>') + '</div>' +
      '<div class="hz-tbl-wrap"><table class="hz-tbl">' +
      '<colgroup><col style="width:25%"><col span="5" style="width:11%"><col style="width:8%"><col style="width:12%"></colgroup>' +
      '<thead><tr><th>الختمات</th>' +
      SALAT.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '<th>اليوم</th><th>الأجزاء</th></tr></thead><tbody>';
    for (var q = 0; q < KHATMA.length; q++) {
      var r = KHATMA[q];
      h += '<tr class="' + (kk.row === q ? 'on' : '') + '" data-act="hifzKhatma" data-arg="' + A.esc(JSON.stringify([q])) + '">' +
        '<td class="hz-tbl-n">' + khatmaName(r) + '</td>' +
        SALAT.map(function () { return '<td>' + an(r.per) + '</td>'; }).join('') +
        '<td class="hz-tbl-t">' + an(r.total) + '</td>' +
        '<td class="hz-tbl-j">' + an(r.total / 20) + '</td></tr>';
    }
    h += '</tbody></table></div>';
    if (!krow) {
      h += '<div class="hz-empty" style="margin-top:10px">دوس على أي صف في الجدول عشان يبقى خطتك، وبعدها تتابع قراءتك اليومية هنا.</div>';
    } else {
      h += '<div class="hz-kh"><div class="hz-kh-h"><b>قراءة النهاردة</b><span>' + an(kpages) + ' / ' + an(ktarget) + ' صفحة</span></div>' +
        '<div class="bar" style="margin:8px 0 10px"><i style="width:' + (kpct * 100).toFixed(0) + '%"></i></div>' +
        '<div class="hz-kh-btns">' +
        '<button class="btn-line" data-act="hifzKhatmaStep" data-arg="[-1]">− صفحة</button>' +
        '<button class="btn-teal" data-act="hifzKhatmaStep" data-arg="[1]">+ صفحة</button></div>' +
        '<button class="btn-line" style="width:100%;margin-top:8px" data-act="wirdReaderOpen">القراءة من المصحف</button>' +
        '<div class="hz-next">' +
        (kpages >= ktarget
          ? 'أتممت المطلوب النهاردة، بارك الله فيك. بكرة: <b>' + an(c.nextReq) + ' صفحة</b>'
          : 'ناقص النهاردة <b>' + an(Math.max(0, ktarget - kpages)) + ' صفحة</b>، وبكرة يبقى المطلوب <b>' + an(c.nextReq) + ' صفحة</b>') +
        ' · باقي <b>' + an(c.daysLeft) + ' يوم</b> من الخطة' +
        '</div></div>';
      h += hzWirdLogHTML(c);
    }
    h += note + '</div>';
    return h;
  }
  App.khatmaCardHTML = khatmaCardHTML;
  App.wirdCardHTML = wirdCardHTML;

  /* سجل الورد تحت الجدول: كل يوم بتاريخه والمطلوب فيه واللي اتقرأ */
  function hzWirdLogHTML(c) {
    var rows = wirdLogRows(), h = '', i, r, mark, cls;
    h += '<div class="hz-log"><div class="hz-log-h"><b>سجل الورد</b>' +
      '<span>المطلوب بكرة ' + an(c.nextReq) + ' صفحة</span>' +
      '<button class="hz-log-o" data-act="wirdLogOpts">خيارات</button></div>';
    if (!rows.length) {
      h += '<div class="muted" style="font-size:11.5px">لسه مفيش أيام في الخطة.</div></div>';
      return h;
    }
    for (i = rows.length - 1; i >= 0; i--) {
      r = rows[i];
      if (r.read >= r.req) { mark = 'تمام'; cls = 'ok'; }
      else if (r.today && r.read === 0) { mark = 'لسه'; cls = ''; }
      else { mark = 'ناقص ' + an(r.req - r.read); cls = 'sh'; }
      h += '<div class="hz-log-r' + (r.today ? ' today' : '') + '">' +
        '<span class="hz-log-d">' + esc(fullDate(r.key)) + (r.today ? ' · النهاردة' : '') + '</span>' +
        '<span class="hz-log-v">' + an(r.read) + ' / ' + an(r.req) + '</span>' +
        '<em class="hz-log-m ' + cls + '">' + mark + '</em></div>';
    }
    h += '</div>';
    h += '<button class="btn-line hz-log-new" data-act="wirdNewKhatma">تصفير الختمة والبدء من جديد</button>';
    return h;
  }

  /* ---------- إدخال تاريخ بنمط التطبيق: أمس / النهاردة / غداً + يوم/شهر/سنة ---------- */
  function dateShort(iso) {
    var f = fullDate(iso), p = String(f || '').split(' ');
    return p.length > 1 ? p.slice(1).join(' ') : f;
  }
  function dateSum(iso) {
    var c = wirdCalc();
    return 'هيبدأ من ' + fullDate(iso) + ' · ' + an(c.D) + ' يوم · ' + an(c.total) + ' صفحة';
  }
  function dateCardHTML(iso, range) {
    iso = dtFix(iso, range);
    return '<div class="dt-card">' +
      '<div class="dt-row">' +
        '<div class="dt-row-l"><b>تاريخ البداية الجديد</b><span id="wkLbl">' + esc(dateShort(iso)) + '</span></div>' +
        '<button class="dt-chg" data-act="wirdDateOpen">تغيير</button>' +
      '</div>' +
      '<div class="dt-more" id="wkMore">' + dateFieldHTML(iso, 1, range) + '</div>' +
      '<div class="dt-sum" id="wkSum">' + esc(dateSum(iso)) + '</div>' +
    '</div>';
  }
  var DT_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var dtPick = '';
  function dtParts(iso) {
    var p = String(iso || '').split('-');
    return p.length === 3 ? { y: +p[0], m: +p[1], d: +p[2] } : null;
  }
  /* نطاق السنين: شيت تصفير الختمة ٢٠٢٧–٢٠٥٠، وباقي الشيتات سنة قبل/بعد النهاردة */
  var dtRangeCur = '';
  function dtRange(r) {
    if (r === 'new') return { lo: 2027, hi: 2050 };
    var y0 = new Date().getFullYear();
    return { lo: y0 - 1, hi: y0 + 1 };
  }
  function dtInRange(iso, r) {
    var p = dtParts(iso);
    if (!p) return false;
    var R = dtRange(r || '');
    return p.y >= R.lo && p.y <= R.hi;
  }
  function dtFix(iso, r) {
    var p = dtParts(iso) || dtParts(A.today());
    var R = dtRange(r || '');
    var y = Math.min(Math.max(p.y, R.lo), R.hi);
    if (y !== p.y) return A.ymd(new Date(y === R.lo ? y : y, y === R.lo ? 0 : 11, y === R.lo ? 1 : 31));
    var m = Math.min(Math.max(p.m, 1), 12);
    var d = Math.min(Math.max(p.d, 1), new Date(y, m, 0).getDate());
    return A.ymd(new Date(y, m - 1, d));
  }
  function dtOpts(from, to, sel, fmt) {
    var h = '';
    for (var i = from; i <= to; i++) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + fmt(i) + '</option>';
    return h;
  }
  function dateFieldHTML(iso, noLabel, range) {
    dtRangeCur = range || '';
    var fixed = dtFix(iso, range), p = dtParts(fixed);
    dtPick = fixed;
    var R = dtRange(range);
    /* الشرائح اللي تاريخها بره النطاق مش بتظهر خالص — مش بتتحوّل لتاريخ تاني */
    var chips = '', CD = [[-1, 'أمس'], [0, 'النهاردة'], [1, 'غداً']];
    for (var ci = 0; ci < CD.length; ci++) {
      var cis = A.ymd(A.addDays(new Date(), CD[ci][0]));
      if (dtInRange(cis, range)) chips += '<button class="chip" data-act="wirdDatePick" data-arg="[' + CD[ci][0] + ']">' + CD[ci][1] + '</button>';
    }
    return (chips ? '<div class="dt-chips">' + chips + '</div>' : '') +
      '<div class="dt-sels">' +
        '<label class="dt-f"><span>يوم</span><select class="dt-sel" id="wkDd" onchange="App.wirdDateSel()">' + dtOpts(1, 31, p.d, an) + '</select></label>' +
        '<label class="dt-f"><span>شهر</span><select class="dt-sel" id="wkMm" onchange="App.wirdDateSel()">' + dtOpts(1, 12, p.m, function (i) { return DT_MONTHS[i - 1]; }) + '</select></label>' +
        '<label class="dt-f"><span>سنة</span><select class="dt-sel" id="wkYy" onchange="App.wirdDateSel()">' + dtOpts(R.lo, R.hi, p.y, an) + '</select></label>' +
      '</div>' +
      (noLabel ? '' : '<div class="muted" id="wsDv" style="font-size:12px;font-weight:700;margin-top:8px">' + esc(fullDate(dtPick)) + '</div>');
  }
  App.wirdDateSel = function () {
    var d = document.getElementById('wkDd'), m = document.getElementById('wkMm'), y = document.getElementById('wkYy');
    if (!d || !m || !y) return;
    App.wirdDateShow(A.ymd(new Date(+y.value, +m.value - 1, Math.min(+d.value, new Date(+y.value, +m.value, 0).getDate()))));
  };
  App.wirdDateShow = function (iso) {
    iso = iso ? dtFix(iso, dtRangeCur) : '';
    dtPick = iso || '';
    var lb = document.getElementById('wkLbl');
    if (lb) lb.textContent = iso ? dateShort(iso) : 'اختار تاريخ';
    var sm = document.getElementById('wkSum');
    if (sm) sm.textContent = iso ? dateSum(iso) : '';
    var dv = document.getElementById('wsDv');
    if (dv) dv.textContent = iso ? fullDate(iso) : '';
    var p = dtParts(iso), d = document.getElementById('wkDd'), m = document.getElementById('wkMm'), y = document.getElementById('wkYy');
    if (p && d && m && y) { d.value = p.d; m.value = p.m; y.value = p.y; }
  };
  App.action('wirdDateOpen', function () {
    var m = document.getElementById('wkMore');
    if (m) m.classList.add('on');
  });
  App.action('wirdDatePick', function (arg) {
    var n = +A.arg1(arg) || 0;
    var iso = A.ymd(A.addDays(new Date(), n));
    if (!dtInRange(iso, dtRangeCur)) return;
    App.wirdDateShow(iso);
  });

  /* ---------- خيارات السجل: حذف يوم أو حذف الكل ---------- */
  App.action('wirdLogOpts', function () {
    A.openSheet('<div class="sh-t">' + (App._rdOn ? 'سجل ورد رمضان' : 'سجل ورد القرآن') + '</div>' +
      '<div class="sh-list">' +
        '<button class="sh-row" data-act="wirdDayPick">' +
          '<span class="sh-row-ic">' + (A.IC && A.IC.trash ? A.IC.trash : '') + '</span>' +
          '<span class="sh-row-tx"><b>حذف يوم من السجل</b><span>تختار اليوم وتشيله من السجل</span></span>' +
        '</button>' +
        '<button class="sh-row danger" data-act="wirdLogClearAsk">' +
          '<span class="sh-row-ic">' + (A.IC && A.IC.trash ? A.IC.trash : '') + '</span>' +
          '<span class="sh-row-tx"><b>حذف السجل كله</b><span>بيمسح كل الأيام — التقدم والموضع بيفضلوا زي ما هما</span></span>' +
        '</button>' +
      '</div>' +
      '<button class="sh-cancel" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  });
  App.action('wirdDayPick', function () {
    var rows = wirdLogRows(), h = '<h3>حذف يوم من السجل</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:8px">اختار اليوم اللى عايز تشيله.</div>';
    if (!rows.length) { h += '<div class="muted" style="font-size:13px">مفيش أيام فى السجل.</div>'; }
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i];
      h += '<button class="btn-line" style="width:100%;margin-top:6px" data-act="wirdDayDel" data-arg="' +
        A.esc(JSON.stringify([r.key])) + '">' + esc(fullDate(r.key)) + ' · ' + an(r.read) + ' / ' + an(r.req) + '</button>';
    }
    A.openSheet(h);
  });
  App.action('wirdDayDel', function (arg) {
    var key = String(A.arg1(arg) || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    var wd = S().wird, days = wirdDays();
    delete days[key];
    if (wd.seen && wd.seen[key]) delete wd.seen[key];
    if (Array.isArray(wd.log)) wd.log = wd.log.filter(function (e) { return !e || e.d !== key; });
    A.save(); A.closeSheet(); A.render();
    try { A.toast('اتشال يوم ' + fullDate(key)); } catch (e) {}
  });
  App.action('wirdLogClearAsk', function () {
    A.openSheet('<h3>حذف السجل كله</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.9;margin-bottom:10px">هيتشال كل اللى متسجل فى سجل الورد، وقراءة النهاردة ترجع صفر. الخطة والمدة والإجمالى ما بيتغيروش.</div>' +
      '<button class="btn-line" style="width:100%" data-act="wirdLogClear">امسح السجل كله</button>');
  });
  App.action('wirdLogClear', function () {
    var wd = S().wird;
    wd.days = {}; wd.seen = {}; wd.log = [];
    wd.pages = 0; wd.date = A.today();
    A.save(); A.closeSheet(); A.render();
    try { A.toast('اتمسح السجل كله'); } catch (e) {}
  });

  /* ---------- تصفير الختمة والبدء من جديد ---------- */
  App.action('wirdNewKhatma', function () {
    A.openSheet('<h3>تصفير الختمة والبدء من جديد</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.9;margin-bottom:10px">بيبدأ من سورة الفاتحة (صفحة ١)، والسجل والتقدم بيتمسحوا. عدد الختمات بيفضل زى ما هو.</div>' +
      dateCardHTML(A.today(), 'new') +
      '<button class="go" style="margin-top:2px" data-act="wirdNewKhatmaGo">ابدأ ختمة جديدة</button>' +
      '<button class="sh-cancel" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  });
  App.action('wirdNewKhatmaGo', function () {
    var v = dtPick;
    if (!v) { A.toast('اختار تاريخ البداية'); return; }
    var wd = S().wird, p = wirdPlan();
    wd.days = {}; wd.seen = {}; wd.log = [];
    wd.pages = 0; wd.date = A.today(); wd.pos = 1; wd.mushafMode = false;
    p.start = v; p.since = v;
    A.save(); A.closeSheet(); A.render();
    try { A.toast('بدأت ختمة جديدة من ' + fullDate(v)); } catch (e) {}
  });

  /* ---------- كارت ورد القرآن (بيتبع عدد الختمات) ---------- */
  function wirdCardHTML() {
    var p = wirdPlan(), row = khatmaRow(), c = wirdCalc();
    var n = row ? row.n : Math.max(1, Math.round(c.total / TOTAL));
    var pct = c.required ? Math.min(1, c.todayRead / c.required) : 0;
    var h = '<div class="card"><div class="card-h"><h3>تفاصيل الورد</h3>' +
      '<span class="pill p-low">' + khatmaName({ n: n }) + '</span></div>' +
      '<div class="srow"><span>المطلوب النهاردة</span><b style="color:var(--teal)">' + an(c.required) + ' صفحة</b></div>' +
      (c.required !== p.amount ? '<div class="srow"><span>أساس الخطة</span><b>' + an(p.amount) + ' صفحة</b></div>' : '') +
      '<div class="srow"><span>المدة</span><b>' + an(c.D) + ' يوم</b></div>' +
      '<div class="srow"><span>قراءة النهاردة</span><b style="color:var(--teal)">' + an(c.todayRead) + ' / ' + an(c.required) + ' صفحة</b></div>' +
      '<div class="bar" style="margin-top:8px"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
      App.hasanatBlock({ n: n, unit: 'page', done: c.done, unitTotal: c.total, label: khatmaName({ n: n }) }) +
      '<div class="hz-start"><div class="hz-start-l"><b>بداية الخطة</b><span>' + esc(fullDate(c.start)) + '</span></div>' +
      '<button class="pill p-low" data-act="wirdStartEdit">تعديل</button></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:8px">' +
      (row ? 'الورد ماشي على ' + khatmaName(row) + ': ' + an(p.amount) + ' صفحة في اليوم، وإجمالي ' + an(c.total) + ' صفحة على ' + an(c.D) + ' يوم. لو قصّرت يوم، بكرة بيزيد لوحده عشان يلحق الخطة.'
        : 'اختار صف من جدول الختمة فوق، والورد هيتظبط عليه لوحده: كل ختمة ٢٠ صفحة في اليوم.') +
      '</div>' +
      '</div>';
    return h;
  }

  /* ---------- القراءة من المصحف ----------
     بتفتح المصحف الأساسى على صفحة الورد، والورد له موضعه الخاص (pos) المنفصل
     عن موضع المصحف الأساسى. كل صفحة تتقلب هنا بتتسجل على ورد اليوم. */
  function wirdMushafOn() {
    var wd = S().wird;
    return !!(wd && wd.mushafMode);
  }
  App.mushafInWird = wirdMushafOn;

  /* بناخد العدّاد القديم ونستبدله: جوه وضع الورد كل صفحة تتسجل، وبره الوضع
     السلوك القديم زى ما هو. */
  var baseWirdOnPage = App.wirdOnPage;
  App.wirdOnPage = function (n) {
    if (wirdMushafOn()) {
      var wd = S().wird;
      var p = Math.max(1, Math.min(TOTAL, n | 0));
      wd.pos = p;
      recordWirdPage(p);
      A.save();
      return;
    }
    if (baseWirdOnPage) { try { return baseWirdOnPage(n); } catch (e) {} }
  };

  /* أى خروج من المصحف بيقفل وضع الورد، فالمصحف الأساسى مبيتأثرش.
     ولو إحنا فى نص فتح المصحف من الورد (صفحة مستنية) الوضع بيفضل مفتوح. */
  var baseGoWird = App.go;
  App.go = function (name) {
    try {
      var wd0 = S().wird;
      if (wd0) {
        if (name !== 'mushaf') {
          if (wd0.mushafMode || wd0.pendingPage) { wd0.mushafMode = false; wd0.pendingPage = 0; A.save(); }
        } else if (!wd0.pendingPage && wd0.mushafMode) {
          wd0.mushafMode = false; A.save();
        }
      }
    } catch (e) {}
    return baseGoWird.apply(this, arguments);
  };

  /* الصفحة المستنية بتتفتح بعد ما شاشة المصحف ترسم (بيانات المصحف ممكن تكون لسه بتتحمل) */
  var baseMushafScreen = App.screens.mushaf;
  if (baseMushafScreen) {
    App.screens.mushaf = function () {
      baseMushafScreen.apply(this, arguments);
      var wd = S().wird;
      if (wd && wd.pendingPage) {
        var p = +wd.pendingPage;
        wd.pendingPage = 0;
        A.save();
        try { App.openPage(p); } catch (e) {}
      }
    };
  }

  App.action('wirdReaderOpen', function () {
    var wd = S().wird;
    var p = (+wd.pos >= 1 && +wd.pos <= TOTAL) ? +wd.pos : wirdDuePage();
    wd.pos = p;
    wd.pendingPage = p;
    wd.mushafMode = true;
    A.save();
    App.go('mushaf');
    try { A.toast('بتقرأ وردك — الصفحة اللى تقلبها هنا بتتحسب'); } catch (e) {}
  });
  App.action('wirdStartEdit', function () {
    var c = wirdCalc();
    A.openSheet('<h3>بداية خطة الورد</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.9;margin-bottom:10px">من التاريخ ده بيبدأ حساب المطلوب اليومى والورد اللى عليك.</div>' +
      dateCardHTML(c.start) +
      '<button class="go" style="margin-top:2px" data-act="wirdStartSave">حفظ التاريخ</button>' +
      '<button class="sh-cancel" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  });
  App.wirdStartShow = function (v) {
    var el = document.getElementById('wsDv');
    if (el) el.textContent = /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? fullDate(v) : 'اختار تاريخ';
  };
  App.action('wirdStartSave', function () {
    var v = dtPick;
    if (!v) { A.toast('اختار تاريخ البداية'); return; }
    var p = wirdPlan();
    p.start = v; p.since = v;
    A.save(); A.closeSheet(); A.render();
    try { A.toast('بقيت بداية الخطة ' + fullDate(v)); } catch (e) {}
  });

  /* ---------- التبويبات ---------- */
  function hzTabs(pid) {
    var out = '<div class="rd-tabs">';
    for (var i = 0; i < PLAN_ORDER.length; i++) {
      var id = PLAN_ORDER[i];
      out += '<button class="rd-tab' + (id === pid ? ' on' : '') + '" data-act="hzGo" data-arg="' +
        A.esc(JSON.stringify([id])) + '">' + PLAN_TAB[id] + '</button>';
    }
    return out + '</div>';
  }

  /* ---------- كارت النظرة العامة ---------- */
  function heroHTML(pid) {
    var p = PLANS[pid], pd = pagesDone(pid), pct = Math.round(pd / TOTAL * 100);
    var perDay = TOTAL / newDayCount(p);
    var h = '<div class="card hz-hero">' +
      '<div class="hz-hero-top"><div class="hz-hero-tx"><b>' + esc(p.name) + '</b>' +
      '<small>' + esc(p.dur) + ' · ' + an(p.months.length) + ' شهر · ' + an(totalDays(p)) + ' يوم · ٦٠٤ صفحة</small></div>' +
      '<div class="hz-hero-pct">' + an(pct) + '٪</div></div>' +
      '<div class="bar hz-bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
      '<div class="hz-stats">' +
      '<div class="hz-stat"><b>' + an(pd) + '</b><span>صفحة محفوظة</span></div>' +
      '<div class="hz-stat"><b>' + an(doneCount(pid)) + '</b><span>يوم متعلّم</span></div>' +
      '<div class="hz-stat"><b>' + an(p.months.length * NEW_DAYS) + '</b><span>يوم حفظ في الخطة</span></div>' +
      '<div class="hz-stat"><b>' + dec(perDay) + '</b><span>صفحة في يوم الحفظ</span></div>' +
      '</div>';
    var rng = spanLine(pid);
    if (rng) h += '<div class="hz-range">' + rng + '</div>';
    var st = planStart(pid);
    if (st) {
      var fin = addDaysIso(st, totalDays(p) - 1);
      h += '<div class="hz-note">بدأت ' + esc(fullDate(st)) + ' · آخر يوم في الخطة ' + esc(fullDate(fin)) + '</div>';
    } else {
      h += '<div class="hz-note">لسه مابدأتش</div>';
    }
    h += '</div>';
    return h;
  }

  /* ---------- كارت ورد النهاردة ---------- */
  function dayTitle(dy) {
    if (dy.kind === 'new') return 'صفحة ' + an(dy.from) + (dy.count > 1 ? ' إلى ' + an(dy.to) : '');
    if (dy.kind === 'review') return 'تسميع ورد الأسبوع';
    return 'بدون جديد';
  }
  function daySub(pid, m, dy, i, noAyah) {
    dy = mapD(pid, dy);
    var det = noAyah ? '' : ayahRange(dy.from, dy.to);
    if (dy.kind === 'new') {
      if (!det && !noAyah && !revDir(pid) && pid === 'y2' && m === 0 && M1_DETAIL[i]) det = M1_DETAIL[i];
      return an(dy.count) + ' صفحة جديدة' + (det ? ' · ' + det : '');
    }
    if (dy.kind === 'review') return 'صفحات ' + an(dy.from) + ' إلى ' + an(dy.to) + ' (' + an(dy.count) + ' صفحة)' + (det ? ' · ' + det : '');
    return 'تعويض ما فات أو تثبيت أصعب موضع';
  }

  function todayHTML(pid) {
    var p = PLANS[pid], ts = todaySlot(pid), st = planStart(pid), h = '';
    h += '<div class="card"><div class="card-h"><h3>ورد النهاردة</h3>' +
      (st ? '<span class="pill p-low">' + esc(fullDate(st)) + '</span>' : '<span class="pill p-mid">لسه ما بدأتش</span>') + '</div>';
    if (!ts) {
      h += '<div class="hz-empty">الخطة كاملة متعلّمة — بارك الله فيك. تقدر تصفّر التقدم من الخيارات تحت.</div></div>';
      return h;
    }
    var dd = mapD(pid, ts.day), done = isDone(pid, ts.m, ts.d);
    h += '<div class="hz-today2' + (done ? ' on' : '') + '">' +
      '<div class="hz-today2-h"><b>' + dayTitle(dd) + '</b>' +
      '<span>الشهر ' + an(ts.m + 1) + ' · الأسبوع ' + an(dd.week) + ' · اليوم ' + an(dd.day) + '</span></div>' +
      (ayahRange(dd.from, dd.to) ? '<div class="hz-ayah">' + ayahRange(dd.from, dd.to) + '</div>' : '') +
      '<div class="muted" style="font-size:12px;margin-top:4px">' + daySub(pid, ts.m, ts.day, ts.d, true) + '</div>' +
      '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="hzDay" data-arg="' +
      A.esc(JSON.stringify([pid, ts.m, ts.d])) + '">' + (done ? 'تم — دوس للإلغاء' : 'علّم «تم»') + '</button></div>';
    /* كام يوم فات من غير تعليم */
    var bk = behindCount(pid, ts);
    if (bk > 0) {
      h += '<div class="hz-note">فاكس ' + an(bk) + ' يوم حفظ من غير تعليم</div>';
    }
    /* الجاي */
    var nxt = [];
    for (var i = 1; i <= 3; i++) {
      var s2 = slotAt(pid, ts.idx + i);
      if (!s2) break;
      nxt.push(s2);
    }
    if (nxt.length) {
      h += '<div class="hz-next"><div class="hz-next-h">الجاي</div>';
      for (var j = 0; j < nxt.length; j++) {
        var s3 = nxt[j], dd3 = mapD(pid, s3.day);
        h += '<div class="hz-next-r"><span class="hz-next-d">' + an(dd3.day) + '</span>' +
          '<span class="hz-next-t"><b>' + dayTitle(dd3) + '</b>' +
          (ayahRange(dd3.from, dd3.to) ? '<em class="hz-next-a">' + ayahRange(dd3.from, dd3.to) + '</em>' : '') +
          '<small>الشهر ' + an(s3.m + 1) + ' · الأسبوع ' + an(dd3.week) + '</small></span></div>';
      }
      h += '</div>';
    }
    if (!st) {
      h += '<button class="btn-line" style="width:100%;margin-top:10px" data-act="hzStart" data-arg="' +
        A.esc(JSON.stringify([pid])) + '">ابدأ الخطة من النهاردة</button>';
    }
    h += '</div>';
    return h;
  }

  /* ---------- كارت الخيارات ---------- */
  function segHTML(pid, kind, items) {
    var cur = kind === 'view' ? (H().view[pid] || 'm')
      : kind === 'dir' ? (revDir(pid) ? 'r' : 'f')
        : (H().filter[pid] || 'all');
    var act = kind === 'view' ? 'hzView' : kind === 'dir' ? 'hzDir' : 'hzFilter';
    var out = '<div class="hz-seg">';
    for (var i = 0; i < items.length; i++) {
      out += '<button class="' + (items[i][0] === cur ? 'on' : '') + '" data-act="' + act + '" data-arg="' +
        A.esc(JSON.stringify([pid, items[i][0]])) + '">' + items[i][1] + '</button>';
    }
    return out + '</div>';
  }

  function optionsHTML(pid) {
    var h = H(), st = planStart(pid);
    var out = '<div class="card"><div class="card-h"><h3>خيارات الخطة</h3><span class="pill p-mid">' + esc(PLANS[pid].name) + '</span></div>';
    /* تاريخ البداية */
    out += '<div class="hz-opt"><div class="hz-opt-h"><b>تاريخ البداية</b><span>' +
      (st ? esc(fullDate(st)) : 'مش متحدد') + '</span></div>' +
      '<div class="hz-opt-row"><input class="hz-date" type="date" lang="ar-EG" value="' + esc(st || dayKey()) + '" ' +
      'onchange="App.hzStartSet(\'' + pid + '\', this.value)" aria-label="تاريخ بداية الخطة">' +
      '<button class="btn-line hz-mini" data-act="hzStart" data-arg="' + A.esc(JSON.stringify([pid])) + '">النهاردة</button>' +
      '<button class="btn-line hz-mini" onclick="App.hzStartClear(\'' + pid + '\')">مسح</button></div>' +
      '</div>';
    /* طريقة العرض */
    out += '<div class="hz-opt"><div class="hz-opt-h"><b>طريقة العرض</b></div>' +
      segHTML(pid, 'view', [['m', 'شهور'], ['w', 'أسابيع'], ['d', 'أيام']]) + '</div>';
    /* اتجاه الخطة */
    out += '<div class="hz-opt"><div class="hz-opt-h"><b>اتجاه الخطة</b><span>' +
      (revDir(pid) ? 'الناس → الفاتحة' : 'الفاتحة → الناس') + '</span></div>' +
      segHTML(pid, 'dir', [['f', 'الفاتحة → الناس'], ['r', 'الناس → الفاتحة']]);
    var ask = h.dirAsk ? h.dirAsk[pid] : '';
    if (ask && ask !== (revDir(pid) ? 'r' : 'f')) {
      out += '<div class="hz-ask"><p>هتغيّر الاتجاه لـ «' + (ask === 'r' ? 'الناس → الفاتحة' : 'الفاتحة → الناس') +
        '»؟ التقدم في كل اتجاه محفوظ لوحده، والاتجاه الجديد بيبدأ من الأول.</p>' +
        '<div class="hz-ask-b">' +
        '<button class="btn-teal hz-mini" data-act="hzDirOk" data-arg="' + A.esc(JSON.stringify([pid])) + '">أيوه، غيّر الاتجاه</button>' +
        '<button class="btn-line hz-mini" data-act="hzDirCancel" data-arg="' + A.esc(JSON.stringify([pid])) + '">إلغاء</button>' +
        '</div></div>';
    }
    out += '</div>';
    /* الفلتر */
    out += '<div class="hz-opt"><div class="hz-opt-h"><b>إظهار</b></div>' +
      segHTML(pid, 'filter', [['all', 'الكل'], ['now', 'الحالي'], ['left', 'فاضل'], ['done', 'خلص']]) + '</div>';
    /* المراجعة والراحة */
    out += '<div class="hz-opt"><div class="hz-opt-h"><b>أيام التسميع والراحة</b><span>' + (h.showRest ? 'ظاهرة' : 'مخفية') + '</span></div>' +
      '<button class="btn-line hz-mini" style="width:100%" data-act="hzRest" data-arg="[]">' +
      (h.showRest ? 'إخفاء أيام التسميع والراحة' : 'إظهار أيام التسميع والراحة') + '</button></div>';
    /* التصفير */
    out += '<div class="hz-opt" style="border-bottom:0;padding-bottom:0"><div class="hz-opt-h"><b>تصفير التقدم</b></div>' +
      '<button class="btn-line hz-mini" style="width:100%" data-act="hzReset" data-arg="' + A.esc(JSON.stringify([pid])) + '">تصفير تقدم ' + esc(PLANS[pid].name) + '</button></div>';
    out += '</div>';
    return out;
  }

  /* ---------- كارت قاعدة الخطة ---------- */
  function rulesHTML(pid) {
    var p = PLANS[pid];
    var out = '<div class="card"><div class="card-h"><h3>قاعدة الخطة</h3><span class="pill p-mid">ثابتة</span></div>' +
      '<div class="hz-rule"><b>الشهر</b><span>' + an(DAYS) + ' يوم = ٤ أسابيع · ' + an(NEW_DAYS) + ' يوم حفظ + ٤ تسميع + ٤ بدون جديد</span></div>' +
      '<div class="hz-rule"><b>الأسبوع ٧ صفحات</b><span>١ / ٢ / ١ / ٢ / ١</span></div>' +
      '<div class="hz-rule"><b>الأسبوع ٦ صفحات</b><span>١ / ١ / ٢ / ١ / ١</span></div>' +
      '<div class="hz-rule"><b>الترتيب</b><span>' + (revDir(pid) ? 'من الناس إلى البقرة، والفاتحة في آخر ورد' : 'من البقرة إلى الناس، والفاتحة في أول ورد') + '</span></div>' +
      '<div class="hz-rule"><b>الختم</b><span>المصحف ٦٠٤ صفحة — الشهور كلها بتقفل على صفحة ٦٠٤ من غير فجوة ولا تكرار</span></div>' +
      '<div class="hz-rule"><b>الخطة دي</b><span>' + an(p.months.length) + ' شهر · ' + an(totalDays(p)) + ' يوم · ' +
      an(planSpan(pid).from) + '–' + an(planSpan(pid).to) + '</span></div>';
    /* نظرة عامة على السنوات */
    if (p.months.length > 12) {
      out += '<div class="hz-years">';
      for (var y = 0; y * 12 < p.months.length; y++) {
        var a = p.months[y * 12], b = p.months[Math.min(p.months.length - 1, y * 12 + 11)];
        out += '<div class="hz-year-r"><b>السنة ' + an(y + 1) + '</b><span>الشهور ' + an(y * 12 + 1) + '–' + an(Math.min(p.months.length, y * 12 + 12)) +
          ' · ص ' + an(mapR(pid, a.from, b.to).from) + '–' + an(mapR(pid, a.from, b.to).to) + '</span></div>';
      }
      out += '</div>';
    }
    out += '</div>';
    return out;
  }

  /* ---------- التقسيم الكامل ---------- */
  function dayRowHTML(pid, m, i, dy, done) {
    return '<button class="hz-day' + (done ? ' done' : '') + '" data-act="hzDay" data-arg="' +
      A.esc(JSON.stringify([pid, m, i])) + '">' +
      '<span class="hz-day-n">' + (done ? '✓' : an(dy.day)) + '</span>' +
      '<span class="hz-day-tx"><b>' + dayTitle(mapD(pid, dy)) + '</b><small>الأسبوع ' + an(dy.week) + ' · ' + daySub(pid, m, dy, i) + '</small></span></button>';
  }

  function structureHTML(pid) {
    var p = PLANS[pid], h = H(), view = h.view[pid] || 'm', filter = h.filter[pid] || 'all';
    var ts = todaySlot(pid), curM = ts ? ts.m : -1;
    var out = '<div class="card"><div class="card-h"><h3>تقسيم ' + esc(p.name) + '</h3>' +
      '<span class="pill p-mid">' + an(doneCount(pid)) + ' / ' + an(totalDays(p)) + ' يوم</span></div>';

    /* الشهر الحالي للعرض — واحد للعرض التلاتة، ومحفوظ */
    var mm = (h.dayM[pid] == null) ? (curM >= 0 ? curM : 0) : +h.dayM[pid];
    if (isNaN(mm)) mm = 0;
    mm = Math.max(0, Math.min(p.months.length - 1, mm));
    var mo = p.months[mm], mr = mapR(pid, mo.from, mo.to), wks = weeksOf(mo);

    /* سطر التنقل بين الشهور */
    out += '<div class="hz-mnav">' +
      '<button class="hz-mnav-b" data-act="hzDayM" data-arg="' + A.esc(JSON.stringify([pid, mm - 1])) + '"' +
      (mm <= 0 ? ' disabled' : '') + ' aria-label="الشهر السابق">‹</button>' +
      '<div class="hz-mnav-tx"><b>الشهر ' + an(mm + 1) + ' من ' + an(p.months.length) + (mm === curM ? ' · إنت هنا' : '') + '</b>' +
      '<small>ص ' + an(mr.from) + ' – ' + an(mr.to) + ' · ' + an(mo.count) + ' صفحة</small></div>' +
      '<button class="hz-mnav-b" data-act="hzDayM" data-arg="' + A.esc(JSON.stringify([pid, mm + 1])) + '"' +
      (mm >= p.months.length - 1 ? ' disabled' : '') + ' aria-label="الشهر التالي">›</button></div>';

    if (view === 'w') {
      /* أسابيع الشهر ده */
      var shownW = 0;
      for (var wi = 0; wi < wks.length; wi++) {
        var wk = wks[wi], key = mm + ':' + wk.w, isOpenW = h.openW[pid] === key;
        var totW = 0, doneW = weekDone(pid, mm, wk.days);
        for (var z = 0; z < wk.days.length; z++) if (wk.days[z].dy.kind === 'new') totW++;
        if (filter === 'left' && doneW >= totW) continue;
        if (filter === 'done' && doneW < totW) continue;
        out += '<button class="hz-wrow' + (isOpenW ? ' open' : '') + (mm === curM && ts && wk.w === ts.day.week ? ' now' : '') +
          '" data-act="hzWeek" data-arg="' + A.esc(JSON.stringify([pid, key])) + '">' +
          '<span class="hz-wrow-tx"><b>الأسبوع ' + an(wk.w) + '</b>' +
          '<small>ص ' + an(mapR(pid, wk.from, wk.to).from) + ' – ' + an(mapR(pid, wk.from, wk.to).to) + ' · ' + an(wk.count) + ' صفحة</small></span>' +
          '<span class="hz-month-pr">' + an(doneW) + '/' + an(totW) + '</span>' +
          '<span class="hz-month-ch">' + (isOpenW ? '▴' : '▾') + '</span></button>';
        if (isOpenW) {
          out += '<div class="hz-days">';
          for (var k = 0; k < wk.days.length; k++) {
            var it = wk.days[k];
            if (!h.showRest && it.dy.kind === 'rest') continue;
            out += dayRowHTML(pid, mm, it.i, it.dy, isDone(pid, mm, it.i));
          }
          out += '</div>';
        }
        shownW++;
      }
      if (!shownW) out += '<div class="hz-empty">مفيش أسابيع مطابقة للفلتر ده في الشهر ده.</div>';
    } else {
      /* شهور = أسابيع الشهر + أيامه، وأيام = أيام الشهر بس */
      if (view === 'm') {
        out += '<div class="hz-wks">';
        for (var q = 0; q < wks.length; q++)
          out += '<span class="hz-wk">أسبوع ' + an(wks[q].w) + ' · ص ' + an(mapR(pid, wks[q].from, wks[q].to).from) + '–' + an(mapR(pid, wks[q].from, wks[q].to).to) + '</span>';
        out += '</div>';
      }
      out += '<div class="hz-days" style="border-radius:12px">';
      var shownD = 0;
      for (var d = 0; d < mo.days.length; d++) {
        var dy = mo.days[d], dn = isDone(pid, mm, d);
        if (filter === 'left' && dn) continue;
        if (filter === 'done' && !dn) continue;
        if (!h.showRest && dy.kind === 'rest') continue;
        out += dayRowHTML(pid, mm, d, dy, dn);
        shownD++;
      }
      out += '</div>';
      if (!shownD) out += '<div class="hz-empty">مفيش أيام مطابقة للفلتر ده في الشهر ده.</div>';
    }
    out += '</div>';
    return out;
  }

  /* ---------- الصفحة الكاملة لخطة ---------- */
  function planPageHTML(pid) {
    var p = PLANS[pid], h = H();
    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">حفظ القرآن · ' + esc(p.dur) + '</div><h1>' + esc(p.name) + '</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;quran&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.book + '</div></div>';
    out += hzTabs(pid);
    out += heroHTML(pid);
    out += todayHTML(pid);
    out += optionsHTML(pid);
    out += structureHTML(pid);
    return out;
  }

  function renderPlan(elId, pid) {
    var el = document.getElementById(elId);
    if (!el) return;
    try {
      el.innerHTML = planPageHTML(pid);
    } catch (e) {
      try { window.__hzErr = String(e && e.stack || e); } catch (e2) {}
      el.innerHTML = '<div class="hdr"><h1>خطط الحفظ</h1></div><div class="card"><div class="hz-empty">حصل خطأ في رسم الصفحة. جرّب تحديث الصفحة.</div></div>';
    }
  }

  /* ثلاث صفحات، واحدة لكل خطة */
  ['y1', 'y2', 'y3'].forEach(function (id) {
    App.screens['hz' + id] = function () { renderPlan('s-hz' + id, id); };
  });
  /* الشاشة القديمة تفضل شغالة: بتعرض الخطة الحالية */
  App.screens.hifz = function () { renderPlan('s-hifz', planId()); };

  /* مدخل من قسم القرآن */
  var baseQuran = App.screens.quran;
  if (baseQuran) {
    App.screens.quran = function () {
      baseQuran.apply(this, arguments);
      try {
        var el = document.getElementById('s-quran');
        if (!el || el.querySelector('.hz-entry')) return;
        var id = planId(), p = PLANS[id], pd = pagesDone(id);
        var card = document.createElement('div');
        card.className = 'card hz-entry';
        card.innerHTML = '<div class="card-h"><h3>خطط حفظ القرآن</h3>' +
          '<span class="pill p-low">' + esc(p.name) + '</span></div>' +
          '<div class="hz-entry-st">' + an(pd) + ' / ٦٠٤ صفحة · ' + an(doneCount(id)) + ' يوم متعلّم</div>' +
          '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;hz' + id + '&quot;]">افتح الخطط</button>';
        var anchor = el.children[1] || null;
        if (anchor && anchor.parentNode === el) el.insertBefore(card, anchor);
        else el.insertBefore(card, el.firstChild);
        /* الختمة والورد هنا بس (طلب خالد): جدول الختمة + كارت الورد + السجل */
        var sec = document.createElement('div');
        sec.className = 'wird-sec';
        sec.innerHTML = khatmaCardHTML('') + wirdCardHTML();
        if (card.parentNode) card.parentNode.insertBefore(sec, card.nextSibling);
      } catch (e) {
        try { window.__hzEntryErr = String(e && e.stack || e); } catch (e2) {}
      }
    };
  }

  /* للتشخيص والاختبار */
  /* الورد لازم يبقى مطابق للصف المختار من أول تحميل (يصلّح حالة قديمة) */
  (function () {
    try {
      var row = khatmaRow();
      var changed = syncWird(row ? row.n : 1);
      /* سجل الختمة القديم يتنقل لأيام الورد عشان الرقمين يتفقوا */
      var kk = H().khatma, wd = wirdDays();
      for (var k in kk.log) {
        if ((+kk.log[k] || 0) > (+wd[k] || 0)) { wd[k] = +kk.log[k]; changed = true; }
      }
      if (changed) A.save();
    } catch (e) {}
  })();

  App.hzData = function () {
    var out = {};
    PLAN_ORDER.forEach(function (k) {
      var p = PLANS[k], total = 0, newDays = 0, newPages = 0, gaps = 0, prev = 0;
      p.months.forEach(function (m) {
        var sum = 0;
        m.days.forEach(function (d) { if (d.kind === 'new') { sum += d.count; newDays++; } });
        if (m.from !== prev + 1) gaps++;
        prev = m.to;
        total += m.count;
        newPages += sum;
      });
      out[k] = {
        months: p.months.length, days: totalDays(p), daysPerMonth: DAYS,
        newDays: newDays, newPages: newPages, pages: total, lastPage: prev,
        gaps: gaps, closesAt604: prev === TOTAL && total === TOTAL
      };
    });
    return out;
  };
})();
