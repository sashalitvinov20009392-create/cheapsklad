/* Согласие на аналитику: Метрика подключается только после «Принять».
   До согласия window.ym — пустая функция, поэтому click-guard и цели
   не отправляют данные и не копят очередь для последующей отправки. */
(function () {
  'use strict';

  var MID = 22301821;
  var KEY = 'ck_ok';

  window.ym = function () {};
  window.ym.l = 1 * new Date();

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function load() {
    if (window.__ymLoaded) { return; }
    window.__ymLoaded = true;
    var pc = document.createElement('link');
    pc.rel = 'preconnect';
    pc.href = 'https://mc.yandex.ru';
    pc.crossOrigin = '';
    document.head.appendChild(pc);
    /* убираем no-op, чтобы штатный загрузчик создал очередь и tag.js её обработал */
    window.ym = undefined;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) { return; }
      }
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(MID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  window.ckConsent = {
    load: load,
    stored: stored,
    set: function (value) {
      try { localStorage.setItem(KEY, value); } catch (e) {}
      if (value === '1') { load(); }
    }
  };

  if (stored() !== '1' && stored() !== '0') {
    document.documentElement.classList.add('ck-pending');
  }
  if (stored() === '1') { load(); }
})();
