#!/usr/bin/env bash
# Check the finished file: format, exact length, loudness, frozen frames, black frames.
cd "$(dirname "$0")"; F=${1:-../output/iq-video.mp4}
ffprobe -v error -count_frames -show_entries stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,duration,sample_rate,channels:format=duration,size -of default=nw=1 "$F" &
ffmpeg -hide_banner -nostats -i "$F" -vn -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:" &
# freezedetect: report any stretch of 0.2 s or more without visible movement
(ffmpeg -hide_banner -nostats -i "$F" -an -vf "scale=960:-2,freezedetect=n=-70dB:d=0.2,blackdetect=d=0.05:pix_th=0.05" -f null - 2>&1 | grep -E "freeze_|black_start" || echo "no frozen or black stretches") &
wait
