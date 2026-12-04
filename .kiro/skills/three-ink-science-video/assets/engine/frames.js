// node src/frames.js out.png t1 t2 ... [--cols n] [--w px]  -> contact sheet of film frames at those times (seconds)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const argv = process.argv.slice(2), out = argv[0];
  const ci = argv.indexOf('--cols'), wi = argv.indexOf('--w');
  const cols = ci > 0 ? +argv[ci + 1] : 4, tw = wi > 0 ? +argv[wi + 1] : 270;
  const ts = argv.slice(1).filter((a, i, A) => !a.startsWith('--') && !['--cols', '--w'].includes(A[i - 1])).map(Number).filter(x => !isNaN(x));
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.log('[error]', e.message));
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  await page.evaluate(() => window.ready);
  const url = await page.evaluate(({ ts, cols, tw }) => {
    const th = tw * 1920 / 1080, pad = 10, rows = Math.ceil(ts.length / cols);
    const c = document.createElement('canvas'); c.width = cols * tw + (cols + 1) * pad; c.height = rows * (th + 26) + (rows + 1) * pad;
    const g = c.getContext('2d'); g.fillStyle = '#16161A'; g.fillRect(0, 0, c.width, c.height);
    ts.forEach((t, i) => { window.seek(t); const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + 26 + pad);
      g.drawImage(document.getElementById('c'), x, y, tw, th); g.fillStyle = '#fff'; g.font = '700 16px monospace'; g.fillText(t.toFixed(2) + ' s  b' + (t * 2).toFixed(1), x + 4, y + th + 18); });
    return c.toDataURL('image/png');
  }, { ts, cols, tw });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close(); console.log('wrote', out, ts.length, 'frames');
})();
