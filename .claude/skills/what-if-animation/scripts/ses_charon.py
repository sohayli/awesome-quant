"""Onaylı ses: Gemini Charon. Bütün bölümü TEK istekte okutur (istek başına ton değişmesin, kota az harcansın),
en uzun sessizliklerden satırlara böler. Sonra ses_tr.py --hazir satırları birleştirir.
Studio klasöründen:  python3 <skill>/scripts/ses_charon.py <slug> [--dosya kayit.wav]   (--dosya: hazır tek parça kayıt)
Anahtar: bulutta ağ sırrı istek başlığına kendiliğinden eklenir; başka yerde GEMINI_API_KEY."""
import argparse, base64, json, os, subprocess, sys, urllib.request
import numpy as np
from wi import SR, decode, load_episode, out_dir, write_wav
A = argparse.ArgumentParser(); A.add_argument('slug'); A.add_argument('--dosya'); A.add_argument('--model', default='gemini-3.8-flash-lite-tts'); a = A.parse_args()
ep = load_episode(a.slug); o = out_dir(a.slug); (o / 'satir').mkdir(exist_ok=True); L = ep['script']; tam = o / 'charon.wav'
if a.dosya: write_wav(tam, decode(a.dosya))
else:
    g = {'contents': [{'parts': [{'text': '\n\n'.join(s['text'] for s in L)}]}], 'generationConfig': {'temperature': 0, 'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': 'Charon'}}}}}
    q = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent', json.dumps(g).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': os.environ.get('GEMINI_API_KEY', 'proxy')})
    try: r = json.loads(urllib.request.urlopen(q, timeout=180).read())
    except urllib.error.HTTPError as e: sys.exit(f'Gemini {e.code}: {e.read().decode()[:300]}')
    p = r['candidates'][0]['content']['parts'][0]['inlineData']; ham = base64.b64decode(p['data'])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', '-ar', str(SR), str(tam)], input=ham, check=True)
x = decode(tam); w = int(.02 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); ses = np.flatnonzero(e > .025 * e.max()); x0, x1 = ses[0], ses[-1]
b = np.flatnonzero(np.diff(ses) > int(.12 * SR)); bos = [(ses[i], ses[i + 1]) for i in b]
if len(bos) < len(L) - 1: sys.exit(f'{len(L)} satır için yalnız {len(bos)} sessizlik var')
# satır uzunluklarına (harf) göre beklenen yere yakın ve uzun sessizlikleri sırayla seç (dinamik programlama)
n = np.cumsum([len(s['text']) for s in L]) / sum(len(s['text']) for s in L); M = len(bos); K = len(L) - 1; kon = [((p + q) / 2 - x0) / (x1 - x0) for p, q in bos]; C = np.full((K, M), np.inf); G = np.zeros((K, M), int)
for i in range(K):
    for j in range(M):
        m = 40 * abs(kon[j] - n[i]) - 3 * min(1, (bos[j][1] - bos[j][0]) / SR)
        if i == 0: C[i, j] = m
        elif j: k = int(np.argmin(C[i - 1, :j])); C[i, j] = C[i - 1, k] + m; G[i, j] = k
j = int(np.argmin(C[-1])); sec = [j]
for i in range(K - 1, 0, -1): j = G[i, j]; sec.append(j)
k = [bos[j] for j in sec[::-1]]; bas = [x0] + [q for _, q in k]; son = [p for p, _ in k] + [x1]; pay = int(.03 * SR)
for s, p, q in zip(L, bas, son): write_wav(o / 'satir' / f"{s['beat']}.wav", x[max(0, p - pay):q + pay]); print(s['beat'], f'{(q - p) / SR:.2f} sn', s['text'])
