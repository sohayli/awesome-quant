import React from 'react';
import {
  Hero, Pose, basePose, poseAt, faceAt, kf, clamp, lerp, easeOut, backOut, rnd, camT, LOOKS, LEG_LEN, HEAD, joints, toWorld,
  Study, Desk, Kitchen, KitchenIsland, KITCHEN, islandTop, stand, Tabletop, Classroom, SchoolDesk, Kid, Rooftop, Schematic, SCH, SchLabel, Mug, Cat,
  Foreground, LightVeil, Glow, Sparkle, TitleCard, FloatLabel, FocusRings, HudChip, FONT, ShotProps, ShotMap,
} from '../../engine';

// "Peki ya her göz kırptığında 100 lira kazansaydın?" Güç: göz kapağı kapanır (Lids), açıldığında para düşer.
const PIP = LOOKS.pipHood;
const GOLD = '#FFD75E';
const blinkAt = (t: number, b: number, k = 3, a = 4) => (t < b ? clamp(1 - (b - t) / k) : clamp(1 - (t - b) / a));

/** Kurgusal 100 liralık: düz renk, ışık alan kenarda sıcak çizgi. flip -1..1 döner. */
const Bill: React.FC<{ x: number; y: number; w?: number; rot?: number; flip?: number; o?: number }> = ({ x, y, w = 150, rot = 0, flip = 1, o = 1 }) => {
  const h = w * 0.48;
  const k = Math.max(0.12, Math.abs(flip));
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${k})`} opacity={o}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.05} fill={flip < 0 ? '#4E8F6A' : '#69B487'} stroke="#13241C" strokeWidth={Math.max(2, w * 0.022)} />
      <path d={`M ${w * 0.1} ${-h / 2} L ${w / 2} ${-h / 2} L ${w / 2} ${h / 2} L ${w * 0.3} ${h / 2} Z`} fill="#0E2A1C" opacity={0.16} />
      <rect x={-w * 0.44} y={-h * 0.38} width={w * 0.88} height={h * 0.76} rx={w * 0.03} fill="none" stroke="#2F6B4A" strokeWidth={Math.max(1, w * 0.012)} />
      <circle cx={-w * 0.26} cy={0} r={h * 0.26} fill="#A5DDB8" stroke="#2F6B4A" strokeWidth={Math.max(1, w * 0.014)} />
      <text x={w * 0.13} y={h * 0.17} textAnchor="middle" fontFamily={FONT.title} fontWeight={800} fontSize={w * 0.27} fill="#13382A">100</text>
      <path d={`M ${-w / 2 + 4} ${-h / 2 + 1} L ${w / 2 - 4} ${-h / 2 + 1}`} stroke="#FFD9A0" strokeWidth={Math.max(1, w * 0.014)} opacity={0.8} />
    </g>
  );
};
const Rain: React.FC<{ t: number; seed: number; n: number; w: number; x0: number; x1: number; y0?: number; h?: number; v?: number }> = ({ t, seed, n, w, x0, x1, y0 = -120, h = 1320, v = 8 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const sp = v * (0.7 + 0.6 * rnd(seed, i));
      const y = y0 + ((rnd(seed + 1, i) * h + t * sp) % h);
      return <Bill key={i} x={lerp(x0, x1, rnd(seed + 2, i)) + Math.sin(t / 13 + i * 2) * w * 0.5} y={y} w={w * (0.75 + 0.5 * rnd(seed + 3, i))} rot={Math.sin(t / 17 + i) * 40} flip={Math.cos(t / 7 + i * 1.7)} />;
    })}
  </g>
);
const Heap: React.FC<{ x: number; y: number; w: number; h: number; n: number; seed: number; bw?: number }> = ({ x, y, w, h, n, seed, bw = 96 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const a = i / n;
      return <Bill key={i} x={x + (rnd(seed, i) - 0.5) * w * (1 - a * 0.85)} y={y - h * a * (0.75 + 0.25 * rnd(seed + 1, i))} w={bw} rot={(rnd(seed + 2, i) - 0.5) * 76} flip={0.45 + 0.5 * rnd(seed + 3, i)} />;
    })}
  </g>
);
/** İzleyicinin göz kapakları: k 0 açık, 1 kapalı. Kameranın dışında, tam ekran. */
const Lids: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0.01) return null;
  const y = 560 * k;
  const c = 230 * (1 - k);
  return (
    <g fill="#07050D">
      <path d={`M -20 -20 L 1940 -20 L 1940 ${y + c * k} Q 960 ${y - c * k * 1.4} -20 ${y + c * k} Z`} />
      <path d={`M -20 1100 L 1940 1100 L 1940 ${1080 - y - c * k} Q 960 ${1080 - y + c * k * 1.4} -20 ${1080 - y - c * k} Z`} />
    </g>
  );
};
const shut = (t: number, len: number) => clamp(1 - (len - 1 - t) / 4);
const openK = (t: number) => clamp(1 - (t + 1) / 6);
/** Yakın plan: baş (hx, hy) noktasında, sc büyüklüğünde. */
const face = (hx: number, hy: number, sc: number, p: Partial<Pose>): Pose => ({ ...basePose, x: hx, y: hy - HEAD.y * sc, scale: sc, armL: { a: 14, b: -6 }, armR: { a: 14, b: -6 }, ...p });

// ---- S1: dev yakın plan, kırpar
const S1: React.FC<ShotProps> = ({ t, len }) => {
  const sc = 6.6 * (1 + 0.05 * clamp(t / len));
  return (
    <g>
      <g filter="url(#blur16)"><g transform="translate(-560 -420) scale(1.7)"><Study t={t + 10} id="g1" veil={0.36} /></g></g>
      <rect width={1920} height={1080} fill="#07040C" opacity={0.18} />
      <Hero look={PIP} pose={face(960, 600, sc, { yaw: 0.1, look: kf(t, [[0, -0.8], [10, -0.8], [13, 0.4]]), expr: 'neutral', blink: blinkAt(t, len - 4, 4, 5) })} rimId="rimR" shadow={0} />
      <Lids k={shut(t, len)} />
    </g>
  );
};
// ---- S2: orta plan, para avuca düşer
const S2: React.FC<ShotProps> = ({ t, len }) => {
  const pose = poseAt(t, [
    { f: 0, p: { x: 930, y: 712, yaw: 0.35, look: 0.2, armR: { a: 20, b: -4 } } },
    { f: 9, p: { armR: { a: 66, b: 34 }, look: 0.9 }, ease: easeOut },
    { f: 13, p: { armR: { a: 58, b: 30 }, squash: 0.02 } },
    { f: 18, p: { armR: { a: 62, b: 32 }, squash: 0 } },
  ]);
  const h = toWorld(pose, joints(pose).armR.end);
  const k = clamp(t / 12);
  return (
    <g>
      <g transform={camT(kf(t, [[0, 985], [len, 1000]]), 580, kf(t, [[0, 1.75], [len, 1.92]]))}>
        <Study t={t + 40} id="g2" veil={0.36} />
        <Hero look={PIP} pose={{ ...pose, ...faceAt(t, [[0, 'neutral'], [9, 'shock'], [28, 'smug']]) }} rimId="rimR" shadow={0} />
        <Desk x0={520} x1={820} y={730} laptop={false} />
        <Bill x={lerp(h.x + 60, h.x + 6, easeOut(k))} y={lerp(180, h.y - 16, k * k)} w={104} rot={k < 1 ? Math.sin(t * 0.7) * 40 : -8} flip={k < 1 ? Math.cos(t * 0.6) : 0.9} />
        <Glow x={h.x} y={h.y - 20} r={150} o={0.5 * clamp((t - 11) / 3)} />
        <Sparkle x={h.x + 70} y={h.y - 70} t={t - 12} s={0.9} />
        <FloatLabel x={h.x + 40} y={h.y - 110} t={t - 13} text="+100 TL" color={GOLD} size={54} />
        <Foreground blur={10}><path d="M 1430 1000 Q 1320 800 1380 610 Q 1410 800 1530 980 Z" fill="#0E1610" /></Foreground>
      </g>
      <Lids k={openK(t)} />
    </g>
  );
};
// ---- S3: mutfak, kahve
const S3_ST = stand(KITCHEN, 0.42, 0.4);
const S3_MUG = islandTop(0.56, 0.45);
const S3: React.FC<ShotProps> = ({ t, len }) => {
  const pose = poseAt(t, [
    { f: 0, p: { x: S3_ST.x, y: S3_ST.y, scale: S3_ST.scale, yaw: 0.45, look: 0.7, armR: { a: 20, b: -8 }, armL: { a: 12, b: -8 } } },
    { f: 9, p: { armR: { a: 56, b: 0 } }, ease: easeOut },
    { f: 14, p: { armR: { a: 50, b: 0 } } },
  ]);
  const f = faceAt(t, [[0, 'happy'], [12, 'neutral']]);
  return (
    <g>
      <g transform={camT(kf(t, [[0, 965], [len, 985]]), 575, kf(t, [[0, 1.45], [len, 1.6]]))}>
        <Kitchen t={t + 40} id="gk" veil={0.42} />
        <Hero look={PIP} pose={{ ...pose, ...f, blink: Math.max(f.blink, blinkAt(t, len - 4, 4, 5)) }} rimId="rimR" shadow={0} />
        <KitchenIsland />
        <Mug x={S3_MUG.x} y={S3_MUG.y} rot={0} f={t} />
        <Foreground blur={10}><path d="M 1290 1000 Q 1330 780 1440 720 Q 1400 840 1420 1000 Z" fill="#0E1610" /></Foreground>
      </g>
      <Lids k={shut(t, len)} />
    </g>
  );
};
// ---- S4: tezgâh, tepeden: para fincanın yanına iner, fiyat çizilir
const S4: React.FC<ShotProps> = ({ t, len }) => {
  const k = clamp(t / 12);
  const cut = clamp((t - 18) / 5);
  const st = backOut(clamp((t - 24) / 7));
  return (
    <g>
      <g transform={camT(960, 540, kf(t, [[0, 1.0], [len, 1.1]]))}>
        <Tabletop edge={1400} />
        <LightVeil id="g4v" lights={[[860, 480, 780]]} o={0.5} />
        <Glow x={820} y={420} r={640} o={0.32} />
        <ellipse cx={655} cy={575} rx={262} ry={190} fill="#000" opacity={0.3} />
        <ellipse cx={640} cy={550} rx={255} ry={182} fill="#D9D2C6" stroke="#1D2033" strokeWidth={7} />
        <ellipse cx={640} cy={520} rx={166} ry={122} fill="#F4F1EA" stroke="#1D2033" strokeWidth={7} />
        <ellipse cx={640} cy={512} rx={138} ry={98} fill="#5B3A26" stroke="#1D2033" strokeWidth={5} />
        <path d="M 640 566 C 540 506 590 446 640 488 C 690 446 740 506 640 566 Z" fill="#D9A878" transform={`rotate(${Math.sin(t / 30) * 6} 640 512)`} />
        {[-50, 10, 64].map((d, i) => (
          <path key={i} d={`M ${640 + d} 450 q ${Math.sin(t / 6 + i) * 26} -60 0 -120 q ${Math.sin(t / 6 + i + 2) * 30} -60 0 -120`} stroke="#FFF3DC" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.14} />
        ))}
        <g transform="translate(1330 470) rotate(8)">
          <rect x={-150} y={-210} width={320} height={440} fill="#000" opacity={0.28} />
          <rect x={-165} y={-225} width={320} height={440} fill="#F4F1EA" stroke="#1D2033" strokeWidth={5} />
          <text x={-5} y={-150} textAnchor="middle" fontFamily={FONT.hand} fontWeight={700} fontSize={62} fill="#1D2033">Fiş</text>
          {[0, 1, 2].map((i) => <rect key={i} x={-125} y={-112 + i * 40} width={150 + ((i * 53) % 90)} height={11} fill="#CDC4B4" />)}
          <text x={-5} y={90} textAnchor="middle" fontFamily={FONT.ui} fontSize={78} fill="#1D2033">90 TL</text>
          {cut > 0 ? <path d={`M -125 78 L ${lerp(-125, 118, cut)} ${lerp(78, 46, cut)}`} stroke="#D9463B" strokeWidth={14} strokeLinecap="round" /> : null}
          {t >= 24 ? <g transform={`translate(-5 170) rotate(-6) scale(${st})`}><text textAnchor="middle" fontFamily={FONT.hand} fontWeight={700} fontSize={74} fill="#D9463B">Bedava!</text></g> : null}
        </g>
        <ellipse cx={985} cy={862} rx={215} ry={60} fill="#000" opacity={0.3 * k} />
        <Bill x={lerp(1180, 980, easeOut(k))} y={lerp(-260, 830, k * k)} w={410 * lerp(1.5, 1, k)} rot={k < 1 ? lerp(-80, -7, easeOut(k)) : -7 + Math.sin((t - 12) * 1.2) * 5 * Math.exp(-(t - 12) / 5)} flip={k < 1 ? Math.cos(t * 0.52) : 1} />
        <Sparkle x={1200} y={730} t={t - 12} s={2} />
      </g>
      <Lids k={openK(t)} />
    </g>
  );
};
// ---- S5: sınıf, sırada gergin
const S5: React.FC<ShotProps> = ({ t, len }) => {
  const f = faceAt(t, [[0, 'worried']]);
  return (
    <g>
      <g transform={camT(1235, 610, kf(t, [[0, 1.8], [len, 1.95]]))}>
        <Classroom t={t + 100} id="gc5" board={<g />} />
        <Hero look={PIP} pose={{ ...basePose, x: 1260, y: 760, yaw: -0.3, look: kf(t, [[0, -0.8], [9, -0.8], [13, 0.5]]), armL: { a: 30, b: 60 + Math.sin(t / 2) * 6 }, armR: { a: 30, b: 60 }, ...f, blink: Math.max(f.blink, blinkAt(t, len - 4, 4, 5)) }} rimId="rimL" shadow={0} />
        <SchoolDesk x={1260} />
        <Foreground blur={16}><Kid x={860} y={1010} s={2.3} look={{ hair: 'curly', hairC: '#120E18', top: '#1E1A28' }} t={t} /></Foreground>
      </g>
      <Lids k={shut(t, len)} />
    </g>
  );
};
// ---- S6: bütün sınıf bakar, para yağar
const S6: React.FC<ShotProps> = ({ t, len }) => {
  const f = faceAt(t, [[0, 'oops'], [26, 'smug']]);
  const h = clamp(t / 30);
  return (
    <g>
      <g transform={camT(kf(t, [[0, 1130], [len, 1110]]), 590, kf(t, [[0, 1.16], [len, 1.28]]))}>
        <Classroom t={t + 140} id="gc6" board={<text x={740} y={330} textAnchor="middle" fontFamily={FONT.hand} fontWeight={700} fontSize={78} fill="#E8F0E4">SINAV</text>} />
        <Rain t={t + 40} seed={71} n={18} w={62} x0={960} x1={1560} v={9} />
        <Glow x={1260} y={640} r={330} o={0.45} />
        <Hero look={PIP} pose={{ ...basePose, x: 1260, y: 760, yaw: -0.2, look: kf(t, [[0, -0.9], [12, -0.9], [16, 0.9], [24, 0.9], [27, 0]]), armL: { a: 40, b: 60 }, armR: { a: 40, b: 60 }, ...f }} rimId="rimL" shadow={0} />
        <SchoolDesk x={1260} />
        <Heap x={1262} y={756} w={330} h={70 * h} n={Math.floor(26 * h) + 1} seed={90} bw={72} />
        <Rain t={t + 10} seed={81} n={9} w={96} x0={700} x1={1620} v={14} />
        <Foreground blur={6}>
          <Kid x={690} y={1000} s={2.4} look={{ hair: 'curly', hairC: '#1A1420', top: '#2A2436' }} t={t} />
          <Kid x={1660} y={1010} s={2.2} look={{ hair: 'bun', hairC: '#2A1814', top: '#33303E' }} t={t + 5} />
        </Foreground>
      </g>
      <Lids k={openK(t)} />
    </g>
  );
};
// ---- S7: başlık
const S7: React.FC<ShotProps> = ({ t, len }) => {
  const pose = poseAt(t, [
    { f: 0, p: { x: 960, y: 840 - LEG_LEN * 0.68, scale: 0.68, armL: { a: 20, b: 6 }, armR: { a: 20, b: 6 } } },
    { f: 12, p: {} },
    { f: 19, p: { armL: { a: 150, b: 10 }, armR: { a: 150, b: 10 }, squash: -0.04 }, ease: easeOut },
    { f: 24, p: { armL: { a: 142, b: 16 }, armR: { a: 142, b: 16 }, squash: 0 } },
  ]);
  return (
    <g transform={camT(960, kf(t, [[0, 520], [len, 556]]), kf(t, [[0, 1.0], [len, 1.12]]))}>
      <Rooftop t={t} sunX={960} sunY={690 - 40 * easeOut(clamp(t / 40))} cityLit={1.6} />
      <Rain t={t + 30} seed={11} n={34} w={44} x0={0} x1={1920} v={4} />
      <Heap x={960} y={862} w={520} h={64} n={46} seed={33} bw={70} />
      <Hero look={PIP} pose={{ ...pose, ...faceAt(t, [[0, 'happy']]), sway: Math.sin(t / 6) * 8 }} rimId="rimR" shadow={0.5} />
      <Rain t={t} seed={21} n={12} w={92} x0={0} x1={1920} v={8} />
      <TitleCard t={t} lines={['PEKİ YA HER GÖZ KIRPTIĞINDA', '100 LİRA KAZANSAYDIN?']} accent="100" accentT={48} size={100} y={165} />
    </g>
  );
};
// ---- S8: yakın plan, art arda kırpar
const S8: React.FC<ShotProps> = ({ t, len }) => {
  const step = (len - 8) / 15;
  let b = 0;
  for (let i = 0; i < 15; i++) b = Math.max(b, blinkAt(t, 4 + i * step, 1.2, 1.6));
  const n = Math.max(0, Math.min(15, Math.floor((t - 4) / step) + 1));
  return (
    <g>
      <g filter="url(#blur16)"><g transform="translate(-560 -400) scale(1.7)"><Study t={t + 90} id="g8" veil={0.36} /></g></g>
      {Array.from({ length: 15 }).map((_, i) => {
        const u = t - 4 - i * step;
        if (u < 0 || u > 24) return null;
        const d = i % 2 ? 1 : -1;
        return <Bill key={i} x={960 + d * (170 + u * (17 + 9 * rnd(7, i)))} y={430 - u * 20 + u * u * 1.6 + 60 * rnd(8, i)} w={170} rot={d * u * 8} flip={Math.cos(u / 3)} />;
      })}
      <Hero look={PIP} pose={face(960, 610 + Math.sin(t / 3) * 6, 3.6, { yaw: 0, expr: 'shock', blink: b, headTilt: Math.sin(t / 7) * 3, sway: Math.sin(t / 5) * 8 })} rimId="rimR" shadow={0} />
      <HudChip f={t} label={`1 DAKİKA: ${n}`} />
    </g>
  );
};
// ---- S9: oda para dolu
const S9: React.FC<ShotProps> = ({ t, len }) => {
  const k = easeOut(clamp((t + 12) / 40));
  const v = Math.round((90000 * easeOut(clamp((t - 4) / 42))) / 100) * 100;
  return (
    <g>
      <g transform={camT(980, kf(t, [[0, 600], [len, 560]]), kf(t, [[0, 1.12], [len, 1.0]]))}>
        <Study t={t + 160} id="g9" veil={0.28} />
        <Heap x={480} y={1010} w={820} h={330 * k} n={110} seed={51} />
        <Heap x={1500} y={1010} w={820} h={360 * k} n={120} seed={52} />
        <Heap x={980} y={980} w={640} h={210 * k} n={90} seed={53} />
        <Hero look={PIP} pose={{ ...basePose, x: 980, y: 985 - 205 * k - LEG_LEN * 0.95, scale: 0.95, armL: { a: 140 + Math.sin(t / 3) * 12, b: 14 }, armR: { a: 140 - Math.sin(t / 3) * 12, b: 14 }, ...faceAt(t, [[0, 'happy']]), sway: Math.sin(t / 4) * 9 }} rimId="rimR" shadow={0} />
        <Heap x={980} y={1130} w={2000} h={150} n={120} seed={54} />
        <Rain t={t} seed={61} n={26} w={84} x0={80} x1={1880} v={10} />
      </g>
      <HudChip f={t} label={`1 SAAT: ${v.toLocaleString('tr-TR')} TL`} />
    </g>
  );
};
// ---- S10: gece, telefon ışığı, göz kırpmaz
const S10: React.FC<ShotProps> = ({ t, len }) => {
  const sc = 3.5 * (1 + 0.08 * clamp(t / len));
  return (
    <g>
      <g filter="url(#blur16)"><g transform="translate(-520 -420) scale(1.65)"><Study t={t + 200} id="g10" night /></g></g>
      <rect width={1920} height={1080} fill="#05070F" opacity={0.45} />
      <Glow x={960} y={960} r={820} kind="cool" o={0.75 + 0.05 * Math.sin(t * 1.3)} />
      <Hero look={PIP} pose={face(960, 520, sc, { yaw: 0, look: Math.sin(t / 7) * 0.25, expr: 'tired', armL: { a: 16, b: -30 }, armR: { a: 16, b: -30 } })} rimId="rimBlue" shadow={0} />
      <g>
        <rect x={800} y={846} width={320} height={420} rx={40} fill="#12101C" stroke="#05040A" strokeWidth={10} />
        <path d="M 842 848 L 1078 848" stroke="#9CC4FF" strokeWidth={6} opacity={0.9} />
        <rect x={826} y={874} width={96} height={96} rx={26} fill="#1F1C2C" />
        <circle cx={856} cy={904} r={15} fill="#07060C" stroke="#3A3650" strokeWidth={4} />
        <circle cx={892} cy={940} r={11} fill="#07060C" stroke="#3A3650" strokeWidth={4} />
        {[-1, 1].map((s) => [0, 1, 2].map((i) => <ellipse key={`${s}${i}`} cx={960 + s * 158} cy={940 + i * 58} rx={42} ry={28} fill={PIP.hand} stroke={PIP.line} strokeWidth={9} />))}
      </g>
      <Glow x={960} y={860} r={420} kind="cool" o={0.4} />
    </g>
  );
};
// ---- S11: şema, 15 ve 3
const Eye: React.FC<{ x: number; y: number; k: number; c: string }> = ({ x, y, k, c }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={c} strokeWidth={6} strokeLinecap="round">
    <path d={`M -90 0 Q 0 ${-104 * (1 - k)} 90 0 Q 0 ${k > 0.5 ? 30 : 92} -90 0 Z`} />
    {k < 0.5 ? <circle r={28} fill={c} stroke="none" /> : null}
  </g>
);
const S11: React.FC<ShotProps> = ({ t, len }) => (
  <g transform={camT(960, 540, kf(t, [[0, 1], [len, 1.05]]))}>
    <Schematic t={t} id="gsch" />
    <SchLabel x={960} y={150} t={t + 4} text="BİR DAKİKADA GÖZ KIRPMA" size={50} />
    {[{ x: 560, n: 15, l: 'NORMALDE', c: SCH.live, d: 0 }, { x: 1360, n: 3, l: 'EKRANA BAKARKEN', c: '#FF5A6A', d: 8 }].map((q) => (
      <g key={q.x}>
        <Eye x={q.x} y={280} k={q.d ? 0 : blinkAt(t % 9, 5, 2, 2)} c={q.c} />
        {Array.from({ length: q.n }).map((_, i) => {
          const u = t - q.d - i + 5;
          return u > 0 ? <rect key={i} x={q.x - 170} y={850 - i * 32} width={340 * backOut(clamp(u / 6))} height={22} rx={6} fill={q.c} opacity={0.9} /> : null;
        })}
        <SchLabel x={q.x} y={950} t={t + 4 - q.d} text={q.l} size={40} />
        <text x={q.x + 260} y={870 - (q.n - 1) * 16 + 30} textAnchor="middle" fontFamily={FONT.ui} fontSize={110} fill={q.c}>{Math.max(0, Math.min(q.n, Math.floor(t - q.d + 5)))}</text>
      </g>
    ))}
    <SchLabel x={1360} y={600} t={t - 18} text="5 KATA KADAR AZ" size={64} color="#FF8A93" />
  </g>
);
// ---- S12: "Bu gerçek."
const S12: React.FC<ShotProps> = ({ t, len }) => {
  const pose = face(960 + Math.sin(t * 1.9) * 2, 640, 7.4 * (1 + 0.06 * clamp(t / len)), { yaw: 0, expr: 'worried' });
  return (
    <g>
      <g filter="url(#blur16)"><g transform="translate(-520 -420) scale(1.65)"><Study t={t + 260} id="g12" night /></g></g>
      <rect width={1920} height={1080} fill="#05070F" opacity={0.4} />
      <Glow x={960} y={1080} r={900} kind="cool" o={0.6} />
      <Hero look={PIP} pose={pose} rimId="rimBlue" shadow={0} />
    </g>
  );
};
// ---- S13: kızıl çatı, izleyiciye bakar, göz kapağı kapanır, karanlıkta para
const S13: React.FC<ShotProps> = ({ t, len }) => {
  const end = len - 38;
  const red = easeOut(clamp(t / 14));
  const e = kf(t, [[0, 0], [24, 0], [42, 1]]);
  const f = faceAt(t, [[0, 'neutral'], [40, 'smug']]);
  const pose = face(960, lerp(520, 560, e), lerp(2.3, 4.3, e), { yaw: kf(t, [[0, -0.55], [16, -0.55], [24, 0]]), look: kf(t, [[0, -0.8], [16, -0.8], [24, 0]]), headTilt: kf(t, [[28, 0], [46, -6]]), ...f });
  const u = t - end - 9;
  return (
    <g>
      <g filter="url(#blur6)"><g transform={camT(960, 560, 1.25)}><Rooftop t={t + 230} sunX={1220} sunY={600} red={red} blackout={clamp((t - 20) / 36)} lightsOut={clamp((t - 40) / 16)} low={150} cityLit={2.6} /></g></g>
      <Hero look={PIP} pose={{ ...pose, glint: clamp((t - 48) / 8), glintColor: GOLD }} rimId="rimRed" shadow={0} />
      <HudChip f={t} label="SENİN SAYACIN: ?" />
      <Lids k={clamp(1 - (end - t) / 6)} />
      {u >= 0 ? (
        <g>
          <Glow x={960} y={540} r={520} o={0.5 * clamp(u / 5)} />
          <g transform={`translate(960 590) scale(${backOut(clamp(u / 7))})`}><text textAnchor="middle" fontFamily={FONT.title} fontWeight={800} fontSize={170} fill={GOLD} stroke="#1A1230" strokeWidth={16} paintOrder="stroke">+100 TL</text></g>
          <Sparkle x={1290} y={440} t={u} s={2} />
        </g>
      ) : null}
    </g>
  );
};
export const SHOTS: ShotMap = { S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13 };
