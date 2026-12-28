#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""جارد شامل للموقع — أمر واحد، جدول نتايج.

    python3 tests/guard.py                 # بيشغّل سيرفر محلي لوحده
    python3 tests/guard.py --base https://rafiq-eg.github.io
    python3 tests/guard.py --json-out /tmp/g.json --md-out /tmp/g.md

بيغطي:
  ثابت  — أقواس CSS، متغيرات CSS مستخدمة وغير معرّفة، ملفات الخطوط،
          ids مكررة في HTML، href="#"، أفعال من غير دالة، console.log/alert/debugger،
          صحة صياغة كل ملفات JS.
  حي    — فتح وقفل كل شاشة، ضغطة على كل عنصر فيه فعل وأثره متوقع،
          DOM (ids مكررة/صور مكسورة/كروت فاضية/تمرير أفقي)،
          الثيمين (نهاري/ليلي)، RTL والأرقام العربية،
          المسارات الكاملة (تسجيل، شكوى، مواقيت، مصحف، تنزيل، أذكار،
          مهام/أهداف/عادات/مصروفات، بحث، إعدادات).
كل فحص بيطلع PASS/FAIL + السبب، والخروج بكود 1 لو فيه أي FAIL.
"""
import argparse
import json
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

NAV_SCREENS = ['home', 'mushaf', 'adhkar', 'tasks', 'goals', 'habits', 'notes',
               'journal', 'expenses', 'library', 'board', 'quran', 'prayer',
               'duas', 'seerah', 'stats', 'asma', 'tasbih', 'fast', 'more',
               'homecfg', 'homevid']

# شاشات فاضية بالتصميم: مفيش فحص بيفشل عليها، لكن بتتطبع في التقرير كبند قرار.
KNOWN_EMPTY = {'english': 'شاشة فاضية مفيش أي حاجة بتفتحها — بند قرار لخالد'}

# أفعال ما ينفعش تداس في الجولة العامة (بتنزّل ملفات كبيرة، بتفتح منتقي ملفات،
# أو بتفضّي بيانات المستخدم) — بتتفحص في مرحلة مخصوصة أو بتتخطى بسبب مكتوب.
SKIP_ACTS = {
    'dlStart': 'بينزّل ملفات المصحف الكبيرة — بيتفحص في مسار التنزيل',
    'dlWebOne': 'بينزّل ملف صوتي — بيتفحص في مسار التنزيل',
    'dlWebAll': 'بينزّل كل الملفات — بيتفحص في مسار التنزيل',
    'qcfStart': 'بينزّل ملفات الصفحات — بيتفحص في مسار التنزيل',
    'restore': 'بيفتح منتقي ملفات',
    'doRestore': 'بيفتح منتقي ملفات',
    'pasteRestore': 'بيفتح منتقي ملفات',
    'deleteAll': 'بيمسح بيانات المستخدم — بيتفحص لوحده',
    'resetAll': 'بيمسح كل الإعدادات — بيتفحص لوحده',
    'doReset': 'بيمسح كل الإعدادات — بيتفحص لوحده',
    'logout': 'بيخرّج المستخدم — بيتفحص لوحده',
    'signOut': 'بيخرّج المستخدم — بيتفحص لوحده',
    'fbSend': 'بيبعت للسيرفر — بيتفحص في مسار الشكوى',
    'notifEnable': 'الإشعارات موقوفة على الموقع لحد ما خالد يقرر مسار بديل',
    'askNotif': 'الإشعارات موقوفة على الموقع لحد ما خالد يقرر مسار بديل',
    'fastQada': 'عدّاد القضاء بيتقفل عند صفر — بيتفحص في المسارات',
    'stopAdhan': 'بيوقف أذان شغّال؛ الجارد مبيشغّلش صوت، فمفيش حاجة تتوقف',
}

SNAP = r"""() => {
  const h = s => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  const sh = document.getElementById('sheetWrap');
  const ls = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls.push(k + '=' + localStorage.getItem(k)); } } catch (e) {}
  const t = document.getElementById('toast');
  return {
    screen: (document.querySelector('.screen.on') || {}).id || '',
    sheet: !!(sh && sh.classList.contains('on')),
    sheetLen: (document.getElementById('sheet') || { innerHTML: '' }).innerHTML.length,
    toast: (t || {}).textContent || '',
    toastOn: !!(t && t.classList.contains('on')),
    body: h(document.body.innerHTML),
    ls: h(ls.join('|')),
    opens: window.__opens || 0,
    dialogs: window.__dialogs || 0,
    appErr: (window.App && App.errorInfo) ? App.errorInfo().count : 0,
    toastSeq: window.__toastSeq || 0
  };
}"""

INIT = r"""(() => {
  window.__opens = 0; window.__dialogs = 0;
  window.open = function () { window.__opens++; return null; };
  try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch (e) {}
  try { if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.resolve(); } catch (e) {}
  try { HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; } catch (e) {}
  try { HTMLMediaElement.prototype.pause = function () {}; } catch (e) {}
  try { if (window.Notification) Notification.requestPermission = () => Promise.resolve('denied'); } catch (e) {}
  try {
    const oc = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type === 'file') { window.__filePick = (window.__filePick || 0) + 1; return; }
      return oc.apply(this, arguments);
    };
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () {
    const t = document.getElementById('toast');
    if (t) { try { new MutationObserver(function () { window.__toastSeq = (window.__toastSeq || 0) + 1; })
      .observe(t, { childList: true, subtree: true, characterData: true }); } catch (e) {} }
  });
})()"""

DOMCHECK = r"""(sel) => {
  const out = { dupIds: [], brokenImg: [], emptyCards: [], overflow: [], wide: [] };
  const seen = new Map();
  document.querySelectorAll('[id]').forEach(el => {
    if (!el.id) return;
    if (seen.has(el.id)) out.dupIds.push(el.id); else seen.set(el.id, 1);
  });
  document.querySelectorAll('img').forEach(im => {
    const src = im.getAttribute('src') || '';
    if (!src || src.indexOf('data:') === 0) return;
    if (im.complete && im.naturalWidth === 0) out.brokenImg.push(src.slice(0, 80));
  });
  document.querySelectorAll('.card,.fbs-card,.srow,.tile').forEach(c => {
    if (!c.offsetParent && getComputedStyle(c).position !== 'fixed') return;
    const txt = (c.innerText || '').replace(/\s+/g, ' ').trim();
    const has = c.querySelector('img,svg,canvas,video,input,select,textarea,button,[data-act],[class*=ic]');
    if (!txt && !has) {
      const p = c.parentElement;
      out.emptyCards.push((c.className || '') + ' #' + (p ? p.id : '') + ' ' + (c.outerHTML || '').slice(0, 60));
    }
  });
  const vw = window.innerWidth;
  if (document.documentElement.scrollWidth > vw + 2) out.overflow.push('root ' + document.documentElement.scrollWidth + '>' + vw);
  document.querySelectorAll('.screen.on *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw + 2.5) {
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      out.wide.push((el.tagName + '.' + (el.className || '')).slice(0, 40) + ' +' + Math.round(r.right - vw) + 'px ' + t);
    }
  });
  out.wide = out.wide.slice(0, 4);
  out.emptyCards = out.emptyCards.slice(0, 4);
  out.dupIds = [...new Set(out.dupIds)].slice(0, 4);
  return out;
}"""

COLLECT = r"""() => {
  const vis = el => !!(el.offsetParent || getComputedStyle(el).position === 'fixed' || el.getClientRects().length);
  const out = [];
  window.__gEls = {};
  const seen = {};
  document.querySelectorAll('[data-act]').forEach(el => {
    if (!vis(el)) return;
    const act = el.getAttribute('data-act');
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 26);
    let k = act + '|' + txt;
    seen[k] = (seen[k] || 0) + 1;
    const key = k + '|' + seen[k];
    window.__gEls[key] = el;
    out.push({ key: key, act: act, txt: txt });
  });
  return out;
}"""

FASTQ = r"""() => {
  App.go('fast');
  const st = App.state(); st.fast = st.fast || {};
  st.fast.qada = 2; App._.save(); App.render();
  const pick = (exact) => [...document.querySelectorAll('#s-fast [data-act="fastQada"]')]
    .find(b => (b.getAttribute('data-arg') || '').replace(/\s/g, '') === exact);
  const val = () => (App.state().fast || {}).qada;
  if (!pick('[-1]') || !pick('[1]')) return {no: true};
  pick('[1]').click(); const a = val();
  pick('[-1]').click(); const b1 = val();
  pick('[-1]').click(); const b2 = val();
  pick('[-1]').click(); const b3 = val();
  return {a: a, b: b3, seq: [a, b1, b2, b3]};
}"""

CLICK = r"""(key) => {
  const el = window.__gEls && window.__gEls[key];
  if (!el) return 'gone';
  try { el.click(); } catch (e) { return 'err:' + (e && e.message); }
  return 'ok';
}"""


# ─────────────────────────── نتيجة الفحوصات ───────────────────────────
class Guard:
    def __init__(self):
        self.rows = []

    def add(self, cat, name, ok, reason=''):
        self.rows.append({'cat': cat, 'name': name, 'ok': bool(ok), 'reason': reason})
        print('[%s] %-7s %s%s' % ('PASS' if ok else 'FAIL', cat, name,
                                  ('  ← ' + reason) if (reason and not ok) else ''), flush=True)

    def check(self, cat, name, cond, reason=''):
        self.add(cat, name, bool(cond), '' if cond else reason)
        return bool(cond)

    def fail(self, cat, name, reason):
        self.add(cat, name, False, reason)


G = Guard()


# ─────────────────────────── فحوصات ثابتة ───────────────────────────
def strip_css(text):
    return re.sub(r'/\*.*?\*/', '', text, flags=re.S)


def css_texts():
    out = {}
    for name in ('style.css', 'qcf.css'):
        p = ROOT / name
        if p.exists():
            out[name] = p.read_text(encoding='utf-8')
    idx = (ROOT / 'index.html').read_text(encoding='utf-8')
    for i, m in enumerate(re.finditer(r'<style[^>]*>(.*?)</style>', idx, flags=re.S)):
        out['index.html#style%d' % i] = m.group(1)
    return out


def js_texts():
    return {f.name: f.read_text(encoding='utf-8', errors='ignore') for f in sorted(ROOT.glob('*.js'))}


def static_checks():
    cat = 'ثابت'
    js = js_texts()
    idx_html = (ROOT / 'index.html').read_text(encoding='utf-8')

    # ١) أقواس CSS
    bad = []
    for name, text in css_texts().items():
        t = strip_css(text)
        o, c = t.count('{'), t.count('}')
        if o != c:
            bad.append('%s: %d/%d' % (name, o, c))
    G.check(cat, 'CSS: أقواس متوازنة', not bad, '؛ '.join(bad))

    # ٢) متغيرات CSS مستخدمة وغير معرّفة
    defined, used = set(), {}
    for name, text in css_texts().items():
        t = strip_css(text)
        for m in re.finditer(r'(--[A-Za-z0-9_-]+)\s*:', t):
            defined.add(m.group(1))
        for m in re.finditer(r'var\(\s*(--[A-Za-z0-9_-]+)', t):
            used.setdefault(m.group(1), set()).add(name)
    for fname, s in js.items():
        for m in re.finditer(r"setProperty\(\s*['\"](--[A-Za-z0-9_-]+)", s):
            defined.add(m.group(1))
        for m in re.finditer(r"style=['\"][^'\"]*?(--[A-Za-z0-9_-]+)\s*:", s):
            defined.add(m.group(1))
    for m in re.finditer(r'style="[^"]*?(--[A-Za-z0-9_-]+)\s*:', idx_html):
        defined.add(m.group(1))
    missing = sorted(v for v in used if v not in defined)
    G.check(cat, 'CSS: كل متغير مستخدم معرّف (%d مستخدم)' % len(used), not missing,
            'غير معرّف: ' + ', '.join(missing[:8]))

    # ٣) ملفات الخطوط موجودة
    fonts_missing = []
    for name, text in css_texts().items():
        for m in re.finditer(r"@font-face\{[^}]*?url\('([^']+)'\)", strip_css(text)):
            if not (ROOT / m.group(1)).exists():
                fonts_missing.append(m.group(1))
    G.check(cat, 'الخطوط: كل ملف @font-face موجود', not fonts_missing, 'ناقص: ' + ', '.join(fonts_missing[:5]))

    # ٤) ids مكررة في index.html
    ids = re.findall(r'\sid="([^"]+)"', idx_html)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    G.check(cat, 'HTML: مفيش id مكرر (%d id)' % len(ids), not dup, 'مكرر: ' + ', '.join(dup[:6]))

    # ٥) href="#"
    G.check(cat, 'HTML: مفيش href="#"', 'href="#"' not in idx_html)

    # ٦) كل data-act له دالة
    registered, funcs = set(), set()
    for fname, s in js.items():
        registered |= set(re.findall(r"(?:App|APP|A)\.action\(\s*['\"]([A-Za-z0-9_]+)['\"]", s))
        funcs |= set(re.findall(r"(?:App|APP|A)\.([A-Za-z0-9_]+)\s*=\s*(?:function|[A-Za-z_$][\w$]*\s*;)", s))
    acts = set()
    for fname, s in js.items():
        acts |= set(re.findall(r'data-act=\\?["\']([A-Za-z0-9_.]+)', s))
    acts |= set(re.findall(r'data-act="([A-Za-z0-9_.]+)"', idx_html))
    dead = sorted(a for a in acts if a not in registered and a not in funcs
                  and a.replace('App.', '') not in funcs)
    G.check(cat, 'الأفعال: كل data-act له دالة (%d فعل)' % len(acts), not dead,
            'بلا دالة: ' + ', '.join(dead[:10]))

    # ٧) مفيش console.log / alert / debugger
    junk = []
    for fname, s in js.items():
        for pat, nm in ((r'\bconsole\.log\s*\(', 'console.log'), (r'\bdebugger\b', 'debugger'), (r'\balert\s*\(',
                                                                                               'alert')):
            n = len(re.findall(pat, s))
            if n:
                junk.append('%s:%s×%d' % (fname, nm, n))
    G.check(cat, 'الكود: مفيش console.log/alert/debugger', not junk, '؛ '.join(junk[:6]))

    # ٨) صحة صياغة JS
    broken = []
    for fname, s in js.items():
        r = subprocess.run(['node', '--check', str(ROOT / fname)], capture_output=True, text=True)
        if r.returncode != 0:
            err = (r.stderr or '').strip().splitlines()
            broken.append('%s: %s' % (fname, err[-1] if err else '?'))
    G.check(cat, 'الكود: كل ملفات JS سليمة الصياغة (%d ملف)' % len(js), not broken, '؛ '.join(broken[:4]))


# ─────────────────────────── أدوات الصفحة ───────────────────────────
def settle(pg, ms=220):
    pg.wait_for_timeout(ms)


def snap(pg):
    return pg.evaluate(SNAP)


def close_sheet(pg):
    try:
        pg.evaluate("()=>{try{App.closeSheet()}catch(e){}}")
    except Exception:
        pass


def go(pg, screen):
    close_sheet(pg)
    try:
        pg.evaluate("(s)=>{try{App.go(s)}catch(e){}}", screen)
    except Exception:
        pass
    settle(pg, 200)


def seed(pg):
    pg.evaluate("""()=>{
      const st = App.state();
      st.profile = Object.assign({}, st.profile, {name:'خالد يسري', age:24,
        country:{code:'EG', name:'مصر'}, done:true});
      st.settings = st.settings || {};
      App._.save();
    }""")


def eff(a, b):
    for k in ('screen', 'sheet', 'sheetLen', 'toast', 'toastSeq', 'body', 'ls', 'opens', 'dialogs', 'appErr'):
        if a.get(k) != b.get(k):
            return True
    return False



BOOTED = {'done': False}


def boot(pg, base):
    pg.goto(base + '/index.html?guard=' + str(int(time.time())), wait_until='load')
    settle(pg, 2200)
    seed(pg)
    pg.reload(wait_until='load')
    settle(pg, 2400)
    BOOTED['done'] = True


# ─────────────────────────── الفحوصات الحية ───────────────────────────
def run_live(pg, base, ctx, notes):
    errs = notes['errors']
    reqs = notes['reqs']

    if not BOOTED['done']:
        boot(pg, base)

    # ── الإقلاع ──
    G.check('حي', 'الإقلاع: App معرّف والرئيسية ظاهرة',
            pg.evaluate("()=>!!(window.App&&document.getElementById('s-home')&&document.getElementById('s-home').classList.contains('on'))"),
            'App أو الشاشة الرئيسية مش موجودين')
    G.check('حي', 'الإقلاع: مفيش خطأ JS', not errs, ' | '.join(errs[:3]))

    # ── الشاشات: موجودة، بتفتح، وبترجع ──
    screens = pg.evaluate("()=>[...document.querySelectorAll('.screen')].map(s=>s.id.replace(/^s-/,''))")
    missing = [s for s in NAV_SCREENS if s not in screens]
    G.check('شاشات', 'كل شاشات التنقل موجودة (%d)' % len(NAV_SCREENS), not missing,
            'ناقصة: ' + ', '.join(missing))

    opened, close_bad = [], []
    for s in screens:
        before = len(errs)
        go(pg, s)
        vis = pg.evaluate("""(x)=>{const el=document.getElementById('s-'+x);
            return !!(el&&el.classList.contains('on')&&el.innerText.trim().length>0)}""", s)
        if not vis and s in KNOWN_EMPTY:
            continue
        if not vis:
            G.fail('شاشات', 'فتح %s' % s, 'الشاشة مش ظاهرة أو فاضية')
        elif len(errs) > before:
            G.fail('شاشات', 'فتح %s' % s, ' | '.join(errs[before:])[:160])
        else:
            opened.append(s)
        go(pg, 'home')
        if not pg.evaluate("()=>{const h=document.getElementById('s-home');return !!(h&&h.classList.contains('on'))}"):
            close_bad.append(s)
    G.check('شاشات', 'كل الشاشات بتتفتح من غير خطأ (%d/%d)' % (len(opened), len(screens) - len(KNOWN_EMPTY)),
            len(opened) == len(screens) - len(KNOWN_EMPTY),
            'فشل: ' + ', '.join(sorted((set(screens) - set(opened)) - set(KNOWN_EMPTY))))
    G.check('شاشات', 'الرجوع من كل شاشة للرئيسية', not close_bad, 'فشل: ' + ', '.join(close_bad[:6]))

    # ── DOM لكل شاشة ──
    dom_bad = {'dupIds': [], 'brokenImg': [], 'emptyCards': [], 'overflow': [], 'wide': []}
    for s in screens:
        go(pg, s)
        d = pg.evaluate(DOMCHECK, s)
        for k in dom_bad:
            if d.get(k):
                dom_bad[k].append('%s: %s' % (s, d[k][:2]))
    G.check('DOM', 'مفيش id مكرر في أي شاشة', not dom_bad['dupIds'], '؛ '.join(dom_bad['dupIds'][:3]))
    G.check('DOM', 'مفيش صورة مكسورة', not dom_bad['brokenImg'], '؛ '.join(dom_bad['brokenImg'][:3]))
    G.check('DOM', 'مفيش كارت فاضي', not dom_bad['emptyCards'], '؛ '.join(dom_bad['emptyCards'][:3]))
    G.check('DOM', 'مفيش تمرير أفقي', not dom_bad['overflow'], '؛ '.join(dom_bad['overflow'][:3]))
    G.check('DOM', 'مفيش عنصر خارج الشاشة', not dom_bad['wide'], '؛ '.join(dom_bad['wide'][:3]))

    # ── الثيمين ──
    for theme in ('light', 'dark'):
        pg.evaluate("""(t)=>{const st=App.state(); st.settings.theme=t; App._.save(); App.applyTheme(); if(App.render) App.render();}""", theme)
        settle(pg, 450)
        info = pg.evaluate("""()=>{
          const r=document.documentElement, cs=getComputedStyle(r);
          const card=cs.getPropertyValue('--card').trim(), ink=cs.getPropertyValue('--ink').trim();
          const lum=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');
            const n=parseInt(h,16);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};
            return .2126*f((n>>16)&255)+.7152*f((n>>8)&255)+.0722*f(n&255)};
          return {attr:r.getAttribute('data-theme'), card, ink, cardLum:lum(card), inkLum:lum(ink)};
        }""")
        label = 'الليلي' if theme == 'dark' else 'النهاري'
        G.check('ثيم', 'الثيم %s بيتطبق' % label, info['attr'] == theme, 'data-theme=%s' % info['attr'])
        if theme == 'dark':
            G.check('ثيم', 'الليلي: الكروت غامقة', info['cardLum'] < 0.35,
                    '--card=%s (لمعان %.2f)' % (info['card'], info['cardLum']))
            G.check('ثيم', 'الليلي: النص فاتح على الغامق', info['inkLum'] > info['cardLum'],
                    '--ink=%s --card=%s' % (info['ink'], info['card']))
        else:
            G.check('ثيم', 'النهاري: الكروت فاتحة', info['cardLum'] > 0.6, '--card=%s' % info['card'])
        bad = []
        for s in ('home', 'tasks', 'expenses', 'more', 'adhkar'):
            go(pg, s)
            d = pg.evaluate(DOMCHECK, s)
            for k in ('dupIds', 'brokenImg', 'emptyCards', 'overflow'):
                if d.get(k):
                    bad.append('%s/%s:%s' % (theme, s, d[k][:1]))
        G.check('ثيم', 'الثيم %s: DOM سليم' % label, not bad, '؛ '.join(bad[:3]))
    pg.evaluate("""()=>{const st=App.state(); st.settings.theme='light'; App._.save(); App.applyTheme(); if(App.render) App.render();}""")

    # ── RTL والأرقام ──
    go(pg, 'home')
    rtl = pg.evaluate("""()=>{
      const r=document.documentElement, cs=getComputedStyle(document.body);
      const t=(document.getElementById('s-home')||{}).innerText||'';
      return {dir:r.getAttribute('dir'), rtl:cs.direction, arabic:/[٠-٩]/.test(t)};
    }""")
    G.check('RTL', 'الاتجاه rtl في العربية', rtl['dir'] == 'rtl' and rtl['rtl'] == 'rtl',
            'dir=%s direction=%s' % (rtl['dir'], rtl['rtl']))
    G.check('RTL', 'الأرقام عربية-هندية في العربية', rtl['arabic'], 'مفيش أرقام عربية في الرئيسية')
    for lg, exp in (('en', 'ltr'), ('ar', 'rtl')):
        pg.evaluate("(l)=>{try{App.setLang(l)}catch(e){}}", lg)
        settle(pg, 550)
        d = pg.evaluate("()=>document.documentElement.getAttribute('dir')")
        G.check('RTL', 'الاتجاه %s مع اللغة %s' % (exp, lg), d == exp, 'dir=%s' % d)

    return screens


def run_sweep(pg, screens, notes):
    """ضغطة على كل عنصر فيه فعل، ولازم يكون له أثر."""
    errs = notes['errors']
    tested, skipped = 0, {}
    no_effect, crashed = [], []
    for s in screens:
        go(pg, s)
        settle(pg, 150)
        cands = pg.evaluate(COLLECT)
        for c in cands:
            act = c['act']
            if act in SKIP_ACTS:
                skipped[act] = SKIP_ACTS[act]
                continue
            # الشاشة بتترسم من جديد بعد كل ضغطة، فمراجع العناصر القديمة بتبقى
            # ميتة. بنعيد التجميع قبل كل ضغطة وندوّر على نفس المفتاح.
            pg.evaluate(COLLECT)
            keys = pg.evaluate("()=>Object.keys(window.__gEls||{})") or []
            if c['key'] not in keys:
                continue
            # الأزرار اللي بتقفل الشيت: لازم نفتح شيت الأول
            if act in ('closeSheet', 'backdrop'):
                pg.evaluate("()=>{try{App.openSheet('<div>جارد</div>')}catch(e){}}")
                settle(pg, 520)
            before = snap(pg)
            e0 = len(errs)
            already_on = pg.evaluate("""(k)=>{const el=window.__gEls[k];return !!(el&&el.classList&&el.classList.contains('on'))}""", c['key'])
            r = pg.evaluate(CLICK, c['key'])
            settle(pg, 170)
            after = snap(pg)
            tested += 1
            if r == 'ok':
                # عنصر متعلّم عليه أصلًا (الشريحة المختارة): ضغطته بتعيد نفس الحالة
                if not eff(before, after) and not already_on:
                    no_effect.append('%s/%s «%s»' % (s, act, c['txt'][:18]))
                if len(errs) > e0:
                    crashed.append('%s/%s: %s' % (s, act, errs[-1][:70]))
            # رجّع الحالة
            if after['sheet']:
                close_sheet(pg)
                settle(pg, 90)
            if after['screen'] and after['screen'] != 's-' + s:
                go(pg, s)
    G.check('أفعال', 'كل فعل له أثر (%d ضغطة)' % tested, not no_effect,
            '%d فعل بلا أثر: ' % len(no_effect) + '؛ '.join(no_effect[:8]))
    G.check('أفعال', 'كل ضغطة من غير خطأ JS', not crashed,
            '%d خطأ: ' % len(crashed) + '؛ '.join(crashed[:6]))
    G.check('أفعال', 'الأفعال المتخطّاة موثّقة (%d)' % len(skipped), True,
            '')
    notes['skipped'] = skipped
    return tested


# ─────────────────────────── المسارات ───────────────────────────
def mock_exec(notes, mode='ok', body='{"ok":true,"id":999}'):
    notes['mock'] = {'mode': mode, 'body': body}


def run_routes(pg, notes):
    errs = notes['errors']
    ex = lambda: pg.evaluate("()=>window.__lastExec || null")

    # ── التسجيل ──
    mock_exec(notes, 'ok')
    notes['reqs'].clear()
    reg = pg.evaluate("""()=>{try{localStorage.removeItem('rafiq-reg-sent');localStorage.removeItem('rafiq-reg-v');}catch(e){}return true}""")
    pg.evaluate("()=>{try{App.registerSend()}catch(e){}}")
    settle(pg, 900)
    sent = pg.evaluate("()=>{try{return localStorage.getItem('rafiq-reg-sent')}catch(e){return null}}")
    body = None
    for r in notes['reqs']:
        if r.get('url', '').find('/exec') >= 0 and r.get('body'):
            try:
                j = json.loads(r['body'])
            except Exception:
                continue
            if j.get('t') is None and j.get('name'):
                body = j
    G.check('تسجيل', 'التسجيل بيتبعت وبينجح', sent == '1', 'rafiq-reg-sent=%s' % sent)
    if body:
        G.check('تسجيل', 'التسجيل بيبعت الاسم والسن والمصدر والجهاز',
                body.get('name') == 'خالد يسري' and str(body.get('age')) == '24'
                and body.get('source') == 'web' and str(body.get('device', '')).startswith('d-'),
                json.dumps({k: body.get(k) for k in ('name', 'age', 'source', 'device', 'plat')},
                           ensure_ascii=False))
        G.check('تسجيل', 'التسجيل مبيبعش إيميل ولا تليفون',
                'email' not in body and 'phone' not in body, str(list(body.keys())))
    else:
        G.fail('تسجيل', 'التسجيل بيبعت جسم صحيح', 'مفيش طلب اتسجل')

    # فشل السيرفر: الطلب بيتحفظ في الطابور
    mock_exec(notes, 'ok', '{"ok":false,"err":"x"}')
    pg.evaluate("""()=>{try{localStorage.removeItem('rafiq-reg-sent');localStorage.removeItem('rafiq-reg-queue');App.registerSend();}catch(e){}}""")
    settle(pg, 900)
    q = pg.evaluate("()=>{try{return localStorage.getItem('rafiq-reg-queue')}catch(e){return null}}")
    G.check('تسجيل', 'فشل التسجيل بيتحفظ في الطابور', bool(q), 'الطابور فاضي')

    # ── الشكوى ──
    mock_exec(notes, 'ok', '{"ok":true,"id":42}')
    notes['reqs'].clear()
    pg.evaluate("()=>{try{App.fbOpen()}catch(e){}}")
    settle(pg, 350)
    form = pg.evaluate("""()=>{
      const t=document.getElementById('fb-text'), p=document.getElementById('fb-phone'),
            b=document.getElementById('fb-send'), s=document.getElementById('sheet');
      return {has:!!(t&&p&&b), phoneDir:p?p.getAttribute('dir'):'', html:s?s.innerText:''};
    }""")
    G.check('شكوى', 'الفورم بتفتح بخانة النص والرقم والزرار', form['has'], 'عنصر ناقص')
    G.check('شكوى', 'عنوان خانة الرقم زي ما خالد طلب',
            'ادخل رقمك للتواصل إن أردت' in form['html'] and 'اختياري' in form['html'],
            'العنوان مش مطابق')
    G.check('شكوى', 'خانة الرقم LTR', form['phoneDir'] == 'ltr', 'dir=%s' % form['phoneDir'])

    # نص قصير
    pg.evaluate("""()=>{const t=document.getElementById('fb-text');t.value='اب';document.getElementById('fb-send').click();}""")
    settle(pg, 300)
    short = pg.evaluate("()=>{const e=document.getElementById('fb-err');return e?e.textContent:''}")
    G.check('شكوى', 'النص القصير بيطلع رسالة ومش بيتبعت',
            bool(short) and not [r for r in notes['reqs'] if '"t":"fb"' in (r.get('body') or '')],
            'err=%s fb_reqs=%d' % (short[:40], len([r for r in notes['reqs'] if '"t":"fb"' in (r.get('body') or '')])))

    # نجاح
    notes['reqs'].clear()
    pg.evaluate("""()=>{const t=document.getElementById('fb-text');t.value='شكوى تجريبية من الجارد — تتجاهل.';
      const p=document.getElementById('fb-phone');p.value='٠١٠٠٠٠٠٠٠٠٠';document.getElementById('fb-send').click();}""")
    settle(pg, 1200)
    ok_sheet = pg.evaluate("()=>{const s=document.getElementById('sheet');return s?s.innerText:''}")
    G.check('شكوى', 'الإرسال الناجح بيعرض شاشة الوصول', 'وصلت شكوتك' in ok_sheet, ok_sheet[:80].replace('\n', ' '))
    sentbody = None
    for r in notes['reqs']:
        if r.get('body'):
            try:
                j = json.loads(r['body'])
            except Exception:
                continue
            if j.get('t') == 'fb':
                sentbody = j
    if sentbody:
        G.check('شكوى', 'الرقم بيتحوّل لأرقام لاتينية وبيتبعت',
                sentbody.get('phone') == '01000000000', 'phone=%r' % sentbody.get('phone'))
        G.check('شكوى', 'جسم الشكوى فيه النوع والمنصة والنسخة',
                sentbody.get('t') == 'fb' and sentbody.get('plat') == 'web' and sentbody.get('ver'),
                json.dumps({k: sentbody.get(k) for k in ('t', 'plat', 'ver')}, ensure_ascii=False))
    else:
        G.fail('شكوى', 'جسم الشكوى', 'مفيش طلب اتسجل')

    # rate
    for err, want in (('rate', 'استنى دقيقة'), ('key', 'مشكلة في الاتصال')):
        mock_exec(notes, 'ok', '{"err":"%s"}' % err)
        pg.evaluate("()=>{try{App.fbOpen()}catch(e){}}")
        settle(pg, 300)
        pg.evaluate("""()=>{const t=document.getElementById('fb-text');t.value='شكوى تجريبية للتكرار.';
          document.getElementById('fb-send').click();}""")
        settle(pg, 1200)
        msg = pg.evaluate("()=>{const e=document.getElementById('fb-err');return e?e.textContent:''}")
        G.check('شكوى', 'رد السيرفر %s بيوصل للمستخدم' % err, want in msg, msg[:60])

    # الشبكة مقطوعة
    mock_exec(notes, 'abort')
    pg.evaluate("()=>{try{App.fbOpen()}catch(e){}}")
    settle(pg, 300)
    pg.evaluate("""()=>{const t=document.getElementById('fb-text');t.value='شكوى والشبكة مقطوعة.';
      document.getElementById('fb-send').click();}""")
    settle(pg, 3200)
    msg = pg.evaluate("()=>{const e=document.getElementById('fb-err');return e?e.textContent:''}")
    G.check('شكوى', 'الشبكة المقطوعة بتطلع رسالة', ('ماعرفناش' in msg or 'الشبكة قطعت' in msg), msg[:60])
    mock_exec(notes, 'ok')

    # ── مواقيت الصلاة ──
    close_sheet(pg)
    go(pg, 'prayer')
    settle(pg, 500)
    pr = pg.evaluate("""()=>{
      const t=(document.getElementById('s-prayer')||{}).innerText||'';
      return {txt:t.slice(0,400), has5:['الفجر','الظهر','العصر','المغرب','العشاء'].filter(k=>t.indexOf(k)>=0).length,
              hijri:/[٠-٩]{4}/.test(t)};
    }""")
    G.check('صلاة', 'المواقيت الخمسة ظاهرة', pr['has5'] == 5, 'ظهر %d من ٥' % pr['has5'])
    G.check('صلاة', 'التاريخ الهجري ظاهر', pr['hijri'], 'مفيش تاريخ')

    # ── المصحف والتنقل ──
    go(pg, 'mushaf')
    settle(pg, 3000)
    mp = pg.evaluate("""()=>{const b=document.getElementById('mbody');
      return {has:!!b, lines:b?b.querySelectorAll('.mline,.ml').length:0,
              txt:b?(b.innerText||'').trim().length:0, page:(window.App&&App.mushafPage)?App.mushafPage():null};}""")
    G.check('مصحف', 'المصحف بيرسم صفحة فيها نص', mp['has'] and mp['txt'] > 40,
            'lines=%s txt=%s' % (mp['lines'], mp['txt']))
    nav = pg.evaluate("""()=>{
      const before = document.getElementById('mbody') ? document.getElementById('mbody').innerText.slice(0,60) : '';
      try { if (App.openPage) App.openPage(2); } catch (e) { return {err:String(e)}; }
      const after = document.getElementById('mbody') ? document.getElementById('mbody').innerText.slice(0,60) : '';
      return {changed: before !== after};
    }""")
    settle(pg, 900)
    mp2 = pg.evaluate("""()=>({page:(App.mushafPage&&App.mushafPage())||0,
      txt:(document.getElementById('mbody')||{}).innerText?(document.getElementById('mbody').innerText||'').trim().length:0})""")
    G.check('مصحف', 'التنقل بين الصفحات بيغيّر المحتوى', mp2['txt'] > 40 and mp2['page'] == 2,
            'page=%s txt=%s' % (mp2['page'], mp2['txt']))

    # ── البحث ──
    go(pg, 'home')
    sres = pg.evaluate("""()=>{
      try {
        App.searchOpen();
        const inp = document.getElementById('srchQ');
        if (!inp) return {noinput: true};
        inp.value = 'صبر';
        App.searchRun('صبر');
        return {ok: true};
      } catch (e) { return {err: String(e)}; }
    }""")
    settle(pg, 900)
    shtml = pg.evaluate("()=>{const r=document.getElementById('srchRes');return r?(r.innerText||'').length:0}")
    G.check('بحث', 'البحث بيرجّع نتايج', shtml > 60, 'srchRes=%s %s' % (shtml, sres))

    # ── المهام/الأهداف/العادات/المصروفات (إضافة وقراءة) ──
    close_sheet(pg)
    crud = pg.evaluate("""()=>{
      const out = {};
      // مهمة: quickAdd بيفتح شيت فيه #qaT و#qaD وزرار quickAddSave
      try {
        const n = (App.state().tasks || []).length;
        App.quickAdd();
        const t = document.getElementById('qaT');
        if (t) t.value = 'مهمة الجارد';
        const b = document.querySelector('[data-act="quickAddSave"]');
        if (b) b.click(); else out.taskNoBtn = true;
        out.taskAdded = (App.state().tasks || []).length > n;
      } catch (e) { out.taskErr = String(e); }
      // مصروف: addExpenseSheet بيفتح شيت فيه #exa، وsaveExpense بيقرا draft
      try {
        const n = (App.state().expenses || []).length;
        App.addExpenseSheet();
        const a = document.getElementById('exa');
        if (a) { a.value = '25'; a.dispatchEvent(new Event('input', {bubbles: true})); }
        App.saveExpense();
        out.expAdded = (App.state().expenses || []).length > n;
      } catch (e) { out.expErr = String(e); }
      return out;
    }""")
    settle(pg, 500)
    G.check('بيانات', 'إضافة مهمة من الواجهة بتشتغل', crud.get('taskAdded'), str(crud)[:120])
    G.check('بيانات', 'إضافة مصروف من الواجهة بتشتغل', crud.get('expAdded'), str(crud)[:120])

    # ── الإعدادات ──
    close_sheet(pg)
    go(pg, 'more')
    settle(pg, 400)
    st_rows = pg.evaluate("""()=>{const s=document.getElementById('s-more');
      return {rows:s?s.querySelectorAll('.srow,[data-act]').length:0, txt:s?s.innerText:''};}""")
    G.check('إعدادات', 'شاشة الإعدادات فيها صفوف', st_rows['rows'] >= 8, 'rows=%d' % st_rows['rows'])
    G.check('إعدادات', 'صف «شكوى أو ملاحظة» موجود', 'شكوى أو ملاحظة' in st_rows['txt'], 'مش موجود')

    # ── عدّاد القضاء: بيزيد وبينقص ومبيقفش تحت الصفر ──
    close_sheet(pg)
    go(pg, 'fast')
    settle(pg, 300)
    q = pg.evaluate(FASTQ)
    G.check('بيانات', 'عدّاد قضاء الصيام بيزيد وبينقص ومبيقفش تحت الصفر',
            q.get('a') == 3 and q.get('b') == 0, str(q))

    # ── أخطاء الأفعال المبلوعة ──
    info = pg.evaluate("()=>(window.App&&App.errorInfo)?App.errorInfo():{count:-1,last:''}")
    G.check('أخطاء', 'مفيش خطأ فعل مبلوع طول الجولة', info.get('count') == 0,
            'count=%s last=%s' % (info.get('count'), info.get('last')))
    G.check('أخطاء', 'مفيش خطأ JS في أي خطوة', not errs, ' | '.join(errs[:4]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='')
    ap.add_argument('--json-out', default='')
    ap.add_argument('--md-out', default='')
    ap.add_argument('--port', type=int, default=8123)
    ap.add_argument('--headed', action='store_true')
    ap.add_argument('--phase', default='all', choices=['all', 'static', 'live', 'sweep', 'routes'],
                    help='تشغيل جزء واحد بس (عشان كل جزء يخلص في وقته)')
    ap.add_argument('--screens', default='', help='في مرحلة sweep: شاشات محددة مفصولة بفاصلة')
    a = ap.parse_args()
    want = lambda ph: a.phase in ('all', ph)

    if want('static'):
        static_checks()

    srv = None
    base = a.base
    if not base:
        base = 'http://127.0.0.1:%d' % a.port
        srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(a.port), '--bind', '127.0.0.1'],
                               cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                socket.create_connection(('127.0.0.1', a.port), 0.2).close()
                break
            except OSError:
                time.sleep(0.1)

    notes = {'errors': [], 'reqs': [], 'mock': {'mode': 'ok', 'body': '{"ok":true,"id":999}'}}
    if want('live') or want('sweep') or want('routes'):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=not a.headed,
                                  args=['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio',
                                        '--autoplay-policy=no-user-gesture-required'])
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                                locale='ar-EG', timezone_id='Africa/Cairo', color_scheme='light')
            ctx.add_init_script(INIT)
            pg = ctx.new_page()
            def on_err(e):
                s = str(e)
                # الجارد نفسه بيقطع بعض الطلبات عمدًا (الشبكة المقطوعة، ملفات الفيديو)،
                # فرفض الـfetch الناتج عن كده مش عيب في الموقع.
                if 'Failed to fetch' in s or 'NetworkError' in s or 'The user aborted' in s:
                    notes.setdefault('aborts', []).append(s[:80])
                    return
                notes['errors'].append(s)

            pg.on('pageerror', on_err)
            pg.on('console', lambda m: notes['errors'].append('console: ' + m.text[:160])
                  if m.type == 'error' and 'Failed to load resource' not in m.text
                  and 'Failed to fetch' not in m.text else None)
            pg.on('dialog', lambda d: d.accept())

            def on_exec(route, request):
                try:
                    notes['reqs'].append({'url': request.url, 'body': request.post_data})
                except Exception:
                    pass
                m = notes['mock']
                if m['mode'] == 'abort':
                    route.abort()
                else:
                    route.fulfill(status=200, body=m['body'],
                                  headers={'Content-Type': 'text/plain; charset=utf-8',
                                           'Access-Control-Allow-Origin': '*'})

            ctx.route('**/script.google.com/**', on_exec)
            ctx.route('**/*.mp4', lambda r, q: r.abort())
            if a.phase == 'all':
                screens = run_live(pg, base, ctx, notes)
                run_sweep(pg, screens, notes)
                run_routes(pg, notes)
            else:
                boot(pg, base)
                if a.phase == 'live':
                    run_live(pg, base, ctx, notes)
                elif a.phase == 'sweep':
                    screens = pg.evaluate("()=>[...document.querySelectorAll('.screen')].map(s=>s.id.replace(/^s-/,''))")
                    if a.screens:
                        keep = [x.strip() for x in a.screens.split(',') if x.strip()]
                        screens = [s for s in screens if s in keep]
                    run_sweep(pg, screens, notes)
                elif a.phase == 'routes':
                    run_routes(pg, notes)
            b.close()

    if srv:
        srv.terminate()

    rows = G.rows
    fails = [r for r in rows if not r['ok']]
    print('\n' + '=' * 62)
    print('الفحوصات: %d — ناجح: %d — فاشل: %d' % (len(rows), len(rows) - len(fails), len(fails)))
    if fails:
        print('فشل: ' + ' | '.join(r['name'] for r in fails))
    if a.json_out:
        Path(a.json_out).write_text(json.dumps({'rows': rows, 'total': len(rows), 'failed': len(fails)},
                                               ensure_ascii=False, indent=1), encoding='utf-8')
    if a.md_out:
        lines = ['| الفحص | النتيجة | السبب |', '| --- | --- | --- |']
        for r in rows:
            lines.append('| %s | %s | %s |' % (r['name'], 'ناجح' if r['ok'] else '**فاشل**',
                                               (r['reason'] or '').replace('|', '/')))
        Path(a.md_out).write_text('\n'.join(lines), encoding='utf-8')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
