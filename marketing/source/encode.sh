# encode.sh in.mp4 music.wav out.mp4 [crf]   adds the music and makes the final file
ffmpeg -v error -y -i "$1" -i "$2" -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${4:-21} -maxrate 8M -bufsize 16M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "$3"
