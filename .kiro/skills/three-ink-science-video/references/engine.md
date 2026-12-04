# 引擎 API 与命令

所有命令都在项目目录下运行（就是 `new-video.sh` 建的目录）。

## 文件
| 文件 | 内容 | 改不改 |
|---|---|---|
| `src/lib.js` | 三种墨水、2D 和 3D 几何、标注、字幕 | 一般不改 |
| `src/video.js` | `window.seek(t)`：把场景和转场合成一帧 | 不改 |
| `src/timeline.js` | 分段 `SEG`、旁白 `CUES`、缓动函数 | **每个项目都改** |
| `src/scenes.js` | 每段的绘制函数和拍号常量 | **每个项目都改** |
| `src/audio.js` | 配乐：乐器、编排、画面音效 | **每个项目都改**（乐器部分照抄） |
| `src/index.html` | 加载顺序：lib → timeline → scenes → video → audio | 不改（史料片用霍乱范例的版本，多加载 `../assets/data.js` 和 `maps.js`，并在 `ready` 里等图片加载完） |
| `src/maps.js` | 只在史料片里有：加载扫描、地图视图、原图染色、数据点、手压泵、疫情曲线、地下剖面 | 按片子改 |
| `src/film.js`、`score.js`、`cues.js`、`check.js`、`frames.js`、`render.js`、`probe.js`、`crop.js`、`music-report.py` | 工具 | 不改 |

## lib.js 常用 API
- **背景**
  - `paperBg(g)`、`bpBg(g)`、`holoBg(g)`
- **纸面铅笔**：所有铅笔笔画都要放在 `inkBegin()` 和 `inkEnd(g)` 之间。
  - `pencil(pts,{w,color,seed,t,amp,dash})`
  - `pencilPoly(pts,{closed,over})`：每条边单独画，略微画出头。
  - `hatchPoly(pts,{angle,gap})`
  - `toneHatch(pts,tone)`：tone 取 0–1。
  - `pencilType(text,x,base,size,{family,weight,tone})`
  - `erasePoly(pts)`：在墨层上挖洞，用来做前后遮挡。
- **蓝图**
  - `wire(g,pts,{w,dash,color,closed})`
  - `cleanHatch(g,pts,{angle,gap})`
- **全息**
  - `light(g,pts,{w,closed})`
  - `scanFill(g,pts,lit)`：lit 可以是数值，也可以是 `y=>亮度` 的函数。
  - `scanMask(g,drawMask,lit,{y0,y1})`：把扫描线裁成文字或其他形状。
- **按墨水自动选笔**：`L(stage,pts,o)`。纸上画铅笔，蓝图上画白线，全息上画光线。标注函数都基于它。
- **3D**
  - 相机：`camera({yaw,pitch,cx,cy,scale,persp})`。相机不动，`yaw` 和 `pitch` 是物体自己的转角。
  - 几何体：`box(x0,y0,z0,x1,y1,z1)`、`cylZ(cx,cy,z0,z1,r)`、`cylX(x0,x1,r)`
  - 渲染：`paperSolid(cam,faces,o)`、`bpSolid(g,cam,faces)`、`holoSolid(g,cam,faces,{k,b})`
  - 轮廓线：`silhouette(cam,faces)`
- **曲线**
  - `catmull(P,seg)`、`polyLen(P)`
  - `along(P,s)`：返回点和切线。
  - `subPath(P,s0,s1)`：画到一半的线就用它。
- **标注**
  - `label(g,text,x,y,{size,weight,track,align,color,family,rot})`
  - `balloon(stage,x,y,n)`、`leader(stage,from,to)`
  - `dim(stage,a,b,off,text)`、`diamond(stage,x,y)`
  - `tangents(c1,r1,c2,r2)`：放大圈的外切线。
  - `cropMarks(stage)`
- **角标和字幕**
  - `corners(g,stage,fig,beat)`、`subtitle(g,stage,lines)`
  - 渲染整片时，这两个函数的内容会被 `OVR` 覆盖：段号、拍号和字幕都从节拍表自动取。场景里写的值只用于静帧。
- **噪声**
  - `rng(seed)`、`hash(x,y,s)`、`vnoise(x,y,s)`。全部带种子，**不要用 `Math.random`**。
- **常量**
  - `W=1080`、`H=1920`
  - `SAFE={x0:120,x1:960,y0:260,y1:1360}`
  - `SUB_Y=1478`
  - 颜色 `C.{paper,blue,cyan,black,graphite,white}`
  - `STAGE[stage].{label,accent}`

## 场景模板
```js
const XX={hit:1, tag:2, many:[4,5,6,7]};               // 局部拍号常量，audio.js 也要用
SCENES.xx=(g, t=1.25, lt=null)=>{
  g.save(); bpBg(g);
  const cam=camera({yaw:-30+45*steps(lt,XX.many), pitch:28, cx:540, cy:860, scale:1.2});
  bpSolid(g, cam, box(-150,-150,-90,150,150,90));
  if(on(lt,XX.tag)>0.5) dim('blueprint',[300,1120],[780,1120],40,'300 mm');
  label(g, typed('BLUEPRINT · 3D',lt,XX.tag), 216,328, {size:22,weight:800,color:C.white});
  balloon('blueprint',176,320,2); cropMarks('blueprint');
  corners(g,'blueprint','FIG. 02 — XX',''); subtitle(g,'blueprint',[[['示例'],['强调',1]]]);
  g.restore();
};
```
纸面场景的铅笔部分要包在 `inkBegin()` 和 `inkEnd(g)` 之间；`label` 和 `subtitle` 写在 `inkEnd` 之后。

## 命令
| 命令 | 作用 |
|---|---|
| `node src/render.js [scene…]` | 出静帧（`lt=null`）到 `src/stills/`，带安全框的版本到 `src/guides/`，再拼一张联系表 |
| `node src/frames.js out.png 3.0 5.5 … --cols 6 --w 260` | 按时间抽帧拼表，每帧下面标时间和拍号 |
| `node src/crop.js in.png x y w h out.png 2` | 局部放大，用来检查细节 |
| `node src/probe.js "表达式"` | 在页面里求值，比如查某个标签的坐标 |
| `node src/check.js --step 1 --workers 7` | 全片逐帧跑一遍，只报错和平均绘制时间，不编码 |
| `node src/film.js --workers 7 --subs 1 --crf 18 [--from s --to s] [--out f]` | 渲染成片。PNG 无损帧分进程编码，再无损拼接 |
| `node src/score.js -16` / `-16 --vo` / `-16 kick` / `-16 --master` | 出配乐 / 配音专用版 / 单条分轨 / 只重做母带 |
| `node src/cues.js` | 生成 `deliver/配音对位表.md` 和 `字幕-时间轴.srt` |
| `PYTHONPATH=.tools/py python3 src/music-report.py a.wav b.wav` | 按段对比配乐指标 |

## 交付（合成）
```bash
NAME="题目"
for v in "picture.mp4|$NAME-配乐版.mp4" "picture-nosub.mp4|$NAME-配乐版-无字幕.mp4"; do
  .tools/ffmpeg -hide_banner -loglevel error -y -i "src/out/${v%%|*}" -i src/out/music.wav \
    -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -metadata title="$NAME" -movflags +faststart "deliver/${v##*|}"
done
cp src/out/music.wav "deliver/配乐-120BPM-48kHz.wav"; [ -f src/out/music-vo.wav ] && cp src/out/music-vo.wav "deliver/配乐-配音专用.wav"
node src/cues.js
```

## 编码参数（film.js 已经写好）
- 中间帧用 PNG，色彩显式转换成 BT.709 有限范围，并在流里标记。
- 编码用 libx264，crf 18，preset medium，yuv420p。
- 118 秒的片子：7 个进程约 2 分钟，成片约 45 MB，码率约 2.8 Mb/s（机位锁定，P 帧很省）。
