// node src/check.js [--step n] [--workers n]
// Seeks every n-th film frame without encoding, reports runtime errors with their times and the mean draw time.
const { chromium } = require('playwright');
const path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const T = require('./timeline.js');
  const step = +arg('step', 2), workers = +arg('workers', 7), n = Math.round(T.DURATION * T.FPS);
  const frames = []; for (let f = 0; f < n; f += step) frames.push(f);
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const errors = []; let ms = 0, count = 0;
  await Promise.all([...Array(workers)].map(async (_, w) => {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await page.goto('file://' + path.join(__dirname, 'index.html'));
    await page.evaluate(() => window.ready);
    for (let i = w; i < frames.length; i += workers) {
      const t = frames[i] / T.FPS;
      const r = await page.evaluate(t => {
        const a = performance.now();
        try { window.seek(t); return { ms: performance.now() - a }; } catch (e) { return { err: e.message + ' | ' + (e.stack || '').split('\n')[1] }; }
      }, t);
      if (r.err) errors.push(`${t.toFixed(3)} s  ${r.err}`); else { ms += r.ms; count++; }
    }
    await page.close();
  }));
  await browser.close();
  errors.sort((a, b) => parseFloat(a) - parseFloat(b));
  console.log(`checked ${frames.length} frames, ${errors.length} errors, mean draw ${(ms / Math.max(1, count)).toFixed(1)} ms`);
  errors.slice(0, 40).forEach(e => console.log(e));
})();
