// ===========================================================================
// STARTER soundtrack: Web Audio, rendered offline (48 kHz stereo), 120 BPM, A minor.
// The instrument kit, buses, echo, kick ducking and WAV writer are the ones used for the chip film.
// What you edit for a new film:
//   1. PLAN: per scene an energy level (0-4) and a chord loop (one chord per bar). The first scene must be 3 or 4 (hook rule).
//   2. dropIn: the drums stop for the last beat before that scene and the scene lands with a stab + crash (the "drop").
//   3. picture-driven hits at the bottom: one sound per visible action, scheduled from the scene's beat constants.
// opts.vo = 1 renders the voice version: chords, pads, arps, plucks and bells dip 8 dB under every narration line;
// kick, drums, bass and effects stay, so the beat stays tied to the picture.
// ===========================================================================
const gB=(scene,lb)=>segOf(scene).b0+lb;          // local beat -> global beat
const HZ=n=>440*Math.pow(2,(n-69)/12);              // MIDI note -> Hz
const CH={Am:[57,60,64],F:[53,57,60],C:[48,52,55,60],G:[55,59,62],Dm:[50,53,57],E:[52,56,59],A:[57,61,64]};
const ROOT={Am:33,F:29,C:36,G:31,Dm:38,E:28,A:33};    // bass notes (MIDI), around 55-75 Hz
// energy: 0 breath (pad only) · 1 pulse (kick on 1 and 3, offbeat hat) · 2 groove (+snare, offbeat bass, 8th arp)
//         3 drive (four-on-the-floor, claps, 16th shaker, plucked bass, pluck riff) · 4 peak (+open hats, bass octaves, crash every 4 bars)
const PLAN={
  hook:    {energy:3, chords:['Am','F','E','Am']},
  case:    {energy:3, chords:['Am','F','C','G']},
  map:     {energy:2, chords:['F','G','Am','Am','F','G','E','E']},
  except:  {energy:3, chords:['Am','F','C','G']},
  handle:  {energy:1, chords:['Dm','F','E','E']},
  culprit: {energy:4, chords:['Am','F','C','G'], dropIn:true},
  answer:  {energy:3, chords:['F','G','Am','E']},
  end:     {energy:2, chords:['F','C','G','Am']},
};
const sceneAt=b=>SEG.find(s=>b>=s.b0 && b<s.b0+s.nb)||SEG[SEG.length-1];
const BARS=(()=>{ const s=[]; for(let b0=0;b0<TOTAL_BEATS;b0+=4){ const S=sceneAt(b0), loop=(PLAN[S.scene]||{}).chords||['Am','F','C','G'];
  s.push(loop[Math.floor((b0-S.b0)/4)%loop.length]); } return s; })();
window.renderScore=async(opts={})=>{
  const SR=48000, N=Math.ceil(DURATION*SR), ac=new OfflineAudioContext(2,N,SR), rnd=rng(2024);
  const nb=ac.createBuffer(1,SR*4,SR); { const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=rnd()*2-1; }
  const ir=ac.createBuffer(2,Math.floor(SR*2.2),SR); for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<d.length;i++) d[i]=(rnd()*2-1)*Math.pow(1-i/d.length,3.4)*(i<SR*0.01?i/(SR*0.01):1); }
  const comp=ac.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=3; comp.attack.value=0.004; comp.release.value=0.14; comp.knee.value=8;
  const master=ac.createGain(); master.gain.value=0.8; master.connect(comp); comp.connect(ac.destination);
  master.gain.setValueAtTime(0.8,DURATION-0.04); master.gain.linearRampToValueAtTime(0,DURATION);   // clean loop point
  const verb=ac.createConvolver(); verb.buffer=ir; const vret=ac.createGain(); vret.gain.value=0.3; verb.connect(vret); vret.connect(master);
  const VO=ac.createGain(); VO.connect(master);   // melodic buses pass through VO, which dips under narration in the voice version
  const bus=(g,send=0,pan=0,mel=0)=>{ const n=ac.createGain(); n.gain.value=g; let o=n; if(pan){ const p=ac.createStereoPanner(); p.pan.value=pan; n.connect(p); o=p; } o.connect(mel?VO:master); if(send){ const s=ac.createGain(); s.gain.value=send; o.connect(s); s.connect(verb); } return n; };
  const B={kick:bus(0.95), drum:bus(0.5,0.08), hat:bus(0.22,0,0.18), bass:bus(0.5), chord:bus(0.16,0.55,0,1), arp:bus(0.1,0.45,-0.2,1), pad:bus(0.16,0.7,0,1), sfx:bus(0.34,0.3), bell:bus(0.2,0.8,0.1,1), pluck:bus(0.13,0.2,0.12,1)};
  // tempo-synced echo (dotted 8th) on the hook's plucks
  const dly=ac.createDelay(1); dly.delayTime.value=SPB*0.75; const dfb=ac.createGain(), dsend=ac.createGain(); dfb.gain.value=0.3; dsend.gain.value=0.35;
  const dret=ac.createGain(); dret.gain.value=0.6; const dlp=ac.createBiquadFilter(); dlp.type='lowpass'; dlp.frequency.value=3400; const dhp=ac.createBiquadFilter(); dhp.type='highpass'; dhp.frequency.value=380;
  B.pluck.connect(dsend); dsend.connect(dly); dly.connect(dlp); dlp.connect(dhp); dhp.connect(dfb); dfb.connect(dly); dhp.connect(dret); dret.connect(VO);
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

  // ---------------- arrangement: one energy level per scene ----------------
  const silent=new Set();                              // beats with no drums: the beat before each dropIn scene
  silent.add(7);                                        // the hook's half-beat stop before the drop on beat 8 (the roll plays to 7.5)
  for(const S of SEG) if((PLAN[S.scene]||{}).dropIn && S.b0>0) silent.add(S.b0-1);
  for(let bar=0; bar<BARS.length; bar++){
    const b0=bar*4, S=sceneAt(b0), E=(PLAN[S.scene]||{energy:2}).energy, ch=BARS[bar], T=at(b0), dur=4*SPB, r=ROOT[ch];
    if(E<=1) I.pad(T,CH[ch],dur,0.9); else { I.chord(T,CH[ch].map(n=>n+12),dur,E>=3?0.45:0.6); if(E===2) I.pad(T,CH[ch],dur,0.28); }
    for(let k=0;k<4;k++){ const b=b0+k; if(silent.has(b) || b>=TOTAL_BEATS) continue;
      if(E>=3 || (E>=1 && k%2===0)) K(b, k===0?1:0.85);
      if(E===2 && k%2===1) I.snare(at(b),0.6);
      if(E>=3 && k%2===1) I.clap(at(b),0.85);
      if(E>=1) I.hat(at(b+0.5),0.7,E>=4?1:0);
      if(E>=3) [[0.25,0.35],[0.75,0.4]].forEach(([d,v])=>I.hat(at(b+d),v));
      if(E===2) I.bass(at(b+0.5),r+12,0.22,0.85);
      if(E>=3) I.bassP(at(b+0.5),r+12,0.2,0.9);
      if(E>=4) I.bassP(at(b+0.75),r+24,0.1,0.45);
    }
    if(E>=3){ const tones=[...CH[ch].map(n=>n+12),CH[ch][0]+24];                      // 3-3-2 pluck riff
      [0,0.75,1.5,2,2.75,3.5].forEach((d,i)=>I.pluck(at(b0+d),tones[[0,1,2,3,2,1][i]%tones.length],E>=4?0.65:0.8)); }
    if(E===2) for(let s=0;s<8;s++) I.arp(at(b0+s/2),CH[ch][s%CH[ch].length]+12,0.6);
    if(E>=4 && (b0-S.b0)%16===0) I.crash(T,0.7,1.6);
  }
  I.crash(0,0.6,1.2);                                                                  // frame 0: something hits
  for(const S of SEG){ if(!(PLAN[S.scene]||{}).dropIn) continue; const ch=BARS[Math.floor(S.b0/4)];
    I.stab(at(S.b0),CH[ch].map(n=>n+12).concat(CH[ch][0]+24),1); I.crash(at(S.b0),0.9,1.6); I.boom(at(S.b0),0.8); K(S.b0,1); }
  // transitions: the wipe rises through the last beat and lands on the scene's first beat, with that beat's kick
  for(let i=1;i<SEG.length;i++){ const S=SEG[i]; if(!S.tr) continue; const k=S.tr.kind; I.whoosh(at(S.b0),SPB*TR_LEN,k==='scanUp'||k==='iris'||k==='flood',0.8); }
  I.whoosh(at(TOTAL_BEATS),SPB*TR_LEN,1,0.8);                                          // the loop lands on frame 0

  // ---------------- picture-driven hits (one per visible action, from the scenes' beat constants) ----------------
  // 01 hook: a bar lights on every beat (ratchet up the A minor scale), the build, the half-beat stop, the drop, the flash
  const AM=[69,71,72,74,76,77,79,81];
  HK.count.forEach((b,i)=>{ I.ratchet(at(gB('hook',b)),AM[i],0.8); I.tick(at(gB('hook',b)),2600+i*300,0.5); });
  for(let b=6;b<7.5;b+=0.25) I.snare(at(gB('hook',b)),0.25+0.45*(b-6)/1.5);
  for(let k=0;k<6;k++) I.arp(at(gB('hook',6+k/4)),64+[0,3,7,12,15,19][k],0.7);
  I.stab(at(gB('hook',HK.punch)),[69,72,76,81],1); I.crash(at(gB('hook',HK.punch)),0.9,1.6); I.boom(at(gB('hook',HK.punch)),0.8); K(gB('hook',HK.punch),1);
  HK.search.forEach((b,i)=>I.scratch(at(gB('hook',b)),0.8,0.1));
  I.whoosh(at(gB('hook',HK.flash)),SPB*0.5,1,0.7); I.zap(at(gB('hook',HK.flash)),0.7); I.bell(at(gB('hook',HK.flash)),81,0.7);
  I.whoosh(at(gB('hook',HK.back+0.5)),SPB*0.5,0,0.6); I.scratch(at(gB('hook',HK.q)),0.9,0.16); I.tock(at(gB('hook',HK.q)),640,0.7);
  // 02 case
  I.scratch(at(gB('case',CS.ring)),0.9,0.3); I.thunk(at(gB('case',CS.count)),0.8);
  for(let k=0;k<4;k++) I.ratchet(at(gB('case',CS.count)+k*0.25),69+k*3,0.6);
  I.sweep(at(gB('case',CS.stink)),SPB*1.5,1,0.35); I.tock(at(gB('case',CS.snow)),700,0.8); I.bell(at(gB('case',CS.water)),76,0.6);
  // 03 map: one pencil scratch per door, the waves ratchet up, the zoom and the circle
  MP.hop.forEach((b,i)=>{ I.scratch(at(gB('map',b)),0.8,0.09); I.tick(at(gB('map',b)),2400+(i%4)*300,0.5); });
  MP.waves.forEach((b,i)=>I.ratchet(at(gB('map',b)),AM[i],0.7));
  I.sweep(at(gB('map',MP.zoom)),SPB,0,0.4); I.scratch(at(gB('map',MP.ring)),1,0.3); I.thunk(at(gB('map',MP.ring+0.5)),0.7);
  // 04 exceptions
  I.click(at(gB('except',EX.brew)),0.8,2200); for(let k=0;k<4;k++) I.ratchet(at(gB('except',EX.count)+k*0.25),72+k*2,0.7);
  I.tock(at(gB('except',EX.none)),520,0.9); I.click(at(gB('except',EX.well)),0.8,3000);
  I.sweep(at(gB('except',EX.far)),SPB*1.2,0,0.45); I.tick(at(gB('except',EX.path)),2000,0.5);
  for(let b=EX.bucket;b<EX.died;b+=2) I.tock(at(gB('except',b)),880,0.35);
  I.thunk(at(gB('except',EX.died)),1);
  // 05 handle
  I.tick(at(gB('handle',HD.said)),3000,0.5); I.tick(at(gB('handle',HD.day2)),3400,0.5); I.ratchet(at(gB('handle',HD.lift)),69,0.8);
  I.thunk(at(gB('handle',HD.off)),1); I.shing(at(gB('handle',HD.off)),0.5); I.sweep(at(gB('handle',HD.up)),SPB,1,0.35);
  I.riser(at(gB('handle',HD.curve)),at(gB('handle',HD.peak)),0.4); I.bell(at(gB('handle',HD.peak)),81,0.6); I.click(at(gB('handle',HD.fall)),0.9,2000);
  I.tock(at(gB('handle',HD.q)),440,0.9);
  // 06 underground (the drop lands on the scan)
  I.tick(at(gB('culprit',CU.refute)),2800,0.5); I.tick(at(gB('culprit',CU.who)),3200,0.5); I.zap(at(gB('culprit',CU.src)),0.6); I.bell(at(gB('culprit',CU.baby)),76,0.5);
  I.sweep(at(gB('culprit',CU.tilt)),SPB,0,0.5); I.boom(at(gB('culprit',CU.well)),0.6); I.thunk(at(gB('culprit',CU.pool)),0.8);
  for(let k=0;k<5;k++) I.tick(at(gB('culprit',CU.seep)+k*0.5),1800-k*120,0.4);
  I.zap(at(gB('culprit',CU.dist)),0.7);
  // 07 second wave
  I.tick(at(gB('answer',AN.day)),3000,0.5); I.shing(at(gB('answer',AN.nohandle)),0.5); I.tock(at(gB('answer',AN.dad)),660,0.7);
  for(let k=0;k<9;k++) I.tick(at(gB('answer',AN.pour)+k/3),1500+(k%3)*200,0.4);
  I.sweep(at(gB('answer',AN.shrink)),SPB,1,0.35); I.riser(at(gB('answer',AN.wave)),at(gB('answer',AN.cross)),0.4);
  I.shing(at(gB('answer',AN.cross)),0.6); I.bell(at(gB('answer',AN.check)),81,0.8);
  // 08 method
  I.sweep(at(gB('end',EN.zoom)),SPB,0,0.35); I.scratch(at(gB('end',EN.dotted)),0.8,0.2); I.scratch(at(gB('end',EN.ring)),0.9,0.3);
  I.sweep(at(gB('end',EN.up)),SPB,1,0.3); EN.panels.forEach((b,i)=>{ I.thunk(at(gB('end',b)),0.7); I.bell(at(gB('end',b)),[72,76,81][i],0.5); });
  I.scratch(at(gB('end',EN.today)),0.8,0.4); [0,0.5,1].forEach((d,i)=>I.click(at(gB('end',EN.trick+d)),0.7,2000+i*400));
  I.tock(at(gB('end',EN.next)),700,0.7); I.bell(at(gB('end',EN.wash)),76,0.6);

  // ---------------- voice version: melodic buses dip 8 dB under each narration line ----------------
  if(opts.vo) for(const c of CUES){ VO.gain.setTargetAtTime(0.4,Math.max(0,c.start-0.12),0.04); VO.gain.setTargetAtTime(1,c.end+0.08,0.12); }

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
