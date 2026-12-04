# 用真实史料做视频（来自霍乱片）

范例代码在 `assets/examples/cholera/`，说明见那里的 `README.md`。用户的要求是"地图质量不能太简陋"，所以史料片的画面以原始扫描为主，代码绘制只做标注、道具和示意图。

## 剧本
- 开头第一帧就是最有冲击力的真实画面（斯诺原图），第一句旁白抛悬念问题（"凶手就藏在图里，你能找到吗？"）。
- 最容易被评论区纠错的事实，主动写进旁白并标出处。例如"拆把手时疫情已在下降"：不提会被纠错，提了反而引出真正的结论。
- 每一个事实性说法都进剧本末尾的数据出处表。找不到原图的内容（例如地下剖面）在画面上标"示意图 · 据 XX"。

## 找史料
| 来源 | 怎么用 | 注意 |
|---|---|---|
| Wikimedia Commons | `commons.wikimedia.org/w/api.php?action=query&titles=File:<名>&prop=imageinfo&iiprop=url\|size\|extmetadata&iiextmetadatafilter=LicenseShortName\|ImageDescription&format=json` 查原图地址、尺寸和许可；`list=search&srnamespace=6` 搜文件 | 请求要带 `User-Agent`，否则被拒 |
| Internet Archive 扫描书 | `archive.org/metadata/<id>` 看许可；`archive.org/download/<id>/<id>_scandata.xml` 里找 `pageType` 为 `Foldout` 的页（地图、折页表格）；单页图 `archive.org/download/<id>/page/n<序号>.jpg`，加 `_w1400` 取缩略图 | 序号要试几次，折页在 scandata 序号附近，看宽高比判断 |
| Wellcome Collection | 医学史扫描多，通常 CC BY 4.0 | 要在视频简介署名 |
| 数据集 | 已经数字化的史料数据，例如 R 包 HistData，经 `vincentarelbundock.github.io/Rdatasets/csv/HistData/<名>.csv` 下载 | 读 `doc/` 页面，弄清坐标单位和来源 |

- 大图先缩成 1400 px 宽的预览再用 `read_file` 看，局部用裁切放大核对。
- 每份素材在 `sources/README.md` 记下：内容、分辨率、版权、出处链接、用在哪段。末尾写好视频简介的署名文字。
- 原始扫描不进 Skill，写进 `sources/fetch_sources.sh` 重新下载。

## 把历史地图做成画面（`maps.js`）
- **统一坐标。** 以主图 1400 px 宽预览的像素为"地图像素"。所有截图记下它在预览里的裁切框（`MAPDATA.crops`），视图写成 `view(cx,cy,s)`：地图上的点 (cx,cy) 放在屏幕 (sx,sy)，缩放 s。推拉镜头就是在两个视图之间插值（`vlerp`、`viewAt`）。
- **多级清晰度叠放。** 全图 → 局部 → 特写，视图放大到某个倍数才叠上更清晰的截图（`SNOW_LAYERS` 的第二列）。截图宽度不超过 2400 px，推近到 13 倍也不糊。
- **三种墨水。** 纸面：扫描图正片叠底到纸上。蓝图和全息：用 `*-ink.png`（黑线转成白色、纸面透明，`make_crops.py` 生成），运行时染成白或青并缓存（`tinted`）。线太密的彩色地图要提高阈值（`make_crops.py` 的 ink threshold 列，伦敦地图用 120），并压到约 55% 不透明度。
- **数据点对齐原图。** 找图上有、数据里也有的点（霍乱片用 13 台水泵），最小二乘拟合仿射变换。残差 0.5–8 预览像素，足够亮点和画圈。拟合完一定把点叠回原图上看一眼。
- **关键位置**（水泵、啤酒厂）在 `positions.json` 里按比例记录，画圈和标签都从这里取。目测的位置只画圈，不标具体门牌。
- **地图倒下露出地下。** `putLayers` 的 `tilt` 把地图沿地面线压扁，看起来是平面往后倒，机位不动；下面接 `section()` 的剖面。

## 踩过的坑
- **别想把原图上的符号自动抠出来。** 想把黑杠和街道分开，形态学开运算按线宽筛选，街名字母也会被误抠，试了三次都不干净。改成在原图上按拍点亮数据点，更稳，也更好看。
- **中文标签字体写 `Geist, NotoSC`。** 只写 `Geist` 时中文会退回系统字体，和字幕粗细不一致（霍乱片用 `lab()` 统一处理）。
- **彩色底图上铅笔线看不清。** 线下先垫一道纸色粗线（halo），再画铅笔；文字放在 `paperCard` 纸片上。
- **原图镜头容易静止超过半拍。** 地图加极慢的缓推（`dz()`，每秒约 1% 缩放），虚线用 `lineDashOffset` 随时间流动，扫描线填充用正弦起伏。
- **旁白放不下时加长这一段**（加 4 拍），后面各段顺延，剧本里注明以对位表为准。
- 用 `pip install --target .tools/py pillow` 装 Pillow，装完看文件在不在，不看退出码。
