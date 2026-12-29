"""Seslendirme: her satırı birkaç kez üretir, Whisper ile geri okutup metne en yakın olanı seçer.
Kullanım: python3 betik/ses.py <bolum> --modeller <klasör>    -> cikti/<bolum>/ses.wav + zaman.json
Kendi kaydın varsa (Gemini Charon, ElevenLabs...) satırları cikti/<bolum>/satir/<id>.wav olarak koy ve --hazir ver."""
import argparse, difflib, glob, json, pathlib, re, wave
import numpy as np
A = argparse.ArgumentParser(); A.add_argument('bolum'); A.add_argument('--modeller', default='modeller'); A.add_argument('--hazir', action='store_true'); A.add_argument('--yalniz', nargs='*', help='yalnız bu satırları yeniden üret'); A.add_argument('--deneme', type=int, default=5); a = A.parse_args()
K = pathlib.Path(__file__).resolve().parent.parent; B = json.loads((K / 'bolumler' / a.bolum / 'bolum.json').read_text()); C = K / 'cikti' / a.bolum; (C / 'satir').mkdir(parents=True, exist_ok=True)
SR = 48000
def yaz(yol, x):
    with wave.open(str(yol), 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def oku(yol):
    with wave.open(str(yol)) as f: x = np.frombuffer(f.readframes(f.getnframes()), '<i2').reshape(-1, f.getnchannels()).mean(1) / 32768; r = f.getframerate()
    return cevir(x, r)
def cevir(x, r): n = int(len(x) * SR / r); return np.interp(np.arange(n) * r / SR, np.arange(len(x)), x)
def kirp(x):
    e = np.abs(x) > 0.012 * max(1e-6, np.abs(x).max()) * 2; i = np.flatnonzero(e); return x[max(0, i[0] - 600): i[-1] + 1800]
SAYI = {'100': 'yüz', '15': 'on beş', '90.000': 'doksan bin', '90000': 'doksan bin', '90': 'doksan', '5': 'beş'}
def sade(s):
    for k, v in SAYI.items(): s = re.sub(rf'(?<!\d){re.escape(k)}(?!\d)', v, s)
    return re.sub(r'[^\wçğıöşü ]', '', s.replace('I', 'ı').replace('İ', 'i').lower()).strip()
if not a.hazir:
    import sherpa_onnx
    from piper_tts import PiperVoice, SynthesisConfig
    m = pathlib.Path(a.modeller); V = PiperVoice.load(next(iter(glob.glob(str(m / '**' / (B['ses']['model'] + '.onnx')), recursive=True)))); w = str(m / 'sherpa-onnx-whisper-small' / 'small-')
    R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=w + 'encoder.int8.onnx', decoder=w + 'decoder.int8.onnx', tokens=w + 'tokens.txt', language='tr', num_threads=4)
    for s in [q for q in B['satirlar'] if not a.yalniz or q['id'] in a.yalniz]:
        en = (-1, None, '')
        for _ in range(a.deneme):
            x = np.concatenate([p.audio_float_array for p in V.synthesize(s['metin'], SynthesisConfig(length_scale=B['ses']['hiz']))]); st = R.create_stream(); st.accept_waveform(V.config.sample_rate, x.astype('float32')); R.decode_stream(st)
            p = difflib.SequenceMatcher(None, sade(s['metin']), sade(st.result.text)).ratio()
            if p > en[0]: en = (p, x, st.result.text)
            if p > 0.995: break
        print(f"{s['id']} {en[0]:.2f} {en[2].strip()}"); x = kirp(cevir(en[1], V.config.sample_rate)); yaz(C / 'satir' / f"{s['id']}.wav", x)
t, parca, zaman = 0.25, [np.zeros(int(0.25 * SR))], {}
for s in B['satirlar']:
    x = oku(C / 'satir' / f"{s['id']}.wav"); x = x / max(1e-6, np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2))) * 0.13; zaman[s['id']] = [round(t, 3), round(t + len(x) / SR, 3)]; b = np.zeros(int(s['bosluk'] * SR)); parca += [x, b]; t += (len(x) + len(b)) / SR
yaz(C / 'ses.wav', np.concatenate(parca)); (C / 'zaman.json').write_text(json.dumps({'satir': zaman, 'sure': round(t, 3)}, indent=1)); print('süre', round(t, 2), 'sn')
