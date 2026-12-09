/* UI-кит для сборки страниц: head, шапка, меню, крошки, формы, подвал, schema.org. */

import { SITE, NAV } from './data.mjs';

export const e = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const tel = (v) => 'tel:' + v.replace(/[^\d+]/g, '');

export const ICON = {
  phone:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 4.9c0-.7.6-1.3 1.3-1.3h2.4c.6 0 1.1.4 1.2 1l.6 2.6c.1.5-.1 1-.5 1.3l-1.3.9a10.4 10.4 0 0 0 5.4 5.4l.9-1.3c.3-.4.8-.6 1.3-.5l2.6.6c.6.1 1 .6 1 1.2v2.4c0 .7-.6 1.3-1.3 1.3h-.6A13.6 13.6 0 0 1 4.5 5.5z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.8 7 8.2 6 8.2-6"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2zm0 2a8 8 0 0 1 0 16 8 8 0 0 1-4-1.1l-.4-.2-2.7.7.7-2.6-.2-.4A8 8 0 0 1 12 4zm-2.8 4c-.2 0-.5 0-.7.3-.3.3-.9.9-.9 2s.8 2.2 1 2.4c.2.3 1.6 2.6 4 3.5 2 .8 2.4.7 2.8.6.5 0 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.7-.4-1.4-.6c-.2-.1-.4-.1-.5.1l-.6.8c-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-3.1-2.8c-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3 0-.5l-.6-1.4c-.1-.3-.3-.4-.5-.4z"/></svg>',
  tg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.3 6.6-1.5 7.1c-.1.5-.4.6-.8.4l-2.2-1.6-1.1 1c-.1.1-.2.2-.4.2l.2-2.3 4.1-3.7c.2-.2 0-.3-.3-.1l-5 3.2-2.2-.7c-.5-.1-.5-.5.1-.7l8.5-3.3c.4-.1.7.1.6.5z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>',
  arrow:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13m-5-6 6 6-6 6"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8z"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.2 12 4l9 4.2v9.6L12 22l-9-4.2z"/><path d="M3 8.2 12 12.4l9-4.2M12 12.4V22"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5V20h16V9.5"/><path d="M3 9.5 5 4h14l2 5.5"/><path d="M9.5 20v-5.5h5V20"/></svg>',
  shield:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.8 6v6c0 4.4 3 7.6 7.2 9 4.2-1.4 7.2-4.6 7.2-9V6z"/><path d="m9 12 2.2 2.2L15.4 10"/></svg>',
  truck:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h10.5v10H3z"/><path d="M13.5 10h4l3 3.2v3.3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="m10.8 10.8 9 9M16 16l2-2M18.5 18.5l2-2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h7.5L19 9v11.5H6z"/><path d="M13.5 3.5V9H19M9 13h6M9 16.5h4"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 10.5 8.5-7 8.5 7V20h-6v-5.5h-5V20h-6z"/></svg>',
  wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3v5.6M12 15.4V21M3 12h5.6M15.4 12H21"/></svg>',
  calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.2"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/></svg>'
};

const logoMark = `<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="9" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/><path d="M11 15.4 20 11l9 4.4v9.2L20 29l-9-4.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M11 15.4 20 19.6l9-4.2M20 19.6V29" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" opacity=".65"/></svg>`;

export function brand(href = 'index.html') {
  return `<a class="brand" href="${href}" aria-label="Чипсклад — на главную">${logoMark}<span class="brand-t">ЧИП<b>СКЛАД</b></span></a>`;
}

export function header({ active = '' } = {}) {
  const links = NAV.map(
    (n) =>
      `<a href="${n.href}"${n.key === active ? ' class="on" aria-current="page"' : ''}>${e(n.label)}</a>`
  ).join('');
  return `<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    ${brand()}
    <nav class="hdr-nav" aria-label="Основная навигация">${links}</nav>
    <div class="hdr-acts">
      <a class="hdr-rate" href="otzyvy.html" aria-label="Рейтинг ${SITE.rating} из 5 на Яндекс Картах"><b>${SITE.rating}</b><i>${SITE.reviewsCount} отзывов</i></a>
      <a class="hdr-tel" href="${tel(SITE.phone)}" data-goal="phone_click"><span>${e(SITE.phone)}</span></a>
      <a class="btn btn-sm" href="#lead" data-modal-open="30" data-goal="book_click">Забронировать</a>
      <button class="burger" id="burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="drawer"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="drw-ovl" id="drwOvl" hidden></div>
<aside class="drw" id="drawer" aria-hidden="true" aria-label="Меню сайта">
  <nav class="drw-nav" aria-label="Мобильная навигация">
    ${NAV.map((n) => `<a href="${n.href}"${n.key === active ? ' class="on"' : ''}>${e(n.label)}</a>`).join('\n    ')}
  </nav>
  <div class="drw-sep"></div>
  <div class="drw-rate">${ICON.star}<span><b>${SITE.rating}</b> из 5 · ${SITE.reviewsCount} отзывов на Яндекс Картах</span></div>
  <div class="drw-acts">
    <a class="btn btn-full" href="#lead" data-modal-open="30" data-goal="book_click">Забронировать контейнер</a>
    <a class="btn btn-ghost btn-full" href="${SITE.wa}" target="_blank" rel="noopener" data-goal="messenger_click">${ICON.wa} WhatsApp</a>
  </div>
  <div class="drw-sep"></div>
  <a class="drw-tel" href="${tel(SITE.phone)}" data-goal="phone_click">${e(SITE.phone)}</a>
  <p class="drw-note">${e(SITE.siteShort)}<br>Доступ 24/7 после оформления договора</p>
</aside>`;
}

export function crumbs(items) {
  const list = [{ label: 'Главная', href: 'index.html' }, ...items];
  const inner = list
    .map((c, i) =>
      i === list.length - 1
        ? `<span aria-current="page">${e(c.label)}</span>`
        : `<a href="${c.href}">${e(c.label)}</a>`
    )
    .join('<i aria-hidden="true">/</i>');
  return `<nav class="crumbs" aria-label="Хлебные крошки">${inner}</nav>`;
}

export function pageHead({
  title,
  desc,
  path,
  canonical,
  noindex = false,
  extraCss = '',
  ogType = 'website',
  ogImage
}) {
  const canon = canonical || (path ? SITE.url + '/' + path : SITE.url + '/');
  const img = ogImage || SITE.url + '/' + SITE.ogImage;
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${canon}">
${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
<meta name="theme-color" content="#10161B">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Чипсклад">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2310161B'/%3E%3Cpath d='M8 12.5 16 9l8 3.5v7L16 23l-8-3.5z' fill='none' stroke='%23F09030' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://mc.yandex.ru">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/pages.css">
<link rel="stylesheet" href="assets/site.css">${extraCss ? '\n' + extraCss : ''}
<script src="assets/consent.js" defer></script>
</head>`;
}

export function leadForm({
  id = 'lead',
  group = 'site',
  size = '',
  title = 'Забронировать контейнер',
  sub = 'Перезвоним в рабочее время и ответим на вопросы. Или сразу продолжим в WhatsApp.',
  compact = false
} = {}) {
  const sizes = [
    ['15', '15 м² — 12 900 ₽/мес'],
    ['30', '30 м² — 16 900 ₽/мес'],
    ['45', '45 м² (два контейнера) — 29 800 ₽/мес'],
    ['', 'Ещё не знаю — помогите подобрать']
  ]
    .map(
      ([v, t]) =>
        `<option value="${v}"${v === size ? ' selected' : ''}>${e(t)}</option>`
    )
    .join('');
  return `<form class="lf" id="${id}" data-lead-form data-group="${e(group)}" novalidate>
  <div class="lf-head"><b>${e(title)}</b><span>${e(sub)}</span></div>
  <div class="lf-grid">
    <label class="lf-f"><span>Телефон <em>*</em></span>
      <input type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="+7 900 000-00-00" required>
    </label>
    <label class="lf-f"><span>Размер</span>
      <select name="size">${sizes}</select>
    </label>
  </div>
  ${
    compact
      ? ''
      : `<label class="lf-f"><span>Что храните и на какой срок</span>
      <textarea name="comment" rows="2" placeholder="Например: мебель и коробки из двушки, на 3 месяца"></textarea>
    </label>`
  }
  <div class="lf-hidden" aria-hidden="true">
    <label>Не заполняйте<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
    <input type="hidden" name="utm_source" value="">
    <input type="hidden" name="utm_medium" value="">
    <input type="hidden" name="utm_campaign" value="">
    <input type="hidden" name="utm_content" value="">
    <input type="hidden" name="utm_term" value="">
    <input type="hidden" name="yclid" value="">
    <input type="hidden" name="page" value="">
  </div>
  <label class="lf-ck">
    <input type="checkbox" name="consent" required>
    <span>Согласен с <a href="privacy.html" target="_blank" rel="noopener">политикой конфиденциальности</a> и обработкой персональных данных</span>
  </label>
  <p class="lf-err" role="alert" hidden></p>
  <div class="lf-sub">
    <button class="btn btn-full" type="submit">Забронировать</button>
    <a class="lf-alt" href="${SITE.wa}" target="_blank" rel="noopener">${ICON.wa} Написать в WhatsApp</a>
  </div>
  <div class="lf-ok" role="status" hidden>
    <strong>Заявка отправлена.</strong>
    <span>Скопировали ваш номер. Перезвоним в рабочее время — пн–пт, 10:00–19:00. Если нужно срочно, позвоните: <a href="${tel(SITE.phone)}">${e(SITE.phone)}</a>.</span>
  </div>
</form>`;
}

export function leadModal() {
  return `<div class="modal2" id="leadModal" hidden>
  <div class="modal2-ovl" data-modal-close></div>
  <div class="modal2-box" role="dialog" aria-modal="true" aria-labelledby="leadModalT">
    <button class="modal2-x" type="button" data-modal-close aria-label="Закрыть">${ICON.close}</button>
    <h2 id="leadModalT" class="modal2-t">Забронировать контейнер</h2>
    <p class="modal2-s">Свободные контейнеры есть почти всегда. Ответим на вопросы и забронируем на удобную дату.</p>
    ${leadForm({ id: 'leadFormModal', group: 'modal', compact: true })}
  </div>
</div>`;
}

const footCols = [
  {
    t: 'Услуги',
    links: [
      ['arenda-konteynera-15m2.html', 'Контейнер 15 м²'],
      ['arenda-konteynera-30m2.html', 'Контейнер 30 м²'],
      ['biznesu.html', 'Склад для бизнеса'],
      ['dlya-marketplejsov.html', 'Склад для маркетплейсов'],
      ['hranenie-veshhej.html', 'Вещи и мебель'],
      ['hranenie-shin.html', 'Шины и колёса'],
      ['hranenie-dokumentov.html', 'Документы и архив']
    ]
  },
  {
    t: 'Компания',
    links: [
      ['o-kompanii.html', 'О компании'],
      ['otzyvy.html', 'Отзывы'],
      ['tarify.html', 'Цены и тарифы'],
      ['stati/index.html', 'Статьи о хранении'],
      ['kontakty.html', 'Контакты'],
      ['karta-sajta.html', 'Карта сайта']
    ]
  },
  {
    t: 'Помощь',
    links: [
      ['voprosy.html', 'Вопросы и ответы'],
      ['proezd.html', 'Как проехать'],
      ['podbor-konteynera.html', 'Какой размер выбрать'],
      ['franshiza.html', 'Инвесторам'],
      ['oferta.html', 'Договор-оферта'],
      ['privacy.html', 'Политика конфиденциальности']
    ]
  }
];

export function footer() {
  const cols = footCols
    .map(
      (c) => `<div class="f-col"><h3>${e(c.t)}</h3><ul>${c.links
        .map(([h, t]) => `<li><a href="${h}">${e(t)}</a></li>`)
        .join('')}</ul></div>`
    )
    .join('\n    ');
  return `<footer class="ft">
  <div class="wrap ft-in">
    <div class="f-brand">
      ${brand()}
      <p>Аренда складских контейнеров 15 и 30 м² на Ленинградском шоссе, 37-й км. Охраняемая площадка, доступ 24/7, дешевле, чем склад в Москве.</p>
      <div class="f-rate">${ICON.star}<span><b>${SITE.rating}</b> из 5 · ${SITE.ratingCount} оценок · <a href="${SITE.mapsReviews}" target="_blank" rel="noopener">Яндекс Карты</a></span></div>
      <div class="f-msgr">
        <a href="${SITE.wa}" target="_blank" rel="noopener" aria-label="WhatsApp" data-goal="messenger_click">${ICON.wa}</a>
        <a href="${SITE.tg}" target="_blank" rel="noopener" aria-label="Telegram" data-goal="messenger_click">${ICON.tg}</a>
        <a href="${tel(SITE.phone)}" aria-label="Позвонить" data-goal="phone_click">${ICON.phone}</a>
      </div>
    </div>
    ${cols}
    <div class="f-col f-cont">
      <h3>Контакты</h3>
      <a class="f-tel" href="${tel(SITE.phone)}" data-goal="phone_click">${e(SITE.phone)}</a>
      <a href="mailto:${SITE.email}">${e(SITE.email)}</a>
      <p>${ICON.pin}<span>${e(SITE.siteAddress)}</span></p>
      <p>${ICON.clock}<span>Склад — круглосуточно<br>Офис — ${e(SITE.officeHours)}<br>${e(SITE.office)}</span></p>
      <a class="btn btn-ghost btn-sm" href="#lead" data-modal-open="30" data-goal="book_click">Забронировать</a>
    </div>
  </div>
  <div class="wrap ft-legal">
    <p>© ${SITE.since}–${new Date().getFullYear()} «Чипсклад». ${e(SITE.legalName)} · ИНН ${SITE.inn} · ОГРНИП ${SITE.ogrnip}</p>
    <p>Цены на сайте не являются публичной офертой: точная стоимость фиксируется в договоре. <a href="oferta.html">Договор-оферта</a> · <a href="privacy.html">Политика конфиденциальности</a> · <a href="karta-sajta.html">Карта сайта</a> · <button id="cookieSettings" type="button">Настройки cookie</button></p>
  </div>
</footer>
<div class="mbar" aria-label="Быстрая связь">
  <a class="mbar-call" href="${tel(SITE.phone)}" data-goal="phone_click">${ICON.phone}<span>Позвонить</span></a>
  <a class="mbar-call" href="${SITE.wa}" target="_blank" rel="noopener" data-goal="messenger_click">${ICON.wa}<span>WhatsApp</span></a>
  <a class="mbar-book" href="#lead" data-modal-open="30" data-goal="book_click">${ICON.key}<span>Забронировать</span></a>
</div>`;
}

export function scripts(extra = '') {
  return `<script src="assets/site.js" defer></script>
<script src="assets/click-guard.js"></script>
<script src="assets/cookie.js" defer></script>${extra ? '\n' + extra : ''}`;
}

export function page({
  title,
  desc,
  path,
  active = '',
  crumbs: cr = [],
  body,
  extraCss = '',
  extraJs = '',
  jsonld = [],
  noindex = false,
  wide = false,
  ogType = 'website',
  cls = ''
}) {
  const schema = jsonld.filter(Boolean).map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n');
  return `${pageHead({ title, desc, path, noindex, extraCss, ogType })}
<body class="${cls}"${noindex ? ' data-noindex' : ''}>
<a class="skip" href="#main">Перейти к содержимому</a>
${header({ active })}
<main id="main">
  <div class="${wide ? 'wrap wrap-wide' : 'wrap'}">
    ${cr.length ? crumbs(cr) : ''}
${body}
${/id="lead"/.test(body) ? '' : '<span id="lead" aria-hidden="true" style="display:block;height:0;scroll-margin-top:96px"></span>'}
  </div>
</main>
${footer()}
<div class="msgr" aria-label="Написать нам">
  <a href="${SITE.wa}" target="_blank" rel="noopener" aria-label="WhatsApp" data-goal="messenger_click">${ICON.wa}</a>
  <a href="${SITE.tg}" target="_blank" rel="noopener" aria-label="Telegram" data-goal="messenger_click">${ICON.tg}</a>
</div>
${leadModal()}
${scripts(extraJs)}
${schema}
</body>
</html>
`;
}

/* --- переиспользуемые блоки --- */

export const H2 = (t, sub = '') =>
  `<div class="sec-h"><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;

export const ctaBand = (h = 'Приезжайте, посмотрите контейнер и забирайте ключ', sub = '') => `<section class="band">
  <div>
    <h2>${h}</h2>
    <p>${sub || 'Покажем свободные контейнеры, площадку и въезд. Договор оформляем на месте или удалённо — как удобнее.'}</p>
  </div>
  <div class="band-acts">
    <a class="btn" href="${tel(SITE.phone)}" data-goal="phone_click">${ICON.phone} ${e(SITE.phone)}</a>
    <a class="btn btn-ghost" href="#lead" data-modal-open="30" data-goal="book_click">Забронировать</a>
  </div>
</section>`;

export const faqList = (pairs) => `<div class="faq">${pairs
  .map((p) => `<details class="faq-i"><summary><span>${e(p.q)}</span></summary><div class="faq-b">${p.a}</div></details>`)
  .join('\n')}</div>`;

export const relLinks = (items, title = 'Читайте также') => `<section class="rel-sec">
  <h2>${e(title)}</h2>
  <div class="rel">${items
    .map(([h, t]) => `<a href="${h}"><span>${e(t)}</span>${ICON.arrow}</a>`)
    .join('')}</div>
</section>`;

export const tbl = (head, rows, cls = '') => `<div class="tbl-wrap"><table class="tbl${cls ? ' ' + cls : ''}">
  <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;

/* --- schema.org --- */

export function orgSchema(rating = true) {
  const s = {
    '@context': 'https://schema.org',
    '@type': 'SelfStorage',
    '@id': SITE.url + '/#org',
    name: 'Чипсклад',
    alternateName: 'cheapsklad',
    url: SITE.url + '/',
    description:
      'Аренда складских контейнеров 15 и 30 м² на охраняемой площадке в Ржавках на Ленинградском шоссе, 37-й км. Доступ 24/7, договор с ИП и ООО.',
    telephone: SITE.phone,
    email: SITE.email,
    image: SITE.url + '/assets/og-container-1200x630.png',
    logo: SITE.url + '/assets/brand/chipsklad-mark.svg',
    priceRange: '12 900–29 800 ₽',
    currenciesAccepted: 'RUB',
    paymentAccepted: 'Наличные, банковская карта, безналичный расчёт',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Ленинградское шоссе, 37-й километр, стр. 1',
      addressLocality: 'пос. Ржавки',
      addressRegion: 'Московская область',
      postalCode: '141532',
      addressCountry: 'RU'
    },
    geo: { '@type': 'GeoCoordinates', latitude: SITE.coords.lat, longitude: SITE.coords.lon },
    hasMap: SITE.mapsOrg,
    areaServed: [
      { '@type': 'City', name: 'Москва' },
      { '@type': 'City', name: 'Зеленоград' },
      { '@type': 'City', name: 'Солнечногорск' },
      { '@type': 'City', name: 'Химки' }
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '10:00',
        closes: '19:00',
        description: 'Офис продаж'
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59',
        description: 'Доступ к контейнерам — круглосуточно'
      }
    ],
    sameAs: [SITE.mapsOrg, 'https://t.me/+79037553015']
  };
  if (rating) {
    s.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: '4.4',
      reviewCount: '35',
      bestRating: '5',
      worstRating: '1'
    };
  }
  return s;
}

export function breadcrumbSchema(items, path = '') {
  const list = [{ label: 'Главная', href: 'index.html' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: list.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: c.href ? SITE.url + '/' + c.href : SITE.url + '/' + path
    }))
  };
}

export function faqSchema(pairs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pairs.map((p) => ({
      '@type': 'Question',
      name: p.q,
      acceptedAnswer: { '@type': 'Answer', text: p.a.replace(/<[^>]+>/g, '') }
    }))
  };
}

export function offerSchema(plan) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Аренда складского контейнера ' + plan.size,
    description:
      'Складской контейнер ' + plan.size + ' на охраняемой площадке в Ржавках: доступ 24/7, видеонаблюдение, парковка.',
    image: SITE.url + '/' + plan.image,
    brand: { '@type': 'Brand', name: 'Чипсклад' },
    offers: {
      '@type': 'Offer',
      url: SITE.url + '/' + plan.slug,
      priceCurrency: 'RUB',
      price: plan.price,
      availability: 'https://schema.org/InStock',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: plan.price,
        priceCurrency: 'RUB',
        unitCode: 'MON',
        billingDuration: 'P1M'
      },
      seller: { '@id': SITE.url + '/#org' }
    }
  };
}

export function serviceSchema(name, slug, price, desc) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    serviceType: name,
    description: desc,
    url: SITE.url + '/' + slug,
    provider: { '@id': SITE.url + '/#org' },
    areaServed: 'Москва и Московская область',
    offers: { '@type': 'Offer', priceCurrency: 'RUB', price, availability: 'https://schema.org/InStock' }
  };
}
