/* Khaled Yousry — خطط حفظ القرآن: شاشة الخطط (سنة / سنتين / ٣ سنين)، اختيار الخطة،
   عرض المراحل، متابعة الإنجاز اليومي، وربطها بورد القرآن في قسم القرآن.
   ملاحظة مهمة: جدول كل خطة (المراحل والمقادير) بيتحط هنا لما يوصل النص الرسمي،
   مفيش أي أرقام أو توزيع مكتوب من غير مصدر. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens) return;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t ? A.t(x) : x; }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  /* ---------- الخطط ----------
     stages: كل مرحلة { name, from, to, unit, amount, days }
     لحد ما الجدول الرسمي يوصل، stages فاضية والشاشة بتقول كده بصراحة. */
  var PLANS = [
    { id: 'y1', name: 'خطة سنة', dur: 'سنة واحدة', stages: [] },
    { id: 'y2', name: 'خطة سنتين', dur: 'سنتان', stages: [] },
    { id: 'y3', name: 'خطة ٣ سنين', dur: 'ثلاث سنوات', stages: [] }
  ];

  function planById(id) {
    for (var i = 0; i < PLANS.length; i++) if (PLANS[i].id === id) return PLANS[i];
    return null;
  }

  /* ---------- الحالة ---------- */
  function H() {
    var s = S();
    if (!s.hifz || typeof s.hifz !== 'object') s.hifz = { planId: '', startedAt: '', log: {}, stagesDone: {} };
    var h = s.hifz;
    if (!h.log || typeof h.log !== 'object') h.log = {};
    if (!h.stagesDone || typeof h.stagesDone !== 'object') h.stagesDone = {};
    return h;
  }

  function dayKey(d) { return A.ymd(d || new Date()); }

  function doneDays() {
    var log = H().log, n = 0;
    for (var k in log) if (log[k] && log[k].done) n++;
    return n;
  }

  function streak() {
    var log = H().log, n = 0, d = new Date();
    /* لو النهاردة لسه مش متعلّم، السلسلة بتتحسب من إمبارح */
    if (!(log[dayKey(d)] && log[dayKey(d)].done)) d = A.addDays(d, -1);
    while (log[dayKey(d)] && log[dayKey(d)].done) { n++; d = A.addDays(d, -1); }
    return n;
  }

  function stagesDone(plan) {
    var sd = H().stagesDone, n = 0;
    for (var i = 0; i < plan.stages.length; i++) if (sd[plan.id + ':' + i]) n++;
    return n;
  }

  /* ---------- الأحداث ---------- */
  App.action('hifzPick', function (arg) {
    var id = String(A.arg1(arg) || '');
    var p = planById(id);
    if (!p) return;
    var h = H();
    h.planId = id;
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

  App.action('hifzToday', function () {
    var h = H(), k = dayKey();
    var cur = h.log[k] || { done: false };
    cur.done = !cur.done;
    if (cur.done) cur.at = Date.now();
    h.log[k] = cur;
    if (!h.startedAt) h.startedAt = k;
    A.save(); App.render();
    try { A.toast(cur.done ? 'تسجّل إنجاز النهاردة' : 'اتشال إنجاز النهاردة'); } catch (e) {}
  });

  App.action('hifzStage', function (arg) {
    var i = +A.arg1(arg), h = H();
    if (!h.planId) return;
    var k = h.planId + ':' + i;
    if (h.stagesDone[k]) delete h.stagesDone[k]; else h.stagesDone[k] = 1;
    A.save(); App.render();
  });

  App.action('hifzReset', function () {
    if (!confirm('تصفّر تقدم الخطة؟ ده بيمسح الأيام اللي علّمتها والمراحل اللي خلصتها.')) return;
    var h = H();
    h.log = {}; h.stagesDone = {}; h.startedAt = '';
    A.save(); App.render();
    try { A.toast('اتصفّر تقدم الخطة'); } catch (e) {}
  });

  /* ---------- الشاشة ---------- */
  App.screens.hifz = function () {
    var el = document.getElementById('s-hifz');
    if (!el) return;
    var h = H();
    var sel = planById(h.planId);
    var st = sel ? stagesDone(sel) : 0;
    var today = dayKey();
    var todayDone = !!(h.log[today] && h.log[today].done);
    var days = doneDays();

    var out = '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">حفظ القرآن</div><h1>خطط الحفظ</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;quran&quot;]" aria-label="رجوع">' + A.IC.chev + '</button>' +
      '<div class="rd-ic">' + A.IC.book + '</div></div>';

    /* اختيار الخطة */
    out += '<div class="card"><div class="card-h"><h3>اختار خطتك</h3>' +
      (sel ? '<span class="pill p-low">' + esc(sel.name) + '</span>' : '') + '</div>';
    for (var i = 0; i < PLANS.length; i++) {
      var p = PLANS[i];
      var on = h.planId === p.id;
      var running = on && !!h.startedAt;
      out += '<button class="hz-plan' + (on ? ' on' : '') + '" data-act="hifzPick" data-arg="' + A.esc(JSON.stringify([p.id])) + '">' +
        '<span class="hz-plan-tx"><b>' + esc(p.name) + '</b><small>' + esc(p.dur) +
        (p.stages.length ? ' · ' + an(p.stages.length) + ' مراحل' : ' · الجدول بيتجهز') + '</small></span>' +
        '<span class="hz-plan-ck">' + (running ? 'شغالة' : (on ? 'مختارة' : '')) + '</span></button>';
    }
    out += '</div>';

    /* المراحل */
    if (sel) {
      out += '<div class="card"><div class="card-h"><h3>مراحل ' + esc(sel.name) + '</h3>' +
        (sel.stages.length ? '<span class="pill p-mid">' + an(st) + ' / ' + an(sel.stages.length) + '</span>' : '') + '</div>';
      if (!sel.stages.length) {
        out += '<div class="hz-empty">الجدول التفصيلي للخطة دي لسه موصلش — بيتجهز من المصدر. ' +
          'أول ما يوصل، المراحل والمقدار اليومي هيظهروا هنا وتقدر تعلّم كل مرحلة خلصتها.</div>';
      } else {
        for (var j = 0; j < sel.stages.length; j++) {
          var sg = sel.stages[j], k = sel.id + ':' + j, d = !!h.stagesDone[k];
          out += '<button class="hz-stage' + (d ? ' done' : '') + '" data-act="hifzStage" data-arg="' + A.esc(JSON.stringify([j])) + '">' +
            '<span class="hz-stage-n">' + (d ? '✓' : an(j + 1)) + '</span>' +
            '<span class="hz-stage-tx"><b>' + esc(sg.name || ('المرحلة ' + an(j + 1))) + '</b>' +
            '<small>' + esc((sg.from || '') + (sg.to ? ' → ' + sg.to : '')) +
            (sg.amount ? ' · ' + an(sg.amount) + ' ' + esc(sg.unit || '') + ' يوميًا' : '') +
            (sg.days ? ' · ' + an(sg.days) + ' يوم' : '') + '</small></span></button>';
        }
      }
      if (!h.startedAt) {
        out += '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="hifzStart" data-arg="[]">ابدأ الخطة</button>';
      }
      out += '</div>';
    }

    /* متابعة اليوم */
    out += '<div class="card"><div class="card-h"><h3>متابعة اليوم</h3>' +
      '<span class="pill ' + (todayDone ? 'p-low' : 'p-mid') + '">' + (todayDone ? 'خلصت النهاردة' : 'لسه') + '</span></div>' +
      '<button class="hz-today' + (todayDone ? ' on' : '') + '" data-act="hifzToday" data-arg="[]">' +
      '<span class="hz-today-ck">' + (todayDone ? '✓' : '') + '</span>' +
      '<span>' + (todayDone ? 'إنجاز النهاردة متسجّل — دوس للإلغاء' : 'علّم إنجاز النهاردة') + '</span></button>' +
      '<div class="hz-strip">';
    for (var w = 6; w >= 0; w--) {
      var dd = A.addDays(new Date(), -w), kk = dayKey(dd), got = h.log[kk] && h.log[kk].done;
      out += '<span class="hz-dot' + (got ? ' on' : '') + (kk === today ? ' today' : '') + '">' +
        ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'][dd.getDay()].slice(0, 3) + '</span>';
    }
    out += '</div>' +
      '<div class="srow"><span>أيام الإنجاز</span><b>' + an(days) + ' يوم</b></div>' +
      '<div class="srow"><span>أطول سلسلة حاليًا</span><b>' + an(streak()) + ' يوم</b></div>' +
      '</div>';

    /* الربط بالورد */
    var wd = S().wird || {};
    out += '<div class="card"><div class="card-h"><h3>ورد القرآن</h3>' +
      (wd.amount ? '<span class="pill p-low">' + an(wd.pages || 0) + ' / ' + an(wd.amount) + '</span>' : '') + '</div>' +
      '<div class="hz-empty" style="margin-bottom:10px">حفظك مربوط بوردك اليومي — الورد في قسم القرآن، والتقدم هنا بيتابع إنجاز الحفظ لوحده.</div>' +
      '<button class="btn-teal" style="width:100%" data-act="go" data-arg="[&quot;quran&quot;]">افتح ورد القرآن</button>' +
      '</div>';

    out += '<div style="display:flex;justify-content:center;margin:6px 0 18px">' +
      '<button class="hz-reset" data-act="hifzReset" data-arg="[]">تصفير تقدم الخطة</button></div>';

    el.innerHTML = out;
  };

  /* ---------- مدخل من قسم القرآن ---------- */
  var baseQuran = App.screens.quran;
  if (baseQuran) {
    App.screens.quran = function () {
      baseQuran.apply(this, arguments);
      var el = document.getElementById('s-quran');
      if (!el || el.querySelector('.hz-entry')) return;
      var h = H();
      var sel = planById(h.planId);
      var card = document.createElement('div');
      card.className = 'card hz-entry';
      card.innerHTML = '<div class="card-h"><h3>خطط حفظ القرآن</h3>' +
        (sel ? '<span class="pill p-low">' + esc(sel.name) + '</span>' : '<span class="pill p-mid">٣ خطط</span>') + '</div>' +
        '<div class="muted" style="font-size:13px;line-height:1.9">خطة سنة، خطة سنتين، وخطة ٣ سنين — اختار خطتك وتابع مراحلك ويومك أول بأول.</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;hifz&quot;]">افتح خطط الحفظ</button>';
      el.appendChild(card);
    };
  }
})();
