// node src/film.js [--from s] [--to s] [--workers n] [--subs 0|1] [--out file.mp4] [--crf n] [--fmt png|jpeg]
// Renders window.seek(t) for every frame, splits the range across pages, pipes PNG (lossless) frames into one ffmpeg per worker,
// then joins the pieces without re-encoding.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const FF = path.join(__dirname, '..', '.tools', 'ffmpeg');
// Canvas pixels are sRGB. Convert to BT.709 limited-range 4:2:0 explicitly (JPEG input is BT.601 full range) and tag the frames,
// so players and the Douyin transcoder do not crush the paper white or shift the cobalt ink.
const VF = fmt => (fmt === 'png' ? 'scale=out_color_matrix=bt709:out_range=tv' : 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv')
  + ':flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709';
module.exports = { VF };
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
if (require.main === module) (async () => {
  const T = require('./timeline.js');
  const fps = T.FPS, from = +arg('from', 0), to = +arg('to', T.DURATION), workers = +arg('workers', 6), subs = arg('subs', '1') === '1';
  const out = path.resolve(arg('out', path.join(__dirname, 'out', subs ? 'picture.mp4' : 'picture-nosub.mp4'))), crf = arg('crf', '17'), fmt = arg('fmt', 'png');
  const f0 = Math.round(from * fps), f1 = Math.round(to * fps), n = f1 - f0;
  const tmp = path.join(__dirname, 'out', 'parts'); fs.mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const per = Math.ceil(n / workers), t0 = Date.now(); let done = 0;
  const parts = [];
  await Promise.all([...Array(workers)].map(async (_, w) => {
    const a = f0 + w * per, b = Math.min(f1, a + per); if (a >= b) return;
    const file = path.join(tmp, `part-${String(w).padStart(2, '0')}.mp4`); parts[w] = file;
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('pageerror', e => console.log('[error]', w, e.message));
    await page.goto('file://' + path.join(__dirname, 'index.html'));
    await page.evaluate(() => window.ready);
    await page.evaluate(s => window.setSubs(s), subs);
    const ff = spawn(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', fmt === 'png' ? 'png' : 'mjpeg', '-i', '-',
      '-vf', VF(fmt), '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(fps), file]);
    ff.stderr.on('data', d => process.stderr.write(d));
    for (let f = a; f < b; f++) {
      const url = await page.evaluate(([t, png]) => { window.seek(t); const c = document.getElementById('c'); return png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.96); }, [f / fps, fmt === 'png']);
      const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (++done % 150 === 0) console.log(`${done}/${n} frames  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await page.close();
  }));
  await browser.close();
  const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
  execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
  console.log('wrote', out, n, 'frames in', ((Date.now() - t0) / 1000).toFixed(0), 's');
})();
