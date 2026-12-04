# 验收清单

一条条跑过，把数字报告给用户。不能验证的项目，要直接说明没法验证。

## 画面
- [ ] `node src/check.js --step 1`：0 个报错。
- [ ] 联系表：`src/stills/00-contact-sheet.png`，加上每个转场前后的 `frames.js` 抽帧，没有重叠，没有东西超出安全框，文字都看得清。
- [ ] 时长和帧数：
  ```bash
  .tools/ffmpeg -hide_banner -i deliver/X.mp4 -map 0 -c copy -f null - 2>&1 | grep -E "Duration|Stream|frame="
  ```
  帧数应该等于 `DURATION×30`，视频流标记应该是 `yuv420p(tv, bt709)`。
- [ ] 首尾循环：最后一帧扫描线快扫完，第 0 帧是开头画面，`frames.js` 抽 0 秒和片尾 -0.05 秒比较。
- [ ] 静止不超过半拍：最长的"没东西动"的连续帧应少于 15 帧。用帧差统计，见下面的脚本。超标时把每一段列出来（开始时间、帧数），逐段加慢速运动，修法见 `historical-sources.md`。

## 声音
- [ ] 母带：`I ≈ -16 LUFS`，`TP ≤ -1.5 dBTP`。
  ```bash
  .tools/ffmpeg -hide_banner -nostats -i deliver/X.mp4 -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary
  ```
- [ ] 开头 12 秒的指标：`music-report.py`，达标线见 `music-guide.md`。
- [ ] 底鼓偏离网格 ≤ 0.5 ms：先 `node src/score.js -16 kick`，再跑下面的 Python 片段。
- [ ] AAC 和 WAV 的偏差是 0 个采样。
- [ ] 转场落拍：在每个分段起点，画面帧差的峰值在第 0 或 -1 帧，最响的瞬态在 ±5 ms 内。

## 测量脚本（PYTHONPATH=.tools/py python3 -）
```python
import numpy as np, struct, subprocess
FF='.tools/ffmpeg'
def wav(p):
    d=open(p,'rb').read(); i=12
    while i<len(d):
        cid=d[i:i+4]; n=struct.unpack('<I',d[i+4:i+8])[0]
        if cid==b'data': return np.frombuffer(d[i+8:i+8+n],'<i2').reshape(-1,2).astype(np.float64)/32768
        i+=8+n+(n&1)
# 1) kick onsets vs grid (stem from: node src/score.js -16 kick; shift by the 288-sample compressor delay)
k=np.abs(wav('src/out/stem-kick.wav')).max(1)[288:]; blk=48; n=len(k)//blk; env=k[:n*blk].reshape(n,blk).max(1); ons=[]; q=0
for i,v in enumerate(env):
    if v>0.12 and q>=40: s0=max(0,(i-1)*blk); j=np.flatnonzero(k[s0:(i+1)*blk]>0.02); ons.append((s0+j[0])/48000); q=0
    q=q+1 if v<0.05 else 0
t=np.array(ons); dev=(t-np.round(t/0.125)*0.125)*1000; print(len(t),'kicks, offset ms', dev.min().round(2), dev.max().round(2))
# 2) picture change vs audio transient at each cut (edit the beat list = SEG b0 values)
MP4='deliver/X-配乐版-无字幕.mp4'
raw=subprocess.run([FF,'-v','error','-i',MP4,'-map','0:v','-vf','scale=108:192:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout
v=np.frombuffer(raw,np.uint8).reshape(-1,192,108).astype(float); vis=np.r_[0,np.abs(np.diff(v,axis=0)).mean((1,2))]
pcm=subprocess.run([FF,'-v','error','-i',MP4,'-map','0:a','-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout
a=np.frombuffer(pcm,'<i2')/32768; e=np.sqrt((a[:len(a)//240*240].reshape(-1,240)**2).mean(1)); rise=np.maximum(0,np.diff(e,prepend=0))
for b0 in [8,16,24]:
    f0=b0*15; c=f0*1600//240
    print(b0,'picture peak',int(np.argmax(vis[f0-4:f0+2]))-4,'frames; transient',(int(np.argmax(rise[c-100:c+100]))-100)*5,'ms')
# 3) longest still run (frames with mean diff < 0.05)
still=vis<0.05; best=cur=0
for s in still: cur=cur+1 if s else 0; best=max(best,cur)
print('longest still run', best, 'frames')
```

## 新旧配乐对比图
```bash
.tools/ffmpeg -hide_banner -loglevel error -y -i src/out/music-v1.wav -i src/out/music.wav -filter_complex \
"[0:a]atrim=0:16,showspectrumpic=s=1600x360:mode=combined:scale=log:fscale=log:legend=0:start=40:stop=12000[a];\
[1:a]atrim=0:16,showspectrumpic=s=1600x360:mode=combined:scale=log:fscale=log:legend=0:start=40:stop=12000[b];\
[0:a]showwavespic=s=1600x160:colors=0x9aa4b8:scale=sqrt[c];[1:a]showwavespic=s=1600x160:colors=0x2ad1a8:scale=sqrt[d];[a][b][c][d]vstack=inputs=4" \
-frames:v 1 src/stills/music-compare.png
```
