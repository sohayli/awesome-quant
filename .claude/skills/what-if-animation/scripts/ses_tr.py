"""Türkçe ses (ElevenLabs yerine, ücretsiz): episode.json "script" satırlarını Piper ile okur, Whisper ile denetler.
Studio klasöründen:  python3 <skill>/scripts/ses_tr.py <slug> --modeller <klasör> [--yalniz a e] [--hazir]
Yazar: public/<slug>/voice.wav ve src/episodes/<slug>/words.json (plan.py bunları okur).
--hazir: out/<slug>/satir/<beat>.wav kayıtlarını (Charon, ElevenLabs, kendi sesin) kullanır, ses üretmez.
Kelime zamanları satır içinde harf sayısına göre dağıtılır; satır başları kesindir, kesmeleri satır başına koy."""
import argparse, difflib, glob, pathlib, re
import numpy as np
from wi import SR, decode, ep_dir, load_episode, out_dir, pub_dir, save_json, write_wav
A = argparse.ArgumentParser(); A.add_argument('slug'); A.add_argument('--modeller', default='modeller'); A.add_argument('--yalniz', nargs='*'); A.add_argument('--hazir', action='store_true'); A.add_argument('--deneme', type=int, default=6); a = A.parse_args()
ep = load_episode(a.slug); sat = out_dir(a.slug) / 'satir'; sat.mkdir(exist_ok=True)
SAYI = {'90.000': 'doksan bin', '90000': 'doksan bin', '100': 'yüz', '73': 'yetmiş üç', '15': 'on beş', '10': 'on', '5': 'beş', '2': 'iki', '1': 'bir', 'cm': 'santim'}
def sade(s):
    for k, v in SAYI.items(): s = re.sub(rf'(?<!\w){re.escape(k)}(?!\w)', v, s)
    return re.sub(r'[^\w ]', '', s.replace('I', 'ı').replace('İ', 'i').lower()).strip()
if not a.hazir:
    import sherpa_onnx
    from piper import PiperVoice, SynthesisConfig
    m = pathlib.Path(a.modeller); V = PiperVoice.load(glob.glob(str(m / '**' / (ep.get('ses', 'tr_TR-fettah-medium') + '.onnx')), recursive=True)[0]); w = str(m / 'sherpa-onnx-whisper-small' / 'small-')
    R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=w + 'encoder.int8.onnx', decoder=w + 'decoder.int8.onnx', tokens=w + 'tokens.txt', language='tr', num_threads=4)
    for s in ep['script']:
        if a.yalniz and s['beat'] not in a.yalniz: continue
        en = (-1, None, '')
        for _ in range(a.deneme):
            x = np.concatenate([p.audio_float_array for p in V.synthesize(s['text'], SynthesisConfig(length_scale=1.0))]); st = R.create_stream(); st.accept_waveform(V.config.sample_rate, x.astype('float32')); R.decode_stream(st); p = difflib.SequenceMatcher(None, sade(s['text']), sade(st.result.text)).ratio()
            if p > en[0]: en = (p, x, st.result.text)
            if p > 0.995: break
        n = int(len(en[1]) * SR / V.config.sample_rate); x = np.interp(np.arange(n) * V.config.sample_rate / SR, np.arange(len(en[1])), en[1]); i = np.flatnonzero(np.abs(x) > 0.024 * np.abs(x).max()); write_wav(sat / f"{s['beat']}.wav", x[max(0, i[0] - 600): i[-1] + 1800]); print(s['beat'], f'{en[0]:.2f}', en[2].strip(), '' if en[0] > 0.95 else '  <- kelimeyi değiştir')
t, parts, words = 0.25, [np.zeros(int(0.25 * SR))], []
for s in ep['script']:
    x = decode(sat / f"{s['beat']}.wav"); x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * 0.13; b = t + len(x) / SR; ws = s['text'].split(); n = sum(len(w) + 1 for w in ws); u = t
    for w in ws: d = (b - t) * (len(w) + 1) / n; words.append({'w': w.strip('.,?!'), 's': round(u, 3), 'e': round(u + d * 0.94, 3), 'p': ''.join(c for c in w if c in '.,?!')}); u += d
    es = s.get('pause', 0.35); parts += [x, np.zeros(int(es * SR))]; t = b + es
write_wav(pub_dir(a.slug) / 'voice.wav', np.concatenate(parts)); save_json(ep_dir(a.slug) / 'words.json', words); print(f'{t:.1f} sn')
