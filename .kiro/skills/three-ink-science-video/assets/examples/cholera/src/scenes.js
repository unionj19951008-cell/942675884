// ===========================================================================
// 一张地图找到霍乱源头 — scenes. Paper = Snow's own map, blueprint = the reasoning, hologram = what was underground.
//   SCENES.<name> = (g, t, lt): t = film time (pencil boil), lt = seconds since the scene's first beat, null = final still.
// Every event is a named local-beat constant; audio.js schedules its hits from the same constants.
// Map drawing and props live in maps.js.
// ===========================================================================
const SCENES = {};

// text that types on from local beat b (all of it when there is no clock)
const typed=(text,lt,b,dur=0.32)=>lt==null?text:text.slice(0,Math.round(text.length*clamp((lt-b*SPB+0.05)/dur)));
const SB=(ci,ph,sc)=>saidBeat(ci,ph,sc);
const lab=(g,text,x,y,o={})=>label(g,text,x,y,{family:'Geist, NotoSC',...o});
const cn=(g,text,x,y,o={})=>lab(g,text,x,y,{family:'NotoSC',track:'0em',weight:800,size:30,...o});
// the map keeps drifting in very slowly, so no shot holds still for more than half a beat
const dz=(v,lt,r=0.012)=>lt==null?v:view(v.cx,v.cy,v.s*(1+r*lt),v.sx,v.sy);
const vis=(lt,b)=>lt==null||lt>=b*SPB-0.05;                       // shown from local beat b
const prog=(lt,b,len)=>lt==null?1:clamp((lt/SPB-b)/len);           // linear 0..1 over len beats from b
const tri=x=>{ const f=x-Math.floor(x); return f<0.5?f*2:2-f*2; };  // 0..1..0 ping-pong
// a hand-drawn circle: starts at angle a0 and runs a little past where it began
const ringPts=(cx,cy,r,a0=-2.2,ry=r)=>{ const p=[]; for(let i=0;i<=96;i++){ const a=a0+i/96*Math.PI*2.12; p.push([cx+Math.cos(a)*r*(1+0.03*Math.sin(i*0.21)),cy+Math.sin(a)*ry]); } return p; };
const drawOn=(stage,pts,k,o={})=>{ if(k>0.01) L(stage,subPath(pts,0,polyLen(pts)*clamp(k),3),o); };
// a patch of paper (used under labels that sit on a scan)
function paperCard(g,x,y,w,h){ g.drawImage(PAPER,x,y,w,h,x,y,w,h); }
// a filled card in the blueprint / hologram inks
function inkCard(g,stage,x,y,w,h,o={}){ g.save(); g.fillStyle=stage==='hologram'?C.black:C.blue; g.globalAlpha=o.alpha??1; g.fillRect(x,y,w,h); g.restore();
  L(stage,rectPts(x,y,w,h),{w:2,closed:true,core:false,alpha:0.9}); }
// big numbers / glyphs in the blueprint and hologram inks
function bigType(g,stage,text,x,y,size,o={}){ g.save(); g.font=`900 ${size}px ${o.family||'Geist'}`; g.textAlign=o.align||'left'; g.letterSpacing=o.track||'0px';
  if(stage==='hologram'){ g.restore(); scanMask(g,mg=>{ mg.font=`900 ${size}px ${o.family||'Geist'}`; mg.textAlign=o.align||'left'; mg.fillStyle='#000'; mg.fillText(text,x,y); },0.8,{y0:y-size,y1:y+size*0.25});
    g.save(); g.font=`900 ${size}px ${o.family||'Geist'}`; g.textAlign=o.align||'left'; g.strokeStyle=C.cyan; g.lineWidth=2.4; g.strokeText(text,x,y); }
  else { g.fillStyle=o.color||C.white; g.fillText(text,x,y); }
  g.letterSpacing='0px'; g.restore(); }

// ===========================================================================
// 01 — HOOK (paper). Frame 0 is Snow's own map. Every death lights up in blue, the counter runs to 578,
// a pencil loupe searches three wrong places, then the map flashes into light for half a beat.
// ===========================================================================
const HK={tag:0.5, count:[1,2,3,4,5,6,7], zoom:2, punch:8, search:[9,10,11], flash:12, back:13.5, q:14.5};
const HK_R={x:120,y:430,w:840,h:800};
const HK_V0=view(700,656.5,0.6,540,830), HK_VM=view(760,620,0.86,540,830), HK_V1=view(800,600,1.24,540,830);
const HK_SPOTS=[[680,465],[905,596],[640,700]];                     // workhouse, brewery, Golden Sq. side: all wrong guesses
function hookFlash(lt){ if(lt==null) return 0; const b=lt/SPB;
  if(b<HK.flash-0.5||b>=HK.back+0.5) return 0; if(b<HK.flash) return expoIn((b-HK.flash+0.5)/0.5); if(b<HK.back) return 1; return 1-expoIn((b-HK.back)/0.5); }
SCENES.hook=(g, t=1.25, lt=null)=>{
  g.save(); paperBg(g);
  const v=dz(viewAt(lt,[[0,HK_V0],[HK.zoom,HK_VM],[HK.punch,HK_V1]],5),lt,0.01);
  const n=Math.round(578*steps(lt,HK.count,18)/HK.count.length);
  snowMap(g,'paper',v,HK_R);
  deathDots(g,v,n,C.blue,Math.max(1.4,1.55*v.s),{clip:HK_R});
  inkBegin();
  frameRect('paper',HK_R);
  pencilType(String(n),960,404,118,{family:'Geist',weight:900,align:'right',t,seed:7,letter:'-3px'});
  // the loupe: hops to three wrong places, one per beat
  if(lt!=null && lt>=HK.search[0]*SPB-0.05 && lt<HK.flash*SPB-0.3){ let c=[540,1120];
    HK.search.forEach((b,i)=>{ const q=v.P(...HK_SPOTS[i]), k=on(lt,b,20); c=[lerp(c[0],q[0],k),lerp(c[1],q[1],k)]; });
    pencil(circlePts(c[0],c[1],46,60),{w:3.2,color:C.blue,closed:true,seed:61,t});
    pencil([[c[0]+33,c[1]+33],[c[0]+70,c[1]+70]],{w:5,color:C.blue,seed:62,t}); }
  if(vis(lt,HK.q)) pencilType('?',880,1180,190,{family:'Geist',weight:900,color:C.blue,t,seed:9});
  cropMarks('paper');
  inkEnd(g);
  lab(g,typed('JOHN SNOW · MAP 1 · 1854',lt,HK.tag),120,318,{size:22,weight:800});
  cn(g,typed('伦敦苏豪区 · 霍乱死亡地图',lt,HK.tag+0.5),120,362,{size:30});
  lab(g,typed('DEATHS ON THE MAP →',lt,HK.count[0]),120,402,{size:18,weight:700,alpha:0.7});
  cn(g,'每一道黑杠 = 1 条人命',540,1296,{align:'center',size:38});
  lab(g,'ONE BAR = ONE DEATH',540,1334,{size:18,weight:700,align:'center',alpha:0.7});
  // half a beat of light: the same map, the same dots, printed in the hologram ink above a scan line
  const p=hookFlash(lt);
  if(p>0.001){ const y=p*H; g.save(); g.beginPath(); g.rect(0,0,W,y); g.clip(); holoBg(g);
    snowMap(g,'hologram',v,HK_R); deathDots(g,v,578,C.white,Math.max(1.4,1.55*v.s),{clip:HK_R});
    const c=v.P(...PUMP); light(g,circlePts(c[0],c[1],150,120,t*0.8),{w:3,closed:true,dash:[10,12]});
    light(g,circlePts(c[0],c[1],250,160,-t*0.5),{w:2,closed:true,dash:[4,14],alpha:0.7});
    bigType(g,'hologram','578',960,404,118,{align:'right',track:'-3px'});
    lab(g,'JOHN SNOW · MAP 1 · 1854',120,318,{size:22,weight:800,color:C.cyan});
    cn(g,'答案就在光里',540,1296,{align:'center',size:38,color:C.cyan});
    g.restore(); if(p<0.999) light(g,[[-10,y],[W+10,y]],{w:4}); }
  const sg=p>0.5?'hologram':'paper';
  corners(g,sg,'FIG. 01 — 578 DEATHS','');
  subtitle(g,sg,[[['这张地图上，每一道'],['黑杠',1],['，']],[['都是一条'],['人命',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 02 — CASE (paper). London in 1862: Soho circled, 500 deaths in 10 days, miasma rising, Snow arrives, the smell becomes a drop.
// ===========================================================================
const CS={tag:0.5, ring:SB(2,'伦敦','case'), count:SB(2,'五百多人','case'), stink:SB(3,'臭气','case'), snow:SB(4,'斯诺','case'), water:SB(4,'是水','case')};
const CS_D={x:120,y:260,w:840,h:840*1562/1188};
const CS_SOHO=[CS_D.x+MAPDATA.reynoldsSoho.soho_broad_st[0]*CS_D.w, CS_D.y+MAPDATA.reynoldsSoho.soho_broad_st[1]*CS_D.h];
const CS_DROP=(()=>{ const [cx,cy]=CS_SOHO, top=[cx,cy-250], c=[cx,cy-140], r=54, P=[];
  for(let i=0;i<=59;i++){ const u=i/59; let p;
    if(u<0.25){ const k=u/0.25; p=[lerp(top[0],c[0]-r,k*k), lerp(top[1],c[1],k)]; }
    else if(u<0.75){ const a=Math.PI+(u-0.25)/0.5*Math.PI; p=[c[0]+Math.cos(a)*r, c[1]-Math.sin(a)*r]; }
    else { const k=(1-u)/0.25; p=[lerp(top[0],c[0]+r,k*k), lerp(top[1],c[1],k)]; }
    P.push(p); } return P; })();
const CS_STINK=[-40,0,40].map((dx,i)=>{ const P=[]; for(let j=0;j<20;j++){ const u=j/19; P.push([CS_SOHO[0]+dx+16*Math.sin(u*8+i*2.1), CS_SOHO[1]-60-230*u]); } return P; });
SCENES.case=(g, t=1.25, lt=null)=>{
  g.save(); paperBg(g);
  const z=1+0.05*(lt==null?1:clamp(lt/8)), d={x:CS_SOHO[0]-(CS_SOHO[0]-CS_D.x)*z, y:CS_SOHO[1]-(CS_SOHO[1]-CS_D.y)*z, w:CS_D.w*z, h:CS_D.h*z};
  plate(g,'paper','reynolds-soho',d,{clip:PLATE});
  const sx=x=>CS_SOHO[0]+(x-CS_SOHO[0])*z, sy=y=>CS_SOHO[1]+(y-CS_SOHO[1])*z;
  // cards first (paper patches), pencil on top
  const snowIn=lt==null?1:on(lt,CS.snow,14), cardX=lerp(1000,624,snowIn);
  if(vis(lt,CS.count)) paperCard(g,140,286,380,190);
  if(snowIn>0.001) paperCard(g,cardX,286,316,560);
  // paper halos under the pencil, so the lines read on the busy colour map
  const kw=lt==null?1:on(lt,CS.water,10), ks=lt==null?1:on(lt,CS.stink,6), kr=lt==null?1:on(lt,CS.ring,9);
  const halo=(P,w)=>strokePts(g,P,w,C.paper,0.8);
  const ring=ringPts(CS_SOHO[0],CS_SOHO[1],70); if(kr>0.01) halo(subPath(ring,0,polyLen(ring)*kr,3),16);
  const STK=CS_STINK.map((P,i)=>P.map((p,j)=>{ const D=CS_DROP[Math.min(59,i*20+j)]; return [lerp(p[0],D[0],kw),lerp(p[1],D[1],kw)]; }));
  if(ks>0.01) STK.forEach(Q=>halo(subPath(Q,0,polyLen(Q)*clamp(kw>0.5?1:ks),3),kw>0.5?18:14));
  inkBegin();
  frameRect('paper',PLATE);
  drawOn('paper',ring,kr,{w:6,color:C.blue,seed:71,t});
  if(vis(lt,CS.ring+1)) leader('paper',[CS_SOHO[0]-50,CS_SOHO[1]+50],[300,1180]);
  if(vis(lt,CS.count)){ pencilPoly(rectPts(140,286,380,190),{w:2.2,seed:72,t});
    pencilType(typed('500+',lt,CS.count,0.4),160,420,120,{family:'Geist',weight:900,align:'left',t,seed:73,letter:'-2px'}); }
  // miasma: three wavy lines rise from Soho, then gather into a drop of water
  STK.forEach((Q,i)=>{ if(ks>0.01) pencil(subPath(Q,0,polyLen(Q)*clamp(kw>0.5?1:ks),3),{w:kw>0.5?6:4,color:kw>0.5?C.blue:C.graphite,seed:74+i,t,amp:kw>0.5?0.8:1.6}); });
  if(snowIn>0.001){ pencilPoly(rectPts(cardX,286,316,560),{w:2.2,seed:76,t}); }
  cropMarks('paper');
  inkEnd(g);
  if(snowIn>0.001){ g.save(); g.globalCompositeOperation='multiply'; g.drawImage(IMG['john-snow-portrait'],cardX+12,298,292,458); g.restore();
    lab(g,'JOHN SNOW 1813–1858',cardX+158,790,{size:18,weight:800,align:'center'});
    cn(g,'约翰·斯诺（不是《权游》那个）',cardX+158,828,{size:20,align:'center'}); }
  if(vis(lt,CS.count)){ cn(g,typed('10 天 · 苏豪区',lt,CS.count+0.5),160,456,{size:30}); }
  if(vis(lt,CS.ring+1)){ g.save(); g.drawImage(PAPER,170,1150,380,90,170,1150,380,90); g.restore();
    cn(g,'SOHO 苏豪区',180,1206,{size:34}); lab(g,"REYNOLDS'S MAP OF LONDON · 1862",180,1232,{size:14,weight:700,alpha:0.75}); }
  if(vis(lt,CS.stink+0.5)&&kw<0.5){ paperCard(g,CS_SOHO[0]-300,CS_SOHO[1]-340,220,56); cn(g,'瘴气？',CS_SOHO[0]-286,CS_SOHO[1]-300,{size:30}); }
  if(kw>=0.5){ paperCard(g,CS_SOHO[0]-300,CS_SOHO[1]-200,220,56); cn(g,'是水！',CS_SOHO[0]-286,CS_SOHO[1]-160,{size:32,color:C.blue}); }
  corners(g,'paper','FIG. 02 — LONDON 1854','');
  subtitle(g,'paper',[[['医生都说是'],['臭气',1],['传的，']]]);
  g.restore();
};

// ===========================================================================
// 03 — MAP (paper). A pencil walks the streets door to door; each door it reaches lights its bars.
// Then the rest light from the outside in, and the map pulls in on the pump.
// ===========================================================================
const MP_V0=view(790,610,1.3), MP_V1=view(PUMP[0],PUMP[1],3.6);
const MP={tag:0.5, hop:[1,2,3,4,5,6,7,8], waves:[10,10.5,11,11.5,12,12.5,13,13.5], zoom:14.5, ring:SB(6,'水泵','map')};
const MP_TARGETS=[[700,520],[860,470],[930,560],[620,580],[830,700],[700,690],[950,690],[745,560]];
const MP_HOUSES=MP_TARGETS.map(([x,y])=>HOUSES.filter(h=>h.m.length>=2).reduce((a,h)=>Math.hypot(h.x-x,h.y-y)<Math.hypot(a.x-x,a.y-y)?h:a));
const MP_REST=(()=>{ const used=new Set(MP_HOUSES.flatMap(h=>h.m)); const r=[...DEATHS.keys()].filter(i=>!used.has(i));
  r.sort((a,b)=>Math.hypot(DEATHS[b][0]-PUMP[0],DEATHS[b][1]-PUMP[1])-Math.hypot(DEATHS[a][0]-PUMP[0],DEATHS[a][1]-PUMP[1])); return r; })();
// hexagonal pencil from the chip film: tip at T, body toward screen angle ang
function pencil3D(T, ang, len, t, seed=40){
  const u=[Math.cos(rad(ang)),Math.sin(rad(ang))], v=[-u[1],u[0]], hw=22;
  const P=(s,q)=>[T[0]+u[0]*s+v[0]*q, T[1]+u[1]*s+v[1]*q];
  const cone=64, body=len-66, fer=36;
  const fac=[[-hw,-11],[-11,9],[9,hw]];
  const litSideNeg = (v[0]+v[1]) > 0;            // -v side faces the upper-left light
  const tones = litSideNeg ? [0.06,0.36,0.74] : [0.74,0.36,0.06];
  const scallop=[]; for(let i=0;i<=30;i++){ const q=-hw+2*hw*i/30; const f=fac.find(([a,b])=>q>=a&&q<=b)||fac[2];
    scallop.push(P(cone-10*Math.sin(Math.PI*(q-f[0])/(f[1]-f[0])), q)); }
  const lw=hw*22/cone;
  const sil=[P(0,0),P(cone,-hw),P(body+fer,-hw),P(len-10,-hw),P(len,-hw+10),P(len,hw-10),P(len-10,hw),P(body+fer,hw),P(cone,hw)];
  erasePoly(sil);
  fac.forEach(([a,b],i)=>{ const poly=[P(cone-10,a),P(body,a),P(body,b),P(cone-10,b)];
    toneHatch(poly,tones[i],{angle:ang+(i-1)*6,seed:seed+i,t,w:1.1}); });
  const wood=[P(22,-lw),...scallop,P(22,lw)];
  erasePoly(wood); hatchPoly(wood,{angle:ang+90,gap:9,alpha:0.45,seed:seed+5,t,w:1});
  const lead=[P(0,0),P(22,-lw),P(22,lw)];
  hatchPoly(lead,{angle:ang+80,gap:2.4,alpha:0.95,seed:seed+6,t,w:1.3}); hatchPoly(lead,{angle:ang+20,gap:3,alpha:0.7,seed:seed+7,t,w:1});
  const ferP=[P(body,-hw),P(body+fer,-hw),P(body+fer,hw),P(body,hw)];
  toneHatch(ferP,0.42,{angle:ang+90,seed:seed+8,t,w:1});
  const er=[P(body+fer,-hw),P(len-10,-hw),P(len,-hw+10),P(len,hw-10),P(len-10,hw),P(body+fer,hw)];
  toneHatch(er,0.2,{angle:ang+45,seed:seed+9,t,w:1});
  // lines
  pencil(scallop,{w:1.8,seed:seed+10,t,amp:0.5});
  pencilPoly([P(0,0),P(cone,-hw)],{closed:false,w:2.4,seed:seed+11,t}); pencilPoly([P(0,0),P(cone,hw)],{closed:false,w:2.4,seed:seed+12,t});
  pencilPoly([P(cone-2,-hw),P(body,-hw)],{closed:false,w:2.6,seed:seed+13,t}); pencilPoly([P(cone-2,hw),P(body,hw)],{closed:false,w:2.6,seed:seed+14,t});
  for(const q of [-11,9]) pencil([P(cone-9,q),P(body,q)],{w:1.3,alpha:0.7,seed:seed+15+q,t,amp:0.5});
  for(const q of [-11,9]) pencil([P(cone-12,q),P(30,q*0.35)],{w:1,alpha:0.45,seed:seed+18+q,t,amp:0.4});
  pencilPoly(ferP,{w:2.2,seed:seed+20,t,over:4});
  for(const s of [6,11,25,30]) pencil([P(body+s,-hw),P(body+s,hw)],{w:1.3,alpha:0.8,seed:seed+21+s,t,amp:0.3});
  pencilPoly(er.slice(0),{w:2.2,seed:seed+30,t,over:3});
  pencil([P(1.5,0),P(9,-3),P(9,3)],{w:2.4,closed:true,seed:seed+31,t,amp:0.2});
}

SCENES.map=(g, t=1.25, lt=null)=>{
  g.save(); paperBg(g);
  const v=dz(viewAt(lt,[[0,MP_V0],[MP.zoom,MP_V1]],4.5),lt);
  snowMap(g,'paper',v,PLATE);
  const hs=steps(lt,MP.hop,22), nh=Math.floor(hs+0.02);
  const lit=MP_HOUSES.slice(0,nh).flatMap(h=>h.m);
  const wv=steps(lt,MP.waves,22), nr=Math.round(MP_REST.length*wv/MP.waves.length);
  const idx=lit.concat(MP_REST.slice(0,nr));
  const r=Math.max(1.4,1.55*v.s);
  deathDots(g,v,idx.length,C.blue,r,{clip:PLATE,idx});
  inkBegin();
  frameRect('paper',PLATE);
  // the pencil tip walks house to house
  if(lt!=null && lt<MP.waves[0]*SPB){ const k=Math.min(7,Math.floor(hs)), f=clamp(hs-k), A=k===0?[700,420]:[MP_HOUSES[k-1].x,MP_HOUSES[k-1].y], B=[MP_HOUSES[k].x,MP_HOUSES[k].y];
    const P=v.P(lerp(A[0],B[0],f),lerp(A[1],B[1],f)); pencil3D([P[0],P[1]],-58,230,t,40); }
  if(vis(lt,MP.ring)){ const c=v.P(...PUMP); drawOn('paper',ringPts(c[0],c[1],52),lt==null?1:on(lt,MP.ring,10),{w:4.5,color:C.blue,seed:81,t});
    if(vis(lt,MP.ring+0.5)) leader('paper',[c[0]+40,c[1]+40],[700,1080]); }
  cropMarks('paper');
  inkEnd(g);
  if(vis(lt,MP.ring+0.5)){ paperCard(g,620,1060,330,120); cn(g,'宽街水泵',640,1120,{size:44}); lab(g,'BROAD ST. PUMP',640,1158,{size:20,weight:800}); }
  paperCard(g,130,272,420,46); lab(g,typed('FIELD SURVEY · 挨家挨户',lt,MP.tag),140,304,{size:22,weight:800});
  corners(g,'paper','FIG. 03 — THE MAP','');
  subtitle(g,'paper',[[['他挨家挨户去查，']],[['死一个人，就在门口画'],['一道杠',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 04 — EXCEPTIONS (blueprint). The same scan in white ink. The brewery next to the pump: 70 workers, no bars.
// Then the map shrinks into Soho on an 1862 map of London and a dashed line runs out to Hampstead.
// ===========================================================================
const EX={brew:SB(7,'啤酒厂','except'), count:SB(7,'七十多个','except'), none:SB(7,'一个没死','except'), well:SB(8,'不喝','except'),
  far:SB(9,'几公里外','except'), path:SB(9,'几公里外','except')+1.5, bucket:SB(9,'几公里外','except')+2.5, died:SB(10,'死了','except')};
const EX_V0=view(PUMP[0],PUMP[1],3.6), EX_V1=view(842,600,3.2);
const EX_RD={x:100,y:190,w:1624*0.56,h:2125*0.56};
const EX_SOHO=[EX_RD.x+MAPDATA.reynolds.soho_broad_st[0]*EX_RD.w, EX_RD.y+MAPDATA.reynolds.soho_broad_st[1]*EX_RD.h];
const EX_BELS=[EX_RD.x+MAPDATA.reynolds.belsize_park[0]*EX_RD.w, EX_RD.y+MAPDATA.reynolds.belsize_park[1]*EX_RD.h];
const EX_INSET={x:EX_SOHO[0]-60, y:EX_SOHO[1]-79, w:120, h:157};
const EX_PATH=catmull([[EX_SOHO[0],EX_INSET.y],[EX_SOHO[0]-150,EX_SOHO[1]-330],[EX_BELS[0]+170,EX_BELS[1]+330],[EX_BELS[0]+10,EX_BELS[1]+40],[EX_BELS[0]-20,EX_BELS[1]-40]],16);
const EX_END=EX_PATH[EX_PATH.length-1];
SCENES.except=(g, t=1.25, lt=null)=>{
  g.save(); bpBg(g);
  const v=dz(viewAt(lt,[[0,EX_V0],[0.5,EX_V1]],10),lt);
  const kf=lt==null?1:on(lt,EX.far,9);
  if(kf>0.001) plate(g,'blueprint','reynolds-soho-hampstead',EX_RD,{alpha:0.55,clip:PLATE});
  const to={x:lerp(PLATE.x,EX_INSET.x,kf), y:lerp(PLATE.y,EX_INSET.y,kf), w:lerp(PLATE.w,EX_INSET.w,kf), h:lerp(PLATE.h,EX_INSET.h,kf)};
  g.save(); g.fillStyle=C.blue; g.fillRect(to.x,to.y,to.w,to.h); g.restore();
  drawLayers('blueprint',v,SNOW_LAYERS,MAPDATA.crops,PLATE); putLayers(g,'blueprint',PLATE,{to,alpha:0.95});
  const sc=(x,y)=>{ const p=v.P(x,y); return [to.x+(p[0]-PLATE.x)*to.w/PLATE.w, to.y+(p[1]-PLATE.y)*to.h/PLATE.h]; };
  if(kf<0.999){
    // brewery outline in cyan, one edge per quarter beat
    const bp=BREWERY_POLY.map(p=>sc(...p)); const kb=lt==null?1:clamp((lt/SPB-EX.brew)/1);
    if(kb>0) wire(g,subPath(bp.concat([bp[0]]),0,polyLen(bp.concat([bp[0]]))*kb,3),{w:4,color:C.cyan});
    if(vis(lt,EX.well)){ const pc=sc(...PUMP), bc=sc(905,603);
      wire(g,circlePts(bc[0],bc[1],11*to.w/PLATE.w*3.2/3.2,30),{w:3,color:C.cyan,closed:true});
      const m=[lerp(pc[0],bc[0],0.5),lerp(pc[1],bc[1],0.5)];
      wire(g,[pc,bc],{w:2,color:C.cyan,dash:[8,8],alpha:0.9});
      wire(g,[[m[0]-16,m[1]-16],[m[0]+16,m[1]+16]],{w:4,color:C.cyan}); wire(g,[[m[0]-16,m[1]+16],[m[0]+16,m[1]-16]],{w:4,color:C.cyan}); }
  }
  if(kf<0.5){
    if(vis(lt,EX.brew+0.5)){ const bc=sc(935,560); leader('blueprint',bc,[790,420]); inkCard(g,'blueprint',640,330,300,90); cn(g,'啤酒厂',660,384,{size:40,color:C.white}); lab(g,'BREWERY · BROAD ST.',660,408,{size:16,weight:800,color:C.cyan}); }
    if(vis(lt,EX.count)){ inkCard(g,'blueprint',140,1150,420,190);
      bigType(g,'blueprint',typed('70+',lt,EX.count,0.3),160,1262,100); cn(g,'工人',360,1262,{size:36,color:C.white});
      if(vis(lt,EX.none)){ bigType(g,'blueprint','0',160,1326,56,{color:C.cyan}); cn(g,'人死亡',210,1324,{size:32,color:C.cyan}); } }
    if(vis(lt,EX.well+0.5)){ inkCard(g,'blueprint',640,1180,300,110); cn(g,'厂里自备水井',660,1232,{size:30,color:C.white}); lab(g,'OWN WELL + BEER',660,1268,{size:16,weight:800,color:C.cyan}); }
  } else {
    wire(g,rectPts(EX_INSET.x,EX_INSET.y,EX_INSET.w,EX_INSET.h),{w:3,closed:true});
    lab(g,'MAP 1',EX_INSET.x+EX_INSET.w+12,EX_INSET.y+24,{size:18,weight:800,color:C.white});
    lab(g,'SOHO',EX_INSET.x+EX_INSET.w+12,EX_INSET.y+50,{size:18,weight:800,color:C.cyan});
    const kp=lt==null?1:clamp(springS(lt-(EX.path*SPB-0.05),2.2));
    if(kp>0.01){ g.save(); g.setLineDash([14,10]); g.lineDashOffset=-t*36; g.strokeStyle=C.white; g.lineWidth=4; g.beginPath(); pathOf(subPath(EX_PATH,0,polyLen(EX_PATH)*kp,3),false)(g); g.stroke(); g.restore(); }
    if(lt!=null && lt>=EX.bucket*SPB-0.05 && lt<EX.died*SPB){ const u=0.15+0.7*tri((lt/SPB-EX.bucket)/4), a=along(EX_PATH,polyLen(EX_PATH)*u).p;
      const b=[[a[0]-16,a[1]-14],[a[0]+16,a[1]-14],[a[0]+11,a[1]+14],[a[0]-11,a[1]+14]];
      g.save(); g.fillStyle=C.blue; g.beginPath(); pathOf(b)(g); g.fill(); g.restore(); wire(g,b,{w:3,closed:true,color:C.cyan}); wire(g,arcPts(a[0],a[1]-14,16,Math.PI,2*Math.PI,16),{w:2,color:C.cyan}); }
    if(kp>0.9){ inkCard(g,'blueprint',EX_END[0]+30,EX_END[1]-40,330,96);
      cn(g,'汉普斯特德',EX_END[0]+50,EX_END[1]+6,{size:34,color:C.white}); lab(g,'HAMPSTEAD · OFF THE MAP ↑',EX_END[0]+50,EX_END[1]+38,{size:15,weight:800,color:C.cyan}); }
    if(vis(lt,EX.died)){ const k=lt==null?1:on(lt,EX.died,26), y=lerp(EX_END[1]-120,EX_END[1]+70,k);
      g.save(); g.fillStyle=C.cyan; g.fillRect(EX_END[0]-26,y,52,14); g.restore();
      if(k>0.9) lab(g,'1 DEATH',EX_END[0]+40,EX_END[1]+82,{size:18,weight:800,color:C.cyan}); }
  }
  cropMarks('blueprint');
  wire(g,rectPts(PLATE.x,PLATE.y,PLATE.w,PLATE.h),{w:2,closed:true,alpha:0.7});
  corners(g,'blueprint','FIG. 04 — EXCEPTIONS','');
  subtitle(g,'blueprint',[[['水泵旁边的'],['啤酒厂',1],['，']],[['70 多个工人，'],['一个没死',1],['，']]]);
  g.restore();
};

// ===========================================================================
// 05 — THE HANDLE (blueprint). A hand pump stands on Snow's pump dot; its handle comes off on 8 September.
// The map moves up and Snow's own day-by-day count draws itself: the curve was already falling.
// ===========================================================================
const HD={tag:0.5, said:1, day2:SB(11,'第二天','handle'), lift:SB(11,'把手','handle'), off:SB(11,'拆了','handle'), up:9.5,
  curve:10.5, peak:11.5, fall:SB(12,'退','handle'), q:SB(12,'有用吗','handle')};
const HD_V0=view(PUMP[0],PUMP[1],4), HD_V1=view(PUMP[0],PUMP[1],2.1,540,560);
const HD_BOX={x:170,y:960,w:760,h:310};
SCENES.handle=(g, t=1.25, lt=null)=>{
  g.save(); bpBg(g);
  const ku=lt==null?1:on(lt,HD.up,8), v=dz(vlerp(HD_V0,HD_V1,ku),lt);
  const r={x:PLATE.x,y:PLATE.y,w:PLATE.w,h:lerp(PLATE.h,560,ku)};
  snowMap(g,'blueprint',v,r);
  const c=v.P(...PUMP), k=1.4*v.s/4;
  const kl=lt==null?1:on(lt,HD.lift,16), ko=lt==null?1:on(lt,HD.off,9);
  g.save(); g.beginPath(); g.rect(r.x,r.y,r.w,r.h); g.clip();
  handPump('blueprint',c[0],c[1],k,{ang:lerp(-18,-62,kl)+ko*40,off:[ko*720,-ko*160],alpha:1});
  g.restore();
  wire(g,rectPts(r.x,r.y,r.w,r.h),{w:2,closed:true,alpha:0.7});
  // dates
  inkCard(g,'blueprint',140,290,420,ku>0.5?60:120);
  lab(g,typed('1854.9.7 · 斯诺向教区陈述',lt,HD.said),160,330,{family:'NotoSC',track:'0em',size:24,weight:800,color:C.white});
  if(ku<=0.5 && vis(lt,HD.day2)) lab(g,typed('1854.9.8 · 拆掉把手',lt,HD.day2),160,382,{family:'NotoSC',track:'0em',size:24,weight:800,color:C.cyan});
  if(ku>0.01){
    g.save(); g.beginPath(); g.rect(PLATE.x,830,PLATE.w,PLATE.y+PLATE.h-830); g.clip();
    plate(g,'blueprint','daily-table-september',{x:120,y:830,w:840,h:840*2059/999},{alpha:0.2,clip:{x:120,y:830,w:840,h:530}});
    g.restore();
    lab(g,'1855 年调查报告 · 逐日死亡登记',140,870,{family:'NotoSC',track:'0em',size:22,weight:800,color:C.white,alpha:0.85});
    const P=epiCurve('blueprint',HD_BOX,lt==null?1:springS(lt-(HD.curve*SPB-0.05),2.4));
    const pk=P[DAY('1854-09-01')], d8=P[DAY('1854-09-08')];
    if(vis(lt,HD.peak)){ diamond('blueprint',pk[0],pk[1],10); lab(g,'143',pk[0]+18,pk[1]+8,{size:26,weight:900,color:C.white}); lab(g,'9.1 发病最多',pk[0]+18,pk[1]+36,{family:'NotoSC',track:'0em',size:18,weight:800,color:C.white}); }
    if(vis(lt,HD.fall)){ const kk=lt==null?1:on(lt,HD.fall,14); wire(g,[[d8[0],HD_BOX.y+HD_BOX.h],[d8[0],lerp(HD_BOX.y+HD_BOX.h,HD_BOX.y-10,kk)]],{w:3,color:C.cyan,dash:[10,8]});
      diamond('blueprint',d8[0],d8[1],9); lab(g,'12',d8[0]+16,d8[1]-10,{size:24,weight:900,color:C.cyan});
      if(kk>0.9) lab(g,'9.8 拆把手',d8[0]+14,HD_BOX.y+14,{family:'NotoSC',track:'0em',size:22,weight:800,color:C.cyan}); }
    if(vis(lt,HD.q)) bigType(g,'blueprint','?',860,1190,210,{align:'center',color:C.cyan});
  }
  cropMarks('blueprint');
  corners(g,'blueprint','FIG. 05 — THE HANDLE','');
  subtitle(g,'blueprint',[[['斯诺拿着地图去找官员，']],[['第二天，水泵'],['把手',1],['就被拆了。']]]);
  g.restore();
};

// ===========================================================================
// 06 — UNDERGROUND (hologram). Whitehead's notebook, 40 Broad Street, then the map falls back like a lid
// and shows what was under the pavement: a leaking cesspool less than a metre from the well.
// ===========================================================================
const CU={note:0.5, refute:SB(13,'驳倒','culprit'), who:SB(13,'牧师','culprit'), src:SB(13,'源头','culprit'), baby:SB(14,'婴儿','culprit'),
  tilt:SB(14,'倒进','culprit'), well:SB(14,'倒进','culprit')+1, pool:SB(14,'粪坑','culprit'), seep:SB(14,'粪坑','culprit')+1, dist:SB(15,'不到一米','culprit')};
const CU_V=view(PUMP[0],PUMP[1],4.5,540,SEC.G);
const N40=[792,607];                                             // 40 Broad Street: the corner house behind the pump (approximate)
function houseOutline(stage,o={}){ const {G}=SEC, x0=300, x1=470, h=150; const P=[[x0,G],[x0,G-h],[(x0+x1)/2,G-h-58],[x1,G-h],[x1,G]];
  L(stage,P,{w:3,alpha:o.alpha??1}); L(stage,rectPts(x0+28,G-96,38,50),{w:2,closed:true}); L(stage,rectPts(x1-62,G-96,34,96),{w:2,closed:true}); }
function sectionScene(g,t,st){
  section(g,st,t);
  if(st.house>0.01){ g.save(); g.beginPath(); g.rect(0,SEC.G-240*st.house,W,240*st.house); g.clip(); houseOutline('hologram'); g.restore();
    lab(g,'NO. 40',385,SEC.G-170,{size:18,weight:800,align:'center',color:C.cyan}); }
  if(st.pump>0.01){ g.save(); g.beginPath(); g.rect(0,SEC.G-260*st.pump,W,260*st.pump); g.clip(); handPump('hologram',SEC.WX,SEC.G,0.9,st.handle?{ang:-18,off:[0,0],alpha:1}:null); g.restore(); }
}
SCENES.culprit=(g, t=1.25, lt=null)=>{
  g.save(); holoBg(g);
  const kt=lt==null?1:on(lt,CU.tilt,7), c=lerp(1,0.1,kt);
  const cv=dz(CU_V,lt);
  drawLayers('hologram',cv,SNOW_LAYERS,MAPDATA.crops,PLATE); putLayers(g,'hologram',PLATE,{tilt:c,ground:SEC.G,alpha:lerp(1,0.8,kt)});
  // the notebook of a man who meant to prove Snow wrong
  if(kt<0.5){
    inkCard(g,'hologram',140,290,400,200);
    for(let i=0;i<4;i++) wire(g,[[160,350+i*36],[520,350+i*36]],{w:1,color:C.cyan,alpha:0.35});
    lab(g,typed('REV. HENRY WHITEHEAD',lt,CU.note),160,326,{size:18,weight:800,color:C.cyan});
    if(vis(lt,CU.who)) cn(g,typed('怀特黑德牧师',lt,CU.who),160,380,{size:28,color:C.white});
    if(vis(lt,CU.refute)) cn(g,typed('目标：驳倒斯诺',lt,CU.refute),160,424,{size:28,color:C.cyan});
    if(vis(lt,CU.src)){ const k=lt==null?1:on(lt,CU.src,14); light(g,[[154,414],[lerp(154,370,k),414]],{w:4});
      cn(g,typed('→ 反而找到源头',lt,CU.src+0.5),160,470,{size:28,color:C.white}); }
    if(vis(lt,CU.baby)){ const p=cv.P(...N40), k=lt==null?1:on(lt,CU.baby,14);
      light(g,ringPts(p[0],p[1],lerp(10,40,k)),{w:3}); leader('hologram',[p[0]+30,p[1]+30],[640,880]);
      inkCard(g,'hologram',620,860,320,120); cn(g,'宽街 40 号',640,910,{size:34,color:C.white}); cn(g,'5 个月大的女婴',640,954,{size:24,color:C.cyan}); }
  }
  const st={well:lt==null?1:on(lt,CU.well,5), pool:lt==null?1:on(lt,CU.pool,6), seep:prog(lt,CU.seep,2.5), house:lt==null?1:on(lt,CU.well,10), pump:lt==null?1:on(lt,CU.well,8), handle:false};
  if(kt>0.5){ sectionScene(g,t,st);
    if(st.pool>0.5){ lab(g,'CESSPOOL',SEC.cp[0],SEC.cpy[1]+34,{size:18,weight:800,color:C.cyan}); cn(g,'粪坑',SEC.cp[0],SEC.cpy[1]+72,{size:30,color:C.white}); }
    if(st.well>0.5){ lab(g,'WELL',SEC.WX+50,SEC.water-20,{size:18,weight:800,color:C.cyan}); cn(g,'宽街水井',SEC.WX+50,SEC.water+18,{size:30,color:C.white}); }
    if(vis(lt,CU.dist)){ const y=SEC.cpy[0]+40, a=SEC.cp[1], b=SEC.WX-SEC.ww/2; const k=lt==null?1:on(lt,CU.dist,14);
      light(g,[[a,y],[lerp(a,b,k),y]],{w:3}); light(g,[[a,y-12],[a,y+12]],{w:3}); if(k>0.9) light(g,[[b,y-12],[b,y+12]],{w:3});
      inkCard(g,'hologram',600,SEC.cpy[0]+10,300,96); bigType(g,'hologram','< 1 m',620,SEC.cpy[0]+72,48); lab(g,'2 FT 8 IN · 1855 SURVEY',620,SEC.cpy[0]+96,{size:13,weight:800,color:C.cyan}); }
    lab(g,'示意图 · 据 1855 年勘测报告',SAFE.x0,SAFE.y1-8,{family:'NotoSC',track:'0em',size:18,weight:700,color:C.cyan,alpha:0.8});
  }
  cropMarks('hologram');
  corners(g,'hologram','FIG. 06 — UNDERGROUND','');
  subtitle(g,'hologram',[[['一个'],['婴儿',1],['病了，']],[['她的尿布水倒进了门口的'],['粪坑',1],['，']]]);
  g.restore();
};

// ===========================================================================
// 07 — SECOND WAVE (hologram). Same section. The father falls ill on 8 September and more dirty water goes in;
// with the handle gone nobody can draw it up. The section moves up and the curve shows the wave that never came.
// ===========================================================================
const AN={day:0.5, nohandle:2, dad:SB(16,'爸爸','answer'), pour:SB(17,'脏水','answer'), seep2:SB(17,'脏水','answer')+1, shrink:SB(18,'要是没拆','answer'),
  wave:SB(18,'再来一波','answer')-1, cross:SB(18,'再来一波','answer')+1, check:15};
const AN_BOX={x:190,y:980,w:740,h:260};
SCENES.answer=(g, t=1.25, lt=null)=>{
  g.save(); holoBg(g);
  drawLayers('hologram',CU_V,SNOW_LAYERS,MAPDATA.crops,PLATE); 
  const ks=lt==null?1:on(lt,AN.shrink,8), sc=lerp(1,0.56,ks);
  g.save(); g.translate(540,300); g.scale(sc,sc); g.translate(-540,-300);
  putLayers(g,'hologram',PLATE,{tilt:0.1,ground:SEC.G,alpha:0.8});
  sectionScene(g,t,{well:1,pool:1,seep:1,seep2:prog(lt,AN.seep2,2.5),house:1,pump:1,handle:false});
  // no handle: the dotted lift path up the shaft is cut
  if(vis(lt,AN.nohandle)){ const x=SEC.WX; g.save(); g.setLineDash([4,10]); g.lineDashOffset=t*30; g.strokeStyle=C.cyan; g.lineWidth=3; g.beginPath(); g.moveTo(x,SEC.water-10); g.lineTo(x,SEC.G-120); g.stroke(); g.restore();
    const y=SEC.G+70, k=lt==null?1:on(lt,AN.nohandle,14); light(g,[[x-30,y-18],[lerp(x-30,x+30,k),lerp(y-18,y+18,k)]],{w:5}); light(g,[[x-30,y+18],[lerp(x-30,x+30,k),lerp(y+18,y-18,k)]],{w:5});
    lab(g,'NO HANDLE',SEC.WX+60,SEC.G-150,{size:18,weight:800,color:C.cyan}); cn(g,'把手已拆',SEC.WX+60,SEC.G-112,{size:30,color:C.white}); }
  if(vis(lt,AN.day)) lab(g,typed('1854.9.8',lt,AN.day),SEC.WX+60,SEC.G-196,{size:24,weight:900,color:C.white});
  if(vis(lt,AN.dad)){ diamond('hologram',300,SEC.G-210,9); cn(g,typed('父亲发病',lt,AN.dad),318,SEC.G-200,{size:28,color:C.white}); }
  if(lt!=null && lt>=AN.pour*SPB-0.05 && lt<(AN.pour+3)*SPB){ const b=lt/SPB-AN.pour;
    for(let i=0;i<9;i++){ const s=b-i/3; if(s<0||s>1) continue; const y=lerp(SEC.G-40,SEC.cpy[0]+80,s*s); g.save(); g.fillStyle=C.white; g.fillRect(410+((i*37)%30),y,6,14); g.restore(); } }
  g.restore();
  if(ks>0.01){
    const P=epiCurve('hologram',AN_BOX,1), d8=P[DAY('1854-09-08')];
    light(g,[[d8[0],AN_BOX.y+AN_BOX.h],[d8[0],AN_BOX.y-6]],{w:2,dash:[8,8]}); lab(g,'9.8 拆把手',d8[0]+12,AN_BOX.y+10,{family:'NotoSC',track:'0em',size:20,weight:800,color:C.cyan});
    const Q=curvePts(AN_BOX,1).slice(DAY('1854-09-08')), kw=prog(lt,AN.wave,2);
    if(kw>0.01){ g.save(); g.setLineDash([10,10]); g.strokeStyle=C.white; g.lineWidth=3; g.beginPath(); pathOf(subPath(Q,0,polyLen(Q)*kw,3),false)(g); g.stroke(); g.restore();
      const top=Q.reduce((a,p)=>p[1]<a[1]?p:a); lab(g,'假如没拆（示意）',top[0]+20,top[1]-6,{family:'NotoSC',track:'0em',size:20,weight:800,color:C.white}); 
      if(vis(lt,AN.cross)){ const k=lt==null?1:on(lt,AN.cross,14); light(g,[[top[0]-70,top[1]+70],[lerp(top[0]-70,top[0]+90,k),lerp(top[1]+70,top[1]-30,k)]],{w:5}); } }
    if(vis(lt,AN.check)){ const x=d8[0]-60, y=AN_BOX.y+40; light(g,[[x-22,y],[x-6,y+18],[x+24,y-22]],{w:6}); }
  }
  cropMarks('hologram');
  corners(g,'hologram','FIG. 07 — SECOND WAVE','');
  subtitle(g,'hologram',[[['要是没拆，很可能'],['再来一波',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 08 — THE METHOD (paper). Snow's second map with its dotted line, then the method in three panels,
// one per ink: put the cases on a map, find the cluster, check the exceptions. Loops back to frame 0.
// ===========================================================================
const EN={tag:0.5, zoom:2, dotted:3.5, ring:SB(19,'藏在哪','end'), up:SB(20,'把病例','end'), panels:[SB(20,'画上地图','end'),SB(20,'扎堆','end'),SB(20,'例外','end')],
  today:SB(21,'今天','end'), trick:SB(21,'这一招','end'), next:SB(22,'下期','end'), wash:SB(22,'洗手','end')};
const EN_V0=view(700,652,840/1356,540,800), EN_V1=view(790,590,1.45,540,800), EN_V2=view(790,590,0.82,540,525);
const IQ_PUMP=[797,597], IQ_DOT=[637,470];
const EN_PANELS=[{x:120,y:840,w:262,h:340,stage:'hologram',t:'① 画上地图'},{x:409,y:840,w:262,h:340,stage:'blueprint',t:'② 找扎堆'},{x:698,y:840,w:262,h:340,stage:'paper',t:'③ 看例外'}];
SCENES.end=(g, t=1.25, lt=null)=>{
  g.save(); paperBg(g);
  const ku=lt==null?1:on(lt,EN.up,8);
  const v=dz(ku>0?vlerp(viewAt(lt,[[0,EN_V0],[EN.zoom,EN_V1]],5),EN_V2,ku):viewAt(lt,[[0,EN_V0],[EN.zoom,EN_V1]],5),lt,0.008);
  const r={x:PLATE.x,y:PLATE.y,w:PLATE.w,h:lerp(PLATE.h,530,ku)};
  inquiryMap(g,v,r);
  // panels
  EN_PANELS.forEach((P,i)=>{ const k=lt==null?1:on(lt,EN.panels[i],16); if(k<0.01) return;
    const h=P.h*k, pv=view(PUMP[0]+20,PUMP[1]+40,0.42,P.x+P.w/2,P.y+P.h/2+20);
    g.save(); g.beginPath(); g.rect(P.x,P.y,P.w,h); g.clip();
    if(P.stage!=='paper'){ g.fillStyle=P.stage==='hologram'?C.black:C.blue; g.fillRect(P.x,P.y,P.w,P.h); }
    streets(P.stage,pv,{w:1.2,color:P.stage==='paper'?C.graphite:P.stage==='hologram'?C.cyan:C.white,alpha:P.stage==='paper'?0.55:0.6});
    deathDots(g,pv,578,P.stage==='paper'?C.graphite:P.stage==='hologram'?C.cyan:C.white,1.5);
    if(i===1){ const c=pv.P(...PUMP); wire(g,circlePts(c[0],c[1],62,90),{w:4,closed:true,color:C.cyan}); }
    if(i===2){ const bp=BREWERY_POLY.map(p=>pv.P(...p)); wire(g,bp,{w:4,closed:true,color:C.blue}); const c=pv.P(...BREWERY); lab(g,'?',c[0]+18,c[1]-10,{size:40,weight:900,color:C.blue}); }
    g.restore(); });
  inkBegin();
  pencilPoly(rectPts(r.x,r.y,r.w,r.h),{w:2.2,seed:91,t});
  if(vis(lt,EN.ring)&&ku<0.99){ const c=v.P(...IQ_PUMP); drawOn('paper',ringPts(c[0],c[1],46),lt==null?1:on(lt,EN.ring,10),{w:4.5,color:C.blue,seed:92,t}); }
  if(vis(lt,EN.dotted)&&ku<0.5){ const c=v.P(...IQ_DOT); leader('paper',c,[300,1120]); }
  EN_PANELS.forEach((P,i)=>{ if(vis(lt,EN.panels[i])&&P.stage==='paper') pencilPoly(rectPts(P.x,P.y,P.w,P.h),{w:2.2,seed:93,t}); });
  if(vis(lt,EN.today)){ const k=lt==null?1:on(lt,EN.today,6), y=1258; pencil([[140,y],[lerp(140,940,k),y]],{w:3,seed:94,t});
    if(k>0.9) pencil([[920,y-12],[942,y],[920,y+12]],{w:3,seed:95,t}); }
  cropMarks('paper');
  inkEnd(g);
  EN_PANELS.forEach((P,i)=>{ if(!vis(lt,EN.panels[i])) return; const col=P.stage==='paper'?C.graphite:P.stage==='hologram'?C.cyan:C.white;
    cn(g,P.t,P.x+14,P.y+40,{size:26,color:col}); if(P.stage==='hologram') light(g,rectPts(P.x,P.y,P.w,P.h),{w:2,closed:true}); if(P.stage==='blueprint') wire(g,rectPts(P.x,P.y,P.w,P.h),{w:2,closed:true}); });
  if(ku<0.5){ paperCard(g,140,286,470,60); lab(g,typed("SNOW'S SECOND MAP · 1855",lt,EN.tag),156,326,{size:22,weight:800}); }
  if(vis(lt,EN.dotted)&&ku<0.5){ paperCard(g,150,1100,560,110); cn(g,'虚线以内：走到宽街水泵最近的人家',166,1150,{size:28}); lab(g,'DOTTED LINE · NEAREST TO BROAD ST. PUMP',166,1186,{size:15,weight:800,alpha:0.8}); }
  if(vis(lt,EN.today)){ lab(g,'1854',140,1292,{size:22,weight:900}); lab(g,typed('TODAY · 今天',lt,EN.today+1),940,1292,{size:22,weight:900,align:'right'}); }
  if(vis(lt,EN.trick)){ [251,540,829].forEach((x,i)=>{ if(vis(lt,EN.trick+i*0.5)) diamond('paper',x,1258,10); }); }
  if(vis(lt,EN.next)){ paperCard(g,560,272,400,96); g.save(); g.strokeStyle=C.blue; g.lineWidth=2; g.strokeRect(566,278,388,84); g.restore();
    lab(g,'NEXT · 下期',580,306,{size:18,weight:800,color:C.blue});
    cn(g,typed('第一个让医生洗手的人',lt,EN.next+0.5),580,350,{size:30,color:C.blue}); }
  corners(g,'paper','FIG. 08 — THE METHOD','');
  subtitle(g,'paper',[[['把病例画上地图，']],[['找'],['扎堆',1],['、看'],['例外',1],['，']]]);
  g.restore();
};
