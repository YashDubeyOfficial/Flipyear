# Makes the four how-to videos and the four promo videos, about 20 minutes on 4 cores.
cd /root/w
python3 audio.py; python3 audio-howto.py
for page in howto film; do for x in "ios vertical 1080 1920" "ios wide 1920 1080" "android vertical 1080 1920" "android wide 1920 1080"; do set -- $x
o=r-$page-$1-$2.mp4; PAGE=$page node film.cjs /root/w/$o "os=$1&w=$3&h=$4" 60 4 && rm -rf $o.frames
[ $page = film ] && bash encode.sh $o music.wav flipsy-promo-$1-$2.mp4 || bash encode.sh $o music-howto.wav flipsy-how-to-$1-$2.mp4
done; done
