/* Отправка заявок в PHP-API. Если API недоступно (статический хостинг),
   форма работает по-старому — открывает WhatsApp. */
(function () {
  'use strict';

  var ENDPOINT = 'api/lead.php';
  var WA = '74957553015';

  function digits(v) { return (v || '').replace(/\D/g, ''); }

  function formName(f) {
    if (f.id === 'orderForm') return 'order';
    if (f.id === 'bookForm') return 'modal';
    if (f.classList.contains('cb-form')) return 'callback';
    return 'form';
  }

  function pickText(f) {
    if (f.classList.contains('cb-form')) {
      var tel = f.querySelector('input[type="tel"]');
      var nm = f.querySelector('input[type="text"]');
      var t = 'Перезвоните мне, пожалуйста. Телефон: ' + tel.value.trim();
      if (nm && nm.value.trim()) t += '. Имя: ' + nm.value.trim();
      return t + '. Заявка с сайта Чипсклад';
    }
    var size = f.querySelector('select');
    var phone = f.querySelector('input[type="tel"]');
    var lines = ['Заявка с сайта Чипсклад'];
    if (size && size.selectedIndex > -1) lines.push('Контейнер: ' + size.options[size.selectedIndex].text);
    lines.push('Телефон: ' + (phone ? phone.value : ''));
    var mail = f.querySelector('input[type="email"]');
    if (mail && mail.value) lines.push('E-mail: ' + mail.value);
    var what = f.querySelector('#f-what, #b-what');
    if (what && what.value) lines.push('Что хранит: ' + what.value);
    return lines.join('\n');
  }

  function payload(f) {
    var phone = f.querySelector('input[type="tel"]');
    var name = f.querySelector('#cb-name-1, input[autocomplete="name"]');
    var size = f.querySelector('select');
    var what = f.querySelector('#f-what, #b-what');
    var sizeVal = '';
    if (size) {
      sizeVal = (size.value || '').replace(/\D/g, '');
      if (sizeVal !== '15' && sizeVal !== '30') sizeVal = '';
    }
    return {
      phone: phone ? phone.value.trim() : '',
      name: name ? name.value.trim() : '',
      size: sizeVal,
      comment: what ? what.value.trim() : '',
      source: 'site',
      page: location.pathname
    };
  }

  function showOk(f, text) {
    var box = f.querySelector('.lead-ok') || document.createElement('p');
    box.className = 'lead-ok';
    box.setAttribute('role', 'status');
    box.textContent = text;
    box.style.cssText = 'margin:12px 0 0;padding:10px 12px;border-radius:10px;background:rgba(240,144,48,.12);color:#F0B47A;font-size:13.5px;line-height:1.45';
    if (!box.parentNode) f.appendChild(box);
  }

  function whatsapp(text) {
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    var a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || f.tagName !== 'FORM') return;
    if (!(f.id === 'orderForm' || f.id === 'bookForm' || f.classList.contains('cb-form'))) return;

    var tel = f.querySelector('input[type="tel"]');
    if (!tel || digits(tel.value).length < 10) return;   // пусть сработает штатная проверка
    if (f.dataset.sending === '1') { e.preventDefault(); return; }

    e.preventDefault();
    e.stopPropagation();
    f.dataset.sending = '1';

    var data = payload(f);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 3500);

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: ctrl.signal
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (res) {
      if (!res || !res.ok) throw new Error('bad response');
      f.dataset.sending = '0';
      showOk(f, f.classList.contains('cb-form')
        ? 'Заявка принята: перезвоним в рабочее время с 10 до 19.'
        : 'Заявка принята. Перезвоним в рабочее время, подтвердим наличие и пришлём договор.');
      if (typeof window.ym === 'function') {
        try { window.ym(22301821, 'reachGoal', 'lead_saved'); } catch (err) {}
      }
      f.reset();
    }).catch(function () {
      clearTimeout(timer);
      f.dataset.sending = '0';
      whatsapp(pickText(f));
    });
  }, true);
})();
