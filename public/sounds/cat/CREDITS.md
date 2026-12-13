# Cat sounds

Recordings supplied by the site owner on 2026-12-13. The originals are kept unchanged in `assets/cat-sounds/`
(`meow_1…5.mp3`, `purr_1…3.mp3`); the files here are made from them by trimming silence at the ends, mixing to mono
and levelling the loudness (meows to −18 LUFS, purrs to −25 LUFS so they sit under the meows).

To remake them after replacing an original:

```sh
# meows
ffmpeg -i assets/cat-sounds/meow_1.mp3 -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,afade=t=in:d=0.08,areverse,afade=t=in:d=0.01,loudnorm=I=-18:TP=-1.5:LRA=11" -ac 1 -ar 44100 -c:a libmp3lame -b:a 96k public/sounds/cat/meow-1.mp3
# purrs
ffmpeg -i assets/cat-sounds/purr_1.mp3 -af "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,loudnorm=I=-25:TP=-3:LRA=11" -ac 1 -ar 44100 -c:a libmp3lame -b:a 64k public/sounds/cat/purr-1.mp3
```
