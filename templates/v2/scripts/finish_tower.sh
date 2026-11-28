# video.mp4 + captions.ass + mix.wav -> final.mp4, then QA
cd /d/ProjectZ/citicorp-short/out/tower || exit 1
ffmpeg -y -v error -i video.mp4 -i mix.wav -map 0:v -map 1:a -vf "ass=captions.ass" -c:v libx264 -preset slow -b:v 14M -maxrate 16M -bufsize 28M \
  -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart final.mp4 && \
cd ../.. && python scripts/short_qa.py out/tower/final.mp4 out/tower/qa 2>&1 | tail -15
