/* Чипсклад: защита от скликивания.
   Задача: заметить повторные клики по рекламе с одного устройства,
   собрать по ним данные для жалобы в Яндекс и не дать им портить цели в Метрике.
   Работает без сервера и без зависимостей. */
(function () {
  'use strict';

  var MID = 22301821;               // номер счётчика Метрики
  var KEY = 'csg_guard_v1';
  var DAY = 86400000;
  var HALF_HOUR = 1800000;
  var MAX_VISITS = 40;

  var q = new URLSearchParams(location.search);
  var yclid = q.get('yclid') || '';
  var gclid = q.get('gclid') || '';
  var src = (q.get('utm_source') || '').toLowerCase();
  var med = (q.get('utm_medium') || '').toLowerCase();
  var isAd = !!(yclid || gclid) || /cpc|ppc|banner|retarget/.test(med);

  function fingerprint() {
    var parts = [
      navigator.userAgent,
      screen.width + 'x' + screen.height,
      screen.colorDepth,
      window.devicePixelRatio || 1,
      new Date().getTimezoneOffset(),
      navigator.language || '',
      navigator.hardwareConcurrency || 0,
      navigator.maxTouchPoints || 0
    ].join('|');
    var h = 2166136261;
    for (var i = 0; i < parts.length; i++) {
      h ^= parts.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  var device = fingerprint();
  var state = { fp: device, v: [] };
  var storeOk = true;
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.fp === device && parsed.v && parsed.v.length) state = parsed;
    }
  } catch (e) { storeOk = false; }

  state.v = (state.v || []).filter(function (x) { return x && x.t > Date.now() - 30 * DAY; });

  var now = Date.now();
  var mark = 'csg_seen_' + (yclid || gclid || 'x');
  var seen = false;
  try { seen = sessionStorage.getItem(mark) === '1'; } catch (e) {}

  if (isAd && !seen) {
    state.v.push({ t: now, y: (yclid || gclid).slice(0, 48), e: 0 });
    if (state.v.length > MAX_VISITS) state.v = state.v.slice(-MAX_VISITS);
    try { sessionStorage.setItem(mark, '1'); } catch (e) {}
  }

  var v24 = state.v.filter(function (x) { return x.t > now - DAY; });
  var v30 = state.v.filter(function (x) { return x.t > now - HALF_HOUR; });
  var silent = state.v.length >= 2 && state.v.every(function (x) { return !x.e; });

  var verdict = 'ok';
  if (isAd) {
    if (v30.length >= 4 || v24.length >= 6) verdict = 'block';
    else if (v30.length >= 2 || v24.length >= 3 || silent) verdict = 'watch';
  }
  var blocked = verdict === 'block';

  function save() {
    if (!storeOk) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  save();

  function mtr(method, a, b) {
    if (typeof window.ym !== 'function') return;
    try { window.ym(MID, method, a, b); } catch (e) {}
  }

  var reported = false;
  function report() {
    if (reported || !isAd) return;
    reported = true;
    mtr('params', {
      csg_verdict: verdict,
      csg_device: device,
      csg_clicks24: String(v24.length),
      csg_clicks30min: String(v30.length)
    });
    if (verdict !== 'ok') {
      try { window.ym(MID, 'reachGoal', 'click_guard'); } catch (e) {}
    }
  }

  var engaged = false;
  function engage() {
    if (engaged) return;
    engaged = true;
    var last = state.v[state.v.length - 1];
    if (last && !last.e) { last.e = 1; save(); }
  }

  function goal(name, params) {
    if (blocked) return;
    mtr('reachGoal', name, params);
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var marked = t.closest('[data-goal]');
    if (marked) { goal(marked.getAttribute('data-goal')); engage(); return; }
    if (t.closest('a[href^="tel:"]')) { goal('phone_click'); engage(); return; }
    if (t.closest('a,button')) engage();
  }, { passive: true });

  var halfScrolled = false;
  function onScroll() {
    if (halfScrolled) return;
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h > innerHeight && scrollY / h > 0.5) {
      halfScrolled = true;
      goal('scroll_50');
      engage();
    }
  }
  addEventListener('scroll', onScroll, { passive: true });

  addEventListener('pagehide', function () { engage(); save(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { engage(); save(); } });

  if (blocked) document.documentElement.classList.add('csg-blocked');

  window.csg = {
    isAd: isAd,
    verdict: verdict,
    device: device,
    clicks24: v24.length,
    clicks30min: v30.length,
    blocked: blocked,
    canConvert: function () { return !blocked; },
    goal: goal,
    track: function (name, params) { goal(name, params); engage(); }
  };

  report();
  onScroll();
})();
