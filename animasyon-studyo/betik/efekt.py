"""Müzik + efekt + karışım. Bütün sesler burada sentezlenir; dışarıdan örnek ya da telifli müzik yok.
Kullanım: python3 betik/efekt.py <bolum>   -> cikti/<bolum>/karisim.wav (olaylar: bolumler/<bolum>/sesler.py)"""
import importlib.util, json, pathlib, sys, wave
import numpy as np
SR = 48000; R = np.random.default_rng(7); K = pathlib.Path(__file__).resolve().parent.parent; ad = sys.argv[1]; C = K / 'cikti' / ad
T = lambda s: np.arange(int(s * SR)) / SR
def suz(x, lo=20, hi=20000): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4)), len(x))
def tepe(x, v=1.0): return x / max(1e-9, np.abs(x).max()) * v
def para(k=1.0, s=0.9): t = T(s); a = sum(g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for f, g, d in [(1318, .5, 16), (2637, .3, 20), (5270, .12, 30)]); u = t - .07; b = np.where(u > 0, sum(g * np.sin(2 * np.pi * f * k * u) * np.exp(-np.maximum(u, 0) * d) for f, g, d in [(1976, .8, 6), (3952, .35, 9), (7120, .12, 16)]), 0); return tepe(a + b)
def kapak(): t = T(.24); return tepe(suz(R.normal(size=len(t)), 150, 1100) * np.exp(-((t - .09) / .045) ** 2) + .9 * np.sin(2 * np.pi * (190 - 420 * (t - .1)) * t) * np.exp(-((t - .13) / .03) ** 2))
def kagit(): t = T(.4); return tepe(suz(R.normal(size=len(t)), 1800, 9000) * np.exp(-t * 11) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 17 * t))) * np.minimum(1, t / .004))
def pat(): t = T(.3); return tepe(np.sin(2 * np.pi * (70 + 110 * np.exp(-t * 40)) * t) * np.exp(-t * 16) + .35 * suz(R.normal(size=len(t)), 500, 5000) * np.exp(-t * 60))
def pop(k=1.0): t = T(.12); return tepe(np.sin(2 * np.pi * (420 * k * t + 900 * k * t * t)) * np.exp(-t * 36))
def bum(): t = T(2.2); return tepe(np.sin(2 * np.pi * (42 * t - 14 * np.exp(-t * 7))) * np.exp(-t * 2.4) + .25 * suz(R.normal(size=len(t)), 60, 700) * np.exp(-t * 6))
def vus(s=.5): t = T(s); return tepe(suz(R.normal(size=len(t)), 300, 3500) * np.sin(np.pi * t / s) ** 2.5)
def ugultu(s): t = T(s); return tepe((sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate([55, 55.4, 82.5, 110.3])) + .5 * suz(R.normal(size=len(t)), 40, 260)) * np.minimum(1, t / .5) * np.minimum(1, (s - t) / .4))
def kalp(): x = np.zeros(int(.5 * SR)); p = pat(); x[:len(p)] += p; i = int(.17 * SR); x[i:i + len(p)] += .6 * p[:len(x) - i]; return tepe(suz(x, 25, 180))
def oda_sesi(s): return tepe(suz(R.normal(size=int(s * SR)), 90, 900))
def tel(f, s=.55): t = T(s); return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (6 + 3.4 * n)) / n for n in range(1, 7)) * np.minimum(1, t / .002)
def muzik(sure, bpm=112):
    n = lambda m: 440 * 2 ** ((m - 69) / 12); v = 60 / bpm / 2; x = np.zeros(int((sure + 1) * SR)); y = [[57, 64, 69, 72, 71, 69, 64, 60], [53, 60, 65, 69, 67, 65, 60, 57], [55, 62, 67, 71, 74, 71, 67, 62], [52, 59, 64, 68, 71, 68, 64, 59]]; i = 0
    while i * v < sure:
        o, j = divmod(i, 8); a = y[o % 4]
        def ekle(z, g, d=0.0): k = int((i * v + d) * SR); z = z[:max(0, len(x) - k)]; x[k:k + len(z)] += g * z
        if j in (0, 2, 3, 5, 6): ekle(tel(n(a[j] + 12)), .34)
        if j % 4 == 0: ekle(tel(n(a[0] - 12), .8), .8)
        if j == 7 and o % 2: t = T(.8); ekle(np.sin(2 * np.pi * n(a[3] + 24) * t) * np.exp(-t * 6), .12)
        if j in (2, 6): ekle(suz(R.normal(size=int(.05 * SR)), 5000, 14000) * np.exp(-T(.05) * 70), .16)
        i += 1
    x = x[:int(sure * SR)]; e = np.minimum(1, (sure - T(sure)[:len(x)]) / .06); return tepe(x * np.clip(e, 0, 1))
if __name__ == '__main__':
    with wave.open(str(C / 'ses.wav')) as f: ses = np.frombuffer(f.readframes(f.getnframes()), '<i2') / 32768
    B = json.loads((C / 'kurgu.json').read_text()); N = int(B['toplam'] / B['fps'] * SR); kes = {q['id']: q['bas'] / B['fps'] for q in B['kes']}; fx, mz = np.zeros(N), np.zeros(N)
    def koy(z, sn, g, hedef=fx): i = max(0, int(sn * SR)); z = z[:max(0, N - i)]; hedef[i:i + len(z)] += g * z
    m = importlib.util.spec_from_file_location('sesler', K / 'bolumler' / ad / 'sesler.py'); s = importlib.util.module_from_spec(m); m.loader.exec_module(s); s.kur(sys.modules[__name__], koy, mz, kes, B)
    v = np.zeros(N); v[:min(N, len(ses))] = ses[:N]; w = int(.09 * SR); zarf = np.sqrt(np.maximum(0, np.convolve(v ** 2, np.ones(w) / w, 'same'))); kis = 1 - .45 * np.clip(zarf / .08, 0, 1) # konuşurken müzik ve efekt kısılır
    x = v * 1.5 + (fx * (.35 + .65 * kis) + mz * kis); x = np.tanh(x * 1.1) / 1.1
    with wave.open(str(C / 'karisim.wav'), 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(x, -1, 1) * 32000).astype('<i2').tobytes())
    print('karışım', round(N / SR, 2), 'sn')
