# Art and sound

The house, the characters, the boss, the films and the sounds were made for this game on the day of the hackathon. Only the sparks and smoke come from free packs, listed at the end.

## Pictures

Generated with Higgsfield (Nano Banana 3), then cut, cleaned and packed by script.

- **The house** is one image of 5440 by 3060 pixels. The prompt described the floor plan room by room. A second pass added the garden gate, because the first garden had no way in.
- **The boss** has twelve action poses, from smug to caught, and six costumes: a laptop, a graduation cap, a tie, a pillow, a broom and a headband.
- **Living furniture** comes in pairs, asleep and awake, twenty-one times.
- **Characters** have a walking sheet (three directions, four frames each) and an action sheet: typing, throwing, cheering, pulling free, hypnotised, sprinting. The third and fourth characters used the first two as references, so everyone has the same proportions.
- **Portraits** come in three versions per character: Tomorrow You, the proud one, and the productivity guru.
- **Small things** were cut out by shape instead of by grid, because the URGENT phone kept losing the tip of its wing.

The result is one atlas with 153 sprites, ten mini-game scenes, twelve portraits, eight character sheets and the map in two sizes.

## Films

Three short films made with Higgsfield (Seedance 2.6) from the key picture: the looping title, the morning after a win, and midnight.

- **The upper floor** is a second picture of the same size, with an empty twin made by Seedream 5.5 for the walls and floors of the 3D views.

## The third dimension

- **The house** is built by code: walls, ceilings, stairs, a second storey, roofs, windows and curtains, covered with twelve surface pictures made with Nano Banana 3.
- **Three neighbour houses, the street trees, furniture, four vehicles, your car, the pets, the messages and all twenty-one living objects** were first painted as concept pictures (Seedream 5.5 and Nano Banana 3) and then sculpted by Meshy.
- **The boss and the four characters** are sculptures. Higgsfield (Meshy) turned the drawn characters into 3D models. The characters came with a skeleton and a walk. `tools/pack-model.mjs` packs each one from three megabytes into about two hundred kilobytes.
- **Everything else that lives** is a drawing blown up like a cushion, so it has a front, a back and sides.

## Light

The house is painted in daylight. Dusk, lamps, television flicker, fireflies, the flashlight in a power cut and the red edges before midnight are all drawn live.

## Sound

Effects and music generated with ElevenLabs. Nobody shouts at you: everything sounds like the thing it is.

- A phone buzzes on wood, a fridge opens with a pop, a wardrobe creaks, somebody plays four notes on the piano upstairs.
- Real work is a burst of typing and one pencil tick. The wrong thing gets the shiny bells. That is on purpose.
- The boss chuckles with his mouth closed, grunts and, in the end, gulps.
- You hear your own steps, and what is under them: wood, tiles, grass or stone.
- Sounds have a place. The television, the kitchen, the grill, a passing car and the boss breathing get louder when you come closer, and come from the left or the right.
- Every recording is measured when it loads: silence at the start is skipped and all of them are brought to one level. Loops fade into their own beginning, so you never hear where they start again.
- What the AI writes is not read aloud. It types itself with a small murmur, made from one oscillator.

Sound files are loaded when they are first needed.

## Free packs

All three are public domain (CC0). They were cut, coloured and packed into one sheet, `public/art/effects.webp`.

- [Particle Pack](https://kenney.nl/assets/particle-pack) by Kenney: soft light, rings and stars.
- [Animated particle effects #1](https://opengameart.org/content/animated-particle-effects-1) by para: rings, fire, dust and blasts.
- [Hit Animation, frame by frame](https://opengameart.org/content/hit-animation-frame-by-frame) by Sinestesia: the hit.
