# 地图与史料素材（霍乱范例）

原始扫描不放进 Skill（约 45 MB），用 `bash sources/fetch_sources.sh` 重新下载；`new-video.sh --from-cholera` 会自动跑完下载、裁切和 `prep_assets.py`。

所有素材都是 1854–1862 年的原始出版物扫描，版权状态都允许商用，其中两项（CC BY 4.0）要求在视频简介里署名。

## 原始扫描（`source/`）

| 文件 | 内容 | 分辨率 | 版权 | 出处 |
|---|---|---|---|---|
| `snow-1854-map-original.jpg` | 斯诺《论霍乱的传播方式》第 2 版（1855）附图 Map 1：宽街一带每户的死亡黑杠和 13 台水泵 | 20124 × 18877，灰度 | 公有领域 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Snow-cholera-map-1.jpg) |
| `snow-1855-inquiry-map-wellcome.jpg` | 圣詹姆斯教区霍乱调查委员会报告（1855）里斯诺的第二版地图，多了一条虚线：虚线内的住户，走到宽街水泵比走到别的水泵近 | 4757 × 4418，彩色（米黄纸） | CC BY 4.0，Wellcome Collection | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_map_taken_from_a_report_by_Dr._John_Snow_Wellcome_L0072917.jpg) |
| `reynolds-1862-london.jpg` | 雷诺兹《现代伦敦地图》1862 年版，用来交代苏豪区在伦敦的位置，以及汉普斯特德的方向（汉普斯特德在图的上边缘以外，贝尔赛斯公园再往北） | 6000 × 3961，彩色 | 公有领域 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:1862_Reynolds_Pocket_Map_of_London,_England_-_Geographicus_-_London-reynolds-1862.jpg) |
| `inquiry-1855-daily-table.jpg` | 同一份调查报告的附录 B：各街道逐日死亡登记表 | 5073 × 3166 | 公有领域（Public Domain Mark） | [Internet Archive，Wellcome Library 藏本](https://archive.org/details/b21780778) |
| `john-snow-1856-portrait-wellcome.jpg` | 约翰·斯诺 1856 年肖像照，带签名 | 2609 × 4092，灰度 | CC BY 4.0，Wellcome Collection | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:John_Snow,_1856._Wellcome_M0009238.jpg) |

## 视频用截图（`crops/`）

用 `make_crops.py` 从原始扫描生成，宽度不超过 2400 px（竖屏画面宽 1080，可以推近到约 2 倍不糊）。重新生成：

```
PYTHONPATH=.tools/py python3 sources/make_crops.py
```

| 截图 | 内容 | 用在 |
|---|---|---|
| `snow-full` | Map 1 全图 | 第 1 段钩子、第 8 段循环回到的首帧 |
| `snow-cluster` | 死亡最密集的区域，包括济贫院、宽街、啤酒厂 | 第 3 段画地图 |
| `snow-pump` | 宽街水泵特写，原图上的"PUMP"字样和水泵旁最高的一摞黑杠 | 第 3 段结尾、第 5、6 段 |
| `snow-brewery` | 水泵和啤酒厂（BREWERY）：啤酒厂门口一道黑杠都没有 | 第 4 段 |
| `inquiry-full`、`inquiry-boundary` | 第二版地图和它的虚线范围 | 第 8 段 |
| `reynolds-soho-hampstead` | 伦敦西北部，苏豪区到贝尔赛斯公园 | 第 2 段（彩色原图）、第 4 段（蓝图墨水） |
| `daily-table-september` | 9 月 1–16 日的逐日登记表 | 第 5 段曲线的底图 |
| `john-snow-portrait` | 斯诺肖像 | 第 2 段 |

- `*-ink.png`：把原图的黑线变成白色、纸面变成透明，渲染时可以染成三种墨水中的任意一种：纸上的石墨色、蓝图的白色、全息的青色。效果见 `preview/ink-test.jpg`。
  - 伦敦全图的线太密，蓝图版本（`preview/reynolds-ink-test.jpg`）建议用 35–40% 不透明度，让上面的虚线更突出。
- `positions.json`：每张截图里关键位置的坐标，按截图宽高的比例记（0–1）。例如 `snow-pump` 里的 `broad_st_pump` 是 `[0.4778, 0.4255]`。画圈、拉线、贴标签都按它定位。
  - 苏豪区在雷诺兹地图上的位置是目测的大致位置，只用来画圈，不要标成具体门牌。
- 预览：`preview/crops-contact-sheet.jpg`，红圈就是 `positions.json` 里的位置。

## 数据（`data/`）

来自 R 包 HistData，由 [Rdatasets](https://vincentarelbundock.github.io/Rdatasets/articles/data.html) 导出为 CSV。底层数据是 1992 年美国国家地理信息与分析中心（NCGIA）从斯诺地图数字化的，见 Tobler (1994)。

| 文件 | 内容 |
|---|---|
| `Snow.deaths.csv` | 地图上 578 个死亡位置（单位 100 米，原点任意），同一门牌按原图方式一个个往外叠 |
| `Snow.pumps.csv` | 13 台水泵，第 7 台是 Broad St |
| `Snow.streets.csv` | 528 段街道折线 |
| `Snow.dates.csv` | 斯诺书中表 1：8 月 19 日到 9 月 30 日每天的致命发病数和死亡数。发病数 9 月 1 日最高，143 例；9 月 8 日拆把手当天已降到 12 例 |

用法：
- 黑杠"一拍亮一道"：用 13 台水泵在数据里和原图上的坐标做仿射对齐，把 578 个死亡点叠到原图上，按拍点逐个点亮。
- 第 5、7 段的曲线：直接画 `Snow.dates.csv` 的 `attacks` 列。

## 视频简介里要加的署名

> 史料：John Snow《On the Mode of Communication of Cholera》(1855) 附图；Report on the Cholera Outbreak in the Parish of St. James, Westminster (1855)；Reynolds's Map of Modern London (1862)。斯诺第二版地图及肖像来自 Wellcome Collection（CC BY 4.0）。
