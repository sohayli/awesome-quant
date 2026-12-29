---
name: animasyon-ya-olsaydi
description: TOI/Miko tarzı "Peki ya … olsaydı?" çizgi film bölümü üretir (20-30 sn, Türkçe, tamamen kodla). "animasyon yap", "ya olsaydı videosu", "TOI tarzı video", "yeni bölüm" denince kullan. Motor animasyon-studyo/ klasöründe.
---
# "Peki ya …?" animasyon bölümü

Çalışma yeri: `animasyon-studyo/`. Önce `README.md` ve örnek bölüm `bolumler/goz-kirpma/` okunur.

## 1. Senaryo (55–65 kelime)
1. **Soğuk açılış (0–10 sn):** gücün üç kısa gösterimi: küçük, işe yarar, biraz tuhaf. Her birinde gücün kelimesi geçer.
2. **Başlık:** "Peki ya …?" geniş gün batımı planında.
3. **Büyüme:** hesapla gösterilen kazanç (gerçek aritmetik).
4. **Bedel:** tek gerçek olgu, sayı ve kaynakla; ardından "Bu gerçek."
5. **Son:** izleyiciye dönen açık soru. Çözüm verilmez.

Kurallar: ikinci tekil kişi, şimdiki zaman; her cümlenin yüklemi olur; her cümle tek başına bir görüntüdür. Olgu önce
aranır, `bilim` alanına iddia + kaynak + çekince yazılır. Kaynak ortalama diyorsa metin kesinlik satmaz.

## 2. Ses
`python3 betik/ses.py <ad> --modeller modeller`: 0,95 altındaki satırın kelimesini değiştir, `--yalniz <id>` ile yalnız
onu üret. Hazır kayıt varsa `--hazir`.

## 3. Sahneler (`sahneler.js`)
- 12–14 kesme; komşu iki planın büyüklüğü aynı olmaz (dev yakın → orta → geniş → nesne yakın → …).
- Her sahne `(c, t, n)` fonksiyonu; `Math.random` yasak, `rnd(tohum, i)` kullan.
- Işık görünen bir kaynaktan gelir: `karart` + `isik` + `huzme`. Kenar ışığının yönü kaynağa bakar.
- Gücün kendi geçişi ve sesi olur (örnekte göz kapağı + para sesi). Bedel anında müzik susar, renk soğur.
- Gerçek kişi, marka, gerçek banknot, başka kanalın karakteri çizilmez.

## Çizim dili (TOI karelerine bakılarak çıkarıldı)
- İnce lacivert-mor kontur; arka plan çizgisi karakterden daha ince ve soluk.
- Baş küre gibi yumuşak gölgelenir. Göz, beyazı olmayan koyu oval + düz kirpik kanadı + iki parlama; şaşkın ya da kuru
  gözde beyaz görünür (`gozBuyuk > 1.05` ya da `kan > 0`).
- Mekân gündüz ve parlak: krem duvar, turkuaz lambri, doygun kumaş renkleri, kumaşta beyaz parlama.
- Gece ve kızıl ışık yalnız bedel ve son sahnelerinde: `ORTAM = { sahne: [gölge, vinyet] }`.
- TOI'nin mavi kapüşonlu kel karakteri çizilmez; bizim karakter Fındık (fındık kabuğu başlık, turuncu atkı).

## 4. Denetim sırası
1. `node betik/render.js <ad> pano` → `pano.jpg`'ye bak. Pano geçmeden film render edilmez.
2. `node betik/render.js <ad> kare 41 66 …` → kırpma, çarpma, geçiş kareleri.
3. `./yap.sh <ad>` → −14 LUFS civarı mp4.
4. Film şeridi: `ffmpeg -i X.mp4 -vf "select='not(mod(n\,14))',scale=384:216,tile=8x8" -frames:v 1 serit.jpg`

## Tuzaklar
- Etiket yazısının önüne sarkıt lamba ya da para gelmesin.
- Elde nesne tutan yakın planda iskeletin elleri nesnenin arkasında kalmalı; yoksa dört el görünür.
- Tezgâh ya da sıra arkasındaki karakter yükseltilmezse yalnız gözleri görünür.
- Türkçe harfler için yazı tipinin latin-ext dosyası da gerekir.
