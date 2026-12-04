// node src/probe.js "<js expression>"  -> evaluates inside the render page (lib + scenes loaded) and prints JSON
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.log('[error]', e.message));
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  await page.evaluate(() => window.ready);
  const out = await page.evaluate(src => JSON.stringify((0, eval)(src)), process.argv[2]);
  console.log(out);
  await browser.close();
})();
