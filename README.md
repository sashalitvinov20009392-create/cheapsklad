# Чипсклад — сайт аренды складских контейнеров

Статический сайт: лендинг + 15 внутренних страниц, 14 статей, `sitemap.xml`, `robots.txt`,
`.htaccess` с редиректами со старого сайта. Без сборщиков и зависимостей — открывается из папки
и заливается на любой хостинг по FTP.

## Что где лежит

| Путь | Что это |
| --- | --- |
| `index.html` | Лендинг (свои инлайн-стили и скрипты: шапка, калькулятор, модалка заявки, анимация дверей) |
| `tarify.html` | Цены, что входит в аренду, допуслуги, сравнение с гаражом/складом/самохранением |
| `podbor-konteynera.html` | Калькулятор площади, сравнение 15 и 30 м² |
| `proezd.html` | Адрес, сколько ехать, маршруты, карта |
| `uslugi.html` | Охрана, доступ 24/7, сухой контейнер, документы |
| `otzyvy.html` | Отзывы (Яндекс Карты) |
| `voprosy.html` | FAQ |
| `kontakty.html` | Реквизиты, адрес офиса и площадки, мессенджеры |
| `arenda-konteynera-15m2.html`, `arenda-konteynera-30m2.html` | Коммерческие страницы размеров |
| `hranenie-veshhej.html`, `hranenie-shin.html`, `hranenie-dokumentov.html`, `biznesu.html`, `dlya-marketplejsov.html` | Сценарии хранения |
| `stati/` | 14 статей + список |
| `oferta.html` | Договор-оферта |
| `karta-sajta.html`, `spasibo.html`, `privacy.html`, `404.html`, `franshiza.html`, `o-kompanii.html` | Служебные и информационные |
| `assets/` | Фото (webp), шрифты (Golos Text, JetBrains Mono, Unbounded), логотипы, `pages.css`, `site.css`, `site.js`, `consent.js`, `cookie.js`, `click-guard.js`, `fonts.css` |
| `tools/build/` | Генератор внутренних страниц (Node, без зависимостей) |
| `shots/` | Скрипты скриншотов и проверок Playwright |

## Сборка и проверка

Нужен Node 18+ (локально проверено на 24).

```powershell
# внутренние страницы, sitemap, robots
node tools/build/build.mjs

# проверка вёрстки-минимум: битые ссылки, якоря, alt, ленивость картинок
node tools/build/check.mjs
```

`build.mjs` пишет 16 страниц из `tools/build/pages-*.mjs` + `data.mjs` + `ui.mjs`. Правки в
`pages-info.mjs` / `pages-services.mjs` → пересобрать. Лендинг и статьи правятся вручную.

Скриншоты (нужен локальный сервер и Playwright с Chrome):

```powershell
node shots/serve.cjs                  # http://127.0.0.1:8777/
node shots/sections.cjs               # секции лендинга и страниц
node shots/check2.cjs                 # контроль overflow и cookie-баннера
```

Важно: hero-контейнер корректно рисуется только в реальном Chrome
(`chromium.launch({ channel: 'chrome' })`), в bundled Chromium Playwright он может выглядеть
как одни двери без корпуса — это артефакт headless-рендера, не баг вёрстки.

## Деплой

1. Залить содержимое папки в `public_html` (или `www`).
2. Убедиться, что включены `mod_rewrite`, `mod_expires`, `mod_deflate`, `mod_headers`.
3. `.htaccess` уже содержит: https + www, 301 со старых URL на новые страницы, кэш, gzip,
   `X-Content-Type-Options`, `Referrer-Policy`, `404.html`.
4. Проверить после переключения DNS: `https://cheapsklad.ru/tarify.html`, редиректы
   `/sizes-prices/`, `/info/faq/`, `/contact-cheapsklad/`, `404`.
5. Отправить `sitemap.xml` в Яндекс Вебмастер и Search Console, проверить зеркала.

### Домен

Сейчас канонический адрес сайта — `https://sashalitvinov20009392-create.github.io/cheapsklad/`
(там же лежит превью), `.htaccess` же рассчитан на боевой `https://www.cheapsklad.ru`.

При переезде на боевой домен поменять:

1. `tools/build/data.mjs` → `SITE.url`, затем `node tools/build/build.mjs` (перепишет canonical,
   `og:url`, JSON-LD и `sitemap.xml` на всех страницах).
2. `index.html` → `<link rel="canonical">`, `<meta property="og:url">`, и два `"url"` в JSON-LD
   (Organization и WebSite).
3. Проверить `robots.txt` (строка `Sitemap:`), `stati/*.html` (canonical) и `sitemap.xml` после
   пересборки.

## Заявки и аналитика

- Метрика: счётчик `22301821`. Загружается только после согласия («Принять» в cookie-баннере) —
  `assets/consent.js`, `assets/cookie.js`.
- Цели (reachGoal): `click_phone`, `click_whatsapp`, `click_telegram`, `form_open`,
  `form_submit`, `form_error`, `calc_use`, `scroll_prices`.
- Заявки с форм: модалка на лендинге + формы на внутренних страницах. Если задан
  `window.CSG_LEAD_ENDPOINT` (POST JSON), форма уходит на бэкенд; если нет — открывается
  WhatsApp с готовым текстом. UTM-метки подставляются в текст заявки.
- `assets/click-guard.js` — защита от двойного клика по кнопкам заявки и от накрутки.

## Что честно указано на сайте (и это надо поддерживать в актуальном виде)

- Свободно 8 из 24 контейнеров, данные на 10.12.2025, бронь без предоплаты — 7 дней.
- Допуслуги с ценами: доставка от 10 000 ₽ до 30 км (+ от 45 ₽/км), замок от 1 500 ₽, погрузка
  от 2 500 ₽/час, страхование 0,5 %/мес (мин. 500 ₽), уборка 2 000 ₽, свет/24-7/парковка — 0 ₽.
- Депозит от 10 000 ₽ — возвратный залог, не зачитывается в аренду.
- ИП Виноградов Д. А., ОГРНИП 320774600432813, площадка работает с 2012 года, ИП зарегистрирован в 2020 году.

Если свободных контейнеров станет больше или меньше — правится в трёх местах: `.avail` на
лендинге, `<p class="note">` в `tarify.html`, и блок наличия в `podbor.html`.

## Ограничения, которые остались

- Telegram: ссылка `https://t.me/+79037553015` работает, только если у получателя включён поиск
  по номеру. Как появится username — заменить в `data.mjs` (`contact.tg`), лендинге, футере и
  JSON-LD `sameAs`.
- Отзывы (4,4 / 35 оценок / 25 отзывов) — с Яндекс Карт, вручную. Реального виджета нет.
- Формы без бэкенда работают через WhatsApp; для приёма на почту/в CRM нужен `CSG_LEAD_ENDPOINT`.
