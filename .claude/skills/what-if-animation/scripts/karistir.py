"""Son karışım (master.py'den sonra): konuşma varken efekt ve müziği kısar, sesi -14 LUFS'a getirir, videoyu küçültür.
Studio klasöründen:  python3 <skill>/scripts/karistir.py <slug>     -> out/<slug>/<slug>-final.mp4
Yalnız ses değiştiyse yeniden render gerekmez: sfx.py + bu betik yeter."""
import json, re, subprocess, sys
from wi import ep_dir, load_json, out_dir, stem
slug = sys.argv[1]; o = out_dir(slug); a = load_json(ep_dir(slug) / 'timeline.json')['audio']
g = (f"[1]volume={a['voiceVol']},apad,asplit=2[v][k];[2]volume={a['sfxVol']},apad[s];[3]volume={a.get('musicVol', 0)},apad[m];[s][m]amix=2:normalize=0[b];"
     "[b][k]sidechaincompress=threshold=0.02:ratio=5:attack=6:release=160[d];[v]acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2[w];[w][d]amix=2:normalize=0")
src = ['-i', str(o / f'{slug}-raw.mp4')] + sum([['-i', str(stem(slug, n))] for n in ('voice', 'sfx', 'music')], [])
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *src, '-filter_complex', g + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[a]', '-map', '[a]', '-shortest', '-t', str(load_json(ep_dir(slug) / 'timeline.json')['total'] / 30), '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(r[r.rfind('{'):r.rfind('}') + 1]); kaz = -14 - float(m['input_i'])
subprocess.run(['ffmpeg', '-y', '-v', 'error', *src, '-filter_complex', g + f',volume={kaz:.2f}dB,alimiter=limit=0.82:level=0:attack=3:release=60,aresample=48000[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(o / f'{slug}-final.mp4')], check=True)
e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(o / f'{slug}-final.mp4'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
print(re.findall(r'(I|Peak):\s+(-?[\d.]+)', e[e.rfind('Summary'):]))
