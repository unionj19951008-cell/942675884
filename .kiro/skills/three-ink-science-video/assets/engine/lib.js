// ===========================================================================
// rendering library: paper / blueprint / hologram inks, 3D, annotation.
// Pure functions of their inputs. Seeded noise only.
// ===========================================================================
const W = 1080, H = 1920;
const C = { paper:'#EDE6D5', blue:'#1B3ED2', cyan:'#45F0DD', black:'#07080A', graphite:'#16161A', white:'#FFFFFF' };
const SAFE = { x0:120, x1:960, y0:260, y1:1360 };
const SUB_Y = 1478;

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
function mk(w=W,h=H){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

// ---------- math ----------
const rad = d=>d*Math.PI/180;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const nrm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const spring=(u,w=6)=>1-(1+w*u)*Math.exp(-w*u);   // critically damped, normalised time

// ---------- seeded noise ----------
function hash(x,y,s){ let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,982451653);
  h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296; }
function vnoise(x,y,s){ const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
  const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  const a=hash(xi,yi,s), b=hash(xi+1,yi,s), c=hash(xi,yi+1,s), d=hash(xi+1,yi+1,s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function rng(seed){ let a=(seed|0)>>>0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

// ---------- paper ----------
let PAPER, TOOTH;
function buildPaper(){
  const c=mk(), g=c.getContext('2d'); const img=g.createImageData(W,H), d=img.data;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const m=(vnoise(x/300,y/300,1)*0.6+vnoise(x/110,y/110,2)*0.3+vnoise(x/35,y/35,3)*0.1)-0.5;
    const v=m*15+(hash(x,y,4)-0.5)*7+(vnoise(x/3,y/3,5)-0.5)*5; const i=(y*W+x)*4;
    d[i]=237+v; d[i+1]=230+v; d[i+2]=213+v*1.15; d[i+3]=255;
  }
  g.putImageData(img,0,0);
  const r=rng(77); g.lineCap='round';
  for(let k=0;k<2600;k++){ const x=r()*W, y=r()*H, len=6+r()*34, a=r()*Math.PI*2, b=(r()-0.5)*0.9, light=r()<0.3;
    g.strokeStyle= light?`rgba(255,252,240,${0.25+r()*0.25})`:`rgba(110,92,64,${0.04+r()*0.08})`; g.lineWidth=0.5+r()*0.9;
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a+b)*len*0.5,y+Math.sin(a+b)*len*0.5,x+Math.cos(a)*len,y+Math.sin(a)*len); g.stroke(); }
  for(let k=0;k<70;k++){ const x=r()*W, y=r()*H, len=5+r()*14, a=r()*Math.PI*2;
    g.strokeStyle=`rgba(70,60,48,${0.18+r()*0.25})`; g.lineWidth=0.8+r()*0.6; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len); g.stroke(); }
  for(let k=0;k<500;k++){ g.fillStyle=`rgba(80,66,50,${0.08+r()*0.3})`; g.beginPath(); g.arc(r()*W,r()*H,0.4+r()*1.3,0,7); g.fill(); }
  drawGrid(g,'27,62,210',0.13,0.26);
  PAPER=c;
  const t=mk(), tg=t.getContext('2d'); const ti=tg.createImageData(W,H), td=ti.data;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const n=vnoise(x/1.8,y/1.8,9)*0.55+hash(x,y,10)*0.45;
    const i=(y*W+x)*4; td[i+3]=clamp((n-0.52)/0.3)*235; }
  tg.putImageData(ti,0,0); TOOTH=t;
}
function drawGrid(g, rgb, a1, a2){
  g.save(); g.lineWidth=1;
  for(let x=0;x<=W;x+=60){ g.strokeStyle=`rgba(${rgb},${((x-540)/60)%5===0?a2:a1})`; g.beginPath(); g.moveTo(x+0.5,0); g.lineTo(x+0.5,H); g.stroke(); }
  for(let y=0;y<=H;y+=60){ g.strokeStyle=`rgba(${rgb},${((y-960)/60)%5===0?a2:a1})`; g.beginPath(); g.moveTo(0,y+0.5); g.lineTo(W,y+0.5); g.stroke(); }
  g.restore();
}
function paperBg(g){ g.drawImage(PAPER,0,0); }
function bpBg(g){ g.fillStyle=C.blue; g.fillRect(0,0,W,H); drawGrid(g,'255,255,255',0.13,0.26); }
function holoBg(g){ g.fillStyle=C.black; g.fillRect(0,0,W,H); drawGrid(g,'69,240,221',0.13,0.26); }

// ---------- 2D helpers ----------
function pathOf(pts, closed=true){ return g=>{ g.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); if(closed) g.closePath(); }; }
function clipPoly(g, pts){ g.beginPath(); pathOf(pts)(g); g.clip(); }
function circlePts(cx,cy,r,n=120,a0=0){ const p=[]; for(let i=0;i<n;i++){ const a=a0+i/n*Math.PI*2; p.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } return p; }
function arcPts(cx,cy,r,a0,a1,n=60){ const p=[]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; p.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } return p; }
function rectPts(x,y,w,h){ return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]; }
function bboxOf(pts){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const [x,y] of pts){ x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y);} return {x:x0,y:y0,w:x1-x0,h:y1-y0}; }
function catmull(P, seg=16){ const out=[]; for(let i=0;i<P.length-1;i++){ const p0=P[Math.max(0,i-1)], p1=P[i], p2=P[i+1], p3=P[Math.min(P.length-1,i+2)];
  for(let k=0;k<seg;k++){ const t=k/seg, t2=t*t, t3=t2*t;
    out.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
              0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]); } }
  out.push(P[P.length-1]); return out; }
function polyLen(P){ let s=0; for(let i=1;i<P.length;i++) s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return s; }
// point + unit tangent at arc length s
function along(P, s){ let acc=0; for(let i=1;i<P.length;i++){ const dx=P[i][0]-P[i-1][0], dy=P[i][1]-P[i-1][1], l=Math.hypot(dx,dy);
  if(acc+l>=s||i===P.length-1){ const f=l?clamp((s-acc)/l):0; return {p:[P[i-1][0]+dx*f,P[i-1][1]+dy*f], u:[dx/(l||1),dy/(l||1)]}; } acc+=l; } }
function subPath(P, s0, s1, step=4){ const out=[]; for(let s=s0; s<s1; s+=step) out.push(along(P,s).p); out.push(along(P,s1).p); return out; }

// ---------- PAPER ink: pencil ----------
const INK=mk(), ig=INK.getContext('2d');
function inkBegin(){ ig.setTransform(1,0,0,1,0,0); ig.globalCompositeOperation='source-over'; ig.globalAlpha=1; ig.clearRect(0,0,W,H); }
function inkEnd(g){ ig.globalCompositeOperation='destination-out'; ig.drawImage(TOOTH,0,0); ig.globalCompositeOperation='source-over';
  g.save(); g.globalCompositeOperation='multiply'; g.drawImage(INK,0,0); g.restore(); }
function resample(pts, closed, step=4){
  const P=closed?pts.concat([pts[0]]):pts; const out=[]; let s=0;
  for(let i=0;i<P.length-1;i++){ const [ax,ay]=P[i],[bx,by]=P[i+1]; const dx=bx-ax, dy=by-ay, len=Math.hypot(dx,dy)||1e-6; const n=Math.max(1,Math.ceil(len/step));
    for(let k=0;k<n;k++){ const f=k/n; out.push({x:ax+dx*f,y:ay+dy*f,nx:-dy/len,ny:dx/len,s:s+len*f}); } s+=len; }
  const L=P[P.length-1], pv=out[out.length-1]||{nx:0,ny:1}; out.push({x:L[0],y:L[1],nx:pv.nx,ny:pv.ny,s}); return out;
}
function wobble(R, seed, t, amp){
  const r=rng((seed|0)*9973+Math.floor(t*8)*131+7);
  const p1=r()*6.283,p2=r()*6.283,p3=r()*6.283,f1=0.006+r()*0.004,f2=0.018+r()*0.01,f3=0.05+r()*0.03;
  return R.map(q=>{ const o=amp*(Math.sin(q.s*f1+p1)+0.55*Math.sin(q.s*f2+p2)+0.3*Math.sin(q.s*f3+p3))/1.85; return [q.x+q.nx*o,q.y+q.ny*o]; });
}
function strokePts(g, pts, w, color, alpha, closed=false, dash=null){
  g.save(); g.globalAlpha=alpha; g.strokeStyle=color; g.lineWidth=w; g.lineCap='round'; g.lineJoin='round'; if(dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); if(closed) g.closePath(); g.stroke(); g.restore();
}
// pencil line: stroked twice (full width @90 %, half width @40 % with more wobble)
function pencil(pts, o={}){
  const {w=3, color=C.graphite, closed=false, seed=1, t=0, amp=1.3, alpha=1, dash=null}=o;
  const R=resample(pts, closed);
  strokePts(ig, wobble(R,seed,t,amp), w, color, 0.9*alpha, false, dash);
  strokePts(ig, wobble(R,seed+71,t,amp*2.3), w/2, color, 0.4*alpha, false, dash);
}
// drafted polygon: every edge drawn separately and run slightly past its corners
function pencilPoly(pts, o={}){
  const {closed=true, over=7}=o; const r=rng((o.seed||1)*7+3); const n=closed?pts.length:pts.length-1;
  for(let i=0;i<n;i++){ const a=pts[i], b=pts[(i+1)%pts.length]; const dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L;
    const e0=over*(0.15+r()), e1=over*(0.15+r());
    pencil([[a[0]-ux*e0,a[1]-uy*e0],[b[0]+ux*e1,b[1]+uy*e1]], {...o, closed:false, seed:(o.seed||1)*13+i}); }
}
function erasePoly(pts){ ig.save(); ig.globalCompositeOperation='destination-out'; ig.fillStyle='#000'; ig.beginPath(); pathOf(pts)(ig); ig.fill(); ig.restore(); }
// hatching that finds its own way across a polygon: ragged, slightly overshooting ends like a hand
function hatchPoly(pts, o={}){
  const {angle=45, gap=8, color=C.graphite, w=1.25, alpha=0.8, seed=3, t=0, jitter=2.5, prog=1, g=ig}=o;
  const dx=Math.cos(rad(angle)), dy=Math.sin(rad(angle)), px=-dy, py=dx;
  let mn=1e9,mx=-1e9; for(const [x,y] of pts){ const q=x*px+y*py; mn=Math.min(mn,q); mx=Math.max(mx,q); }
  const r=rng(seed*31+5); const n=Math.floor((mx-mn)/gap);
  for(let i=0;i<=n*prog;i++){
    const off=mn+gap*(i+0.5)+(r()-0.5)*gap*0.22; const bx=px*off, by=py*off; const ss=[];
    for(let k=0;k<pts.length;k++){ const a=pts[k], b=pts[(k+1)%pts.length]; const qa=a[0]*px+a[1]*py-off, qb=b[0]*px+b[1]*py-off;
      if((qa<0)!==(qb<0)){ const f=qa/(qa-qb); const x=a[0]+(b[0]-a[0])*f, y=a[1]+(b[1]-a[1])*f; ss.push((x-bx)*dx+(y-by)*dy); } }
    ss.sort((a,b)=>a-b);
    for(let k=0;k+1<ss.length;k+=2){ const s0=ss[k]+(r()-0.5)*2*jitter, s1=ss[k+1]+(r()-0.5)*2*jitter; if(s1-s0<2) continue;
      const A=[bx+dx*s0,by+dy*s0], B=[bx+dx*s1,by+dy*s1];
      strokePts(g, wobble(resample([A,B],false,8),seed*17+i*3+k,t,0.6), w*(0.8+r()*0.4), color, alpha*(0.62+r()*0.38)); }
  }
}
// tone 0..1 -> layered hatching (single, cross, triple)
function toneHatch(pts, tone, o={}){
  const {angle=40, color=C.graphite, seed=1, t=0, w=1.2, g=ig}=o; if(tone<0.1) return;
  hatchPoly(pts,{angle, gap:lerp(15,4.5,tone), color, w, alpha:0.5+0.4*tone, seed, t, g});
  if(tone>0.45) hatchPoly(pts,{angle:angle+68, gap:lerp(17,6,(tone-0.45)/0.55), color, w:w*0.9, alpha:0.45+0.35*tone, seed:seed+1, t, g});
  if(tone>0.78) hatchPoly(pts,{angle:angle-38, gap:6.5, color, w:w*0.8, alpha:0.5, seed:seed+2, t, g});
}
// big type: hatching cut to the letters + doubled outline
function pencilType(text, x, base, size, o={}){
  const {family='NotoSC', weight=900, color=C.graphite, gap=6.5, angle=45, t=0, seed=5, align='center', tone=null, letter='0px'}=o;
  const font=`${weight} ${size}px ${family}`; const m=mk(), mg=m.getContext('2d');
  const box=[[0,base-size*1.15],[W,base-size*1.15],[W,base+size*0.3],[0,base+size*0.3]];
  if(tone==null) hatchPoly(box,{angle,gap,color,w:1.7,alpha:0.95,seed,t,g:mg,jitter:0}); else toneHatch(box,tone,{angle,color,seed,t,g:mg});
  mg.globalCompositeOperation='destination-in'; mg.font=font; mg.letterSpacing=letter; mg.textAlign=align; mg.fillStyle='#000'; mg.fillText(text,x,base);
  ig.drawImage(m,0,0);
  ig.save(); ig.font=font; ig.letterSpacing=letter; ig.textAlign=align; ig.lineJoin='round'; ig.strokeStyle=color;
  const j=Math.floor(t*8); ig.globalAlpha=0.9; ig.lineWidth=2.6; ig.strokeText(text,x+Math.sin(j)*0.6,base);
  ig.globalAlpha=0.4; ig.lineWidth=1.3; ig.strokeText(text,x+2.2,base-1.6); ig.restore();
}

// ---------- BLUEPRINT ink ----------
function wire(g, pts, o={}){
  const {w=3, color=C.white, closed=false, dash=null, alpha=1, cap='butt'}=o;
  g.save(); g.strokeStyle=color; g.lineWidth=w; g.globalAlpha=alpha; g.lineJoin='miter'; g.lineCap=cap; if(dash) g.setLineDash(dash);
  g.beginPath(); pathOf(pts,closed)(g); g.stroke(); g.restore();
}
// fine clean hatching with a global phase, so neighbouring faces line up
function cleanHatch(g, pts, o={}){
  const {angle=45, gap=8, color=C.white, w=1, alpha=0.7}=o;
  const dx=Math.cos(rad(angle)), dy=Math.sin(rad(angle)), px=-dy, py=dx;
  let mn=1e9,mx=-1e9; for(const [x,y] of pts){ const q=x*px+y*py; mn=Math.min(mn,q); mx=Math.max(mx,q); }
  const b=bboxOf(pts), R=Math.hypot(b.w,b.h)+4, cx=b.x+b.w/2, cy=b.y+b.h/2, c0=cx*dx+cy*dy;
  g.save(); g.beginPath(); pathOf(pts)(g); g.clip(); g.strokeStyle=color; g.lineWidth=w; g.globalAlpha=alpha; g.beginPath();
  for(let off=Math.floor(mn/gap)*gap; off<=mx; off+=gap){ g.moveTo(px*off+dx*(c0-R), py*off+dy*(c0-R)); g.lineTo(px*off+dx*(c0+R), py*off+dy*(c0+R)); }
  g.stroke(); g.restore();
}

// ---------- HOLOGRAM ink ----------
// cyan line with a white core 30 % of the width; never blurred
function light(g, pts, o={}){
  const {w=4, closed=false, dash=null, alpha=1}=o;
  g.save(); g.globalAlpha=alpha; g.lineJoin='round'; g.lineCap='round'; if(dash) g.setLineDash(dash);
  g.beginPath(); pathOf(pts,closed)(g); g.strokeStyle=C.cyan; g.lineWidth=w; g.stroke();
  if(w>=2){ g.strokeStyle=C.white; g.lineWidth=Math.max(0.8,w*0.3); g.stroke(); } g.restore();
}
// horizontal scan lines on an 8 px pitch; thickness follows how lit the surface is
function scanFill(g, pts, lit, o={}){
  const {color=C.cyan, pitch=8}=o; const b=bboxOf(pts);
  g.save(); g.beginPath(); pathOf(pts)(g); g.clip(); g.fillStyle=color;
  for(let y=Math.floor(b.y/pitch)*pitch; y<b.y+b.h; y+=pitch){ const L=typeof lit==='function'?lit(y):lit; if(L<=0) continue;
    const th=Math.max(0.8,Math.min(pitch-1,0.8+L*(pitch-2))); g.fillRect(b.x-1,y+(pitch-th)/2,b.w+2,th); }
  g.restore();
}
function scanMask(g, drawMask, lit, o={}){   // scan lines cut to an arbitrary mask (text etc.)
  const {color=C.cyan, pitch=8, y0=0, y1=H}=o; const m=mk(), mg=m.getContext('2d'); mg.fillStyle=color;
  for(let y=Math.floor(y0/pitch)*pitch; y<y1; y+=pitch){ const L=typeof lit==='function'?lit(y):lit; const th=Math.max(0.8,Math.min(pitch-1,0.8+L*(pitch-2))); mg.fillRect(0,y+(pitch-th)/2,W,th); }
  mg.globalCompositeOperation='destination-in'; drawMask(mg); g.drawImage(m,0,0);
}

// ---------- 3D ----------
// Camera is locked; objects are rotated (yaw about z-up, then pitch) and projected.
const LIGHT=nrm([-0.5,0.72,-0.48]);
function camera(o){
  const cyw=Math.cos(rad(o.yaw||0)), syw=Math.sin(rad(o.yaw||0)), cp=Math.cos(rad(o.pitch||0)), sp=Math.sin(rad(o.pitch||0));
  const scale=o.scale||1, persp=o.persp||0;
  const view=p=>{ const x1=p[0]*cyw-p[1]*syw, y1=p[0]*syw+p[1]*cyw; return [x1, p[2]*cp+y1*sp, y1*cp-p[2]*sp]; };
  const proj=v=>{ const s=persp?persp/(persp+v[2]):1; return [o.cx+v[0]*s*scale, o.cy-v[1]*s*scale, v[2]]; };
  return { view, proj, P:p=>proj(view(p)), persp };
}
function box(x0,y0,z0,x1,y1,z1, tag){
  const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  return [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].map((f,i)=>({pts:f.map(k=>v[k]), tag, side:i}));
}
function cylZ(cx,cy,z0,z1,r,n=48,tag){
  const b=[],t=[]; for(let k=0;k<n;k++){ const a=k/n*Math.PI*2; b.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z0]); t.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z1]); }
  const F=[]; for(let k=0;k<n;k++){ const k1=(k+1)%n; F.push({pts:[b[k],b[k1],t[k1],t[k]],tag,side:'s',k}); }
  F.push({pts:t.slice(),tag,side:'top'}); F.push({pts:b.slice().reverse(),tag,side:'bot'}); return F;
}
function cylX(x0,x1,r,n=48,tag){
  const p=(a,x)=>[x,Math.cos(a)*r,Math.sin(a)*r]; const F=[];
  for(let k=0;k<n;k++){ const a0=k/n*Math.PI*2, a1=(k+1)/n*Math.PI*2; F.push({pts:[p(a0,x0),p(a1,x0),p(a1,x1),p(a0,x1)],tag,side:'s',k}); }
  const cap1=[], cap0=[]; for(let k=0;k<n;k++){ cap1.push(p(k/n*Math.PI*2,x1)); cap0.push(p(k/n*Math.PI*2,x0)); }
  F.push({pts:cap1,tag,side:'cap1'}); F.push({pts:cap0.reverse(),tag,side:'cap0'}); return F;
}
function prep(cam, faces){
  return faces.map((f,i)=>{ const vs=f.pts.map(cam.view);
    const nw=nrm(cross(sub(f.pts[1],f.pts[0]),sub(f.pts[2],f.pts[0]))); const nv=cam.view(nw);
    const cen=vs.reduce((a,v)=>[a[0]+v[0]/vs.length,a[1]+v[1]/vs.length,a[2]+v[2]/vs.length],[0,0,0]);
    const facing=cam.persp?dot(nv,sub(cen,[0,0,-cam.persp])):nv[2];
    return {...f, i, vs, nv, front:facing<0, lit:Math.max(0,dot(nv,LIGHT)), depth:cen[2], sp:vs.map(cam.proj)}; });
}
const byDepth=(a,b)=>b.depth-a.depth;
function edgeAngle(F){ let best=0,bi=0; for(let i=0;i<F.sp.length;i++){ const a=F.sp[i], b=F.sp[(i+1)%F.sp.length]; const l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(l>best){best=l;bi=i;} }
  const a=F.sp[bi], b=F.sp[(bi+1)%F.sp.length]; return Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI; }
// render a solid (convex pieces) in each ink
function paperSolid(cam, faces, o={}){
  const {seed=1, t=0, w=2.4, color=C.graphite, hatch=C.graphite, toneK=1, toneB=0, outline=true, over=6}=o;
  const P=prep(cam,faces).filter(f=>f.front).sort(byDepth);
  for(const F of P){ erasePoly(F.sp); toneHatch(F.sp, clamp((1-F.lit)*toneK+toneB), {angle:edgeAngle(F)+(o.hatchRot||0), color:hatch, seed:seed+F.i*5, t}); }
  if(outline) for(const F of P) pencilPoly(F.sp,{w,color,seed:seed*3+F.i,t,over});
  return P;
}
function bpSolid(g, cam, faces, o={}){
  const {w=2.4, color=C.white, hatch=true, fill=C.blue}=o;
  const P=prep(cam,faces).filter(f=>f.front).sort(byDepth);
  for(const F of P){ g.save(); g.fillStyle=fill; g.beginPath(); pathOf(F.sp)(g); g.fill(); g.restore();
    const tone=1-F.lit; if(hatch&&tone>0.3) cleanHatch(g,F.sp,{angle:edgeAngle(F)+90, gap:tone>0.7?4:tone>0.5?6:9, alpha:0.55, w:1, color});
    wire(g,F.sp,{w,color,closed:true}); }
  return P;
}
function holoSolid(g, cam, faces, o={}){
  const {w=2.2, k=1, b=0.08, edges=true}=o;
  const P=prep(cam,faces).filter(f=>f.front).sort(byDepth);
  for(const F of P){ g.save(); g.fillStyle=C.black; g.beginPath(); pathOf(F.sp)(g); g.fill(); g.restore();
    scanFill(g,F.sp,clamp(F.lit*k+b)); if(edges) light(g,F.sp,{w,closed:true}); }
  return P;
}
// silhouette edges of a smooth mesh: edges shared by a front face and a back face
function silhouette(cam, faces){
  const P=prep(cam,faces), key=p=>p.map(v=>v.toFixed(2)).join(','), M=new Map(), out=[];
  for(const F of P) for(let i=0;i<F.pts.length;i++){ const a=F.pts[i], b=F.pts[(i+1)%F.pts.length];
    const k=[key(a),key(b)].sort().join('|'); if(!M.has(k)) M.set(k,{a,b,f:[]}); M.get(k).f.push(F.front); }
  for(const e of M.values()) if(e.f.length===2 && e.f[0]!==e.f[1]) out.push([cam.P(e.a),cam.P(e.b)]);
  return out;
}

// ---------- labels, annotation ----------
const STAGE={ paper:{label:C.graphite,sub:C.graphite,accent:C.blue}, blueprint:{label:C.white,sub:C.white,accent:C.cyan}, hologram:{label:C.cyan,sub:C.cyan,accent:C.white} };
function label(g, text, x, y, o={}){
  const {color=C.graphite, size=24, weight=700, track='0.2em', align='left', alpha=0.92, family='Geist', rot=0}=o;
  g.save(); g.font=`${weight} ${size}px ${family}`; g.letterSpacing=track; g.fillStyle=color; g.globalAlpha=alpha; g.textAlign=align; g.textBaseline='alphabetic';
  const tw=parseFloat(track)*size*(track.endsWith('em')?1:1/size); const dx=align==='right'?tw:align==='center'?tw/2:0;
  if(rot){ g.translate(x,y); g.rotate(rad(rot)); g.fillText(text,dx,0); } else g.fillText(text,x+dx,y);
  g.restore();
}
function textWidth(text, size=24, weight=700, track='0.2em', family='Geist'){ ctx.save(); ctx.font=`${weight} ${size}px ${family}`; ctx.letterSpacing=track; const w=ctx.measureText(text).width; ctx.restore(); return w; }
let OVR=null;   // set by the film renderer: {fig, beat, sub}
function corners(g, stage, fig, beat){ if(OVR){ fig=OVR.fig; beat=OVR.beat; } const c=STAGE[stage].label; label(g,fig,SAFE.x0,200,{color:c}); label(g,beat,SAFE.x1,200,{color:c,align:'right'}); }
function subtitle(g, stage, lines){
  if(OVR){ lines=OVR.sub; if(!lines) return; }
  const s=STAGE[stage]; g.save(); g.textBaseline='alphabetic'; g.letterSpacing='0px';
  lines.forEach((segs,li)=>{ g.font='800 52px NotoSC'; let tot=segs.reduce((a,[t])=>a+g.measureText(t).width,0);
    if(tot>SAFE.x1-SAFE.x0){ g.font=`800 ${Math.floor(52*(SAFE.x1-SAFE.x0)/tot)}px NotoSC`; tot=segs.reduce((a,[t])=>a+g.measureText(t).width,0); }
    let x=540-tot/2; const y=SUB_Y+li*78; for(const [t,acc] of segs){ g.fillStyle=acc?s.accent:s.sub; g.fillText(t,x,y); x+=g.measureText(t).width; } });
  g.restore();
}
// stage-aware line: pencil on paper, clean wire on blueprint, light on hologram
function L(stage, pts, o={}){
  const {w=2, color, closed=false, dash=null, alpha=1, seed=1, t=0}=o;
  if(stage==='paper') pencil(pts,{w,color:color||C.graphite,closed,dash,alpha,seed,t,amp:o.amp??0.9});
  else if(stage==='blueprint') wire(ctx,pts,{w,color:color||C.white,closed,dash,alpha});
  else if(o.core===false||w<2) wire(ctx,pts,{w,color:color||C.cyan,closed,dash,alpha,cap:'round'});
  else light(ctx,pts,{w,closed,dash,alpha});
}
function balloon(stage, x, y, n, o={}){
  const col=o.color||STAGE[stage].label, r=o.r||16;
  L(stage, circlePts(x,y,r,40), {w:1.8, color:col, closed:true, seed:900+n});
  label(ctx, String(n), x, y+7.5, {color:col, size:20, weight:800, track:'0em', align:'center', alpha:1});
}
// leader: dot at the target, line to the label anchor
function leader(stage, from, to, o={}){
  const col=o.color||STAGE[stage].label;
  L(stage,[from,to],{w:1.4,color:col,seed:o.seed||950,alpha:0.9});
  if(stage==='paper'){ pencil(circlePts(from[0],from[1],2.6,10),{w:2.6,color:col,closed:true,seed:951}); }
  else { ctx.save(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(from[0],from[1],3.4,0,7); ctx.fill(); ctx.restore(); }
}
// dimension line between a and b, offset sideways by `off`, with ticks and a centred number
function dim(stage, a, b, off, text, o={}){
  const col=o.color||STAGE[stage].label; const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy), ux=dx/l, uy=dy/l, nx=-uy, ny=ux;
  const A=[a[0]+nx*off,a[1]+ny*off], B=[b[0]+nx*off,b[1]+ny*off], gap=(o.gap??textWidth(text,o.size||22,800,'0.14em')/2+12);
  const sgn=Math.sign(off)||1;
  L(stage,[[a[0]+nx*sgn*6,a[1]+ny*sgn*6],[A[0]+nx*sgn*10,A[1]+ny*sgn*10]],{w:1.2,color:col,seed:960});
  L(stage,[[b[0]+nx*sgn*6,b[1]+ny*sgn*6],[B[0]+nx*sgn*10,B[1]+ny*sgn*10]],{w:1.2,color:col,seed:961});
  const M=[(A[0]+B[0])/2,(A[1]+B[1])/2];
  if(text){ L(stage,[A,[M[0]-ux*gap,M[1]-uy*gap]],{w:1.4,color:col,seed:962}); L(stage,[[M[0]+ux*gap,M[1]+uy*gap],B],{w:1.4,color:col,seed:963}); }
  else L(stage,[A,B],{w:1.4,color:col,seed:962});
  for(const P of [A,B]) L(stage,[[P[0]-(ux+nx)*7,P[1]-(uy+ny)*7],[P[0]+(ux+nx)*7,P[1]+(uy+ny)*7]],{w:2.2,color:col,seed:964});
  if(text){ const ang=Math.atan2(uy,ux)*180/Math.PI; const flip=(ang>90||ang<-90)?180:0;
    label(ctx,text,M[0],M[1],{color:col,size:o.size||22,weight:800,track:'0.14em',align:'center',rot:ang+flip, alpha:1}); }
}
// two circles joined by their outer tangents (detail call-outs)
function tangents(c1,r1,c2,r2){ const dx=c2[0]-c1[0], dy=c2[1]-c1[1], d=Math.hypot(dx,dy), th=Math.atan2(dy,dx), b=Math.acos(clamp((r1-r2)/d,-1,1));
  return [1,-1].map(s=>{ const a=th+s*b; return [[c1[0]+Math.cos(a)*r1,c1[1]+Math.sin(a)*r1],[c2[0]+Math.cos(a)*r2,c2[1]+Math.sin(a)*r2]]; }); }
function cropMarks(stage){ const c=STAGE[stage].label;
  for(const [x,y,sx,sy] of [[SAFE.x0,240,1,1],[SAFE.x1,240,-1,1],[SAFE.x0,1388,1,-1],[SAFE.x1,1388,-1,-1]]){
    L(stage,[[x,y+sy*16],[x,y],[x+sx*16,y]],{w:1.4,color:c,alpha:0.55,seed:970,core:false}); } }
function diamond(stage, x, y, r=9, o={}){ const p=[[x,y-r],[x+r,y],[x,y+r],[x-r,y]];
  if(stage==='paper'){ hatchPoly(p,{gap:2.5,color:o.color||C.blue,w:1.2,seed:980}); pencilPoly(p,{w:1.8,color:o.color||C.blue,seed:981,over:2}); }
  else { ctx.save(); ctx.fillStyle=o.color||(stage==='blueprint'?C.cyan:C.white); ctx.beginPath(); pathOf(p)(ctx); ctx.fill(); ctx.restore(); } }
