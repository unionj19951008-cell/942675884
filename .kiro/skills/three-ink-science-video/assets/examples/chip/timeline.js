// ===========================================================================
// One timeline for picture, music and voice. 120 BPM: 1 beat = 0.5 s, 1 bar = 4 beats = 2 s.
// Pure data + pure functions; loaded by the render page, the audio page and node.
// ===========================================================================
const BPM=120, SPB=60/BPM, FPS=30, CPS=5.0;          // CPS: narration speed the cue sheet assumes (chars / s)

// scenes in order; b0 = first beat, nb = length in beats; tr = transition INTO this scene
const SEG=[
  {scene:'line', name:'F1 一根线',   nb:6,  stage:'paper',     fig:'FIG. 01 — LINE'},
  {scene:'scale', name:'F2 头发丝',  nb:6,  stage:'paper',     fig:'FIG. 02 — SCALE',  tr:{kind:'iris', at:[604,1250]}},
  {scene:'flash', name:'F2b 光',  nb:4,  stage:'hologram',  fig:'FIG. 02 — LIGHT',  tr:{kind:'scan'}},
  {scene:'switch', name:'F3 开关', nb:32, stage:'paper',     fig:'FIG. 03 — SWITCH', tr:{kind:'scanUp'}},
  {scene:'stack', name:'F4 版图与掩膜',  nb:36, stage:'blueprint', fig:'FIG. 04 — STACK',  tr:{kind:'flood', from:[501,890,36,28]}},
  {scene:'wafer', name:'F5 晶圆',  nb:28, stage:'blueprint', fig:'FIG. 05 — WAFER',  tr:{kind:'iris', at:[600,1160]}},
  {scene:'expose', name:'F6 光刻', nb:52, stage:'hologram',  fig:'FIG. 06 — EXPOSE', tr:{kind:'scan'}},
  {scene:'source', name:'F7 光源', nb:44, stage:'hologram',  fig:'FIG. 07 — SOURCE', tr:{kind:'iris', at:[540,330]}},
  {scene:'print', name:'F8 收尾',  nb:28, stage:'hologram',  fig:'FIG. 08 — PRINT',  tr:{kind:'iris', at:[540,985]}},
];
{ let b=0; for(const s of SEG){ s.b0=b; b+=s.nb; } }
const TOTAL_BEATS=SEG.reduce((a,s)=>a+s.nb,0), DURATION=TOTAL_BEATS*SPB;
const LOOP={kind:'scanUp', nb:1};                     // last beat: a scan line prints frame 0 back in pencil

// narration: tts = text to read; sub = subtitle lines, each a list of [text, accent?]
const CUES=[
 ['line',  '你手机里这颗芯片，是"画"出来的。',            [[['你手机里这颗芯片，']],[['是'],['“画”',1],['出来的。']]]],
 ['scale', '画上去的线，比头发丝细几千倍。',              [[['画上去的线，比头发丝细'],['几千倍',1],['。']]]],
 ['flash', '用的笔，是光。',                              [[['用的笔，是'],['光',1],['。']]]],
 ['switch','芯片里装的，是几百亿个开关，叫晶体管。',      [[['芯片里装的，是几百亿个'],['开关',1],['，']],[['叫晶体管。']]]],
 ['switch','开代表1，关代表0。',                          [[['开代表 '],['1',1],['，关代表 '],['0',1],['。']]]],
 ['switch','几个开关连在一起，就能做判断；',              [[['几个开关连在一起，就能做'],['判断',1],['；']]]],
 ['switch','几百亿个连在一起，就能算数、拍照、打游戏。',  [[['几百亿个连在一起，']],[['就能'],['算数、拍照、打游戏',1],['。']]]],
 ['switch','所以第一步，是把这些开关怎么连，设计出来。',  [[['所以第一步，']],[['是把这些开关怎么连，'],['设计出来',1],['。']]]],
 ['stack', '设计好的电路，会变成一张张图纸，叫版图。',    [[['设计好的电路，']],[['会变成一张张图纸，叫'],['版图',1],['。']]]],
 ['stack', '每层电路一张，就像一栋楼每一层的平面图。',    [[['每层电路一张，']],[['就像一栋楼每一层的'],['平面图',1],['。']]]],
 ['stack', '图纸再做成"掩膜"：一块石英板，',              [[['图纸再做成'],['“掩膜”',1],['：']],[['一块石英板，']]]],
 ['stack', '透光的地方和挡光的地方，就是电路的形状。',    [[['透光',1],['的地方和'],['挡光',1],['的地方，']],[['就是电路的形状。']]]],
 ['stack', '一颗先进芯片，要用几十张这样的掩膜。',        [[['一颗先进芯片，']],[['要用'],['几十张',1],['这样的掩膜。']]]],
 ['wafer', '那"纸"是什么？',                              [[['那'],['“纸”',1],['是什么？']]]],
 ['wafer', '是沙子。',                                    [[['是'],['沙子',1],['。']]]],
 ['wafer', '从沙子里提炼出的硅，纯度要做到百分之九十九点九九九九九九九以上，', [[['从沙子里提炼出的硅，']],[['纯度要做到 '],['99.9999999%',1],[' 以上，']]]],
 ['wafer', '拉成一根圆柱，再切成不到一毫米厚的圆片，',    [[['拉成一根'],['圆柱',1],['，']],[['再切成不到 1 毫米厚的圆片，']]]],
 ['wafer', '这就是晶圆。',                                [[['这就是'],['晶圆',1],['。']]]],
 ['expose','现在开始画。',                                [[['现在开始'],['画',1],['。']]]],
 ['expose','先在晶圆上涂一层光刻胶，它被光照到就会变性。',[[['先在晶圆上涂一层'],['光刻胶',1],['，']],[['它被光照到就会变性。']]]],
 ['expose','光穿过掩膜，再经过光学系统缩小四倍，把电路图案印在胶上。', [[['光穿过掩膜，再经过光学系统'],['缩小四倍',1],['，']],[['把电路图案印在胶上。']]]],
 ['expose','洗掉被照过的胶，露出的地方用等离子体刻下去，',[[['洗掉被照过的胶，']],[['露出的地方用等离子体'],['刻下去',1],['，']]]],
 ['expose','再填进金属或其他材料。',                      [[['再'],['填进金属',1],['或其他材料。']]]],
 ['expose','一层电路，就画完了。',                        [[['一层电路，就'],['画完了',1],['。']]]],
 ['expose','然后涂胶、曝光、刻蚀，再来一遍。',            [[['然后涂胶、曝光、刻蚀，'],['再来一遍',1],['。']]]],
 ['expose','一颗芯片要这样叠几十层，上千道工序，花两三个月。', [[['一颗芯片要这样叠'],['几十层',1],['，']],[['上千道工序，花两三个月。']]]],
 ['source','线越细，光就得越"细"。',                      [[['线越细，光就得越'],['“细”',1],['。']]]],
 ['source','最先进的光刻机用十三点五纳米的极紫外光，',    [[['最先进的光刻机用']],[['13.5 纳米',1],['的极紫外光，']]]],
 ['source','要用激光每秒打中五万颗锡滴，才能发出这种光。',[[['要用激光每秒打中'],['5 万颗锡滴',1],['，']],[['才能发出这种光。']]]],
 ['source','全世界只有一家公司造得出来，一台要卖十几亿元。',[[['全世界只有'],['一家公司',1],['造得出来，']],[['一台要卖'],['十几亿元',1],['。']]]],
 ['source','顺便说一句，"三纳米芯片"里的三纳米，',        [[['顺便说一句，']],[['“3 纳米芯片”里的 '],['3 纳米',1],['，']]]],
 ['source','其实不是线的真实宽度，而是一代工艺的名字。',  [[['其实不是线的真实宽度，']],[['而是一代工艺的'],['名字',1],['。']]]],
 ['print', '所以芯片不是"造"出来的，是用光一层一层"画"出来的。', [[['所以芯片不是“造”出来的，']],[['是用光一层一层'],['“画”',1],['出来的。']]]],
 ['print', '从铅笔草图，到蓝图，再到光。',                [[['从'],['铅笔草图',1],['，到'],['蓝图',1],['，再到'],['光',1],['。']]]],
 ['print', '下次拿起手机，你握着的，是几百亿个开关。',    [[['下次拿起手机，你握着的，']],[['是'],['几百亿个开关',1],['。']]]],
 ['print', '关注我，下期讲：光刻机为什么这么难造。',      [[['关注我，下期讲：']],[['光刻机为什么这么难造',1],['。']]]],
].map(([seg,tts,sub],i)=>({i, seg, tts, sub}));

// spoken length: characters minus punctuation
const spoken=s=>s.replace(/[，。；：？！、"“”\s]/g,'').length;
// place each scene's lines inside it: start half a beat in, equal gaps, starts on the 1/8-note grid
function layoutCues(){
  for(const S of SEG){ const L=CUES.filter(c=>c.seg===S.scene); if(!L.length) continue;
    const T0=S.b0*SPB+0.25, T1=(S.b0+S.nb)*SPB-0.25, d=L.map(c=>spoken(c.tts)/CPS), free=Math.max(0,(T1-T0)-d.reduce((a,b)=>a+b,0));
    let t=T0; L.forEach((c,k)=>{ c.start=Math.round(t*8)/8; c.dur=d[k]; c.end=c.start+c.dur; t=c.end+free/L.length; });
    S.slack=free; }
}
layoutCues();
// when a phrase inside a cue is spoken (seconds), assuming CPS from the cue start
function said(ci, phrase){ const c=CUES[ci], k=c.tts.indexOf(phrase); return c.start+(k<0?0:spoken(c.tts.slice(0,k)))/CPS; }
const segOf=name=>SEG.find(s=>s.scene===name);
// local beat (from the scene's first beat) of a phrase, rounded to the nearest half beat
const saidBeat=(ci,phrase,name)=>Math.round((said(ci,phrase)/SPB-segOf(name).b0)*2)/2;

// ---------- easing (seconds) ----------
const springS=(x,w=24)=>x<=0?0:1-(1+w*x)*Math.exp(-w*x);
// a move that lands on local beat b: starts 0.05 s early
const on=(lt,b,w=24)=>lt==null?1:springS(lt-(b*SPB-0.05),w);
const expoIO=x=>x<=0?0:x>=1?1:(x<0.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2);
const expoIn=x=>x<=0?0:x>=1?1:Math.pow(2,10*x-10);
const expoOut=x=>x<=0?0:x>=1?1:1-Math.pow(2,-10*x);
// stepping value: lands on each listed beat (spring), returns fractional index
const steps=(lt,beats,w=24)=>lt==null?beats.length:beats.reduce((a,b)=>a+on(lt,b,w),0);
// transition window: the last beat of the outgoing scene, accelerating (expoIn), complete on the incoming scene's first beat
const TR_LEN=1;

if(typeof module!=='undefined') module.exports={BPM,SPB,FPS,CPS,SEG,CUES,TOTAL_BEATS,DURATION,LOOP,spoken,said,saidBeat,segOf,springS,on,expoIO,expoIn,expoOut,steps,TR_LEN};
