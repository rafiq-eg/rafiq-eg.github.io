/* Khaled Yousry — مكتبة الأدعية والرقية الشرعية.
   المحتوى كله من data/dua-lib.js: القرآن من بيانات القرآن جوه الموقع،
   والسنة من حصن المسلم بصفحات sunnah.com بنفس التخريج.
   التابات: المكتبة · أدعيتي · الرقية الشرعية. */
(function () {
  'use strict';
  var App = window.App, A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  var LIB = window.DUA_LIB || { cats: [], items: [], ruqya: [] };
  var ITEMS = LIB.items || [], RUQ = LIB.ruqya || [], CATS = LIB.cats || [];

  function tab() { return A.uiGet('dua.tab', 'lib'); }
  function cat() { return A.uiGet('dua.cat', 'all'); }

  function tabBar() {
    var t = tab();
    var rows = [['lib', 'المكتبة'], ['mine', 'أدعيتي'], ['ruq', 'الرقية الشرعية']];
    return '<div class="chips" style="flex-wrap:wrap;margin-bottom:12px">' + rows.map(function (r) {
      return '<button class="chip' + (t === r[0] ? ' on' : '') + '" data-act="duaTab" data-arg="' + esc(JSON.stringify([r[0]])) + '">' + r[1] + '</button>';
    }).join('') + '</div>';
  }

  App.duaTab = function (k) { A.uiSet('dua.tab', k); A.render(); };
  App.duaCat = function (k) { A.uiSet('dua.cat', k); A.render(); };

  function catName(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].k === k) return CATS[i].n;
    return '';
  }

  function srcLine(s) {
    return s ? '<div class="muted" style="font-size:11.5px;margin-top:6px">' + esc(s) + '</div>' : '';
  }

  function cardItem(it) {
    var body = String(it.x || '');
    var short = body.length > 110 ? body.slice(0, 110) + '…' : body;
    return '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="duaLibOpen" data-arg="' + esc(JSON.stringify([it.i])) + '">' +
      '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15px">' + esc(it.t) + '</h3>' +
      '<span class="pill p-low">' + esc(catName(it.c)) + '</span></div>' +
      '<div style="font-size:13.5px;line-height:1.95;color:var(--ink)">' + esc(short) + '</div>' +
      srcLine(it.s) + '</div>';
  }

  function findItem(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].i === id) return ITEMS[i];
    for (var j = 0; j < RUQ.length; j++) if (RUQ[j].i === id) return RUQ[j];
    return null;
  }

  function libScreen() {
    var c = cat();
    var shown = c === 'all' ? ITEMS : ITEMS.filter(function (x) { return x.c === c; });
    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(ITEMS.length) + ' دعاء موثّق</div><h1>الأدعية</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>' + tabBar();
    h += '<div class="chips" style="flex-wrap:wrap">' +
      '<button class="chip' + (c === 'all' ? ' on' : '') + '" data-act="duaCat" data-arg="' + esc(JSON.stringify(['all'])) + '">الكل</button>' +
      CATS.map(function (x) {
        return '<button class="chip' + (c === x.k ? ' on' : '') + '" data-act="duaCat" data-arg="' + esc(JSON.stringify([x.k])) + '">' + esc(x.n) + '</button>';
      }).join('') + '</div>';
    h += shown.length ? shown.map(cardItem).join('') : '<div class="card"><div class="muted">مفيش أدعية في القسم ده.</div></div>';
    h += '<div style="height:14px"></div>';
    return h;
  }

  function ruqScreen() {
    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(RUQ.length) + ' رقية ثابتة</div><h1>الرقية الشرعية</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>' + tabBar();
    h += '<div class="card" style="background:var(--teal-tint)"><div style="font-size:13px;line-height:1.95">' +
      'تُقرأ على المريض أو على ماء أو زيت، بلا طلاسم ولا استعانة بغير الله. ما كان منها قرآناً يُقرأ كما هو، وما كان دعاءً يُدعى به.' +
      '</div></div>';
    h += RUQ.map(function (it) {
      return '<div class="card" style="padding:14px 16px">' +
        '<div class="card-h" style="margin-bottom:6px"><h3 style="font-size:15px">' + esc(it.t) + '</h3>' +
        '<button class="pill p-low" data-act="duaCopy" data-arg="' + esc(JSON.stringify([it.i])) + '">نسخ</button></div>' +
        '<div style="font-size:14.5px;line-height:2.15;white-space:pre-wrap">' + esc(it.x) + '</div>' +
        srcLine(it.s) + '</div>';
    }).join('');
    h += '<div style="height:14px"></div>';
    return h;
  }

  var base = App.screens.duas;
  App.screens.duas = function () {
    var t = tab();
    if (t === 'mine' && typeof base === 'function') {
      base.apply(this, arguments);
      var el = document.getElementById('s-duas');
      if (el) el.insertAdjacentHTML('afterbegin', tabBar());
      return;
    }
    document.getElementById('s-duas').innerHTML = (t === 'ruq' ? ruqScreen() : libScreen());
  };

  App.duaLibOpen = function (id) {
    var it = findItem(id);
    if (!it) return;
    A.openSheet('<h3 style="margin-bottom:8px">' + esc(it.t) + '</h3>' +
      '<div style="font-size:15px;line-height:2.15;white-space:pre-wrap;max-height:46vh;overflow:auto">' + esc(it.x) + '</div>' +
      '<div class="muted" style="font-size:12px;margin-top:10px">' + esc(it.s || '') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="duaLibAdd" data-arg="' + esc(JSON.stringify([it.i])) + '">أضف إلى أدعيتي</button>');
  };

  App.duaLibAdd = function (id) {
    var it = findItem(id);
    if (!it) return;
    var s = S();
    if (!Array.isArray(s.duas)) s.duas = [];
    for (var i = 0; i < s.duas.length; i++) {
      if (s.duas[i].body === it.x) { A.closeSheet(); A.toast('الدعاء ده محفوظ عندك بالفعل'); return; }
    }
    s.duas.push({ t: it.t, body: it.x, src: it.s || '', date: A.today(), tags: [] });
    A.save();
    A.closeSheet();
    A.toast('اتضاف لأدعيتك');
    A.render();
  };

  App.duaCopy = function (id) {
    var it = findItem(id);
    if (!it) return;
    var txt = it.t + '\n\n' + it.x + (it.s ? '\n\n(' + it.s + ')' : '');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { A.toast('اتنسخ'); }, function () { A.toast('مقدرتش أنسخ'); });
        return;
      }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta); A.toast('اتنسخ');
    } catch (e2) { A.toast('مقدرتش أنسخ'); }
  };
})();
