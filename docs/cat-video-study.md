# What house cats do on furniture (2026-12-24)

Notes from stepping through house-cat videos frame by frame, for the cat that climbs a portfolio's own things. Only the
timings and the order of movements were taken; no footage is kept. Each row is one or two clips, so these are
examples of real cats, not averages. The averages from papers are in `lib/cat/pixel/real.ts`.

| What | What the cat did, and how long it took | Clip |
| --- | --- | --- |
| Before a jump | Sits facing it and looks up 1-2 s. When unsure, the head goes down and up about every 2 s, twice, then it goes | C74aYEpJh6G, DU0cMJrE5jT |
| Wiggle | The last second only: haunches rise and sway about 3 times a second, head dead still | CmFzfcLAKgB |
| Up | Body near upright, forepaws reach the edge first, back arches over, hind feet step up, walks on | YouTube Sc9CBXYeCAo |
| Down | Leans over the edge 1-1.5 s with the forepaws lowered, then nearly nose down, forepaws first, folds up, hind feet land by the hands, walks off tail up | DgkkRS2spTE, YouTube -xN12kR4TLc |
| Across | 0.4 s in the air over about a body and a half; turns round on arrival within a second | DgkkRS2spTE |
| Falling short | Forepaws hook the far edge, rake down it, body swings under, lands in a heap (slow motion, so no timing taken) | Bz92zmxoA1_ |
| Over another cat | Up to about 2.5 times its own height and down in 0.5-0.6 s | B7g6GhHp8e0 |
| After a flop | Low and still 0.5-2 s, then trots off with the tail up as if nothing happened | DU0cMJrE5jT |
| Pushing things off | A nudge about every 0.9 s; between nudges it looks up at you for 1-2 s; leans over to watch it fall | Df4dQTeTmfw |
| Reaching up | On its hind legs, one paw on the edge, the other prods; tilts its head; gives up, sits, looks at you, tries again | DCjLjczO1fM |
| Zoomies | Bursts of about a second, turns in 0.7 s, then flat and wide-eyed for 3 s, then off again | Cvpj0aDMzdz |
| Frightened | Straight up, about twice its height, body upright | Df7fTfLivkb |
| Leaving a doorway | Whips round and is gone in 0.7 s, tail last (the staring before it was a still cat and a zooming camera, so it isn't counted) | DehKwgMTHPY |
| Into a box | Forepaws in, rump high, drops in: about 1 s (one short shot from 3.7 to 4.8 s; the rest is close-ups) | CIzMInchV1f |
| Laptop | Bats at the screen, forearms on the keys, about once every 0.4-0.8 s (first 2 s only; then it sits still) | De42QCnzht7 |

Only movement of the cat against its background counts. Clips, or parts of clips, where the cat is still and the camera
moves or zooms are left out: DfBaEXiuyYb (peeping) and most of DehKwgMTHPY, CIzMInchV1f, De42QCnzht7 and BXa-JMcFq0W.
DSXTAefCHC5 and DTLcEFkjhrl (hanging from a shelf) look AI-generated, so nothing is taken from them either.

## What came of it

The cat gets on things: `lib/cat/pixel/world.ts` says what it can reach, `brain.ts` how it does it (`goTo`, `down`, `ride`,
`fell`), and `components/cat/places.ts` what there is to stand on in each design, never with anything written behind it.

| Design | What it gets on, and what's special there |
| --- | --- |
| Gallery | The tiles, which give a little under it |
| Meet | The desk and the coloured bands; the lamp swings |
| Typewriter | Walks along the keys and presses them |
| Folders | Jumps into a folder: the head shows, or only the ears |
| Doors | Stands up and scratches at a door, which rattles; sits down and waits |
| Computer | Climbs up a window and sits on it. Drag the window and it rides along; close it and it falls. The taskbar is its floor |
| Planets | Long slow leaps from planet to planet, which carry it round |
| Room | The desk, monitor, books, sill and radio of the 3D room |
| Journey | The cards along the way |
| Column, editorial, split | The tops of headings and big numbers |

A cursor teasing it on the floor for a second or two brings it down to hunt.

[E] estimates, not measurements: how high it jumps (1.9 m, 2.4 m with a pull-up, and up to 1.4 times that on tall screens), how fast it climbs, the low gravity among
the planets (0.3 g), how often it climbs, and how long it stays.
