/* Скриншоты блоков через локальный сервер: node shots/sections.cjs */
const { chromium } = require('C:/Users/sasha/tools/npm-global/node_modules/playwright');
const path = require('path');

const base = 'http://127.0.0.1:8777/';
const targets = [
  { name: 'land-tariffs',  url: 'index.html',  sel: '#tariffs',                          w: 1440, h: 1000, el: true },
  { name: 'land-trip',     url: 'index.html',  sel: '.trip',                             w: 1440, h: 1000, el: true },
  { name: 'tarify-extra',  url: 'tarify.html', text: 'Чем отличается от гаража',         w: 1440, h: 1100 },
  { name: 'tarify-extra-m',url: 'tarify.html', text: 'Чем отличается от гаража',         w: 390,  h: 900 },
  { name: 'tarify-avail',  url: 'tarify.html', text: 'Что оплачивается отдельно',        w: 1440, h: 1100 },
  { name: 'proezd-time',   url: 'proezd.html', text: 'Сколько ехать',                    w: 1440, h: 1000 },
  { name: 'proezd-time-m', url: 'proezd.html', text: 'Сколько ехать',                    w: 390,  h: 900 },
  { name: 'oferta-dl',     url: 'oferta.html', sel: '.doc-actions',                      w: 1440, h: 900, el: true }
];

(async () => {
  const browser = await chromium.launch();
  for (const t of targets) {
    const ctx = await browser.newContext({ viewport: { width: t.w, height: t.h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 100)); });
    page.on('requestfailed', (r) => errs.push('REQFAIL ' + r.url().split('/').pop()));
    await page.goto(base + t.url, { waitUntil: 'load' });
    await page.waitForTimeout(350);

    const out = path.join(__dirname, t.name + '.png');
    if (t.el) {
      const el = page.locator(t.sel).first();
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await el.screenshot({ path: out });
    } else {
      const h = page.getByRole('heading', { name: new RegExp(t.text), level: 2 }).first();
      await h.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -90));
      await page.waitForTimeout(250);
      await page.screenshot({ path: out });
    }
    console.log(t.name, 'ok', errs.length ? '| ' + [...new Set(errs)].join(' | ') : '| no errors');
    await ctx.close();
  }
  await browser.close();
})();
