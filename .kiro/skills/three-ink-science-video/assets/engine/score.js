// node src/score.js [-16] [soloBus] [--master] [--vo]  -> src/out/music-raw.wav (rendered in the page with OfflineAudioContext) and src/out/music.wav (mastered)
// --master skips the render and re-masters the existing music-raw.wav.
// --vo renders the voice version (renderScore({vo:1}): melodic buses dip under each narration line) to src/out/music-vo.wav,
//      mastered with the same gain and ceiling as music.wav (saved in src/out/master.json), so drums and hits stay at the same level.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const FF = path.join(__dirname, '..', '.tools', 'ffmpeg');
const LUFS = +(process.argv[2] || -16), TP = -1.5;
const ONLY_MASTER = process.argv.includes('--master'), VO = process.argv.includes('--vo');
(async () => {
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
  if (ONLY_MASTER) return master(path.join(__dirname, 'out', 'music-raw.wav'));
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[error]', e.message));
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  await page.evaluate(() => window.ready);
  const t0 = Date.now();
  const solo = (process.argv[3] || '').startsWith('--') ? '' : (process.argv[3] || '');
  const r = await page.evaluate(([s, vo]) => window.renderScore(s ? { solo: s } : vo ? { vo: 1 } : {}), [solo, VO]);
  const raw = path.join(__dirname, 'out', solo ? `stem-${solo}.wav` : VO ? 'music-raw-vo.wav' : 'music-raw.wav');
  if (solo) { fs.writeFileSync(raw, Buffer.from(r.b64, 'base64')); console.log('wrote', raw); await browser.close(); return; }
  fs.writeFileSync(raw, Buffer.from(r.b64, 'base64'));
  console.log('rendered score', ((Date.now() - t0) / 1000).toFixed(1), 's, peak', r.peak.toFixed(3), 'kicks', r.kicks);
  await browser.close();
  if (VO) { const mj = path.join(__dirname, 'out', 'master.json');
    if (!fs.existsSync(mj)) { console.log('run node src/score.js first (the voice version reuses its mastering gain)'); return; }
    master(raw, 'music-vo.wav', JSON.parse(fs.readFileSync(mj, 'utf8'))); }
  else master(raw);
})();

// Static gain to the integrated-loudness target, then a look-ahead peak limiter that only touches the kick transients crossing the ceiling.
// (loudnorm drops to its dynamic mode when target and true-peak ceiling do not both fit, which flattens the score's quiet-to-loud arc.)
// latency=1 removes the limiter's look-ahead delay so the music stays sample-aligned with the picture.
// Chromium's DynamicsCompressorNode (the mix bus in audio.js) delays its output by a fixed 6 ms look-ahead = 288 samples at 48 kHz.
// Trim it so every hit lands on its scheduled beat, pad the end back to the film length, and fade to silence before the padding (loop point).
function master(raw, name = 'music.wav', fixed = null) {
  const { spawnSync } = require('child_process');
  const PRE = 288, N = Math.round(require('./timeline.js').DURATION * 48000), FADE = 1920;
  const pre = `atrim=start_sample=${PRE},asetpts=PTS-STARTPTS,apad=whole_len=${N},afade=t=out:start_sample=${N - PRE - FADE}:nb_samples=${FADE}`;
  const out = path.join(__dirname, 'out', name);
  const measure = f => {
    const e = spawnSync(FF, ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString();
    const s = e.slice(e.lastIndexOf('Summary:'));
    return { I: +s.match(/I:\s+(-?[\d.]+) LUFS/)[1], LRA: +s.match(/LRA:\s+(-?[\d.]+) LU/)[1], TP: +s.match(/Peak:\s+(-?[\d.inf]+) dBFS/)[1] };
  };
  const m0 = measure(raw);  // trimming 6 ms of silence does not change the integrated loudness
  let gain = fixed ? fixed.gain : LUFS - m0.I, ceil = fixed ? fixed.ceil : TP - 0.5, m;
  for (let k = 0; k < (fixed ? 1 : 6); k++) {
    execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af',
      `${pre},volume=${gain.toFixed(3)}dB,alimiter=limit=${Math.pow(10, ceil / 20).toFixed(5)}:attack=5:release=80:level=0:latency=1`,
      '-ar', '48000', '-c:a', 'pcm_s16le', out]);
    m = measure(out);
    const dI = LUFS - m.I, dT = m.TP - TP;
    if (fixed || (Math.abs(dI) < 0.1 && dT <= 0)) break;
    gain += dI; if (dT > 0) ceil -= dT + 0.05;
  }
  console.log(`raw ${m0.I} LUFS, TP ${m0.TP} dBTP, LRA ${m0.LRA} LU -> gain ${gain.toFixed(2)} dB, ceiling ${ceil.toFixed(2)} dBFS`);
  console.log(`wrote ${out}: ${m.I} LUFS, TP ${m.TP} dBTP, LRA ${m.LRA} LU`);
  if (!fixed) fs.writeFileSync(path.join(__dirname, 'out', 'master.json'), JSON.stringify({ gain, ceil }));
}
