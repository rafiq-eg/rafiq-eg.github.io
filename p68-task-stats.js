/* Khaled Yousry — إحصائيات المهام: بطاقتين، خريطة حرارية سنوية، دونات بفلاتر،
   وأعمدة ٧ أيام بتقليب أسبوع. ملف مستقل: بيضيف بلوك فوق شاشة المهام من غير
   ما يغيّر حاجة في الشاشة الأصلية. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens || !App.screens.tasks) return;
  var A = App._;
  function S() { return A.state(); }
  function an(n) { return A.arNum(n); }

  var donutRange = 'all';     /* all | 7 | 30 */
  var collapsed = false;      /* بلوك الإحصائيات مفتوح افتراضيًا */
  var weekShift = 0;          /* 0 = الأسبوع الحالي */

  function tasks() { return S().tasks || []; }
  function ymd(d) { return A.ymd(d); }
  function shiftDay(d, n) { return A.addDays(d, n); }

  /* ---------- ١) بطاقتين: معلقة / مكتملة ---------- */
  function cardsHTML() {
    var all = tasks(), done = 0;
    for (var i = 0; i < all.length; i++) if (all[i].done) done++;
    var open = all.length - done;
    return '<div class="ts-cards">' +
      '<div class="ts-card"><div class="ts-v">' + an(open) + '</div><div class="ts-k">مهام معلقة</div></div>' +
      '<div class="ts-card"><div class="ts-v gold">' + an(done) + '</div><div class="ts-k">المهام المكتملة</div></div>' +
      '</div>';
  }

  /* ---------- ٢) خريطة حرارية سنوية: ٢٤ أسبوع × ٧ أيام ---------- */
  function heatHTML() {
    var map = {};
    var all = tasks();
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (!t.done || !t.doneDate) continue;
      map[t.doneDate] = (map[t.doneDate] || 0) + 1;
    }
    var today = new Date();
    var dow = today.getDay();                       /* 0 = الأحد */
    var end = shiftDay(today, 6 - dow);              /* آخر السبت من الأسبوع الحالي */
    var start = shiftDay(end, -(24 * 7 - 1));
    var cols = [], max = 1;
    for (var d = 0; d < 24 * 7; d++) {
      var day = shiftDay(start, d), k = ymd(day), n = map[k] || 0;
      if (n > max) max = n;
      cols.push({ k: k, n: n, future: day > today });
    }
    var cells = cols.map(function (c) {
      var lv = c.future ? 0 : (c.n === 0 ? 0 : Math.min(4, Math.ceil(c.n / max * 4)));
      return '<i class="ts-h' + (lv ? ' l' + lv : '') + (c.future ? ' f' : '') + '" title="' + c.k + ' · ' + an(c.n) + '"></i>';
    }).join('');
    /* أسماء الشهور على أول كل شهر ظاهر */
    var labels = '';
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var seen = {};
    for (var w = 0; w < 24; w++) {
      var first = shiftDay(start, w * 7), m = first.getMonth();
      if (!seen[m] && (w === 0 || first.getDate() <= 7)) { seen[m] = 1; labels += '<b style="grid-column:' + (w + 1) + '">' + months[m] + '</b>'; }
    }
    var doneTotal = 0;
    for (var q = 0; q < cols.length; q++) doneTotal += cols[q].n;
    return '<div class="ts-card2"><div class="ts-hd"><h3>الخريطة الحرارية السنوية</h3>' +
      '<span class="ts-pill">' + an(doneTotal) + '</span></div>' +
      '<div class="ts-heat">' + cells + '</div>' +
      '<div class="ts-hmonths">' + labels + '</div></div>';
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
      (collapsed ? '' : cardsHTML() + heatHTML() + donutHTML() + barsHTML());
    hdr.parentNode.insertBefore(box, hdr.nextSibling);
  };
})();
