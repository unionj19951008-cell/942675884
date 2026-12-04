// ===========================================================================
// window.seek(t): one frame of the film as a pure function of t (seconds).
// Scenes get (g, t, lt): t drives the pencil boil, lt is seconds since the scene's first beat.
// ===========================================================================
let SUBS_ON=true;
const BUF=[mk(),mk()], bg0=BUF[0].getContext('2d'), bg1=BUF[1].getContext('2d');

// subtitle on screen at t: from just before its line starts until the next line (short gaps) or a little after it ends
function cueAt(t){
  let cur=null;
  for(let i=0;i<CUES.length;i++){ const c=CUES[i], n=CUES[i+1];
    const t1=(n && n.start-c.end<0.9)? n.start-0.05 : c.end+0.4;
    if(t>=c.start-0.05 && t<t1) cur=c; }
  return cur;
}
function beatLabel(t){ const b=clamp(Math.floor(t/SPB+1e-6)+1,1,TOTAL_BEATS); return 'BEAT '+String(b).padStart(3,'0')+' / '+TOTAL_BEATS; }
function drawScene(S, t, lt, tSub){
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over'; ctx.letterSpacing='0px';
  const c=SUBS_ON?cueAt(tSub??t):null;
  OVR={fig:S.fig, beat:beatLabel(tSub??t), sub:c?c.sub:null};
  SCENES[S.scene](ctx, t, lt);
  OVR=null;
}
// the hard edge of a transition, in the ink of the scene being revealed
function edge(stage, pts, closed){
  if(stage==='hologram') light(ctx,pts,{w:4,closed});
  else wire(ctx,pts,{w:stage==='paper'?3:3.4,closed,color:stage==='paper'?C.graphite:C.white});
}
function transitionShape(tr, p){
  if(tr.kind==='scan'){ const y=p*H; return {clip:rectPts(-10,-10,W+20,y+10), line:[[-10,y],[W+10,y]], closed:false}; }
  if(tr.kind==='scanUp'){ const y=(1-p)*H; return {clip:rectPts(-10,y,W+20,H-y+10), line:[[-10,y],[W+10,y]], closed:false}; }
  if(tr.kind==='iris'){ const [x,y]=tr.at, R=Math.max(...[[0,0],[W,0],[0,H],[W,H]].map(([a,b])=>Math.hypot(a-x,b-y)))+8, r=Math.max(0.5,p*R);
    const c=circlePts(x,y,r,180); return {clip:c, line:c, closed:true}; }
  if(tr.kind==='flood'){ const [x,y,w,h]=tr.from, x0=lerp(x,-8,p), y0=lerp(y,-8,p), x1=lerp(x+w,W+8,p), y1=lerp(y+h,H+8,p);
    const r=rectPts(x0,y0,x1-x0,y1-y0); return {clip:r, line:r, closed:true}; }
}
window.seek=(t)=>{
  t=clamp(t,0,DURATION-1e-6);
  const B=t/SPB; let i=SEG.findIndex(s=>B<s.b0+s.nb); if(i<0) i=SEG.length-1;
  const S=SEG[i], lt=t-S.b0*SPB, end=(S.b0+S.nb)*SPB;
  // the wipe accelerates through the last beat and slams home on the next scene's first beat, where the drum hit is
  const N=SEG[i+1], tr=N?N.tr:LOOP, t0=end-TR_LEN*SPB;
  if(!tr || t<t0){ drawScene(S,t,lt); return; }
  const p=expoIn(clamp((t-t0)/(TR_LEN*SPB)));
  drawScene(S,t,lt); bg0.drawImage(cv,0,0);
  if(N) drawScene(N,t,t-N.b0*SPB); else drawScene(SEG[0],0,0,0);     // the loop lands on frame 0 exactly
  bg1.drawImage(cv,0,0);
  const sh=transitionShape(tr,p);
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  ctx.drawImage(BUF[0],0,0);
  ctx.save(); ctx.beginPath(); pathOf(sh.clip)(ctx); ctx.clip(); ctx.drawImage(BUF[1],0,0); ctx.restore();
  if(p<0.999) edge((N||SEG[0]).stage, sh.line, sh.closed);
};
window.setSubs=v=>{ SUBS_ON=!!v; };
window.film={SEG, CUES, TOTAL_BEATS, DURATION, FPS, SPB};
// scenes not built yet: a plain card in the right ink, so the timeline always plays
for(const S of SEG) if(!SCENES[S.scene]) SCENES[S.scene]=(g,t,lt)=>{ g.save(); ({paper:paperBg,blueprint:bpBg,hologram:holoBg})[S.stage](g);
  label(g,S.fig,540,960,{align:'center',size:40,weight:800,color:STAGE[S.stage].label}); corners(g,S.stage,S.fig,''); subtitle(g,S.stage,[]); g.restore(); };
