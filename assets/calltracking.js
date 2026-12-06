/**
 * Подмена телефонных номеров на сайте cheapsklad.ru
 *
 * Как работает:
 * 1. Скрипт смотрит, откуда пришёл посетитель: utm_source, поисковик, соцсеть или прямой заход.
 * 2. Берёт номер из настроек для этого источника. Если для источника номера нет, берёт основной.
 * 3. Заменяет номер во всех ссылках tel: и в тексте рядом.
 * 4. Запоминает выбор в sessionStorage, чтобы один и тот же посетитель видел один номер.
 * 5. Отправляет источник и номер в Яндекс Метрику как параметры визита.
 *
 * Что нужно от владельца: взять номера в сервисе коллтрекинга (Calltouch, Callibri,
 * Ringostat, Mango, CoMagic) и вписать их в blocks bySource ниже.
 * Пока номеров нет, сайт показывает основной номер.
 */
(function () {
  'use strict';

  var CONFIG = {
    enabled: true,

    /* Основной номер: показывается всем, для кого нет отдельного */
    main: { tel: '+74957553015', text: '+7 495 755-30-15' },

    /* Номера по источникам. Ключ = utm_source (yandex, google, vk, tg, direct и т.д.) */
    bySource: {
      // yandex:  { tel: '+74950000001', text: '+7 495 000-00-01' },
      // google:  { tel: '+74950000002', text: '+7 495 000-00-02' },
      // vk:      { tel: '+74950000003', text: '+7 495 000-00-03' },
      // tg:      { tel: '+74950000004', text: '+7 495 000-00-04' }
    },

    /* Пул номеров для равномерного распределения, если источник не определён */
    pool: [],

    /* Хранилище выбора: sessionStorage (номер живёт до закрытия вкладки) */
    storageKey: 'cs_ct_number'
  };

  if (!CONFIG.enabled) return;

  function param(name) {
    try {
      return new URLSearchParams(location.search).get(name) || '';
    } catch (e) {
      return '';
    }
  }

  function detectSource() {
    var utm = (param('utm_source') || '').toLowerCase();
    if (utm) return utm;

    var ref = (document.referrer || '').toLowerCase();
    if (!ref) return 'direct';
    if (ref.indexOf('yandex') >= 0) return 'yandex';
    if (ref.indexOf('google') >= 0) return 'google';
    if (ref.indexOf('vk.com') >= 0 || ref.indexOf('vk.ru') >= 0) return 'vk';
    if (ref.indexOf('t.me') >= 0 || ref.indexOf('telegram') >= 0) return 'tg';
    if (ref.indexOf(location.host) >= 0) return 'inner';
    return 'referral';
  }

  function pickByVisitor(list) {
    var seed = 0;
    try {
      var id = localStorage.getItem('cs_visitor') || '';
      if (!id) {
        id = String(Math.random()).slice(2, 12) + Date.now().toString(36);
        localStorage.setItem('cs_visitor', id);
      }
      for (var i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 100000;
    } catch (e) {
      seed = Math.floor(Math.random() * 1000);
    }
    return list[seed % list.length];
  }

  function pickNumber(source) {
    try {
      var saved = JSON.parse(sessionStorage.getItem(CONFIG.storageKey) || 'null');
      if (saved && saved.tel) return saved;
    } catch (e) { /* приватный режим */ }

    var chosen = (CONFIG.bySource && CONFIG.bySource[source]) ||
      (CONFIG.pool && CONFIG.pool.length ? pickByVisitor(CONFIG.pool) : null) ||
      CONFIG.main;

    var result = { tel: chosen.tel, text: chosen.text, source: source };
    try { sessionStorage.setItem(CONFIG.storageKey, JSON.stringify(result)); } catch (e) { /* ок */ }
    return result;
  }

  var PHONE_RX = /(\+?\d[\d\s\-()]{8,}\d)/;

  function replaceInLinks(num) {
    var links = document.querySelectorAll('a[href^="tel:"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      a.setAttribute('href', 'tel:' + num.tel);

      var nodes = a.childNodes;
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        if (n.nodeType === 3 && PHONE_RX.test(n.nodeValue)) {
          n.nodeValue = n.nodeValue.replace(PHONE_RX, num.text);
        }
      }
    }
  }

  function report(num) {
    try {
      if (window.ym) {
        window.ym(22301821, 'params', { ct_source: num.source, ct_phone: num.text });
      }
    } catch (e) { /* метрики нет */ }
  }

  function run() {
    var source = detectSource();
    var num = pickNumber(source);
    replaceInLinks(num);
    report(num);
    document.documentElement.setAttribute('data-ct-source', num.source);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }

  /* на случай, если ссылки появились позже (формы, динамика) */
  window.csCallTracking = { refresh: run, config: CONFIG };
})();
