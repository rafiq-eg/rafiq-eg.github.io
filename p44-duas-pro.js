/* Khaled Yousry — الأدعية: تصنيف بالموقف، مجموعات شخصية، وجلسة قابلة للاستكمال.
   النصوص كلها من المستخدم نفسه — مفيش نص مأثور بنسب مصدر من هنا. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var DEF_SITS = ['سفر', 'كرب', 'طلب علم', 'استخارة', 'مرض', 'أخرى'];
  /* أقسام أدعيتي: المستخدم بيضيف ويمسح ويرتّب — بتتحفظ في state.duaSits */
  function sits() {
    var s = S();
    if (!Array.isArray(s.duaSits) || !s.duaSits.length) { s.duaSits = DEF_SITS.slice(); A.save(); }
    return s.duaSits;
  }

  function list() {
    var s = S();
    if (!Array.isArray(s.duas)) s.duas = [];
    for (var i = 0; i < s.duas.length; i++) if (!Array.isArray(s.duas[i].tags)) s.duas[i].tags = [];
    return s.duas;
  }
  function groups() {
    var s = S();
    if (!Array.isArray(s.duaGroups)) s.duaGroups = [];
    return s.duaGroups;
  }
  function sess() {
    var s = S();
    if (!s.duaSession || typeof s.duaSession !== 'object') s.duaSession = { on: false, ids: [], done: {} };
    if (!Array.isArray(s.duaSession.ids)) s.duaSession.ids = [];
    if (!s.duaSession.done || typeof s.duaSession.done !== 'object') s.duaSession.done = {};
    return s.duaSession;
  }
  function byId(id) {
    var l = list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function sessCount() {
    var x = sess(), n = 0;
    for (var i = 0; i < x.ids.length; i++) if (x.done[x.ids[i]]) n++;
    return { done: n, total: x.ids.length };
  }

  var filter = A.uiGet('duas.filter', 'الكل');
  var editId = '';   /* لو بنعدّل دعاء محفوظ بدل ما نضيف جديد */

  /* ---------- الشاشة ---------- */
  App.screens.duas = function () {
    var d = list();
    var shown = d.filter(function (x) { return filter === 'الكل' || (x.tags || []).indexOf(filter) >= 0; });
    var sc = sessCount();
    var h = '<div class="hdr"><div><div class="sub">' + TF('{n} دعاء محفوظ', { n: A.arNum(d.length) }) + '</div><h1>' + T('أدعيتي') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>';

    /* شرائح المواقف */
    h += '<div class="chips" style="flex-wrap:wrap">' +
      ['الكل'].concat(sits()).map(function (x) {
        return '<button class="chip' + (filter === x ? ' on' : '') + '" data-act="duaFilter" data-arg="' + App._.esc(JSON.stringify([x])) + '">' + T(x) + '</button>';
      }).join('') + '</div>';

    h += '<div style="display:flex;justify-content:flex-end;margin:-4px 0 8px"><button class="pill p-low" data-act="duaSitsManage">' + T('إدارة الأقسام') + '</button></div>';

    /* الجلسة */
    if (sess().on && sc.total) {
      h += '<div class="card" style="background:var(--teal-tint)"><div class="card-h" style="margin-bottom:4px">' +
        '<h3 style="font-size:15px">' + T('جلسة الأدعية') + '</h3>' +
        '<span class="pill p-mid">' + A.arNum(sc.done) + '/' + A.arNum(sc.total) + '</span></div>' +
        '<div class="bar"><i style="width:' + (sc.total ? (sc.done / sc.total * 100).toFixed(0) : 0) + '%"></i></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
          '<button class="btn-teal" style="flex:1.4" data-act="duaSessionOpen">' + TF('كمّل الجلسة ({a}/{b})', { a: A.arNum(sc.done), b: A.arNum(sc.total) }) + '</button>' +
          '<button class="btn-line" style="flex:1" data-act="duaSessionEnd">' + T('إنهاء') + '</button>' +
        '</div></div>';
    }

    /* المجموعات */
    var g = groups();
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('مجموعاتي') + '</h3>' +
      '<button class="pill p-low" data-act="duaGroupNew">' + T('+ مجموعة') + '</button></div>';
    if (!g.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اعمل مجموعة (مثال: أدعية السفر) وضيف فيها أدعيتك.') + '</div>';
    } else {
      for (var i = 0; i < g.length; i++) {
        h += '<div class="srow" style="gap:8px"><span style="flex:1;cursor:pointer;font-weight:700;font-size:13.5px" data-act="duaGroupOpen" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' +
          esc(g[i].name) + ' <span class="muted" style="font-weight:600;font-size:11.5px">· ' + A.arNum((g[i].ids || []).length) + '</span></span>' +
          '<button class="btn-line mini" data-act="duaGroupStart" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' + T('جلسة') + '</button>' +
          '<button class="btn-line mini" data-act="duaGroupDel" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' + T('حذف') + '</button></div>';
      }
    }
    h += '</div>';

    /* القائمة */
    var body = '';
    for (var k = 0; k < shown.length; k++) {
      var x = shown[k];
      var badges = (x.tags || []).map(function (tg) { return '<span class="pill p-tag" style="font-size:10.5px">' + esc(T(tg)) + '</span>'; }).join(' ');
      body += '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' +
        '<div class="card-h" style="margin-bottom:3px;align-items:flex-start"><h3 style="font-size:15.5px">' + esc(x.t) + '</h3>' +
        '<span class="pill p-low">' + esc(x.date || '') + '</span></div>' +
        (badges ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px">' + badges + '</div>' : '') +
        '<div class="muted" style="font-size:13px;line-height:1.8">' +
        esc(String(x.body || '').slice(0, 90)) + (String(x.body || '').length > 90 ? '…' : '') + '</div>' +
        (x.src ? '<div class="muted" style="font-size:11px;margin-top:4px">' + esc(x.src) + '</div>' : '') + '</div>';
    }
    if (!body) body = '<div class="card"><div class="empty">' + (filter === 'الكل' ? T('مفيش أدعية محفوظة بعد.') : T('مفيش أدعية بالموقف ده.')) + '</div></div>';

    h += '<button class="btn-teal" style="width:100%;margin:4px 0 10px" data-act="duaAddMenu">' + T('إضافة دعاء') + '</button>' + body + '<div style="height:14px"></div>';
    document.getElementById('s-duas').innerHTML = h;
  };

  /* ---------- الأفعال ---------- */
  App.action('duaFilter', function (arg) {
    filter = A.uiSet('duas.filter', String(App._.arg1(arg) || 'الكل'));
    A.render();
  });

  function duaForm(id) {
    var x = id ? byId(id) : null;
    editId = id || '';
    window.__duaTags = x ? (x.tags || []).slice() : [];
    var chips = sits().map(function (tg) {
      var on = (window.__duaTags || []).indexOf(tg) >= 0;
      return '<button class="chip' + (on ? ' on' : '') + '" data-sit="' + tg + '" data-act="duaTag" data-arg="' + App._.esc(JSON.stringify([tg])) + '">' + T(tg) + '</button>';
    }).join('');
    A.openSheet('<h3>' + T(x ? 'تعديل الدعاء' : 'دعاء جديد') + '</h3>' +
      '<input type="text" id="dqt" value="' + esc(x ? x.t : '') + '" placeholder="' + T('عنوان الدعاء…') + '">' +
      '<textarea id="dqb" rows="5" placeholder="' + T('اكتب الدعاء…') + '" style="width:100%;margin-top:10px;font-family:inherit;font-size:14px;line-height:1.9;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)">' + esc(x ? x.body : '') + '</textarea>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الموقف (تقدر تختار أكتر من واحد)') + '</label>' +
      '<div class="chips" style="flex-wrap:wrap" id="dqsits">' + chips + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="duaSave">' + T('حفظ') + '</button>');
  }

  App.action('duaNew', function () { duaForm(''); });
  App.action('duaEdit', function (arg) { duaForm(String(App._.arg1(arg) || '')); });

  App.action('duaTag', function (arg) {
    var x = String(App._.arg1(arg) || '');
    var arr = window.__duaTags || [];
    var at = arr.indexOf(x);
    if (at >= 0) arr.splice(at, 1); else arr.push(x);
    window.__duaTags = arr;
    var el = document.querySelector('[data-act="duaTag"][data-sit="' + x + '"]');
    if (el) el.classList.toggle('on', at < 0);
  });

  App.action('duaSave', function () {
    var t = (document.getElementById('dqt').value || '').trim();
    var b = (document.getElementById('dqb').value || '').trim();
    if (!t) { A.toast(T('اكتب عنوان للدعاء')); return; }
    if (!b) { A.toast(T('اكتب نص الدعاء')); return; }
    if (editId) {
      var w = byId(editId);
      if (w) { w.t = t; w.body = b; w.tags = (window.__duaTags || []).slice(); }
      editId = '';
    } else {
      list().push({ id: A.id(), t: t, body: b, date: A.dateLabel(), tags: (window.__duaTags || []).slice() });
    }
    window.__duaTags = [];
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظ الدعاء'));
  });

  App.action('duaOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var x = byId(id);
    if (!x) return;
    var badges = (x.tags || []).map(function (tg) { return '<span class="pill p-tag" style="font-size:10.5px">' + esc(T(tg)) + '</span>'; }).join(' ');
    A.openSheet('<h3>' + esc(x.t) + '</h3>' +
      (badges ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">' + badges + '</div>' : '') +
      '<div style="font-size:15px;line-height:2;white-space:pre-wrap;margin:6px 0 12px">' + esc(x.body) + '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaTags" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('المواقف') + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaAddGroup" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('ضيف لمجموعة') + '</button>' +
      '</div>' +
      (x.src ? '<div class="muted" style="font-size:11.5px;margin-bottom:10px">' + esc(x.src) + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaEdit" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('تعديل') + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaDelete" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('حذف') + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="closeSheet">' + T('تمام') + '</button>' +
      '</div>');
  });

  App.action('duaTags', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var x = byId(id);
    if (!x) return;
    A.openSheet('<h3>' + T('مواقف الدعاء') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + esc(x.t) + '</div>' +
      '<div class="chips" style="flex-wrap:wrap">' +
        sits().map(function (tg) {
          var on = (x.tags || []).indexOf(tg) >= 0;
          return '<button class="chip' + (on ? ' on' : '') + '" data-act="duaTagToggle" data-arg="' + App._.esc(JSON.stringify([id, tg])) + '">' + T(tg) + '</button>';
        }).join('') +
      '</div>' +
      '<button class="go" style="margin-top:12px" data-act="closeSheet">' + T('تمام') + '</button>');
  });
  App.action('duaTagToggle', function (arg) {
    var a = JSON.parse(arg || '[]');
    var x = byId(String(a[0]));
    if (!x) return;
    if (!Array.isArray(x.tags)) x.tags = [];
    var at = x.tags.indexOf(a[1]);
    if (at >= 0) x.tags.splice(at, 1); else x.tags.push(a[1]);
    A.save();
    var el = document.querySelector('[data-act="duaTagToggle"][data-arg*="' + a[1] + '"]');
    if (el) el.classList.toggle('on', at < 0);
  });

  App.action('duaDelete', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var x = byId(id);
    if (!x) return;
    A.openSheet('<h3>حذف «' + esc(x.t) + '»؟</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9;margin-top:6px">الحذف نهائي.</div>' +
      '<button class="go" style="margin-top:12px;background:#C4574A" data-act="duaDeleteNow" data-arg="' + App._.esc(JSON.stringify([id])) + '">أيوه، احذفه</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([id])) + '">رجوع</button>');
  });

  App.action('duaDeleteNow', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.duas = list().filter(function (x) { return x.id !== id; });
    (s.duaGroups || []).forEach(function (g) { g.ids = (g.ids || []).filter(function (k) { return k !== id; }); });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتشال الدعاء'));
  });

  /* ---------- المجموعات ---------- */
  App.action('duaGroupNew', function () {
    A.openSheet('<h3>' + T('مجموعة جديدة') + '</h3>' +
      '<label class="ob-lbl">' + T('اسم المجموعة') + '</label>' +
      '<input class="ob-in" id="dgN" type="text" placeholder="' + T('مثال: أدعية السفر') + '">' +
      '<button class="go" style="margin-top:12px" data-act="duaGroupCreate">' + T('حفظ') + '</button>');
  });
  App.action('duaGroupCreate', function () {
    var n = (document.getElementById('dgN').value || '').trim();
    if (!n) { A.toast(T('اكتب اسم للمجموعة')); return; }
    groups().push({ id: 'dg' + Date.now(), name: n, ids: [] });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتعملت المجموعة'));
  });
  App.action('duaGroupDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.duaGroups = groups().filter(function (g) { return g.id !== id; });
    A.save(); A.render(); A.toast(T('اتشالت المجموعة'));
  });
  App.action('duaGroupOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var rows = '';
    for (var i = 0; i < (g.ids || []).length; i++) {
      var x = byId(g.ids[i]);
      if (!x) continue;
      rows += '<div class="srow" style="gap:8px;align-items:flex-start">' +
        '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' + esc(x.t) + '</span>' +
        '<button class="btn-line mini" data-act="duaGroupRm" data-arg="' + App._.esc(JSON.stringify([g.id, x.id])) + '">' + T('شيل') + '</button></div>';
    }
    if (!rows) rows = '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('المجموعة فاضية. افتح دعاء واضغط «ضيف لمجموعة».') + '</div>';
    A.openSheet('<h3>' + esc(g.name) + '</h3>' + rows +
      '<button class="go" style="margin-top:12px" data-act="duaGroupStart" data-arg="' + App._.esc(JSON.stringify([g.id])) + '">' + T('ابدأ جلسة للمجموعة') + '</button>');
  });
  App.action('duaGroupRm', function (arg) {
    var a = JSON.parse(arg || '[]');
    var g = groups().filter(function (x) { return x.id === a[0]; })[0];
    if (!g) return;
    g.ids = (g.ids || []).filter(function (k) { return k !== a[1]; });
    A.save(); A.closeSheet(); A.render();
  });
  App.action('duaAddGroup', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups();
    if (!g.length) { A.toast(T('اعمل مجموعة الأول')); return; }
    A.openSheet('<h3>' + T('ضيف لمجموعة') + '</h3>' +
      g.map(function (x) {
        var has = (x.ids || []).indexOf(id) >= 0;
        return '<button class="btn-line" style="width:100%;margin-bottom:8px' + (has ? ';opacity:.55' : '') + '" data-act="duaAddToGroup" data-arg="' + App._.esc(JSON.stringify([x.id, id])) + '">' +
          esc(x.name) + (has ? ' · ' + T('موجود') : '') + '</button>';
      }).join(''));
  });
  App.action('duaAddToGroup', function (arg) {
    var a = JSON.parse(arg || '[]');
    var g = groups().filter(function (x) { return x.id === a[0]; })[0];
    if (!g) return;
    if (!Array.isArray(g.ids)) g.ids = [];
    if (g.ids.indexOf(a[1]) < 0) g.ids.push(a[1]);
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتضاف للمجموعة'));
  });

  /* ---------- الجلسة ---------- */
  function sessionShow() {
    var x = sess();
    if (!x.ids.length) { A.toast(T('مفيش أدعية في الجلسة')); return; }
    if (x.i == null || x.i < 0 || x.i >= x.ids.length) x.i = 0;
    var d = byId(x.ids[x.i]);
    if (!d) { x.ids.splice(x.i, 1); A.save(); if (!x.ids.length) { x.on = false; A.save(); A.render(); return; } return sessionShow(); }
    var n = sessCount();
    A.openSheet('<div class="card-h" style="margin-bottom:6px"><h3>' + TF('دعاء {a} من {b}', { a: A.arNum(x.i + 1), b: A.arNum(x.ids.length) }) + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(n.done) + '/' + A.arNum(n.total) + '</span></div>' +
      '<div style="font-weight:800;font-size:15px;margin-bottom:4px">' + esc(d.t) + '</div>' +
      '<div style="font-size:14.5px;line-height:2;white-space:pre-wrap;margin-bottom:12px">' + esc(d.body) + '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaSessionPrev">' + T('السابق') + '</button>' +
        '<button class="btn-teal" style="flex:1.3" data-act="duaSessionDone">' + (x.done[d.id] ? T('تم ✓') : T('تم')) + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaSessionNext">' + T('التالي') + '</button>' +
      '</div>');
  }
  /* ---------- إدارة أقسام أدعيتي ---------- */
  function sitsSheet() {
    var arr = sits();
    var h = '<h3 style="margin-bottom:10px">' + T('أقسام أدعيتي') + '</h3>';
    h += '<div class="muted" style="font-size:12px;line-height:1.8;margin-bottom:8px">' + T('امسح أو رتّب أو ضيف قسم جديد. «الكل» ثابت.') + '</div>';
    h += arr.map(function (tg, i) {
      return '<div class="srow" style="gap:6px"><span style="flex:1;font-weight:700;font-size:13.5px">' + esc(tg) + '</span>' +
        '<button class="btn-line mini" data-act="duaSitMove" data-arg="' + App._.esc(JSON.stringify([tg, -1])) + '">↑</button>' +
        '<button class="btn-line mini" data-act="duaSitMove" data-arg="' + App._.esc(JSON.stringify([tg, 1])) + '">↓</button>' +
        '<button class="btn-line mini" data-act="duaSitDel" data-arg="' + App._.esc(JSON.stringify([tg])) + '">' + T('حذف') + '</button></div>';
    }).join('');
    h += '<input type="text" id="newsit" placeholder="' + T('اسم قسم جديد…') + '" style="width:100%;margin-top:10px;font-family:inherit;font-size:14px;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)">' +
      '<button class="go" style="margin-top:10px" data-act="duaSitAdd">' + T('إضافة قسم') + '</button>';
    A.openSheet(h);
  }
  App.duaSitsManage = function () { sitsSheet(); };
  App.duaSitAdd = function () {
    var el = document.getElementById('newsit');
    var v = el ? String(el.value || '').trim() : '';
    if (!v) { A.toast(T('اكتب اسم القسم')); return; }
    var arr = sits();
    if (arr.indexOf(v) >= 0) { A.toast(T('القسم موجود')); return; }
    arr.push(v); A.save(); A.render(); sitsSheet(); A.toast(T('اتضاف'));
  };
  App.duaSitMove = function (arg) {
    var a = App._.arg1(arg), tg = String(a[0]), d = Number(a[1]) || 0;
    var arr = sits(), i = arr.indexOf(tg);
    if (i < 0) return;
    var j = i + d;
    if (j < 0 || j >= arr.length) return;
    arr[i] = arr[j]; arr[j] = tg; A.save(); A.render(); sitsSheet();
  };
  App.duaSitDel = function (arg) {
    var tg = String(App._.arg1(arg));
    var arr = sits();
    var used = list().filter(function (x) { return (x.tags || []).indexOf(tg) >= 0; });
    if (!used.length) {
      var i = arr.indexOf(tg); if (i >= 0) arr.splice(i, 1);
      A.save(); A.render(); sitsSheet(); A.toast(T('اتمسح')); return;
    }
    var h = '<h3 style="margin-bottom:8px">' + TF('في {n} دعاء في القسم ده', { n: A.arNum(used.length) }) + '</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:10px">' + T('تنقلها لقسم تاني ولا تفضل بدون قسم؟') + '</div>';
    h += arr.filter(function (x) { return x !== tg; }).map(function (x) {
      return '<button class="btn-line" style="width:100%;margin-bottom:6px" data-act="duaSitDelTo" data-arg="' + App._.esc(JSON.stringify([tg, x])) + '">' + esc(x) + '</button>';
    }).join('');
    h += '<button class="btn-line" style="width:100%;margin-bottom:6px" data-act="duaSitDelTo" data-arg="' + App._.esc(JSON.stringify([tg, ''])) + '">' + T('بدون قسم') + '</button>';
    h += '<button class="btn-line" style="width:100%;opacity:.7" data-act="duaSitsManage">' + T('إلغاء') + '</button>';
    A.openSheet(h);
  };
  App.duaSitDelTo = function (arg) {
    var a = App._.arg1(arg), tg = String(a[0]), to = String(a[1] || '');
    list().forEach(function (x) {
      var i = (x.tags || []).indexOf(tg);
      if (i < 0) return;
      x.tags.splice(i, 1);
      if (to && x.tags.indexOf(to) < 0) x.tags.push(to);
    });
    var arr = sits(), k = arr.indexOf(tg);
    if (k >= 0) arr.splice(k, 1);
    if (!arr.length) { arr.push('أخرى'); }
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتنقلت واتمسح القسم'));
  };

  App.action('duaSessionStart', function () {
    var ids = list().map(function (x) { return x.id; });
    if (!ids.length) { A.toast(T('مفيش أدعية محفوظة')); return; }
    var s = S();
    s.duaSession = { on: true, ids: ids, done: {}, i: 0 };
    A.save(); A.render(); sessionShow();
  });
  App.action('duaSessionOpen', function () { sessionShow(); });
  App.action('duaSessionEnd', function () {
    S().duaSession = { on: false, ids: [], done: {}, i: 0 };
    A.save(); A.closeSheet(); A.render();
  });
  App.action('duaSessionNext', function () {
    var x = sess();
    if (x.i < x.ids.length - 1) x.i++; else { A.closeSheet(); A.toast(T('خلصت الجلسة')); x.on = false; A.save(); A.render(); return; }
    A.save(); sessionShow();
  });
  App.action('duaSessionPrev', function () {
    var x = sess();
    if (x.i > 0) x.i--;
    A.save(); sessionShow();
  });
  App.action('duaSessionDone', function () {
    var x = sess();
    var id = x.ids[x.i];
    x.done[id] = !x.done[id];
    A.save(); A.render();
    if (x.done[id] && x.i < x.ids.length - 1) x.i++;
    A.save(); sessionShow();
  });
  App.action('duaGroupStart', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g || !(g.ids || []).length) { A.toast(T('المجموعة فاضية')); return; }
    var s = S();
    s.duaSession = { on: true, ids: g.ids.slice(), done: {}, i: 0 };
    A.save(); A.closeSheet(); A.render(); sessionShow();
  });
})();
