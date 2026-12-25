#!/usr/bin/env bash
# Freesound CC0 녹음을 잘라 게임 소리로 가공한다. 원본은 번호.mp3 (https://freesound.org/s/번호/)
# 사용: bash tools/sounds.sh 원본폴더 src/sounds     (ffmpeg 필요)
set -euo pipefail
S=$1 O=$2 T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
# out 이름 종류(loop=평균 -23dB, shot=최고 -1.5dB) 채널 : 임시 wav의 음량을 맞춰 mp3로 저장
out() {
  local g; g=$(ffmpeg -nostdin -hide_banner -i "$T/$1.wav" -af volumedetect -f null - 2>&1 | awk -v k="$2" '/mean_volume/{m=$5}/max_volume/{x=$5}END{print k=="loop" ? -23-m : -1.5-x}')
  ffmpeg -nostdin -v error -y -i "$T/$1.wav" -af "volume=${g}dB,alimiter=limit=.85:level=0" -b:a "$((32 + 32 * $3))k" "$O/$1.mp3"
}
# make 이름 종류 채널 필터 원본...   필터의 결과는 [o]
make() { local n=$1 k=$2 c=$3 f=$4 a=(); shift 4; for i; do a+=(-i "$S/$i.mp3"); done; ffmpeg -nostdin -v error -y "${a[@]}" -filter_complex "$f" -map '[o]' -ac "$c" -ar 44100 "$T/$n.wav"; out "$n" "$k" "$c"; }
R='aformat=sample_rates=44100:channel_layouts=stereo'
rate() { echo "asetrate=44100*$1,aresample=44100"; }                      # 테이프처럼 늘려 음도 함께 낮춘다
cut() { echo "atrim=$1:$2,asetpts=N/SR/TB"; }
# 끝을 처음에 겹쳐 이음매 없이 돈다: seam 길이 겹침. mp3는 파일 양 끝이 뭉개지므로 0.05초씩 더 담고, 게임은 그 안쪽만 돌린다
seam() { echo "asplit[a][b];[a]$(cut "$2" "$(awk "BEGIN{print $1+$2}")")[a1];[b]$(cut 0 "$2")[b1];[a1][b1]acrossfade=d=$2:c1=qsin:c2=qsin,aloop=loop=2:size=$(awk "BEGIN{print int($1*44100)}"),$(cut "$(awk "BEGIN{print $1-0.05}")" "$(awk "BEGIN{print 2*$1+0.05}")")[o]"; }

# 계속 도는 소리
make room   loop 2 "[0]$R,$(cut 4 36),highpass=f=35,$(seam 26 4)" 670070 &
make hum    loop 1 "[0]$R,highpass=f=80,$(cut 0.02 1.19),$(seam 0.9 0.25)" 269721 &
make bed    loop 2 "[0]$R,$(rate 0.25),lowpass=f=700,aecho=0.8:0.7:310|730:0.5|0.35[p];[1]$R,$(cut 30 58),$(rate 0.5),lowpass=f=420,volume=5dB[q];[p][q]amix=2:normalize=0,$(cut 4 36),$(seam 27 5)" 383879 841263 &
make tense  loop 2 "[0]$R,$(cut 0 5),$(rate 0.22),lowpass=f=2200,aecho=0.8:0.8:470|910:0.5|0.4,$(cut 0 22),$(seam 17 4.5)" 378249 &
make chase  loop 2 "[0]$R,$(rate 0.5),$(cut 2 22),volume=22dB[l];[0]$R,$(cut 2 22),$(rate 1.06),tremolo=f=7:d=0.7,volume=20dB[h];[1]$R,$(cut 2 6),$(rate 0.8),highpass=f=60,aloop=loop=5:size=220500,volume=10dB[m];[l][h][m]amix=3:duration=shortest:normalize=0,asoftclip=type=tanh,$(cut 0 18),$(seam 15 2)" 805634 383879 &
make breath loop 1 "[0]$R,$(cut 0 6.6),highpass=f=140,afftdn=nr=10,$(seam 5.8 0.7)" 554906 &
make rasp   loop 1 "[0]$R,$(cut 23 31.4),$(rate 0.74),lowpass=f=3600,$(seam 9.6 1.5)" 830016 &
make chair  loop 1 "[0]$R,$(cut 2 8),highpass=f=90,afftdn=nr=12,$(seam 4.8 1)" 369871 &
wait
# 한 번 나는 소리
make scream shot 1 "[0]$R,$(cut 9.6 12),$(rate 0.82),volume=6dB[a];[0]$R,$(cut 14 16),$(rate 1.45),volume=4dB[b];[1]$R,$(cut 0 3),$(rate 1.6)[c];[a][b][c]amix=3:normalize=0,volume=8dB,asoftclip=type=atan,afade=t=in:d=0.02,$(cut 0 1.9),afade=t=out:st=1.1:d=0.8[o]" 815133 378249 &
make sting  shot 1 "[0]$R,$(cut 2.4 5),highpass=f=280,afade=t=in:d=0.03,afade=t=out:st=0.6:d=2[o]" 378249 &
make chime  shot 1 "[0]$R,$(cut 101.7 103.6),$(rate 0.42),aecho=0.8:0.6:180|390:0.4|0.25,afade=t=out:st=1.4:d=2.6,$(cut 0 4)[o]" 432248 &
make suck   shot 1 "[0]$R,$(cut 0 2),$(rate 1.2),areverse,afade=t=in:d=1.2,asoftclip[o]" 378249 &
make crack  shot 1 "[0]$R,$(cut 0.33 0.6),$(rate 0.8),highpass=f=150,afade=t=out:st=0.15:d=0.18[o]" 718592 &
make pen    shot 1 "[0]$R,highpass=f=1200,asplit[x][y];[x]$(cut 2.49 2.62),afade=t=out:st=0.06:d=0.07[a];[y]$(cut 3.79 3.95),afade=t=out:st=0.08:d=0.08[b];[a][b]concat=n=2:v=0:a=1[o]" 841252 &
make shut   shot 1 "[0]$R,$(cut 8.12 9.5),afade=t=out:st=0.7:d=0.6[o]" 450792 &
make open   shot 1 "[0]$R,$(cut 4.18 5.3),$(rate 1.08),afade=t=out:st=0.5:d=0.5[o]" 450792 &
wait
make lift   shot 1 "[0]$R,$(cut 73.6 79.6),afade=t=in:d=0.3,afade=t=out:st=3.5:d=2.5[o]" 841263 &
make thud   shot 1 "[0]$R,$(rate 0.5),lowpass=f=900,aecho=0.8:0.6:260|570:0.4|0.25,afade=t=out:st=2.4:d=1.4,$(cut 0 3.9)[o]" 439435 &
make printer shot 1 "[0]$R,$(cut 1.4 8),afade=t=in:d=0.1,afade=t=out:st=5.2:d=1.3[o]" 383879 &
make flick  shot 1 "[0]$R,$(cut 18.05 19.5),highpass=f=100,afade=t=in:d=0.02,afade=t=out:st=0.9:d=0.5[o]" 232446 &
make laugh  shot 1 "[0]$R,$(cut 5.4 10.2),$(rate 0.74),highpass=f=90,lowpass=f=4200,asplit[a][b];[b]$(rate 0.5),volume=-7dB[c];[a][c]amix=2:duration=first:normalize=0,aecho=0.8:0.5:90|210:0.25|0.18,asoftclip,afade=t=in:d=0.05,afade=t=out:st=5:d=1.4[o]" 686444 &
make laugh2 shot 1 "[0]$R,$(cut 0.1 5),$(rate 0.86),highpass=f=110,lowpass=f=4600,aecho=0.8:0.5:120|260:0.25|0.15,afade=t=out:st=4:d=1.6[o]" 325459 &
make ring   shot 1 "[0]$R,$(cut 7.2 9.6),highpass=f=200,afade=t=out:st=1.7:d=0.7[o]" 456433 &
make tick   shot 1 "[0]$R,$(cut 0 0.24),highpass=f=120,afade=t=out:st=0.1:d=0.14[o]" 154906 &
make snow   loop 1 "[0]$R,$(cut 1 7),highpass=f=250,lowpass=f=6000,$(seam 5 0.8)" 478760 &
wait
[ "$(ls "$O"/*.mp3 | wc -l)" = 25 ] || { echo "일부 소리를 만들지 못했습니다"; exit 1; }
