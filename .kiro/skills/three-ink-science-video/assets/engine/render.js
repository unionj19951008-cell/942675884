// node src/render.js [scene ...]  -> src/stills/*.png, src/guides/*.png, contact sheet when rendering all
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const only = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.log('[error]', e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  await page.evaluate(() => window.ready);
  const names = await page.evaluate(() => window.scenes);
  for (const d of ['stills', 'guides']) fs.mkdirSync(path.join(__dirname, d), { recursive: true });
  const shots = [];
  for (const [i, name] of names.entries()) {
    const file = `${String(i + 1).padStart(2, '0')}-${name}.png`;
    if (only.length && !only.includes(name)) { const p = path.join(__dirname, 'stills', file); if (fs.existsSync(p)) shots.push('data:image/png;base64,' + fs.readFileSync(p).toString('base64')); continue; }
    const t0 = Date.now();
    const clean = await page.evaluate(n => { window.render(n); return document.getElementById('c').toDataURL('image/png'); }, name);
    fs.writeFileSync(path.join(__dirname, 'stills', file), Buffer.from(clean.split(',')[1], 'base64'));
    const g = await page.evaluate(() => { window.guides(); return document.getElementById('c').toDataURL('image/png'); });
    fs.writeFileSync(path.join(__dirname, 'guides', file), Buffer.from(g.split(',')[1], 'base64'));
    shots.push(clean); console.log('rendered', file, (Date.now() - t0) + 'ms');
  }
  const sheet = await page.evaluate(async shots => {
    const w = 270, h = 480, pad = 12, cols = 4, rows = Math.ceil(shots.length / cols);
    const c = document.createElement('canvas'); c.width = cols * w + (cols + 1) * pad; c.height = rows * h + (rows + 1) * pad;
    const g = c.getContext('2d'); g.fillStyle = '#16161A'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = shots[i]; await im.decode(); g.drawImage(im, pad + (i % cols) * (w + pad), pad + Math.floor(i / cols) * (h + pad), w, h); }
    return c.toDataURL('image/png');
  }, shots);
  fs.writeFileSync(path.join(__dirname, 'stills', '00-contact-sheet.png'), Buffer.from(sheet.split(',')[1], 'base64'));
  await browser.close();
})();
