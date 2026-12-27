cd /root/w
for x in "ios wide 1920 1080" "ios vertical 1080 1920" "android wide 1920 1080" "android vertical 1080 1920"; do set -- $x
node film.cjs /root/w/$1-$2.mp4 "os=$1&w=$3&h=$4" 60 4 && rm -rf $1-$2.mp4.frames; done; echo done > go.done
