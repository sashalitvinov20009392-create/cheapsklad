/* Проверка внутренних ссылок и картинок по всем HTML-файлам сайта.
   Запуск: node tools/build/check.mjs
   Ловит битые href/src (404 при клике), пустые ссылки-заглушки и отсутствующие якоря. */

import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'node:fs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const htmlFiles = globSync('**/*.html', { cwd: ROOT, exclude: (p) => p.includes('node_modules') || p.startsWith('.git/') });

const problems = [];
let checked = 0;
let anchorsChecked = 0;

const attrRe = /\b(href|src)="([^"]*)"/gi;

for (const rel of htmlFiles) {
  const file = join(ROOT, rel);
  const html = readFileSync(file, 'utf8');
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  let m;
  attrRe.lastIndex = 0;
  while ((m = attrRe.exec(html))) {
    const [, attr, url] = m;
    const raw = url.trim();
    if (!raw || raw.startsWith('//')) continue;
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(raw)) continue;

    checked++;

    /* чистые якоря */
    if (raw.startsWith('#')) {
      const id = decodeURIComponent(raw.slice(1));
      if (id && !ids.has(id)) problems.push(`${rel}: якорь ${raw} — нет элемента с id="${id}"`);
      continue;
    }

    const [pathPart, hash] = raw.split('#');
    const clean = pathPart.split('?')[0];
    if (!clean) continue;

    const target = resolve(dirname(file), decodeURIComponent(clean));
    if (!existsSync(target)) {
      problems.push(`${rel}: ${attr}="${raw}" → файла нет`);
      continue;
    }
    if (hash && /\.html$/i.test(clean)) {
      anchorsChecked++;
      const targetHtml = readFileSync(target, 'utf8');
      const targetIds = new Set([...targetHtml.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));
      if (!targetIds.has(decodeURIComponent(hash))) {
        problems.push(`${rel}: ${attr}="${raw}" — в ${clean} нет якоря #${hash}`);
      }
    }
    if (attr.toLowerCase() === 'src' && statSync(target).size === 0) {
      problems.push(`${rel}: ${attr}="${raw}" — пустой файл`);
    }
  }
}

console.log(`Проверено файлов: ${htmlFiles.length}, ссылок: ${checked}, в том числе якорей в других файлах: ${anchorsChecked}`);
if (problems.length) {
  console.log(`Проблемы (${problems.length}):`);
  for (const p of [...new Set(problems)]) console.log('  • ' + p);
  process.exitCode = 1;
} else {
  console.log('Битых ссылок нет.');
}
