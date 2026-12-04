// ===========================================================================
// One timeline for picture, music and voice. 120 BPM: 1 beat = 0.5 s, 1 bar = 4 beats = 2 s.
// Pure data + pure functions; loaded by the render page, the audio page and node.
// STARTER: four short scenes, one per ink, 32 beats = 16 s. Replace SEG and CUES for a new film.
// ===========================================================================
const BPM=120, SPB=60/BPM, FPS=30, CPS=5.0;          // CPS: narration speed the cue sheet assumes (chars / s)

// scenes in order; b0 = first beat, nb = length in beats (keep it a multiple of 4 so scenes start on bar lines);
// tr = transition INTO this scene: iris {at:[x,y]}, scan (top to bottom), scanUp, flood {from:[x,y,w,h]}
const SEG=[
  {scene:'hook',  name:'F1 钩子', nb:8, stage:'paper',     fig:'FIG. 01 — HOOK'},
  {scene:'plan',  name:'F2 蓝图', nb:8, stage:'blueprint', fig:'FIG. 02 — PLAN',  tr:{kind:'flood', from:[500,820,80,80]}},
  {scene:'light', name:'F3 光',   nb:8, stage:'hologram',  fig:'FIG. 03 — LIGHT', tr:{kind:'scan'}},
  {scene:'end',   name:'F4 收尾', nb:8, stage:'hologram',  fig:'FIG. 04 — END',   tr:{kind:'iris', at:[540,860]}},
];
{ let b=0; for(const s of SEG){ s.b0=b; b+=s.nb; } }
const TOTAL_BEATS=SEG.reduce((a,s)=>a+s.nb,0), DURATION=TOTAL_BEATS*SPB;
const LOOP={kind:'scanUp', nb:1};                     // last beat: a scan line prints frame 0 back in pencil

// narration: tts = text to read; sub = subtitle lines, each a list of [text, accent?]
const CUES=[
 ['hook',  '一根铅笔线，',                     [[['一根'],['铅笔线',1],['，']]]],
 ['hook',  '能变成什么？',                     [[['能变成什么？']]]],
 ['plan',  '先画成蓝图，',                     [[['先画成'],['蓝图',1],['，']]]],
 ['light', '再用光，把它印出来。',             [[['再用'],['光',1],['，把它印出来。']]]],
 ['end',   '关注我，下期见。',                 [[['关注我，'],['下期见',1],['。']]]],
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
