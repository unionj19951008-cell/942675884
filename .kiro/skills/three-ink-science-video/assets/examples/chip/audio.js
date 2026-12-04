// ===========================================================================
// Soundtrack: Web Audio, rendered offline (48 kHz stereo). 120 BPM, A minor.
// Every sound effect is scheduled from the same beat constants the picture uses (SW, ST, WF, EX, SO, PR, SCALE_STEPS),
// so a hit lands on the frame where its move lands. Seeded noise only.
// ===========================================================================
const gB=(scene,lb)=>segOf(scene).b0+lb;          // local beat -> global beat
const HZ=n=>440*Math.pow(2,(n-69)/12);              // MIDI note -> Hz
const CH={Am:[57,60,64],F:[53,57,60],C:[48,52,55,60],G:[55,59,62],Dm:[50,53,57],E:[52,56,59],A:[57,61,64]};
const ROOT={Am:33,F:29,C:36,G:31,Dm:38,E:28,A:33};    // bass notes (MIDI), around 55–75 Hz
// one chord per bar, 59 bars
const BARS=(()=>{ const s=[];
  s.push('Am','F','E','Am');                                     // hook: lift, dominant under the zoom, tonic on "光" (bars 0-3)
  s.push('Am','Am','F','F','C','C','G','G');                     // switch               (4-11)
  s.push('Am','F','C','G','Am','F','C','G','E');                 // stack                (12-20)
  s.push('F','G','Am','Am','F','G','E');                         // wafer                (21-27)
  s.push('Am','F','C','G','Am','F','C','G','F','G','Am','Am','E');// expose               (28-40)
  s.push('Dm','Dm','Am','Am','F','F','E','E','Dm','F','E');       // source               (41-51)
  s.push('Am','F','C','G','F','G','Am');                          // print                (52-58)
  return s; })();
function sectionAt(b){ return SEG.find(s=>b>=s.b0 && b<s.b0+s.nb)?.scene||'print'; }

window.renderScore=async(opts={})=>{
  const SR=48000, N=Math.ceil(DURATION*SR), ac=new OfflineAudioContext(2,N,SR), rnd=rng(2024);
  const nb=ac.createBuffer(1,SR*4,SR); { const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=rnd()*2-1; }
  const ir=ac.createBuffer(2,Math.floor(SR*2.2),SR); for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<d.length;i++) d[i]=(rnd()*2-1)*Math.pow(1-i/d.length,3.4)*(i<SR*0.01?i/(SR*0.01):1); }
  const comp=ac.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=3; comp.attack.value=0.004; comp.release.value=0.14; comp.knee.value=8;
  const master=ac.createGain(); master.gain.value=0.8; master.connect(comp); comp.connect(ac.destination);
  master.gain.setValueAtTime(0.8,DURATION-0.04); master.gain.linearRampToValueAtTime(0,DURATION);   // clean loop point
  const verb=ac.createConvolver(); verb.buffer=ir; const vret=ac.createGain(); vret.gain.value=0.3; verb.connect(vret); vret.connect(master);
  const bus=(g,send=0,pan=0)=>{ const n=ac.createGain(); n.gain.value=g; let o=n; if(pan){ const p=ac.createStereoPanner(); p.pan.value=pan; n.connect(p); o=p; } o.connect(master); if(send){ const s=ac.createGain(); s.gain.value=send; o.connect(s); s.connect(verb); } return n; };
  const B={kick:bus(0.95), drum:bus(0.5,0.08), hat:bus(0.22,0,0.18), bass:bus(0.5), chord:bus(0.16,0.55), arp:bus(0.1,0.45,-0.2), pad:bus(0.16,0.7), sfx:bus(0.34,0.3), bell:bus(0.2,0.8,0.1), pluck:bus(0.13,0.2,0.12)};
  // tempo-synced echo (dotted 8th) on the hook's plucks
  const dly=ac.createDelay(1); dly.delayTime.value=SPB*0.75; const dfb=ac.createGain(), dsend=ac.createGain(); dfb.gain.value=0.3; dsend.gain.value=0.35;
  const dret=ac.createGain(); dret.gain.value=0.6; const dlp=ac.createBiquadFilter(); dlp.type='lowpass'; dlp.frequency.value=3400; const dhp=ac.createBiquadFilter(); dhp.type='highpass'; dhp.frequency.value=380;
  B.pluck.connect(dsend); dsend.connect(dly); dly.connect(dlp); dlp.connect(dhp); dhp.connect(dfb); dfb.connect(dly); dhp.connect(dret); dret.connect(master);
  const env=(g,T,a,peak,d,end=0.0001)=>{ g.gain.setValueAtTime(0.0001,T); g.gain.linearRampToValueAtTime(peak,T+a); g.gain.exponentialRampToValueAtTime(end,T+a+d); };
  const osc=(type,f,T,dur,out,peak,a=0.003,d=null,f1=null,fT=null)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,T);
    if(f1) o.frequency.exponentialRampToValueAtTime(f1,T+(fT||dur)); env(g,T,a,peak,d??dur); o.connect(g); g.connect(out); o.start(T); o.stop(T+a+(d??dur)+0.05); return o; };
  const noise=(T,dur,out,peak,filt,a=0.002,fq=null)=>{ const s=ac.createBufferSource(); s.buffer=nb; const g=ac.createGain(); let n=s;
    for(const [type,f,q,f1] of filt){ const b=ac.createBiquadFilter(); b.type=type; b.frequency.setValueAtTime(f,T); if(q) b.Q.value=q; if(f1) b.frequency.exponentialRampToValueAtTime(f1,T+dur); n.connect(b); n=b; }
    env(g,T,a,peak,dur); n.connect(g); g.connect(out); s.start(T,(rnd()*3)); s.stop(T+a+dur+0.05); };
  // ---- instruments
  const I={
    kick:(T,v=1)=>{ osc('sine',165,T,0.36,B.kick,v,0.002,0.36,46,0.11); noise(T,0.012,B.kick,0.25*v,[['highpass',3000]]); },
    hat:(T,v=1,open=0)=>noise(T,open?0.16:0.035,B.hat,0.5*v,[['highpass',7500],['peaking',10000,1]]),
    snare:(T,v=1)=>{ noise(T,0.16,B.drum,0.55*v,[['bandpass',1900,0.7]]); osc('triangle',190,T,0.09,B.drum,0.5*v,0.002,0.09,150); },
    bass:(T,n,dur,v=1)=>{ const f=HZ(n); osc('triangle',f,T,dur,B.bass,0.9*v,0.006,dur); osc('sine',f/2,T,dur,B.bass,0.6*v,0.006,dur); },
    chord:(T,ns,dur,v=1)=>{ for(const n of ns) for(const dt of [-7,7]){ const o=ac.createOscillator(), f=ac.createBiquadFilter(), g=ac.createGain(); o.type='sawtooth'; o.frequency.value=HZ(n); o.detune.value=dt;
      f.type='lowpass'; f.frequency.value=1300; f.Q.value=0.6; g.gain.setValueAtTime(0.0001,T); g.gain.linearRampToValueAtTime(0.18*v,T+0.08); g.gain.setValueAtTime(0.18*v,T+dur-0.12); g.gain.linearRampToValueAtTime(0.0001,T+dur);
      o.connect(f); f.connect(g); g.connect(B.chord); o.start(T); o.stop(T+dur+0.02); } },
    pad:(T,ns,dur,v=1)=>{ for(const n of ns){ const o=ac.createOscillator(), f=ac.createBiquadFilter(), g=ac.createGain(); o.type='triangle'; o.frequency.value=HZ(n)/2; f.type='lowpass'; f.frequency.value=900;
      g.gain.setValueAtTime(0.0001,T); g.gain.linearRampToValueAtTime(0.22*v,T+Math.min(0.6,dur/3)); g.gain.setValueAtTime(0.22*v,T+dur-0.3); g.gain.linearRampToValueAtTime(0.0001,T+dur);
      o.connect(f); f.connect(g); g.connect(B.pad); o.start(T); o.stop(T+dur+0.02); } },
    arp:(T,n,v=1)=>{ const o=ac.createOscillator(), f=ac.createBiquadFilter(), g=ac.createGain(); o.type='square'; o.frequency.value=HZ(n); f.type='lowpass'; f.frequency.value=2600;
      env(g,T,0.002,0.3*v,0.13); o.connect(f); f.connect(g); g.connect(B.arp); o.start(T); o.stop(T+0.2); },
    bell:(T,n,v=1)=>{ const f=HZ(n); [[1,1,1.8],[2,0.35,1.1],[2.76,0.22,0.7],[4.07,0.1,0.45]].forEach(([m,a,d])=>osc('sine',f*m,T,d,B.bell,0.5*a*v,0.002,d)); },
    tick:(T,f=3200,v=1)=>{ osc('sine',f,T,0.025,B.sfx,0.45*v,0.001,0.025); noise(T,0.006,B.sfx,0.3*v,[['highpass',5000]]); },
    tock:(T,f=700,v=1)=>{ osc('sine',f,T,0.14,B.sfx,0.8*v,0.001,0.14,f*0.55,0.06); osc('triangle',f*2.3,T,0.05,B.sfx,0.2*v,0.001,0.05); },
    thunk:(T,v=1)=>{ osc('sine',150,T,0.3,B.sfx,0.9*v,0.002,0.3,48,0.16); noise(T,0.08,B.sfx,0.35*v,[['lowpass',900]]); },
    click:(T,v=1,f=2400)=>{ noise(T,0.01,B.sfx,0.6*v,[['bandpass',f,3]]); osc('square',f*0.5,T,0.012,B.sfx,0.12*v,0.001,0.012); },
    scratch:(T,v=1,d=0.09)=>noise(T,d,B.sfx,0.4*v,[['bandpass',1300,1.4,2600],['highpass',600]],0.006),
    sweep:(T,d,up,v=1)=>noise(T,d,B.sfx,0.55*v,[['bandpass',up?300:7000,1.6,up?7000:300]],d*0.55),
    zap:(T,v=1)=>{ osc('sine',2600,T,0.1,B.sfx,0.4*v,0.001,0.1,170,0.09); },
    shing:(T,v=1)=>{ noise(T,0.38,B.sfx,0.35*v,[['highpass',3200]],0.004); osc('sine',2637,T,0.5,B.bell,0.12*v,0.002,0.5); osc('sine',3951,T,0.35,B.bell,0.08*v,0.002,0.35); },
    crash:(T,v=1,d=1.9)=>noise(T,d,B.drum,0.5*v,[['highpass',4200]],0.003),
    boom:(T,v=1)=>{ osc('sine',90,T,1.1,B.kick,0.9*v,0.004,1.1,32,0.6); noise(T,0.25,B.sfx,0.25*v,[['lowpass',400]]); },
    riser:(T0,T1,v=1)=>{ const d=T1-T0; const s=ac.createBufferSource(); s.buffer=nb; s.loop=true; const f=ac.createBiquadFilter(); f.type='bandpass'; f.Q.value=1.8;
      f.frequency.setValueAtTime(400,T0); f.frequency.exponentialRampToValueAtTime(7000,T1); const g=ac.createGain(); g.gain.setValueAtTime(0.0001,T0); g.gain.exponentialRampToValueAtTime(0.4*v,T1-0.03); g.gain.linearRampToValueAtTime(0.0001,T1-0.005);
      s.connect(f); f.connect(g); g.connect(B.sfx); s.start(T0); s.stop(T1); osc('sawtooth',110,T0,d,B.pad,0.0001,0.001,d,440,d); const o=ac.createOscillator(), og=ac.createGain(); o.type='sine'; o.frequency.setValueAtTime(220,T0); o.frequency.exponentialRampToValueAtTime(880,T1);
      og.gain.setValueAtTime(0.0001,T0); og.gain.exponentialRampToValueAtTime(0.12*v,T1-0.03); og.gain.linearRampToValueAtTime(0.0001,T1-0.005); o.connect(og); og.connect(B.sfx); o.start(T0); o.stop(T1); },
    // rises with the wipe (expoIn picture, exponential gain) and stops dead on the downbeat T1
    whoosh:(T1,d,up,v=1)=>{ const T0=T1-d, s=ac.createBufferSource(); s.buffer=nb; s.loop=true; const f=ac.createBiquadFilter(); f.type='bandpass'; f.Q.value=1.4;
      f.frequency.setValueAtTime(up?350:6500,T0); f.frequency.exponentialRampToValueAtTime(up?6500:350,T1); const g=ac.createGain();
      g.gain.setValueAtTime(0.0001,T0); g.gain.exponentialRampToValueAtTime(0.5*v,T1-0.004); g.gain.linearRampToValueAtTime(0.0001,T1+0.05);
      s.connect(f); f.connect(g); g.connect(B.sfx); s.start(T0,rnd()*3); s.stop(T1+0.06); },
    // the hook's kit: a layered clap, a filtered pluck, a chord stab, a plucked saw bass
    clap:(T,v=1)=>{ for(const [dt,a] of [[0,1],[0.011,0.8],[0.022,0.65]]) noise(T+dt,0.009,B.drum,0.5*v*a,[['bandpass',1500,1.1],['highpass',650]],0.001);
      noise(T+0.03,0.15,B.drum,0.32*v,[['bandpass',1300,0.8],['highpass',600]],0.002); },
    pluck:(T,n,v=1,d=0.2,fc=3600)=>{ const f=ac.createBiquadFilter(), g=ac.createGain(); f.type='lowpass'; f.Q.value=2.2; f.frequency.setValueAtTime(fc,T); f.frequency.exponentialRampToValueAtTime(Math.max(500,fc*0.18),T+0.12);
      for(const [type,dt] of [['sawtooth',6],['square',-6]]){ const o=ac.createOscillator(); o.type=type; o.frequency.value=HZ(n); o.detune.value=dt; o.connect(f); o.start(T); o.stop(T+d+0.05); }
      env(g,T,0.002,0.28*v,d); f.connect(g); g.connect(B.pluck); },
    stab:(T,ns,v=1,d=0.38)=>{ for(const n of ns) I.pluck(T,n,0.55*v,d,5200); },
    bassP:(T,n,dur,v=1)=>{ const f=HZ(n), o=ac.createOscillator(), lp=ac.createBiquadFilter(), g=ac.createGain(); o.type='sawtooth'; o.frequency.value=f;
      lp.type='lowpass'; lp.Q.value=4; lp.frequency.setValueAtTime(1500,T); lp.frequency.exponentialRampToValueAtTime(170,T+0.09);
      env(g,T,0.003,0.75*v,dur); o.connect(lp); lp.connect(g); g.connect(B.bass); o.start(T); o.stop(T+dur+0.05); osc('sine',f/2,T,dur,B.bass,0.6*v,0.004,dur); },
    ratchet:(T,n,v=1)=>{ osc('square',HZ(n),T,0.03,B.sfx,0.18*v,0.001,0.03); noise(T,0.008,B.sfx,0.25*v,[['highpass',4000]]); },
  };
  if(opts.solo){ for(const k in B) if(k!==opts.solo) B[k].gain.value=0; vret.gain.value=0; if(opts.solo!=='pluck') dret.gain.value=0; }
  const at=b=>b*SPB;                       // the beat's time: moves land here
  const kickT=[];                          // for ducking the chords
  const kickV=new Map();                   // one kick per time; when two layers ask for the same beat the louder request wins
  const K=(b,v=1)=>{ const k=Math.round(at(b)*SR); kickV.set(k,Math.max(v,kickV.get(k)||0)); };

  // ---------------- drums & harmony, section by section ----------------
  for(let bar=0; bar<BARS.length; bar++){
    const b0=bar*4, sc=sectionAt(b0), ch=BARS[bar], T=at(b0), dur=4*SPB;
    const lbS=b0-segOf(sc).b0;
    // line, scale, flash and the first two bars of switch: see "the hook" below
    if(sc==='switch'){ if(lbS>=SW.bit0) I.pad(T,CH[ch],dur,0.7);
      for(let k=0;k<4;k++){ const b=b0+k, lb=b-segOf('switch').b0; if(lb>=SW.bit0+0.5) I.hat(at(b+0.5),0.8); if(lb>=SW.bit0 && lb<SW.bit0+SW_NB){ /* bits drive kick */ }
        if(lb>=SW.bit0) I.bass(at(b+0.5),ROOT[ch]+12,0.22,0.7); } }
    if(sc==='stack'){ I.pad(T,CH[ch],dur,0.5);
      for(let k=0;k<4;k++){ const b=b0+k; if(k%2===0) K(b,0.85); else I.snare(at(b),0.5); I.hat(at(b+0.5),0.9); I.bass(at(b+0.5),ROOT[ch]+12,0.22,0.8);
        for(let s=0;s<4;s++){ const n=CH[ch][(k*4+s)%CH[ch].length]+12+((s===3)?12:0); I.arp(at(b+s/4),n,0.8); } } }
    if(sc==='wafer'){ I.pad(T,CH[ch],dur,0.6);
      for(let k=0;k<4;k++){ const b=b0+k, lb=b-segOf('wafer').b0; if(lb>=4) K(b,0.75); I.hat(at(b+0.5),0.7); if(lb>=8) I.bass(at(b+0.5),ROOT[ch]+12,0.22,0.75);
        if(lb>=12) for(let s=0;s<2;s++) I.arp(at(b+s/2),CH[ch][(k*2+s)%CH[ch].length]+24,0.6); } }
    if(sc==='expose'){ const lb0=b0-segOf('expose').b0;
      if(lb0<48){ I.chord(T,CH[ch],dur,1); for(let k=0;k<4;k++){ const b=b0+k, lb=lb0+k; K(b,1); I.hat(at(b+0.5),1,1); if(lb>=11) { I.hat(at(b+0.25),0.5); I.hat(at(b+0.75),0.5); }
          if(k%2===1) I.snare(at(b),lb>=36?0.9:0.6); I.bass(at(b+0.5),ROOT[ch]+12,0.24,1); I.bass(at(b+0.75),ROOT[ch]+24,0.12,0.5); } }
      else { I.pad(T,CH[ch],dur,1); I.bass(T,ROOT[ch]+12,dur*0.9,0.8); } }
    if(sc==='source'){ const lb0=b0-segOf('source').b0;
      if(lb0>=SO.swap-1 && lb0<SO.swap+3){ I.pad(T,CH[ch],dur,0.9); }               // a bar with no drums before the "3 nm" twist
      else { I.chord(T,CH[ch],dur,0.8); for(let k=0;k<4;k++){ const b=b0+k, lb=lb0+k; if(k%2===0) K(b,0.95); else I.snare(at(b),0.7);
          I.hat(at(b+0.5),0.9); I.bass(at(b+0.5),ROOT[ch]+12,0.22,0.9); if(lb>=SO.drops && lb<SO.one) for(let s=0;s<4;s++) I.hat(at(b+s/4),0.35); } } }
    if(sc==='print'){ const lb0=b0-segOf('print').b0;
      I.chord(T,CH[ch],dur,lb0<8?1:0.8); I.pad(T,CH[ch],dur,0.6);
      for(let k=0;k<4;k++){ const b=b0+k, lb=lb0+k; if(lb<24){ K(b,lb===0?1:0.9); I.hat(at(b+0.5),0.8,lb<8?1:0); if(k%2===1) I.snare(at(b),0.65); }
        if(lb<26) I.bass(at(b+0.5),ROOT[ch]+12,0.22,0.85); } }
  }
  // ---------------- picture-driven hits ----------------
  // 01 line: the pencil hops key to key; labels type
  for(const k of [1,2,3]){ I.scratch(at(gB('line',k)),0.9,0.12); I.tick(at(gB('line',k)),2600+k*400,0.6); }
  I.tock(at(gB('line',3)),900,0.5);
  // transitions: the wipe rises through the last beat and lands on the scene's first beat, together with that beat's hit
  for(let i=1;i<SEG.length;i++){ const S=SEG[i], k=S.tr.kind; I.whoosh(at(S.b0),SPB*TR_LEN,k==='scanUp'||k==='iris'||k==='flood',0.8); }
  I.whoosh(at(TOTAL_BEATS),SPB*TR_LEN,1,0.8);                          // the loop: lands on frame 0, on the opening kick
  K(gB('scale',0),0.8); I.thunk(at(gB('scale',0)),0.5);                 // downbeats that had no hit under their wipe
  K(gB('wafer',0),0.85); I.bell(at(gB('wafer',0)),57,0.5);
  // 02 scale: x10, x100, x1 000, x3 000
  SCALE_STEPS.forEach((b,i)=>{ I.ratchet(at(gB('scale',b)),[81,83,88,92][i],1); I.tock(at(gB('scale',b)),500+i*180,0.5); });
  // 02b flash: the light
  I.bell(at(gB('flash',0)),81,1); I.bell(at(gB('flash',0)),76,0.7); I.boom(at(gB('flash',0)),0.7); I.zap(at(gB('flash',1)),0.6);
  // 03 switch: parts land, then the bits play the kick: 1 = kick + bright click, 0 = soft tick
  I.thunk(at(gB('switch',SW.sub)),0.8); I.tock(at(gB('switch',SW.fin)),520,0.8); I.thunk(at(gB('switch',SW.sd)),0.6); I.thunk(at(gB('switch',SW.gate)),1);
  SW.tags.forEach((b,i)=>I.tick(at(gB('switch',b)),2200+i*300,0.5));
  I.scratch(at(gB('switch',SW.twoD)),0.8,0.3); I.scratch(at(gB('switch',SW.oneD)),0.7,0.25);
  for(let i=0;i<SW_NB;i++){ const b=gB('switch',SW.bit0+i); if(SW_BITS[i]){ K(b,0.95); I.click(at(b),0.9,2600); } else { I.click(at(b),0.45,1300); I.hat(at(b),0.4); } }
  [...SW.rowsA,...SW.rowsB].forEach((b,i)=>{ I.ratchet(at(gB('switch',b)),72+i*5,0.9); I.bell(at(gB('switch',b)),84+i*2,0.25); });
  I.thunk(at(gB('switch',SW.design)),0.9); I.click(at(gB('switch',SW.design)),0.8,1800);
  // 04 stack: five floors land (rising), the building, the mask, the set
  ST.layer.forEach((b,k)=>{ I.tock(at(gB('stack',b)),[440,523,659,784,880][k],1); I.thunk(at(gB('stack',b)),0.4); });
  [ST.ground,...ST.floors,ST.roof].forEach((b,i)=>I.tick(at(gB('stack',b)),1800+i*150,0.55));
  [ST.tagWire,ST.tagVia,ST.scale].forEach(b=>I.tick(at(gB('stack',b)),3400,0.4));
  I.bell(at(gB('stack',ST.mask)),69,0.7); [ST.bevel,ST.frame,ST.marks,ST.code].forEach((b,i)=>I.click(at(gB('stack',b)),0.6,2000+i*400));
  for(let i=0;i<10;i++) I.tick(at(gB('stack',ST.rows0+i*ST.rowStep)),2400+i*90,0.45);
  ST.deck.forEach((b,i)=>{ I.scratch(at(gB('stack',b)),0.8,0.07); I.tock(at(gB('stack',b)),1200+i*200,0.35); }); I.bell(at(gB('stack',ST.many)),76,0.6);
  // 05 wafer: sand, the lattice, nine nines, the pull, four cuts, the turn
  for(let k=0;k<6;k++) I.scratch(at(gB('wafer',WF.sand+k*0.5)),0.5,0.05);
  I.sweep(at(gB('wafer',WF.gather))-0.3,0.3,0,0.5); I.bell(at(gB('wafer',WF.lattice)),72,0.8); I.bell(at(gB('wafer',WF.lattice)),79,0.5);
  [0,0.4,0.8,1.2,1.6,2.0,2.4,2.8,3.2,3.6,4.0].forEach((d,i)=>I.ratchet(at(gB('wafer',WF.digits0+d)),79+(i>2?i-2:0),0.8));
  I.riser(at(gB('wafer',WF.ingot))-0.6,at(gB('wafer',WF.ingot))+0.02,0.5); I.thunk(at(gB('wafer',WF.ingot)),0.7);
  WF.cuts.forEach(b=>I.shing(at(gB('wafer',b)),0.9)); I.tick(at(gB('wafer',WF.thick)),3000,0.5);
  I.sweep(at(gB('wafer',WF.flip))-0.25,0.3,1,0.6); I.bell(at(gB('wafer',WF.flip)),69,0.9); I.bell(at(gB('wafer',WF.flip)),76,0.6);
  for(let k=0;k<6;k++) I.tick(at(gB('wafer',WF.grid))+k*0.04,3800,0.25);
  // 06 expose: the column draws, five steps, the beam, 4:1, layers that speed up into 60+
  [EX.src,EX.mask,...EX.lens,EX.wafer].forEach((b,i)=>I.tick(at(gB('expose',b)),2000+i*220,0.6));
  const STEP_SFX=[T=>I.sweep(T,0.35,1,0.45), T=>{ I.zap(T,0.9); I.bell(T,88,0.3); }, T=>I.scratch(T,0.8,0.25), T=>{ I.scratch(T,0.6,0.12); I.thunk(T,0.5); }, T=>I.shing(T,0.7)];
  EX.steps.forEach(([b,i])=>{ if(i>=0) STEP_SFX[i](at(gB('expose',b))); });
  I.riser(at(gB('expose',EX.beam))-0.5,at(gB('expose',EX.beam)),0.4); I.bell(at(gB('expose',EX.ratio)),76,0.7); I.bell(at(gB('expose',EX.ratio))+0.12,64,0.6);
  I.tick(at(gB('expose',EX.print)),3600,0.6);
  EX.layers.forEach((b,i)=>{ const T=at(gB('expose',b)); if(i<2){ I.boom(T,0.6); I.bell(T,69,0.6); } else if(i<14){ I.snare(T,0.45+0.03*i); } else I.ratchet(T,60+Math.floor((i-14)/2),0.55); });
  I.riser(at(gB('expose',43)),at(gB('expose',EX.done))-0.01,0.9); I.crash(at(gB('expose',EX.done)),1); I.boom(at(gB('expose',EX.done)),1); K(gB('expose',EX.done),1);
  I.tick(at(gB('expose',EX.k1000)),3000,0.5); I.tick(at(gB('expose',EX.months)),3300,0.5);
  // 07 source: the wavelength steps up, the mirror, rays, 50 000 hits a second, one company, the "3 nm" twist
  SO.waves.forEach((b,i)=>{ I.bell(at(gB('source',b)),64+i*12,0.6); }); I.boom(at(gB('source',SO.big)),0.6); I.bell(at(gB('source',SO.big)),88,0.5);
  I.sweep(at(gB('source',SO.mirror))-0.2,0.25,1,0.4); I.bell(at(gB('source',SO.rays)),81,0.5);
  for(let b=SO.drops; b<SO.one; b+=0.25) I.zap(at(gB('source',b)),0.22);
  I.tock(at(gB('source',SO.rate)),1400,0.5); SO.film.forEach((b,i)=>I.click(at(gB('source',b)),0.7,1600+i*500));
  I.boom(at(gB('source',SO.one)),0.8); I.bell(at(gB('source',SO.price)),83,0.6); I.bell(at(gB('source',SO.price))+0.1,90,0.4);
  I.sweep(at(gB('source',SO.swap))-0.25,0.3,0,0.5); I.click(at(gB('source',SO.tag3)),0.9,2200); I.tick(at(gB('source',SO.real)),3000,0.6);
  I.scratch(at(gB('source',SO.strike)),1,0.18); I.bell(at(gB('source',SO.name)),76,0.7);
  I.riser(at(gB('source',40)),at(gB('print',0))-0.01,1);
  // 08 print: the peak, the press, three inks, the words
  I.crash(at(gB('print',0)),1.1); I.boom(at(gB('print',0)),1.2);
  for(let i=0;i<36;i++) I.ratchet(at(gB('print',PR.press+i*PR.pressStep)),84-Math.floor(i/3),0.5);
  I.thunk(at(gB('print',PR.press+35*PR.pressStep)),1); I.sweep(at(gB('print',PR.morph))-0.25,0.3,1,0.5);
  I.scratch(at(gB('print',PR.paper)),1,0.2); I.tock(at(gB('print',PR.paper)),660,0.8);
  I.arp(at(gB('print',PR.blue)),76,1.2); I.arp(at(gB('print',PR.blue))+0.12,81,1); I.click(at(gB('print',PR.blue)),0.7,2400);
  I.bell(at(gB('print',PR.light)),81,1); I.zap(at(gB('print',PR.light)),0.5);
  PR.words.forEach((b,i)=>I.ratchet(at(gB('print',b)),69+i*2,0.8));
  I.tick(at(gB('print',PR.follow)),2800,0.5); I.tick(at(gB('print',PR.next)),3200,0.5);
  I.bell(at(gB('print',24)),69,0.6); I.pad(at(gB('print',24)),CH.Am,at(TOTAL_BEATS)-at(gB('print',24)),0.8);
  // ---------------- the hook, 0–12 s (beats 0–23) ----------------
  // Groove from the first frame: kick on every beat, claps on 2 and 4, a 16th shaker with an offbeat open hat, plucked bass on the
  // offbeats, pumping chords and a 3-3-2 pluck riff. The zoom (×10 … ×3 000) builds with a snare roll and a riser, the drums stop
  // for the last beat of the wipe, and "光" lands as the drop. From beat 24 the bits take over the kick; the shaker carries on.
  { const END=gB('switch',SW.bit0), DROP=gB('flash',0), GAP=DROP-1, BUILD=8;          // beats 24, 12, 11, 8
    const chAt=b=>BARS[Math.floor(b/4)], RIFF=[0,0.75,1.5,2,2.75,3.5];
    const RN={Am:[76,81,84,83,81,76], F:[77,81,84,86,84,81], E:[76,80,83,88,83,80], drop:[76,81,84,88,84,81]};
    I.crash(0,0.6,1.2);
    for(let b0=0; b0<END; b0+=4){ const ch=chAt(b0);
      if(b0===BUILD){                                                                  // the zoom: rising arp, snare roll, riser
        I.chord(at(b0),CH[ch].map(n=>n+12),3*SPB,0.45);
        [64,68,71,76, 68,71,76,80, 71,76,80,83].forEach((n,i)=>I.pluck(at(b0+i/4),n,0.45+0.04*i,0.14,2200+i*380));
        [0,0.5,1,1.5,2,2.25,2.5,2.75].forEach((d,i)=>I.snare(at(b0+d),0.3+0.07*i));
        I.riser(at(b0),at(DROP)-0.01,0.8);
      } else {
        I.chord(at(b0),CH[ch].map(n=>n+12),4*SPB,0.45);
        const notes=b0===DROP?RN.drop:RN[ch], v=b0>DROP?0.55:0.8;                       // softer under the transistor line
        RIFF.forEach((d,i)=>I.pluck(at(b0+d),notes[i],v));
      } }
    for(let b=0;b<END;b++){ if(b===GAP) continue;                                       // the wipe into "光" plays over silence
      const r=ROOT[chAt(b)], build=b>=BUILD&&b<GAP;
      K(b, b===0||b===DROP?1:0.85);
      if(b%2===1 && !build) I.clap(at(b),0.85);
      [[0,0.2],[0.25,0.4],[0.75,0.45]].forEach(([d,v])=>I.hat(at(b+d),v*(build?1.35:1))); I.hat(at(b+0.5),0.7,1);
      I.bassP(at(b+0.5),r+12,0.2,0.9); I.bassP(at(b+0.75),r+24,0.1,0.45); }
    I.stab(at(DROP),[69,72,76,81],1); I.crash(at(DROP),0.9,1.6);
    [15.5,15.75].forEach((b,i)=>I.clap(at(b),0.5+0.2*i));                               // fill into the switch
    [23,23.25,23.5,23.75].forEach((b,i)=>I.snare(at(b),0.35+0.12*i));                   // fill into the bits
    // the bits start on a 0 (no kick): a crash marks the downbeat, and the shaker and a softer backbeat carry the pulse under the bits
    I.crash(at(END),0.5,1.2);
    for(let b=END;b<gB('stack',0);b++){ [[0.25,0.3],[0.75,0.34]].forEach(([d,v])=>I.hat(at(b+d),v)); if(b%2===1) I.clap(at(b),0.6); }
  }
  for(const [k,v] of kickV){ const T=k/SR; I.kick(T,v); kickT.push(T); }
  // chords duck under every kick
  kickT.sort((a,b)=>a-b); for(const T of kickT){ for(const bs of [B.chord,B.pad]){ const g0=bs.gain.value; bs.gain.setValueAtTime(g0,T); bs.gain.linearRampToValueAtTime(g0*0.45,T+0.01); bs.gain.linearRampToValueAtTime(g0,T+0.2); } }
  const buf=await ac.startRendering();
  // 16-bit WAV
  const L=buf.getChannelData(0), R=buf.getChannelData(1), n=L.length, ab=new ArrayBuffer(44+n*4), dv=new DataView(ab);
  const ws=(o,s)=>{ for(let i=0;i<s.length;i++) dv.setUint8(o+i,s.charCodeAt(i)); };
  ws(0,'RIFF'); dv.setUint32(4,36+n*4,true); ws(8,'WAVE'); ws(12,'fmt '); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,2,true);
  dv.setUint32(24,SR,true); dv.setUint32(28,SR*4,true); dv.setUint16(32,4,true); dv.setUint16(34,16,true); ws(36,'data'); dv.setUint32(40,n*4,true);
  let peak=0; for(let i=0;i<n;i++){ peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i])); }
  const sc=peak>0.98?0.98/peak:1;
  for(let i=0;i<n;i++){ dv.setInt16(44+i*4,Math.round(clamp(L[i]*sc,-1,1)*32767),true); dv.setInt16(46+i*4,Math.round(clamp(R[i]*sc,-1,1)*32767),true); }
  const bytes=new Uint8Array(ab); let bin=''; for(let i=0;i<bytes.length;i+=0x8000) bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return {b64:btoa(bin), peak, kicks:kickT.length};
};
