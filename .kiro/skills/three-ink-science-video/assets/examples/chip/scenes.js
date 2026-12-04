// ===========================================================================
// v2 keyframes — 芯片是怎么"画"出来的
// ===========================================================================
const SCENES = {};

// ---------- shared props ----------
// Hexagonal pencil, shaded facet by facet. Tip at T, body running toward screen angle `ang`.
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
// slice-stacked extrusion: the 3D letter is built from thin layers, like a chip
function extrudeText(g, text, x, base, size, vp, n, o={}){
  const font=`${o.weight||900} ${size}px ${o.family||'NotoSC'}`, step=o.step||0.0062;
  for(let k=n;k>=1;k--){ const s=1-k*step; g.save(); g.translate(vp[0],vp[1]); g.scale(s,s); g.translate(-vp[0],-vp[1]);
    g.font=font; g.textAlign='center'; g.fillStyle=C.black; g.fillText(text,x,base);
    g.strokeStyle=C.cyan; g.globalAlpha=(k%5===0?0.75:0.22)+0.25*(1-k/n); g.lineWidth=(k%5===0?1.6:1.1)/s; g.lineJoin='round'; g.strokeText(text,x,base); g.restore(); }
  g.save(); g.font=font; g.textAlign='center'; g.fillStyle=C.black; g.fillText(text,x,base); g.restore();
  scanMask(g, mg=>{ mg.font=font; mg.textAlign='center'; mg.fillStyle='#000'; mg.fillText(text,x,base); }, o.lit??0.82, {y0:base-size, y1:base+size*0.25});
  g.save(); g.font=font; g.textAlign='center'; g.lineJoin='round'; g.strokeStyle=C.cyan; g.lineWidth=3.2; g.strokeText(text,x,base); g.strokeStyle=C.white; g.lineWidth=1; g.strokeText(text,x,base); g.restore();
}

// the same pencil as an outline, for the blueprint and hologram inks
function pencilWire(stage, T, ang, len){
  const u=[Math.cos(rad(ang)),Math.sin(rad(ang))], v=[-u[1],u[0]], hw=22, cone=64, body=len-66, fer=36;
  const P=(s,q)=>[T[0]+u[0]*s+v[0]*q, T[1]+u[1]*s+v[1]*q], lw=hw*22/cone;
  const sil=[P(0,0),P(cone,-hw),P(body+fer,-hw),P(len-10,-hw),P(len,-hw+10),P(len,hw-10),P(len-10,hw),P(body+fer,hw),P(cone,hw)];
  ctx.save(); ctx.fillStyle=stage==='blueprint'?C.blue:C.black; ctx.beginPath(); pathOf(sil)(ctx); ctx.fill(); ctx.restore();
  if(stage==='hologram') scanFill(ctx,[P(cone,-hw),P(body,-hw),P(body,-11),P(cone,-11)],0.75);
  else cleanHatch(ctx,[P(cone,9),P(body,9),P(body,hw),P(cone,hw)],{angle:ang+90,gap:5,alpha:0.6});
  const Lw=(pts,w,cl=false,o={})=>L(stage,pts,{w,closed:cl,...o});
  Lw(sil,3,true); for(const q of [-11,9]) Lw([P(cone,q),P(body,q)],1.4);
  Lw([P(22,-lw),P(22,lw)],1.6); Lw([P(body,-hw),P(body,hw)],2); Lw([P(body+fer,-hw),P(body+fer,hw)],2);
  for(const s of [6,11,25,30]) Lw([P(body+s,-hw),P(body+s,hw)],1.2,false,{alpha:0.8});
}
// text that types on from local beat b (all of it when there is no clock)
const typed=(text,lt,b,dur=0.32)=>lt==null?text:text.slice(0,Math.round(text.length*clamp((lt-b*SPB+0.05)/dur)));

// ===========================================================================
// 01 — LINE. The whole film in one frame: one line, three inks, 2D becoming 3D.
// ===========================================================================
SCENES.line = (g, t=1.25, lt=null)=>{
  const e1=x=>770-310*x/W, e2=x=>1250-310*x/W;
  const R1=[[0,0],[W,0],[W,e1(W)],[0,e1(0)]], R2=[[0,e1(0)],[W,e1(W)],[W,e2(W)],[0,e2(0)]], R3=[[0,e2(0)],[W,e2(W)],[W,H],[0,H]];
  const GX=738, GS=430, B1=752, B2=1210;
  const CP=[[236,472],[298,590],[262,728],[196,884],[214,1050],[330,1200],[520,1306],[740,1338],[960,1338]];
  const path=catmull(CP,16), Lt=polyLen(path), sp1=spring(1,5.2);
  const ticks=[]; for(let k=0;k<=44;k++) ticks.push(Lt*spring(k/44,5.2)/sp1);
  const tickSeg=(s,len)=>{ const a=along(path,s), n=[-a.u[1],a.u[0]]; return [[a.p[0]-n[0]*len,a.p[1]-n[1]*len],[a.p[0]+n[0]*len,a.p[1]+n[1]*len]]; };
  const keyS=[0,ticks[12],ticks[24],Lt];
  const node=path[48], nt=[path[49][0]-path[47][0],path[49][1]-path[47][1]], ntl=Math.hypot(nt[0],nt[1]), hu=[nt[0]/ntl,nt[1]/ntl];
  // the pencil hops key to key, one per beat; the line, its ticks and keys exist only behind the tip
  const sNow=lt==null?Lt:[1,2,3].reduce((a,k)=>a+(keyS[k]-keyS[k-1])*on(lt,k,14),0);
  const drawn=sNow>1?subPath(path,0,sNow):null, tip=along(path,Math.max(0,sNow)).p;
  const tk=ticks.map((s,k)=>[s,k]).filter(([s])=>s<=sNow+0.5), ks=keyS.filter(s=>s<=sNow+0.5);
  const nSlice=lt==null?24:Math.round(24*on(lt,3,12));

  // ---- 1. PAPER: graphite, flat
  g.save(); clipPoly(g,R1); paperBg(g); inkBegin();
  for(const y of [B1-0.88*GS, B1]) pencil([[150,y],[960,y]],{w:1,alpha:0.3,seed:(y|0)+1,t,amp:0.4});
  pencil([[GX,290],[GX,780]],{w:1,alpha:0.3,seed:7,t,amp:0.4,dash:[20,9]});
  pencilType('芯',GX,B1,GS,{t,seed:11});
  pencilType('片',GX,B2,GS,{t,seed:12});
  if(drawn) pencil(drawn,{w:3.8,seed:21,t});
  tk.forEach(([s,k])=>pencil(tickSeg(s,k%4===0?14:8),{w:1.5,color:C.blue,seed:300+k,t,amp:0.3}));
  ks.forEach(s=>{ const a=along(path,s); diamond('paper',a.p[0],a.p[1],10); });
  pencil3D(tip,-57,262,t);
  balloon('paper',338,548,1); cropMarks('paper');
  inkEnd(g);
  label(g,'HOW A CHIP IS',950,338,{align:'right',size:26,weight:800,track:'0.3em'});
  label(g,typed('GRAPHITE',lt,1),364,556,{size:22,weight:800});
  label(g,typed('FLAT · 2D',lt,1.25),364,584,{size:18,weight:600,alpha:0.6});
  corners(g,'paper','FIG. 01 — LINE','BEAT 004 / 220');
  g.restore();

  // ---- 2. BLUEPRINT: wire, measured
  g.save(); clipPoly(g,R2); bpBg(g);
  for(const B of [B1,B2]){ const y0=B-0.88*GS; wire(g,rectPts(GX-GS/2,y0,GS,GS),{closed:true,w:1.2,dash:[8,6],alpha:0.55});
    wire(g,[[GX-GS/2-34,y0+GS/2],[GX+GS/2+20,y0+GS/2]],{w:1.1,dash:[26,6,4,6],color:C.cyan,alpha:0.8}); }
  wire(g,[[GX,280],[GX,1300]],{w:1.1,dash:[26,6,4,6],color:C.cyan,alpha:0.8});
  g.save(); g.font=`900 ${GS}px NotoSC`; g.textAlign='center'; g.lineJoin='round'; g.strokeStyle=C.white; g.lineWidth=2.6; g.strokeText('芯',GX,B1); g.strokeText('片',GX,B2); g.restore();
  dim('blueprint',[GX-GS/2,B2-0.88*GS],[GX+GS/2,B2-0.88*GS],-24,'EM 430',{size:18});
  label(g,'U+82AF',GX-GS/2+10,B1+0.12*GS-12,{color:C.white,size:18,weight:700,alpha:0.85});
  label(g,'U+7247',GX+GS/2-10,B2-0.88*GS+30,{color:C.white,size:18,weight:700,align:'right',alpha:0.85});
  if(drawn) wire(g,drawn,{w:3.6,cap:'round'});
  tk.forEach(([s,k])=>wire(g,tickSeg(s,k%4===0?14:8),{w:1.6,color:C.cyan}));
  // pen-tool handles on the node
  const h1=[node[0]-hu[0]*150,node[1]-hu[1]*150], h2=[node[0]+hu[0]*150,node[1]+hu[1]*150];
  wire(g,[h1,h2],{w:1.4});
  for(const h of [h1,h2]){ g.save(); g.fillStyle=C.blue; g.strokeStyle=C.white; g.lineWidth=2; g.beginPath(); g.arc(h[0],h[1],7,0,7); g.fill(); g.stroke(); g.restore(); }
  g.save(); g.fillStyle=C.white; g.fillRect(node[0]-7,node[1]-7,14,14); g.restore();
  label(g,'EASE',h1[0]-18,h1[1]+24,{color:C.cyan,size:20,weight:800,align:'right'});
  ks.forEach(s=>{ const a=along(path,s); diamond('blueprint',a.p[0],a.p[1],10); });
  pencilWire('blueprint',tip,-57,262);
  balloon('blueprint',356,1010,2); label(g,typed('WIRE',lt,2),382,1018,{color:C.white,size:22,weight:800});
  label(g,typed('MEASURED',lt,2.25),382,1046,{color:C.white,size:18,weight:600,alpha:0.65});
  g.restore();

  // ---- 3. HOLOGRAM: light, extruded into depth from stacked layers
  g.save(); clipPoly(g,R3); holoBg(g);
  extrudeText(g,'片',GX,B2,GS,[260,1560],nSlice);
  if(drawn) light(g,drawn,{w:5});
  tk.forEach(([s,k])=>wire(g,tickSeg(s,k%4===0?14:8),{w:1.6,color:C.white}));
  ks.forEach(s=>{ const a=along(path,s); diamond('hologram',a.p[0],a.p[1],10); });
  pencilWire('hologram',tip,-57,262);
  balloon('hologram',150,1262,3); label(g,typed('LIGHT',lt,3),176,1270,{color:C.cyan,size:22,weight:800});
  label(g,typed('DEPTH · 3D',lt,3.25),176,1298,{color:C.cyan,size:18,weight:600,alpha:0.7});
  label(g,'DRAWN BY LIGHT',950,1300,{align:'right',size:26,weight:800,track:'0.3em',color:C.white,alpha:1});
  cropMarks('hologram');
  subtitle(g,'hologram',[[['你手机里这颗芯片，']],[['是'],['“画”',1],['出来的。']]]);
  g.restore();
};

// ---------- organic hair: a 2.5D cylinder drawn in pencil ----------
// Axis runs from the far end (top, lying on the paper) to the near end (bottom, lifted toward the camera, cut face showing).
const smooth=(a,b,x)=>{ const u=clamp((x-a)/(b-a)); return u*u*(3-2*u); };
function hairGeom(CP, r0, r1, k0, k1){
  const A=catmull(CP,30); const Lh=polyLen(A);
  const at=s=>{ const q=along(A,clamp(s,0,Lh)), u=clamp(s/Lh), r=lerp(r0,r1,0.4*u+0.6*u*u);
    return {p:q.p, a:q.u, n:[q.u[1],-q.u[0]], r, e:r*lerp(k0,k1,u*u), u}; };
  // point on the surface: v = -1 (left silhouette) .. +1 (right silhouette); ring arcs bulge toward the far end
  const S2=(s,v)=>{ const f=at(s), c=Math.sqrt(Math.max(0,1-v*v));
    return [f.p[0]+f.n[0]*f.r*v-f.a[0]*f.e*c, f.p[1]+f.n[1]*f.r*v-f.a[1]*f.e*c]; };
  const face=(sc=1,n=96)=>{ const f=at(Lh), P=[]; for(let i=0;i<n;i++){ const th=i/n*Math.PI*2;
    P.push([f.p[0]+f.n[0]*f.r*sc*Math.cos(th)+f.a[0]*f.e*sc*Math.sin(th), f.p[1]+f.n[1]*f.r*sc*Math.cos(th)+f.a[1]*f.e*sc*Math.sin(th)]); } return P; };
  return {A, Lh, at, S2, face};
}
// illustrator's tone ramp across the hair, light from the upper left:
// dark rim, broad highlight, half tone, core shadow, reflected light
function hairTone(v){
  const K=[[-1,0.42],[-0.84,0.12],[-0.7,0],[-0.32,0],[0.05,0.3],[0.42,0.62],[0.74,0.97],[0.88,0.9],[1,0.6]];
  for(let i=1;i<K.length;i++) if(v<=K[i][0]){ const [a,ta]=K[i-1],[b,tb]=K[i]; return lerp(ta,tb,smooth(a,b,v)); } return 0.6;
}
function hair3D(G, o={}){
  const {t=0, seed=200}=o; const r=rng(seed), Lh=G.Lh;
  const edge=(v,s0=0,s1=Lh,st=6)=>{ const P=[]; for(let s=s0;s<s1;s+=st) P.push(G.S2(s,v)); P.push(G.S2(s1,v)); return P; };
  const body=[...edge(-1), ...edge(1).reverse()];
  // cast shadow on the paper: drifts away as the hair lifts toward the camera
  const sh=(s,v)=>{ const u=s/Lh, q=G.S2(s,v); return [q[0]+18+92*u*u, q[1]+12+26*u*u]; };
  const shP=[]; for(let s=0;s<=Lh;s+=8) shP.push(sh(s,-1)); for(let s=Lh;s>=0;s-=8) shP.push(sh(s,1));
  hatchPoly(shP,{angle:45,gap:6,alpha:0.34,seed:seed+1,t,w:1.1});
  hatchPoly(shP,{angle:-12,gap:9,alpha:0.16,seed:seed+2,t,w:1});
  erasePoly(body);
  // 1. long strokes along the axis, spaced and weighted by tone; the highlight stays paper
  for(let v=-0.995; v<0.995;){ const tn=hairTone(v); const dv=0.03/(0.16+0.84*tn);
    if(tn>0.11){ let s=-10*r(); while(s<Lh){ const len=120+r()*200, s1=Math.min(Lh,s+len);
        pencil(edge(v+(r()-0.5)*0.008,Math.max(0,s),s1,10),{w:1.05,alpha:(0.22+0.68*tn)*(0.62+0.38*s/Lh),seed:seed+((v*1000)|0)+((s|0)%997),t,amp:0.7});
        s=s1+4+r()*22; } }
    v+=dv*(0.8+0.4*r()); }
  // 2. cross-contour arcs over the turning half, 3. short diagonals deepening the core shadow
  for(let s=4; s<Lh; ){ const f=G.at(s), v0=0.22+0.24*r(); const P=[]; for(let k=0;k<=16;k++) P.push(G.S2(s,lerp(v0,0.985,k/16)));
    pencil(P,{w:1,alpha:0.22+0.34*f.u,seed:seed+500+(s|0),t,amp:0.4});
    s+=lerp(6,9,f.u)*(0.85+0.3*r()); }
  for(let s=-60; s<Lh; ){ const f=G.at(Math.max(0,s)), vA=0.36+0.08*r(), vB=0.93, ds=0.62*(vB-vA)*f.r; const Q=[];
    for(let k=0;k<=10;k++){ const ss=s+ds*k/10; if(ss>=0&&ss<=Lh) Q.push(G.S2(ss,lerp(vA,vB,k/10))); }
    if(Q.length>3) pencil(Q,{w:1,alpha:0.4+0.3*f.u,seed:seed+900+(s|0),t,amp:0.3});
    s+=lerp(4,5.5,f.u)*(0.85+0.3*r()); }
  // 4. cuticle: overlapping plates; free edges jagged, partial, tilted, with a thin shadow under each
  for(let s=14+r()*10; s<Lh-24; ){ const f=G.at(s);
    const va=r()<0.6?-1:-1+r()*0.9, vb=r()<0.7?1:1-r()*0.6, tilt=(r()-0.5)*14;
    const jv=[...Array(3)].map(()=>[r()*2-1,(r()-0.5)*18]);
    const E=[],E2=[],E3=[], al=[];
    for(let k=0;k<=46;k++){ const v=lerp(va,vb,k/46)*0.997; let j=(vnoise(k*0.55,s*0.05,seed)-0.5)*6+tilt*v;
      for(const [p,d] of jv) if(v>p) j+=d;
      E.push(G.S2(s+j,v)); E2.push(G.S2(s+j+2.6,v)); E3.push(G.S2(s+j+5.4,v)); }
    const lit=lerp(0.32,0.9,smooth(-0.6,0.6,(va+vb)/2));
    const cut=Math.max(0,Math.round((0.0-va)/(vb-va)*46));
    pencil(E,{w:1.4,alpha:lit*(0.7+0.3*f.u),seed:seed+1300+(s|0),t,amp:0.35});
    if(cut<46){ pencil(E2.slice(cut),{w:1.1,alpha:0.38,seed:seed+1700+(s|0),t,amp:0.3}); pencil(E3.slice(Math.min(45,cut+8)),{w:1,alpha:0.2,seed:seed+2100+(s|0),t,amp:0.3}); }
    s+=(20+30*f.u)*(0.7+0.6*r()); }
  // 5. silhouettes: thin on the lit side, heavy and doubled in shadow
  pencil(edge(-1),{w:1.8,alpha:0.8,seed:seed+40,t,amp:0.6});
  pencil(edge(1),{w:3,seed:seed+41,t,amp:0.6}); pencil(edge(0.97),{w:1.2,alpha:0.5,seed:seed+42,t,amp:0.5});
  // 6. cut face: cuticle ring, fibrous cortex, dark medulla
  const F=G.face(); erasePoly(F);
  hatchPoly(F,{angle:62,gap:10,alpha:0.28,seed:seed+50,t,w:1});
  const f=G.at(Lh);
  for(const [sc,al] of [[0.8,0.32],[0.62,0.26],[0.44,0.22]]){ const P=G.face(sc,64).map(([x,y],i)=>{ const w=1+(vnoise(i*0.4,sc*9,seed)-0.5)*0.14; return [f.p[0]+(x-f.p[0])*w, f.p[1]+(y-f.p[1])*w]; });
    pencil(P,{w:1,alpha:al,closed:true,seed:seed+60+sc*100,t,amp:0.6}); }
  for(let i=0;i<72;i++){ const th=i/72*Math.PI*2+r()*0.03, a=[f.n[0]*Math.cos(th)*f.r+f.a[0]*Math.sin(th)*f.e, f.n[1]*Math.cos(th)*f.r+f.a[1]*Math.sin(th)*f.e];
    pencil([[f.p[0]+a[0]*0.9,f.p[1]+a[1]*0.9],[f.p[0]+a[0]*0.99,f.p[1]+a[1]*0.99]],{w:1,alpha:0.55,seed:seed+80+i,t,amp:0.2}); }
  const med=G.face(0.2,40).map(([x,y],i)=>{ const w=1+(vnoise(i*0.6,3,seed+5)-0.5)*0.5; return [f.p[0]+8+(x-f.p[0])*w, f.p[1]-2+(y-f.p[1])*w]; });
  toneHatch(med,0.85,{angle:30,seed:seed+90,t,w:1}); pencil(med,{w:1.4,alpha:0.7,closed:true,seed:seed+91,t,amp:0.3});
  pencil(F,{w:2.8,closed:true,seed:seed+95,t,amp:0.5});
  return {body, face:F, shadow:shP};
}
// x where a polyline crosses the horizontal line y=Y (first crossing)
function crossX(P, Y){ for(let i=1;i<P.length;i++){ const a=P[i-1], b=P[i]; if((a[1]-Y)*(b[1]-Y)<=0 && a[1]!==b[1]) return a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]); } return null; }
// clear a box behind a label: erase graphite on paper, solid fill on blueprint / hologram
function knock(stage, text, x, y, o={}){
  const {size=24, weight=700, track='0.2em', align='left', family='Geist', pad=8}=o;
  const w=textWidth(text,size,weight,track,family), x0=align==='right'?x-w:align==='center'?x-w/2:x;
  const R=rectPts(x0-pad, y-size*0.95-pad*0.5, w+pad*2, size*1.2+pad);
  if(stage==='paper') erasePoly(R); else { ctx.save(); ctx.fillStyle=stage==='blueprint'?C.blue:C.black; ctx.beginPath(); pathOf(R)(ctx); ctx.fill(); ctx.restore(); }
}

// ===========================================================================
// 02 — SCALE. Magnify one chip line 3 000 times and it is exactly as wide as a hair.
// ===========================================================================
const SCALE_STEPS=[1,2,3,4];          // beats where x10, x100, x1 000, x3 000 land (x3 000 on "几千倍")
SCENES.scale = (g, t=1.25, lt=null)=>{
  const G=hairGeom([[-46,-90],[10,300],[98,700],[194,1040],[262,1262]], 84, 150, 0.1, 0.42);
  const DY=1004;                                             // both dimension lines sit on this row
  const sil=v=>[...Array(400)].map((_,i)=>G.S2(G.Lh*i/399,v));
  const xl=crossX(sil(-1),DY), xr=crossX(sil(1),DY), D=xr-xl;
  const CC=[706,846], CR=238, SP=[604,1250];                 // call-out circle, the speck
  const pxPerUm=2*G.at(G.Lh).r/70;                           // cut face = 70 µm
  const hairLbl=['头发 · 70 µm',(xl+xr)/2,DY-18,{align:'center',size:22,weight:800,family:'NotoSC',track:'0.06em'}];
  // magnification in four steps, one per beat: x1 > x10 > x100 > x1 000 > x3 000; the call-out grows out of the speck
  const kf=lt==null?4:steps(lt,SCALE_STEPS,20), f=kf/4, NUM=['×1','×10','×100','×1 000','×3 000'][Math.min(4,Math.round(kf))];
  const cc=[lerp(SP[0],CC[0],f),lerp(SP[1],CC[1],f)], cr=lerp(13,CR,f), full=f>0.995, late=lt==null?1:on(lt,SCALE_STEPS[3]+0.5,20);

  g.save(); paperBg(g); inkBegin();
  // giant 2D figure, under the 3D hair
  pencilType(NUM,958,500,250,{family:'Geist',weight:800,align:'right',t,seed:31,gap:6,letter:'-6px'});
  hair3D(G,{t,seed:200});
  // speck: a 24 nm line at the hair's scale is ~0.1 px
  pencil(circlePts(SP[0],SP[1],13,36),{w:1.6,closed:true,seed:401,t,amp:0.3});
  // onion skin of the call-out opening, spring-spaced
  if(lt==null) for(let k=1;k<=4;k++){ const f=spring(k/5,5), c=[lerp(SP[0],CC[0],f),lerp(SP[1],CC[1],f)], rr=lerp(13,CR,f);
    pencil(circlePts(c[0],c[1],rr,90),{w:1.1,closed:true,alpha:0.18+0.08*k,seed:410+k,t,amp:0.4,dash:[10,8]}); }
  if(f>0.03){ for(const [a,b] of tangents(SP,13,cc,cr)) pencil([a,b],{w:1.5,seed:420+(a[0]|0),t,amp:0.3});
    pencil(circlePts(cc[0],cc[1],cr+9,160),{w:2.6,closed:true,seed:430,t,amp:0.5}); }
  // hair dimension, on the shared row
  if(late>0.5){ knock('paper',...hairLbl);
  dim('paper',[xl,DY],[xr,DY],0,'',{}); }
  diamond('paper',SP[0],SP[1]-32,8);
  cropMarks('paper');
  inkEnd(g);
  g.save(); g.fillStyle=C.graphite; g.beginPath(); g.arc(SP[0],SP[1],1.4,0,7); g.fill(); g.restore();

  // ---- inside the circle: blueprint, 3D, at ×3 000
  let lineLbl=null;
  if(f>0.03){
  g.save(); g.beginPath(); g.arc(cc[0],cc[1],cr,0,7); g.clip(); bpBg(g); g.translate(cc[0],cc[1]); g.scale(cr/CR,cr/CR); g.translate(-CC[0],-CC[1]);
  const yaw=-24, sc=D/(24*Math.cos(rad(yaw)));
  const cam=camera({yaw,pitch:30,scale:sc,cx:CC[0]-10,cy:630});
  const faces=[...box(-100,-70,-18,100,70,0,'ild')];
  for(let i=-3;i<=3;i++) faces.push(...box(i*24-6,-70,0,i*24+6,70,24,'m1'));
  const P=bpSolid(g,cam,faces,{w:2.2,hatch:false});
  for(const F of P){
    if(F.side===2) cleanHatch(g,F.sp,{angle:F.tag==='m1'?45:-45,gap:F.tag==='m1'?12:18,alpha:0.7});   // cut faces: section lines
    else if(F.side!==1 && F.lit<0.6) cleanHatch(g,F.sp,{angle:edgeAngle(F)+90,gap:4.5,alpha:0.5});      // flanks in shade
    wire(g,F.sp,{w:2.2,closed:true}); }
  bpSolid(g,cam,cylZ(24,-40,24,44,5,40,'via'),{w:1.8});
  const ex=i=>cam.P([i*24-6,-70,12])[0];
  const i0=[-3,-2,-1,0,1,2].find(i=>ex(i)>CC[0]-CR+30)??0;
  lineLbl=['导线间距 · 24 nm',(ex(i0)+ex(i0+1))/2,DY-18,{align:'center',size:22,weight:800,family:'NotoSC',track:'0.06em',color:C.white}];
  if(full){ knock('blueprint',...lineLbl);
  dim('blueprint',[ex(i0),DY],[ex(i0+1),DY],0,'',{}); }
  label(g,'M1',ex(i0)+18,cam.P([i0*24,-70,24])[1]-14,{color:C.white,size:18,weight:800,track:'0.1em'});
  { const vb=cam.P([19,-40,30]); const vl=['VIA',vb[0]-16,vb[1]+100,{color:C.white,size:18,weight:800,track:'0.1em',align:'right'}];
    knock('blueprint',...vl.slice(0,3),{...vl[3],pad:5}); label(g,...vl); }
  g.restore();
  wire(g,circlePts(cc[0],cc[1],cr,160),{closed:true,w:3,color:C.white}); }

  // ---- type
  label(g,typed('70 µm ÷ 24 nm ≈ 2 917',lt,SCALE_STEPS[3]+0.5),958,560,{align:'right',size:22,weight:700,track:'0.12em'});
  if(late>0.5) label(g,...hairLbl.slice(0,3),hairLbl[3]);
  if(full && lineLbl) label(g,...lineLbl.slice(0,3),lineLbl[3]);
  label(g,'芯片导线',SP[0]+28,SP[1]-2,{size:20,weight:800,family:'NotoSC',track:'0.06em'});
  label(g,'同比例下只有 '+(0.024*pxPerUm).toFixed(1)+' px',SP[0]+28,SP[1]+26,{size:18,weight:600,family:'NotoSC',track:'0.04em',alpha:0.7});
  if(full) label(g,typed('放大 3 000 倍',lt,SCALE_STEPS[3]+0.25),958,CC[1]+CR+52,{size:20,weight:800,family:'NotoSC',track:'0.06em',align:'right'});
  corners(g,'paper','FIG. 02 — SCALE','BEAT 010 / 220');
  subtitle(g,'paper',[[['画上去的线，比头发丝细'],['几千倍',1],['。']]]);
  g.restore();
  return {D, xl, xr, pxPerUm};
};

// pencil solid with per-material tone, drawn back to front; each face's outline goes down with the face
function paperSolid2(cam, faces, o={}){
  const {seed=1, t=0, w=2.2, mats={}}=o;
  const P=prep(cam,faces).filter(f=>f.front).sort(byDepth);
  for(const F of P){ const m=mats[F.tag]||{}; erasePoly(F.sp);
    toneHatch(F.sp, clamp((1-F.lit)*(m.k??0.9)+(m.b??0)), {angle:edgeAngle(F)+(m.rot||0), seed:seed+F.i*5, t, w:m.hw||1.1, color:m.color||C.graphite});
    pencilPoly(F.sp,{w:m.w||w, seed:seed*3+F.i, t, over:m.over??5, color:m.line||C.graphite}); }
  return P;
}
function ghostSolid(cam, faces, o={}){
  const P=prep(cam,faces).filter(f=>f.front && !(o.skip||[]).includes(f.side));
  for(const F of P) pencilPoly(F.sp,{w:o.w||1.2, alpha:o.alpha||0.3, dash:o.dash||[9,7], seed:(o.seed||5)+F.i, t:o.t||0, over:2, color:o.color||C.graphite});
}
function arrowHead(stage, tip, dir, o={}){ const s=o.size||16, a=Math.atan2(dir[1],dir[0]);
  const P=[[tip[0]-Math.cos(a-0.42)*s, tip[1]-Math.sin(a-0.42)*s], tip, [tip[0]-Math.cos(a+0.42)*s, tip[1]-Math.sin(a+0.42)*s]];
  L(stage,P,{w:o.w||2.4,color:o.color,seed:o.seed||990,t:o.t||0,amp:0.3}); }


// prism: a counter-clockwise polygon in the (y,z) plane, extruded along x; one outline, no construction seams
function prismX(poly, x0, x1, tag){
  const F=[], n=poly.length;
  for(let i=0;i<n;i++){ const a=poly[i], b=poly[(i+1)%n];
    F.push({pts:[[x0,a[0],a[1]],[x0,b[0],b[1]],[x1,b[0],b[1]],[x1,a[0],a[1]]], tag, side:'w'+i}); }
  F.push({pts:poly.map(([y,z])=>[x1,y,z]), tag, side:'x1'});
  F.push({pts:poly.slice().reverse().map(([y,z])=>[x0,y,z]), tag, side:'x0'});
  return F;
}
const ySeg=(a,b,x)=>a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]));

// ===========================================================================
// 03 — SWITCH. One transistor in three dimensions: the device (3D, exploded, moving),
// its symbol (2D, a switch), its signal (1D, 0/1 over time). One vertical axis runs through all three.
// ===========================================================================
// beats (local): build, labels, 2D/1D, then one bit per beat from bit0; signal rows multiply; the G box seeds the next scene
const SW={sub:0, fin:1, sd:2, gate:3, tags:[4,4.5,5,5.5,6], twoD:6, oneD:6.5, bit0:8, rowsA:[12,13,14], rowsB:[17,18,19,20], design:28};
const SW_BITS=(()=>{ const r=rng(303), b=[0,1,0,1,1,0,0,1]; while(b.length<48) b.push(r()<0.5?1:0); return b; })();
const SW_NB=31-SW.bit0, SW_ROWS=[1,2,3,4,8,16,32,64];
const SW_ROWBITS=[...Array(64)].map((_,k)=>{ const r=rng(900+k*7); return [...Array(48)].map(()=>r()<0.5?1:0); });
const part=(P,pr)=>pr>=1?P:pr<=0.001?null:subPath(P,0,polyLen(P)*pr,3);
SCENES.switch = (g, t=1.25, lt0=null)=>{
  const still=lt0==null, lt=still?(SW.bit0+3.6)*SPB:lt0;
  const TX0=200, TX1=930, cw=(TX1-TX0)/8, AX=TX0+3.5*cw;
  const LIFT=106, S=2.04, yaw=still?-50:-56+12*clamp(lt/16);
  const cam=camera({yaw, pitch:26, scale:S, cx:AX, cy:672}), P=cam.P;
  const bb=[...Array(SW_NB)].map((_,i)=>SW.bit0+i), pos=steps(lt,bb,26);
  let st=0; bb.forEach((b,i)=>{ st+=(SW_BITS[i]-(i?SW_BITS[i-1]:0))*on(lt,b,26); });
  const cur=Math.max(0,Math.ceil(pos-0.5)-1), isOn=pos>0.5&&SW_BITS[cur]===1;
  const nR=SW_ROWS[[...SW.rowsA,...SW.rowsB].filter(b=>on(lt,b,30)>0.5).length];
  const kSub=on(lt,SW.sub,16), kFin=on(lt,SW.fin,16), kSD=on(lt,SW.sd,16), kGate=on(lt,SW.gate,14);
  const dzG=lerp(LIFT,LIFT*0.4,st)+(1-kGate)*300;
  const gate=dz=>prismX([[-46,dz],[-14,dz],[-14,58+dz],[14,58+dz],[14,dz],[46,dz],[46,76+dz],[-46,76+dz]],-16,16,'gate');
  const up=(F,dz)=>F.map(f=>({...f,pts:f.pts.map(p=>[p[0],p[1],p[2]+dz])}));
  const sub=up(box(-120,-70,-30,120,70,0,'sub'),(1-kSub)*-120);
  const fin=box(-62,-8,0,62,8,Math.max(0.5,58*kFin),'fin');
  const sd=up([...box(-120,-30,0,-62,30,64,'sd'), ...box(62,-30,0,120,30,64,'sd')],(1-kSD)*160);
  const mats={sub:{k:0.75,b:0}, fin:{k:0.75,b:0,rot:90}, sd:{k:0.75,b:0.08,rot:90}, gate:{k:0.75,b:0.15,rot:-30,w:2.8}};
  const Q=[]; const tag=(text,p,q,b,o={})=>{ const s=typed(text,lt,b); if(!s) return; leader('paper',p,q,{seed:o.seed||950}); Q.push([s,q[0]+(o.align==='right'?-10:10),q[1]+7,o]); };
  const TS={size:20,weight:800,family:'NotoSC',track:'0.06em'};

  g.save(); paperBg(g); inkBegin();
  // ---- 3D
  if(kSub>0.001) paperSolid2(cam,sub,{seed:610,t,mats});
  if(kGate>0.5) for(const [y0,y1] of [[-46,-14],[14,46]]) hatchPoly([[-16,y0,0],[16,y0,0],[16,y1,0],[-16,y1,0]].map(P),{angle:-20,gap:4,w:1,alpha:0.5,seed:615+y0,t});
  if(kFin>0.001||kSD>0.001) paperSolid2(cam,[...(kFin>0.001?fin:[]),...(kSD>0.001?sd:[])],{seed:620,t,mats});
  if(isOn){
    for(const face of [[[-16,-8,58],[16,-8,58],[16,8,58],[-16,8,58]], [[-16,-8,0],[16,-8,0],[16,-8,58],[-16,-8,58]]]){ const ch=face.map(P);
      erasePoly(ch); hatchPoly(ch,{angle:12,gap:3,color:C.blue,w:1.1,alpha:0.9,seed:630+(ch[0][1]|0),t}); pencilPoly(ch,{w:1.8,color:C.blue,seed:631,t,over:3}); }
    const fp=[[-54,0,63],[54,0,63]].map(P), d=[fp[1][0]-fp[0][0],fp[1][1]-fp[0][1]];
    pencil(fp,{w:2.6,color:C.blue,seed:632,t,amp:0.3}); arrowHead('paper',fp[1],d,{color:C.blue,seed:633,t});
    for(let k=0;k<3;k++){ const u=((t*1.6+k/3)%1)*0.85; arrowHead('paper',[fp[0][0]+d[0]*u,fp[0][1]+d[1]*u],d,{color:C.blue,size:11,w:2,seed:634+k,t}); }
  }
  if(kGate>0.5) ghostSolid(cam,gate(0),{alpha:0.6,w:1.4,dash:[12,7],seed:600,t,skip:['w3']});
  if(kGate>0.001){ if(kGate>0.98) for(const [x,y] of [[-16,-46],[16,-46],[16,46]]) pencil([P([x,y,76]),P([x,y,dzG])],{w:1,alpha:0.5,seed:645+x+y,t,amp:0.1,dash:[3,5]});
    paperSolid2(cam,gate(dzG),{seed:640,t,mats}); }
  const r0=P([16,46,76]), r1=P([16,46,76+LIFT]), RX=r0[0]+46, kRail=on(lt,SW.tags[2],18);
  if(kRail>0.5){
    pencil([[RX,r0[1]],[RX,r1[1]]],{w:1.2,alpha:0.7,seed:650,t,amp:0.2,dash:[6,6]});
    for(let k=0;k<=12;k++){ const y=lerp(r0[1],r1[1],spring(k/12,5)); pencil([[RX-(k%4?6:11),y],[RX+(k%4?6:11),y]],{w:1.3,color:C.blue,seed:660+k,t,amp:0.2}); }
    diamond('paper',RX,r0[1],9); diamond('paper',RX,r1[1],9);
    const rn=P([16,46,76+dzG]); pencil([[RX-16,rn[1]],[RX+16,rn[1]]],{w:3,seed:657,t,amp:0.1});
    for(const [p,sd] of [[r0,655],[r1,656]]) pencil([[p[0]+8,p[1]],[RX-14,p[1]]],{w:1,alpha:0.45,seed:sd,t,amp:0.2,dash:[3,6]});
  }
  { const p=P([-8,-46,dzG+66]); tag('栅极 G',p,[312,p[1]-34],SW.tags[2],{align:'right'}); }
  { const p=P([-100,-30,30]); tag('源极 S',p,[272,p[1]+34],SW.tags[0],{align:'right'}); }
  { const p=P([40,0,58]); tag('鳍 FIN',p,[RX+24,P([40,0,58])[1]-34],SW.tags[3]); }
  { const p=P([120,0,32]); tag('漏极 D',p,[p[0]+104,p[1]-28],SW.tags[1]); }
  const pc=P([0,-8,29]), cq=[pc[0]-80,pc[1]+196];
  if(isOn||still) tag('沟道',pc,cq,SW.tags[4],{align:'right',color:C.blue});

  // ---- the axis
  const b0=P([-120,-70,-30]), b1=P([120,-70,-30]), SY=1040, k2=on(lt,SW.twoD,14), k1=on(lt,SW.oneD,14);
  if(k2>0.001) pencil(part([[AX,ySeg(b0,b1,AX)+12],[AX,SY-158]],k2),{w:1.1,color:C.blue,alpha:0.6,seed:690,t,amp:0.1,dash:[22,6,3,6]});

  // ---- 2D switch
  const sx0=190, sx1=890, hx=340, kx=700, La=kx-hx, OPEN=rad(-18), tipAt=a=>[hx+Math.cos(a)*La, SY+Math.sin(a)*La];
  const ang=lerp(OPEN,0,clamp(st)), tipN=tipAt(ang);
  if(k2>0.001){
    for(const [x,sd] of [[sx0,700],[sx1,701]]) pencil(circlePts(x,SY,11*k2,30),{w:2.2,closed:true,seed:sd,t,amp:0.2});
    const w1=part([[sx0+11,SY],[hx-6,SY]],k2), w2=part([[sx1-11,SY],[kx+5,SY]],k2);
    if(w1) pencil(w1,{w:2.4,seed:702,t,amp:0.3}); if(w2) pencil(w2,{w:2.4,seed:703,t,amp:0.3});
    if(still){ pencil([[hx,SY],tipAt(OPEN)],{w:1.6,alpha:0.45,seed:705,t,amp:0.3,dash:[10,7]});
      for(let k=1;k<=2;k++) pencil([[hx,SY],tipAt(OPEN*(1-spring(k/3,5)))],{w:1.2,alpha:0.16+0.08*k,seed:706+k,t,amp:0.3,dash:[10,7]}); }
    if(k2>0.6){ pencil([[hx,SY],tipN],{w:4.2,color:st>0.5?C.blue:C.graphite,seed:709,t,amp:0.3});
      pencil(circlePts(hx,SY,6,16),{w:2.2,closed:true,seed:710,t}); pencil(circlePts(kx,SY,5,16),{w:2,closed:true,seed:704,t});
      const AR=La+26, A1=rad(-2.5);
      pencil(arcPts(hx,SY,AR,OPEN,A1,40),{w:1.3,color:C.blue,seed:711,t,amp:0.2});
      for(let k=0;k<=8;k++){ const a=lerp(OPEN,A1,spring(k/8,5)), c=Math.cos(a), s=Math.sin(a);
        pencil([[hx+c*(AR-6),SY+s*(AR-6)],[hx+c*(AR+6),SY+s*(AR+6)]],{w:1.2,color:C.blue,seed:712+k,t,amp:0.1}); }
      const kD=on(lt,SW.design,20);
      if(kD>0.5){ hatchPoly(rectPts(AX-18,SY-150,36,28),{angle:45,gap:3,color:C.blue,w:1.2,alpha:0.9,seed:727,t}); }
      pencil(rectPts(AX-18,SY-150,36,28),{w:kD>0.5?3:2,closed:true,seed:726,t,amp:0.3,color:kD>0.5?C.blue:C.graphite});
      pencil([[AX,SY-122],[AX,SY+Math.tan(ang)*(AX-hx)-8]],{w:1.6,seed:725,t,amp:0.2,dash:[12,6]}); }
  }

  // ---- 1D signal: the pen sits on the axis, the past scrolls left, the future waits dashed on the right
  const TH=1248, TL=1306, x0c=TX0-20, x1c=TX1+10, xb=u=>AX+(u-pos)*cw;
  if(k1>0.001){
    if(k2>0.5) pencil(part([[AX,SY+8],[AX,TH-78]],k1),{w:1.1,color:C.blue,alpha:0.6,seed:691,t,amp:0.1,dash:[22,6,3,6]});
    const ax=part([[x0c,TL+24],[x1c,TL+24]],k1); if(ax) pencil(ax,{w:1.4,seed:730,t,amp:0.2});
    const sh=(pos*cw)%(cw/4);
    for(let k=-1;k<=33;k++){ const x=TX0+k*cw/4-sh; if(x<x0c||x>x0c+(x1c-x0c)*k1) continue; const big=((k+Math.floor(pos*4))%4+4)%4===0;
      pencil([[x,TL+24],[x,TL+(big?38:30)]],{w:1.1,alpha:0.8,seed:731+((k+400)%97),t,amp:0.1}); }
    const rows=nR, YT=1192, YB=1340, rH=(YB-YT)/rows, lw=rows===1?2.8:rows<=4?2.2:rows<=8?1.6:rows<=16?1.2:rows<=32?1:0.8;
    for(let r=0;r<rows;r++){ const B=r===0?SW_BITS:SW_ROWBITS[r], hi=rows===1?TH:YT+r*rH+0.18*rH, lo=rows===1?TL:YT+r*rH+0.82*rH;
      const past=[], fut=[]; const u0=Math.max(0,Math.floor(pos-4)-1);
      for(let u=u0;u<pos+5;u++){ const y=B[u%48]?hi:lo, xa=xb(u), xc=xb(u+1);
        const seg=[[xa,y],[xc,y]], nxt=B[(u+1)%48]?hi:lo;
        (u+1<=pos?past:fut).push(seg, [[xc,y],[xc,nxt]]);
        if(rows===1 && B[u%48] && u+1<=pos && xc>x0c && xa<AX) hatchPoly(rectPts(Math.max(xa,x0c),TH,Math.min(xc,AX)-Math.max(xa,x0c),TL-TH),{angle:45,gap:u===cur?4:7,color:C.blue,w:1,alpha:0.55,seed:760+u,t}); }
      const clipX=(segs,a,b)=>segs.map(s=>s.map(([x,y])=>[clamp(x,a,b),y])).filter(s=>Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1])>0.5);
      for(const s of clipX(past,x0c,AX)) pencil(s,{w:lw,seed:770+r*13+((s[0][0]|0)%31),t,amp:rows>8?0.15:0.3});
      if(rows===1) for(const s of clipX(fut,AX,x1c)) pencil(s,{w:1.4,alpha:0.4*k1,seed:780+((s[0][0]|0)%31),t,amp:0.2,dash:[6,6]});
      // the bit being written: from its cell start to the pen
      const uc=Math.floor(pos), yC=B[uc%48]?hi:lo; if(pos-uc>0.02 && pos>0) pencil([[xb(uc),yC],[AX,yC]],{w:lw,seed:779+r,t,amp:0.2});
    }
    diamond('paper',AX,TH-66,9);
    pencil([[AX,TH-8],[AX,TL+44]],{w:1.6,color:C.blue,seed:771,t,amp:0.2});
  }

  // ---- callouts
  if(on(lt,0,20)>0.5) balloon('paper',150,282,1); if(k2>0.5) balloon('paper',150,SY-150,2); if(k1>0.5) balloon('paper',150,TH-92,3);
  const tipO=tipAt(OPEN), offLbl=['关 = 0',tipO[0]-20,tipO[1]-16,{size:24,weight:800,family:'NotoSC',track:'0.06em',align:'right'}];
  for(const [txt,x,y,o] of Q) knock('paper',txt,x,y,{...TS,...o,pad:6});
  if(k2>0.6) knock('paper',...offLbl.slice(0,3),{...offLbl[3],pad:6});
  cropMarks('paper');
  inkEnd(g);

  // ---- type
  for(const [txt,x,y,o] of Q) label(g,txt,x,y,{...TS,...o});
  if(isOn||still) label(g,typed('电子从 S 流向 D',lt,SW.tags[4]),cq[0]-10,cq[1]+33,{size:16,weight:700,family:'NotoSC',track:'0.06em',align:'right',color:C.blue,alpha:0.8});
  if(kRail>0.5) label(g,'LIFT · 18 F',RX+20,(r0[1]+r1[1])/2+6,{size:16,weight:700,track:'0.12em',alpha:0.7});
  label(g,typed('3D · 实物',lt,0),176,290,{size:22,weight:800,family:'NotoSC',track:'0.08em'});
  label(g,typed('FINFET · 爆炸图',lt,0.5),176,318,{size:16,weight:700,family:'NotoSC',alpha:0.6,track:'0.12em'});
  label(g,typed('2D · 符号',lt,SW.twoD),176,SY-142,{size:22,weight:800,family:'NotoSC',track:'0.08em'});
  label(g,typed('开关 · 电路符号',lt,SW.twoD+0.25),176,SY-114,{size:16,weight:700,family:'NotoSC',alpha:0.6,track:'0.12em'});
  label(g,typed('1D · 信号',lt,SW.oneD),176,TH-84,{size:22,weight:800,family:'NotoSC',track:'0.08em'});
  const rowTxt=nR===1?'栅极电压 · 随时间':nR<=4?nR+' 个开关 · 连在一起':'× 几百亿个开关';
  label(g,typed(rowTxt,lt,nR===1?SW.oneD+0.25:0),176,TH-56,{size:16,weight:700,family:'NotoSC',alpha:nR>4?1:0.6,track:'0.12em',color:nR>4?C.blue:C.graphite});
  if(nR===1) label(g,typed('每格 ≈ 0.3 ns · 3 GHz',lt,SW.bit0),960,TH-84,{size:16,weight:700,family:'NotoSC',alpha:0.6,track:'0.08em',align:'right'});
  if(k2>0.6){ label(g,...offLbl.slice(0,3),{...offLbl[3],alpha:st<0.5&&pos>0.5?0.95:0.35});
    label(g,'开 = 1',kx-10,SY+46,{size:24,weight:800,family:'NotoSC',track:'0.06em',color:C.blue,align:'right',alpha:st>0.5?1:0.35});
    label(g,'S',sx0,SY+48,{size:20,weight:800,align:'center',track:'0em'}); label(g,'D',sx1,SY+48,{size:20,weight:800,align:'center',track:'0em'});
    label(g,'G',AX,SY-129,{size:18,weight:800,align:'center',track:'0em',color:on(lt,SW.design,20)>0.5?C.white:C.graphite}); }
  if(k1>0.5 && nR===1){ const u0=Math.max(0,Math.floor(pos-4));
    for(let u=u0;u<pos+5;u++){ const x=xb(u+0.5); if(x<TX0||x>TX1) continue; const b=SW_BITS[u%48], past=u+1<=pos;
      label(g,String(b),x,TH-16,{size:28,weight:800,align:'center',track:'0em',color:b?C.blue:C.graphite,alpha:u===cur&&pos>0.5?1:past?0.6:0.22}); } }
  if(k1>0.5) label(g,'t',TX1+22,TL+30,{size:20,weight:700,track:'0em'});
  corners(g,'paper','FIG. 03 — SWITCH','BEAT 034 / 236');
  subtitle(g,'paper',[[['开代表 '],['1',1],['，关代表 '],['0',1],['。']]]);
  g.restore();
  return {AX};
};

// ===========================================================================
// 04 — STACK. A chip's wiring is a building: one floor plan per metal layer, vias for columns.
// Left, a 2D building elevation whose floor levels run into the 3D exploded stack M1–M5;
// below, the M1 floor plan made into a quartz mask, with more masks fanned behind it.
// ===========================================================================
// beats (local): layers land one per beat, the building rises floor by floor, then the mask is drawn and the set fans out
const ST={layer:[1,2,3,4,5], tagWire:6, ground:10, floors:[10.5,11,11.5,12,12.5], roof:13, tagVia:13.5, scale:14,
  mask:16, bevel:16.5, frame:17, marks:17.5, code:18, tagQ:18.5, rows0:21, rowStep:0.5, tagOpen:21, tagShut:23, deck:[29.5,30,30.5], many:31};
SCENES.stack = (g, t=1.25, lt=null)=>{
  const yaw=lt==null?-38:-44+10*clamp(lt/18);
  const S=1.9, cam=camera({yaw, pitch:28, scale:S, cx:600, cy:744}), P=cam.P, DZ=44, z0=k=>k*DZ;
  const LY=[{p:20,w:8,h:8,d:'x',lw:1.4},{p:20,w:8,h:8,d:'y',lw:1.4},{p:30,w:12,h:10,d:'x',lw:1.7},{p:40,w:16,h:12,d:'y',lw:2},{p:60,w:26,h:14,d:'x',lw:2.4}];
  const snap=v=>Math.round(v/10)*10, r=rng(404);
  const segs=LY.map((L,k)=>{ const n=Math.floor(200/L.p), out=[];
    for(let i=0;i<n;i++){ const c=(i-(n-1)/2)*L.p; let a=-100+(r()<0.35?snap(10+r()*50):0);
      while(a<90){ const a1=Math.min(100,a+snap(40+r()*(k<2?90:150))); if(a1-a>=30) out.push({c,a0:a,a1}); a=a1+snap(10+r()*(k<2?30:20)); } }
    return out; });
  const kL=LY.map((_,k)=>on(lt,ST.layer[k],14)), dzL=k=>(1-kL[k])*240;
  const wireBox=(k,s)=>{ const L=LY[k], z=z0(k)+dzL(k); return L.d==='x'? box(s.a0,s.c-L.w/2,z,s.a1,s.c+L.w/2,z+L.h,'m'+k) : box(s.c-L.w/2,s.a0,z,s.c+L.w/2,s.a1,z+L.h,'m'+k); };
  const vias=[]; for(let k=0;k<4;k++){ const A=LY[k], B=LY[k+1], v=Math.min(A.w,B.w)*0.8, cand=[];
    for(const s of segs[k]) for(const q of segs[k+1]){ const [x,y]=A.d==='x'?[q.c,s.c]:[s.c,q.c], aA=A.d==='x'?x:y, aB=B.d==='x'?x:y;
      if(aA>s.a0+A.w && aA<s.a1-A.w && aB>q.a0+B.w && aB<q.a1-B.w) cand.push([x,y]); }
    const rr=rng(500+k); for(const [x,y] of cand.filter(()=>rr()<(k<2?0.2:0.34)).slice(0,7)) vias.push({k,x,y,v}); }
  const viaBox=V=>{ const d=dzL(V.k+1); return box(V.x-V.v/2,V.y-V.v/2,z0(V.k)+LY[V.k].h+d,V.x+V.v/2,V.y+V.v/2,z0(V.k+1)+d,'via'); };
  const lv=k=>P([-100,-100,z0(k)]), FH=DZ*Math.cos(rad(28))*S;
  const Q=[]; const tag=(text,p,q,b,o={})=>{ const s=typed(text,lt,b); if(!s) return; leader('blueprint',p,q); Q.push([s,q[0]+(o.align==='right'?-10:10),q[1]+7,o]); };
  const TS={size:20,weight:800,family:'NotoSC',track:'0.06em',color:C.white};

  g.save(); bpBg(g);
  // ---- 3D floors, bottom to top
  for(let k=0;k<5;k++){ if(kL[k]<0.001) continue;
    wire(g,[[-100,-100],[100,-100],[100,100],[-100,100]].map(([x,y])=>P([x,y,z0(k)+dzL(k)])),{w:1.3,closed:true,dash:[8,6],alpha:0.5});
    bpSolid(g,cam,segs[k].flatMap(s=>wireBox(k,s)),{w:LY[k].lw});
    if(k<4 && kL[k+1]>0.001) bpSolid(g,cam,vias.filter(V=>V.k===k).flatMap(viaBox),{w:1.4});
  }
  // ---- 2D building, floor levels shared with the stack
  const BX0=128, BX1=212, yG=lv(0)[1], yR=lv(4)[1]-FH, kG=on(lt,ST.ground,16), kRoof=on(lt,ST.roof,16);
  const nF=ST.floors.filter(b=>on(lt,b,20)>0.5).length, yTop=nF===0?yG:nF<5?lv(nF)[1]:kRoof>0.5?yR-14:lv(4)[1];
  if(kG>0.5){
    wire(g,[[BX0-14,yG],[BX1+14,yG]],{w:2.6});
    for(let x=BX0-12;x<BX1+12;x+=9) wire(g,[[x,yG+2],[x-7,yG+11]],{w:1,alpha:0.6});
    if(nF>0){ wire(g,[[BX0,yG],[BX0,yTop]],{w:2.4}); wire(g,[[BX1,yG],[BX1,yTop]],{w:2.4}); }
    for(let k=0;k<nF;k++){ const y0=lv(k)[1], y1=k<4?lv(k+1)[1]:yR, my=(y0+y1)/2;
      if(k<4||kRoof>0.5){ g.save(); g.fillStyle=C.white; g.fillRect(BX0-4,y1-3,BX1-BX0+8,6); g.restore(); }
      wire(g,rectPts(170,my-14,30,26),{w:1.4,closed:true}); wire(g,[[185,my-14],[185,my+12]],{w:1,alpha:0.7});
      label(g,(k+1)+'F',138,my+6,{size:16,weight:800,track:'0.04em',color:C.white});
      const p=lv(k), y=p[1], kd=on(lt,ST.floors[k],14), xe=lerp(BX1+6,p[0]-8,kd);
      wire(g,[[BX1+6,y],[xe,y]],{w:1.2,dash:[6,5],alpha:0.75});
      if(kd>0.9){ wire(g,[[288,y-12],[304,y-12],[296,y]],{w:1.4,closed:true}); label(g,'M'+(k+1),226,y-8,{size:18,weight:800,track:'0.04em',color:C.white}); } }
    if(kRoof>0.5) wire(g,[[BX0-3,yR-14],[BX1+3,yR-14]],{w:2});
  }
  // ---- tags on the 3D
  if(kL[4]>0.99){ const s=segs[4].filter(s=>s.c===60).sort((a,b)=>b.a1-a.a1)[0]||segs[4][0], x=(s.a0+s.a1)/2, p=P([x,s.c,z0(4)+LY[4].h]);
    tag('金属线 · 铜',p,[740,p[1]-70],ST.tagWire); }
  { const V=vias.filter(V=>V.k===3).map(V=>({V,p:P([V.x,V.y-V.v/2,(z0(3)+LY[3].h+z0(4))/2])})).sort((a,b)=>b.p[0]-a.p[0])[0];
    if(V && kL[4]>0.99) tag('通孔 · 像柱子',V.p,[V.p[0]+110,V.p[1]+40],ST.tagVia); }

  // ---- 2D mask
  const RS=360, R0=[600-RS/2, 1160-RS/2], PA=[R0[0]+52,R0[1]+52], PS=256/200;
  const plan=(x,y)=>[PA[0]+(x+100)*PS, PA[1]+(100-y)*PS];
  const kM=on(lt,ST.mask,10), kDeck=ST.deck.map(b=>on(lt,b,18));
  for(let k=3;k>=1;k--){ if(kDeck[k-1]<0.001) continue; const f=spring(k/4,5)*56*kDeck[k-1], q=rectPts(R0[0]+f,R0[1]-f,RS,RS);
    g.save(); g.fillStyle=C.blue; g.beginPath(); pathOf(q)(g); g.fill(); g.restore(); wire(g,q,{w:2,closed:true,color:C.cyan,alpha:0.62-0.14*k}); }
  const R=rectPts(R0[0],R0[1],RS,RS);
  if(kM>0.001){
    if(kM>0.99){ g.save(); g.fillStyle=C.blue; g.beginPath(); pathOf(R)(g); g.fill(); g.restore(); }
    const rows=[...new Set(segs[0].map(s=>s.c))].sort((a,b)=>b-a);
    rows.forEach((c,i)=>{ if(on(lt,ST.rows0+i*ST.rowStep,24)<0.5) return;
      for(const s of segs[0].filter(s=>s.c===c)){ const a=plan(s.a0,s.c+LY[0].w/2), b=plan(s.a1,s.c-LY[0].w/2); g.save(); g.fillStyle=C.white; g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]); g.restore(); } });
    wire(g,part([...R,R[0]],kM),{w:3,color:C.cyan});
    if(on(lt,ST.bevel,16)>0.5) wire(g,rectPts(R0[0]+7,R0[1]+7,RS-14,RS-14),{w:1.2,closed:true,color:C.cyan,alpha:0.45});
    if(on(lt,ST.frame,16)>0.5) wire(g,rectPts(R0[0]+34,R0[1]+34,RS-68,RS-68),{w:1.6,closed:true,dash:[10,6],alpha:0.75});
    if(on(lt,ST.marks,16)>0.5) for(const x of [R0[0]+17,R0[0]+RS-17]){ const y=R0[1]+RS/2; wire(g,rectPts(x-9,y-9,18,18),{w:1.2,closed:true,alpha:0.8}); wire(g,[[x-6,y],[x+6,y]],{w:1.6}); wire(g,[[x,y-6],[x,y+6]],{w:1.6}); }
    if(on(lt,ST.code,16)>0.5){ const rb=rng(77); let x=600-92; g.save(); g.fillStyle=C.white; while(x<600+92){ const w=1+Math.floor(rb()*3.2); if(rb()<0.62) g.fillRect(x,R0[1]+RS-28,w,15); x+=w+1+Math.floor(rb()*2.4); } g.restore(); }
    for(const [a,b] of [[P([-100,-100,0]),plan(-100,-100)],[P([100,100,0]),plan(100,100)]]){ const l=part([a,b],kM); if(l) wire(g,l,{w:1.2,color:C.cyan,dash:[3,6],alpha:0.85}); }
  }
  { const s=segs[0].filter(s=>s.c===10)[0]||segs[0][0], p=plan((s.a0+s.a1)/2,s.c); if(on(lt,ST.rows0+4*ST.rowStep,24)>0.5) tag('透光',p,[330,1172],ST.tagOpen,{align:'right'}); }
  if(kM>0.99){ tag('挡光 · 铬',plan(-60,-80),[330,1262],ST.tagShut,{align:'right'}); tag('石英板',[R0[0],R0[1]+90],[330,R0[1]+90],ST.tagQ,{align:'right'}); }
  balloon('blueprint',150,282,1); if(kM>0.001) balloon('blueprint',150,R0[1]+10,2);
  for(const [txt,x,y,o] of Q) knock('blueprint',txt,x,y,{...TS,...o,pad:6});
  cropMarks('blueprint');

  // ---- type
  for(const [txt,x,y,o] of Q) label(g,txt,x,y,{...TS,...o});
  label(g,typed('3D · 互连层',lt,0.5),176,290,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.white});
  label(g,typed('M1–M5 · 爆炸图',lt,1),176,318,{size:16,weight:700,family:'NotoSC',alpha:0.7,track:'0.12em',color:C.white});
  if(kM>0.001){ label(g,typed('2D · 掩膜',lt,ST.mask),176,R0[1]+18,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.white});
    label(g,typed('M1 这一层的图纸',lt,ST.mask+0.5),176,R0[1]+46,{size:16,weight:700,family:'NotoSC',alpha:0.7,track:'0.08em',color:C.white}); }
  if(kG>0.5){ label(g,typed('楼高 ≈ 15 m',lt,ST.scale),BX0,yG+44,{size:16,weight:700,family:'NotoSC',track:'0.06em',color:C.white,alpha:0.85});
    label(g,typed('M1–M5 不到 1 µm',lt,ST.scale+0.5),BX0,yG+70,{size:16,weight:700,family:'NotoSC',track:'0.06em',color:C.cyan}); }
  label(g,typed('× 几十张',lt,ST.many),R0[0]+RS+18,R0[1]-34,{size:20,weight:800,family:'NotoSC',track:'0.06em',color:C.cyan});
  if(on(lt,ST.code,16)>0.5) label(g,'M1',R0[0]+40,R0[1]+24,{size:13,weight:800,track:'0.16em',color:C.white,alpha:0.8});
  corners(g,'blueprint','FIG. 04 — STACK','BEAT 054 / 236');
  subtitle(g,'blueprint',[[['就像一栋楼每一层的'],['平面图',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 02b — LIGHT. "用的笔，是光": the pencil and its line, redrawn in light.
// ===========================================================================
SCENES.flash = (g, t=1.25, lt=null)=>{
  const CP=[[236,472],[298,590],[262,728],[196,884],[214,1050],[330,1200],[520,1306],[740,1338],[960,1338]];
  const path=catmull(CP,16), Lt=polyLen(path), s=Lt*(lt==null?1:on(lt,1,10)), tip=along(path,s).p;
  g.save(); holoBg(g);
  extrudeText(g,'光',600,1040,560,[600,1500],lt==null?28:Math.round(28*on(lt,1.5,12)),{lit:0.86});
  if(s>1) light(g,subPath(path,0,s),{w:6});
  for(let k=0;k<=44;k++){ const sk=Lt*spring(k/44,5.2)/spring(1,5.2); if(sk>s) break; const a=along(path,sk), n=[-a.u[1],a.u[0]], l=k%4===0?14:8;
    wire(g,[[a.p[0]-n[0]*l,a.p[1]-n[1]*l],[a.p[0]+n[0]*l,a.p[1]+n[1]*l]],{w:1.6,color:C.white}); }
  pencilWire('hologram',tip,-57,262);
  balloon('hologram',150,282,3); label(g,typed('LIGHT',lt,0.5),176,290,{color:C.cyan,size:22,weight:800});
  label(g,typed('THE PEN IS LIGHT',lt,0.75),176,318,{color:C.cyan,size:16,weight:700,alpha:0.7,track:'0.16em'});
  cropMarks('hologram');
  corners(g,'hologram','FIG. 02 — LIGHT','BEAT 014 / 236');
  subtitle(g,'hologram',[[['用的笔，是'],['光',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 05 — WAFER. Disorder to order: sand grains, a turning silicon lattice, nine nines, a pulled ingot, slices, one wafer.
// ===========================================================================
const WF={sand:3, gather:6.5, lattice:7, digits0:11.5, ingot:17.5, cuts:[20,21,22,23], thick:21.5, flip:25, grid:25.75, tagDie:26.5};
// one blueprint cylinder along x: filled facets, continuous hatching on the shaded side, silhouette and the near cap
function bpCylX(g, cam, x0, x1, r, o={}){
  const F=cylX(x0,x1,r,o.n||64,'cyl'), P=prep(cam,F).filter(f=>f.front).sort(byDepth);
  for(const f of P){ g.save(); g.fillStyle=C.blue; g.beginPath(); pathOf(f.sp)(g); g.fill(); g.restore();
    if(f.side==='s' && f.lit<0.42) cleanHatch(g,f.sp,{angle:o.hatch??80,gap:f.lit<0.2?4:7,alpha:0.5}); }
  for(const [a,b] of silhouette(cam,F)) wire(g,[a,b],{w:o.w||2.6});
  const cap=P.find(f=>f.side==='cap1'||f.side==='cap0'); if(cap) wire(g,cap.sp,{w:o.w||2.6,closed:true});
  return cap;
}
SCENES.wafer = (g, t=1.25, lt=null)=>{
  const Q=[]; const tag=(text,p,q,b,o={})=>{ const s=typed(text,lt,b); if(!s) return; leader('blueprint',p,q); Q.push([s,q[0]+(o.align==='right'?-10:10),q[1]+7,o]); };
  const TS={size:20,weight:800,family:'NotoSC',track:'0.06em',color:C.white};
  g.save(); bpBg(g);
  // ---- 1. sand: irregular grains, sprinkled in eighth notes; then they fall into the lattice circle
  const LC=[770,450], LR=135, kG=on(lt,WF.gather,10), rs=rng(55);
  for(let i=0;i<150;i++){ const x=150+rs()*380, y=385+rs()*185, s=3+rs()*6, a=rs()*6.28, b=WF.sand+Math.floor(rs()*6)*0.5;
    if(on(lt,b,30)<0.5) continue; const fx=lerp(x,LC[0]+(rs()-0.5)*40,kG), fy=lerp(y,LC[1]+(rs()-0.5)*40,kG), sc=s*(1-kG);
    if(sc<0.3) continue; const pts=[...Array(5)].map((_,k)=>{ const aa=a+k*1.257, rr=sc*(0.7+0.5*hash(i,k,3)); return [fx+Math.cos(aa)*rr, fy+Math.sin(aa)*rr]; });
    wire(g,pts,{w:1.3,closed:true,alpha:0.9}); }
  // lattice: diamond cubic unit cell, turning
  const kL=on(lt,WF.lattice,14);
  if(kL>0.001){
    const yawL=(lt==null?30:30+lt*14), lc=camera({yaw:yawL,pitch:24,scale:150*0.95*kL,cx:LC[0],cy:LC[1]});
    const c=p=>lc.P([p[0]-0.5,p[1]-0.5,p[2]-0.5]);
    g.save(); g.fillStyle=C.blue; g.beginPath(); g.arc(LC[0],LC[1],LR,0,7); g.fill(); g.clip();
    cleanHatch(g,circlePts(LC[0],LC[1],LR,90),{angle:45,gap:14,alpha:0.18});
    const V=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]], E=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    for(const [a,b] of E) wire(g,[c(V[a]),c(V[b])],{w:1.2,dash:[6,5],alpha:0.6});
    const atoms=[...V, [0.5,0.5,0],[0.5,0,0.5],[0,0.5,0.5],[1,0.5,0.5],[0.5,1,0.5],[0.5,0.5,1]];
    const inner=[[0.25,0.25,0.25],[0.75,0.75,0.25],[0.75,0.25,0.75],[0.25,0.75,0.75]];
    const bonds=[]; for(const p of inner) for(const q of atoms) if(Math.abs(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])-Math.sqrt(3)/4)<1e-6) bonds.push([p,q]);
    for(const [p,q] of bonds) wire(g,[c(p),c(q)],{w:2.2,color:C.cyan});
    const balls=[...atoms.map(p=>[p,0]),...inner.map(p=>[p,1])].map(([p,k])=>({p:c(p),k})).sort((a,b)=>b.p[2]-a.p[2]);
    for(const B of balls){ const rr=(B.k?11:9)*kL; g.save(); g.fillStyle=B.k?C.white:C.blue; g.beginPath(); g.arc(B.p[0],B.p[1],rr,0,7); g.fill(); g.restore(); wire(g,circlePts(B.p[0],B.p[1],rr,24),{w:1.8,closed:true}); }
    g.restore(); wire(g,circlePts(LC[0],LC[1],LR,160),{w:3,closed:true});
    tag('硅 Si · 金刚石结构',[LC[0]-LR*0.6,LC[1]-LR*0.8],[700,300],WF.lattice+0.5,{align:'right'});
  }
  if(on(lt,WF.sand,30)>0.5 && kG<0.5) tag('沙子 · SiO₂',[300,392],[300,352],WF.sand+0.5);
  // ---- purity: nine nines, each digit lands as it is said
  const PUR='99.9999999%', DT=[0,0.4,0.8,1.2,1.6,2.0,2.4,2.8,3.2,3.6,4.0].map(d=>WF.digits0+d);
  const nD=lt==null?PUR.length:DT.filter(b=>on(lt,b,30)>0.5).length, PY=712;
  if(nD>0){ g.save(); g.font='900 120px Geist'; g.letterSpacing='-4px'; g.textAlign='left'; const wFull=g.measureText(PUR).width, x0=540-wFull/2;
    g.fillStyle=C.white; g.fillText(PUR.slice(0,nD),x0,PY);
    g.lineWidth=1.6; g.strokeStyle=C.white; g.globalAlpha=0.35; g.strokeText(PUR,x0,PY); g.restore(); }
  // ---- 2. ingot, pulled from its seed; slices come off the near end one per beat
  const CY=860, cam=camera({yaw:-22,pitch:16,scale:2.0,cx:520,cy:CY}), Rr=46, XS=-160, XE=140, TK=7, off=k=>[30+16*k,96+66*k];
  const kI=on(lt,WF.ingot,8), nCut=WF.cuts.filter(b=>on(lt,b,24)>0.02).length;
  if(kI<0.001 && lt!=null && lt>12*SPB){ const F=cylX(XS,XE,Rr,72,'c'); for(const [a,b] of silhouette(cam,F)) wire(g,[a,b],{w:1.3,dash:[8,6],alpha:0.6});
    const cp=prep(cam,F).find(f=>f.side==='cap1'); wire(g,cp.sp,{w:1.3,closed:true,dash:[8,6],alpha:0.6}); }
  if(kI>0.001){
    const x1=lerp(XS+10,XE,kI)-nCut*(TK+2);
    bpCylX(g,cam,XS-40,XS+2,10,{n:32,w:2});
    bpCylX(g,cam,XS,x1,Rr,{n:72});
    if(kI>0.98){ const a=cam.P([XS,0,Rr+18]), b=cam.P([XE,0,Rr+18]); dim('blueprint',a,b,0,'',{}); }
    // slices
    WF.cuts.forEach((b,k)=>{ const kc=on(lt,b,24); if(kc<0.02) return; if(k===3 && on(lt,WF.flip,14)>0.02) return;
      const xa=XE-(k+1)*(TK+2)+2, o=off(k);
      const cs=camera({yaw:-22,pitch:16,scale:2.0,cx:520+o[0]*kc,cy:CY+o[1]*kc});
      bpCylX(g,cs,xa,xa+TK,Rr,{n:72,w:2.2}); });
    { const p=cam.P([XS+60,0,-Rr]); tag('单晶硅棒',p,[p[0]+30,p[1]+64],WF.ingot+0.5); }
    if(nCut>0 && on(lt,WF.thick,20)>0.5){ const kc=on(lt,WF.cuts[0],24), xa=XE-(TK+2)+2, o=off(0), cs=camera({yaw:-22,pitch:16,scale:2.0,cx:520+o[0]*kc,cy:CY+o[1]*kc});
      tag('不到 1 mm · 0.775 mm',cs.P([xa+TK/2,0,Rr]),[946,770],WF.thick,{align:'right'}); }
  }
  // ---- 3. the last slice turns to face us and grows into the wafer
  const kF=on(lt,WF.flip,14), WC=[480,1178], WR=140;
  if(kF>0.001){
    const xa=XE-4*(TK+2)+2, o=off(3), cs=camera({yaw:-22,pitch:16,scale:2.0,cx:520+o[0],cy:CY+o[1]}), cap=prep(cs,cylX(xa,xa+TK,Rr,72,'c')).find(f=>f.side==='cap1');
    const bb=bboxOf(cap.sp), c0=[bb.x+bb.w/2,bb.y+bb.h/2];
    const ell=(f)=>{ const cx=lerp(c0[0],WC[0],f), cy=lerp(c0[1],WC[1],f), rx=lerp(bb.w/2,WR,f), ry=lerp(bb.h/2,WR,f); return [...Array(120)].map((_,i)=>[cx+Math.cos(i/120*6.283)*rx, cy+Math.sin(i/120*6.283)*ry]); };
    for(const d of [0.36,0.18]) if(kF-d>0.02 && kF<0.995) wire(g,ell(Math.max(0,kF-d)),{w:1.3,closed:true,dash:[8,6],alpha:0.55});
    const E=ell(kF); g.save(); g.fillStyle=C.blue; g.beginPath(); pathOf(E)(g); g.fill(); g.restore();
    if(kF>0.98){ const kg=on(lt,WF.grid,12), dS=24, n=Math.floor(WR*2/dS);
      g.save(); g.beginPath(); pathOf(E)(g); g.clip();
      for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++){ const x=WC[0]+i*dS-dS/2, y=WC[1]+j*dS-dS/2;
        if([[x,y],[x+dS,y],[x,y+dS],[x+dS,y+dS]].every(([a,b])=>Math.hypot(a-WC[0],b-WC[1])<WR-6) && (j+n)/(2*n)<=kg+0.02) wire(g,rectPts(x+2,y+2,dS-4,dS-4),{w:1.1,closed:true,alpha:0.85}); }
      g.restore(); }
    wire(g,E,{w:3,closed:true});
    if(kF>0.98){ wire(g,circlePts(WC[0],WC[1]+WR,7,20).filter(([x,y])=>y<=WC[1]+WR),{w:2.6}); 
      dim('blueprint',[WC[0]-WR,WC[1]+WR+18],[WC[0]+WR,WC[1]+WR+18],0,'',{});
      Q.push([typed('晶圆 · 300 mm',lt,WF.flip+0.5),WC[0]+WR+28,WC[1]+WR+25,{}]);
      const d=[WC[0]+2*24,WC[1]+12]; tag('每格 = 一颗芯片',d,[WC[0]+WR+28,WC[1]+56],WF.tagDie); }
  }
  balloon('blueprint',150,282,1); if(kI>0.001) balloon('blueprint',150,760,2); if(kF>0.001) balloon('blueprint',150,1050,3);
  for(const [txt,x,y,o] of Q) knock('blueprint',txt,x,y,{...TS,...o,pad:6});
  if(kI>0.001) knock('blueprint','3D · 拉成圆柱',176,768,{size:22,weight:800,family:'NotoSC',track:'0.08em',pad:8});
  cropMarks('blueprint');
  for(const [txt,x,y,o] of Q) label(g,txt,x,y,{...TS,...o});
  label(g,typed('原料 · 沙子 → 硅',lt,0.5),176,290,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.white});
  label(g,typed('无序 → 有序',lt,1),176,318,{size:16,weight:700,family:'NotoSC',alpha:0.7,track:'0.12em',color:C.white});
  if(nD>0) label(g,typed('纯度 · 9 个 9',lt,WF.digits0-2),903,PY-104,{size:16,weight:700,family:'NotoSC',alpha:0.9,track:'0.12em',color:C.cyan,align:'right'});
  if(kI>0.001){ label(g,typed('3D · 拉成圆柱',lt,WF.ingot),176,768,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.white}); }
  if(kF>0.001){ label(g,typed('2D · 晶圆',lt,WF.flip),176,1058,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.white});
    label(g,typed('芯片画在这上面',lt,WF.flip+0.5),176,1086,{size:16,weight:700,family:'NotoSC',alpha:0.7,track:'0.08em',color:C.white}); }
  corners(g,'blueprint','FIG. 05 — WAFER','BEAT 096 / 236');
  subtitle(g,'blueprint',[[['这就是'],['晶圆',1],['。']]]);
  g.restore();
};

// ===========================================================================
// 06 — EXPOSE. Light through the mask, shrunk 4:1 onto the wafer; five process steps; then the loop speeds up to 60+ layers.
// ===========================================================================
const EX=(()=>{ const L=[35,41,43,43.5,44,44.5]; for(let b=45;b<47;b+=0.25) L.push(b); const n=60-L.length; for(let k=0;k<n;k++) L.push(47+k/n*0.9);
  return {src:0.5, mask:1, lens:[1.5,1.75,2,2.25], wafer:2.5, panels:3,
    steps:[[4,0],[11,1],[21.5,2],[27,3],[30,4],[35,-1],[38,0],[38.75,1],[39.5,3],[40.25,4],[41,-1]],
    beam:11.5, ratio:16, print:20, layers:L, done:48, k1000:48.5, months:49.5}; })();
const EX_STEPS=['涂胶','曝光','显影','刻蚀','填充'];
function holoText(g, text, x, y, size, o={}){
  const font=`${o.weight||900} ${size}px ${o.family||'Geist'}`;
  scanMask(g, mg=>{ mg.font=font; mg.textAlign=o.align||'left'; mg.letterSpacing=o.track||'0px'; mg.fillStyle='#000'; mg.fillText(text,x,y); mg.letterSpacing='0px'; }, o.lit??0.9, {y0:y-size, y1:y+size*0.3});
  g.save(); g.font=font; g.textAlign=o.align||'left'; g.letterSpacing=o.track||'0px'; g.lineJoin='round'; g.strokeStyle=C.cyan; g.lineWidth=2.4; g.strokeText(text,x,y); g.strokeStyle=C.white; g.lineWidth=0.8; g.strokeText(text,x,y); g.letterSpacing='0px'; g.restore();
}
SCENES.expose = (g, t=1.25, lt=null)=>{
  const Q=[]; const tag=(text,p,q,b,o={})=>{ const s=typed(text,lt,b); if(!s) return; leader('hologram',p,q); Q.push([s,q[0]+(o.align==='right'?-10:10),q[1]+7,o]); };
  const TS={size:20,weight:800,family:'NotoSC',track:'0.06em',color:C.cyan};
  // which step is active: the latest listed step that has landed; the layer count
  const lb=lt==null?40:lt/SPB;
  let act=-2; for(const [b,i] of EX.steps) if(lb>=b-0.1) act=i;
  const nLay=lt==null?60:EX.layers.filter(b=>lb>=b-0.1).length;
  if(nLay>2 && lb<EX.done) act=Math.floor((lb-43)*8)%5;            // the fast loop: steps flicker through
  const beamOn=(act===1)||(nLay>2&&lb<EX.done&&act<=1)||(lt==null);
  g.save(); holoBg(g);
  // ---- 1. optical column
  const kS=on(lt,EX.src,16), kM=on(lt,EX.mask,16), kW=on(lt,EX.wafer,16);
  const fpos=k=>[448+((k%14+14)%14<7?(k%7+7)%7:6-(k%7+7)%7)*31, 752+(Math.floor(((k%14)+14)%14/7)*2-1)*7];
  const kk=Math.floor(lb), uF=lt==null?1:springS(lt-kk*SPB+0.05,30), fp0=fpos(kk-1), fp1=fpos(kk), FC=lb>=EX.beam?[lerp(fp0[0],fp1[0],uF),lerp(fp0[1],fp1[1],uF)]:[540,750];
  const M0=[[372,428],[708,428],[742,458],[338,458]], FW=[[FC[0]-40,FC[1]-6],[FC[0]+40,FC[1]-6],[FC[0]+46,FC[1]+6],[FC[0]-46,FC[1]+6]];
  if(kS>0.5){ light(g,circlePts(540,326,14,40),{w:3,closed:true}); scanFill(g,circlePts(540,326,12,30),1);
    if(beamOn){ const cone=[[530,340],[550,340],[708,428],[372,428]]; scanFill(g,cone,y=>0.25+0.3*(y-340)/90); }
    tag('光源 · 极紫外',[555,322],[640,296],EX.src+0.25); }
  if(beamOn && kW>0.5){ const B=[[338,458],[742,458],[FC[0]+46,FC[1]-6],[FC[0]-46,FC[1]-6]]; scanFill(g,B,y=>0.3+0.55*(y-458)/286);
    light(g,[[338,458],[FC[0]-46,FC[1]-6]],{w:2}); light(g,[[742,458],[FC[0]+46,FC[1]-6]],{w:2}); }
  if(kM>0.5){ g.save(); g.fillStyle=C.black; g.beginPath(); pathOf(M0)(g); g.fill(); g.restore();
    for(let i=0;i<9;i++){ const x=388+i*38; scanFill(g,[[x,432],[x+16,432],[x+19,454],[x+3,454]],0.95); }
    light(g,M0,{w:2.6,closed:true}); light(g,[[338,458],[338,466],[742,466],[742,458]],{w:1.6});
    tag('掩膜',[338,450],[250,450],EX.mask+0.25,{align:'right'}); }
  const LZ=[[520,206],[574,172],[628,140],[682,110]];
  LZ.forEach(([y,rx],i)=>{ if(on(lt,EX.lens[i],18)<0.5) return; const ry=rx*0.16;
    const back=arcPts(540,y,rx,Math.PI,2*Math.PI,60).map(([x,yy])=>[x,y+(yy-y)*ry/rx]), front=arcPts(540,y,rx,0,Math.PI,60).map(([x,yy])=>[x,y+(yy-y)*ry/rx]);
    light(g,back,{w:1.4,alpha:0.7}); light(g,front,{w:3}); });
  if(on(lt,EX.lens[3],18)>0.5){ tag('镜头组',[540+206,520],[850,520],EX.lens[3]+0.25);
    if(on(lt,EX.ratio,20)>0.5){ holoText(g,'4 : 1',946,640,64,{align:'right'}); } }
  if(kW>0.5){ const E=circlePts(540,752,232,120).map(([x,y])=>[x,752+(y-752)*0.2]);
    g.save(); g.fillStyle=C.black; g.beginPath(); pathOf(E)(g); g.fill(); g.restore();
    const coated=lb>=EX.steps[0][0]+1 || lt==null; if(coated) scanFill(g,E,0.22);
    g.save(); g.beginPath(); pathOf(E)(g); g.clip();
    for(let i=-9;i<=9;i++){ wire(g,[[540+i*24-60,700],[540+i*24+60,800]],{w:1,color:C.cyan,alpha:0.35}); }
    for(let j=-2;j<=2;j++) wire(g,[[300,752+j*9],[780,752+j*9]],{w:1,color:C.cyan,alpha:0.35});
    g.restore();
    light(g,E,{w:2.6,closed:true}); light(g,[[308,752],[308,772],[772,772],[772,752]],{w:1.4,alpha:0.8});
    if(lb>=EX.print || lt==null){ scanFill(g,FW,1); light(g,FW,{w:2,closed:true}); }
    tag('晶圆',[772,766],[850,806],EX.wafer+0.25); }
  // ---- 2. five steps, in section
  const PX=[140,304,468,632,796], PW=144, PY0=890, PY1=1060, kP=on(lt,EX.panels,16);
  if(kP>0.5) PX.forEach((x,i)=>{ const A=i===act, Sb=[[x+6,PY1-56],[x+PW-6,PY1-56],[x+PW-6,PY1-8],[x+6,PY1-8]];
    const stripes=[0,1,2,3].map(k=>x+20+k*30);
    scanFill(g,Sb,A?0.35:0.18);
    if(i<=3){ for(let k=0;k<4;k++){ const sx=stripes[k], R=[[sx,PY1-80],[sx+16,PY1-80],[sx+16,PY1-56],[sx,PY1-56]];
        const gapped=i>=2; }
      const Rz=[[x+6,PY1-80],[x+PW-6,PY1-80],[x+PW-6,PY1-56],[x+6,PY1-56]];
      g.save(); g.beginPath(); pathOf(Rz)(g); g.clip(); scanFill(g,Rz,A?0.7:0.4);
      if(i>=1) for(const sx of stripes){ const R=rectPts(sx,PY1-80,16,24); if(i===1){ scanFill(g,R,1); } else { g.fillStyle=C.black; g.fillRect(sx,PY1-81,16,26); } }
      g.restore(); }
    if(i===1) for(const sx of stripes){ light(g,[[sx+8,PY1-150],[sx+8,PY1-88]],{w:A?2:1.2,alpha:A?1:0.5}); }
    if(i>=3) for(const sx of stripes){ g.save(); g.fillStyle=i===4?C.white:C.black; g.fillRect(sx,PY1-56,16,30); g.restore(); if(i===4) light(g,rectPts(sx,PY1-56,16,30),{w:1.2,closed:true}); }
    if(A) light(g,rectPts(x,PY0,PW,PY1-PY0),{w:3,closed:true}); else wire(g,rectPts(x,PY0,PW,PY1-PY0),{w:1.2,closed:true,color:C.cyan,alpha:0.5});
    label(g,EX_STEPS[i],x+PW/2,PY0-14,{size:22,weight:800,family:'NotoSC',track:'0.1em',align:'center',color:A?C.white:C.cyan,alpha:A?1:0.55}); });
  // ---- 3. the stack: each finished layer lands; thick at first, compressed as the count rises
  const SB=1342, SX0=140, SX1=700, hL=clamp(180/Math.max(nLay,6),3,30);
  for(let i=0;i<nLay;i++){ const y1=SB-i*hL, y0=y1-hL+1, r=rng(1200+i);
    scanFill(g,[[SX0,y0],[SX1,y0],[SX1,y1],[SX0,y1]],0.16);
    let x=SX0+r()*20; g.save(); g.fillStyle=i%2?C.cyan:C.white; while(x<SX1){ const w=10+r()*60; g.fillRect(x,y0+hL*0.25,Math.min(w,SX1-x),Math.max(1,hL*0.5)); x+=w+8+r()*30; } g.restore(); }
  if(nLay>0){ light(g,[[SX0,SB],[SX1,SB]],{w:2.4}); const top=SB-nLay*hL; light(g,[[SX0,top],[SX1,top]],{w:2});
    holoText(g,nLay>=60?'60+':String(nLay).padStart(2,'0'),946,1300,120,{align:'right'});
    label(g,'层',946,1338,{size:20,weight:800,family:'NotoSC',align:'right',color:C.cyan,track:'0.1em'}); }
  if(on(lt,EX.k1000,20)>0.5) label(g,typed('上千道工序',lt,EX.k1000),946,1124,{size:20,weight:800,family:'NotoSC',color:C.white,track:'0.08em',align:'right'});
  if(on(lt,EX.months,20)>0.5) label(g,typed('花两三个月',lt,EX.months),946,1154,{size:20,weight:800,family:'NotoSC',color:C.cyan,track:'0.08em',align:'right'});
  balloon('hologram',150,282,1); if(kP>0.5) balloon('hologram',150,PY0-56,2); if(nLay>0) balloon('hologram',150,1110,3);
  for(const [txt,x,y,o] of Q) knock('hologram',txt,x,y,{...TS,...o,pad:6});
  cropMarks('hologram');
  for(const [txt,x,y,o] of Q) label(g,txt,x,y,{...TS,...o});
  label(g,typed('光刻 · 用光来画',lt,0.5),176,290,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.cyan});
  if(kP>0.5) label(g,typed('一层电路的五步',lt,EX.panels),176,PY0-48,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.cyan});
  if(nLay>0) label(g,typed('一层一层叠上去',lt,EX.layers[0]),176,1118,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.cyan});
  corners(g,'hologram','FIG. 06 — EXPOSE','BEAT 120 / 236');
  subtitle(g,'hologram',[[['光穿过掩膜，再经过光学系统'],['缩小四倍',1],['，']]]);
  g.restore();
};

// ===========================================================================
// 07 — SOURCE. Finer lines need finer light: 13.5 nm, made by hitting 50 000 tin droplets a second; and "3 nm" is only a name.
// ===========================================================================
const SO={waves:[1,2,3], big:6.5, mirror:9, rays:10, drops:12, rate:15, film:[16,17,18,19], one:20.5, price:24.5, swap:29, tag3:30.5, real:36.5, strike:40.5, name:41.25};
const F1=[540,985], F2=[540,610];
SCENES.source = (g, t=1.25, lt=null)=>{
  const Q=[]; const tag=(text,p,q,b,o={})=>{ const s=typed(text,lt,b); if(!s) return; leader('hologram',p,q); Q.push([s,q[0]+(o.align==='right'?-10:10),q[1]+7,o]); };
  const TS={size:20,weight:800,family:'NotoSC',track:'0.06em',color:C.cyan};
  const lb=lt==null?44:lt/SPB;
  g.save(); holoBg(g);
  // ---- 1. the wavelength shrinks, one step per beat
  const kw=lt==null?3:steps(lt,SO.waves,18), LAM=[300,116,8.1], nm=['500 nm · 可见光','193 nm · 深紫外','13.5 nm · 极紫外 EUV'];
  if(kw>0.01){ const f=Math.min(2,kw-1), i0=Math.max(0,Math.floor(f)), u=f-i0, lam=kw<1?LAM[0]:Math.exp(lerp(Math.log(LAM[i0]),Math.log(LAM[Math.min(2,i0+1)]),u));
    const P=[], ph=(t*1.5)%1; for(let x=140;x<=940;x+=lam<20?0.7:2) P.push([x,420-Math.sin(((x-140)/lam-ph)*6.283)*38*Math.min(1,kw)]);
    light(g,P,{w:lam<20?1.6:3});
    const k=Math.min(2,Math.round(kw-1)); label(g,nm[Math.max(0,k)],940,360,{size:20,weight:800,family:'NotoSC',align:'right',color:k===2?C.white:C.cyan,track:'0.06em'});
    wire(g,[[140,470],[140+LAM[0],470]],{w:1.4,color:C.cyan,alpha:0.6}); label(g,'波长',140,500,{size:16,weight:700,family:'NotoSC',color:C.cyan,alpha:0.7,track:'0.1em'}); }
  if(on(lt,SO.big,20)>0.5) holoText(g,'13.5 nm',940,560,84,{align:'right'});
  // ---- 2. the source: collector mirror (an ellipse with foci F1, F2), laser from below, droplets from the left
  const c=(F1[1]-F2[1])/2, A=262, B=Math.sqrt(A*A-c*c), CY=(F1[1]+F2[1])/2;
  const ep=ph=>[540+B*Math.cos(ph), CY+A*Math.sin(ph)];
  const kMir=on(lt,SO.mirror,14);
  if(kMir>0.001){
    const arc=[]; for(let d=28;d<=152;d+=2){ if(Math.abs(d-90)<5) { arc.push(null); continue; } arc.push(ep(rad(d))); }
    const segs=[[]]; for(const p of arc){ if(!p){ segs.push([]); continue; } segs[segs.length-1].push(p); }
    for(const s of segs) if(s.length>1){ const sc=s.map(([x,y])=>[lerp(540,x,kMir),lerp(F1[1],y,kMir)]); light(g,sc,{w:5}); }
    const shell=[]; for(let d=28;d<=152;d+=4) shell.push(ep(rad(d))); for(let d=152;d>=28;d-=4){ const p=ep(rad(d)); shell.push([540+(p[0]-540)*1.06,CY+(p[1]-CY)*1.04]); }
    if(kMir>0.98){ scanFill(g,shell,0.35); tag('收集镜',ep(rad(140)),[300,1110],SO.mirror+0.5,{align:'right'}); }
  }
  const kR=on(lt,SO.rays,12);
  if(kR>0.5){
    const rim=[ep(rad(32)),ep(rad(148))]; scanFill(g,[rim[0],F2,rim[1]],y=>0.12+0.4*(1-(y-F2[1])/(rim[0][1]-F2[1])));
    for(let d=36;d<=144;d+=12){ if(Math.abs(d-90)<6) continue; const p=ep(rad(d)); light(g,[F1,p],{w:1.2,alpha:0.7}); light(g,[p,F2],{w:1.6}); }
    light(g,circlePts(F2[0],F2[1],7,24),{w:2.4,closed:true});
    tag('中间焦点',[F2[0]+8,F2[1]],[700,F2[1]-20],SO.rays+0.5); }
  // droplets every 16th note reach F1 and are hit
  const kD=on(lt,SO.drops,16), hitDt=SPB/4, sp=60/hitDt;
  if(kD>0.5){
    wire(g,rectPts(130,F1[1]-14,38,28),{w:2,closed:true,color:C.cyan}); light(g,[[168,F1[1]],[184,F1[1]]],{w:2});
    const ph=((lt-SO.drops*SPB)/hitDt); const fr=ph-Math.floor(ph);
    for(let k=0;k<7;k++){ const x=F1[0]-(k+fr)*60; if(x<190) continue; light(g,circlePts(x,F1[1],5,16),{w:2,closed:true}); scanFill(g,circlePts(x,F1[1],4,12),1); }
    // laser from below, through the mirror's hole
    wire(g,[[540,1150],[540,F1[1]+8]],{w:4,color:C.white}); wire(g,[[534,1150],[534,F1[1]+30]],{w:1,color:C.white,alpha:0.6}); wire(g,[[546,1150],[546,F1[1]+30]],{w:1,color:C.white,alpha:0.6});
    if(fr<0.45){ const R=lerp(8,26,fr/0.45); for(let k=0;k<12;k++){ const a=k/12*6.283+0.2; light(g,[[F1[0]+Math.cos(a)*R*0.45,F1[1]+Math.sin(a)*R*0.45],[F1[0]+Math.cos(a)*R,F1[1]+Math.sin(a)*R]],{w:2}); } }
    g.save(); g.fillStyle=C.white; g.beginPath(); g.arc(F1[0],F1[1],5,0,7); g.fill(); g.restore();
    tag('锡滴',[300,F1[1]-6],[260,F1[1]-70],SO.drops+0.25,{align:'right'});
    tag('激光',[540,1120],[640,1130],SO.drops+0.5);
    if(on(lt,SO.rate,20)>0.5 && lb<SO.one-0.1){ holoText(g,'50 000',150,1290,96,{align:'left'}); label(g,typed('颗锡滴 / 秒',lt,SO.rate),520,1284,{size:24,weight:800,family:'NotoSC',color:C.white,track:'0.08em'}); }
  }
  // film strip: what happens to one droplet
  const FS=[['液滴',0],['预脉冲',1],['饼状',2],['等离子体',3]];
  FS.forEach(([name,k])=>{ if(on(lt,SO.film[k],20)<0.5) return; const x=830, y=630+k*124, w=110, h=86, cx=x+w/2, cy=y+h/2-4;
    wire(g,rectPts(x,y,w,h),{w:1.6,closed:true,color:C.cyan});
    for(const yy of [y+6,y+h-10]) for(let i=0;i<5;i++) wire(g,rectPts(x+8+i*21,yy,8,5),{w:1,closed:true,color:C.cyan,alpha:0.6});
    if(k===0){ light(g,circlePts(cx,cy,9,24),{w:2,closed:true}); }
    if(k===1){ light(g,circlePts(cx,cy,9,24),{w:2,closed:true}); wire(g,[[cx,cy+40],[cx,cy+12]],{w:3,color:C.white}); }
    if(k===2){ const E=circlePts(cx,cy,26,40).map(([a,b])=>[a,cy+(b-cy)*0.22]); light(g,E,{w:2,closed:true}); scanFill(g,E,0.7); }
    if(k===3){ for(let i=0;i<10;i++){ const a=i/10*6.283; light(g,[[cx+Math.cos(a)*8,cy+Math.sin(a)*8],[cx+Math.cos(a)*24,cy+Math.sin(a)*24]],{w:2}); } }
    label(g,name,cx,y+h+22,{size:16,weight:800,family:'NotoSC',align:'center',color:C.white,track:'0.06em'}); });
  // ---- 3. bottom: one company, a price; then the "3 nm" tag that is only a name
  if(lb>=SO.one-0.1 && lb<SO.swap-0.05){
    holoText(g,'1',150,1300,120); label(g,typed('全世界只有',lt,SO.one),240,1250,{size:22,weight:800,family:'NotoSC',color:C.white,track:'0.06em'});
    label(g,typed('一家公司造得出',lt,SO.one+0.5),240,1290,{size:22,weight:800,family:'NotoSC',color:C.cyan,track:'0.06em'});
    if(lb>=SO.price-0.1){ holoText(g,'十几亿元',900,1300,72,{align:'right',family:'NotoSC'}); label(g,'/ 台',946,1298,{size:20,weight:800,family:'NotoSC',align:'right',color:C.cyan}); }
  }
  if(lb>=SO.swap-0.05){
    const LY=1290, k3=on(lt,SO.tag3,18);
    light(g,[[140,LY],[940,LY]],{w:6});
    if(on(lt,SO.real,18)>0.5){ dim('hologram',[420,LY-30],[620,LY-30],0,'',{}); label(g,typed('导线间距 ≈ 24 nm',lt,SO.real),520,LY-56,{size:20,weight:800,family:'NotoSC',align:'center',color:C.white,track:'0.06em'}); }
    if(k3>0.01){ const x=lerp(1000,700,k3), y=1190; wire(g,rectPts(x,y,170,56),{w:2.4,closed:true,color:C.white}); wire(g,[[x+20,y+56],[x+40,LY-4]],{w:2,color:C.white});
      label(g,'3 nm',x+85,y+42,{size:34,weight:900,align:'center',color:C.white,track:'0.02em'});
      if(on(lt,SO.strike,30)>0.5) light(g,[[x-8,y+34],[x+178,y+22]],{w:5});
      if(on(lt,SO.name,20)>0.5) label(g,typed('= 工艺代号',lt,SO.name),x+85,y-16,{size:24,weight:800,family:'NotoSC',align:'center',color:C.cyan,track:'0.06em'}); }
  }
  balloon('hologram',150,282,1); if(kMir>0.001) balloon('hologram',150,640,2);
  for(const [txt,x,y,o] of Q) knock('hologram',txt,x,y,{...TS,...o,pad:6});
  cropMarks('hologram');
  for(const [txt,x,y,o] of Q) label(g,txt,x,y,{...TS,...o});
  label(g,typed('线越细 · 光越细',lt,0.5),176,290,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.cyan});
  if(kMir>0.001) label(g,typed('EUV 光源',lt,SO.mirror),176,648,{size:22,weight:800,family:'NotoSC',track:'0.08em',color:C.cyan});
  corners(g,'hologram','FIG. 07 — SOURCE','BEAT 172 / 236');
  subtitle(g,'hologram',[[['要用激光每秒打中'],['5 万颗锡滴',1],['，']]]);
  g.restore();
};

// ===========================================================================
// 08 — PRINT. Dozens of layers press into one line of light; the line becomes the first frame's path,
// the three inks come back one per word, and the last scan line prints frame 0.
// ===========================================================================
const PR={stack:0, press:3, pressStep:0.14, morph:9, paper:9.66, blue:11.66, light:13.26, words:[18,18.4,18.8,19.2,19.6,20], follow:21.5, next:23.4};
SCENES.print = (g, t=1.25, lt=null)=>{
  const lb=lt==null?24:lt/SPB;
  const e1=x=>770-310*x/W, e2=x=>1250-310*x/W;
  const kP=on(lt,PR.paper,22), kB=on(lt,PR.blue,22);
  const CP=[[236,472],[298,590],[262,728],[196,884],[214,1050],[330,1200],[520,1306],[740,1338],[960,1338]];
  const path=catmull(CP,16), Lt=polyLen(path), kMo=on(lt,PR.morph,14);
  const NL=36, pressed=i=>on(lt,PR.press+i*PR.pressStep,20), allIn=pressed(NL-1)>0.98;
  const line=[...Array(121)].map((_,i)=>{ const u=i/120, a=along(path,u*Lt).p, b=[140+800*u,960]; return [lerp(b[0],a[0],kMo),lerp(b[1],a[1],kMo)]; });
  const nW=PR.words.filter(b=>on(lt,b,30)>0.5).length, W1='几百亿个'.slice(0,Math.min(4,nW)), W2='开关'.slice(0,Math.max(0,nW-4));
  // everything that exists is drawn in whichever ink owns that part of the frame
  const content=stage=>{
    if(!allIn){ for(let i=0;i<NL;i++){ const y0=960+(i-17.5)*13, k=pressed(i), y=lerp(y0,960,k), h=lerp(11,2,k), r=rng(1500+i);
        if(on(lt,PR.stack+i*0.02,30)<0.5) continue;
        scanFill(g,[[140,y-h/2],[940,y-h/2],[940,y+h/2],[140,y+h/2]],0.18+0.5*k);
        let x=140+r()*20; g.save(); g.fillStyle=i%2?C.cyan:C.white; while(x<940){ const w=10+r()*70; g.fillRect(x,y-h*0.25,Math.min(w,940-x),Math.max(1,h*0.5)); x+=w+8+r()*30; } g.restore(); }
      if(lb>PR.press) light(g,[[140,960],[940,960]],{w:3,alpha:0.9}); return; }
    if(stage==='paper') pencil(line,{w:3.8,seed:21,t}); else if(stage==='blueprint') wire(g,line,{w:3.6,cap:'round'}); else light(g,line,{w:5});
    const draw=(txt,x,y,size)=>{ if(!txt) return;
      if(stage==='paper') pencilType(txt,x,y,size,{t,seed:61+y,align:'center'});
      else if(stage==='blueprint'){ g.save(); g.font=`900 ${size}px NotoSC`; g.textAlign='center'; g.lineJoin='round'; g.strokeStyle=C.white; g.lineWidth=2.6; g.strokeText(txt,x,y); g.restore(); }
      else holoText(g,txt,x,y,size,{align:'center',family:'NotoSC'}); };
    draw(W1,540,730,190); draw(W2,540,1190,250);
  };
  const band=(poly,stage,bgf)=>{ g.save(); clipPoly(g,poly); bgf(g); if(stage==='paper') inkBegin(); content(stage);
    if(stage==='paper'){ cropMarks('paper'); inkEnd(g); } else cropMarks(stage);
    corners(g,stage,'FIG. 08 — PRINT','BEAT 208 / 236'); g.restore(); };
  g.save();
  const yP=x=>e1(x)*kP, yB=x=>e1(x)+(e2(x)-e1(x))*kB;
  band([[0,0],[W,0],[W,H],[0,H]],'hologram',holoBg);
  if(kB>0.001) band([[0,e1(0)],[W,e1(W)],[W,yB(W)],[0,yB(0)]],'blueprint',bpBg);
  if(kP>0.001) band([[0,0],[W,0],[W,yP(W)],[0,yP(0)]],'paper',paperBg);
  // the bands' hard edges, and the type that names them
  if(kP>0.001){ const E=[[0,yP(0)],[W,yP(W)]]; if(kP<0.99) light(g,E,{w:3}); label(g,typed('铅笔草图',lt,PR.paper),946,yP(W)-22,{size:22,weight:800,family:'NotoSC',color:C.graphite,track:'0.08em',align:'right'}); }
  if(kB>0.001){ label(g,typed('蓝图',lt,PR.blue),946,yB(W)-22,{size:22,weight:800,family:'NotoSC',color:C.white,track:'0.08em',align:'right'}); }
  if(on(lt,PR.light,22)>0.5) label(g,typed('光',lt,PR.light),946,e2(W)+48,{size:22,weight:800,family:'NotoSC',color:C.cyan,track:'0.08em',align:'right'});
  label(g,typed('关注我',lt,PR.follow),150,1300,{size:20,weight:800,family:'NotoSC',color:C.white,track:'0.1em'});
  label(g,typed('下期 · 光刻机为什么这么难造',lt,PR.next),150,1336,{size:20,weight:800,family:'NotoSC',color:C.cyan,track:'0.06em'});
  subtitle(g,'hologram',[[['是用光一层一层'],['“画”',1],['出来的。']]]);
  g.restore();
};
