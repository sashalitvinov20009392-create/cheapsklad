/* Cookie-баннер: принять или отклонить аналитику. Один код для главной и внутренних страниц. */
(function () {
  'use strict';

  var KEY = 'ck_ok';
  var box = document.getElementById('cookie');
  var own = false;

  function choice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  if (!box) {
    own = true;
    var src = (document.currentScript && document.currentScript.src) || '';
    var base = src.replace(/assets\/cookie\.js.*$/, '');

    var css = document.createElement('style');
    css.textContent =
      '.cookie{position:fixed;left:12px;bottom:12px;z-index:8888;max-width:min(560px,calc(100vw - 24px));display:flex;gap:8px;' +
      'align-items:center;flex-wrap:wrap;background:#171F26;border:1px solid #2A353E;border-radius:12px;padding:9px 12px;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.4);font-family:"Golos Text",-apple-system,"Segoe UI",sans-serif;color:#9AA7B2}' +
      '.cookie p{margin:0;font-size:11.5px;line-height:1.4;flex:1 1 220px}' +
      '.cookie a{color:#E9EEF2;text-decoration:underline;text-underline-offset:2px}' +
      '.cookie-actions{display:flex;gap:6px;flex:0 0 auto}' +
      '.cookie button{background:#F09030;color:#12181D;border:0;border-radius:8px;padding:7px 12px;' +
      'font:inherit;font-weight:600;font-size:12px;cursor:pointer;line-height:1.1}' +
      '.cookie button.ghost{background:transparent;color:#E9EEF2;border:1px solid #3A4752}' +
      '@media (max-width:560px){.cookie{left:8px;right:8px;bottom:8px;max-width:none;padding:8px 10px}' +
      '.cookie p{flex:1 1 100%;font-size:11px}.cookie-actions{width:100%}.cookie button{flex:1;padding:7px 8px}}';
    document.head.appendChild(css);

    box = document.createElement('div');
    box.className = 'cookie';
    box.id = 'cookie';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Настройки cookie');
    box.innerHTML = '<p>Cookie и Метрика — только аналитика. <a href="' + base + 'privacy.html">Политика</a></p>' +
      '<div class="cookie-actions"><button type="button" data-ck-accept>Принять</button>' +
      '<button class="ghost" type="button" data-ck-reject>Отклонить</button></div>';
    document.body.appendChild(box);
  }

  var saved = choice();
  box.hidden = (saved === '1' || saved === '0');
  if (!box.hidden && !document.documentElement.classList.contains('ck-pending')) {
    document.documentElement.classList.add('ck-pending');
  }

  function choose(value) {
    if (window.ckConsent) { window.ckConsent.set(value); }
    else { try { localStorage.setItem(KEY, value); } catch (e) {} }
    box.hidden = true;
    document.documentElement.classList.remove('ck-pending');
  }

  var accept = box.querySelector('[data-ck-accept]');
  var reject = box.querySelector('[data-ck-reject]');
  if (accept) { accept.addEventListener('click', function () { choose('1'); }); }
  if (reject) { reject.addEventListener('click', function () { choose('0'); }); }

  var settings = document.getElementById('cookieSettings');
  if (settings) {
    settings.addEventListener('click', function (e) {
      e.preventDefault();
      try { localStorage.removeItem(KEY); } catch (e2) {}
      location.reload();
    });
  }
})();
