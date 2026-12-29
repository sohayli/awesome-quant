// Kullanım: node betik/render.js <bolum> pano            -> cikti/<bolum>/pano.jpg (her sahneden bir kare)
//           node betik/render.js <bolum> kare 120 240 …  -> cikti/<bolum>/kare/…
//           node betik/render.js <bolum> film [işçi]     -> cikti/<bolum>/sessiz.mp4
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const KOK = path.resolve(__dirname, '..'), [ad, kip, ...arg] = process.argv.slice(2), C = path.join(KOK, 'cikti', ad), TUR = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(KOK, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(KOK) || !fs.existsSync(p) || !fs.statSync(p).isFile()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
  const br = await chromium.launch(), ac = async () => { const p = await br.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { console.error('HATA', e.message); }); await p.goto(`http://127.0.0.1:${srv.address().port}/sayfa.html?b=${ad}`); const b = await p.evaluate(a => window.hazirla(a), ad); return [p, b]; };
  const al = (p, f, kal = 0.95) => p.evaluate(([f, k]) => { window.ciz(f); return document.getElementById('t').toDataURL('image/jpeg', k).slice(23); }, [f, kal]).then(s => Buffer.from(s, 'base64'));
  try {
    if (kip === 'film') {
      const n = Number(arg[0] || 4), t0 = Date.now(), sf = await Promise.all(Array.from({ length: n }, ac)), T = sf[0][1].toplam; fs.writeFileSync(path.join(C, 'kurgu.json'), JSON.stringify(sf[0][1], null, 1)); const parca = [];
      await Promise.all(sf.map(async ([p], i) => { const a = Math.round((T * i) / n), b = Math.round((T * (i + 1)) / n), o = path.join(C, `p${i}.mp4`); parca[i] = o; const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-threads', '1', o], { stdio: ['pipe', 'inherit', 'inherit'] }); for (let f = a; f < b; f++) if (!ff.stdin.write(await al(p, f))) await new Promise(r => ff.stdin.once('drain', r)); ff.stdin.end(); await new Promise((r, h) => ff.on('close', k => (k ? h(new Error('ffmpeg ' + k)) : r()))); }));
      fs.writeFileSync(path.join(C, 'liste.txt'), parca.map(p => `file '${p}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(C, 'liste.txt'), '-c', 'copy', path.join(C, 'sessiz.mp4')]); [...parca, path.join(C, 'liste.txt')].forEach(p => fs.unlinkSync(p)); console.log(`${T} kare, ${((Date.now() - t0) / 1000).toFixed(0)} sn`);
    } else {
      const [p, b] = await ac(); fs.writeFileSync(path.join(C, 'kurgu.json'), JSON.stringify(b, null, 1)); fs.mkdirSync(path.join(C, 'kare'), { recursive: true }); const l = kip === 'pano' ? b.kes.map(q => [q.id, Math.round(q.bas + (q.son - q.bas) * 0.62)]) : arg.map(f => ['f' + f, +f]); const d = []; for (const [id, f] of l) { const o = path.join(C, 'kare', `${id}.jpg`); fs.writeFileSync(o, await al(p, f)); d.push(o); }
      if (kip === 'pano') { const n = d.length, w = 640, h = 360, s = 3; execFileSync('ffmpeg', ['-y', '-v', 'error', ...d.flatMap(o => ['-i', o]), '-filter_complex', d.map((_, i) => `[${i}]scale=${w}:${h}[s${i}]`).join(';') + ';' + d.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${n}:fill=black:layout=` + d.map((_, i) => `${(i % s) * w}_${Math.floor(i / s) * h}`).join('|'), '-frames:v', '1', path.join(C, 'pano.jpg')]); } console.log(JSON.stringify(b.kes.map(q => [q.id, q.bas, q.son])), b.toplam);
    }
  } finally { await br.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
