# Post-process the Porsche loops: measure each loop's true engine-cycle frequency (harmonic share
# search around its label), relabel, then keep the engine harmonics and turn the noise between
# them (rain, wind, mic clipping from the onboard) down ~15 dB. Prints the corrected bank.
import numpy as np, scipy.io.wavfile as w, json, sys
from pathlib import Path
out = Path('public/gt3r'); bank = json.loads(sys.argv[1]); fixed = {}
def share(X, f, f0):
    h = np.zeros_like(f, bool)
    for k in range(1, int(6000 / f0)): h |= np.abs(f - k * f0) < f0 * .06
    band = (f > 40) & (f < 6000); return X[h & band].sum() / X[band].sum(), h
for n, rpm in bank.items():
    r, x = w.read(out / f'{n}.wav'); x = x / 32768.
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / r)
    cands = [rpm * k for k in np.arange(.6, 1.55, .002) if 3000 < rpm * k < 9600]
    scores = [share(X, f, c / 120)[0] for c in cands]; best = cands[int(np.argmax(scores))]
    # prefer the label unless another pitch explains clearly more of the sound
    if max(scores) < share(X, f, rpm / 120)[0] + .08: best = rpm
    S = np.fft.rfft(x); _, h = share(np.abs(S) ** 2, f, best / 120)
    from scipy.ndimage import gaussian_filter1d
    # full harmonic cleaning only below 1 kHz (rumble, wind); above it the flat-six's rasp is broadband,
    # so keep most of it. Then a gentle tilt matching the real car (from tools/porsche_compare.py):
    # 80-160 Hz up ~3 dB, 160-640 Hz down ~3 dB, highs down ~2 dB
    comb = gaussian_filter1d(h.astype(float), 2)
    floor = np.where(f < 1000, .15, .6)
    tilt = 10 ** ((-1 * np.exp(-((np.log2(np.maximum(f, 1) / 115)) ** 2) / .35) - 1 * np.exp(-((np.log2(np.maximum(f, 1) / 320)) ** 2) / .8) + -2 * np.clip((np.log2(np.maximum(f, 1) / 700)) / 2.5, 0, 1)) / 20)
    mask = (comb * (1 - floor) + floor) * tilt
    y = np.fft.irfft(S * mask, len(x)); y = y / np.max(np.abs(y)) * .7
    w.write(out / f'{n}.wav', r, (y * 32000).astype('int16'))
    fixed[n] = round(best); print(f'{n:5} label {rpm} -> {round(best)}  harmonic share {share(X, f, rpm/120)[0]:.2f} -> {max(scores):.2f}')
print(json.dumps(fixed))
