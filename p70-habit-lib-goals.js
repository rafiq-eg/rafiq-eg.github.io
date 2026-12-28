/* Khaled Yousry — إعدادات العادة الكاملة + مكتبة العادات الجاهزة (٣٨ عادة على ٧ أقسام)
   + فلتر فئات الأهداف (الكل/عمل/شخصي/صحي) جنب تبويبات المدة. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App._) return;
  var A = App._;
  function S() { return A.state(); }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  /* نفس أقسام شاشة العادات بالظبط (مصدر واحد) عشان أي عادة تتحفظ بنفس قسمها */
  var CATS = A._habitCats || [['deen', 'الدين'], ['health', 'الصحة'], ['mind', 'العقل والتعلم'], ['money', 'المال'],
              ['people', 'العلاقات'], ['self', 'تطوير الذات'], ['daily', 'الحياة اليومية'],
              ['study', 'الدراسة'], ['work', 'العمل'], ['sport', 'الرياضة']];
  var CAT_NAME = {};
  CATS.forEach(function (c) { CAT_NAME[c[0]] = c[1]; });

  var COLORS = ['#8A5A2B', '#2A8C70', '#7B4FA8', '#C4574A', '#C9A227', '#254D99', '#2F6B4F'];
  var ICONS = {
    quran: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5.5A2 2 0 0 1 6 3.5h5v17H6a2 2 0 0 0-2 2Z"/><path d="M20 5.5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2Z"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3.5c3.2 4 5.5 6.7 5.5 9.6a5.5 5.5 0 0 1-11 0C6.5 10.2 8.8 7.5 12 3.5Z"/></svg>',
    tooth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7.5 3.8c1.4-.7 3-.6 4.5.2 1.5-.8 3.1-.9 4.5-.2 2 .9 2.6 3 2.2 5.6-.3 1.9-.7 3.2-1 5.2-.2 1.5-.5 3.4-1.6 3.6-1 .2-1.4-1.6-1.8-3.4-.3-1.4-.8-2.3-2.3-2.3s-2 .9-2.3 2.3c-.4 1.8-.8 3.6-1.8 3.4-1.1-.2-1.4-2.1-1.6-3.6-.3-2-.7-3.3-1-5.2-.4-2.6.2-4.7 2.2-5.6Z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3v18"/><path d="M6 4.5h11l-1.6 3.6L17 11.7H6Z"/></svg>'
  };
  var IC_KEYS = ['quran', 'moon', 'sun', 'book', 'drop', 'tooth', 'flag'];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  /* ---------- ٣٨ عادة جاهزة ---------- */
  var LIB = [
    ['deen', 'أذكار الصباح', 'بعد الفجر · ١٠ دقائق', 'quran'],
    ['deen', 'أذكار المساء', 'بعد العصر · ١٠ دقائق', 'moon'],
    ['deen', 'ورد القرآن', 'صفحة بعد كل صلاة', 'quran'],
    ['deen', 'صيام الاثنين والخميس', 'أسبوعي · يومين', 'moon'],
    ['deen', 'الصدقة', 'كل جمعة', 'flag'],
    ['deen', 'صلاة الوتر', 'قبل النوم', 'moon'],
    ['deen', 'استغفار ١٠٠ مرة', 'يومي', 'quran'],
    ['health', 'شرب الماء', '٢ لتر على مدار اليوم', 'drop'],
    ['health', 'المشي ٣٠ دقيقة', 'يومي · بعد المغرب', 'sun'],
    ['health', 'تنظيف الأسنان', 'صباحًا ومساءً', 'tooth'],
    ['health', 'النوم مبكرًا', 'قبل ١١ مساءً', 'moon'],
    ['health', 'الاستيقاظ مبكرًا', 'قبل الفجر بنص ساعة', 'sun'],
    ['health', 'تقليل السكر', 'يومي', 'drop'],
    ['health', 'فطار صحي', 'يومي', 'drop'],
    ['mind', 'قراءة ٢٠ دقيقة', 'يومي', 'book'],
    ['mind', 'تعلّم لغة', 'يومي · ١٥ دقيقة', 'book'],
    ['mind', 'مذاكرة', 'ساعة يوميًا بدون موبايل', 'book'],
    ['mind', 'تدوين ٣ أفكار', 'يومي', 'quran'],
    ['mind', 'كورس أونلاين', 'أسبوعي · ساعتين', 'book'],
    ['mind', 'مراجعة ما تعلمته', 'كل خميس', 'book'],
    ['money', 'توفير يومي', 'مبلغ صغير كل يوم', 'flag'],
    ['money', 'متابعة المصروف', 'يومي · تسجيل كل مصروف', 'flag'],
    ['money', 'يوم بدون مصروف زائد', 'يومي', 'flag'],
    ['money', 'سداد دين', 'شهري', 'flag'],
    ['money', 'ادخار شهري', 'أول كل شهر', 'flag'],
    ['people', 'اتصال بالأهل', 'يومي · ١٠ دقائق', 'flag'],
    ['people', 'صلة الرحم', 'أسبوعي', 'flag'],
    ['people', 'زيارة صديق', 'كل أسبوعين', 'flag'],
    ['people', 'مساعدة محتاج', 'أسبوعي', 'flag'],
    ['people', 'وقت مع الأسرة', 'يومي · بدون موبايل', 'moon'],
    ['self', 'تأمل ١٠ دقائق', 'يومي · بعد الفجر', 'sun'],
    ['self', 'كتابة يوميات', 'قبل النوم', 'quran'],
    ['self', 'تخطيط اليوم', 'صباحًا', 'quran'],
    ['self', 'مراجعة أسبوعية', 'كل جمعة', 'book'],
    ['self', 'شكر ٣ نعم', 'قبل النوم', 'moon'],
    ['daily', 'ترتيب السرير', 'صباحًا', 'sun'],
    ['daily', 'تنظيف الغرفة', 'يومي · ١٠ دقائق', 'sun'],
    ['daily', 'بدون موبايل قبل النوم', 'آخر ساعة', 'moon']
  ];

  try { setTimeout(normalizeHabits, 400); } catch (e) {}

  var libFilter = 'all';
  var libSel = {};

  function hasHabit(name) {
    var hs = S().habits || [];
    for (var i = 0; i < hs.length; i++) if (String(hs[i].t || '') === name) return true;
    return false;
  }

  function libHTML() {
    var counts = {};
    LIB.forEach(function (h) { counts[h[0]] = (counts[h[0]] || 0) + 1; });
    var h = '<div class="hs-hd"><button class="hs-x" data-act="hsClose" data-arg="[]" aria-label="رجوع">›</button>' +
      '<div><div class="hs-sub">' + an(LIB.length) + ' عادة</div><h1>عادات جاهزة</h1></div></div>' +
      '<div class="hs-note">اختار اللي يناسبك — تقدر تضيف أو تشيل في أي وقت.</div>';
    h += '<div class="hs-chips"><button class="' + (libFilter === 'all' ? 'on' : '') + '" data-act="hsLibFilter" data-arg="' + A.esc(JSON.stringify(['all'])) + '">الكل</button>' +
      CATS.map(function (c) {
        return '<button class="' + (libFilter === c[0] ? 'on' : '') + '" data-act="hsLibFilter" data-arg="' + A.esc(JSON.stringify([c[0]])) + '">' + c[1] + '</button>';
      }).join('') + '</div>';
    CATS.forEach(function (c) {
      if (libFilter !== 'all' && libFilter !== c[0]) return;
      var rows = LIB.filter(function (x) { return x[0] === c[0]; });
      h += '<div class="hl-sec"><span>' + c[1] + '</span><i>' + an(rows.length) + ' عادات</i></div><div class="hl-card">';
      rows.forEach(function (x, i) {
        var name = x[1], on = !!libSel[name] || hasHabit(name);
        h += '<div class="hl-row"><span class="hl-ic">' + ICONS[x[3]] + '</span>' +
          '<span class="hl-tx"><b>' + esc(name) + '</b><small>' + esc(x[2]) + '</small></span>' +
          '<button class="hs-chk' + (on ? ' on' : '') + '" data-act="hsLibPick" data-arg="' + A.esc(JSON.stringify([name])) + '">' + (on ? '✓' : '') + '</button></div>';
      });
      h += '</div>';
    });
    var n = Object.keys(libSel).filter(function (k) { return libSel[k]; }).length;
    h += '<div class="hs-foot"><button class="hs-add" data-act="hsLibAdd" data-arg="[]">أضف ' + an(n) + ' عادات</button></div>';
    return h;
  }

  App.action('hsLibFilter', function (arg) { libFilter = String(A.arg1(arg)); renderLib(); });
  App.action('hsLibPick', function (arg) {
    var k = String(A.arg1(arg));
    libSel[k] = !libSel[k];
    renderLib();
  });
  App.action('hsLibAdd', function () {
    var st = S(), added = 0;
    LIB.forEach(function (x) {
      if (!libSel[x[1]]) return;
      if (hasHabit(x[1])) return;
      var idx = CATS.map(function (c) { return c[0]; }).indexOf(x[0]);
      st.habits = st.habits || [];
      st.habits.push({ id: 'h' + Date.now().toString(36) + added, t: x[1], desc: x[2], cat: x[0], icon: x[3], created: A.today(), days: {} });
      added++;
    });
    libSel = {};
    A.save(); App.render();
    if (added) { try { A.toast('اتضاف ' + an(added) + ' عادات'); } catch (e) {} }
    closeOverlay();
  });

  /* ---------- إعدادات العادة الكاملة ---------- */
  var editIdx = -1;
  var draft = null;

  /* نفس تخمين الليستة: القسم من الاسم، والأيقونة الافتراضية من القسم */
  function guessCat(h) {
    if (A._habitCatOf) return A._habitCatOf(h);
    if (h && h.cat && CAT_NAME[h.cat]) return h.cat;
    return 'daily';
  }
  function iconKeyFor(c) {
    /* الأولوية لماب الليستة نفسها عشان مفيش مصدرين للحقيقة */
    if (A._habitIconOf) {
      try {
        var svg = A._habitIconOf({ t: '', cat: c });
        for (var k = 0; k < IC_KEYS.length; k++) if (ICONS[IC_KEYS[k]] === svg) return IC_KEYS[k];
      } catch (e) {}
    }
    if (c === 'deen') return 'quran';
    if (c === 'health') return 'drop';
    if (c === 'sport') return 'sun';
    if (c === 'mind' || c === 'study') return 'book';
    if (c === 'money' || c === 'people') return 'flag';
    return 'moon';
  }
  /* تطبيع البيانات مرة واحدة: أي عادة قديمة ناقصة cat/icon تتكتب بقيمها المخمّنة وتتخزن */
  function normalizeHabits() {
    var hs = S().habits || [], changed = 0;
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      if (!h || typeof h !== 'object') continue;
      if (!h.cat || !CAT_NAME[h.cat]) { h.cat = guessCat(h); changed++; }
      if (!h.icon || !ICONS[h.icon]) { h.icon = iconKeyFor(h.cat); changed++; }
    }
    if (changed) { try { A.save(); } catch (e) {} }
    return changed;
  }

  function openEditor(i) {
    normalizeHabits();
    var h = (S().habits || [])[i];
    if (!h) return;
    editIdx = i;
    draft = {
      t: h.t || '', desc: h.desc || '', cat: guessCat(h), icon: (h.icon && ICONS[h.icon]) ? h.icon : iconKeyFor(guessCat(h)),
      color: h.color || '', rep: h.rep || (h.week && h.week.length && h.week.length < 7 ? 'days' : 'daily'),
      week: (h.week || []).slice(), times: (h.times || (h.time ? [h.time] : [])).slice(),
      goalDays: h.goalDays || 0, goalId: h.goalId || '', voice: !!h.voice,
      rest: (h.rest || []).slice(), paused: !!h.paused, note: h.note || ''
    };
    renderEditor();
  }

  function last7(h) {
    var out = '';
    for (var i = 6; i >= 0; i--) {
      var d = A.addDays(new Date(), -i), k = A.ymd(d);
      var on = !!(h.days && h.days[k]);
      out += '<div class="hs-d"><i class="' + (on ? 'on' : '') + '">' + (on ? '✓' : '') + '</i><span>' + DAYS[d.getDay()].slice(0, 3) + '</span></div>';
    }
    return out;
  }

  function renderEditor() {
    var h = (S().habits || [])[editIdx];
    if (!h) { closeOverlay(); return; }
    var d = draft;
    var html = '<div class="hs-hd"><button class="hs-x" data-act="hsClose" data-arg="[]" aria-label="رجوع">›</button>' +
      '<div><div class="hs-sub">' + (CAT_NAME[d.cat] || '') + '</div><h1>' + esc(h.t) + '</h1></div></div>' +
      '<div class="hs-ic-big">' + (ICONS[d.icon] || ICONS.sun) + '</div>' +
      '<div class="hs-name">' + esc(h.t) + '</div>' +
      (d.desc ? '<div class="hs-desc">' + esc(d.desc) + '</div>' : '') +

      '<div class="hs-lbl">التكرار</div>' +
      '<div class="hs-seg">' + [['daily', 'يومي'], ['days', 'أيام محددة'], ['weekly', 'كل أسبوع'], ['monthly', 'كل شهر']].map(function (r) {
        return '<button class="' + (d.rep === r[0] ? 'on' : '') + '" data-act="hsRep" data-arg="' + A.esc(JSON.stringify([r[0]])) + '">' + r[1] + '</button>';
      }).join('') + '</div>' +
      (d.rep === 'days' ? '<div class="hs-days">' + DAYS.map(function (n, i) {
        return '<button class="' + (d.week.indexOf(i) >= 0 ? 'on' : '') + '" data-act="hsDay" data-arg="' + A.esc(JSON.stringify([i])) + '">' + n + '</button>';
      }).join('') + '</div>' : '') +

      '<div class="hs-lbl">التذكير في</div>' +
      '<div class="hs-times">' + d.times.map(function (t, i) {
        return '<button class="hs-time" data-act="hsTimeDel" data-arg="' + A.esc(JSON.stringify([i])) + '">' + esc(A.fmtClock ? (A.fmtClock(t) || t) : t) + ' ×</button>';
      }).join('') +
      '<button class="hs-time add" data-act="hsTimeAdd" data-arg="[]">+ وقت</button></div>' +

      '<div class="hs-lbl">مدة الهدف</div>' +
      '<div class="hs-dur"><button data-act="hsDur" data-arg="[-5]">−</button><b>' + an(d.goalDays || 30) + ' يوم</b><button data-act="hsDur" data-arg="[5]">+</button></div>' +

      '<div class="hs-lbl">ربط بهدف</div>' +
      '<div class="hs-goal">' + (d.goalId ? esc((((S().goals || []).filter(function (g) { return g.id === d.goalId; })[0] || {}).title) || 'هدف') : 'مش مربوط') +
        '<button data-act="hsGoalPick" data-arg="[]">تغيير</button></div>' +

      '<div class="hs-lbl">خيارات متقدمة</div>' +
      '<div class="hs-row"><span>تذكير صوتي<small>بيشتغل والتطبيق مقفول</small></span>' +
        '<button class="hs-sw' + (d.voice ? ' on' : '') + '" data-act="hsVoice" data-arg="[]"></button></div>' +
      '<div class="hs-lbl2">أيام الراحة</div>' +
      '<div class="hs-days">' + DAYS.map(function (n, i) {
        return '<button class="' + (d.rest.indexOf(i) >= 0 ? 'on rest' : '') + '" data-act="hsRest" data-arg="' + A.esc(JSON.stringify([i])) + '">' + n + '</button>';
      }).join('') + '</div>' +
      '<div class="hs-row"><span>إيقاف مؤقت<small>السلسلة بتتحفظ</small></span>' +
        '<button class="hs-sw' + (d.paused ? ' on' : '') + '" data-act="hsPause" data-arg="[]"></button></div>' +
      '<div class="hs-lbl2">التصنيف</div>' +
      '<div class="hs-chips">' + CATS.map(function (c) {
        return '<button class="' + (d.cat === c[0] ? 'on' : '') + '" data-act="hsCat" data-arg="' + A.esc(JSON.stringify([c[0]])) + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="hs-lbl2">اللون والأيقونة</div>' +
      '<div class="hs-colors">' + COLORS.map(function (c) {
        return '<button class="' + (d.color === c ? 'on' : '') + '" style="background:' + c + '" data-act="hsColor" data-arg="' + A.esc(JSON.stringify([c])) + '"></button>';
      }).join('') + '</div>' +
      '<div class="hs-icons">' + IC_KEYS.map(function (k) {
        return '<button class="' + (d.icon === k ? 'on' : '') + '" data-act="hsIcon" data-arg="' + A.esc(JSON.stringify([k])) + '">' + ICONS[k] + '</button>';
      }).join('') + '</div>' +
      '<div class="hs-lbl2">ملاحظة</div>' +
      '<input class="hs-inp" id="hs-note" value="' + esc(d.note) + '" placeholder="اكتب حاجة تفكّرك ليه بدأت..." oninput="App.hsNote(this.value)">' +

      '<div class="hs-lbl2">آخر ٧ أيام</div>' +
      '<div class="hs-last7">' + last7(h) + '</div>' +
      '<div class="hs-foot"><button class="hs-add" data-act="hsSave" data-arg="[]">حفظ التعديلات</button></div>';

    var ov = document.getElementById('hs-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'hs-overlay';
      ov.className = 'hs-overlay';
      document.body.appendChild(ov);
    }
    ov.innerHTML = '<div class="hs-screen">' + html + '</div>';
    ov.classList.add('on');
  }

  function renderLib() {
    var ov = document.getElementById('hs-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'hs-overlay';
      ov.className = 'hs-overlay';
      document.body.appendChild(ov);
    }
    ov.innerHTML = '<div class="hs-screen">' + libHTML() + '</div>';
    ov.classList.add('on');
  }
  function closeOverlay() {
    var ov = document.getElementById('hs-overlay');
    if (ov) { ov.classList.remove('on'); ov.innerHTML = ''; }
  }

  App.hsNote = function (v) { if (draft) draft.note = v; };
  App.action('hsClose', function () { closeOverlay(); });
  App.action('hsRep', function (arg) { draft.rep = String(A.arg1(arg)); renderEditor(); });
  App.action('hsDay', function (arg) {
    var i = +A.arg1(arg), p = draft.week.indexOf(i);
    if (p >= 0) draft.week.splice(p, 1); else draft.week.push(i);
    renderEditor();
  });
  App.action('hsRest', function (arg) {
    var i = +A.arg1(arg), p = draft.rest.indexOf(i);
    if (p >= 0) draft.rest.splice(p, 1); else draft.rest.push(i);
    renderEditor();
  });
  App.action('hsTimeAdd', function () {
    var now = new Date();
    var t = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    draft.times.push(t);
    renderEditor();
    try { A.toast('اتضاف وقت ' + t + ' — عدّله من الحفظ'); } catch (e) {}
  });
  App.action('hsTimeDel', function (arg) { draft.times.splice(+A.arg1(arg), 1); renderEditor(); });
  App.action('hsDur', function (arg) {
    var d = (draft.goalDays || 30) + (parseInt(A.arg1(arg), 10) || 0);
    draft.goalDays = Math.max(7, Math.min(365, d));
    renderEditor();
  });
  App.action('hsGoalPick', function () {
    var gs = S().goals || [];
    if (!gs.length) { try { A.toast('مفيش أهداف بعد'); } catch (e) {} return; }
    var i = 0;
    for (var k = 0; k < gs.length; k++) if (gs[k].id === draft.goalId) i = (k + 1) % gs.length;
    draft.goalId = gs[i].id;
    renderEditor();
  });
  App.action('hsVoice', function () { draft.voice = !draft.voice; renderEditor(); });
  App.action('hsPause', function () { draft.paused = !draft.paused; renderEditor(); });
  App.action('hsCat', function (arg) { draft.cat = String(A.arg1(arg)); renderEditor(); });
  App.action('hsColor', function (arg) { draft.color = String(A.arg1(arg)); renderEditor(); });
  App.action('hsIcon', function (arg) { draft.icon = String(A.arg1(arg)); renderEditor(); });
  App.action('hsSave', function () {
    var h = (S().habits || [])[editIdx];
    if (!h) { closeOverlay(); return; }
    /* الحفظ من غير أي تغيير مايضيفش ولا يغيّر قيمة */
    if (h.desc || draft.desc) h.desc = draft.desc;
    h.cat = draft.cat; h.icon = draft.icon;
    if (h.color || draft.color) h.color = draft.color;
    if (h.rep || draft.rep !== 'daily') h.rep = draft.rep;
    if (h.week || draft.rep === 'days') h.week = draft.rep === 'days' ? draft.week.slice() : [];
    if (h.times || h.time || draft.times.length) { h.times = draft.times.slice(); h.time = draft.times[0] || ''; }
    if (h.goalDays || draft.goalDays) h.goalDays = draft.goalDays || 0;
    if (h.goalId || draft.goalId) h.goalId = draft.goalId || '';
    if (h.voice || draft.voice) h.voice = !!draft.voice;
    if (h.rest || draft.rest.length) h.rest = draft.rest.slice();
    if (h.paused || draft.paused) h.paused = !!draft.paused;
    if (h.note || draft.note) h.note = draft.note || '';
    A.save(); App.render(); closeOverlay();
    try { A.toast('اتحفظت إعدادات العادة'); } catch (e) {}
  });

  /* فتح المحرر من صف العادة، وفتح المكتبة من زر «عادات جاهزة» */
  App.action('hsOpen', function (arg) { openEditor(+A.arg1(arg)); });
  App.action('hsLib', function () { libSel = {}; renderLib(); });

  /* ---------- فلتر فئات الأهداف ---------- */
  var gCat = 'all';
  var GCATS = [['all', 'الكل'], ['work', 'عمل'], ['personal', 'شخصي'], ['health', 'صحي']];
  function goalCat(g) {
    if (g.cat && g.cat !== 'all') return g.cat;
    var t = String(g.title || '');
    if (/عمل|إصدار|شغل|مشروع|رفيق|فيديو|قناة/.test(t)) return 'work';
    if (/صحة|رياضة|وزن|نوم|مشي|جيم/.test(t)) return 'health';
    return 'personal';
  }
  App.action('gCat', function (arg) { gCat = String(A.arg1(arg)); App.render(); });

  var goalsBase = App.screens.goals;
  App.screens.goals = function () {
    goalsBase();
    var el = document.getElementById('s-goals');
    if (!el) return;
    var seg = el.querySelector('.rd-seg');
    if (!seg) return;
    var chips = document.createElement('div');
    chips.className = 'hs-chips';
    chips.style.padding = '10px 18px 0';
    chips.innerHTML = GCATS.map(function (c) {
      return '<button class="' + (gCat === c[0] ? 'on' : '') + '" data-act="gCat" data-arg="' + A.esc(JSON.stringify([c[0]])) + '">' + c[1] + '</button>';
    }).join('');
    seg.parentNode.insertBefore(chips, seg.nextSibling);
    if (gCat !== 'all') {
      var gs = S().goals || [];
      var cards = el.querySelectorAll('.rd-goal[data-act="rdGoalTap"]');
      for (var i = 0; i < cards.length; i++) {
        var arg = cards[i].getAttribute('data-arg') || '';
        var m = arg.match(/"([^"]+)"/);
        var id = m ? m[1] : '';
        var g = null;
        for (var k = 0; k < gs.length; k++) if (gs[k].id === id) g = gs[k];
        if (g && goalCat(g) !== gCat) cards[i].style.display = 'none';
      }
      /* كارت «هدف السنة» و«هدف الشهر» بيتخبوا كمان لو مش من نفس الفئة */
      var best = el.querySelector('.rd-best');
      if (best) {
        var yearly = null;
        for (var y = 0; y < gs.length; y++) {
          var ty = gs[y].type || gs[y].kind || '';
          if (ty === 'life' || ty === 'yearly') { yearly = gs[y]; break; }
        }
        if (yearly && goalCat(yearly) !== gCat) best.style.display = 'none';
      }
    }
  };

  /* ---------- زر «عادات جاهزة» في شاشة العادات ---------- */
  var habitsBase = App.screens.habits;
  App.screens.habits = function () {
    normalizeHabits();
    habitsBase();
    var el = document.getElementById('s-habits');
    if (!el) return;
    var bar = el.querySelector('.hl-bar');
    if (!bar) return;
    var b = document.createElement('button');
    b.className = 'hl-sort';
    b.setAttribute('data-act', 'hsLib');
    b.setAttribute('data-arg', '[]');
    b.style.marginInlineStart = '0';
    b.textContent = 'عادات جاهزة';
    bar.appendChild(b);
    /* الصفوف تفتح المحرر الكامل */
    var rows = el.querySelectorAll('.hl-row');
    for (var i = 0; i < rows.length; i++) rows[i].setAttribute('data-act', 'hsOpen');
  };
})();
