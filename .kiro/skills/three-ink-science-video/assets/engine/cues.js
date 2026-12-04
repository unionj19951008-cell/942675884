// node src/cues.js [outDir]  -> <outDir>/配音对位表.md and <outDir>/字幕-时间轴.srt, built from timeline.js (default outDir: deliver/)
// The subtitle windows follow the same rule as cueAt() in video.js, so the SRT matches the burned-in subtitles frame for frame.
const fs = require('fs'), path = require('path');
const T = require('./timeline.js');
const out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'deliver'));
fs.mkdirSync(out, { recursive: true });
const C = T.CUES, SEG = T.SEG;
const segOf = n => SEG.find(s => s.scene === n);
const mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const srtT = t => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
const subText = c => c.sub.map(line => line.map(([t]) => t).join('')).join('\n');
const STAGE_CN = { paper: '纸（铅笔）', blueprint: '蓝图', hologram: '全息' };
const TR_CN = { iris: '圆形硬边扩开', scan: '扫描线从上往下', scanUp: '扫描线从下往上', flood: '方块硬边铺满' };

// subtitle window: from 0.05 s before the line to the next line (short gap) or 0.4 s after it ends
const win = C.map((c, i) => { const n = C[i + 1]; return [c.start, Math.min(T.DURATION, (n && n.start - c.end < 0.9) ? n.start - 0.05 : c.end + 0.4)]; });
fs.writeFileSync(path.join(out, '字幕-时间轴.srt'), C.map((c, i) => `${i + 1}\n${srtT(win[i][0])} --> ${srtT(win[i][1])}\n${subText(c)}\n`).join('\n') + '\n');

const spokenS = C.reduce((a, c) => a + c.dur, 0);
const rows = C.map((c, i) => { const next = C[i + 1] ? C[i + 1].start : T.DURATION, S = segOf(c.seg);
  return `| ${i + 1} | ${mmss(c.start)} | ${mmss(c.end)} | ${(next - c.start).toFixed(1)} 秒 | ${String(Math.floor(c.start / T.SPB + 1e-6) + 1).padStart(3, '0')} | ${S.name || S.fig} | ${c.tts} |`; });
const segs = SEG.map(S => `| ${S.name || S.fig} | ${mmss(S.b0 * T.SPB)} | ${(S.nb * T.SPB).toFixed(1)} 秒 | ${STAGE_CN[S.stage]} | ${S.tr ? TR_CN[S.tr.kind] : '开头'} |`);
const md = `# 配音对位表

- 总长 ${T.DURATION} 秒，${T.BPM} BPM，每拍 ${T.SPB} 秒，共 ${T.TOTAL_BEATS} 拍。画面右上角的 BEAT 计数就是这里的拍号。
- 把每句配音的开头放在"开始"这一列的时间上。时长按每秒 ${T.CPS} 个字估算；读不完就把这一句调到 1.1 倍速，或删一两个字。
- 旁白约占全片 ${(100 * spokenS / T.DURATION).toFixed(0)}%（${spokenS.toFixed(1)} 秒）。
- 字幕已烧进画面；无字幕版可在剪映里"识别字幕"，或导入同目录的 SRT。

| # | 开始 | 预计结束 | 到下一句前可用 | 拍号 | 画面 | 配音原文（直接给 TTS） |
|---|---|---|---|---|---|---|
${rows.join('\n')}

## 分段

| 段 | 开始 | 长度 | 墨水 | 转场进入方式 |
|---|---|---|---|---|
${segs.join('\n')}

## 配乐

- 配乐和视频一样长，从 0 秒开始放，不要单独挪动。
- 配乐 -16 LUFS。叠配音时用配音专用版（旋律层已在每句话下压低），或在剪映里把配乐降 6–8 dB。
`;
fs.writeFileSync(path.join(out, '配音对位表.md'), md);
console.log(`wrote ${out}/配音对位表.md and 字幕-时间轴.srt: ${C.length} lines, narration ${spokenS.toFixed(1)} s of ${T.DURATION} s (${(100 * spokenS / T.DURATION).toFixed(0)}%)`);
