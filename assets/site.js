/* Чипсклад — общий сценарий сайта: меню, окно заявки, формы, метки UTM, появление блоков.
   Подключается на внутренних страницах. Работает без сборки и без зависимостей. */
(function () {
  'use strict';

  var WA = 'https://wa.me/74957553015';
  var PHONE = '+7 495 755-30-15';
  var d = document;

  /* ---------- метки источника ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid'];
  var utm = {};
  try {
    var q = new URLSearchParams(location.search);
    UTM_KEYS.forEach(function (k) {
      var v = q.get(k);
      if (v) { utm[k] = String(v).slice(0, 64); }
    });
    if (Object.keys(utm).length) {
      try { sessionStorage.setItem('csg_utm', JSON.stringify(utm)); } catch (e) {}
      try {
        if (!localStorage.getItem('csg_utm_first')) {
          localStorage.setItem('csg_utm_first', JSON.stringify(utm));
        }
      } catch (e) {}
    } else {
      try {
        var saved = sessionStorage.getItem('csg_utm');
        if (saved) { utm = JSON.parse(saved) || {}; }
      } catch (e) {}
    }
  } catch (e) { utm = {}; }

  function sourceLine() {
    var parts = [];
    if (utm.utm_source) { parts.push(utm.utm_source); }
    if (utm.utm_campaign) { parts.push(utm.utm_campaign); }
    if (utm.utm_content) { parts.push(utm.utm_content); }
    if (utm.utm_term) { parts.push(utm.utm_term); }
    if (!parts.length) { return ''; }
    return 'Источник: ' + parts.join(' / ');
  }

  /* ---------- цели Метрики ---------- */
  function goal(name, params) {
    try {
      if (typeof window.ym === 'function') { window.ym(22301821, 'reachGoal', name, params); }
    } catch (e) {}
  }

  if (window.__ymLoaded) {
    try {
      window.ym(22301821, 'params', {
        utm_source: utm.utm_source || '',
        utm_medium: utm.utm_medium || '',
        utm_campaign: utm.utm_campaign || '',
        utm_content: utm.utm_content || '',
        utm_term: utm.utm_term || '',
        page_group: d.body.getAttribute('data-group') || ''
      });
    } catch (e) {}
  }

  /* ---------- мобильное меню ---------- */
  var drawer = d.getElementById('drawer');
  function setDrawer(open) {
    if (!drawer) { return; }
    drawer.classList.toggle('open', open);
    d.body.style.overflow = open ? 'hidden' : '';
    var btns = d.querySelectorAll('[data-drawer-toggle]');
    for (var i = 0; i < btns.length; i++) { btns[i].setAttribute('aria-expanded', open ? 'true' : 'false'); }
    if (open) {
      var first = drawer.querySelector('a,button');
      if (first) { first.focus(); }
    }
  }
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-drawer-toggle]')) {
      e.preventDefault();
      setDrawer(!(drawer && drawer.classList.contains('open')));
      return;
    }
    if (e.target.closest('[data-drawer-close]')) { setDrawer(false); return; }
    if (drawer && drawer.classList.contains('open') && e.target.closest('#drawer a')) { setDrawer(false); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) { setDrawer(false); }
  });

  /* ---------- окно заявки ---------- */
  var modal = d.getElementById('leadModal');
  var lastFocus = null;
  function openModal(service) {
    if (!modal) { return; }
    lastFocus = d.activeElement;
    modal.hidden = false;
    d.body.classList.add('modal-open2');
    var sel = modal.querySelector('[name="size"],[name="service"]');
    if (sel && service) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === service) { sel.selectedIndex = i; break; }
      }
    }
    var ok = modal.querySelector('.lf-ok');
    if (ok) { ok.hidden = true; }
    var ph = modal.querySelector('[name="phone"]');
    setTimeout(function () { if (ph && !ph.value) { ph.focus(); } }, 90);
  }
  function closeModal() {
    if (!modal) { return; }
    modal.hidden = true;
    d.body.classList.remove('modal-open2');
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }
  d.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-modal-open]');
    if (opener) {
      e.preventDefault();
      openModal(opener.getAttribute('data-size') || opener.getAttribute('data-modal-open') || '');
      return;
    }
    if (e.target.closest('[data-modal-close]')) { closeModal(); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && !modal.hidden) { closeModal(); }
    if (e.key !== 'Tab' || !modal || modal.hidden) { return; }
    var nodes = modal.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].disabled && nodes[i].offsetParent !== null) { list.push(nodes[i]); }
    }
    if (!list.length) { return; }
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- формы заявки ---------- */
  function digits(v) { return String(v || '').replace(/\D/g, ''); }

  function sendLead(payload) {
    var ep = window.CSG_LEAD_ENDPOINT;
    if (!ep || typeof fetch !== 'function') { return Promise.resolve(false); }
    try {
      return fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify(payload)
      }).then(function (r) { return r.ok; }).catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  var forms = d.querySelectorAll('[data-lead-form]');
  Array.prototype.forEach.call(forms, function (form) {
    var nameEl = form.querySelector('[name="name"]');
    var phoneEl = form.querySelector('[name="phone"]');
    var serviceEl = form.querySelector('[name="service"]');
    var commentEl = form.querySelector('[name="comment"]');
    var consentEl = form.querySelector('[name="consent"]');
    var honey = form.querySelector('[name="website"]');
    var err = form.querySelector('.lf-err,.form-err');
    var okBox = form.querySelector('.lf-ok');
    var submit = form.querySelector('button[type="submit"]');
    var busy = false;

    function fail(msg, el) {
      if (err) { err.textContent = msg; err.hidden = false; }
      if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
    }
    function clearErr() {
      if (err) { err.hidden = true; }
      [phoneEl, consentEl].forEach(function (el) { if (el) { el.setAttribute('aria-invalid', 'false'); } });
    }

    form.addEventListener('input', clearErr);
    form.addEventListener('change', clearErr);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) { return; }
      clearErr();
      if (honey && honey.value) { return; }
      var tel = digits(phoneEl ? phoneEl.value : '');
      if (tel.length < 10 || tel.length > 11) {
        fail('Укажите телефон полностью — 10 цифр после +7.', phoneEl);
        return;
      }
      if (consentEl && !consentEl.checked) {
        fail('Отметьте согласие на обработку персональных данных.', consentEl);
        return;
      }

      var label = 'Заявка с сайта Чипсклад';
      if (serviceEl && serviceEl.value) {
        label = 'Заявка: ' + serviceEl.options[serviceEl.selectedIndex].text;
      }
      var lines = [label, 'Телефон: ' + phoneEl.value.trim()];
      if (nameEl && nameEl.value.trim()) { lines.push('Имя: ' + nameEl.value.trim()); }
      if (serviceEl && serviceEl.value) {
        lines.push('Что нужно: ' + serviceEl.options[serviceEl.selectedIndex].text);
      }
      if (commentEl && commentEl.value.trim()) { lines.push('Комментарий: ' + commentEl.value.trim()); }
      var src = sourceLine();
      if (src) { lines.push(src); }
      lines.push('Страница: ' + location.pathname + location.hash);

      var payload = {
        name: nameEl ? nameEl.value.trim() : '',
        phone: phoneEl ? phoneEl.value.trim() : '',
        service: serviceEl ? serviceEl.value : '',
        comment: commentEl ? commentEl.value.trim() : '',
        page: location.href,
        referrer: d.referrer || '',
        utm: utm
      };

      busy = true;
      if (submit) { submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Отправляем…'; }

      goal('form_submit', {
        form: form.getAttribute('data-lead-form') || 'lead',
        service: serviceEl ? serviceEl.value : '',
        utm_source: utm.utm_source || ''
      });

      sendLead(payload).then(function (sent) {
        if (sent) {
          if (okBox) {
            okBox.hidden = false;
            okBox.innerHTML = '<b>Заявка отправлена.</b> Перезвоним в рабочее время, пн–пт с 10:00 до 19:00. ' +
              'Если срочно — <a href="tel:+74957553015">' + PHONE + '</a>.';
          }
          form.reset();
        } else {
          var url = WA + '?text=' + encodeURIComponent(lines.join('\n'));
          var a = d.createElement('a');
          a.href = url; a.target = '_blank'; a.rel = 'noopener';
          d.body.appendChild(a); a.click(); a.remove();
          if (okBox) {
            okBox.hidden = false;
            okBox.innerHTML = '<b>Открыли WhatsApp</b> — отправьте готовое сообщение, и мы ответим. ' +
              'Если не открылось: <a href="tel:+74957553015">' + PHONE + '</a>.';
          }
        }
        if (submit) {
          submit.disabled = false;
          submit.textContent = submit.dataset.label || 'Отправить заявку';
        }
        busy = false;
      });
    });
  });

  /* ---------- дописать источник в готовые ссылки WhatsApp ---------- */
  var src = sourceLine();
  if (src) {
    var links = d.querySelectorAll('a[href*="wa.me/"]');
    Array.prototype.forEach.call(links, function (a) {
      var href = a.getAttribute('href');
      if (!href || href.indexOf('text=') === -1 || href.indexOf('utm%3A') !== -1) { return; }
      a.setAttribute('href', href + '%0A' + encodeURIComponent(src));
    });
  }

  /* ---------- появление блоков ---------- */
  var revs = [].slice.call(d.querySelectorAll('.rv'));
  if (revs.length) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if ('IntersectionObserver' in window && !reduce.matches) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
      revs.forEach(function (el) { io.observe(el); });
    } else {
      revs.forEach(function (el) { el.classList.add('in'); });
    }
  }

  /* ---------- настройки cookie в подвале ---------- */
  var ck = d.getElementById('cookieSettings');
  if (ck) {
    ck.addEventListener('click', function (e) {
      e.preventDefault();
      try { localStorage.removeItem('ck_ok'); } catch (e2) {}
      location.reload();
    });
  }
})();
