const puppeteer = require('puppeteer');
const { BlockedError } = require('./errors');

// One headless browser, one page at a time. No disguises: if a store refuses a
// plain visit, that is recorded as blocked and left alone.
async function openBrowser() {
  const browser = await puppeteer.launch({ headless: true });
  return {
    async html(url, { settleMs = 6000 } = {}) {
      const page = await browser.newPage();
      try {
        await page.setViewport({ width: 1366, height: 900 });
        const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        const status = res?.status() ?? 0;
        if (status >= 400) throw new BlockedError(`HTTP ${status}`);
        await new Promise((r) => setTimeout(r, settleMs));
        const title = await page.title();
        if (/access denied|captcha|robot check|are you a human/i.test(title)) {
          throw new BlockedError(title);
        }
        return await page.content();
      } finally {
        await page.close();
      }
    },
    close: () => browser.close(),
  };
}

module.exports = { openBrowser };
