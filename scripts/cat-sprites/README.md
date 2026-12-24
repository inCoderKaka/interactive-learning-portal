# The pixel cat's drawings

`assets/cat-sprites/cat-sheet-1.png` and `-2.png` are the painted originals (48 poses each). These scripts turn them into
the atlases the site uses. Run them only to change the drawings; the results are committed.

```sh
cd scripts/cat-sprites && mkdir -p out
python3 -m venv .venv && .venv/bin/pip install numpy pillow scipy opencv-python-headless scikit-image
.venv/bin/python build1.py   # cut the sheets, one scale, real pixels, one shared palette
.venv/bin/python place.py    # line the poses up on one floor and one middle
.venv/bin/python bake.py     # in-betweens, the walk's legs, the sitting cat in parts, blinks
.venv/bin/python export.py   # pack: out/atlas/<fur>.webp and out/sheet.ts
cp out/atlas/*.webp ../../public/cat/ && cp out/sheet.ts ../../lib/cat/pixel/sheet.ts
```

- `walk.py`, `walk2.py`: the walk's legs are drawn by rule, one ground pixel per frame, so a planted paw never slides.
- `tween.py`: in-betweens follow the motion between two poses and stay in the palette, so there is no cross-fade blur.
- Furs are palettes in `export.py` (`COAT`); add one there and in `lib/cat/pixel/kinds.ts`.
