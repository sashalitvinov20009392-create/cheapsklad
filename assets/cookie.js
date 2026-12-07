/* Cookie-баннер: одинаковый на всех страницах, кроме главной (там свой в разметке).
   Подключается как <script src="assets/cookie.js" defer></script> */
(function () {
  if (document.getElementById('cookie')) { return; }
  var KEY = 'ck_ok';
  try { if (localStorage.getItem(KEY) === '1') { return; } } catch (e) {}

  var src = (document.currentScript && document.currentScript.src) || '';
  var base = src.replace(/assets\/cookie\.js.*$/, '');

  var css = document.createElement('style');
  css.textContent =
    '.cookie{position:fixed;left:18px;bottom:18px;z-index:8888;max-width:420px;display:flex;gap:12px;' +
    'align-items:center;background:#171F26;border:1px solid #2A353E;border-radius:14px;padding:14px 16px;' +
    'box-shadow:0 12px 40px rgba(0,0,0,.45);font-family:"Golos Text",-apple-system,"Segoe UI",sans-serif;color:#9AA7B2}' +
    '.cookie p{margin:0;font-size:12.5px;line-height:1.45}' +
    '.cookie a{color:#E9EEF2;text-decoration:underline;text-underline-offset:2px}' +
    '.cookie button{flex:0 0 auto;background:#F09030;color:#12181D;border:0;border-radius:10px;padding:10px 16px;' +
    'font:inherit;font-weight:600;font-size:13px;cursor:pointer;line-height:1}' +
    '@media (max-width:720px){.cookie{left:10px;right:10px;bottom:10px;max-width:none;padding:12px 14px}}';
  document.head.appendChild(css);

  var box = document.createElement('div');
  box.className = 'cookie';
  box.id = 'cookie';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'Уведомление о cookie');
  box.innerHTML = '<p>Сайт использует cookie и Яндекс Метрику. Нажимая «Принять», вы соглашаетесь с ' +
    '<a href="' + base + 'privacy.html">политикой обработки данных</a>.</p>' +
    '<button type="button">Принять</button>';
  document.body.appendChild(box);

  box.querySelector('button').addEventListener('click', function () {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    box.parentNode.removeChild(box);
  });
})();
