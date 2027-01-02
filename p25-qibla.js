/* القبلة — شاشة مستقلة (التصميم ١: بوصلة الكعبة)
   ------------------------------------------------------------------
   • الشمال سهم واضح فوق الدايرة، والقوس الذهبي بيوضّح الزاوية من الشمال.
   • الكعبة في دايرة ذهبية، والإبرة بتشاور عليها.
   • الوردة (العلامات + سهم الشمال + القوس) بتلف عكس اتجاه الهاتف، والإبرة
     والكعبة بيتحركوا على اتجاه القبلة الحقيقي.
   • الشمال الحقيقي بس هو اللي ينفع للقبلة: deviceorientationabsolute هو
     المرجع، والحدث النسبي بيتسجّل لوحده عشان نقول للمستخدم إن القراءة تقديرية.
   • مفيش مؤقّت شغال على طول: الرسم بيحصل مع كل قراءة من الحساس + لما
     الشاشة تفتح.
*/
(function () {
  'use strict';
  var A = App._;
  var C = 120;              /* مركز الدايرة في الـ viewBox */

  var heading = null;       /* اتجاه الهاتف من الشمال الحقيقي */
  var pitch = null;         /* ميل الجهاز */
  var listening = false;
  var asked = false;
  var smooth = null;
  var absGot = false, relGot = false;

  function qibla() { try { return A.qiblaDeg(); } catch (e) { return 0; } }
  function cityName() { try { return A.city().n; } catch (e) { return ''; } }

  /* قوس الزاوية من الشمال لاتجاه القبلة */
  function arcPath(q) {
    var r = 78;
    var t = q * Math.PI / 180;
    var x = (C + r * Math.sin(t)).toFixed(1);
    var y = (C - r * Math.cos(t)).toFixed(1);
    var large = q > 180 ? 1 : 0;
    return 'M' + C + ' ' + (C - r) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x + ' ' + y;
  }

  function ticks() {
    var h = '';
    for (var i = 0; i < 72; i++) {
      var big = i % 18 === 0;          /* كل ٩٠ درجة */
      var mid = i % 6 === 0;           /* كل ٣٠ درجة */
      var len = big ? 13 : (mid ? 8 : 4);
      var w = big ? 2.4 : (mid ? 1.5 : 1);
      var north = i === 0;
      if (north) { len = 17; w = 2.8; }
      h += '<line x1="' + C + '" y1="' + (C - 94) + '" x2="' + C + '" y2="' + (C - 94 + len) + '" ' +
        'stroke="' + (north ? 'var(--ink)' : 'currentColor') + '" stroke-width="' + w + '" stroke-linecap="round" opacity="' +
        (north ? '1' : (big ? '.9' : (mid ? '.55' : '.3'))) + '" transform="rotate(' + (i * 5) + ' ' + C + ' ' + C + ')"/>';
    }
    return h;
  }

  function screenHTML() {
    var q = qibla();
    return '<div class="hdr"><div><div class="sub">' + A.esc(cityName()) + ' · ' + A.dateLabel() + '</div><h1>القبلة</h1></div>' +
      '<div class="round-btn">' + A.IC.chev + '</div></div>' +
      '<div class="card qib-card">' +
        '<div class="qib-dial">' +
          '<svg viewBox="0 0 240 240" width="240" height="240" role="img" aria-label="بوصلة القبلة">' +
            '<circle cx="120" cy="120" r="104" fill="var(--card)" stroke="var(--line2)" stroke-width="1.5"/>' +
            '<g id="qrose" style="color:var(--muted)">' + ticks() +
              '<text id="qlab" x="120" y="58" font-size="11" font-weight="700" fill="var(--muted)" text-anchor="middle">ش</text>' +
              '<path id="qarc" d="' + arcPath(q) + '" fill="none" stroke="#C9A227" stroke-width="2.4" ' +
                'stroke-linecap="round" stroke-dasharray="3 5" opacity=".6"/>' +
            '</g>' +
            '<line id="qneedle" x1="120" y1="120" x2="163.1" y2="164.6" stroke="var(--teal)" stroke-width="4" stroke-linecap="round"/>' +
            '<circle cx="120" cy="120" r="7" fill="var(--card)" stroke="var(--teal)" stroke-width="3"/>' +
            '<g id="qkaaba">' +
              '<circle cx="0" cy="0" r="20" fill="var(--card)" stroke="#C9A227" stroke-width="2.6"/>' +
              '<rect x="-13" y="-11" width="26" height="22" rx="3" fill="#14261F" stroke="#C9A227" stroke-width="1" opacity=".92"/>' +
              '<rect x="-13" y="-4.5" width="26" height="3.2" fill="#C9A227"/>' +
              '<rect x="-5.5" y="1.5" width="5.5" height="7.5" fill="#C9A227"/>' +
            '</g>' +
          '</svg>' +
        '</div>' +
        '<div class="qib-deg">' + A.arNum(Math.round(q)) + '<small>°</small></div>' +
        '<div class="qib-pill" id="qpill">جارٍ قراءة اتجاهك…</div>' +
        '<div class="qib-hint" id="qhint"></div>' +
        '<button class="btn-line" id="qenable" style="width:100%;margin-top:10px;display:none" ' +
          'data-act="qiblaAsk" data-arg="[]">شغّل البوصلة</button>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>إزاي تستخدمها</h3></div>' +
        '<div class="muted" style="font-size:12.5px;line-height:1.9">' +
          'شيل الهاتف أفقياً على إيدك، بعيد عن المعادن والحديد. لُف حول نفسك لحد ما الإبرة تشاور على الكعبة ' +
          'ويظهر «أنت في اتجاه القبلة». لو الجهاز مش بيقرا الشمال الحقيقي، هيقول لك إن القراءة تقديرية.' +
        '</div>' +
      '</div>' +
      '<div style="height:14px"></div>';
  }

  /* ---------- الرسم ---------- */
  function paint() {
    var q = qibla();
    var h = heading == null ? 0 : heading;
    var rel = ((q - h) % 360 + 360) % 360;
    var rose = document.getElementById('qrose');
    if (!rose) return;                       /* الشاشة مش مفتوحة */
    rose.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ' ' + C + ' ' + C + ')');
    /* حرف الشمال بيلف مع الوردة بس بيفضل واقف عشان يتقرا */
    var lab = document.getElementById('qlab');
    if (lab) lab.setAttribute('transform', 'rotate(' + h.toFixed(1) + ' ' + C + ' 58)');
    var t = rel * Math.PI / 180;
    var nd = document.getElementById('qneedle');
    if (nd) {
      nd.setAttribute('x2', (C + 62 * Math.sin(t)).toFixed(1));
      nd.setAttribute('y2', (C - 62 * Math.cos(t)).toFixed(1));
    }
    var kb = document.getElementById('qkaaba');
    if (kb) {
      kb.setAttribute('transform', 'translate(' + (C + 88 * Math.sin(t)).toFixed(1) + ' ' +
        (C - 88 * Math.cos(t)).toFixed(1) + ')');
    }
    var pill = document.getElementById('qpill');
    var hint = document.getElementById('qhint');
    var en = document.getElementById('qenable');
    var canAsk = false;
    try {
      canAsk = !!(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function');
    } catch (e) {}
    if (en) en.style.display = (heading == null && canAsk) ? '' : 'none';
    if (!pill || !hint) return;

    if (heading == null) {
      pill.className = 'qib-pill warn';
      pill.textContent = 'الاتجاه معروض من الشمال';
      hint.textContent = 'مفيش قراءة من حساس الاتجاه على الجهاز ده. القبلة على ' +
        A.arNum(Math.round(q)) + '° من الشمال — خُد الشمال من بوصلة واقف عليها، أو افتح التطبيق على موبايل فيه حساس.';
      return;
    }
    var off = ((q - h + 540) % 360) - 180;
    if (relGot && !absGot) {
      pill.className = 'qib-pill warn';
      pill.textContent = 'قراءة تقديرية';
      hint.textContent = App.TX('المتصفح مش بيقرا الشمال الحقيقي على الجهاز ده. القبلة على ', 'الجهاز مش بيقرا الشمال الحقيقي. القبلة على ') +
        A.arNum(Math.round(q)) + '° من الشمال، وميلك الحالي ' + A.arNum(Math.round(Math.abs(off))) + '° تقديرياً.';
      return;
    }
    var a = Math.abs(off);
    if (a < 4) {
      pill.className = 'qib-pill';
      pill.textContent = '✓ أنت في اتجاه القبلة';
    } else {
      pill.className = 'qib-pill warn';
      pill.textContent = 'لفّ ' + A.arNum(Math.round(a)) + '° ناحية ' + (off > 0 ? 'اليمين' : 'اليسار');
    }
    hint.textContent = 'القبلة من الشمال · ' + cityName() +
      (pitch != null ? ' · ميل الجهاز ' + A.arNum(Math.round(pitch)) + '°' : '');
  }

  /* ---------- الحساسات ---------- */
  function applyHeading(h) {
    if (h == null || isNaN(h)) return;
    smooth = smooth == null ? h : smooth + ((((h - smooth) % 360) + 540) % 360 - 180) * 0.25;
    heading = (smooth + 360) % 360;
  }

  function onAbsolute(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
    else if (typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
    if (h != null) { absGot = true; applyHeading(h); }
    if (typeof e.beta === 'number') pitch = Math.abs(e.beta) > 90 ? 180 - Math.abs(e.beta) : e.beta;
    paint();
  }

  function onRelative(e) {
    if (absGot) return;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
      relGot = false; applyHeading(e.webkitCompassHeading);
    } else if (typeof e.alpha === 'number') {
      relGot = true;
      applyHeading((360 - e.alpha) % 360);
    }
    if (typeof e.beta === 'number') pitch = Math.abs(e.beta) > 90 ? 180 - Math.abs(e.beta) : e.beta;
    paint();
  }

  function listen() {
    if (listening) return;
    listening = true;
    window.addEventListener('deviceorientationabsolute', onAbsolute, true);
    window.addEventListener('deviceorientation', onRelative, true);
  }

  function ask() {
    asked = true;
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (r) {
          if (r === 'granted') { listen(); A.toast('البوصلة شغالة — حرّك الهاتف'); paint(); }
          else A.toast(App.TX('المتصفح رفض إذن الحساسات — مش هقدر أقرأ اتجاهك', 'إذن الحساسات مرفوض — اسمح بيه من إعدادات التطبيق عشان أقرأ اتجاهك'));
        }).catch(function () { A.toast('تعذّر طلب إذن الحساسات'); });
        return;
      }
    } catch (e) {}
    listen();
    setTimeout(function () {
      if (heading == null) A.toast('الجهاز ده مش بيبعت اتجاه — الاتجاه معروض من الشمال');
      paint();
    }, 1200);
  }
  App.qiblaAsk = ask;

  /* ---------- الشاشة ---------- */
  function render() {
    var host = document.getElementById('s-qibla');
    if (!host) return;
    host.innerHTML = screenHTML();
    listen();
    paint();
  }

  App.screens.qibla = render;
})();
