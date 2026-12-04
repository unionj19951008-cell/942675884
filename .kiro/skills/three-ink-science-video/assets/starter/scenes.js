// ===========================================================================
// STARTER scenes: one small scene per ink, showing the patterns every scene follows.
//   SCENES.<name> = (g, t, lt) => { ... }
//   t  = film time in seconds (drives the pencil "boil": wobble phase changes 8 times a second)
//   lt = seconds since the scene's first beat, or null for a still (everything shown in its final state)
// Every event is a named local-beat constant (HK, PL, LT, EN below). audio.js schedules its hits from the same constants.
// ===========================================================================
const SCENES = {};
// text that types on from local beat b (all of it when there is no clock)
const typed=(text,lt,b,dur=0.32)=>lt==null?text:text.slice(0,Math.round(text.length*clamp((lt-b*SPB+0.05)/dur)));

// the shared object: one block, drawn in whichever ink is on screen
const BLOCK=()=>box(-150,-150,-90,150,150,90,'block');

// ---------------------------------------------------------------------------
// 01 — HOOK (paper). A pencil line draws itself in three hops, then the title lands.
const HK={hop:[1,2,3], title:4, sub:5};
SCENES.hook=(g, t=1.25, lt=null)=>{
  g.save(); paperBg(g); inkBegin();
  const P=[[160,980],[420,880],[660,1040],[920,940]];
  const n=steps(lt,HK.hop,14);                                   // 0..3, springs onto each beat
  const k=Math.floor(n), f=n-k, pts=P.slice(0,k+1);
  if(k<3) pts.push([lerp(P[k][0],P[k+1][0],f),lerp(P[k][1],P[k+1][1],f)]);
  if(n>0.02) pencil(catmull(pts,12),{w:3.8,seed:21,t});
  P.slice(0,k+1).forEach(p=>diamond('paper',p[0],p[1],10));
  if(on(lt,HK.title)>0.02){ const s=on(lt,HK.title,18); g.globalAlpha=1;
    pencilType('一根线',540,lerp(560,640,s),210,{t,seed:11}); }
  balloon('paper',176,320,1); cropMarks('paper');
  inkEnd(g);
  label(g,typed('PENCIL · 2D',lt,HK.sub),176,356,{size:22,weight:800});
  corners(g,'paper','FIG. 01 — HOOK','');
  subtitle(g,'paper',[[['一根'],['铅笔线',1],['，']]]);
  g.restore();
};

// ---------------------------------------------------------------------------
// 02 — PLAN (blueprint). The block turns 45° on every beat; a dimension draws on beat 4.
const PL={turn:[1,2,3], dim:4, tag:5};
SCENES.plan=(g, t=1.25, lt=null)=>{
  g.save(); bpBg(g);
  const yaw=-30+45*steps(lt,PL.turn,20);
  const cam=camera({yaw, pitch:28, cx:540, cy:860, scale:1.25});
  bpSolid(g,cam,BLOCK());
  if(on(lt,PL.dim)>0.5) dim('blueprint',[300,1120],[780,1120],40,'300 mm',{size:22});
  balloon('blueprint',176,320,2); cropMarks('blueprint');
  label(g,typed('BLUEPRINT · 3D',lt,PL.tag),216,328,{size:22,weight:800,color:C.white});
  corners(g,'blueprint','FIG. 02 — PLAN','');
  subtitle(g,'blueprint',[[['先画成'],['蓝图',1],['，']]]);
  g.restore();
};

// ---------------------------------------------------------------------------
// 03 — LIGHT (hologram). The same block in light; its scan-line fill brightens one step per beat.
const LT={glow:[1,2,3,4], tag:5};
SCENES.light=(g, t=1.25, lt=null)=>{
  g.save(); holoBg(g);
  const yaw=105+(lt==null?0:lt*12);                              // a slow continuous turn
  const cam=camera({yaw, pitch:28, cx:540, cy:860, scale:1.25});
  holoSolid(g,cam,BLOCK(),{k:0.25+0.18*steps(lt,LT.glow), b:0.06});
  balloon('hologram',176,320,3); cropMarks('hologram');
  label(g,typed('LIGHT',lt,LT.tag),216,328,{size:22,weight:800,color:C.cyan});
  corners(g,'hologram','FIG. 03 — LIGHT','');
  subtitle(g,'hologram',[[['再用'],['光',1],['，把它印出来。']]]);
  g.restore();
};

// ---------------------------------------------------------------------------
// 04 — END (hologram). The title in scan lines; the film then loops back to the hook.
const EN={title:1, line:3};
SCENES.end=(g, t=1.25, lt=null)=>{
  g.save(); holoBg(g);
  const font='900 200px NotoSC';
  if(on(lt,EN.title)>0.02) scanMask(g, mg=>{ mg.font=font; mg.textAlign='center'; mg.fillStyle='#000'; mg.fillText('画出来',540,900); },
    y=>0.4+0.5*on(lt,EN.title,16), {y0:700, y1:960});
  const w=lt==null?1:on(lt,EN.line,18);
  if(w>0.01) light(g,[[540-380*w,1010],[540+380*w,1010]],{w:4});
  cropMarks('hologram');
  corners(g,'hologram','FIG. 04 — END','');
  subtitle(g,'hologram',[[['关注我，'],['下期见',1],['。']]]);
  g.restore();
};
