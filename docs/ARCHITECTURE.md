# Architecture

The most important decision: **the rules know nothing about the screen.** `src/game/engine` is plain TypeScript that takes a game, a slice of time and what the player is pressing, and changes the game. React and the canvas only show the result. That is why a robot can play a whole evening in a few hundredths of a second, and why the tests need no browser.

## One frame

1. `useEvening.ts` collects input from the keyboard, a touch stick, the mouse or a gamepad into one small object.
2. `update()` in `engine/update.ts` moves everything by at most 50 milliseconds, so a slow phone never walks through a wall.
3. The rules leave the names of sounds in `game.sounds`. The screen plays them and empties the list.
4. `render()` draws the frame. It reads the game and never changes it.
5. Eleven times a second a small snapshot (`hud.ts`) goes to React for the health bar, the clock and the dialogs. React never renders 60 times a second.

## The engine

| File | Job |
|---|---|
| `state.ts` | Everything an evening remembers |
| `seed.ts` | Seeded randomness, and what tonight will bring |
| `update.ts` | One tick |
| `boss.ts` | Hits, moods, throwing, running away, being caught |
| `duel.ts` | The dance of arrows at the desk |
| `lures.ts` | Furniture that wakes up and pulls |
| `actions.ts` | What the player can decide |
| `progress.ts` | Chores, stickers, the end |
| `messages.ts` | How messages appear, chase and grab |
| `tasks.ts`, `events.ts` | Chores on foot, and surprises |
| `movement.ts` | Collisions, and what is near enough to use |
| `effects.ts`, `score.ts` | Sparks and stamps, and the number at the end |

The evening is always in one phase: `play`, `mini`, `call`, `mirror`, `mom`, `send` or `over`. Time runs only in `play` and `mini`.

## One map, five users

`world.ts` describes each floor as boxes you cannot walk through, rooms, lawns and lamps. `path.ts` turns those boxes into a grid and finds the way through it. The boss uses it to run away, the green footprints use it to lead you, the robots use it to play, your car bumps into it, and the tests use it to prove that nothing is out of reach.

The upper floor lies in the same plane, south of the street, where nobody can walk. So collisions, living things, messages and path finding work there without a single new rule. Only the stairs know the secret: both ends are neighbours in the path finder, and stepping on one moves you to the other behind a closing curtain.

## Drawing without WebGL

This flat version is only used when a device has no WebGL 2.

- **Order:** ground, signs on the floor, everything that stands from back to front, then the night, then beams, badges and signs on top.
- **Camera:** follows you, and leans in for duels and messages.
- **Night** (`night.ts`): a sheet of darkness at a sixth of the resolution, with soft holes where there is light. Scaling it up blurs it for free.
- **Grass** (`lawn.ts`): 5,200 blades painted once on their own canvas. The mower erases them.
- **Sprites** (`art.ts`): one atlas for 153 pictures, plus a walking sheet and an action sheet per character. The same atlas is used by the HTML interface.
- Phones load a smaller version of the map.

## Drawing the house

`src/game/first` draws the evening in 3D, with WebGL 2 and no library, for all three views.

- **The sky** is written, not painted: clouds, stars, woods, a sun and a moon that follow the clock. The sun lights every surface that faces it, and the shader checks for each spot whether the house, the garage, the porch or the oak stands in the way.
- **The street** (`street.ts`) puts three house models and one tree model on both sides.
- **From above** nothing is rebuilt. Ceilings, lamps and roofs are kept in their own batches and simply not drawn, and one number in the shader cuts every wall at the height of a table. The map in the game is a photograph taken straight down with the same camera.

- **The house** (`house.ts`, `upstairs.ts`) is built once from the same coordinates as the collision map, so what you see is what you bump into. The furniture (`furniture.ts`) is made of boxes, tubes and balls with a small carpenter's kit (`kit.ts`).
- **Surfaces** (`tiles.ts`) are twelve sharp repeating pictures: oak, plaster, wallpaper, panels, tiles, grass, asphalt. Their joints and grain catch the light.
- **Light** (`light.ts`) is one small map of the whole property. Every lamp adds its pool, with a shadow behind every wall. How the brightness changes from one step to the next tells a surface where the light comes from, so everything has a bright and a dark side, and shines.
- **Film:** the picture is kept in real light until the very end. Then come dark corners (`NOOKS`), a glow around lamps, exposure, cool shadows and warm lights.
- **Reflections:** the world is drawn upside down first and blended into polished floors, wet tiles and puddles. The bathroom mirror draws it back to front.
- **People** (`model.ts`) are sculptures with bones. They walk with a recorded walk, and typing, throwing, cheering and struggling are added on top by turning a few bones. The boss has five moods and wobbles like dough.
- **Furniture, cars, pets and living things** are sculptures too, 43 of them. They load in the background, and until each one arrives a simpler version built from boxes stands in its place. Small objects without a model are drawings blown up like a cushion (`puff.ts`).
- **Slow graphics chips** get fewer pixels instead of fewer frames.

## The map

`engine/goal.ts` turns the evening into pins and one sentence. `HouseMap.tsx` puts them on both floors. It uses the same `objective()` as the green footprints, so they can never disagree.

## Mini-games

Four small mechanics cover ten chores: `Scrub`, `Sort`, `Stop` and `Cook`. They are HTML with a canvas where needed, laid out on an 800-unit stage that scales to any screen.

## Leaving the tab

`useEvening.ts` listens for `visibilitychange`. When the page is hidden the sound stops, and the title starts calling you back. When you return after two seconds or more, `cameBack()` makes you feel more productive in proportion to the time you were gone. Nothing about where you went is known or stored.

## What is saved

`storage.ts` keeps your best scores, stickers, character, monster and last promise in `localStorage`. The game works with storage blocked; it just forgets you.

## Adding a living object

1. Draw it asleep and awake, as `name0` and `name1` in the atlas.
2. Add it to `content/lures.ts` with a place, a line to say and an excuse.
3. Run `npm test`. It checks that it can catch people, and that people can get away.
