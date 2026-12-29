# Cider Orchard Curling — 24 Skips · 12 Sheets · 36 Cards · 9 Upgrades · 9 Feats · 24 Trials

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/sina22331/cider-orchard-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/sina22331/cider-orchard-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)


Sweep a glowing **honey lane** onto the ice: the brush trail stays for the
whole end, labelled with its friction cut, and later stones riding it run
faster and steer along its grain. Apple stones (red, with stem and leaf) vs
Pear stones (gold) on a frozen orchard pond between apple-tree rows, a cider
barn, barrels and fruit crates — bright winter morning, no aurora in sight.

## What's inside

- **Complete curling**: 8 ends, 8 stones per team per end (16 total), hammer
  rotation, free-guard-zone protection for the first 5 stones, hog-line and
  back-line removal, closest-to-the-button scoring, extra end on a tie.
- **6 shot calls**: draw, guard, takeout, freeze, raise, peel — mouse aim,
  wheel/W,S weight, A,D curl, dotted predicted path.
- **Real sweeping**: wiggle the mouse or hold SPACE while a stone slides.
  Sweeping cuts friction up to 25%, holds the line, and paints the honey
  lane (half strength under the stone painting it, full for later stones,
  scraped 15% by each settled throw). Default weight is calibrated for
  medium sweeping and the dotted guide assumes the same, so a full sweep
  carries a default draw to the back of the house — not through it.
- **24 rival skips** with draw/takeout/sweep ratings and distinct styles;
  the AI reads the house and calls guards, freezes, raises and peels.
- **12 orchard sheets** with their own ice speed, curl, pebble and tint.
- **36 strategy cards** (12 tricks × 3 tiers), play one before a throw.
- **9 upgrades** buyable with cider coins, **9 feats** to earn.
- **4 modes**: Championship, Career Ladder (24 skips), Trials (24 preset
  puzzles), Endless Bonspiel. Weather/market event every end.
- Procedural WebAudio folk music, stone rumble, clacks and brush swishes
  (M to mute). Seeded RNG throughout; zero network requests.

## Run it

Serve `game/` with any static server and open `index.html`, e.g.
`python3 -m http.server -d game 8080`. Add `?selftest=1` for the built-in
physics/rules checks, `?stage=cover|sweep|ladder|ledger` for staged scenes.

## Hand-in

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to
`out/` and writes `out/dossier.json` via `vendor/makefun-game.ts`.

MIT licensed. Original art, names, music and code.
