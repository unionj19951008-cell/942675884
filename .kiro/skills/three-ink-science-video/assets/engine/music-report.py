# PYTHONPATH=.tools/py python3 src/music-report.py a.wav [b.wav ...]
# Per-section numbers for comparing mixes: momentary loudness (ffmpeg ebur128), onsets per second (spectral flux peaks),
# spectral centroid, and the share of energy in the 150-500 Hz band (where a mix turns muddy and heavy).
import sys, struct, subprocess, re
import numpy as np

FF = '.tools/ffmpeg'
# Sections come from src/timeline.js: the first 12 s in 4 s windows (the hook rule is checked there), then one row per scene.
# (This used to be a hard-coded list from the chip film; on a new film every later row came out as nan.)
def sections():
    import json
    js = "const T=require('./src/timeline.js');console.log(JSON.stringify(T.SEG.map(s=>[s.b0*T.SPB,(s.b0+s.nb)*T.SPB,s.scene])))"
    seg = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    out = []
    for a, b, name in seg:
        if a < 12:
            for k, x in enumerate(np.arange(a, min(b, 12), 4)): out.append((x, min(x + 4, b, 12), f'{name} {chr(97 + k)}'))
            if b > 12: out.append((12, b, f'{name} {chr(97 + int(np.ceil((min(b, 12) - a) / 4)))}'))
        else: out.append((a, b, name))
    return out
SECTIONS = sections()

def wav(p):
    d = open(p, 'rb').read(); i = 12
    while i < len(d):
        cid = d[i:i+4]; n = struct.unpack('<I', d[i+4:i+8])[0]
        if cid == b'data': return np.frombuffer(d[i+8:i+8+n], '<i2').reshape(-1, 2).astype(np.float64) / 32768
        i += 8 + n + (n & 1)

def momentary(p):
    e = subprocess.run([FF, '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    t, m = [], []
    for line in e.splitlines():
        r = re.search(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)', line)
        if r: t.append(float(r.group(1))); m.append(float(r.group(2)) if r.group(2) != '-inf' else -120.0)
    return np.array(t), np.array(m)

def analyse(p):
    x = wav(p).mean(1); sr = 48000; n = 2048; hop = 512
    win = np.hanning(n); frames = (len(x) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
    S = np.abs(np.fft.rfft(x[idx] * win, axis=1)); f = np.fft.rfftfreq(n, 1 / sr); ft = (np.arange(frames) * hop + n / 2) / sr
    P = S ** 2
    cent = (P * f).sum(1) / (P.sum(1) + 1e-12)
    mud = P[:, (f >= 150) & (f < 500)].sum(1) / (P.sum(1) + 1e-12)
    flux = np.maximum(0, np.diff(np.log1p(S * 50), axis=0)).sum(1); flux = np.r_[0, flux]
    # peaks above a moving median, at least 60 ms apart
    k = 21; pad = np.pad(flux, k, mode='edge'); med = np.array([np.median(pad[i:i + 2 * k + 1]) for i in range(len(flux))])
    thr = med * 1.5 + flux.std() * 0.25; on = []; last = -1e9
    for i in range(1, len(flux) - 1):
        if flux[i] > thr[i] and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1] and ft[i] - last > 0.06: on.append(ft[i]); last = ft[i]
    return ft, cent, mud, np.array(on), P.sum(1)

def report(p):
    t, m = momentary(p); ft, cent, mud, on, pw = analyse(p)
    print(f'\n== {p}')
    print(f'{"section":10s} {"time":>9s} {"M LUFS":>7s} {"onsets/s":>8s} {"centroid":>8s} {"150-500Hz":>9s}')
    for a, b, name in SECTIONS:
        sm = (t > a + 0.4) & (t <= b); sf = (ft >= a) & (ft < b); w = pw[sf]
        L = 10 * np.log10(np.mean(10 ** (m[sm] / 10)) + 1e-12)
        c = (cent[sf] * w).sum() / w.sum(); md = (mud[sf] * w).sum() / w.sum()
        no = ((on >= a) & (on < b)).sum() / (b - a)
        print(f'{name[:10]:10s} {a:4.0f}-{b:<4.0f} {L:7.1f} {no:8.1f} {c:7.0f}Hz {100 * md:8.0f}%')
    return t, m

if __name__ == '__main__':
    for p in sys.argv[1:]: report(p)
