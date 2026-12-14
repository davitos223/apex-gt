# Ferrari 296 GT3 engine bank from the Paul Ricard onboard (ferrari-src/audio/ricard.npy, 32 kHz mono).
# rpm labels come from ferrari-src/audio/ricard_true.npy (ferrari-src/truerpm.py: audio tracker anchored on
# dash speed x gear readings), so each loop's pitch is known, not guessed.
import numpy as np, scipy.signal as s, scipy.io.wavfile as w, json
from pathlib import Path
r = 32000; src = Path('ferrari-src/audio'); out = Path('public/f296'); out.mkdir(exist_ok=True)
for f in out.glob('*.wav'): f.unlink()
x = s.sosfilt(s.butter(3, 40, 'highpass', fs=r, output='sos'), np.load(src / 'ricard.npy'))
tr = np.load(src / 'ricard_true.npy'); T, OK = tr[:, 0], tr[:, 2] > 0
# fill untrusted frames between trusted ones (within a window) by interpolation
RPM = np.interp(T, T[OK], tr[OK, 1])
slope = np.gradient(RPM) * 10

def fine(c, rpm):
    a = x[c - 4096:c + 4096] * np.hanning(8192); p = np.abs(np.fft.rfft(a, r))
    g = np.arange(rpm * .95, rpm * 1.05, 2.0); idx = np.rint(g[:, None] * np.arange(1, 9) * 3 / 60 / 2).astype(int)
    return g[np.log1p(p[idx] / (np.median(p[60:3000]) + 1e-9)).sum(1).argmax()]

def pick(target, on, used):
    best = None
    for i in range(3, len(T) - 22):
        seg = RPM[i:i + 12]
        ok = OK[i:i + 12]
        if ok.mean() < .6 or not ok[0] or abs(seg[ok].mean() / target - 1) > .035: continue
        seg = seg[ok]
        sl = (seg[-1] - seg[0]) / 1.2
        if on and not (-50 < sl < 2500): continue
        if not on and not (-2500 < sl < -100): continue
        if any(abs(T[i] - u) < 3 for u in used): continue
        sc = -abs(seg.mean() / target - 1) * 10 - abs(sl) / 4000
        if best is None or sc > best[0]: best = (sc, i)
    return best

def build(name, target, on=True, used=[]):
    got = pick(target, on, used)
    if not got: print(name, 'none near', target); return None
    i = got[1]; used.append(T[i]); a, b = int(T[i] * r), int((T[i] + 1.2) * r)
    times = np.arange(a, b, 640); fit = []
    for c in times: fit.append(fine(c, np.interp(c / r, T, RPM)))
    fit = s.savgol_filter(fit, 9, 2); ref = float(np.median(fit))
    ph = np.cumsum(np.interp(np.arange(a, b), times, fit) / ref); y = np.interp(np.arange(int(ph[-1])), ph, x[a:b])
    n_x = int(.15 * r); per = r * 120 / ref; bestc = (-9, 0)
    for k in range(2, 120):
        c0 = round(len(y) - n_x - k * per)
        for j in range(c0 - 12, c0 + 13):
            if j < .55 * len(y) or j + n_x > len(y): continue
            cor = np.dot(y[:n_x], y[j:j + n_x]) / (np.linalg.norm(y[:n_x]) * np.linalg.norm(y[j:j + n_x]) + 1e-9)
            if cor > bestc[0]: bestc = (cor, j)
    j = bestc[1]; u = np.linspace(0, np.pi / 2, n_x); z = y[:j].copy(); z[:n_x] = y[j:j + n_x] * np.cos(u) + y[:n_x] * np.sin(u)
    z = z / np.max(np.abs(z)) * .8   # true peak: the old 99.5th-percentile scaling hard-clipped the loudest peaks
    w.write(out / f'{name}.wav', r, (np.clip(z, -1, 1) * 30000).astype('int16'))
    print(f'{name:5} {ref:5.0f} rpm  at {T[i]:6.1f}s  loop {len(z)/r:.2f}s seam {bestc[0]:.2f}')
    return round(ref)

bank = {}
for k, target in enumerate([5200, 5500, 6300, 6700, 7000, 7300]):
    v = build('on%d' % k, target)
    if v: bank['on%d' % k] = v
for k, target in enumerate([5400, 6500, 7200]):
    v = build('off%d' % k, target, on=False)
    if v: bank['off%d' % k] = v
# upshift: a sharp rpm drop from high revs
d = np.diff(RPM); i = int(np.argmin(np.where((RPM[:-1] > 6900) & OK[:-1], d, 0))); a = int((T[i] - .03) * r)
y = x[a:a + int(.3 * r)].copy(); m = int(.02 * r); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m)
w.write(out / 'shift.wav', r, (y / np.max(np.abs(y)) * .8 * 30000).astype('int16'))
print(json.dumps(bank))
