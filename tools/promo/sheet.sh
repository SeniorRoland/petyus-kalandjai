# contact sheet of a part's pictures: bash sheet.sh aug
for f in $(ls out/stills/$1-*.png | sort); do echo "file '$(pwd -W)/$f'"; done > out/_list.txt
node_modules/ffmpeg-static/ffmpeg.exe -y -loglevel error -f concat -safe 0 -i out/_list.txt -vf "scale=480:270,tile=4x4" -frames:v 1 out/sheet-$1.jpg
