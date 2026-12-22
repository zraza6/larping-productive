# Architecture

The most important decision: **the rules know nothing about the screen.** `src/game/engine` is plain TypeScript that takes a game, a slice of time and what the player is pressing, and changes the game. React and the canvas only show the result. That is why a robot can play a whole evening in a few hundredths of a second, and why the tests need no browser.

## One frame

1. `Evening.tsx` collects input from the keyboard, a touch stick, the mouse or a gamepad into one small object: direction and "acting".
2. `update()` in `engine/update.ts` moves everything by at most 50 milliseconds, so a slow phone never walks through a wall.
3. The rules leave the names of sounds in `game.sounds`. The screen plays them and empties the list.
4. `render()` draws the frame. It reads the game and never changes it.
5. Eleven times a second a small snapshot (`hud.ts`) goes to React for the bars, the clock and the dialogs. React never renders 60 times a second.

## The engine

| File | Job |
|---|---|
| `state.ts` | Everything an evening remembers |
| `seed.ts` | Seeded randomness, and what tonight will bring |
| `update.ts` | One tick |
| `actions.ts` | What the player can decide |
| `progress.ts` | Steps, chores, larps, challenges, the end |
| `messages.ts` | How messages appear, chase and grab |
| `tasks.ts` | Mowing, vacuuming, the dog, the trash |
| `events.ts` | Power cuts, the truck, the cat, Mom |
| `movement.ts` | Collisions, and what is near enough to use |
| `score.ts` | The number at the end |

The evening is always in one phase: `play`, `ask`, `mini`, `call`, `mirror`, `mom` or `over`. Time runs only in `play` and `mini`.

## The world

The house is one large picture. `world.ts` describes it: 85 boxes you cannot walk through, room names, lawns, lamps and the outline of the oak's crown, all measured on the image in the same units. Changing a wall means changing one line, and `tests/map.test.ts` tells you if you locked someone out of the kitchen.

## Drawing

- **Order:** ground, then everything that stands on it from back to front, then the night, then messages and labels.
- **Night** (`night.ts`): a sheet of darkness at a sixth of the resolution, with soft holes where there is light. Scaling it up blurs it for free.
- **Grass** (`lawn.ts`): 5,200 blades painted once on their own canvas. The mower erases them.
- **Sprites** (`art.ts`): one atlas for 78 pictures, plus a walking sheet per character. The same atlas is used by the HTML interface.
- Phones load a smaller version of the map.

## Mini-games

Four small mechanics cover eight chores: `Scrub`, `Sort`, `Stop` and `Cook`. They are HTML with a canvas where needed, laid out on an 800-unit stage that scales to any screen, and they all work with both a pointer and a keyboard.

## Leaving the tab

`Evening.tsx` listens for `visibilitychange`. When the page is hidden the sound stops, and the title starts calling you back. When you return after two seconds or more, `cameBack()` adds larp in proportion to the time you were gone. Nothing about where you went is known or stored.

## What is saved

`storage.ts` keeps your best scores, stickers, excuses, character and last promise in `localStorage`. The game works with storage blocked; it just forgets you.

## Adding a chore

1. Add it to `content/chores.ts` with a place, a pitch, a clue and two punchlines.
2. Pick `scrub`, `sort`, `stop` or `cook`, or `world` and write its behaviour in `engine/tasks.ts`.
3. Run `npm test`. It checks that people can reach it.
