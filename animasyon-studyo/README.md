# Animasyon stüdyosu: "Peki ya …?" bölümleri

Tek bir "Peki ya … olsaydı?" fikrinden 20–30 saniyelik, seslendirilmiş çizgi film üretir. Her kare kodla çizilir;
görsel ya da video modeli kullanılmaz, karakter bu yüzden hiç değişmez. Tarz, YouTube'daki TOI/Miko türü "What if"
kanallarının ortak dilidir (ince lacivert kontur, parlak gündüz mekânları, hızlı kesme). Karakterler ve hikâyeler özgündür.

## Kurulum
Node + Playwright (Chromium), ffmpeg, Python 3 + numpy. Ücretsiz Türkçe ses için: `pip install piper-tts sherpa-onnx`
ve modeller (`modeller/` içine):
- https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-tr_TR-fettah-medium.tar.bz2 (CC0 veri kümesi)
- https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2 (söyleniş denetimi)

## Örnek bölümü yeniden üret
```bash
python3 betik/ses.py goz-kirpma --hazir     # hazır satır seslerini birleştirir
./yap.sh goz-kirpma                         # cikti/goz-kirpma/goz-kirpma.mp4
```
Ölçülen süre: 882 kare, 4 çekirdekte ~100 sn.

## Başka ses kullan (Gemini Charon, ElevenLabs, kendi sesin)
Her satırı `cikti/<bolum>/satir/<id>.wav` olarak koy, `ses.py <bolum> --hazir` çalıştır. Kesmeler, efektler ve müzik
yeni sesin uzunluğuna kendiliğinden uyar.

| Yol | İçinde ne var |
|---|---|
| `motor/motor.js` | karakter iskeleti, perspektifli oda, ışık, para, göz kapağı geçişi |
| `motor/film.js` | kurguyu ses zamanlarına bağlar |
| `bolumler/<ad>/bolum.json` | senaryo, başlık, bilimsel kaynak |
| `bolumler/<ad>/sahneler.js` | mekânlar, sahneler, kesme listesi |
| `bolumler/<ad>/sesler.py` | efekt ve müzik olayları |
| `betik/` | `ses.py`, `render.js`, `efekt.py` |

Yöntem için okunan kaynak: https://github.com/kelano86/what-if-animation (MIT). Kodu kopyalanmadı; tempo, ışık ve
hikâye kuralları öğrenildi, motor sıfırdan yazıldı. Yazı tipi: Baloo 2 (SIL OFL).
