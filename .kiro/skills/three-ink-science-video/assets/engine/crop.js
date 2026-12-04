// node src/crop.js <in.png> <x> <y> <w> <h> <out.png> [scale]  -> zoomed crop for close inspection
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [inp, x, y, w, h, out, sc = '1'] = process.argv.slice(2);
  const s = parseFloat(sc);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const src = 'data:image/png;base64,' + fs.readFileSync(inp).toString('base64');
  const data = await page.evaluate(async ([src, x, y, w, h, s]) => {
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }, [src, +x, +y, +w, +h, s]);
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  await browser.close();
})();
