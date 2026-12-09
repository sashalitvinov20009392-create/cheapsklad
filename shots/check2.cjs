/* Скриншоты после правок по ревью: node shots/check2.cjs */
const { chromium } = require('C:/Users/sasha/tools/npm-global/node_modules/playwright');
const path = require('path');

const base = 'http://127.0.0.1:8777/';
const shots = [
  { name: 'r2-hero-1440', url: 'index.html', w: 1440, h: 900, scroll: 0 },
  { name: 'r2-hero-390',  url: 'index.html', w: 390, h: 844, scroll: 0 },
  { name: 'r2-about',     url: 'index.html', w: 1440, h: 900, text: 'Контейнерный склад рядом с Зеленоградом' },
  { name: 'r2-tarify-m',  url: 'tarify.html', w: 390, h: 900, text: 'Чем отличается от гаража' },
  { name: 'r2-proezd-m',  url: 'proezd.html', w: 390, h: 900, text: 'Сколько ехать' }
];

(async () => {
  const browser = await chromium.launch();
  for (const s of shots) {
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 90)); });
    page.on('requestfailed', (r) => errs.push('REQFAIL ' + r.url().split('/').pop().slice(0, 60)));
    await page.goto(base + s.url, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    if (s.text) {
      const h = page.getByRole('heading', { name: new RegExp(s.text) }).first();
      await h.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -80));
      await page.waitForTimeout(250);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const cookieH = await page.evaluate(() => { const c = document.getElementById('cookie'); return c ? Math.round(c.getBoundingClientRect().height) : 0; });
    await page.screenshot({ path: path.join(__dirname, s.name + '.png') });
    console.log(s.name, '| overflow:', overflow, '| cookie:', cookieH, 'px |', errs.length ? [...new Set(errs)].join(' | ') : 'no errors');
    await ctx.close();
  }
  await browser.close();
})();
