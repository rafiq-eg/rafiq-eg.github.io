/* Khaled Yousry — «خطة رمضان»: نسخة رقمية تفاعلية من مفكرة رمضان الورقية.
   كل حقل بيتكتب ويتحفظ في حالة التطبيق (state.ramadan.planner) وبيفضل بعد إعادة التحميل.
   مواقيت الإمساكية بتتحسب بنفس محرك مواقيت الصلاة بتاع الموقع لنفس المدينة والإعدادات
   (App.rdTimesAt من p72) — مفيش جدول ثابت. نصوص القرآن بتتقرأ من بيانات القرآن
   اللي في الموقع (window.QURAN) مش مكتوبة باليد. الصياغة كلها مذكرة. */
(function () {
  'use strict';
  var App = window.App;
  if (!App || !App.screens) return;
  var A = App._;
  function S() { return A.state(); }
  function an(n) { return A.arNum(n); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function arg(a) { return esc(JSON.stringify(a)); }

  var F = [['sawm', 'صيام'], ['qiyam', 'قيام'], ['wird', 'ورد القرآن'], ['sadaqa', 'صدقة']];
  var WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var KHATMA = [
    ['الفاتحة', '1:1'], ['البقرة', '2:142'], ['البقرة', '2:253'], ['آل عمران', '3:93'], ['النساء', '4:24'],
    ['النساء', '4:148'], ['المائدة', '5:82'], ['الأنعام', '6:111'], ['الأعراف', '7:88'], ['الأنفال', '8:41'],
    ['التوبة', '9:93'], ['هود', '11:6'], ['يوسف', '12:53'], ['الحجر', '15:1'], ['الإسراء', '17:1'],
    ['الكهف', '18:75'], ['الأنبياء', '21:1'], ['المؤمنون', '23:1'], ['الفرقان', '25:21'], ['النمل', '27:56'],
    ['العنكبوت', '29:46'], ['الأحزاب', '33:31'], ['يس', '36:28'], ['الزمر', '39:32'], ['فصلت', '41:47'],
    ['الأحقاف', '46:1'], ['الذاريات', '51:31'], ['المجادلة', '58:1'], ['الملك', '67:1'], ['النبأ', '78:1']
  ];
  /* أساس عداد الحسنات (اختيار خالد): حديث ابن مسعود «مَن قرأ حرفًا … فله به حسنة، والحسنة بعشر أمثالها»،
     وعدد حروف القرآن ٣٢٣٬٦٧١ (عدّ ابن عباس كما في الإتقان) → الختمة = ٣٬٢٣٦٬٧١٠ حسنة. */
  var QURAN_LETTERS = 323671, H_PER_KHATMA = QURAN_LETTERS * 10, H_PER_JUZ = H_PER_KHATMA / 30;
  function fmtNum(n) {
    var s = Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return an(s);
  }
  var PRAY = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

  /* ---------- الحالة ---------- */
  function P() {
    var st = S();
    if (!st.ramadan || typeof st.ramadan !== 'object' || Array.isArray(st.ramadan)) st.ramadan = {};
    var r = st.ramadan;
    if (!r.planner || typeof r.planner !== 'object' || Array.isArray(r.planner)) r.planner = {};
    var p = r.planner;
    function obj(k) { if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; }
    obj('days'); obj('pages'); obj('nights'); obj('texts'); obj('free'); obj('khatma');
    if (!Array.isArray(p.sadaqa)) p.sadaqa = [];
    return p;
  }
  function getVal(path, dflt) {
    var p = P(), parts = String(path).split('.'), o = p;
    for (var i = 0; i < parts.length; i++) {
      if (o == null || typeof o !== 'object') return dflt;
      o = o[parts[i]];
    }
    return (o === undefined || o === null) ? dflt : o;
  }
  function setVal(path, v) {
    var p = P(), parts = String(path).split('.'), o = p;
    for (var i = 0; i < parts.length - 1; i++) {
      var k = parts[i];
      if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {};
      o = o[k];
    }
    o[parts[parts.length - 1]] = v;
  }
  function save() { try { A.save(); } catch (e) {} }

  /* ---------- أيام رمضان من قسم رمضان ---------- */
  function days() { try { if (App.rdDays) return App.rdDays() || []; } catch (e) {} return []; }
  function city() { try { if (App.rdCity) return App.rdCity(); } catch (e) {} return null; }
  function dayInfo(n) { var ds = days(); for (var i = 0; i < ds.length; i++) if (ds[i].hd === +n) return ds[i]; return null; }
  function todayIndex() {
    var ds = days(), t = A.ymd(new Date());
    for (var i = 0; i < ds.length; i++) if (A.ymd(ds[i].date) === t) return ds[i].hd;
    return 0;
  }
  function len() { return days().length || 30; }
  function curDay() {
    var n = +getVal('cur', 0);
    if (!n || n < 1 || n > len()) n = todayIndex() || 1;
    return n;
  }
  function dateLabel(d) {
    if (!d) return '';
    return WD[d.getDay()] + ' ' + an(d.getDate()) + ' ' + MON[d.getMonth()] + ' ' + an(d.getFullYear());
  }
  function ayah(su, ay) {
    var Q = window.QURAN;
    var arr = Q && Q.a && Q.a[su - 1];
    var t = arr && arr[ay - 1];
    if (!t) return '';
    var name = (Q.s && Q.s[su - 1] && Q.s[su - 1][0]) || '';
    return '<div class="rdp-aya" lang="ar">' + esc(t) + '</div>' +
      '<div class="rdp-aya-s">سورة ' + esc(name.replace('سُورَةُ ', '').replace('سُورَةِ ', '')) + ' · الآية ' + an(ay) + '</div>';
  }

  /* ---------- ستايل ---------- */
  (function style() {
    if (document.getElementById('rdp-css')) return;
    var css = '' +
      '.rdp-has{margin-top:10px;background:var(--teal-tint);border:1px solid var(--teal);border-radius:14px;padding:11px 12px}' +
      '.rdp-has-l{font-size:10.5px;font-weight:800;color:var(--muted)}' +
      '.rdp-has-v{font-size:19px;font-weight:800;color:var(--teal);margin-top:2px}' +
      '.rdp-has-s{font-size:11.5px;font-weight:800;color:var(--ink);margin-top:5px}' +
      '.rdp-has-n{font-size:10px;color:var(--muted);font-weight:700;line-height:1.85;margin-top:7px}' +
      '.rdp-sel{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}' +
      '.rdp-sel button{border:1px solid var(--line);background:var(--field);border-radius:11px;padding:8px 11px;font-family:inherit;font-size:12px;font-weight:800;color:var(--ink);cursor:pointer}' +
      '.rdp-sel button.on{background:var(--teal);border-color:var(--teal);color:#fff}' +
      '.rdp-nav{display:flex;gap:6px;overflow-x:auto;padding:0 0 12px;scrollbar-width:none}' +
      '.rdp-nav::-webkit-scrollbar{display:none}' +
      '.rdp-nav button{flex:none;border:1px solid var(--line);background:var(--card);color:var(--muted);font-family:inherit;font-size:12px;font-weight:800;padding:8px 12px;border-radius:12px;cursor:pointer}' +
      '.rdp-nav button.on{background:var(--teal);border-color:var(--teal);color:#fff}' +
      '.rdp-c{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:13px 14px;margin-bottom:10px}' +
      '.rdp-c>h3{margin:0 0 3px;font-size:14.5px;font-weight:800;color:var(--ink)}' +
      '.rdp-c>p{margin:0 0 9px;font-size:11.5px;color:var(--muted);font-weight:700;line-height:1.8}' +
      '.rdp-lab{display:block;font-size:12px;font-weight:800;color:var(--ink);margin:9px 0 5px}' +
      '.rdp-in{width:100%;box-sizing:border-box;font-family:inherit;font-size:13px;border:1px solid var(--line);border-radius:11px;padding:9px 10px;background:var(--field);color:var(--ink)}' +
      '.rdp-ta{width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;line-height:1.95;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--field);color:var(--ink);resize:vertical}' +
      '.rdp-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}' +
      '.rdp-chk{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--field);border-radius:12px;padding:10px 11px;font-family:inherit;font-size:12.5px;font-weight:800;color:var(--ink);cursor:pointer;text-align:start}' +
      '.rdp-chk i{flex:none;width:19px;height:19px;border-radius:6px;border:1.5px solid var(--line);background:var(--card);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;color:#fff}' +
      '.rdp-chk.on{border-color:var(--teal);background:var(--teal-tint)}' +
      '.rdp-chk.on i{background:var(--teal);border-color:var(--teal)}' +
      '.rdp-chk span{flex:1;min-width:0;line-height:1.5}' +
      '.rdp-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)}' +
      '.rdp-row:first-child{border-top:0}' +
      '.rdp-dn{flex:none;width:24px;font-size:12.5px;font-weight:800;color:var(--ink);text-align:center}' +
      '.rdp-cell{flex:1;height:31px;border-radius:9px;border:1px solid var(--line);background:transparent;color:var(--muted);font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}' +
      '.rdp-cell.on{background:var(--teal);border-color:var(--teal);color:#fff}' +
      '.rdp-row.on{background:var(--teal-tint);border-radius:10px}' +
      '.rdp-note{width:100%;box-sizing:border-box;font-family:inherit;font-size:11.5px;border:1px solid var(--line);border-radius:9px;padding:6px 8px;background:var(--field);color:var(--ink);margin:0 0 6px}' +
      '.rdp-bar{height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:5px}' +
      '.rdp-bar>i{display:block;height:100%;background:var(--teal);border-radius:99px}' +
      '.rdp-kv{display:flex;font-size:12px;font-weight:800;color:var(--ink);margin-top:9px}' +
      '.rdp-kv>span{flex:1}.rdp-kv>b{color:var(--muted);font-weight:700}' +
      '.rdp-t{margin:0;font-size:12.5px;line-height:1.95;color:var(--ink);font-weight:700}' +
      '.rdp-tj{font-size:11px;color:var(--muted);font-weight:700;margin-top:3px;line-height:1.8}' +
      '.rdp-aya{font-size:16px;line-height:2.15;text-align:center;color:var(--ink);padding:2px 0}' +
      '.rdp-aya-s{font-size:11px;color:var(--muted);font-weight:700;text-align:center;margin-top:4px}' +
      '.rdp-tt{display:flex;gap:5px;margin-top:9px}' +
      '.rdp-tt>div{flex:1;text-align:center;background:var(--field);border:1px solid var(--line);border-radius:10px;padding:6px 0 5px}' +
      '.rdp-tt>div>span{display:block;font-size:9.5px;color:var(--muted);margin-bottom:2px}' +
      '.rdp-tt>div>b{display:block;font-size:12px;font-weight:800;color:var(--ink);direction:ltr;white-space:nowrap}' +
      '.rdp-tt>div.key{background:var(--teal-tint);border-color:transparent}.rdp-tt>div.key>b{color:var(--teal)}' +
      '.rdp-imd{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:10px 11px;margin-bottom:8px}' +
      '.rdp-imd.on{border-color:var(--teal);background:var(--teal-tint)}' +
      '.rdp-imh{display:flex;align-items:center;gap:9px;margin-bottom:7px}' +
      '.rdp-imn{flex:none;width:28px;height:28px;border-radius:9px;background:var(--teal-tint);color:var(--teal);display:flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:800}' +
      '.rdp-imd.on .rdp-imn{background:var(--card)}' +
      '.rdp-imt{flex:1;min-width:0;font-size:12px;font-weight:800;color:var(--ink)}' +
      '.rdp-badge{background:var(--teal);color:#fff;font-size:10px;font-weight:800;padding:3px 7px;border-radius:8px}' +
      '.rdp-sad{display:flex;align-items:center;gap:9px;padding:9px 0;border-top:1px solid var(--line)}' +
      '.rdp-sad:first-child{border-top:0}' +
      '.rdp-sad .l{flex:1;min-width:0}.rdp-sad .l b{display:block;font-size:12.5px;font-weight:800;color:var(--ink)}' +
      '.rdp-sad .l span{display:block;font-size:10.5px;color:var(--muted);font-weight:700;margin-top:2px}' +
      '.rdp-sad .a{font-size:12.5px;font-weight:800;color:var(--teal);white-space:nowrap}' +
      '.rdp-del{border:1px solid var(--line);background:var(--card);color:var(--muted);font-family:inherit;font-size:11px;font-weight:800;padding:6px 9px;border-radius:9px;cursor:pointer}' +
      '.rdp-go{width:100%;border:0;background:var(--teal);color:#fff;font-family:inherit;font-size:13.5px;font-weight:800;padding:11px;border-radius:12px;cursor:pointer;margin-top:9px}' +
      '.rdp-steps{margin:0;padding:0;list-style:none}' +
      '.rdp-steps li{display:flex;gap:9px;padding:8px 0;border-top:1px solid var(--line)}' +
      '.rdp-steps li:first-child{border-top:0}' +
      '.rdp-steps .n{flex:none;width:22px;height:22px;border-radius:7px;background:var(--teal-tint);color:var(--teal);font-size:11.5px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
      '.rdp-steps .x{flex:1;min-width:0}.rdp-steps .x b{display:block;font-size:12.5px;font-weight:800;color:var(--ink)}' +
      '.rdp-steps .x span{display:block;font-size:11px;color:var(--muted);font-weight:700;line-height:1.8;margin-top:2px}';
    var s = document.createElement('style');
    s.id = 'rdp-css';
    s.textContent = css;
    document.head.appendChild(s);
  })();

  /* ---------- عناصر ---------- */
  function chk(path, label, wide) {
    var on = !!getVal(path, false);
    return '<button class="rdp-chk' + (on ? ' on' : '') + '" data-act="rdpT" data-arg="' + arg([path]) + '"' +
      (wide ? ' style="grid-column:1/-1"' : '') + '><i>' + (on ? '✓' : '') + '</i><span>' + esc(label) + '</span></button>';
  }
  function inp(path, ph, type) {
    return '<input class="rdp-in" type="' + (type || 'text') + '" value="' + esc(getVal(path, '')) + '" placeholder="' + esc(ph || '') +
      '" oninput="App.rdpSet(\'' + path + '\', this.value)">';
  }
  function ta(path, ph, rows) {
    return '<textarea class="rdp-ta" rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') +
      '" oninput="App.rdpSet(\'' + path + '\', this.value)">' + esc(getVal(path, '')) + '</textarea>';
  }

  /* ---------- التنقل ---------- */
  var SECS = [['home', 'الرئيسية'], ['khatma', 'الختمة'], ['table', 'الجدول'], ['day', 'اليوم'],
    ['ten', 'العشر الأواخر'], ['dua', 'دعواتي'], ['sadaqa', 'الصدقة'], ['review', 'المراجعة'],
    ['eid', 'العيد'], ['free', 'صفحات حرة']];
  function sec() { var k = A.uiGet('rdp.sec', 'home'); return k || 'home'; }
  App.rdpSec = function (k) { A.uiSet('rdp.sec', k); try { A.render(); } catch (e) {} };
  App.action('rdpSec', function (a) { var v = A.arg1(a); App.rdpSec(Array.isArray(v) ? v[0] : v); });
  function nav(active) {
    return '<div class="rdp-nav">' + SECS.map(function (s) {
      return '<button class="' + (active === s[0] ? 'on' : '') + '" data-act="rdpSec" data-arg="' + arg([s[0]]) + '">' + s[1] + '</button>';
    }).join('') + '</div>';
  }
  function hdr(sub) {
    return '<div class="hdr"><div><div class="sub">' + esc(sub) + '</div><h1>خطة رمضان</h1></div>' +
      '<button class="round-btn" data-act="go" data-arg="[&quot;ramadan&quot;]" aria-label="رجوع">' + A.IC.chev + '</button></div>';
  }

  /* ---------- عدّاد التقدم ---------- */
  /* ---------- الختمة: تتبع عدد الختمات المختار في جدول ختم القرآن ---------- */
  function copiesN() {
    var n = 1;
    try { if (App.hzKhatmaN) n = +App.hzKhatmaN() || 1; } catch (e) {}
    return Math.max(1, Math.min(100, Math.round(n)));
  }
  function kSchedule() {
    var D = len(), N = copiesN(), total = 30 * N;
    var base = Math.floor(total / D), extra = total - base * D, arr = [], i = 0, d;
    for (d = 1; d <= D; d++) {
      var c = base + (d <= extra ? 1 : 0);
      arr.push({ d: d, from: i + 1, to: i + c, count: c });
      i += c;
    }
    return { D: D, N: N, total: total, base: base, extra: extra, days: arr };
  }
  function juzOf(i) { return { comp: Math.ceil(i / 30), juz: ((i - 1) % 30) + 1 }; }
  function kRangeLabel(from, to) {
    var N = copiesN(), a = juzOf(from), b = juzOf(to), jl;
    jl = (a.juz === b.juz) ? ('الجزء ' + an(a.juz)) : ('الأجزاء ' + an(a.juz) + '–' + an(b.juz));
    if (N === 1) return jl;
    if (a.comp === b.comp) return jl + ' · الختمة ' + an(a.comp);
    return 'الختمة ' + an(a.comp) + ': ' + an(a.juz) + '–' + an(30) + ' · الختمة ' + an(b.comp) + ': ١–' + an(b.juz);
  }
  function khatmaStats() {
    var ks = kSchedule(), ti = todayIndex(), done = 0, doneJuz = 0, d;
    for (d = 1; d <= ks.D; d++) if (getVal('khatma.done.' + d, false)) { done++; doneJuz += ks.days[d - 1].count; }
    var elapsed = 0;
    if (ti) elapsed = Math.max(0, ti - 1);
    else if (days().length) { var last = days()[days().length - 1]; if (new Date() > last.date) elapsed = ks.D; }
    var expected = 0;
    for (d = 1; d <= elapsed; d++) expected += ks.days[d - 1].count;
    var behind = Math.max(0, expected - doneJuz);
    var day = Math.min(ti || 1, ks.D);
    return { ks: ks, done: done, doneJuz: doneJuz, expected: expected, behind: behind, today: ti, day: day, td: ks.days[day - 1] };
  }
  function behindLine(st) {
    var ks = st.ks, td = st.td;
    if (st.behind <= 0) return '<div class="rdp-tj">ماشي على الخطة، مفيش تعويض مطلوب.</div>';
    var rem = ks.D - st.day;
    var add = rem > 0 ? Math.ceil(st.behind / rem) : st.behind;
    return '<div class="rdp-tj" style="color:#B4443A">متأخر ' + an(st.behind) + ' جزء. ورد النهاردة ' + an(td.count) +
      ' جزء. عشان تلحق: زوّد ' + an(add) + ' جزء كل يوم على الأيام الباقية (' + an(rem) + ' يوم)، أو اقرأ ' +
      an(td.count + st.behind) + ' جزء النهاردة وتخلص التعويض كله مرة واحدة.</div>';
  }
  function khatmaOpts() {
    var o = null;
    try { if (App.hzKhatmaOpts) o = App.hzKhatmaOpts(); } catch (e) {}
    if (!o || !o.length) { o = []; for (var i = 1; i <= 10; i++) o.push({ i: i - 1, n: i }); }
    return o;
  }
  function copiesLabel(n) { return n === 1 ? 'مرة واحدة' : (n === 2 ? 'مرتين' : an(n) + ' مرات'); }
  function tile(lab, val, sub) {
    return '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">' + esc(lab) + '</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--ink)">' + val + '</div>' +
      (sub ? '<div style="font-size:10px;color:var(--muted);font-weight:700">' + sub + '</div>' : '') + '</div>';
  }

  function progress() {
    var n = len(), c = { sawm: 0, qiyam: 0, wird: 0, sadaqa: 0 };
    for (var d = 1; d <= n; d++) for (var i = 0; i < F.length; i++) if (getVal('days.' + d + '.' + F[i][0], false)) c[F[i][0]]++;
    return { n: n, c: c };
  }

  /* ---------- ١. الرئيسية ---------- */
  function homeScreen() {
    var pr = progress(), ti = todayIndex(), ds = days();
    var h = '';
    h += '<div class="rdp-c" style="text-align:center;background:linear-gradient(135deg,var(--teal-tint),var(--card))">' +
      '<div style="font-size:11.5px;color:var(--muted);font-weight:700">بسم الله الرحمن الرحيم</div>' +
      '<div style="font-size:22px;font-weight:800;color:var(--ink);margin-top:6px">رمضان كريم</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--teal);margin-top:2px">خطة رمضان</div>' +
      '<div style="font-size:11.5px;color:var(--muted);font-weight:700;margin-top:5px">خطة عبادة وتنظيم لثلاثين يومًا · قرآن · قيام · صيام · صدقة</div>' +
      '<div style="font-size:11.5px;color:var(--muted);font-weight:700;margin-top:3px">' +
      (ds.length ? 'رمضان ' + an((function () { try { return App.rdHijri ? App.rdHijri() : 1448; } catch (e) { return 1448; } })()) + ' هـ · ' + an(ds[0].date.getFullYear()) + ' م' : '') + '</div></div>';

    h += '<div class="rdp-c"><h3>تقدّم الشهر</h3><p>' + (ti ? 'النهاردة اليوم ' + an(ti) + ' من ' + an(pr.n) : 'لسه رمضان ما بدأش') + '</p>';
    h += F.map(function (f) {
      var v = pr.c[f[0]], pct = pr.n ? Math.round(v * 100 / pr.n) : 0;
      return '<div class="rdp-kv"><span>' + f[1] + '</span><b>' + an(v) + ' من ' + an(pr.n) + '</b></div>' +
        '<div class="rdp-bar"><i style="width:' + pct + '%"></i></div>';
    }).join('');
    h += '</div>';

    if (ti) {
      var ks0 = khatmaStats();
      h += '<div class="rdp-c" style="border-color:var(--teal)"><h3>النهاردة · اليوم ' + an(ti) + ' من ' + an(pr.n) + '</h3>' +
        '<p>' + dateLabel((dayInfo(ti) || {}).date || new Date()) + ' · ' + kRangeLabel(ks0.td.from, ks0.td.to) + ' · ' + KHATMA[juzOf(ks0.td.from).juz - 1][0] + '</p>' +
        '<div class="rdp-grid">' + F.map(function (f) { return chk('days.' + ti + '.' + f[0], f[1]); }).join('') + '</div>' +
        '<div style="margin-top:6px">' + behindLine(ks0) + '</div>' +
        '<button class="rdp-go" data-act="rdpSec" data-arg="' + arg(['day']) + '">افتح صفحة اليوم</button></div>';
    } else {
      var ds0 = days(), first0 = ds0.length ? ds0[0] : null;
      var left = 0;
      if (first0) {
        var t0 = new Date();
        left = Math.ceil((new Date(first0.date.getFullYear(), first0.date.getMonth(), first0.date.getDate()) - new Date(t0.getFullYear(), t0.getMonth(), t0.getDate())) / 86400000);
      }
      h += '<div class="rdp-c" style="border-color:var(--teal)"><h3>' +
        (left > 0 ? 'فاضل ' + an(left) + ' يوم على رمضان' : (first0 ? 'رمضان بدأ' : 'جدول أم القرى مش محمّل')) + '</h3>' +
        '<p>' + (first0 ? 'أول يوم: ' + dateLabel(first0.date) + ' · ' + an(ds0.length) + ' يوم' : 'مش قادر أحدد أيام رمضان') + '</p>' +
        '<button class="rdp-go" data-act="rdpSec" data-arg="' + arg(['day']) + '">افتح صفحة اليوم الأول</button></div>';
    }
    h += '<div class="rdp-c" style="cursor:pointer" data-act="rdpSec" data-arg="' + arg(['table']) + '">' +
      '<h3>جدول أيام رمضان</h3><p>صيام · قيام · ورد · صدقة: علامة واحدة في كل خانة تكفي</p></div>';

    /* إهداء ودعاء */
    h += '<div class="rdp-c"><h3>إهداء ودعاء</h3>' +
      '<p>إلى كل قلب ينتظر رمضان بشوق، وكل نفس تريد أن تبدأ من جديد.</p>' +
      '<div class="rdp-t">هذه الخطة ليست حسابًا تحاسب عليه نفسك، بل رفيقة لثلاثين يومًا: دوّن فيها ما تستطيع، واترك ما عجز عنه يومك، وابدأ من حيث توقفت.</div>' +
      '<div class="rdp-t" style="margin-top:9px;color:var(--teal)">اللهم اجعل هذا الشهر بدايةً لا نعود بعدها إلى ما كنّا عليه.</div>' +
      '<div style="margin-top:10px">' + ayah(2, 185) + '</div>' +
      '<div class="rdp-t" style="margin-top:10px;text-align:center">اللهم أعني على ذكرك وشكرك وحسن عبادتك</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه أبو داود، وصححه الألباني</div></div>';

    /* كيف تستخدم الخطة */
    h += '<div class="rdp-c"><h3>كيف تستخدم الخطة</h3><p>خمس خطوات، ودقيقتان كل يوم</p><ul class="rdp-steps">' +
      [['ابدأ بخطة الختمة', 'حدّد وقتًا ثابتًا لوردك اليومي، واكتب في صفحة الختمة الجزء الذي ستقرأه كل يوم.'],
       ['سجّل يومك في جدول الثلاثين', 'صيام، قيام، ورد، صدقة: علامة واحدة في كل خانة تكفي، ودقيقة واحدة من وقتك.'],
       ['افتح صفحة اليوم في المساء', 'اكتب وردك وصلواتك وأذكارك، وما تعلمته، ودعوة واحدة تدعو بها.'],
       ['لا تنسَ العشر الأواخر', 'من الليلة الحادية والعشرين انتقل إلى صفحتها، وعلّم الليالي الوترية.'],
       ['راجع أسبوعك كل جمعة', 'أربع وقفات في الشهر، ثم اختم بصفحة العيد: تكبير، وتهنئة، ودعاء.']]
        .map(function (s, i) {
          return '<li><span class="n">' + an(i + 1) + '</span><span class="x"><b>' + s[0] + '</b><span>' + s[1] + '</span></span></li>';
        }).join('') +
      '</ul><div class="rdp-tj" style="margin-top:8px">الخطة للمساعدة لا للمحاسبة: ما فاتك يُقضى، وما أتممته يُشكر.</div></div>';
    h += '<div class="rdp-c" style="cursor:pointer" data-act="rdpResetAsk">' +
      '<h3 style="font-size:13px;color:#B4443A">تصفير خطة الشهر</h3>' +
      '<p style="margin:0">يمسح كل العلامات والكتابة عشان تبدأ من جديد في رمضان اللي بعده.</p></div>';
    return h;
  }

  /* ---------- ٢. الختمة ---------- */
  function khatmaScreen() {
    var st = khatmaStats(), ks = st.ks, td = st.td;
    var h = '<div class="rdp-c"><h3>جدول ختم القرآن</h3><p>اختار عدد الختمات والخطة كلها بتتحسب عليه · ' + copiesLabel(ks.N) + '</p>' +
      '<div class="rdp-sel">' + khatmaOpts().map(function (o) {
        return '<button class="' + (o.n === ks.N ? 'on' : '') + '" data-act="rdpKhatmaPick" data-arg="[' + o.i + ']">' + copiesLabel(o.n) + '</button>';
      }).join('') + '</div>' +
      '<div class="rdp-has">' +
      '<div class="rdp-has-l">حسنات ' + copiesLabel(ks.N) + ' — تقريبًا</div>' +
      '<div class="rdp-has-v">حوالي ' + fmtNum(ks.N * H_PER_KHATMA) + ' حسنة</div>' +
      '<div class="rdp-has-s">منها اللي قرأته: ' + (st.doneJuz ? ('حوالي ' + fmtNum(st.doneJuz * H_PER_JUZ) + ' حسنة (' + an(st.doneJuz) + ' من ' + an(ks.total) + ' جزء)') : 'لسه مفيش') + '</div>' +
      '<div class="rdp-has-n">الأساس: حديث ابن مسعود «مَن قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها، لا أقول الم حرف، ولكن ألف حرف ولام حرف وميم حرف» — رواه الترمذي وصححه الألباني · عدد حروف القرآن ٣٢٣٬٦٧١ · الرقم تقريبي لأن عدد الحروف مختلف فيه.</div>' +
      '</div>' +
      '<div class="rdp-grid" style="margin-top:10px">' +
      tile('إجمالي الأجزاء', an(ks.total)) +
      tile('كل يوم', an(ks.base) + (ks.extra ? '–' + an(ks.base + 1) : '') + ' جزء') +
      tile('اللي خلصته', an(st.doneJuz) + ' من ' + an(ks.total)) +
      tile('الأيام', an(ks.D) + ' يوم') +
      '</div>' +
      '<div class="rdp-bar" style="margin-top:9px"><i style="width:' + (ks.total ? Math.round(st.doneJuz * 100 / ks.total) : 0) + '%"></i></div>' +
      '<div class="rdp-tj" style="margin-top:8px">ده نفس إعداد «جدول ختم القرآن» في قسم القرآن — إعداد واحد بيتزامن في الاتجاهين.</div>' +
      ayah(73, 4) + '</div>';

    h += '<div class="rdp-c" style="border-color:var(--teal)"><h3>المطلوب النهاردة · اليوم ' + an(st.day) + '</h3>' +
      '<p>' + kRangeLabel(td.from, td.to) + ' · ' + KHATMA[juzOf(td.from).juz - 1][0] + '</p>' +
      behindLine(st) +
      '<div class="rdp-grid" style="margin-top:9px">' + chk('khatma.done.' + st.day, 'تم ورد النهاردة') + '</div></div>';

    h += '<div class="rdp-c"><h3>ورد كل يوم</h3><p>علّم اليوم لما تخلص ورده · ' + an(ks.D) + ' يوم</p>';
    for (var d = 1; d <= ks.D; d++) {
      var row = ks.days[d - 1], on = !!getVal('khatma.done.' + d, false);
      h += '<div class="rdp-row' + (on ? ' on' : '') + '">' +
        '<span class="rdp-dn">' + an(d) + '</span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:800;color:var(--ink)">' + kRangeLabel(row.from, row.to) + '</div>' +
        '<div style="font-size:10.5px;color:var(--muted);font-weight:700">' + an(row.count) + ' جزء · يبدأ من ' + KHATMA[juzOf(row.from).juz - 1][0] + ' ' + KHATMA[juzOf(row.from).juz - 1][1] + '</div></div>' +
        '<button class="rdp-cell' + (on ? ' on' : '') + '" style="flex:none;width:56px" data-act="rdpT" data-arg="' + arg(['khatma.done.' + d]) + '">' + (on ? 'تم' : '') + '</button></div>';
    }
    h += '<div class="rdp-tj" style="margin-top:9px">إن فاتك يوم: اقرأ ورد اليوم اللي بعده مع ورد اليوم اللي فاتك حتى تلحق.</div></div>';
    return h;
  }

  /* ---------- ٣. جدول الثلاثين ---------- */
  function tableScreen() {
    var n = len(), ti = todayIndex(), pr = progress();
    var h = '<div class="rdp-c"><h3>جدول أيام رمضان</h3><p>صيام · قيام · ورد القرآن · صدقة — اضغط على العلامة لتعلّمها، وكل حاجة بتتحفظ لوحدها</p>' +
      '<div class="rdp-grid" style="margin-top:6px">' + F.map(function (f) {
        var v = pr.c[f[0]], pct = n ? Math.round(v * 100 / n) : 0;
        return '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
          '<div style="font-size:10px;color:var(--muted);font-weight:700">' + f[1] + '</div>' +
          '<div style="font-size:13px;font-weight:800;color:var(--ink)">' + an(v) + ' من ' + an(n) + '</div>' +
          '<div class="rdp-bar"><i style="width:' + pct + '%"></i></div></div>';
      }).join('') + '</div></div>';
    h += '<div class="rdp-c" style="padding:10px 11px">';
    h += '<div style="display:flex;gap:8px;padding:2px 0 4px"><span style="width:24px"></span>' +
      F.map(function (f) {
        return '<span style="flex:1;text-align:center;font-size:10px;font-weight:800;color:var(--muted)">' + f[1].replace('ورد القرآن', 'ورد') + '</span>';
      }).join('') + '</div>';
    for (var d = 1; d <= n; d++) {
      var info = dayInfo(d);
      h += '<div class="rdp-row' + (d === ti ? ' on' : '') + '">' +
        '<span class="rdp-dn">' + an(d) + '</span>' +
        F.map(function (f) {
          var on = !!getVal('days.' + d + '.' + f[0], false);
          return '<button class="rdp-cell' + (on ? ' on' : '') + '" data-act="rdpT" data-arg="' + arg(['days.' + d + '.' + f[0]]) + '" aria-label="' + f[1] + '">' + (on ? '✓' : '') + '</button>';
        }).join('') + '</div>';
      h += '<div style="display:flex;gap:7px;align-items:center;padding:0 0 7px">' +
        '<input class="rdp-note" type="text" value="' + esc(getVal('days.' + d + '.note', '')) + '" placeholder="ملاحظة اليوم ' + an(d) + '…" ' +
        'oninput="App.rdpSet(\'days.' + d + '.note\', this.value)">' +
        (info ? '<span style="font-size:10px;color:var(--muted);font-weight:700;white-space:nowrap">' + an(info.d) + ' ' + MON[info.m - 1] + '</span>' : '') +
        '</div>';
    }
    h += '</div><div class="rdp-tj" style="padding:0 4px">الليالي الوترية: ' + [29, 27, 25, 23, 21].map(an).join(' · ') + ' — علّمها في خانة القيام.</div>';
    return h;
  }

  /* ---------- ٤. صفحة اليوم ---------- */
  function dayScreen() {
    var n = curDay(), info = dayInfo(n), N = len();
    var P2 = 'pages.' + n + '.';
    var h = '<div class="rdp-c"><h3>اليوم ' + an(n) + ' من ' + an(N) + '</h3>' +
      '<p>' + (info ? dateLabel(info.date) + ' · ' + an(n) + ' رمضان' : '') + '</p>' +
      '<div style="display:flex;gap:7px">' +
      '<button class="btn-line" style="flex:1;padding:10px 6px;font-size:12px" data-act="rdpDay" data-arg="[-1]"' + (n <= 1 ? ' disabled' : '') + '>السابق</button>' +
      '<button class="btn-line" style="flex:1;padding:10px 6px;font-size:12px" data-act="rdpToday">النهاردة</button>' +
      '<button class="btn-line" style="flex:1;padding:10px 6px;font-size:12px" data-act="rdpDay" data-arg="[1]"' + (n >= N ? ' disabled' : '') + '>التالي</button>' +
      '</div></div>';

    /* ورد القرآن */
    h += '<div class="rdp-c"><h3>ورد القرآن</h3><p>الجزء المقرر عليك في اليوم ' + an(n) + '</p>' +
      '<div class="rdp-grid">' +
      '<div><label class="rdp-lab">من سورة</label>' + inp(P2 + 'qFromS', 'البقرة') + '</div>' +
      '<div><label class="rdp-lab">آية</label>' + inp(P2 + 'qFromA', '١٤٢', 'text') + '</div>' +
      '<div><label class="rdp-lab">إلى سورة</label>' + inp(P2 + 'qToS', 'البقرة') + '</div>' +
      '<div><label class="rdp-lab">آية</label>' + inp(P2 + 'qToA', '٢٥٢', 'text') + '</div>' +
      '</div><div class="rdp-grid" style="margin-top:9px">' +
      chk(P2 + 'qDone', 'تم الورد') + chk(P2 + 'qMasjid', 'قرأته في المسجد') +
      '</div></div>';

    /* الختمة */
    var kst = khatmaStats(), ktd = kst.ks.days[Math.min(n, kst.ks.D) - 1];
    h += '<div class="rdp-c"><h3>الختمة</h3><p>' + kRangeLabel(ktd.from, ktd.to) + ' · يبدأ من ' + KHATMA[juzOf(ktd.from).juz - 1][0] + ' ' + KHATMA[juzOf(ktd.from).juz - 1][1] + '</p>' +
      '<div class="rdp-grid">' + chk('khatma.done.' + Math.min(n, kst.ks.D), 'تم ورد اليوم') + '</div>' +
      '<div style="margin-top:6px">' + behindLine(kst) + '</div>' +
      '</div>';

    /* الصلوات */
    h += '<div class="rdp-c"><h3>الصلوات</h3><p>علّم اللي صليته في وقته</p><div class="rdp-grid">' +
      PRAY.map(function (p) { return chk(P2 + 'p_' + p[0], p[1]); }).join('') +
      chk(P2 + 'sunan', 'السنن الرواتب') + chk(P2 + 'nightQiyam', 'قيام الليل') +
      '</div></div>';

    /* الأذكار */
    h += '<div class="rdp-c"><h3>أذكار</h3><div class="rdp-grid">' +
      chk(P2 + 'adhS', 'أذكار الصباح') + chk(P2 + 'adhM', 'أذكار المساء') +
      chk(P2 + 'istighfar', 'استغفار ١٠٠') + chk(P2 + 'salawat', 'صلاة على النبي ١٠٠') +
      '</div><label class="rdp-lab">غير ذلك</label>' + inp(P2 + 'adhOther', 'أذكار أخرى قلتها') + '</div>';

    /* ما تعلمته + دعوة اليوم */
    h += '<div class="rdp-c"><h3>ما تعلمته اليوم</h3>' + ta(P2 + 'learned', 'حاجة اتعلمتها من آية أو حديث أو موقف…', 3) + '</div>';
    h += '<div class="rdp-c"><h3>دعوة اليوم</h3>' + ta(P2 + 'dua', 'دعوة واحدة تدعو بها…', 3) + '</div>';
    h += '<div class="rdp-c"><h3>ملاحظات</h3>' + ta(P2 + 'notes', 'خواطر اليوم، وحاجة تحب تصلحها…', 3) + '</div>';

    return h;
  }

  /* ---------- ٦. العشر الأواخر ---------- */
  function tenScreen() {
    var N = len(), start = Math.max(21, N - 9);
    var h = '<div class="rdp-c"><h3>العشر الأواخر</h3><p>من الليلة ' + an(start) + ' إلى ' + an(N) + ' · الليالي الوترية معلّمة</p>' + ayah(97, 1) + '</div>';
    for (var n = start; n <= N; n++) {
      var odd = n % 2 === 1, P2 = 'nights.' + n + '.', info = dayInfo(n);
      var on = !!getVal(P2 + 'qiyam', false);
      h += '<div class="rdp-c"' + (odd ? ' style="border-color:var(--teal)"' : '') + '>' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px">' +
        '<span class="rdp-imn">' + an(n) + '</span>' +
        '<span style="flex:1;min-width:0;font-size:12.5px;font-weight:800;color:var(--ink)">ليلة ' + an(n) + (odd ? ' · وترية' : '') +
        (info ? '<span style="display:block;font-size:10.5px;color:var(--muted);font-weight:700">' + dateLabel(info.date) + '</span>' : '') + '</span>' +
        (on ? '<span class="rdp-badge">قمت</span>' : '') + '</div>' +
        '<div class="rdp-grid">' + chk(P2 + 'qiyam', 'قيام') + chk(P2 + 'wird', 'ورد القرآن') +
        chk(P2 + 'sadaqa', 'صدقة') + chk(P2 + 'duaDone', 'دعاء') + '</div>' +
        '<label class="rdp-lab">أفضل ما كان فيها</label>' + inp(P2 + 'best', 'أحسن حاجة حصلت في الليلة دي') +
        '<label class="rdp-lab">دعاء الليلة</label>' + ta(P2 + 'dua', 'دعاء ليلة القدر…', 2) + '</div>';
    }
    h += '<div class="rdp-c"><h3>دعاء ليلة القدر</h3>' +
      '<div class="rdp-t" style="text-align:center;font-size:14px">اللهم إنك عفو تحب العفو فاعف عني</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه الترمذي، وقال: حديث حسن صحيح · يُقال في ليلة القدر</div></div>';
    return h;
  }

  /* ---------- ٧. دعواتي ---------- */
  function duaScreen() {
    var h = '<div class="rdp-c"><h3>دعواتي في رمضان</h3><p>أربعة أبواب، ودعوات مأثورة</p></div>';
    h += [['dua.nafsi', 'لنفسي'], ['dua.ahli', 'لأهلي'], ['dua.asdiqai', 'لأصدقائي'], ['dua.umma', 'للأمة']].map(function (x) {
      return '<div class="rdp-c"><h3 style="font-size:13.5px">' + x[1] + '</h3>' + ta(x[0], 'اكتب دعواتك…', 3) + '</div>';
    }).join('');
    h += '<div class="rdp-c"><h3>أدعية مأثورة</h3>' +
      '<div class="rdp-t" style="text-align:center;font-size:14px">اللهم إنك عفو تحب العفو فاعف عني</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه الترمذي، وقال: حديث حسن صحيح · يُقال في ليلة القدر</div>' +
      '<div style="height:10px"></div>' +
      '<div class="rdp-t" style="text-align:center;font-size:14px">اللهم أعني على ذكرك وشكرك وحسن عبادتك</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه أبو داود، وصححه الألباني · يُقال دُبُر كل صلاة</div>' +
      '<div style="height:10px"></div>' +
      '<div class="rdp-t" style="text-align:center;font-size:14px">ذهب الظمأ وابتلّت العروق وثبت الأجر إن شاء الله</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه أبو داود، وحسّنه الألباني · يُقال عند الإفطار</div>' +
      '<div style="height:12px"></div>' + ayah(2, 201) + '</div>';
    return h;
  }

  /* ---------- ٨. سجل الصدقة ---------- */
  function sadaqaScreen() {
    var p = P(), total = 0, fitr = 0;
    p.sadaqa.forEach(function (x) { total += +x.amount || 0; if (x.type === 'fitr') fitr += +x.amount || 0; });
    var ty = ['sadaqa', 'iftar', 'fitr'], tl = { sadaqa: 'صدقة', iftar: 'إفطار صائم', fitr: 'زكاة الفطر' };
    var cur = tl[getVal('sadType', 'sadaqa')] ? getVal('sadType', 'sadaqa') : 'sadaqa';
    var h = '<div class="rdp-c"><h3>سجل الصدقة</h3><p>ما أنفقته، ولمن، وأثره في قلبك</p>' +
      '<div class="rdp-t" style="font-size:13px;text-align:center">كان رسول الله ﷺ أجود الناس، وكان أجود ما يكون في رمضان</div>' +
      '<div class="rdp-tj" style="text-align:center">رواه البخاري</div>' +
      '<div class="rdp-kv"><span>إجمالي ما أنفقته في الشهر</span><b>' + (total ? an(Math.round(total)) + ' جنيه' : 'لسه مفيش') + '</b></div>' +
      '<div class="rdp-kv"><span>منها زكاة الفطر</span><b>' + (fitr ? an(Math.round(fitr)) + ' جنيه' : 'لسه مفيش') + '</b></div>' +
      '<div class="rdp-tj">سجّل كل صدقة، صغيرة أو كبيرة، واكتب لمن كانت.</div></div>';
    h += '<div class="rdp-c"><h3 style="font-size:13.5px">سجّل صدقة</h3>' +
      '<div class="rdp-grid" style="margin-bottom:2px">' + ty.map(function (k) {
        return '<button class="rdp-chk' + (cur === k ? ' on' : '') + '" data-act="rdpSadType" data-arg="' + arg([k]) + '">' +
          '<i>' + (cur === k ? '✓' : '') + '</i><span>' + tl[k] + '</span></button>';
      }).join('') + '</div>' +
      '<div class="rdp-grid"><div><label class="rdp-lab">المبلغ</label><input class="rdp-in" type="number" inputmode="numeric" id="rdpSadAmt" placeholder="١٠٠"></div>' +
      '<div><label class="rdp-lab">لمن</label><input class="rdp-in" type="text" id="rdpSadWho" placeholder="محتاج · جار · صندوق"></div></div>' +
      '<label class="rdp-lab">ملاحظة</label><input class="rdp-in" type="text" id="rdpSadNote" placeholder="اختياري">' +
      '<button class="rdp-go" data-act="rdpSadAdd">إضافة</button></div>';
    if (!p.sadaqa.length) h += '<div class="rdp-c"><p style="margin:0">لسه مفيش صدقات مسجّلة.</p></div>';
    else {
      h += '<div class="rdp-c"><h3 style="font-size:13.5px">الصدقات المسجّلة</h3>';
      h += p.sadaqa.slice().reverse().map(function (x, i) {
        var idx = p.sadaqa.length - 1 - i;
        return '<div class="rdp-sad"><div class="l"><b>' + esc(x.who || tl[x.type] || 'صدقة') + '</b>' +
          '<span>' + esc(x.date || '') + (x.note ? ' · ' + esc(x.note) : '') + '</span></div>' +
          '<span class="a">' + an(Math.round(+x.amount || 0)) + '</span>' +
          '<button class="rdp-del" data-act="rdpSadDel" data-arg="' + arg([idx]) + '">حذف</button></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  /* ---------- ٩. مراجعة الأسبوع ---------- */
  function reviewScreen() {
    var WK = [['1', 'الأسبوع الأول', '١–٧'], ['2', 'الأسبوع الثاني', '٨–١٤'], ['3', 'الأسبوع الثالث', '١٥–٢١'], ['4', 'الأسبوع الرابع', '٢٢–٣٠']];
    var Q = [['a', 'ما أجمل ما كان فيه؟'], ['b', 'ما الذي فاتني وأريد قضاءه؟'], ['c', 'ما خطتي للأسبوع القادم؟']];
    var pr = progress(), ks = khatmaStats(), sad = P().sadaqa.length, sadT = 0;
    P().sadaqa.forEach(function (x) { sadT += +x.amount || 0; });
    var h = '<div class="rdp-c"><h3>حصيلة الشهر</h3><p>أرقام بتتحسب لوحدها من اللي علّمته</p>' +
      '<div class="rdp-grid">' +
      F.map(function (f) {
        return '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
          '<div style="font-size:10px;color:var(--muted);font-weight:700">' + f[1] + '</div>' +
          '<div style="font-size:13px;font-weight:800;color:var(--ink)">' + an(pr.c[f[0]]) + ' من ' + an(pr.n) + '</div></div>';
      }).join('') +
      '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">حسنات (تقريبًا)</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--teal)">' + (ks.doneJuz ? fmtNum(ks.doneJuz * H_PER_JUZ) : 'مفيش') + '</div>' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">من ' + fmtNum(ks.ks.N * H_PER_KHATMA) + '</div></div>' +
      '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">أجزاء الختمة</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--ink)">' + an(ks.doneJuz) + ' من ' + an(ks.ks.total) + '</div>' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">' + copiesLabel(ks.ks.N) + '</div></div>' +
      '<div style="background:var(--field);border:1px solid var(--line);border-radius:11px;padding:7px 8px">' +
      '<div style="font-size:10px;color:var(--muted);font-weight:700">الصدقات</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--ink)">' + (sad ? an(sad) + ' صدقة' : 'مفيش') + '</div>' +
      (sadT ? '<div style="font-size:10px;color:var(--muted);font-weight:700">' + an(Math.round(sadT)) + ' جنيه</div>' : '') + '</div>' +
      '</div></div>';
    h += '<div class="rdp-c"><h3>مراجعة الأسبوع</h3><p>أربع وقفات في الشهر</p></div>';
    h += WK.map(function (w) {
      return '<div class="rdp-c"><h3 style="font-size:13.5px">' + w[1] + ' · ' + w[2] + '</h3>' +
        Q.map(function (q) {
          return '<label class="rdp-lab">' + q[1] + '</label>' + ta('rev.' + w[0] + '.' + q[0], '', 2);
        }).join('') + '</div>';
    }).join('');
    h += '<div class="rdp-c"><h3>خلاصة الشهر</h3>' +
      '<label class="rdp-lab">أكبر درس تعلمته</label>' + ta('rev.sum.lesson', '', 2) +
      '<label class="rdp-lab">عبادة أريد أن أستمر عليها</label>' + ta('rev.sum.habit', '', 2) +
      '<label class="rdp-lab">دعوة ألححت بها</label>' + ta('rev.sum.dua', '', 2) + '</div>';
    return h;
  }

  /* ---------- ١٠. ليلة العيد والعيد ---------- */
  function eidScreen() {
    var h = '<div class="rdp-c"><h3>ليلة العيد والعيد</h3><p>ختام ثلاثين يومًا</p>' +
      '<div class="rdp-t" style="text-align:center;font-size:14px;line-height:2.2">الله أكبر الله أكبر، لا إله إلا الله<br>والله أكبر الله أكبر، ولله الحمد</div>' +
      '<div class="rdp-tj" style="text-align:center">تكبيرات العيد</div></div>';
    h += '<div class="rdp-c"><h3 style="font-size:13.5px">ليلة العيد</h3><div class="rdp-grid">' +
      chk('eid.n.zakat', 'إخراج زكاة الفطر') + chk('eid.n.takbir', 'التكبير') +
      chk('eid.n.sila', 'صلة الرحم') + chk('eid.n.afw', 'العفو عمّن أساء') + '</div></div>';
    h += '<div class="rdp-c"><h3 style="font-size:13.5px">العيد</h3><div class="rdp-grid">' +
      chk('eid.d.salah', 'صلاة العيد') + chk('eid.d.tahnia', 'التهنئة') +
      chk('eid.d.arham', 'صلة الأرحام') + chk('eid.d.sadaqa', 'صدقة العيد') + '</div></div>';
    h += '<div class="rdp-c">' + ayah(2, 127) +
      '<div class="rdp-t" style="text-align:center;margin-top:10px;font-size:15px;color:var(--teal)">عيدكم مبارك</div>' +
      '<div class="rdp-tj" style="text-align:center">تقبّل الله منا ومنكم صالح الأعمال</div>' +
      '<label class="rdp-lab">ملاحظات العيد</label>' + ta('eid.notes', '', 3) + '</div>';
    return h;
  }

  /* ---------- ١١. صفحات حرة ---------- */
  function freeScreen() {
    var h = '<div class="rdp-c"><h3>صفحات حرة</h3><p>مساحة لك: خاطرة، أو دعاء، أو قائمة</p></div>';
    for (var i = 1; i <= 7; i++) {
      h += '<div class="rdp-c"><h3 style="font-size:13.5px">صفحة ' + an(i) + '</h3>' + ta('free.' + i, 'اكتب هنا…', 4) + '</div>';
    }
    return h;
  }

  /* ---------- الشاشة ---------- */
  App.screens.ramadanplanner = function () {
    var el = document.getElementById('s-ramadanplanner');
    if (!el) return;
    var k = sec(), hy = 1448;
    try { hy = App.rdHijri ? App.rdHijri() : 1448; } catch (e) {}
    var body = k === 'khatma' ? khatmaScreen()
      : k === 'table' ? tableScreen()
        : k === 'day' ? dayScreen()
            : k === 'ten' ? tenScreen()
              : k === 'dua' ? duaScreen()
                : k === 'sadaqa' ? sadaqaScreen()
                  : k === 'review' ? reviewScreen()
                    : k === 'eid' ? eidScreen()
                      : k === 'free' ? freeScreen()
                        : homeScreen();
    el.innerHTML = hdr('رمضان ' + an(hy) + ' هـ') + nav(k) + body + '<div style="height:14px"></div>';
  };

  /* ---------- الأفعال ---------- */
  App.rdpSet = function (path, v) { setVal(path, String(v == null ? '' : v)); save(); };
  App.rdpT = function (path) { setVal(path, !getVal(path, false)); save(); try { A.render(); } catch (e) {} };
  App.action('rdpT', function (a) { var v = A.arg1(a); App.rdpT(Array.isArray(v) ? v[0] : v); });
  App.rdpDay = function (delta) {
    var n = curDay() + (+delta || 0), N = len();
    if (n < 1) n = 1; if (n > N) n = N;
    setVal('cur', n); save(); try { A.render(); } catch (e) {}
  };
  App.action('rdpDay', function (a) {
    var v = A.arg1(a);
    App.rdpDay(Array.isArray(v) ? v[0] : v);
  });
  App.rdpToday = function () {
    var t = todayIndex();
    if (!t) { try { A.toast('النهاردة مش جوه أيام رمضان'); } catch (e) {} return; }
    setVal('cur', t); save(); try { A.render(); } catch (e) {}
  };
  App.action('rdpToday', function () { App.rdpToday(); });
  App.rdpSadAdd = function () {
    var a = document.getElementById('rdpSadAmt'), w = document.getElementById('rdpSadWho'), nt = document.getElementById('rdpSadNote');
    var amt = a ? +a.value || 0 : 0, who = w ? String(w.value || '').trim() : '', note = nt ? String(nt.value || '').trim() : '';
    if (!amt && !who) { try { A.toast('اكتب المبلغ أو الجهة الأول'); } catch (e) {} return; }
    P().sadaqa.push({ amount: amt, who: who, note: note, type: getVal('sadType', 'sadaqa'), date: A.ymd(new Date()) });
    save(); try { A.render(); A.toast('اتضافت'); } catch (e) {}
  };
  App.action('rdpSadAdd', function () { App.rdpSadAdd(); });
  App.rdpKhatmaPick = function (i) {
    var st = S(), opts = khatmaOpts();
    i = Math.round(+i);
    if (!(i >= 0 && i < opts.length)) return;
    if (!st.hifz || typeof st.hifz !== 'object') st.hifz = {};
    if (!st.hifz.khatma || typeof st.hifz.khatma !== 'object') st.hifz.khatma = { row: -1, log: {} };
    st.hifz.khatma.row = i;
    try { if (App.hzWirdSync) App.hzWirdSync(opts[i].n); } catch (e) {}
    save();
    try { A.render(); A.toast('خطة الختمة: ' + copiesLabel(opts[i].n) + ' — ' + an(30 * opts[i].n) + ' جزء'); } catch (e) {}
  };
  App.action('rdpKhatmaPick', function (a) { var v = A.arg1(a); App.rdpKhatmaPick(Array.isArray(v) ? v[0] : v); });
  App.rdpSadType = function (k) { setVal('sadType', String(k || 'sadaqa')); save(); try { A.render(); } catch (e) {} };
  App.action('rdpSadType', function (a) { var v = A.arg1(a); App.rdpSadType(Array.isArray(v) ? v[0] : v); });
  App.rdpResetAsk = function () {
    var h = '<h3>تصفير خطة الشهر</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.85;margin-bottom:10px">هيتشال كل اللي كتبته وعلّمته في خطة رمضان: الجدول، صفحة اليوم، الختمة، العشر الأواخر، دعواتي، الصدقة، المراجعة، العيد، والصفحات الحرة. الخطوة دي مش بترجع.</div>' +
      '<div class="sh-list"><button class="sh-row danger" data-act="rdpResetGo" data-arg="[]">' +
      '<span class="sh-row-ic">' + (A.IC.trash || '') + '</span><span class="sh-row-tx"><b>امسح كل حاجة</b><span>تبدأ من جديد</span></span></button></div>' +
      '<button class="sh-cancel" data-act="closeSheet" data-arg="[]">إلغاء</button>';
    A.openSheet(h);
  };
  App.action('rdpResetAsk', function () { App.rdpResetAsk(); });
  App.rdpResetGo = function () {
    var st = S();
    if (st.ramadan && typeof st.ramadan === 'object') st.ramadan.planner = {};
    save();
    try { A.closeSheet(); } catch (e) {}
    try { A.render(); A.toast('اتصفّرت الخطة'); } catch (e) {}
  };
  App.action('rdpResetGo', function () { App.rdpResetGo(); });
  App.rdpSadDel = function (i) {
    var p = P();
    i = +i;
    if (i >= 0 && i < p.sadaqa.length) { p.sadaqa.splice(i, 1); save(); try { A.render(); } catch (e) {} }
  };
  App.action('rdpSadDel', function (a) { var v = A.arg1(a); App.rdpSadDel(Array.isArray(v) ? v[0] : v); });
})();
