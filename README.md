# Glasswake

[![Make the best curling game](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Rank](https://make.fun/badge/best-curling-game-20261228-2125/makaloni6/curling-game-makefun/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Reward](https://make.fun/badge/best-curling-game-20261228-2125/makaloni6/curling-game-makefun/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**The ice remembers every broom.** A curling game for the browser, played on a frozen harbour at the
winter lantern festival.

Curling has one odd fact at its heart: sweeping changes the ice. Here it stays changed. Swept ice
turns to **glass**, and it is glass until the end is over. A stone on glass runs farther and curls less,
and it does so for whoever throws next. Every sweep saves your stone and builds your rival a road.

![A stone being swept into the house](screenshots/1-cover.jpg)

The price comes with their next stone. The game throws it again on ice you never swept, and shows in
metres what your glass gave away.

![The rival's stone rides your lane to the button](screenshots/2-they-rode-your-glass.jpg)

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

`game/` is plain static files: no build, no library, no network. Any static server will do.

| | |
|---|---|
| Aim | click or drag the ice, or `A` `D` |
| Weight | wheel, or `W` `S` |
| Curl | `Q` `E` |
| The skip's three calls | `1` `2` `3` |
| Slide, then let go at the mark | `Space`, `Space` |
| Sweep across: farther and straighter | hold `Space`, or hold the mouse on the stone |
| Polish one edge: bend it that way | hold `A` or `D`, or hold the mouse beside the stone |
| Hurry, view from above, pause, sound | `F`, `C`, `P`, `M` |

## What is in it

- **Full curling rules.** Ends, hammer, blank ends, steals, extra ends, hogged stones, and the free
  guard zone. A match is saved after every stone.
- **Three ways to play.** The Lantern Bonspiel is a ladder of eight clubs. A friendly lets you pick the
  club, the rink, the length and the rival's hand. Last Stone is twelve ends with one throw left.
- **Six rinks** with their own ice: swingy, frosty, keen, straight, and one so cold that half the glass
  survives into the next end.
- **Rivals who read the same ice.** Each skip tries draws, guards, freezes, raises and hits in the same
  physics you get, scores the sheet that results, and picks by its club's taste.

## How it is built

| Folder | What it holds |
|---|---|
| `game/src/sheet` | measurements, the glass map, the six rinks |
| `game/src/stones` | sliding, curling, sweeping, collisions, the shot forecast |
| `game/src/rules` | counting the house, hammer, free guards, the match |
| `game/src/rival` | the skip's reading of the ice, the sweepers' calls, the clubs |
| `game/src/play` | one match stone by stone, the release, problems, saved season |
| `game/src/view` | a small WebGL 2 renderer and everything modelled in code |
| `game/src/hud` | the painted signs, drawn with the game's own stroke lettering |
| `game/src/sound` | stones, brooms, crowd and tune, all synthesised |

There are no image, font, model or sound files. Everything seen and heard is made by the code above.

MIT licensed.
