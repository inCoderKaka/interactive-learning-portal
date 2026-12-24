# The pixel cat's drawings

`assets/cat-sprites/cat-sheet-1.png` and `-2.png` are the painted originals (48 poses each). These scripts turn them into
the atlases the site uses. Run them only to change the drawings; the results are committed.

```sh
cd scripts/cat-sprites && mkdir -p out
python3 -m venv .venv && .venv/bin/pip install numpy pillow scipy opencv-python-headless scikit-image
.venv/bin/python build1.py   # cut the sheets, one scale, real pixels, one shared palette
.venv/bin/python place.py    # line the poses up on one floor and one middle
.venv/bin/python bake.py     # every sequence: in-betweens, gaits, heads, blinks, ears (keeps its work in out/mid.pkl)
.venv/bin/python export.py   # pack: out/atlas/<fur>.webp and out/sheet.txt
cp out/atlas/*.webp ../../public/cat/ && cp out/sheet.txt ../../lib/cat/pixel/sheet.ts
```

- `gait.py`, `walk2.py`: legs are drawn by rule. Walk, trot, stalk, their starts and stops and the changes between them
  are planned on the ground, so a planted paw stays on its spot. `python gait.py` checks that and how far a leg reaches.
- `tail.py` cuts the tail off every drawing and notes where it joined. The live one is simulated in `lib/cat/pixel/tail.ts`.
- Standing and moving bodies have no head: heads are a layer of their own, so it can look about, blink and call on the move.
- Timings come from measured cats: `lib/cat/pixel/real.ts` has each number and its source, or says it's an estimate.
- `tween.py`: in-betweens follow the motion between two poses and stay in the palette, so there is no cross-fade blur. After changing it, delete
  `out/mid.pkl`. Where a limb moves too far for it, `mark()` in `bake.py` says where each paw goes.
- Furs are palettes in `export.py` (`COAT`); add one there and in `lib/cat/pixel/kinds.ts`.
- Jumping: `pitch` is the body in flight at every 4 degrees; the path is worked out live. `up` in the sheet is how far a frame
  is raised because it's drawn below its own ground (hanging, leaning over an edge), and `mid` is the middle of the body
  where a flight starts or ends, so that the two drawings meet.
