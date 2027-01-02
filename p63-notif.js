/* رفيق — إذن الإشعارات أول ما الصفحة تفتح.
   خالد: «خليه أول ما يفتح يطلب منه الأذونات حتى لو كان مسجل قبل كده».
   المتصفحات بتمنع ظهور الطلب من غير لمسة من المستخدم في حالات كتير،
   فبنطلب على طول، ولو الإذن فضل «default» بنعيد الطلب عند أول لمسة.
   لو رفض، بنعرض سطر واضح إنه يقدر يفعّلها من إعدادات المتصفح. */
(function () {
  if (window.__RAFIQ_NATIVE) return;              /* جوه التطبيق: الطبقة الأصلية مسؤولة */
  if (!('Notification' in window)) return;

  var HINT_KEY = 'rafiq-notif-hint';

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }

  /* سطر هادي تحت الصفحة: الإشعارات متوقفة وإزاي يفعّلها */
  function hint() {
    try {
      if (ls(HINT_KEY)) return;
      ls(HINT_KEY, '1');
      var d = document.createElement('div');
      d.id = 'rf-notif-hint';
      d.setAttribute('dir', 'rtl');
      d.style.cssText = 'position:fixed;inset-inline:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));' +
        'z-index:9998;background:#1b2333;color:#e8e2d4;border:1px solid rgba(201,169,97,.45);' +
        'border-radius:14px;padding:10px 12px;font:14px/1.6 system-ui,-apple-system,sans-serif;' +
        'box-shadow:0 6px 22px rgba(0,0,0,.35);display:flex;gap:10px;align-items:flex-start;';
      var t = document.createElement('div');
      t.style.cssText = 'flex:1';
      t.textContent = App.TX('الإشعارات متوقفة في المتصفح. لو عايز توصلها: اضغط على علامة القفل جنب العنوان ← الإشعارات ← سماح.', 'الإشعارات متوقفة. لو عايز توصلها: فعّلها من إعدادات التطبيق ← الإشعارات ← سماح.');
      var x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', 'اقفل');
      x.textContent = '×';
      x.style.cssText = 'background:none;border:0;color:#c9a961;font-size:20px;line-height:1;padding:0 2px;cursor:pointer;';
      x.onclick = function () { try { d.remove(); } catch (e) {} };
      d.appendChild(t);
      d.appendChild(x);
      (document.body || document.documentElement).appendChild(d);
      setTimeout(function () { try { d.remove(); } catch (e) {} }, 20000);
    } catch (e) {}
  }

  function afterPerm() {
    if (Notification.permission === 'denied') hint();
  }

  function ask() {
    if (Notification.permission !== 'default') { afterPerm(); return; }
    var C = window.RafiqClient;
    if (!C || !C.enablePush) return;
    try {
      var p = C.enablePush();
      if (p && p.then) p.then(afterPerm, afterPerm);
      else afterPerm();
    } catch (e) { afterPerm(); }
  }

  /* الطلب أول ما الصفحة تحمّل */
  setTimeout(ask, 700);

  /* لو المتصفح ما عرضش الطلب (محتاج لمسة من المستخدم)، بنعيده عند أول لمسة */
  function once() {
    window.removeEventListener('pointerdown', once, true);
    window.removeEventListener('keydown', once, true);
    setTimeout(ask, 250);
  }
  window.addEventListener('pointerdown', once, true);
  window.addEventListener('keydown', once, true);
})();
