/* Сборка статических страниц сайта.
   Запуск:  node tools/build/build.mjs
   Пишет HTML в корень репозитория, а также sitemap.xml и robots.txt.
   Node 18+, без зависимостей. */

import { writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE, ARTICLES } from './data.mjs';
import * as svc from './pages-services.mjs';
import * as inf from './pages-info.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/* [файл, фабрика, приоритет в sitemap, частота обновления] */
const PAGES = [
  ['tarify.html', inf.tarify, 0.9, 'monthly'],
  ['podbor-konteynera.html', inf.podbor, 0.8, 'monthly'],
  ['proezd.html', inf.proezd, 0.7, 'yearly'],
  ['otzyvy.html', inf.otzyvy, 0.7, 'monthly'],
  ['voprosy.html', inf.voprosy, 0.7, 'monthly'],
  ['kontakty.html', inf.kontakty, 0.7, 'yearly'],
  ['o-kompanii.html', inf.about, 0.7, 'yearly'],
  ['karta-sajta.html', inf.karta, 0.3, 'yearly'],

  ['uslugi.html', svc.uslugi, 0.9, 'monthly'],
  ['arenda-konteynera-15m2.html', svc.plan15, 0.9, 'monthly'],
  ['arenda-konteynera-30m2.html', svc.plan30, 0.9, 'monthly'],
  ['biznesu.html', svc.biznes, 0.8, 'monthly'],
  ['dlya-marketplejsov.html', svc.market, 0.8, 'monthly'],
  ['hranenie-veshhej.html', svc.things, 0.8, 'monthly'],
  ['hranenie-shin.html', svc.tires, 0.7, 'yearly'],
  ['hranenie-dokumentov.html', svc.docs, 0.7, 'yearly']
];

/* Страницы, которые не попадают в sitemap: служебные (просьба к поисковику — noindex) */
const NOT_IN_SITEMAP = ['spasibo.html'];

const warnings = [];
const results = [];

for (const [file, factory, priority, freq] of PAGES) {
  let html = '';
  try {
    html = factory();
  } catch (err) {
    console.error(`\n✖ ${file}: ${err.message}`);
    console.error(err.stack.split('\n').slice(1, 4).join('\n'));
    warnings.push(`${file}: ошибка сборки — ${err.message}`);
    continue;
  }

  /* --- базовые проверки, чтобы не выложить сломанную страницу --- */
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) warnings.push(`${file}: H1 ${h1} шт. (должен быть ровно один)`);
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/);
  const descM = html.match(/<meta name="description" content="([\s\S]*?)"/);
  if (!titleM) warnings.push(`${file}: нет <title>`);
  else if (titleM[1].length > 75) warnings.push(`${file}: title ${titleM[1].length} симв. (>75)`);
  if (!descM) warnings.push(`${file}: нет description`);
  else if (descM[1].length > 200) warnings.push(`${file}: description ${descM[1].length} симв. (>200)`);
  if (!/rel="canonical"/.test(html)) warnings.push(`${file}: нет canonical`);
  for (const bad of ['undefined', '[object Object]', 'NaN', '${']) {
    if (html.includes(bad)) warnings.push(`${file}: в выводе встречается «${bad}»`);
  }
  if (!/assets\/site\.css/.test(html)) warnings.push(`${file}: не подключён site.css`);

  const out = join(ROOT, file);
  writeFileSync(out, html, 'utf8');
  results.push([file, Buffer.byteLength(html, 'utf8'), priority, freq]);
}

/* --- sitemap.xml --- */
const today = new Date().toISOString().slice(0, 10);
const entries = [
  ['index.html', 1.0, 'weekly'],
  ...PAGES.filter(([f]) => !NOT_IN_SITEMAP.includes(f)).map(([f, , p, c]) => [f, p, c]),
  ...ARTICLES.map(([slug]) => [`stati/${slug}`, 0.6, 'yearly']),
  ['stati/index.html', 0.6, 'monthly']
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    ([p, prio, freq]) => `  <url>
    <loc>${SITE.url}/${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${prio.toFixed(1)}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
writeFileSync(join(ROOT, 'sitemap.xml'), sitemap, 'utf8');

/* --- robots.txt --- */
writeFileSync(
  join(ROOT, 'robots.txt'),
  `User-agent: *
Allow: /
Disallow: /spasibo.html

Sitemap: ${SITE.url}/sitemap.xml
`,
  'utf8'
);

/* --- отчёт --- */
const kb = (n) => (n / 1024).toFixed(1).padStart(6) + ' КБ';
console.log('\nСобрано страниц: ' + results.length);
for (const [f, size] of results) console.log('  ' + f.padEnd(34) + kb(size));
console.log('  sitemap.xml / robots.txt — обновлены (' + entries.length + ' URL)');

if (warnings.length) {
  console.log('\nЗамечания (' + warnings.length + '):');
  for (const w of warnings) console.log('  • ' + w);
  process.exitCode = 1;
} else {
  console.log('\nЗамечаний нет.');
}
