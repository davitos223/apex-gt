# Builds Porsche 911 GT3 R engine loops from two onboard recordings (decoded to .npy at 32 kHz by
# Blender's aud module, see README). Picks on-throttle stretches near each target rpm, flattens
# their pitch with a fine harmonic track and crossfades them into seamless loops.
import numpy as np, scipy.signal as s, scipy.io.wavfile as w
from pathlib import Path
r = 32000
src = Path('porsche-src/audio'); out = Path('public/gt3r'); out.mkdir(parents=True, exist_ok=True)
rec = {n: np.load(src / f'{n}.npy') for n in ['spa', 'rbr']}
trk = {n: np.load(src / f'{n}_track.npy') for n in rec}
orders = np.array([1.5, 3, 4.5, 6, 7.5, 9, 12])

def fine(x, centre, rpm, span=.1):
    a = x[centre - 4096:centre + 4096] * np.hanning(8192); p = np.abs(np.fft.rfft(a, r))
    g = np.arange(rpm * (1 - span), rpm * (1 + span), 2.0)
    idx = np.rint(g[:, None] * orders / 60).astype(int)
    sc = np.log1p(p[idx] / (np.median(p[60:3000]) + 1e-9)).sum(1)
    return g[sc.argmax()], sc.max()

def pick(target, rising=True, length=.9):
    best = None
    for n, t in trk.items():
        rpm = t[:, 1]; d = np.gradient(rpm) * 10   # rpm per second
        for i in range(2, len(t) - 12):
            seg = rpm[i:i + 9]
            if abs(seg.mean() / target - 1) > .04 or seg.std() / seg.mean() > .05: continue
            slope = d[i:i + 9].mean()
            if rising and not (200 < slope < 2600): continue
            if not rising and not (-2600 < slope < -200): continue
            score = t[i:i + 9, 2].mean() + (2 if n == 'spa' else 0) - abs(slope) / 900
            if best is None or score > best[0]: best = (score, n, t[i, 0])
    return best

def verify(z, target):
    # the engine cycle (two revolutions) repeats every 120/rpm s: find which candidate rpm the loop
    # really repeats at, then refine it. Harmonic trackers can lock 1.5x off on a flat-six.
    F = np.fft.rfft(z - z.mean(), 2 * len(z)); ac = np.fft.irfft(F * np.conj(F))[:len(z)]; ac /= ac[0]
    def score(rpm): i = r * 120 / rpm; return ac[int(i * .97):int(i * 1.03) + 1].max()
    best = max([target * k for k in (2 / 3, 1, 1.5)], key=score)
    lags = np.arange(int(r * 120 / best * .97), int(r * 120 / best * 1.03) + 1)
    return r * 120 / lags[np.argmax(ac[lags])]

def build(name, target, rising=True, length=.9):
    got = pick(target, rising, length)
    if got is None: print(name, 'no clean stretch near', target); return None
    sc, n, t0 = got; x = rec[n]
    x = s.sosfilt(s.butter(3, 45, 'highpass', fs=r, output='sos'), x)
    a, b = int(t0 * r), int((t0 + length) * r)
    times = np.arange(a, b, 640); fit = []; ref = target
    for c in times:
        f, _ = fine(x, c, ref); fit.append(f); ref = f
    fit = s.savgol_filter(fit, 9, 2) if len(fit) > 9 else np.array(fit)
    rate = np.interp(np.arange(a, b), times, fit) / target
    ph = np.cumsum(rate); y = np.interp(np.arange(int(ph[-1])), ph, x[a:b])
    # loop: find a matching point one engine-cycle multiple from the end and crossfade
    n_x = int(.08 * r); period = r * 120 / target; best = (-9, 0)
    for k in range(2, 14):
        c = round(len(y) - n_x - k * period)
        for j in range(c - 12, c + 13):
            if j < .55 * len(y) or j + n_x > len(y): continue
            cor = np.dot(y[:n_x], y[j:j + n_x]) / (np.linalg.norm(y[:n_x]) * np.linalg.norm(y[j:j + n_x]) + 1e-9)
            if cor > best[0]: best = (cor, j)
    j = best[1]; u = np.linspace(0, np.pi / 2, n_x)
    z = y[:j].copy(); z[:n_x] = y[j:j + n_x] * np.cos(u) + y[:n_x] * np.sin(u)
    z = np.tanh(z * .3 / np.std(z))   # tame the clipped mastering a little and level the bank
    true = verify(z, target)
    w.write(out / f'{name}.wav', r, (z * 30000).astype('int16'))
    print(f'{name}: measured {true:.0f} rpm', end='  ')
    return true
    print(f'{name:6} {target:5} rpm  from {n} {t0:7.1f}s  {"on" if rising else "off"} throttle  pitch {fit.min():.0f}-{fit.max():.0f}  loop {len(z)/r:.2f}s match {best[0]:.2f}')

import json
bank = {}
for k, rpm in enumerate(range(2400, 9400, 500)):
    v = build('s%d' % k, rpm)
    if v: bank['s%d' % k] = round(v)
bank['lift'] = round(build('lift', 6000, rising=False))
json.dump(bank, open(out / 'bank.json', 'w')); print(bank)
# upshift: biggest one-frame rpm drop from high revs in the cleaner recording
t = trk['spa']; d = np.diff(t[:, 1]); i = int(np.argmin(np.where(t[:-1, 1] > 7000, d, 0)))
x = rec['spa']; a = int((t[i, 0] - .05) * r); y = x[a:a + int(.3 * r)].copy(); m = int(.03 * r)
y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m)
w.write(out / 'shift.wav', r, (np.tanh(y * .3 / np.std(y)) * 30000).astype('int16')); print('shift  at', round(t[i, 0], 1), 's, drop', round(-d[i]))
