/* Khaled Yousry — مكتبة الأدعية والرقية الشرعية.
   المحتوى كله من data/dua-lib.js: القرآن من بيانات القرآن جوه الموقع (رسم عثماني بالحرف)،
   والسنة من حصن المسلم بنفس التخريج.
   التنقّل: قائمة أقسام ← صفحة لكل قسم (مفيش شريط تابات ملزوق فوق). */
(function () {
  'use strict';
  var App = window.App, A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  var LIB = window.DUA_LIB || { cats: [], items: [], ruqya: [] };
  var ITEMS = LIB.items || [], RUQ = LIB.ruqya || [], CATS = LIB.cats || [];

  function sec() { return A.uiGet('dua.sec', 'home'); }
  function cat() { return A.uiGet('dua.cat', 'all'); }
  function q() { return A.uiGet('dua.q', ''); }
  function pick() { return !!A.uiGet('dua.pick', 0); }

  App.duaSec = function (k) {
    if (k === 'home') { A.uiSet('dua.pick', 0); A.uiSet('dua.q', ''); }
    A.uiSet('dua.sec', k);
    if (typeof A.go === 'function') A.go('duas'); else A.render();
  };
  App.duaTab = App.duaSec;                       /* توافق مع الكود القديم */
  App.goDuaAudio = function () { App.duaSec('audio'); };
  App.duaCat = function (k) { A.uiSet('dua.cat', k); A.uiSet('dua.limit', 30); A.render(); };
  App.duaSearch = function (v) { A.uiSet('dua.q', String(v || '')); A.uiSet('dua.limit', 30); A.render(); };

  function catName(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].k === k) return CATS[i].n;
    return '';
  }
  function srcLine(s) {
    return s ? '<div class="muted" style="font-size:11.5px;margin-top:6px">' + esc(s) + '</div>' : '';
  }
  function mineCount() { var s = S(); return (s.duas || []).length; }

  function backBar(title, sub) {
    return '<div class="hdr" style="align-items:center"><div><div class="sub">' + esc(sub || '') + '</div><h1>' + esc(title) + '</h1></div>' +
      '<button class="pill p-low" data-act="duaSec" data-arg="' + esc(JSON.stringify(['home'])) + '">رجوع</button></div>';
  }

  /* ---------------- قائمة الأقسام ---------------- */
  function homeScreen() {
    var rows = [
      ['lib', 'المكتبة', A.arNum(ITEMS.length) + ' دعاء موثّق · ' + A.arNum(CATS.length) + ' قسم'],
      ['mine', 'أدعيتي', mineCount() ? A.arNum(mineCount()) + ' دعاء محفوظ' : 'لسه فاضية — اكتب دعاءك أو اختار من المكتبة'],
      ['audio', 'أدعية صوتية', A.arNum(audioAll().length) + ' دعاء صوتي'],
      ['ruq', 'الرقية الشرعية', A.arNum(RUQ.length) + ' رقية مكتوبة'],
      ['ruqa', 'الرقية الشرعية صوت', A.arNum(RUQA_AUDIO.length) + ' مقطع بالترتيب']
    ];
    var h = '<div class="hdr"><div><div class="sub">أدعية وأذكار ورقية</div><h1>الأدعية</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>';
    h += rows.map(function (r) {
      return '<div class="card" style="padding:15px 16px;display:flex;align-items:center;gap:12px;cursor:pointer" data-act="duaSec" data-arg="' + esc(JSON.stringify([r[0]])) + '">' +
        '<div style="flex:1;min-width:0"><div style="font-size:15.5px;font-weight:800">' + esc(r[1]) + '</div>' +
        '<div class="muted" style="font-size:12px;margin-top:3px">' + esc(r[2]) + '</div></div>' +
        '<div class="muted" style="font-size:19px;line-height:1">‹</div></div>';
    }).join('');
    h += '<div style="height:14px"></div>';
    return h;
  }

  /* ---------------- المكتبة ---------------- */
  function cardItem(it) {
    var body = String(it.x || '');
    var short = body.length > 110 ? body.slice(0, 110) + '…' : body;
    var addBtn = pick() ? '<button class="pill p-mid" data-act="duaLibAdd" data-arg="' + esc(JSON.stringify([it.i])) + '">+ ضيف</button>' : '';
    return '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="duaLibOpen" data-arg="' + esc(JSON.stringify([it.i])) + '">' +
      '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15px">' + esc(it.t) + '</h3>' + addBtn +
      '<span class="pill p-low">' + esc(catName(it.c)) + '</span></div>' +
      '<div style="font-size:13.5px;line-height:1.95;color:var(--ink)">' + esc(short) + '</div>' +
      srcLine(it.s) + '</div>';
  }

  function findItem(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].i === id) return ITEMS[i];
    for (var j = 0; j < RUQ.length; j++) if (RUQ[j].i === id) return RUQ[j];
    return null;
  }

  var STEP = 30;
  function limit() { return Number(A.uiGet('dua.limit', STEP)) || STEP; }
  App.duaLibMore = function () { A.uiSet('dua.limit', limit() + STEP); A.render(); };

  function libScreen() {
    var c = cat(), text = q().trim();
    var shown = ITEMS;
    if (c !== 'all') shown = shown.filter(function (x) { return x.c === c; });
    if (text) {
      var t2 = text.replace(/[\u064B-\u0652\u0640]/g, '');
      shown = shown.filter(function (x) {
        return (x.t + ' ' + x.x).replace(/[\u064B-\u0652\u0640]/g, '').indexOf(t2) >= 0;
      });
    }
    var lim = limit(), total = shown.length, page = shown.slice(0, lim);
    var h = backBar('المكتبة', A.arNum(ITEMS.length) + ' دعاء موثّق');
    h += '<input type="text" id="duaq" value="' + esc(text) + '" placeholder="دوّر في الأدعية…" oninput="App.duaSearch(this.value)" ' +
      'style="width:100%;margin-bottom:10px;font-family:inherit;font-size:14px;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)">';
    if (pick()) {
      h += '<div class="card" style="background:var(--teal-tint);display:flex;align-items:center;gap:10px">' +
        '<div style="flex:1;font-size:12.5px;line-height:1.8">وضع الاختيار: اضغط «+ ضيف» على أي دعاء، وتقدر تضيف أكتر من واحد.</div>' +
        '<button class="btn-teal mini" data-act="duaPickDone">خلصت</button></div>';
    }
    h += '<div class="chips" style="flex-wrap:wrap">' +
      '<button class="chip' + (c === 'all' ? ' on' : '') + '" data-act="duaCat" data-arg="' + esc(JSON.stringify(['all'])) + '">الكل</button>' +
      CATS.map(function (x) {
        return '<button class="chip' + (c === x.k ? ' on' : '') + '" data-act="duaCat" data-arg="' + esc(JSON.stringify([x.k])) + '">' + esc(x.n) + '</button>';
      }).join('') + '</div>';
    h += page.length ? page.map(cardItem).join('') : '<div class="card"><div class="muted">مفيش أدعية في القسم ده.</div></div>';
    if (total > page.length) {
      h += '<button class="btn-line" style="width:100%;margin:4px 0 10px" data-act="duaLibMore" data-arg="[]">' +
        'المزيد (' + A.arNum(total - page.length) + ' باقي)</button>';
    }
    h += '<div style="height:14px"></div>';
    return h;
  }

  /* ---------------- الرقية المكتوبة ---------------- */
  function ruqScreen() {
    var h = backBar('الرقية الشرعية', A.arNum(RUQ.length) + ' رقية ثابتة');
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

  /* ---------------- الصوت ---------------- */
  /* كل الملفات أونلاين؛ التنزيل بيحفظها في الكاش وبتشتغل أوف لاين. */
  var GAZA = (window.DUAS || []).filter(function (x) { return /غزة|غزّة/.test(x.t); });
  var AUDIO = (window.DUAS || []).filter(function (x) { return !/غزة|غزّة/.test(x.t); });

  /* الرقية الصوتية بالترتيب المعروف: الفاتحة، آية الكرسي، خواتيم البقرة، الإخلاص، الفلق، الناس،
     ثم الرقية الكاملة. المصادر السريعة (mp3quran / verses.quran.com) أولاً. */
  var RUQA_AUDIO = [
    { t: 'الفاتحة', r: 'مشاري العفاسي', d: '', u: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/001.mp3' },
    { t: 'آية الكرسي', r: 'مشاري العفاسي', d: '', u: 'https://verses.quran.com/Alafasy/mp3/002255.mp3' },
    { t: 'خواتيم سورة البقرة (٢٨٥)', r: 'مشاري العفاسي', d: '', u: 'https://verses.quran.com/Alafasy/mp3/002285.mp3' },
    { t: 'خواتيم سورة البقرة (٢٨٦)', r: 'مشاري العفاسي', d: '', u: 'https://verses.quran.com/Alafasy/mp3/002286.mp3' },
    { t: 'الإخلاص', r: 'مشاري العفاسي', d: '', u: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/112.mp3' },
    { t: 'الفلق', r: 'مشاري العفاسي', d: '', u: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/113.mp3' },
    { t: 'الناس', r: 'مشاري العفاسي', d: '', u: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/114.mp3' },
    { t: 'الرقية الشرعية كاملة — خالد القحطاني', r: 'خالد القحطاني', d: 'ملف كبير', u: 'https://archive.org/download/aladdin_201503/%D8%A7%D9%84%D8%B1%D9%82%D9%8A%D8%A9%20%D8%A7%D9%84%D8%B4%D8%B1%D8%B9%D9%8A%D8%A9%20-%20%D8%AE%D8%A7%D9%84%D8%AF%20%D8%A7%D9%84%D9%82%D8%AD%D8%B7%D8%A7%D9%86%D9%8A.mp3' },
    { t: 'الرقية الشرعية (١)', r: 'تلاوة رقية', d: '', u: 'https://archive.org/download/rouqia_mp3/1.mp3' }
  ];

  function audioAll() { return GAZA.concat(AUDIO); }

  /* التنزيل: Cache API (أو جسر DuaDl في التطبيق) — من غير أي تنقّل. */
  var DL_KEY = 'rafiq.dua.audio.dl', dlRun = {};
  function dlMap() { try { return JSON.parse(localStorage.getItem(DL_KEY) || '{}'); } catch (e) { return {}; } }
  function dlSave(m) { try { localStorage.setItem(DL_KEY, JSON.stringify(m)); } catch (e) {} }
  function nativeDl() { return window.DuaDl && typeof window.DuaDl.duaHave === 'function'; }
  function isDl(u) {
    if (nativeDl()) { try { return !!window.DuaDl.duaHave(u); } catch (e) {} }
    return !!dlMap()[u];
  }
  function dlBytes(u) { var m = dlMap()[u]; return (m && m.size) || 0; }
  /* العلامة لازم تطابق الموجود فعلًا فى الكاش: أى ملف اتشال (تحديث/مسح من
     المتصفح) بيتشال من العلامة، عشان ما تقولش «محمّل» وهو مش موجود. */
  function syncDlFlag() {
    if (nativeDl() || !window.caches || !caches.keys) return;
    caches.open('rafiq-dua-audio').then(function (c) { return c.keys(); }).then(function (keys) {
      var have = {}, i;
      for (i = 0; i < keys.length; i++) have[keys[i].url] = 1;
      var m = dlMap(), changed = false;
      for (var u in m) if (!have[u]) { delete m[u]; changed = true; }
      if (changed) { dlSave(m); try { A.render(); } catch (e) {} }
    }).catch(function () {});
  }
  App.duaSync = syncDlFlag;
  setTimeout(function () { try { syncDlFlag(); } catch (e) {} }, 2000);
  function totalDl() { var m = dlMap(), n = 0, b = 0; for (var k in m) { n++; b += (m[k].size || 0); } return { n: n, b: b }; }
  function mb(b) { return (b / 1048576).toFixed(1) + ' م.ب'; }

  function dlPut(u, blob) {
    return caches.open('rafiq-dua-audio').then(function (c) {
      return c.put(new Request(u), new Response(blob));
    }).then(function () {
      var m = dlMap(); m[u] = { size: blob.size, ts: Date.now() }; dlSave(m);
      delete dlRun[u]; A.render();
    });
  }

  App.duaDl = function (i) {
    var list = window.__duaList || [], x = list[i];
    if (!x) return;
    if (nativeDl()) {
      try { window.DuaDl.duaDl(x.u, x.t); } catch (e) {}
      A.toast('بدأ التنزيل'); return;
    }
    if (!window.fetch || !window.caches) { App.sayWeb('المتصفح ده مش بيدعم التنزيل'); return; }
    dlRun[x.u] = 0; A.render();
    fetch(x.u, { mode: 'cors' }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      var total = Number(res.headers.get('content-length') || 0);
      if (!res.body || !res.body.getReader) return res.blob();
      var reader = res.body.getReader(), chunks = [], got = 0;
      return (function pump() {
        return reader.read().then(function (r) {
          if (r.done) return new Blob(chunks, { type: 'audio/mpeg' });
          chunks.push(r.value); got += r.value.length;
          if (total) { dlRun[x.u] = Math.min(99, Math.round(got / total * 100)); A.render(); }
          return pump();
        });
      })();
    }).then(function (blob) { return dlPut(x.u, blob); })
      .then(function () { A.toast('اتحمّل — بيشتغل أوف لاين'); })
      .catch(function () { delete dlRun[x.u]; A.render(); A.toast('التنزيل فشل — جرّب تاني'); });
  };

  App.duaDlDel = function (i) {
    var list = window.__duaList || [], x = list[i];
    if (!x) return;
    if (nativeDl()) { try { window.DuaDl.duaDel(x.u); } catch (e) {} A.render(); return; }
    caches.open('rafiq-dua-audio').then(function (c) { return c.delete(x.u); }).then(function () {
      var m = dlMap(); delete m[x.u]; dlSave(m); A.render(); A.toast('اتمسح من الجهاز');
    });
  };

  App.duaDlAll = function () { var t = totalDl(); A.toast(t.n ? 'محمّل عندك ' + A.arNum(t.n) + ' ملف · ' + mb(t.b) : 'مفيش ملفات محمّلة'); };

  function localUrl(u) {
    return caches.open('rafiq-dua-audio').then(function (c) { return c.match(new Request(u)); })
      .then(function (r) { return r ? r.blob() : null; })
      .then(function (b) { return b ? URL.createObjectURL(b) : null; });
  }

  var aEl = null, aIdx = -1, aState = 'idle', aKind = '';
  function audioStop() { if (aEl) { try { aEl.pause(); } catch (e) {} } aIdx = -1; aState = 'idle'; }

  function ensureEl() {
    if (aEl) return aEl;
    aEl = new Audio();
    aEl.preload = 'metadata';
    try { window.__duaAudio = aEl; } catch (e) {}
    aEl.onplaying = function () { aState = 'playing'; A.render(); };
    aEl.onended = function () { aIdx = -1; aState = 'idle'; A.render(); };
    aEl.onerror = function () { aState = 'idle'; aIdx = -1; A.toast('تعذّر التشغيل — اتأكد من النت'); A.render(); };
    return aEl;
  }

  /* فى نسختين من الدالة: اللى فى شيت المصحف بتاخد (i) بس، وده بتاع مكتبة
     الأدعية بياخد (kind, i). التانية كانت بتاخد مكان الأولى فزراير المصحف
     تبقى ميتة — فبقى ده بيوزّع حسب عدد الأرچومنتس. */
  var mushafDuaPlay = App.duaPlay;
  App.duaPlay = function (kind, i) {
    if (arguments.length < 2) {
      if (typeof mushafDuaPlay === 'function') return mushafDuaPlay(kind);
      return;
    }
    var list = kind === 'ruqa' ? RUQA_AUDIO : audioAll();
    var x = list[i]; if (!x) return;
    if (aEl && aIdx === i && aKind === kind && !aEl.paused) { aEl.pause(); aState = 'idle'; A.render(); return; }
    ensureEl(); aIdx = i; aKind = kind; aState = 'loading'; A.render();
    var go = function (src) {
      aEl.src = src;
      var pr = aEl.play();
      if (pr && pr.catch) pr.catch(function () { aState = 'idle'; A.toast('اضغط ▶ تاني'); A.render(); });
    };
    if (isDl(x.u) && !nativeDl()) {
      localUrl(x.u).then(function (u2) { go(u2 || x.u); });
    } else go(x.u);
  };

  function row(x, i, kind, list) {
    var on = (aKind === kind && aIdx === i && aState === 'playing');
    var loading = (aKind === kind && aIdx === i && aState === 'loading');
    var pct = dlRun[x.u];
    var have = isDl(x.u);
    var badge;
    if (pct != null) badge = '<span class="pill p-mid" style="font-size:10.5px">' + A.arNum(pct) + '٪</span>';
    else if (have) badge = '<button class="pill p-mid" style="font-size:10.5px" data-act="duaDlDel" data-arg="' + esc(JSON.stringify([i])) + '">محمّل ✓ · ' + (dlBytes(x.u) ? mb(dlBytes(x.u)) : '') + ' · مسح</button>';
    else badge = '<button class="pill p-low" style="font-size:10.5px" data-act="duaDl" data-arg="' + esc(JSON.stringify([i])) + '">تنزيل</button>';
    var icon = on ? A.IC.pause : (loading ? '◌' : A.IC.play);
    return '<div class="card" style="padding:12px 14px;display:flex;align-items:center;gap:10px">' +
      '<button class="round-btn" style="width:40px;height:40px;box-shadow:none;background:var(--soft)" data-act="duaPlay" data-arg="' + esc(JSON.stringify([kind, i])) + '">' + icon + '</button>' +
      '<div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.t) + '</div>' +
      '<div class="muted" style="font-size:11.5px">' + esc((x.r || '') + (x.d ? ' · ' + x.d : '') + (loading ? ' · بيجهّز…' : '')) + '</div></div>' + badge + '</div>';
  }

  function audioScreen() {
    var g = GAZA, rest = AUDIO;
    window.__duaList = g.concat(rest);
    var t = totalDl();
    var h = backBar('أدعية صوتية', A.arNum(g.length + rest.length) + ' دعاء · تشتغل أونلاين');
    h += '<div class="card" style="background:var(--teal-tint)"><div style="font-size:12.5px;line-height:1.9">' +
      'اضغط ▶ يشتغل على طول. «تنزيل» بيحفظ الملف على جهازك ويشتغل بعدها من غير نت.' +
      (t.n ? '<br><b>محمّل عندك:</b> ' + A.arNum(t.n) + ' ملف · ' + mb(t.b) : '') + '</div></div>';
    if (g.length) {
      h += '<div class="muted" style="font-weight:800;font-size:13px;margin:6px 2px">أدعية غزة</div>';
      h += g.map(function (x, i) { return row(x, i, 'a', g.concat(rest)); }).join('');
    }
    h += '<div class="muted" style="font-weight:800;font-size:13px;margin:10px 2px 6px">أدعية وقنوت</div>';
    h += rest.map(function (x, i) { return row(x, g.length + i, 'a', g.concat(rest)); }).join('');
    h += '<div style="height:14px"></div>';
    return h;
  }

  function ruqaScreen() {
    window.__duaList = RUQA_AUDIO;
    var t = totalDl();
    var h = backBar('الرقية الشرعية صوت', A.arNum(RUQA_AUDIO.length) + ' مقطع بالترتيب');
    h += '<div class="card" style="background:var(--teal-tint)"><div style="font-size:12.5px;line-height:1.9">' +
      'المقاطع مرتبة بترتيب الرقية: الفاتحة، آية الكرسي، خواتيم البقرة، الإخلاص، الفلق، الناس، ثم الرقية الكاملة.' +
      (t.n ? '<br><b>محمّل عندك:</b> ' + A.arNum(t.n) + ' ملف · ' + mb(t.b) : '') + '</div></div>';
    h += RUQA_AUDIO.map(function (x, i) {
      return '<div style="display:flex;align-items:center;gap:8px">' +
        '<div class="muted" style="width:20px;text-align:center;font-size:12px;font-weight:700">' + A.arNum(i + 1) + '</div>' +
        '<div style="flex:1;min-width:0">' + row(x, i, 'ruqa', RUQA_AUDIO) + '</div></div>';
    }).join('');
    h += '<div style="height:14px"></div>';
    return h;
  }

  /* ---------------- الشاشة ---------------- */
  var base = App.screens.duas;
  App.screens.duas = function () {
    var k = sec();
    if (k === 'mine') {
      if (typeof base === 'function') base.apply(this, arguments);
      var el = document.getElementById('s-duas');
      if (el) el.insertAdjacentHTML('afterbegin', '<div style="margin-bottom:6px"><button class="pill p-low" data-act="duaSec" data-arg="' + esc(JSON.stringify(['home'])) + '">رجوع</button></div>');
      return;
    }
    var html = k === 'lib' ? libScreen()
      : k === 'audio' ? audioScreen()
        : k === 'ruq' ? ruqScreen()
          : k === 'ruqa' ? ruqaScreen()
            : homeScreen();
    document.getElementById('s-duas').innerHTML = html;
  };

  /* ---------------- فتح دعاء / إضافة ---------------- */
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
      if (s.duas[i].body === it.x) { A.toast('الدعاء ده محفوظ عندك بالفعل'); return; }
    }
    s.duas.push({ t: it.t, body: it.x, src: it.s || '', date: A.today(), tags: [] });
    A.save();
    A.toast('اتضاف لأدعيتك');
    if (!pick()) { A.closeSheet(); A.render(); }
  };

  /* إضافة دعاء: اكتب أو اختار من المكتبة */
  App.duaAddMenu = function () {
    A.openSheet('<h3 style="margin-bottom:10px">إضافة دعاء</h3>' +
      '<button class="go" style="margin-bottom:8px" data-act="duaNew">اكتب دعاءك</button>' +
      '<button class="btn-line" style="width:100%" data-act="duaPickLib">اختار من الأدعية</button>');
  };
  App.duaPickLib = function () {
    A.closeSheet();
    A.uiSet('dua.pick', 1); A.uiSet('dua.q', ''); A.uiSet('dua.cat', 'all'); A.uiSet('dua.limit', 30);
    App.duaSec('lib');
  };
  App.duaPickDone = function () {
    A.uiSet('dua.pick', 0);
    App.duaSec('mine');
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
