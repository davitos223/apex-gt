# Offline A/B: render the game's Porsche mix (same layering as raceaudio.js) along a real rpm trace
# from the Suzuka onboard, next to the real audio of that stretch.
import numpy as np, scipy.io.wavfile as w, scipy.signal as s, sys
r = 32000; t0, t1 = float(sys.argv[1]), float(sys.argv[2]); outdir = sys.argv[3]
tr = np.load('porsche-src/audio/suzuka_true.npy'); x = np.load('porsche-src/audio/suzuka.npy')
T, RPM = tr[:, 0], tr[:, 1]
layers = [('on0', 4018), ('on2', 5171), ('on4', 6383), ('on5', 6947), ('on6', 7557), ('on7', 8192), ('on8', 8799)]
bank = {n: w.read(f'public/gt3r/{n}.wav')[1] / 32768. for n, _ in layers}
N = int((t1 - t0) * r); tt = t0 + np.arange(N) / r
rpm = s.savgol_filter(np.interp(tt, T, RPM), 2001, 2)
out = np.zeros(N); phase = {n: 0. for n in bank}
lo_r = np.array([v for _, v in layers])
for i0 in range(0, N, 256):
    R = rpm[i0]; i = 1
    while i < len(layers) - 1 and R > layers[i][1]: i += 1
    (a, la), (b, hb) = layers[i - 1], layers[i]
    u = np.clip(np.log(max(R, 1) / la) / np.log(hb / la), 0, 1)
    for name, ref, g in [(a, la, np.cos(u * np.pi / 2)), (b, hb, np.sin(u * np.pi / 2))]:
        rate = np.clip(R / ref, .2, 1.7); L = len(bank[name])
        idx = (phase[name] + rate * np.arange(256)) % L
        out[i0:i0 + 256] += g * np.interp(idx, np.arange(L), bank[name])[:len(out[i0:i0 + 256])]
        phase[name] = (phase[name] + rate * 256) % L
real = x[int(t0 * r):int(t0 * r) + N]
norm = lambda y: (y / np.percentile(np.abs(y), 99.5) * .7).clip(-1, 1)
w.write(f'{outdir}/porsche_game.wav', r, (norm(out) * 32000).astype('int16'))
w.write(f'{outdir}/porsche_real.wav', r, (norm(real) * 32000).astype('int16'))
# spectral comparison: average log spectrum in octave-ish bands
def bands(y):
    f, P = s.welch(y, r, nperseg=4096); edges = [40, 80, 160, 320, 640, 1280, 2560, 5120, 10000]
    return np.array([10 * np.log10(P[(f >= a) & (f < b)].mean()) for a, b in zip(edges, edges[1:])]), edges
g, e = bands(norm(out)); q, _ = bands(norm(real))
print('rpm range', rpm.min().round(), '-', rpm.max().round())
for k in range(len(g)): print(f'{e[k]:5}-{e[k+1]:5} Hz  game {g[k]-g.max():6.1f} dB  real {q[k]-q.max():6.1f} dB  diff {g[k]-g.max()-(q[k]-q.max()):+5.1f}')
