/* Khaled Yousry — إحصائيات المهام: أربع بطاقات أرقام (مكتملة / أطول سلسلة /
   المعدل اليومى / أفضل يوم) + خريطة حرارية سنوية من أول يناير لحد النهاردة،
   خمس درجات تيل، النهاردة بإطار ذهبى، والشبكة بتتسحب جوه الكارت. وتحتها
   دونات المهام وأعمدة الـ٧ أيام. ملف مستقل: بيضيف بلوك فوق شاشة المهام من
   غير ما يغيّر حاجة في الشاشة الأصلية. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens || !App.screens.tasks) return;
  var A = App._;
  function S() { return A.state(); }
  function an(n) { return A.arNum(n); }
  function tasks() { return S().tasks || []; }
  function ymd(d) { return A.ymd(d); }
  function shiftDay(d, n) { return A.addDays(d, n); }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WD = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

  var donutRange = 'all';     /* all | 7 | 30 */
  var collapsed = false;      /* بلوك الإحصائيات مفتوح افتراضيًا */
  var weekShift = 0;          /* 0 = الأسبوع الحالي */

  /* ---------- بيانات السنة الحالية: عدد المهام المكتملة في كل يوم ---------- */
  function yearData() {
    var today = new Date(); today.setHours(12, 0, 0, 0);
    var start = new Date(today.getFullYear(), 0, 1, 12, 0, 0, 0);
    var map = {}, all = tasks(), k0 = ymd(start), k1 = ymd(today);
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (!t.done || !t.doneDate) continue;
      if (t.doneDate < k0 || t.doneDate > k1) continue;
      map[t.doneDate] = (map[t.doneDate] || 0) + 1;
    }
    var days = [], d = start;
    while (d <= today) { days.push({ d: new Date(d), k: ymd(d), n: map[ymd(d)] || 0 }); d = shiftDay(d, 1); }
    var done = 0, active = 0, best = 0, bestDate = null, streak = 0, run = 0, streakEnd = null;
    for (var j = 0; j < days.length; j++) {
      var x = days[j];
      if (x.n > 0) {
        done += x.n; active++; run++;
        if (run > streak) { streak = run; streakEnd = x.d; }
      } else { run = 0; }
      if (x.n > best) { best = x.n; bestDate = x.d; }
    }
    var avg = days.length ? (done / days.length) : 0;
    return { days: days, done: done, active: active, best: best, bestDate: bestDate,
      streak: streak, streakEnd: streakEnd, avg: avg, start: start, today: today };
  }

  /* ---------- ١) أربع بطاقات أرقام ---------- */
  function statsHTML() {
    var y = yearData();
    var avgTxt = y.avg ? y.avg.toFixed(1) : '0';
    return '<div class="ts2-stats">' +
      '<div class="ts2-row">' +
        '<div class="ts2-tile big"><div class="ts2-k">المهام المكتملة</div>' +
          '<div class="ts2-v teal">' + an(y.done) + '</div>' +
          '<div class="ts2-sub">فى ' + an(y.active) + ' يوم نشط</div></div>' +
        '<div class="ts2-tile big"><div class="ts2-k">أطول سلسلة</div>' +
          '<div class="ts2-v gold">' + an(y.streak) + ' يوم</div>' +
          '<div class="ts2-sub">' + (y.streakEnd ? 'حتى ' + an(y.streakEnd.getDate()) + ' ' + MONTHS[y.streakEnd.getMonth()] : 'لسه مفيش سلسلة') + '</div></div>' +
      '</div>' +
      '<div class="ts2-row">' +
        '<div class="ts2-tile"><div class="ts2-k">المعدل اليومى</div>' +
          '<div class="ts2-v">' + an(avgTxt) + '</div>' +
          '<div class="ts2-sub">مهمة / يوم</div></div>' +
        '<div class="ts2-tile"><div class="ts2-k">أفضل يوم</div>' +
          '<div class="ts2-v">' + an(y.best) + '</div>' +
          '<div class="ts2-sub">مهمة فى يوم</div></div>' +
      '</div>' +
      '</div>';
  }

  /* ---------- ٢) خريطة حرارية سنوية ---------- */
  function heatHTML() {
    var y = yearData();
    /* أسابيع من الأحد اللى قبل أول يناير لحد الأسبوع الحالي */
    var first = shiftDay(y.start, -y.start.getDay());
    var cols = [], cur = null, d = first;
    while (d <= y.today) {
      if (!cur || d.getDay() === 0) { cur = new Array(7).fill(null); cols.push(cur); }
      if (d >= y.start) cur[d.getDay()] = { d: new Date(d), n: 0, k: ymd(d) };
      d = shiftDay(d, 1);
    }
    var byKey = {};
    for (var i = 0; i < y.days.length; i++) byKey[y.days[i].k] = y.days[i].n;
    for (var c = 0; c < cols.length; c++) for (var r = 0; r < 7; r++) {
      var cell = cols[c][r];
      if (cell) cell.n = byKey[cell.k] || 0;
    }
    var max = 1;
    for (var q = 0; q < y.days.length; q++) if (y.days[q].n > max) max = y.days[q].n;
    var todayKey = ymd(y.today);

    /* الأحدث على اليمين: نرسم الأعمدة من الأحدث للأقدم والاتجاه rtl */
    var html = '';
    for (var c2 = cols.length - 1; c2 >= 0; c2--) {
      var col = '<div class="ts2-col">';
      for (var r2 = 0; r2 < 7; r2++) {
        var x = cols[c2][r2];
        if (!x) { col += '<i class="ts2-cell pad"></i>'; continue; }
        var lv = x.n === 0 ? 0 : (x.n >= max ? 4 : Math.max(1, Math.min(3, Math.ceil(x.n / max * 4) - 1)));
        col += '<i class="ts2-cell' + (lv ? ' l' + lv : '') + (x.k === todayKey ? ' today' : '') +
          '" title="' + x.k + ' · ' + an(x.n) + '"></i>';
      }
      html += col + '</div>';
    }
    /* أسماء الشهور: عند أول أسبوع يبدأ فيه الشهر، وبفاصل ٤ أسابيع على الأقل */
    var labels = '', lastM = -1, lastC = -99;
    for (var c3 = 0; c3 < cols.length; c3++) {
      var f = null;
      for (var r3 = 0; r3 < 7; r3++) if (cols[c3][r3]) { f = cols[c3][r3]; break; }
      if (!f) continue;
      var m = f.d.getMonth();
      if (m !== lastM && c3 - lastC >= 4) {
        lastM = m; lastC = c3;
        labels += '<b style="right:' + ((cols.length - 1 - c3) * 15) + 'px">' + MONTHS[m] + '</b>';
      }
    }
    var shades = ['l0', 'l1', 'l2', 'l3', 'l4'];
    return '<div class="ts2-card">' +
      '<div class="ts2-hd"><h3>الخريطة الحرارية السنوية</h3>' +
        '<span class="ts2-pill">' + an(y.done) + ' مهمة</span></div>' +
      '<div class="ts2-body">' +
        '<div class="ts2-wd">' + WD.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
        '<div class="ts2-scroll"><div class="ts2-inner">' +
          '<div class="ts2-months">' + labels + '</div>' +
          '<div class="ts2-cols">' + html + '</div>' +
        '</div></div>' +
      '</div>' +
      '<div class="ts2-foot">' +
        '<span>كل خانة = يوم · الشدة = عدد المهام</span>' +
        '<span class="ts2-lg">أقل' + shades.map(function (s) { return '<i class="ts2-cell ' + s + '"></i>'; }).join('') + 'أكثر</span>' +
      '</div>' +
      '</div>';
  }

  /* ---------- ٣) دونات مكتملة بفلاتر ---------- */
  function donutHTML() {
    var all = tasks(), today = new Date();
    var days = donutRange === '7' ? 7 : donutRange === '30' ? 30 : 0;
    var doneN = 0, totalN = 0;
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      var dd = t.doneDate || '';
      var inRange = true;
      if (days && dd) {
        var diff = Math.round((new Date(ymd(today) + 'T12:00:00') - new Date(dd + 'T12:00:00')) / 86400000);
        inRange = diff >= 0 && diff < days;
      } else if (days && !dd) {
        inRange = false;
      }
      if (!inRange) continue;
      if (t.done) { doneN++; totalN++; }
      else if (!days) totalN++;
    }
    var pct = totalN ? Math.round(doneN / totalN * 100) : 0;
    var R = 52, C = 2 * Math.PI * R, off = C * (1 - pct / 100);
    var avg = totalN ? (doneN / Math.max(1, (donutRange === '7' ? 7 : donutRange === '30' ? 30 : 30))) : 0;
    var btns = [['all', 'الكل'], ['7', '٧ يوم'], ['30', '٣٠ يوم']].map(function (b) {
      return '<button class="' + (donutRange === b[0] ? 'on' : '') + '" data-act="tsRange" data-arg="' + A.esc(JSON.stringify([b[0]])) + '">' + b[1] + '</button>';
    }).join('');
    return '<div class="ts-card2"><div class="ts-hd"><h3>مهام مكتملة</h3></div>' +
      '<div class="ts-chips">' + btns + '</div>' +
      '<div class="ts-donut"><svg viewBox="0 0 130 130" aria-hidden="true">' +
        '<circle cx="65" cy="65" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="14"/>' +
        '<circle cx="65" cy="65" r="' + R + '" fill="none" stroke="var(--teal)" stroke-width="14" stroke-linecap="round" ' +
          'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 65 65)"/>' +
      '</svg><div class="ts-dc"><b>' + an(doneN) + '</b><span>من ' + an(totalN) + '</span></div></div>' +
      '<div class="ts-legend"><span><i class="ts-dot on"></i>مكتملة ' + an(doneN) + '</span>' +
        '<span><i class="ts-dot"></i>فاضلة ' + an(Math.max(0, totalN - doneN)) + '</span></div>' +
      '<div class="ts-avg">متوسط ' + (donutRange === 'all' ? '٣٠ يوم' : donutRange === '7' ? '٧ أيام' : '٣٠ يوم') + ': ' + an(Math.round(avg)) + ' مهمة في اليوم</div>' +
      '</div>';
  }

  /* ---------- ٤) أعمدة ٧ أيام + تقليب أسبوع ---------- */
  function barsHTML() {
    var today = new Date();
    var dow = today.getDay();
    var weekStart = shiftDay(today, -dow + weekShift * 7);   /* الأحد بداية الأسبوع */
    var counts = [], max = 1;
    for (var i = 0; i < 7; i++) {
      var k = ymd(shiftDay(weekStart, i)), n = 0;
      var all = tasks();
      for (var j = 0; j < all.length; j++) if (all[j].done && all[j].doneDate === k) n++;
      counts.push({ k: k, n: n });
      if (n > max) max = n;
    }
    var letters = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
    var bars = counts.map(function (c, i) {
      var h = Math.round(c.n / max * 100);
      return '<div class="ts-bar"><i style="height:' + Math.max(6, h) + '%" class="' + (c.n === max && c.n > 0 ? 'on' : '') + '"></i>' +
        '<span>' + letters[i] + '</span></div>';
    }).join('');
    var lbl = A.dateLabel(shiftDay(weekStart, 0)) + ' – ' + A.dateLabel(shiftDay(weekStart, 6));
    return '<div class="ts-card2"><div class="ts-hd"><h3>المهام المكتملة يوميًا</h3>' +
      '<span class="ts-wk"><button data-act="tsWeek" data-arg="[-1]" aria-label="الأسبوع اللي فات">‹</button>' +
      '<b>' + lbl + '</b>' +
      '<button data-act="tsWeek" data-arg="[1]" aria-label="الأسبوع اللي جاي">›</button></span></div>' +
      '<div class="ts-bars">' + bars + '</div></div>';
  }

  App.action('tsRange', function (arg) {
    var v = String(A.arg1(arg));
    donutRange = (v === '7' || v === '30') ? v : 'all';
    App.render();
  });
  App.action('tsToggle', function () {
    collapsed = !collapsed;
    App.render();
  });
  App.action('tsWeek', function (arg) {
    var d = parseInt(A.arg1(arg), 10) || 0;
    weekShift += d;
    if (weekShift > 0) weekShift = 0;
    if (weekShift < -52) weekShift = -52;
    App.render();
  });

  var base = App.screens.tasks;
  App.screens.tasks = function () {
    base();
    var el = document.getElementById('s-tasks');
    if (!el) return;
    var hdr = el.querySelector('.rd-hdr');
    if (!hdr) return;
    var box = document.createElement('div');
    box.className = 'ts-wrap';
    box.innerHTML = '<div class="ts-top"><button class="ts-fold" data-act="tsToggle" data-arg="[]" aria-expanded="' + (collapsed ? 'false' : 'true') + '">' +
      '<span>إحصائيات إنجازك</span><i>' + (collapsed ? '▾' : '▴') + '</i></button></div>' +
      (collapsed ? '' : statsHTML() + heatHTML() + donutHTML() + barsHTML());
    hdr.parentNode.insertBefore(box, hdr.nextSibling);
  };
})();
