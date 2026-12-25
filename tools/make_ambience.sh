#!/bin/sh
# Turns raw recordings (meadow canyon hollow frost cheer .mp3, sources in README) into seamless loops. usage: sh tools/make_ambience.sh <raw dir>
cd "$(dirname "$0")/.."; o=assets/audio/sfx
bed() { # name out length loudness filter: the last two seconds melt into the first two, so the loop has no seam
  ffmpeg -v error -y -i "$1" -filter_complex "[0]atrim=0.3:$3,asetpts=PTS-STARTPTS,$5,asplit[a][b];[a]atrim=2,asetpts=PTS-STARTPTS[x];[b]atrim=0:2,asetpts=PTS-STARTPTS[y];[x][y]acrossfade=d=2:c1=qsin:c2=qsin,loudnorm=I=$4:TP=-3,aresample=44100" -c:a libvorbis -q:a 3 "$o/$2.ogg" & }
bed "$1/meadow.mp3" amb_meadow 31 -24 highpass=f=120; bed "$1/canyon.mp3" amb_canyon 40 -25 highpass=f=60; bed "$1/hollow.mp3" amb_hollow 50 -25 highpass=f=150; bed "$1/frost.mp3" amb_frost 20 -25 highpass=f=60; bed "$1/cheer.mp3" crowd 16.5 -21 highpass=f=150
ffmpeg -v error -y -i "$1/cheer.mp3" -af "atrim=0.3:4.6,asetpts=PTS-STARTPTS,highpass=f=150,afade=t=in:d=0.08,afade=t=out:st=2.6:d=1.7,loudnorm=I=-17:TP=-2,aresample=44100" -ac 1 -c:a libvorbis -q:a 3 "$o/cheer.ogg"; wait
