#!/usr/bin/env bash
# Tek komut: ./yap.sh <bolum>     (ses.py daha önce çalışmış olmalı; satır sesleri cikti/<bolum>/satir içinde)
set -euo pipefail; cd "$(dirname "$0")"; b=$1; C=cikti/$b
node betik/render.js "$b" film "${ISCI:-4}"
python3 betik/efekt.py "$b"
ffmpeg -y -v error -i $C/sessiz.mp4 -i $C/karisim.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -shortest $C/$b.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 $C/$b.mp4; ffmpeg -hide_banner -nostats -i $C/$b.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
