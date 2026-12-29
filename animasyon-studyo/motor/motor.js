// Motor: çizim yardımcıları, karakter iskeleti, perspektifli oda, ışık. Her kare yalnız kare numarasından
// hesaplanır (Math.random yok), bu yüzden aynı kare her zaman aynı çıkar ve paralel render edilebilir.
const W = 1920, H = 1080, FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const yumusak = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const cikis = t => 1 - Math.pow(1 - clamp(t), 3);
const zipla = t => { t = clamp(t); return Math.max(0, 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)); };
const rnd = (s, i = 0) => { const x = Math.sin(s * 31.7 + i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// anahtar kareler: [[kare, değer], ...]
const kf = (t, k, e = yumusak) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], e((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return k[k.length - 1][1];
};
// göz kırpma eğrisi: b karesinde tam kapalı
const kirp = (t, b, k = 3, a = 5) => (t < b ? clamp(1 - (b - t) / k) : clamp(1 - (t - b) / a));
const ton = (hex, k) => { // k<1 koyulaştırır, k>1 açar
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)));
  return `rgb(${c.join(',')})`;
};
const katman = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
const havuz = {}; // yeniden kullanılan ara tuvaller
const ara = ad => { const c = (havuz[ad] ||= katman()); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, W, H); return c; };

const yol = (c, n, dolgu, cizgi, kal = 6) => { c.beginPath(); n.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (dolgu) { c.fillStyle = dolgu; c.fill(); } if (cizgi) { c.strokeStyle = cizgi; c.lineWidth = kal; c.lineJoin = 'round'; c.stroke(); } };
const daire = (c, x, y, rx, ry, dolgu, cizgi, kal = 6, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, 7); if (dolgu) { c.fillStyle = dolgu; c.fill(); } if (cizgi) { c.strokeStyle = cizgi; c.lineWidth = kal; c.stroke(); } };
const kutuR = (c, x, y, w, h, r, dolgu, cizgi, kal = 6) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (dolgu) { c.fillStyle = dolgu; c.fill(); } if (cizgi) { c.strokeStyle = cizgi; c.lineWidth = kal; c.stroke(); } };
const isik = (c, x, y, r, renk, o = 1) => { c.save(); if (KOYU < 0.3) o *= 0.45; c.globalCompositeOperation = 'screen'; c.globalAlpha = o; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, renk); g.addColorStop(0.35, renk.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, renk.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
const SICAK = 'rgba(255,170,90,0.9)', SOGUK = 'rgba(110,170,255,0.9)', KIRMIZI = 'rgba(255,70,70,0.9)';
const kamera = (c, x, y, z) => { c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-x, -y); };
const yazi = (c, s, x, y, boy, renk, { kontur = '#1A1130', kal = 0, hiza = 'center', font = 'Baslik' } = {}) => { c.font = `800 ${boy}px ${font}`; c.textAlign = hiza; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; if (kal) { c.strokeStyle = kontur; c.lineWidth = kal; c.strokeText(s, x, y); } c.fillStyle = renk; c.fillText(s, x, y); };

// ---------------------------------------------------------------- karakterler (özgün, tek iskelet)
const CIZGI = '#2A1C5A'; // ince lacivert-mor kontur
let KOYU = 0.16, VINYET = 0.3; // sahnenin ortamı: gündüz açık, gece koyu (film.js sahneye göre ayarlar)
const KISI = {
  findik: { ten: '#FFF8F0', ust: '#12919B', alt: '#2B2540', atki: '#FF8A3D', sac: 'findik', sacR: '#B4672F' },
  barista: { ten: '#F6D3B4', ust: '#B23A48', alt: '#2B2540', onluk: '#E8D9BC', sac: 'topuz', sacR: '#3A2430' },
  lale: { ten: '#FBE3CC', ust: '#E0568C', alt: '#33284A', sac: 'kup', sacR: '#4A2B3C' },
  can: { ten: '#E9BC98', ust: '#3F7BE0', alt: '#33284A', sac: 'diken', sacR: '#241A2C' },
  ece: { ten: '#FDEBD8', ust: '#F0A92E', alt: '#33284A', sac: 'topuz', sacR: '#A8482F' },
};
const TEMEL = { x: 0, y: 0, s: 1, yon: 0, bak: 0, bakY: 0, kirp: 0, kas: 0, agiz: 'duz', kolL: [14, -8], kolR: [14, -8], egim: 0, ezil: 0, bacak: null, otur: false, atki: 0, gozBuyuk: 1, kan: 0, parilti: 0 };
const uzuv = (c, x, y, a, b, dis, l1, l2, kal, renk) => {
  const r = Math.PI / 180, x1 = x + dis * Math.sin(a * r) * l1, y1 = y + Math.cos(a * r) * l1, x2 = x1 + dis * Math.sin((a + b) * r) * l2, y2 = y1 + Math.cos((a + b) * r) * l2;
  c.lineCap = c.lineJoin = 'round';
  for (const [k, col] of [[kal + 5, CIZGI], [kal, renk]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.lineWidth = k; c.strokeStyle = col; c.stroke(); }
  c.save(); c.globalAlpha *= 0.28; c.strokeStyle = '#FFFFFF'; c.lineWidth = kal * 0.2; c.translate(-kal * 0.14 * dis, -kal * 0.2); c.beginPath(); c.moveTo(lerp(x, x1, 0.45), lerp(y, y1, 0.45)); c.quadraticCurveTo(x1, y1, lerp(x1, x2, 0.6), lerp(y1, y2, 0.6)); c.stroke(); c.restore(); // kumaş parlaması
  return [x2, y2];
};
// elin dünya konumu (elde bir şey tutturmak için)
const elYeri = (p, sag = true) => { p = { ...TEMEL, ...p }; const [a, b] = sag ? p.kolR : p.kolL, d = sag ? 1 : -1, r = Math.PI / 180; const dar = 1 - 0.25 * Math.abs(p.yon); const x1 = d * 38 * dar + d * Math.sin(a * r) * 27, y1 = -160 + Math.cos(a * r) * 44; const x = x1 + d * Math.sin(a * r) * 20 + d * Math.sin((a + b) * r) * 48, y = y1 + Math.cos((a + b) * r) * 46; return [p.x + x * p.s, p.y + y * p.s]; };
const agizCiz = (c, tur, x, y) => {
  c.strokeStyle = CIZGI; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
  if (tur === 'gul') { c.moveTo(x - 20, y - 4); c.quadraticCurveTo(x, y + 20, x + 20, y - 4); c.closePath(); c.fillStyle = '#7A2436'; c.fill(); c.stroke(); }
  else if (tur === 'sirit') { c.moveTo(x - 16, y + 2); c.quadraticCurveTo(x + 4, y + 13, x + 19, y - 6); c.stroke(); }
  else if (tur === 'saskin') daire(c, x, y + 4, 9, 12, '#7A2436', CIZGI, 5);
  else if (tur === 'endise') { c.moveTo(x - 16, y + 6); c.quadraticCurveTo(x - 6, y - 5, x + 2, y + 3); c.quadraticCurveTo(x + 9, y + 9, x + 17, y + 1); c.stroke(); }
  else { c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.stroke(); }
};
const kafa = (c, K, p) => {
  const fx = p.yon * 24;
  // arka saç
  if (K.sac === 'kup') { c.beginPath(); c.ellipse(0, -8, 84, 78, 0, 0, 7); c.fillStyle = K.sacR; c.fill(); c.strokeStyle = CIZGI; c.lineWidth = 6; c.stroke(); }
  if (K.sac === 'topuz') daire(c, -p.yon * 14, -80, 28, 25, K.sacR, CIZGI, 3.4);
  { const g = c.createRadialGradient(-20 + fx * 0.6, -18, 8, 0, 4, 80); g.addColorStop(0, ton(K.ten, 1.5)); g.addColorStop(0.6, K.ten); g.addColorStop(1, ton(K.ten, 0.84)); daire(c, 0, 0, 72, 67, g, CIZGI, 3.4); }
  // yanak gölgesi
  c.save(); c.beginPath(); c.ellipse(0, 0, 71, 62, 0, 0, 7); c.clip(); c.globalAlpha = 0.34; daire(c, fx - 44, 20, 12, 8, '#F08A6A'); daire(c, fx + 44, 20, 12, 8, '#F08A6A'); c.restore();
  // gözler: normalde beyazı olmayan koyu oval + düz kirpik kanadı; şaşkın ya da kuru gözde beyaz görünür
  const acik = p.gozBuyuk > 1.05 || p.kan > 0;
  for (const d of [-1, 1]) {
    const dar = 1 - 0.28 * Math.max(0, d * p.yon);
    if (!acik) {
      const ex = fx + d * 27 * (1 - 0.1 * Math.abs(p.yon)) + p.bak * 7, ey = 4 + p.bakY * 7, rx = 15.5 * dar, ry = 20.5, k = p.kirp, ust = ey - ry * 0.93 + ry * 1.7 * k;
      if (k < 0.9) { c.save(); c.beginPath(); c.rect(ex - 40, ust, 80, 80); c.clip(); const g = c.createLinearGradient(0, ey - ry, 0, ey + ry); g.addColorStop(0, '#1D0F4A'); g.addColorStop(1, '#4A33A0'); daire(c, ex, ey, rx, ry, g); daire(c, ex - 4 + p.bak * 2, ey - 6 + p.bakY * 2, 4.6, 5.2, '#FFFFFF'); daire(c, ex + 5, ey + 8, 2, 2.2, '#D9CCFF'); c.restore(); }
      c.strokeStyle = CIZGI; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(ex - rx - (d < 0 ? 5 : 1), ust + (d < 0 ? 3 : 1) - 5 * k); c.quadraticCurveTo(ex, ust - 3 + 13 * k, ex + rx + (d > 0 ? 5 : 1), ust + (d > 0 ? 3 : 1) - 5 * k); c.stroke();
      const ky = -36 - 7 * Math.max(0, p.kas) + 6 * k, u = p.kas < 0 ? -p.kas : 0; c.lineWidth = 4.6; c.beginPath(); c.moveTo(ex - d * 13, ky - 6 * u); c.quadraticCurveTo(ex + d * 2, ky - 7 - 2 * u, ex + d * 17, ky + 2 + 9 * u); c.stroke(); continue;
    }
    const ex = fx + d * 27 * (1 - 0.1 * Math.abs(p.yon)), ey = 0, rx = 19 * dar * p.gozBuyuk, ry = 25 * p.gozBuyuk;
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7); c.clip();
    c.fillStyle = '#FFFFFF'; c.fillRect(ex - 40, ey - 50, 80, 100);
    if (p.kan) { c.strokeStyle = `rgba(214,52,60,${p.kan})`; c.lineWidth = 1.3; for (let i = 0; i < 9; i++) { const a = i * 0.7 + d; c.beginPath(); c.moveTo(ex + Math.cos(a) * rx, ey + Math.sin(a) * ry); c.quadraticCurveTo(ex + Math.cos(a + 0.22) * rx * 0.75, ey + Math.sin(a + 0.22) * ry * 0.75, ex + Math.cos(a) * rx * (0.5 + 0.1 * (i % 3)), ey + Math.sin(a) * ry * 0.56); c.stroke(); } }
    const px = ex + p.bak * 8, py = ey + 2 + p.bakY * 9, pr = 11 * (p.kan > 0.3 ? 0.72 : 1);
    daire(c, px, py, pr, pr * 1.12, '#24135C'); daire(c, px - 4, py - 5, 3.8, 4.4, '#FFFFFF');
    if (p.parilti) { c.globalAlpha = p.parilti; daire(c, px, py, 13, 14.5, '#24135C'); yazi(c, '₺', px, py + 8, 23, '#FFD75E'); c.globalAlpha = 1; }
    // kapaklar: üst iner, alt biraz çıkar; kirpik çizgisi üst kapağın kenarını izler
    const k = p.kirp, kenar = ey - ry - 6 + (2 * ry + 4) * 0.8 * k;
    if (k > 0.01) { c.fillStyle = ton(K.ten, 0.93); c.beginPath(); c.moveTo(ex - 40, ey - ry - 10); c.lineTo(ex + 40, ey - ry - 10); c.lineTo(ex + 40, kenar - 6); c.quadraticCurveTo(ex, kenar + 14, ex - 40, kenar - 6); c.closePath(); c.fill(); c.fillRect(ex - 40, ey + ry - 2 * ry * 0.24 * k, 80, 40); }
    c.restore();
    c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7); c.strokeStyle = CIZGI; c.lineWidth = 3; c.globalAlpha = 1 - clamp(k * 1.05); c.stroke(); c.globalAlpha = 1;
    if (k > 0.05) { const u = clamp((kenar - ey) / ry, -0.98, 0.98), gx = Math.max(rx * Math.sqrt(1 - u * u), rx * 0.9 * k); c.strokeStyle = CIZGI; c.lineCap = 'round'; c.lineWidth = 6; c.beginPath(); c.moveTo(ex - gx, kenar - 2); c.quadraticCurveTo(ex, kenar + 11, ex + gx, kenar - 2); c.stroke(); if (k > 0.6) for (const l of [-0.75, 0, 0.75]) { c.beginPath(); c.moveTo(ex + l * gx, kenar + 5 - Math.abs(l) * 5); c.lineTo(ex + l * gx * 1.35, kenar + 14 - Math.abs(l) * 5); c.lineWidth = 3.5; c.stroke(); } }
    { const ky = -42 - 7 * Math.max(0, p.kas), u = p.kas < 0 ? -p.kas : 0; c.strokeStyle = CIZGI; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - d * 13, ky - 4 * u); c.quadraticCurveTo(ex + d * 2, ky - 7, ex + d * 17, ky + 2 + 8 * u); c.stroke(); }
  }
  agizCiz(c, p.agiz, fx * 1.1, 39);
  // ön saç / şapka
  c.strokeStyle = CIZGI; c.lineWidth = 3.4; c.lineJoin = 'round'; c.fillStyle = K.sacR; const s = p.yon * 6;
  if (K.sac === 'findik') { // fındık kabuğu başlık + sap: karakterin silüeti
    c.beginPath(); c.moveTo(-77, -20); c.quadraticCurveTo(-78, -86, -8, -92); c.quadraticCurveTo(-6, -108, 12, -116); c.quadraticCurveTo(16, -108, 9, -92); c.quadraticCurveTo(78, -86, 77, -20);
    for (let i = 0; i < 6; i++) { const x0 = 77 - i * 25.7, x1 = x0 - 25.7; c.quadraticCurveTo((x0 + x1) / 2 + s * 0.4, -38 - 8 * Math.sin(((i + 0.5) / 6) * Math.PI) - 12, x1, i === 5 ? -20 : -40 - 8 * Math.sin(((i + 1) / 6) * Math.PI)); }
    c.closePath(); c.fill(); c.stroke();
    c.save(); c.clip(); c.globalAlpha = 0.35; c.strokeStyle = '#E0A468'; c.lineWidth = 4; for (const x of [-46, -18, 14, 44]) { c.beginPath(); c.moveTo(x * 0.3, -96); c.quadraticCurveTo(x, -78, x * 1.25, -40); c.stroke(); } c.restore();
  } else if (K.sac === 'kup') { c.beginPath(); c.moveTo(-76, 6); c.quadraticCurveTo(-82, -72, 0, -74); c.quadraticCurveTo(82, -72, 76, 6); c.quadraticCurveTo(62, -30, 34 + s, -36); c.quadraticCurveTo(0, -30, -34 + s, -40); c.quadraticCurveTo(-64, -26, -76, 6); c.closePath(); c.fill(); c.stroke(); }
  else if (K.sac === 'diken') { c.beginPath(); c.moveTo(-74, -14); [[-84, -58], [-56, -52], [-52, -92], [-24, -66], [-4, -102], [14, -68], [46, -92], [50, -54], [82, -56], [74, -14]].forEach(q => c.lineTo(...q)); c.quadraticCurveTo(30, -46, 0, -42); c.quadraticCurveTo(-40, -44, -74, -14); c.closePath(); c.fill(); c.stroke(); }
  else { c.beginPath(); c.moveTo(-75, -8); c.quadraticCurveTo(-72, -72, 0, -72); c.quadraticCurveTo(72, -72, 75, -8); c.quadraticCurveTo(50, -48, 10 + s, -44); c.quadraticCurveTo(-40, -44, -75, -8); c.closePath(); c.fill(); c.stroke(); }
};
const govde = (c, K, p) => {
  const dar = 1 - 0.25 * Math.abs(p.yon);
  if (!p.otur) for (const d of [-1, 1]) { const a = p.bacak != null ? Math.sin(p.bacak + (d > 0 ? Math.PI : 0)) * 28 : 3; const [ax, ay] = uzuv(c, d * 20 * dar, -80, a * (p.bacak != null ? d : 1), 0, d, 36, 34, 20, K.alt); daire(c, ax + p.yon * 8, ay + 2, 19, 10, '#FFFFFF', CIZGI, 3.2); }
  const uzak = p.yon >= 0 ? -1 : 1, kol = d => { const [a, b] = d > 0 ? p.kolR : p.kolL; const [hx, hy] = uzuv(c, d * 38 * dar, -160, a, b, d, 46, 46, 22, ton(K.ust, d === uzak ? 0.8 : 1.08)); daire(c, hx, hy, 15, 14, K.ten, CIZGI, 3.2); };
  kol(uzak);
  c.beginPath(); c.moveTo(-34 * dar, -182); c.quadraticCurveTo(-54 * dar, -130, -52 * dar, -76); c.quadraticCurveTo(0, -62, 52 * dar, -76); c.quadraticCurveTo(54 * dar, -130, 34 * dar, -182); c.closePath(); c.fillStyle = K.ust; c.fill(); c.strokeStyle = CIZGI; c.lineWidth = 3.4; c.stroke();
  c.save(); c.clip(); { const g = c.createLinearGradient(-54, 0, 54, 0); g.addColorStop(0, 'rgba(20,10,70,0.30)'); g.addColorStop(0.45, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(20,10,70,0.16)'); c.fillStyle = g; c.fillRect(-70, -190, 140, 130); }
  if (K.onluk) { c.fillStyle = K.onluk; c.fillRect(-30 + p.yon * 10, -150, 60, 90); }
  else { c.strokeStyle = ton(K.ust, 0.6); c.lineWidth = 5; c.beginPath(); c.moveTo(p.yon * 18, -178); c.lineTo(p.yon * 20, -70); c.stroke(); c.beginPath(); c.arc(p.yon * 18 - 26, -100, 13, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(p.yon * 18 + 26, -100, 13, 0, Math.PI); c.stroke(); }
  c.restore();
  if (K.atki) { const w = p.atki; c.fillStyle = ton(K.atki, 0.88); c.strokeStyle = CIZGI; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-26, -178); c.quadraticCurveTo(-46 - w * 10, -152, -42 - w * 34, -122 + w * 6); c.lineTo(-18 - w * 32, -116 + w * 10); c.quadraticCurveTo(-18 - w * 8, -150, -4, -176); c.closePath(); c.fill(); c.stroke(); kutuR(c, -46, -194, 92, 26, 13, K.atki, CIZGI, 3.4); }
  kol(-uzak);
};
const hamKarakter = (c, kim, poz) => {
  const K = KISI[kim], p = { ...TEMEL, ...poz };
  c.save(); c.translate(p.x, p.y); c.scale(p.s * (1 + p.ezil * 0.5), p.s * (1 - p.ezil)); c.rotate((p.egim * Math.PI) / 180);
  govde(c, K, p); c.translate(p.yon * 6, -238); c.rotate((-(p.egim * 0.4) + (p.kafaEgim || 0)) * Math.PI / 180); kafa(c, K, p); c.restore();
};
// karakter + kenar ışığı + gölge tarafı. isikYon: ışığın geldiği yön (-1 sol, 1 sağ); renk: kenar ışığı rengi
const karakter = (c, kim, poz, { yon = 1, renk = '#FFB566', guc = 0.95, golge = 0.35, kal = 5 } = {}) => {
  const p = { ...TEMEL, ...poz }, m = c.getTransform(), L = ara('kar'), R = ara('rim');
  if (golge) { c.save(); c.globalAlpha = golge; daire(c, p.x, p.y + 6 * p.s, 66 * p.s, 13 * p.s, '#05030C'); c.restore(); }
  L.setTransform(m); hamKarakter(L, kim, p); L.setTransform(1, 0, 0, 1, 0, 0);
  const z = m.a * p.s, X = m.a * p.x + m.e;
  L.globalCompositeOperation = 'source-atop'; const g = L.createLinearGradient(X - 85 * z * yon, 0, X + 85 * z * yon, 0); g.addColorStop(0, `rgba(30,16,90,${KOYU})`); g.addColorStop(0.55, `rgba(30,16,90,${KOYU * 0.2})`); g.addColorStop(1, 'rgba(255,180,100,0.10)'); L.fillStyle = g; L.fillRect(0, 0, W, H);
  R.drawImage(L.canvas, 0, 0); R.globalCompositeOperation = 'source-in'; R.fillStyle = renk; R.fillRect(0, 0, W, H); R.globalCompositeOperation = 'destination-out'; R.drawImage(L.canvas, -yon * kal * z, kal * 0.7 * z);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L.canvas, 0, 0); c.globalAlpha = guc * clamp(0.35 + KOYU * 1.4); c.filter = `blur(${Math.max(0.6, 0.7 * z)}px)`; c.globalCompositeOperation = 'screen'; c.drawImage(R.canvas, 0, 0); c.restore();
};

// ---------------------------------------------------------------- oda: gerçek iğne deliği perspektifi (metre)
const oda = (o = {}) => ({ cx: 960, cy: 470, f: 1100, h: 1.5, w: 3.2, y: 3, z: 6.2, ...o, P(X, Y, Z) { return [this.cx + (this.f * X) / Z, this.cy + (this.f * (this.h - Y)) / Z]; }, olcek(Z) { return ((this.f / Z) * 1.28) / 330; } });
const odaCiz = (c, O, { duvar = '#4A3A66', yan = '#3B2E56', zemin = '#6A4438', tavan = '#2A2142', lambri = null, karo = false } = {}) => {
  const n = 1.05, P = (x, y, z) => O.P(x, y, z), w = O.w, y = O.y, z = O.z;
  yol(c, [P(-w, y, n), P(w, y, n), P(w, y, z), P(-w, y, z)], tavan);
  yol(c, [P(-w, 0, n), P(w, 0, n), P(w, 0, z), P(-w, 0, z)], zemin);
  c.strokeStyle = ton(zemin, 0.72); for (let i = 0; i <= 16; i++) { const x = -w + (2 * w * i) / 16; c.lineWidth = 2; c.beginPath(); c.moveTo(...P(x, 0, n)); c.lineTo(...P(x, 0, z)); c.stroke(); }
  for (let i = 0; i < (karo ? 14 : 34); i++) { const zz = karo ? 1.2 + i * 0.4 : 1.3 + rnd(3, i) * 4.8, k = Math.floor(rnd(4, i) * 16), a = karo ? -w : -w + (2 * w * k) / 16, b = karo ? w : a + (2 * w) / 16; if (zz < z) { c.lineWidth = 2; c.beginPath(); c.moveTo(...P(a, 0, zz)); c.lineTo(...P(b, 0, zz)); c.stroke(); } }
  for (const d of [-1, 1]) { yol(c, [P(d * w, 0, n), P(d * w, y, n), P(d * w, y, z), P(d * w, 0, z)], d < 0 ? yan : ton(yan, 0.85)); if (lambri) yol(c, [P(d * w, 0, n), P(d * w, 1, n), P(d * w, 1, z), P(d * w, 0, z)], ton(lambri, 0.75)); }
  yol(c, [P(-w, 0, z), P(-w, y, z), P(w, y, z), P(w, 0, z)], duvar); if (lambri) { yol(c, [P(-w, 0, z), P(-w, 1, z), P(w, 1, z), P(w, 0, z)], lambri); yol(c, [P(-w, 1, z), P(-w, 1.06, z), P(w, 1.06, z), P(w, 1, z)], ton(lambri, 1.2)); }
  yol(c, [P(-w, 0, z), P(-w, 0.12, z), P(w, 0.12, z), P(w, 0, z)], ton(duvar, 0.6));
};
const kutu = (c, O, x0, x1, y0, y1, z0, z1, renk, { ust, cizgi = 'rgba(60,34,90,0.55)', kal = 2 } = {}) => {
  const P = (x, y, z) => O.P(x, y, z); // z0 yakın yüz
  if (x0 > 0) yol(c, [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], ton(renk, 0.72), cizgi, kal);
  if (x1 < 0) yol(c, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], ton(renk, 0.72), cizgi, kal);
  if (y1 < O.h) yol(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], ust || ton(renk, 1.22), cizgi, kal);
  yol(c, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], renk, cizgi, kal);
};
const golgeZ = (c, O, x0, x1, z0, z1, o = 0.4) => { c.save(); c.filter = 'blur(10px)'; c.globalAlpha = o; yol(c, [O.P(x0, 0, z0), O.P(x1, 0, z0), O.P(x1, 0, z1), O.P(x0, 0, z1)], '#05030C'); c.restore(); };
// gök: gün batımı ya da gece; şehir silüeti
const gok = (c, x, y, w, h, { gece = false, gunduz = KOYU < 0.3, gunes = [0.5, 0.7, 0.13], kizil = 0, sehir = 1, t = 0 } = {}) => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const g = c.createLinearGradient(0, y, 0, y + h);
  (gunduz && !gece ? [[0, '#4FB4F2'], [0.6, '#A5DDF8'], [1, '#FFF1D0']] : gece ? [[0, '#0B0D2A'], [0.6, '#1D1C4C'], [1, '#3A2B62']] : [[0, '#2C1E5C'], [0.35, '#7A3A7E'], [0.62, '#E0686A'], [0.8, '#FFA45C'], [1, '#FFD08A']]).forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (kizil) { c.globalAlpha = kizil; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#C22A3A'; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  const [gx, gy, gr] = gunes, X = x + gx * w, Y = y + gy * h, R = gr * h; if (gece) for (let i = 0; i < 60; i++) { c.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t / 25 + i)); daire(c, x + rnd(8, i) * w, y + rnd(9, i) * h * 0.7, 0.0016 * h + 1, 0.0016 * h + 1, '#FFF'); } c.globalAlpha = 1;
  isik(c, X, Y, R * 5, gece ? 'rgba(160,180,255,0.7)' : 'rgba(255,190,110,0.95)', 0.9); daire(c, X, Y, R, R, gece ? '#EAF0FF' : '#FFF0C4');
  if (!gece) for (let i = 0; i < 5; i++) { c.globalAlpha = 0.28; const yy = y + h * (0.22 + i * 0.09), xx = x + w * ((rnd(12, i) + t * 0.0003 * (1 + i)) % 1.2 - 0.1); daire(c, xx, yy, w * 0.12, h * 0.012, gunduz ? '#FFFFFF' : '#FFC9A0'); daire(c, xx + w * 0.04, yy - h * 0.01, w * 0.07, h * 0.012, gunduz ? '#FFFFFF' : '#FFD9B8'); } c.globalAlpha = 1;
  if (sehir) for (let k = 0; k < 3; k++) { const col = gece ? ['#2A2756', '#1C1A40', '#110F2A'][k] : gunduz ? ['#A9CFEA', '#83AEDB', '#6E8FC8'][k] : ['#8E4668', '#57305E', '#2A1B42'][k], n = 26 - k * 5; for (let i = 0; i < n; i++) { const bw = w / n * 1.15, bx = x + (w / n) * i, bh = h * (0.1 + 0.2 * rnd(20 + k, i)) * (1 - k * 0.16) * sehir, by = y + h - bh; c.fillStyle = col; c.fillRect(bx, by, bw, bh); if (rnd(24 + k, i) > 0.7) c.fillRect(bx + bw * 0.45, by - h * 0.035, bw * 0.06, h * 0.035); if (k) for (let a = 0; a < 4; a++) for (let b = 0; b < 9; b++) if (rnd(30 + k * 7 + i, a * 9 + b) > 0.66) { c.fillStyle = gunduz && !gece ? '#DDEFFB' : rnd(i, b) > 0.5 ? '#FFD27A' : '#FFAA5E'; c.globalAlpha = 0.85; const s = h * 0.0075; if (by + h * 0.018 + b * s * 2.4 < y + h) c.fillRect(bx + bw * (0.14 + a * 0.2), by + h * 0.018 + b * s * 2.4, s, s * 1.3); c.globalAlpha = 1; } } }
  c.restore();
};
const pencere = (c, O, x0, x1, y0, y1, secenek) => { const [a, b] = O.P(x0, y1, O.z), [d, e] = O.P(x1, y0, O.z); kutuR(c, a - 12, b - 12, d - a + 24, e - b + 24, 6, '#D9BE9A', CIZGI, 4); gok(c, a, b, d - a, e - b, secenek); c.fillStyle = '#C9AC86'; c.fillRect((a + d) / 2 - 5, b, 10, e - b); c.fillRect(a, (b + e) / 2 - 4, d - a, 8); kutuR(c, a - 24, e + 10, d - a + 48, 16, 4, '#E6CDA9', CIZGI, 3); };
const sarkit = (c, O, X, Z, t, Y = 2.15, renk = '#E2A64A') => { const [x0, y0] = O.P(X, O.y, Z), [x, y] = O.P(X, Y, Z), k = O.f / Z / 220, s = Math.sin(t / 34 + X) * 5 * k; c.strokeStyle = '#120C20'; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x + s, y); c.stroke(); daire(c, x + s, y + 40 * k, 17 * k, 14 * k, '#FFF3CF'); yol(c, [[x + s - 14 * k, y], [x + s + 14 * k, y], [x + s + 52 * k, y + 40 * k], [x + s - 52 * k, y + 40 * k]], renk, CIZGI, 4); return [x + s, y + 46 * k]; };
const huzme = (c, x, y, genis, boy, o = 0.2) => { c.save(); if (KOYU < 0.3) o *= 0.8; c.globalCompositeOperation = 'screen'; c.globalAlpha = o; c.filter = 'blur(14px)'; const g = c.createLinearGradient(0, y, 0, y + boy); g.addColorStop(0, 'rgba(255,196,120,1)'); g.addColorStop(1, 'rgba(255,170,90,0)'); yol(c, [[x - genis * 0.22, y], [x + genis * 0.22, y], [x + genis, y + boy], [x - genis, y + boy]], g); c.restore(); };
// karartma: her yeri karartır, ışık düşen yerleri açar (delikler: [x, y, yarıçap] sahne koordinatında)
const karart = (c, delik, o = 0.5, renk = '#0E0828') => { const m = c.getTransform(), L = ara('kar2'); L.fillStyle = renk; L.fillRect(0, 0, W, H); L.setTransform(m); if (KOYU < 0.3) o *= 0.26; L.globalCompositeOperation = 'destination-out'; for (const [x, y, r, k = 1] of delik) { const g = L.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(0.45, `rgba(0,0,0,${0.7 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(x - r, y - r, 2 * r, 2 * r); } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = o; c.drawImage(L.canvas, 0, 0); c.restore(); };
const toz = (c, t, x, y, w, h, n = 26, renk = '#FFE2AE') => { c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < n; i++) { const a = (rnd(41, i) + t * 0.0012 * (0.5 + rnd(42, i))) % 1, X = x + ((rnd(43, i) + Math.sin(t / 60 + i) * 0.02) % 1) * w, Y = y + h * (1 - a), r = 1.2 + 2.2 * rnd(44, i); c.globalAlpha = 0.55 * Math.sin(a * Math.PI); daire(c, X, Y, r, r, renk); } c.restore(); };
const onplan = (c, blur, ciz) => { const L = ara('on'); L.setTransform(c.getTransform()); ciz(L); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${blur}px)`; c.drawImage(L.canvas, 0, 0); c.restore(); };
const bulanik = (c, blur, ciz) => onplan(c, blur, ciz);

// ---------------------------------------------------------------- para
const banknot = (c, x, y, w, { rot = 0, don = 1, o = 1 } = {}) => { const h = w * 0.48, k = Math.abs(don) < 0.12 ? 0.12 : Math.abs(don); c.save(); c.globalAlpha *= o; c.translate(x, y); c.rotate(rot); c.scale(1, k); kutuR(c, -w / 2, -h / 2, w, h, w * 0.05, don < 0 ? '#5FA37C' : '#7CCB97', '#1C4634', Math.max(2, w * 0.022)); kutuR(c, -w * 0.44, -h * 0.38, w * 0.88, h * 0.76, w * 0.03, null, '#3F8A63', Math.max(1, w * 0.012)); daire(c, -w * 0.25, 0, h * 0.27, h * 0.27, '#A9E5BC', '#3F8A63', Math.max(1, w * 0.014)); if (w > 40) { daire(c, -w * 0.25, 0, h * 0.12, h * 0.17, '#1C4634'); yazi(c, '100 ₺', w * 0.14, h * 0.16, w * 0.17, '#1C4634'); } c.restore(); };
const paraYagmuru = (c, t, { n = 40, w = 90, x0 = 0, x1 = W, hiz = 7, tohum = 1, y0 = -100, boy = 1300 } = {}) => { for (let i = 0; i < n; i++) { const v = hiz * (0.7 + 0.6 * rnd(tohum, i)), y = y0 + ((rnd(tohum + 1, i) * boy + t * v) % boy), x = lerp(x0, x1, rnd(tohum + 2, i)) + Math.sin(t / 14 + i * 2) * w * 0.5; banknot(c, x, y, w * (0.7 + 0.5 * rnd(tohum + 3, i)), { rot: Math.sin(t / 18 + i) * 0.7, don: Math.cos(t / 7 + i * 1.7) }); } };
const paraYigini = (c, x, y, w, h, n, tohum = 5) => { for (let i = 0; i < n; i++) { const a = i / n, X = x + (rnd(tohum, i) - 0.5) * w * (1 - a * 0.85), Y = y - h * a * (0.75 + 0.25 * rnd(tohum + 1, i)); banknot(c, X, Y, 92, { rot: (rnd(tohum + 2, i) - 0.5) * 1.3, don: 0.45 + 0.5 * rnd(tohum + 3, i) }); } };
const parla = (c, x, y, t, r = 60, renk = '#FFE27A') => { if (t < 0 || t > 12) return; c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 1 - t / 12; c.strokeStyle = renk; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = cikis(t / 9); c.lineWidth = r * 0.1 * (1 - t / 13); c.beginPath(); c.moveTo(x + Math.cos(a) * r * k * 0.55, y + Math.sin(a) * r * k * 0.55); c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); c.stroke(); } c.restore(); };

// ---------------------------------------------------------------- son katman: göz kapağı geçişi, gren, vinyet
const gozKapagi = (c, k, renk = '#0B0614') => { if (k <= 0.001) return; k = clamp(k); const a = H * 0.5 * k, e = 330 * (1 - k); c.save(); c.filter = k < 0.995 ? 'blur(9px)' : 'none'; c.fillStyle = renk; for (const d of [0, 1]) { c.save(); if (d) { c.translate(0, H); c.scale(1, -1); } c.beginPath(); c.moveTo(-60, -60); c.lineTo(W + 60, -60); c.lineTo(W + 60, a * 1.12 + 10 + e * k); c.quadraticCurveTo(W / 2, a * 1.12 + 10 - e * k * 1.1, -60, a * 1.12 + 10 + e * k); c.closePath(); c.fill(); c.restore(); } c.restore(); };
let grenKaro; const son = (c, f, { vinyet = VINYET } = {}) => {
  if (!grenKaro) { grenKaro = katman(512, 512); const d = grenKaro.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 128 + (rnd(77, i) - 0.5) * 120; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } grenKaro.putImageData(d, 0, 0); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1180); g.addColorStop(0, 'rgba(6,3,16,0)'); g.addColorStop(1, `rgba(6,3,16,${vinyet})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const k = Math.floor(f / 2), ox = Math.floor(rnd(5, k) * 512), oy = Math.floor(rnd(6, k) * 512); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.06; for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) c.drawImage(grenKaro.canvas, x, y); c.restore();
};
