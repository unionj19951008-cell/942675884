// ===========================================================================
// Historical map layer: loads the scans, draws Snow's Map 1 as a deep zoom in any ink, plus shared props
// (hand pump, epidemic curve, cross-section). Loaded after lib.js + timeline.js, before scenes.js.
// Coordinates: Map 1 is addressed in "map px" = pixels of the 1400 x 1313 preview (MAPDATA.crops boxes).
// ===========================================================================
const IMG = {}, TINT = {};
const IMG_LIST = ['snow-full', 'snow-cluster', 'snow-pump', 'snow-brewery', 'inquiry-full', 'inquiry-boundary',
  'reynolds-soho', 'reynolds-soho-hampstead', 'daily-table-september', 'john-snow-portrait',
  'snow-full-ink', 'snow-cluster-ink', 'snow-pump-ink', 'snow-brewery-ink', 'reynolds-soho-hampstead-ink', 'daily-table-september-ink'];
function loadImg(n) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); };
    im.onerror = () => rej(new Error('image ' + n)); im.src = '../assets/' + n + (n.endsWith('-ink') ? '.png' : '.jpg'); });
}
// an ink image (white on transparent) recoloured once and cached
function tinted(n, color) {
  const k = n + color; if (TINT[k]) return TINT[k];
  const im = IMG[n], c = mk(im.width, im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return (TINT[k] = c);
}
const MAPS_READY = Promise.all(IMG_LIST.map(loadImg)).then(() => {
  for (const n of IMG_LIST) if (n.endsWith('-ink')) { tinted(n, C.white); tinted(n, C.cyan); }
});

// ---------- views: map px -> screen px ----------
const PLATE = { x: SAFE.x0, y: SAFE.y0, w: SAFE.x1 - SAFE.x0, h: SAFE.y1 - SAFE.y0 };
const view = (cx, cy, s, sx = 540, sy = 810) => ({ cx, cy, s, sx, sy, P: (x, y) => [sx + (x - cx) * s, sy + (y - cy) * s] });
const vlerp = (a, b, k) => view(lerp(a.cx, b.cx, k), lerp(a.cy, b.cy, k), Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)), lerp(a.sx, b.sx, k), lerp(a.sy, b.sy, k));
// chain of views, each move landing on its beat: [[beat, view], ...]
function viewAt(lt, keys, w = 16) { let v = keys[0][1]; for (let i = 1; i < keys.length; i++) v = vlerp(v, keys[i][1], on(lt, keys[i][0], w)); return v; }

const MAPC = mk(), mgc = MAPC.getContext('2d');
// Map 1 in one ink, clipped to rect r: lowest resolution first, sharper crops on top where they cover the view.
// paper: the scan multiplied onto the paper; blueprint / hologram: the ink version recoloured.
const SNOW_LAYERS = [['snow-full', 0], ['snow-cluster', 1.2], ['snow-brewery', 3], ['snow-pump', 3]];
function drawLayers(stage, v, layers, boxes, r, o = {}) {
  const g = mgc; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  const paper = stage === 'paper', col = stage === 'hologram' ? C.cyan : C.white;
  for (const [n, minS] of layers) {
    if (v.s < minS) continue;
    const [x0, y0, x1, y1] = boxes[n], a = v.P(x0, y0), b = v.P(x1, y1);
    if (b[0] < r.x || a[0] > r.x + r.w || b[1] < r.y || a[1] > r.y + r.h) continue;
    if (paper) { g.fillStyle = '#fff'; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.drawImage(IMG[n], a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    else { g.clearRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.drawImage(tinted(n + '-ink', col), a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  }
  g.restore();
  return MAPC;
}
// draw the layer canvas onto the frame (optionally squeezed into another rect, for zoom-outs and insets)
function putLayers(g, stage, r, o = {}) {
  const d = o.to || r;
  g.save(); g.globalAlpha = o.alpha ?? 1; if (stage === 'paper') g.globalCompositeOperation = 'multiply';
  if (o.tilt != null) { // the map plane falls back around the ground line y = o.ground: rows squeeze toward it
    g.translate(0, o.ground); g.scale(1, o.tilt); g.translate(0, -o.ground);
  }
  g.drawImage(MAPC, r.x, r.y, r.w, r.h, d.x, d.y, d.w, d.h); g.restore();
}
function snowMap(g, stage, v, r = PLATE, o = {}) { drawLayers(stage, v, SNOW_LAYERS, MAPDATA.crops, r, o); putLayers(g, stage, r, o); }
// the 1855 inquiry map (its own preview coordinates, 1400 x 1300)
const INQ_BOX = { 'inquiry-full': [22, 14, 1378, 1290], 'inquiry-boundary': [430, 300, 1130, 920] };
function inquiryMap(g, v, r = PLATE, o = {}) { drawLayers('paper', v, [['inquiry-full', 0], ['inquiry-boundary', 1.2]], INQ_BOX, r, o); putLayers(g, 'paper', r, o); }
// any single image fitted into rect d (paper: multiplied)
function plate(g, stage, n, d, o = {}) {
  g.save(); g.globalAlpha = o.alpha ?? 1; g.beginPath(); g.rect(o.clip ? o.clip.x : d.x, o.clip ? o.clip.y : d.y, o.clip ? o.clip.w : d.w, o.clip ? o.clip.h : d.h); g.clip();
  if (stage === 'paper') { g.globalCompositeOperation = 'multiply'; g.drawImage(IMG[n], d.x, d.y, d.w, d.h); }
  else g.drawImage(tinted(n + '-ink', stage === 'hologram' ? C.cyan : C.white), d.x, d.y, d.w, d.h);
  g.restore();
}
// a thin double frame round a rect, in the current ink
function frameRect(stage, r, o = {}) {
  const a = o.alpha ?? 0.8;
  L(stage, rectPts(r.x, r.y, r.w, r.h), { w: 2.2, closed: true, alpha: a, seed: 31, core: false });
  L(stage, rectPts(r.x - 7, r.y - 7, r.w + 14, r.h + 14), { w: 1, closed: true, alpha: a * 0.6, seed: 32, core: false });
}

// ---------- the 578 deaths ----------
const DEATHS = MAPDATA.deaths;
// light the first n deaths (order: HistData case order, which is random) as dots
function deathDots(g, v, n, color, r = 2.6, o = {}) {
  g.save(); if (o.clip) { g.beginPath(); g.rect(o.clip.x, o.clip.y, o.clip.w, o.clip.h); g.clip(); }
  g.fillStyle = color; g.globalAlpha = o.alpha ?? 1; g.beginPath();
  const idx = o.idx || null, N = Math.min(n, idx ? idx.length : DEATHS.length);
  for (let i = 0; i < N; i++) { const [x, y] = DEATHS[idx ? idx[i] : i], p = v.P(x, y); g.moveTo(p[0] + r, p[1]); g.arc(p[0], p[1], r, 0, 6.2832); }
  g.fill(); g.restore();
}
// houses: deaths grouped when within 4.5 map px of a group's first member
const HOUSES = (() => { const H = []; DEATHS.forEach(([x, y], i) => { const h = H.find(h => Math.hypot(h.x - x, h.y - y) < 4.5);
  if (h) h.m.push(i); else H.push({ x, y, m: [i] }); }); return H; })();
const PUMP = MAPDATA.pump, BREWERY = MAPDATA.brewery;
// the brewery block outline on Map 1 (map px; checked against the scan)
const BREWERY_POLY = [[866, 572.4], [903.6, 552.4], [935, 620], [897, 637.6]];
// streets as polylines (HistData, aligned to Map 1)
function streets(stage, v, o = {}) { for (const s of MAPDATA.streets) wire(ctx, s.map(p => v.P(p[0], p[1])), { w: o.w || 1.4, color: o.color, alpha: o.alpha ?? 0.8 }); }

// ---------- hand pump (blueprint / hologram line drawing). Base of the column at (x, y); handle pivot at the top.
// h: {ang (deg, 0 = level, pointing right), off:[dx,dy], alpha}
function handPump(stage, x, y, k = 1, h = { ang: -18, off: [0, 0], alpha: 1 }) {
  const Lw = (pts, w, cl = false, o = {}) => L(stage, pts, { w: w * Math.max(0.7, k), closed: cl, ...o });
  const cw = 34 * k, top = y - 190 * k;
  const body = [[x - cw / 2, y], [x - cw / 2, top + 20 * k], [x + cw / 2, top + 20 * k], [x + cw / 2, y]];
  ctx.save(); ctx.fillStyle = stage === 'hologram' ? C.black : C.blue; ctx.beginPath(); pathOf(body)(ctx); ctx.fill(); ctx.restore();
  if (stage === 'hologram') scanFill(ctx, body, 0.35); else cleanHatch(ctx, body, { angle: 90, gap: 6, alpha: 0.45 });
  Lw(body, 3, true);
  Lw([[x - cw / 2 - 6 * k, top + 20 * k], [x + cw / 2 + 6 * k, top + 20 * k], [x + cw / 2 + 2 * k, top + 6 * k], [x - cw / 2 - 2 * k, top + 6 * k]], 2.6, true); // cap
  Lw([[x - cw / 2, y - 112 * k], [x - cw / 2 - 46 * k, y - 104 * k], [x - cw / 2 - 52 * k, y - 92 * k]], 3);                                   // spout
  Lw([[x - cw / 2 - 10 * k, y], [x + cw / 2 + 10 * k, y]], 3);                                                                              // footing
  if (h && (h.alpha ?? 1) > 0.01) {
    const px = x + cw / 2 + 4 * k + h.off[0], py = top + 12 * k + h.off[1], a = rad(h.ang), len = 130 * k;
    const e = [px + Math.cos(a) * len, py + Math.sin(a) * len];
    Lw([[px - Math.cos(a) * 14 * k, py - Math.sin(a) * 14 * k], e], 5, false, { alpha: h.alpha ?? 1 });
    Lw(circlePts(e[0], e[1], 7 * k, 16), 2.2, true, { alpha: h.alpha ?? 1 });
    Lw(circlePts(px, py, 5 * k, 14), 2, true, { alpha: h.alpha ?? 1 });
  }
}

// ---------- epidemic curve: Snow 1855 table 1, fatal attacks per day, Aug 19 - Sep 30 ----------
const DAYS = MAPDATA.dates;                      // [['1854-08-19', 1], ...]
const DAY = d => DAYS.findIndex(r => r[0] === d);
function curvePts(box, wave = 0) {
  const n = DAYS.length - 1, mx = 143;
  return DAYS.map(([d, a], i) => { let v = a;
    if (wave) { const j = i - DAY('1854-09-08'); if (j > 0) v += wave * 105 * Math.exp(-Math.pow((j - 6) / 3.2, 2)); }  // the hypothetical second wave
    return [box.x + box.w * i / n, box.y + box.h - box.h * 0.92 * v / mx]; });
}
// axis, curve drawn to fraction prog, optional marks
function epiCurve(stage, box, prog, o = {}) {
  const col = STAGE[stage].label, acc = STAGE[stage].accent;
  L(stage, [[box.x, box.y + box.h], [box.x + box.w, box.y + box.h]], { w: 2, color: col, seed: 41 });
  for (const [d, t] of [['1854-08-19', '8.19'], ['1854-09-01', '9.1'], ['1854-09-15', '9.15'], ['1854-09-30', '9.30']]) {
    const x = box.x + box.w * DAY(d) / (DAYS.length - 1);
    L(stage, [[x, box.y + box.h], [x, box.y + box.h + 10]], { w: 1.6, color: col, seed: 42 });
    label(ctx, t, x, box.y + box.h + 36, { size: 20, weight: 700, track: '0.08em', align: 'center', color: col });
  }
  const P = curvePts(box), Lt = polyLen(P);
  if (prog > 0.002) L(stage, subPath(P, 0, Lt * clamp(prog), 3), { w: 4, color: acc, seed: 43 });
  return P;
}

// ---------- cross-section under 40 Broad Street (hologram). Ground line at G, the well under the pump at x = WX.
const SEC = { G: 640, WX: 540, ww: 64, wb: 1250, water: 1090, cp: [300, 470], cpy: [660, 880] };
// st: {well, pool, seep, seep2, dim, pour, pumpCut} each 0..1, t for dash motion
function section(g, st, t = 0) {
  const { G, WX, ww, wb, water, cp, cpy } = SEC;
  // soil: faint scan lines below ground, ground line
  const soil = rectPts(SAFE.x0, G + 8, SAFE.x1 - SAFE.x0, SAFE.y1 - G - 8);
  if (st.well > 0.01) { g.save(); g.globalAlpha = 0.28 * st.well; scanFill(g, soil, 0.02, { pitch: 16 }); g.restore(); }
  if (st.well > 0.01) {
    const d = lerp(G, wb, st.well);
    const shaft = [[WX - ww / 2, G], [WX - ww / 2, d], [WX + ww / 2, d], [WX + ww / 2, G]];
    g.save(); g.fillStyle = C.black; g.beginPath(); pathOf(shaft)(g); g.fill(); g.restore();
    if (d > water) scanFill(g, [[WX - ww / 2, water], [WX - ww / 2, d], [WX + ww / 2, d], [WX + ww / 2, water]], y => 0.6 + 0.3 * Math.sin(y / 22 + t * 5));
    light(g, [[WX - ww / 2, G], [WX - ww / 2, d]], { w: 3 }); light(g, [[WX + ww / 2, G], [WX + ww / 2, d]], { w: 3 });
    if (st.well > 0.99) light(g, [[WX - ww / 2, wb], [WX + ww / 2, wb]], { w: 3 });
    // brick courses on the shaft walls
    for (let y = G + 24; y < d; y += 24) { wire(g, [[WX - ww / 2 - 12, y], [WX - ww / 2, y]], { w: 1.2, color: C.cyan, alpha: 0.6 }); wire(g, [[WX + ww / 2, y], [WX + ww / 2 + 12, y]], { w: 1.2, color: C.cyan, alpha: 0.6 }); }
  }
  if (st.pool > 0.01) {
    const [x0, x1] = cp, y0 = cpy[0], y1 = lerp(cpy[0], cpy[1], st.pool);
    const pit = [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
    g.save(); g.fillStyle = C.black; g.beginPath(); pathOf(pit)(g); g.fill(); g.restore();
    scanFill(g, [[x0, y0 + 70], [x0, y1], [x1, y1], [x1, y0 + 70]], y => 0.42 + 0.22 * Math.sin(y / 18 - t * 4));
    light(g, pit.concat([[x0, y0]]), { w: 3 });
    for (let y = y0 + 18; y < y1; y += 18) { const off = (Math.round(y / 18) % 2) * 14;
      for (let x = x0 + off; x < x1; x += 28) wire(g, [[x, y], [x, y + 8]], { w: 1, color: C.cyan, alpha: 0.45 }); }
    // the crack in the brickwork facing the well
    if (st.pool > 0.99) light(g, [[x1, y0 + 92], [x1 + 8, y0 + 104], [x1 - 2, y0 + 118], [x1 + 9, y0 + 134]], { w: 2.4 });
  }
  const seep = (k, a0, bright) => { if (k <= 0.01) return;
    const P = catmull([[cp[1] + 6, cpy[0] + 112], [cp[1] + 30, cpy[0] + 190], [WX - ww / 2 - 26, water - 150], [WX - ww / 2 + 4, water - 20]], 14), Lt = polyLen(P);
    g.save(); g.setLineDash([3, 11]); g.lineDashOffset = -t * 40 - a0; g.lineCap = 'round';
    g.strokeStyle = bright ? C.white : C.cyan; g.lineWidth = bright ? 5 : 4; g.beginPath(); pathOf(subPath(P, 0, Lt * k), false)(g); g.stroke(); g.restore(); };
  seep(st.seep || 0, 0, false); seep(st.seep2 || 0, 7, true);
  // ground line last, on top of everything it cuts
  light(g, [[SAFE.x0 - 30, G], [SAFE.x1 + 30, G]], { w: 3 });
}
