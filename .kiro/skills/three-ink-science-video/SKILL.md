---
name: three-ink-science-video
description: 制作"三墨水"风格的抖音竖屏科普短视频（纸上铅笔 → 蓝图 → 全息光线），包括选题、文案、逐拍分镜、Canvas 代码动画、与画面逐拍对齐的程序化配乐、字幕和配音对位表，并渲染成 MP4。适用于用户要求做"同样风格"的科普视频、续做系列、改配乐或改转场。Use when making a vertical motion-design explainer video in the paper / blueprint / hologram three-ink style with beat-synced generated music.
metadata:
  author: chip-video project (芯片是怎么"画"出来的), cholera-map project (一张地图找到霍乱源头)
  version: "1.1"
compatibility: Node 18+ and Playwright Chromium, Python 3 with pip, network access for npm, pip and the Noto Sans SC font download.
---

# 三墨水科普视频

一根线升级三次：铅笔线（纸）→ 白线（蓝图）→ 光线（全息），始终不离开画面。画面、配乐、配音共用一张 120 BPM 的节拍表，每个动作落在拍点上，每个拍点有声音。

已做两条成片，都是 1080×1920、30 fps，完整代码都在 Skill 里：
| 成片 | 时长 | 代码 | 特点 |
|---|---|---|---|
| 《芯片是怎么"画"出来的》 | 118 秒 | `assets/examples/chip/` | 纯代码绘制，3D 物体、铅笔、光刻 |
| 《一张地图找到霍乱源头》 | 80 秒 | `assets/examples/cholera/` | **画面引用真实史料**：斯诺 1854 年原图做深度推近，原图可染成三种墨水，578 个死亡点按拍点亮；剧本有悬念和完整收尾 |

选题涉及历史、真实地图、档案或数据时，以霍乱片为起点，并先读 `references/historical-sources.md`。

## 开工前先读
- 用户偏好：
  - **不要反复自查打磨。** 每一帧检查一次、修改一轮，然后往下做。用户原话："不要陷入烦恼夫考虑的循环了……你做的很好了。"
  - **开头 12 秒必须有劲。** 用户原话："刚开始太沉闷了，观众可能直接划走。"详见 `references/music-guide.md`。
  - **配音由用户自己录（TTS）。** 你只交付对位表和字幕，不要合成人声。
  - **剧本不能虎头蛇尾。** 用户原话："后面没讲清楚，感觉突然就结束了，很突兀。"规则见 `references/script-and-voice.md`。
  - **涉及历史或科学事实时，画面要引用真实史料，质量不能简陋。** 用户原话："希望在视频里引用地图进行说明，地图质量不能太简陋，可以在网络上去搜索相关资料。"
  - 用户用中文交流，抖音发布。
- 风格规范见 `references/style-guide.md`。用户原始提示词（横屏 30 秒作品集版本）存在 `references/original-brief.md`，规则以它为准。
- 踩过的坑见 `references/lessons-learned.md`，每次都要先过一遍。

## 流程

1. **选题。** 用 `references/topics.md` 里的清单，或者按里面的筛选标准出新题。所有清单和决定都写进文件，聊天记录在新会话里不会保留。
2. **文案。** 按 `references/script-and-voice.md` 写分段剧本。旁白最多占片长的 70%，画面上已经写着的数字不要再念。写好存到 `scripts/<题目>.md`。
3. **建项目。** 运行 `bash .kiro/skills/three-ink-science-video/scripts/new-video.sh <项目目录>`。
   - 这一步会装好 Playwright、字体、ffmpeg 和 numpy，复制渲染引擎和 starter（16 秒、4 段的示例），最后跑一次冒烟测试。
   - 加 `--from-chip` 参数，就用芯片成片作为起点。
   - 加 `--from-cholera` 参数，就用霍乱片作为起点：额外复制 `src/maps.js`、`src/index.html` 和 `sources/`（下载和裁切工具），下载史料扫描（约 45 MB），生成 `assets/`。建好后的画面和成片逐像素一致。
   - 之后所有命令都在项目目录下运行。
4. **节拍表。** 改 `src/timeline.js` 里的 `SEG`（分段、墨水、转场）和 `CUES`（旁白和字幕）。分段长度用 4 拍的整数倍。方法见 `references/timing-and-sync.md`。
5. **关键帧（静帧）。** 在 `src/scenes.js` 里每段写一个 `SCENES.<名字>=(g,t,lt)=>{}`。
   - 先运行 `node src/render.js`，出静帧和联系表 `src/stills/00-contact-sheet.png`，`src/guides/` 里是带安全框的版本。
   - 每帧看一次、改一轮。API 见 `references/engine.md`。
6. **动起来。** 每段的事件写成具名拍号常量（如 `SW={gate:3, bit0:8}`），动作用 `on(lt,b)` 或 `steps(lt,[...])` 落拍。
   - 用 `node src/frames.js out.png t1 t2 …` 抽帧检查，重点看转场前后和文字有没有打架。
7. **配乐。** 在 `src/audio.js` 里设 `PLAN`（每段的能量 0–4 和和弦），然后用同样的拍号常量排画面音效。
   - `node src/score.js -16` 出 `music.wav`。
   - `node src/score.js -16 --vo` 出配音专用版：旋律层在每句话下压低 8 dB，鼓不动。
   - 用 `PYTHONPATH=.tools/py python3 src/music-report.py src/out/music.wav` 量每段的响度、打击音密度和闷度。分段自动从 `timeline.js` 读取，前 12 秒按 4 秒一格。达标线见 `references/music-guide.md`。
8. **全片检查。** `node src/check.js --step 1` 会跑一遍每一帧，报错时附上出错时间，约 2 分钟。零报错才能进下一步。渲染后再用 `qa-checklist.md` 的脚本数静止段：不能有超过 15 帧不动的画面。
9. **渲染。**
   - 带字幕：`node src/film.js --workers 7 --subs 1 --crf 18`
   - 无字幕：`node src/film.js --workers 7 --subs 0 --crf 18`
   - 渲染要前台运行，给足超时。118 秒的片子约 2 分钟。
10. **合成与交付。** 命令见 `references/engine.md` 的"交付"一节。`node src/cues.js` 生成 `deliver/配音对位表.md` 和 `deliver/字幕-时间轴.srt`。
11. **验收。** 逐条过 `references/qa-checklist.md`，包括时长和帧数、色彩标记、鼓点偏差、转场落拍、首尾循环、响度。
    - 你听不到声音，所以用数据说话，并请用户重点试听开头 12 秒。

## 交付给用户的东西（放在 `deliver/`）
- `<题目>-配乐版.mp4`：带字幕。
- `<题目>-配乐版-无字幕.mp4`
- `配乐-120BPM-48kHz.wav`
- 配音专用配乐 `music-vo.wav`，仅当用户要配音时交付。
- `配音对位表.md`
- `字幕-时间轴.srt`
- `预览-联系表.png`：12 帧左右的抽帧拼图，用户不打开视频也能先看全片。
- 用了需要署名的史料（CC BY）时，在回复里给出视频简介的署名文字。

告诉用户：文件在聊天右上角 **Show summary** → **Files**。

## 硬规则（来自用户的原始提示词）
- 机位全程锁定，只有物体自己转。
- 禁止：粒子、辉光、镜头光晕、抖动、RGB 分离、交叉淡化、通用渐变、回弹缓动、超过半拍的静止、模板感。
- 只用带种子的噪声，不用 `Math.random`。每一帧都是 `seek(t)` 的纯函数。
- 转场用硬边：方块铺满、圆形扩开、扫描线。最后一帧回到第一帧，首尾循环。
- 字体用 Geist（英文和数字）加 Noto Sans SC（中文）。
