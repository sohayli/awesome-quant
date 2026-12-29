// Film: kurguyu zaman.json'a bağlar, kare çizer. window.ciz(f) -> tuval; window.BILGI -> kareler ve kesmeler
let BOLUM, KES, KAP, TOPLAM; const ANA = document.getElementById('t').getContext('2d');
window.hazirla = async (ad) => {
  BOLUM = await (await fetch(`/bolumler/${ad}/bolum.json`)).json(); const Z = await (await fetch(`/cikti/${ad}/zaman.json`)).json(); await document.fonts.load('800 60px Baslik', 'PEKİ ığüşöç ₺'); await document.fonts.ready;
  const s = i => Z.satir[i][0], b = i => Z.satir[i][1], k = q => Math.round(q * FPS); TOPLAM = k(Z.sure); KES = KURGU(s, b).map(([id, t, g]) => ({ id, bas: k(t), gecis: g })); KES.forEach((q, i) => (q.son = i + 1 < KES.length ? KES[i + 1].bas : TOPLAM)); KAP = k(KAPANIS(s, b));
  return (window.BILGI = { toplam: TOPLAM, kes: KES, kapanis: KAP, fps: FPS });
};
window.ciz = f => {
  const c = ANA; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.fillStyle = '#0B0614'; c.fillRect(0, 0, W, H);
  const q = KES.find(q => f >= q.bas && f < q.son) || KES[KES.length - 1]; [KOYU, VINYET] = ORTAM[q.id] || [0.16, 0.3]; if (f < KAP + 1) { c.save(); S[q.id](c, f - q.bas, q.son - q.bas, f); c.restore(); }
  let k = 0; for (const g of KES) if (g.gecis === 'goz') k = Math.max(k, f < g.bas ? clamp(1 - (g.bas - 1 - f) / 4) : clamp(1 - (f - g.bas + 1) / 6)); if (f > KAP - 6) k = Math.max(k, clamp((f - KAP + 6) / 6)); gozKapagi(c, k); if (f > KAP && typeof SONRA === 'function') SONRA(c, f - KAP); son(c, f); return q.id;
};
