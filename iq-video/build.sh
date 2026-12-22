#!/usr/bin/env bash
# Rebuild ../output/iq-video.mp4 from scratch.
#   MODELS=dir with kokoro-ts.onnx + voices-v1.0.bin   PYTHON=python with the packages from requirements.txt
set -euo pipefail
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
[ -n "${MODELS:-}" ] && "$PY" audio/voiceover.py --models "$MODELS"   # skip to reuse the existing voiceover
"$PY" audio/mix.py
npx tsc --noEmit
mkdir -p build ../output
node render.mjs video build/video.mp4
# mux: exactly 1800 frames of video and 60.000 s of audio
ffmpeg -v error -y -i build/video.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -t 60 -movflags +faststart ../output/iq-video.mp4
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,duration:format=duration -of default=nw=1 ../output/iq-video.mp4
