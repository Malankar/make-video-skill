#!/bin/bash
# Checks a finished video: streams, length, loudness, long silences, and a frame sheet from the middle of each scene.
# Run from the project folder: bash ~/.claude/skills/make-video/scripts/check.sh <video.mp4> <voice>
# Then look at build/<voice>/check/sheet.png with the Read tool.
set -euo pipefail
F="$1"; V="${2:-kokoro}"
FF=/opt/homebrew/bin/ffmpeg; [ -x "$FF" ] || FF=ffmpeg
FP=/opt/homebrew/bin/ffprobe; [ -x "$FP" ] || FP=ffprobe
"$FP" -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,sample_rate -of compact "$F"
"$FF" -hide_banner -i "$F" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated loudness" | tail -1
echo "silences over 2 s: $("$FF" -hide_banner -i "$F" -af silencedetect=noise=-40dB:d=2 -f null - 2>&1 | grep -c silence_start || true)"
mkdir -p "build/$V/check"
# one frame 70% into each scene, so most build stages and a caption are showing
python3 -I - "$F" "$V" "$FF" <<'E'
import json, subprocess, sys, os, math
F, V, FF = sys.argv[1:4]
t = json.load(open(f'build/{V}/timeline.json'))
out = f'build/{V}/check'
frames = []
for s in t:
    at = s['start'] + s['len'] * 0.7
    p = f"{out}/{s['id']}.png"
    subprocess.run([FF, '-v', 'error', '-y', '-ss', f'{at:.2f}', '-i', F, '-frames:v', '1', '-vf', 'scale=640:-1', p], check=True)
    frames.append(p)
cols = 3
rows = math.ceil(len(frames) / cols)
inputs = [a for p in frames for a in ('-i', p)]
# tile fills any empty cells in the last row with black
fc =''.join(f'[{i}:v]' for i in range(len(frames))) + f'concat=n={len(frames)}:v=1:a=0,tile={cols}x{rows}'
subprocess.run([FF, '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-frames:v', '1', f'{out}/sheet.png'], check=True)
print('sheet:', os.path.abspath(f'{out}/sheet.png'))
print('scenes:', [(s['id'], s['start']) for s in t])
E
