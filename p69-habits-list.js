/* Khaled Yousry — قائمة العادات: أقسام بعدّاد، فلاتر (الكل/اليوم/متأخرة)، ترتيب،
   وكل صف بأيقونة ووصف وسلسلة أيام وزر إنجاز. ملف مستقل بيبني شاشة العادات. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens || !App.screens.habits) return;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t ? A.t(x) : x; }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  /* ---------- أقسام العادات ---------- */
  var CATS = [
    ['deen', 'الدين'], ['health', 'الصحة'], ['mind', 'العقل والتعلم'], ['money', 'المال'],
    ['people', 'العلاقات'], ['self', 'تطوير الذات'], ['daily', 'الحياة اليومية'],
    ['study', 'الدراسة'], ['work', 'العمل'], ['sport', 'الرياضة']
  ];
  var CAT_NAME = {};
  CATS.forEach(function (c) { CAT_NAME[c[0]] = c[1]; });

  /* تخمين القسم من اسم العادة (للعادات القديمة اللي ملهاش قسم) */
  var GUESS = [
    ['deen', /قرآن|قران|أذكار|اذكار|صيام|صدقة|صلاة|ورد|تسبيح|استغفار|دعاء|وتر|سنن/],
    ['health', /ماء|مياه|نوم|أسنان|فطار|غذاء|سكر|وزن/],
    ['sport', /رياضة|مشي|جري|تمرين| gym|سباحة|تمارين/],
    ['mind', /قراءة|كتاب|لغة|تعلم|مذاكرة|دراسة/],
    ['money', /مال|توفير|مصروف|ادخار|صدقة مالية/],
    ['people', /أهل|اهل|صلة|زيارة|اتصال|أصدقاء|والد/],
    ['self', /تأمل|تامل|يوميات|كتابة|عادات|تطوير|صمت/],
    ['daily', /تنظيف|ترتيب|ساعة|روتين|قهوة/]
  ];
  function catOf(h) {
    if (h.cat && CAT_NAME[h.cat]) return h.cat;
    var n = String(h.t || h.name || '');
    for (var i = 0; i < GUESS.length; i++) if (GUESS[i][1].test(n)) return GUESS[i][0];
    return 'daily';
  }

  /* ---------- أيقونات ---------- */
  var IC = {
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3.5c3.2 4 5.5 6.7 5.5 9.6a5.5 5.5 0 0 1-11 0C6.5 10.2 8.8 7.5 12 3.5Z"/></svg>',
    tooth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7.5 3.8c1.4-.7 3-.6 4.5.2 1.5-.8 3.1-.9 4.5-.2 2 .9 2.6 3 2.2 5.6-.3 1.9-.7 3.2-1 5.2-.2 1.5-.5 3.4-1.6 3.6-1 .2-1.4-1.6-1.8-3.4-.3-1.4-.8-2.3-2.3-2.3s-2 .9-2.3 2.3c-.4 1.8-.8 3.6-1.8 3.4-1.1-.2-1.4-2.1-1.6-3.6-.3-2-.7-3.3-1-5.2-.4-2.6.2-4.7 2.2-5.6Z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5.5A2 2 0 0 1 6 3.5h5v17H6a2 2 0 0 0-2 2Z"/><path d="M20 5.5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2Z"/></svg>',
    quran: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3v18"/><path d="M6 4.5h11l-1.6 3.6L17 11.7H6Z"/></svg>'
  };
  var IC_KEYS = ['drop', 'tooth', 'moon', 'sun', 'book', 'quran', 'flag'];
  function iconOf(h) {
    if (h.icon && IC[h.icon]) return IC[h.icon];
    var c = catOf(h);
    if (c === 'deen') return IC.quran;
    if (c === 'health') return IC.drop;
    if (c === 'sport') return IC.sun;
    if (c === 'mind' || c === 'study') return IC.book;
    if (c === 'money') return IC.flag;
    if (c === 'people') return IC.flag;
    return IC.moon;
  }

  /* مشاركة التخمين مع موديولات تانية (محرر العادة في p70) عشان مصدر واحد للحقيقة */
  try {
    A._habitCatOf = catOf;
    A._habitIconOf = iconOf;
    A._habitCats = CATS;
    A._habitCatName = CAT_NAME;
    A._habitIconKeys = IC_KEYS;
  } catch (e) {}

  /* ---------- إنجاز اليوم / التكرار ---------- */
  function doneOn(h, day) {
    if (!h) return false;
    if (h.kind === 'count') return ((h.log && h.log[day]) || 0) >= (h.min || h.target || 1);
    if (h.kind === 'med') {
      var ds = h.doses || [];
      if (!ds.length) return false;
      var tk = (h.taken && h.taken[day]) || {};
      for (var i = 0; i < ds.length; i++) if (!tk[ds[i].id]) return false;
      return true;
    }
    return !!(h.days && h.days[day]);
  }
  function targetOn(h, day) {
    var w = h && h.week;
    if (!w || !w.length || w.length >= 7) return true;
    return w.indexOf(new Date(day + 'T12:00:00').getDay()) >= 0;
  }
  function streakOf(h) {
    /* السلسلة = أيام متتابعة منجزة. لو النهاردة لسه مش منجز بنعدّ من إمبارح
       (عشان الرقم ما يقعش للصفر قبل ما اليوم يخلص). */
    var n = 0, d = new Date();
    if (!doneOn(h, A.ymd(d))) d = A.addDays(d, -1);
    for (var i = 0; i < 400; i++) {
      var k = A.ymd(d);
      if (!targetOn(h, k)) { d = A.addDays(d, -1); continue; }
      if (doneOn(h, k)) { n++; d = A.addDays(d, -1); }
      else break;
    }
    return n;
  }
  function repText(h) {
    var w = h.week;
    if (h.rep === 'monthly') return 'كل شهر';
    if (h.rep === 'weekly') return 'كل أسبوع';
    if (w && w.length && w.length < 7) return 'أيام محددة';
    if (h.kind === 'count') return 'يومي · ' + an(h.target || h.min || 1) + ' مرة';
    return 'يومي';
  }
  function timeText(h) {
    var t = h.times && h.times.length ? h.times : (h.time ? [h.time] : []);
    if (!t.length) return '';
    return t.map(function (x) { return A.fmtClock ? (A.fmtClock(x) || x) : x; }).join('، ');
  }
  function isNew(h) {
    if (!h.created) return false;
    var diff = Math.round((new Date(A.today() + 'T12:00:00') - new Date(h.created + 'T12:00:00')) / 86400000);
    return diff >= 0 && diff <= 7;
  }
  function plural(n, one, two, many) {
    if (n === 1) return an(n) + ' ' + one;
    if (n === 2) return an(n) + ' ' + two;
    return an(n) + ' ' + many;
  }

  /* ---------- حالة العرض ---------- */
  var filter = 'all';     /* all | today | late */
  var sortBy = 'cat';     /* cat | streak | newest */
  var SORTS = [['cat', 'بالقسم'], ['streak', 'بالسلسلة'], ['newest', 'الأحدث']];

  function rowHTML(h, i) {
    var k = A.today(), on = doneOn(h, k), st = streakOf(h), tgt = targetOn(h, k);
    var sub = repText(h);
    var tt = timeText(h);
    if (tt) sub += ' · ' + tt;
    if (h.desc) sub = h.desc + (tt ? ' · ' + tt : '');
    return '<div class="hl-row" data-act="habitSettings" data-arg="' + A.esc(JSON.stringify([i])) + '">' +
      '<span class="hl-ic">' + iconOf(h) + '</span>' +
      '<span class="hl-tx"><b>' + esc(h.t || h.name || '') + (isNew(h) ? '<i class="hl-new">جديد</i>' : '') + '</b>' +
        '<small>' + esc(sub) + '</small></span>' +
      '<span class="hl-st">' + (st ? '<i class="hl-fire"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.6 3 2.2 4.4 3.6 6.2C17 10 18 11.7 18 14a6 6 0 0 1-12 0c0-2 .8-3.6 2-5.2.5 1.2 1.2 1.9 2 2.2-.4-2.9.3-5.9 2-9Z"/></svg></i>' + an(st) : '—') + '</span>' +
      '<button class="hl-chk' + (on ? ' on' : '') + '" data-act="hlCheck" data-arg="' + A.esc(JSON.stringify([i])) + '" aria-label="إنجاز">' +
        (on ? '✓' : '') + '</button></div>';
  }

  /* علامة الإنجاز: بتقلب حالة النهاردة (وتشتغل مع count و med والعادي) */
  App.action('hlCheck', function (arg) {
    var i = +A.arg1(arg);
    var h = (S().habits || [])[i];
    if (!h) return;
    var k = A.today(), on = doneOn(h, k);
    if (h.kind === 'count') {
      h.log = h.log || {};
      h.log[k] = on ? 0 : (h.min || h.target || 1);
    } else if (h.kind === 'med') {
      h.taken = h.taken || {};
      h.taken[k] = {};
      if (!on) (h.doses || []).forEach(function (d) { h.taken[k][d.id] = true; });
    } else {
      h.days = h.days || {};
      if (on) delete h.days[k]; else h.days[k] = true;
    }
    A.save(); App.render();
    try { if (App.haptic) App.haptic(on ? 20 : 40); } catch (e) {}
  });

  App.action('hlFilter', function (arg) {
    var v = String(A.arg1(arg));
    filter = (v === 'today' || v === 'late') ? v : 'all';
    App.render();
  });
  App.action('hlSort', function () {
    var idx = 0;
    for (var i = 0; i < SORTS.length; i++) if (SORTS[i][0] === sortBy) idx = i;
    sortBy = SORTS[(idx + 1) % SORTS.length][0];
    App.render();
  });

  App.screens.habits = function () {
    var el = document.getElementById('s-habits');
    if (!el) return;
    var hs = (S().habits || []).slice();
    var k = A.today();
    /* الفلترة */
    var list = hs.filter(function (h) {
      if (filter === 'today') return targetOn(h, k) && !doneOn(h, k);
      if (filter === 'late') {
        var y = A.ymd(A.addDays(new Date(), -1));
        return targetOn(h, y) && !doneOn(h, y);
      }
      return true;
    });
    /* الترتيب */
    if (sortBy === 'streak') list.sort(function (a, b) { return streakOf(b) - streakOf(a); });
    else if (sortBy === 'newest') list.sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });

    /* تجميع بالأقسام */
    var groups = {}, order = [];
    list.forEach(function (h, i) {
      var c = catOf(h);
      if (!groups[c]) { groups[c] = []; order.push(c); }
      groups[c].push(hs.indexOf(h));
    });
    if (sortBy === 'cat') order.sort(function (a, b) { return CATS.map(function (x) { return x[0]; }).indexOf(a) - CATS.map(function (x) { return x[0]; }).indexOf(b); });

    var lateN = hs.filter(function (h) {
      var y = A.ymd(A.addDays(new Date(), -1));
      return targetOn(h, y) && !doneOn(h, y);
    }).length;

    var h = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">' + plural(hs.length, 'عادة نشطة', 'عادة نشطة', 'عادات نشطة') + '</div><h1>العادات</h1></div>' +
      '<button class="rd-add" data-act="fab" data-arg="[]" aria-label="إضافة">+</button>' +
      '<div class="rd-ic">' + A.IC.icHabits + '</div></div>';

    h += '<div class="hl-bar">' +
      '<button class="hl-f' + (filter === 'all' ? ' on' : '') + '" data-act="hlFilter" data-arg="' + A.esc(JSON.stringify(['all'])) + '">الكل</button>' +
      '<button class="hl-f' + (filter === 'today' ? ' on' : '') + '" data-act="hlFilter" data-arg="' + A.esc(JSON.stringify(['today'])) + '">اليوم</button>' +
      '<button class="hl-f' + (filter === 'late' ? ' on' : '') + '" data-act="hlFilter" data-arg="' + A.esc(JSON.stringify(['late'])) + '">متأخرة ' + an(lateN) + '</button>' +
      '<button class="hl-sort" data-act="hlSort" data-arg="[]">' + (SORTS.filter(function (s) { return s[0] === sortBy; })[0] || SORTS[0])[1] + ' ▾</button>' +
      '</div>';

    if (!hs.length) {
      h += '<div class="rd-card" style="margin:12px 18px;padding:18px;text-align:center;color:var(--muted);font-size:13px">مفيش عادات بعد — اضغط + وزوّد عادة، أو استخدم «عادات جاهزة».</div>';
    } else if (!list.length) {
      h += '<div class="rd-card" style="margin:12px 18px;padding:18px;text-align:center;color:var(--muted);font-size:13px">مفيش حاجة هنا في الفلتر ده.</div>';
    } else {
      order.forEach(function (c) {
        var idxs = groups[c];
        h += '<div class="hl-sec"><span>' + CAT_NAME[c] + '</span><i>' + plural(idxs.length, 'عادة', 'عادة', 'عادات') + '</i></div>';
        h += '<div class="hl-card">' + idxs.map(function (i) { return rowHTML(hs[i], i); }).join('') + '</div>';
      });
    }
    h += '<div style="height:16px"></div>';
    el.innerHTML = h;
  };
})();
