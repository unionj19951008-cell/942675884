// ===========================================================================
// One timeline for picture, music and voice. 120 BPM: 1 beat = 0.5 s, 1 bar = 4 beats = 2 s.
// Pure data + pure functions; loaded by the render page, the audio page and node.
// 一张地图找到霍乱源头 (80 s).
// ===========================================================================
const BPM=120, SPB=60/BPM, FPS=30, CPS=5.0;          // CPS: narration speed the cue sheet assumes (chars / s)

// scenes in order; b0 = first beat, nb = length in beats (keep it a multiple of 4 so scenes start on bar lines);
// tr = transition INTO this scene: iris {at:[x,y]}, scan (top to bottom), scanUp, flood {from:[x,y,w,h]}
// 一张地图找到霍乱源头: 160 beats = 80 s. Paper = Snow's own map, blueprint = the reasoning, hologram = what was underground.
const SEG=[
  {scene:'hook',    name:'F1 钩子',   nb:16, stage:'paper',     fig:'FIG. 01 — 578 DEATHS'},
  {scene:'case',    name:'F2 疑案',   nb:16, stage:'paper',     fig:'FIG. 02 — LONDON 1854', tr:{kind:'scanUp'}},
  {scene:'map',     name:'F3 画地图', nb:20, stage:'paper',     fig:'FIG. 03 — THE MAP',     tr:{kind:'iris', at:[540,820]}},
  {scene:'except',  name:'F4 例外',   nb:24, stage:'blueprint', fig:'FIG. 04 — EXCEPTIONS',  tr:{kind:'iris', at:[540,700]}},
  {scene:'handle',  name:'F5 拆把手', nb:20, stage:'blueprint', fig:'FIG. 05 — THE HANDLE',  tr:{kind:'flood', from:[500,700,80,80]}},
  {scene:'culprit', name:'F6 真凶',   nb:20, stage:'hologram',  fig:'FIG. 06 — UNDERGROUND', tr:{kind:'scan'}},
  {scene:'answer',  name:'F7 答案',   nb:16, stage:'hologram',  fig:'FIG. 07 — SECOND WAVE', tr:{kind:'iris', at:[540,760]}},
  {scene:'end',     name:'F8 收尾',   nb:28, stage:'paper',     fig:'FIG. 08 — THE METHOD',  tr:{kind:'scanUp'}},
];
{ let b=0; for(const s of SEG){ s.b0=b; b+=s.nb; } }
const TOTAL_BEATS=SEG.reduce((a,s)=>a+s.nb,0), DURATION=TOTAL_BEATS*SPB;
const LOOP={kind:'scanUp', nb:1};                     // last beat: a scan line prints frame 0 back

// narration: tts = text to read; sub = subtitle lines, each a list of [text, accent?]
const CUES=[
 ['hook',   '这张地图上，每一道黑杠，都是一条人命。',     [[['这张地图上，每一道'],['黑杠',1],['，']],[['都是一条'],['人命',1],['。']]]],
 ['hook',   '凶手就藏在图里，你能找到吗？',               [[['凶手',1],['就藏在图里，']],[['你能'],['找到',1],['吗？']]]],
 ['case',   '一八五四年，伦敦一个街区，十天死了五百多人。', [[['1854 年，伦敦一个街区，']],[['10 天死了'],['500 多人',1],['。']]]],
 ['case',   '医生都说是臭气传的，',                       [[['医生都说是'],['臭气',1],['传的，']]]],
 ['case',   '只有斯诺医生怀疑：是水。',                   [[['只有'],['斯诺',1],['医生怀疑：'],['是水',1],['。']]]],
 ['map',    '他挨家挨户去查，死一个人，就在门口画一道杠。', [[['他挨家挨户去查，']],[['死一个人，就在门口画'],['一道杠',1],['。']]]],
 ['map',    '杠越堆越多，全都围着一样东西：宽街上的水泵。', [[['杠越堆越多，全都围着一样东西：']],[['宽街上的'],['水泵',1],['。']]]],
 ['except', '水泵旁边的啤酒厂，七十多个工人，一个没死，', [[['水泵旁边的'],['啤酒厂',1],['，']],[['70 多个工人，'],['一个没死',1],['，']]]],
 ['except', '他们不喝这口井。',                           [[['他们'],['不喝',1],['这口井。']]]],
 ['except', '几公里外有位老太太，专门派人来打这口井的水，', [[['几公里外',1],['有位老太太，']],[['专门派人来打这口井的水，']]]],
 ['except', '她却死了。',                                 [[['她却'],['死了',1],['。']]]],
 ['handle', '斯诺拿着地图去找官员，第二天，水泵把手就被拆了。', [[['斯诺拿着地图去找官员，']],[['第二天，水泵'],['把手',1],['就被拆了。']]]],
 ['handle', '可那时疫情本来就在退，拆它还有用吗？',       [[['可那时疫情本来就在'],['退',1],['，']],[['拆它还'],['有用吗',1],['？']]]],
 ['culprit','后来，一个本想驳倒斯诺的牧师，查到了源头：', [[['后来，一个本想'],['驳倒',1],['斯诺的牧师，']],[['查到了'],['源头',1],['：']]]],
 ['culprit','一个婴儿病了，她的尿布水倒进了门口的粪坑，', [[['一个'],['婴儿',1],['病了，']],[['她的尿布水倒进了门口的'],['粪坑',1],['，']]]],
 ['culprit','粪坑离水井不到一米。',                       [[['粪坑离水井'],['不到一米',1],['。']]]],
 ['answer', '就在拆把手那天，婴儿的爸爸也病倒了，',       [[['就在拆把手那天，']],[['婴儿的'],['爸爸',1],['也病倒了，']]]],
 ['answer', '脏水还在往粪坑里倒。',                       [[['脏水',1],['还在往粪坑里倒。']]]],
 ['answer', '要是没拆，很可能再来一波。',                 [[['要是没拆，很可能'],['再来一波',1],['。']]]],
 ['end',    '斯诺不知道凶手长什么样，却用一张地图，找到了它藏在哪。', [[['斯诺不知道凶手长什么样，']],[['却用'],['一张地图',1],['，找到了它藏在哪。']]]],
 ['end',    '把病例画上地图，找扎堆、看例外，',           [[['把病例画上地图，']],[['找'],['扎堆',1],['、看'],['例外',1],['，']]]],
 ['end',    '今天追踪疫情，还在用这一招。',               [[['今天追踪疫情，还在用'],['这一招',1],['。']]]],
 ['end',    '关注我，下期讲：第一个让医生洗手的人。',     [[['关注我，下期讲：']],[['第一个让医生'],['洗手',1],['的人。']]]],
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
