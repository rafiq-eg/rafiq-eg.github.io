/* Khaled Yousry — «رغباتي»: قائمة رغبات بثلاث حالات (أرغب / اشتريت / أهديت).
   البيانات محلية زي باقي التطبيق: s.wishes = [{id, name, price, note, st, date}]. */
(function () {
  'use strict';
  var App = window.App, A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  var ST = [['want', 'أرغب'], ['bought', 'اشتريت'], ['gift', 'أهديت']];

  function list() {
    var s = S();
    if (!Array.isArray(s.wishes)) s.wishes = [];
    for (var i = 0; i < s.wishes.length; i++) {
      var w = s.wishes[i];
      if (!w.id) w.id = 'w' + i + '_' + (w.date || '') + '_' + Math.random().toString(36).slice(2, 7);
      if (!w.st) w.st = 'want';
    }
    return s.wishes;
  }
  function byId(id) {
    var l = list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function tab() { return A.uiGet('wish.tab', 'want'); }
  function stName(k) { for (var i = 0; i < ST.length; i++) if (ST[i][0] === k) return ST[i][1]; return ''; }
  function count(k) {
    var l = list(), n = 0;
    for (var i = 0; i < l.length; i++) if (l[i].st === k) n++;
    return n;
  }
  function money(v) {
    var n = Number(v) || 0;
    var txt = (Math.round(n * 100) / 100).toString();
    var parts = txt.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return A.arNum(parts.join('.')) + ' ج.م';
  }

  App.screens.wishes = function () {
    var l = list(), t = tab();
    var shown = l.filter(function (w) { return w.st === t; });
    var sum = 0;
    for (var i = 0; i < shown.length; i++) sum += Number(shown[i].price) || 0;

    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(l.length) + ' رغبة · ' + A.arNum(shown.length) + ' في «' + stName(t) + '»</div>' +
      '<h1>رغباتي</h1></div><div class="round-btn">' + A.IC.icGoals + '</div></div>';

    /* التبويبات بعدّاد كل واحدة */
    h += '<div class="chips" style="flex-wrap:wrap;margin-bottom:10px">' + ST.map(function (s2) {
      var n = count(s2[0]);
      return '<button class="chip' + (t === s2[0] ? ' on' : '') + '" data-act="wishTab" data-arg="' + esc(JSON.stringify([s2[0]])) + '">' +
        s2[1] + ' <b style="opacity:.75">· ' + A.arNum(n) + '</b></button>';
    }).join('') + '</div>';

    h += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px">' +
      '<div><div class="muted" style="font-size:11.5px">إجمالي «' + stName(t) + '»</div>' +
      '<div style="font-size:18px;font-weight:800;margin-top:2px">' + money(sum) + '</div></div>' +
      '<button class="btn-teal" style="width:auto;padding:0 16px" data-act="wishNew" data-arg="[]">+ رغبة جديدة</button></div>';

    if (!shown.length) {
      h += '<div class="card"><div class="muted" style="font-size:13px;line-height:1.9">مفيش حاجة في «' + stName(t) + '» لسه. اضغط «+ رغبة جديدة» واكتب الاسم والسعر.</div></div>';
    } else {
      h += shown.map(function (w) {
        return '<div class="card" style="padding:14px 16px">' +
          '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15.5px">' + esc(w.name) + '</h3>' +
          '<span class="pill p-low">' + money(w.price) + '</span></div>' +
          (w.note ? '<div class="muted" style="font-size:12.5px;line-height:1.85">' + esc(w.note) + '</div>' : '') +
          '<div style="display:flex;gap:8px;margin-top:10px">' +
            '<button class="pill p-low" data-act="wishEdit" data-arg="' + esc(JSON.stringify([w.id])) + '">تعديل</button>' +
            '<button class="pill p-low" style="color:#C4574A" data-act="wishDel" data-arg="' + esc(JSON.stringify([w.id])) + '">حذف</button>' +
            '<span class="muted" style="font-size:11px;margin-inline-start:auto;align-self:center">' + esc(w.date || '') + '</span>' +
          '</div></div>';
      }).join('');
    }
    h += '<div style="height:14px"></div>';
    document.getElementById('s-wishes').innerHTML = h;
  };

  App.wishTab = function (k) { A.uiSet('wish.tab', k); A.render(); };

  function sheet(id, st) {
    var w = id ? byId(id) : null;
    var cur = w ? w.st : (st || tab());
    A.openSheet('<h3 style="margin-bottom:8px">' + (w ? 'تعديل الرغبة' : 'رغبة جديدة') + '</h3>' +
      '<label class="ob-lbl">الاسم</label>' +
      '<input class="ob-in" id="wshn" type="text" value="' + esc(w ? w.name : '') + '" placeholder="مثال: ساعة جديدة">' +
      '<label class="ob-lbl" style="margin-top:10px">السعر (ج.م)</label>' +
      '<input class="ob-in" id="wshp" type="number" inputmode="decimal" value="' + esc(w && w.price != null ? w.price : '') + '" placeholder="0">' +
      '<label class="ob-lbl" style="margin-top:10px">ملاحظة (اختياري)</label>' +
      '<input class="ob-in" id="wsho" type="text" value="' + esc(w ? (w.note || '') : '') + '" placeholder="لينك، مكان، مقاس…">' +
      '<label class="ob-lbl" style="margin-top:10px">الحالة</label>' +
      '<div class="chips" id="wshst">' + ST.map(function (s2) {
        return '<button class="chip' + (cur === s2[0] ? ' on' : '') + '" data-act="wishPickSt" data-arg="' + esc(JSON.stringify([s2[0]])) + '">' + s2[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="wishSave" data-arg="' + esc(JSON.stringify([id || '', cur])) + '">حفظ</button>' +
      (w ? '<button class="go ghost" style="margin-top:8px;color:#C4574A" data-act="wishDel" data-arg="' + esc(JSON.stringify([id])) + '">حذف الرغبة</button>' : ''));
  }

  App.wishNew = function () { sheet('', tab()); };
  App.wishEdit = function (id) { sheet(id); };

  App.wishPickSt = function (k) {
    var box = document.getElementById('wshst');
    if (!box) return;
    var bs = box.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-arg').indexOf(k) >= 0);
    A.uiSet('wish.pick', k);
  };

  App.wishSave = function (id, fallback) {
    var n = (document.getElementById('wshn') || {}).value || '';
    n = n.trim();
    if (!n) { A.toast('اكتب اسم الرغبة'); return; }
    var p = (document.getElementById('wshp') || {}).value || '';
    var o = (document.getElementById('wsho') || {}).value || '';
    var st = A.uiGet('wish.pick', fallback || 'want');
    var l = list();
    if (id) {
      var w = byId(id);
      if (!w) return;
      w.name = n; w.price = Number(p) || 0; w.note = o.trim(); w.st = st;
    } else {
      l.push({ id: 'w' + Date.now() + Math.floor(Math.random() * 1000), name: n, price: Number(p) || 0, note: o.trim(), st: st, date: A.today() });
    }
    A.save(); A.closeSheet();
    A.uiSet('wish.tab', st);
    A.toast(id ? 'اتعدّلت' : 'اتضافت');
    A.render();
  };

  App.wishDel = function (id) {
    var w = byId(id);
    if (!w) return;
    A.openSheet('<h3>حذف «' + esc(w.name) + '»؟</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9;margin-top:6px">الحذف نهائي ومش هينفع ترجّعها.</div>' +
      '<button class="go" style="margin-top:12px;background:#C4574A" data-act="wishDelYes" data-arg="' + esc(JSON.stringify([id])) + '">أيوه، احذفها</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="wishClose" data-arg="[]">رجوع</button>');
  };

  App.wishDelYes = function (id) {
    var l = list();
    for (var i = 0; i < l.length; i++) {
      if (l[i].id === id) { l.splice(i, 1); break; }
    }
    A.save(); A.closeSheet(); A.toast('اتحذفت'); A.render();
  };

  App.wishClose = function () { A.closeSheet(); };
})();
