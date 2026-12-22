# Game design

## The one sentence

A comedy about the difference between feeling productive and being done, played in a house where every object wants to help you avoid your project.

## What the player should feel

1. **Recognition, in the first ten seconds.** "What are you really avoiding?" is a personal question, and the answer shows up as a monster with your task's name on it.
2. **Temptation.** Doing the dishes is genuinely fun. It has to be, or refusing it means nothing.
3. **Being caught.** By Tomorrow You, by the mirror, and by the game itself when you switch tabs.
4. **Relief.** One honest sentence, one small step, and the monster is smaller than you thought.
5. **"Ok, one more try."** Followed, on the third try, by the game asking whether you hear yourself.

## The loop

```text
note on the fridge -> walk the house -> decide: work, needed chore, or larp?
        ^                                          |
        |          messages grab at you all the way
        |                                          v
   next evening <- honest answer to Tomorrow You <- midnight, or done
```

An evening lasts about four minutes. The clock runs from 19:00 to 00:00.

## The two bars

**Feels productive** is the trap. Chores that do not matter add 30, traps add 27, messages that catch you add 5 to 22. Above 70 you work slower, because it is hard to start when you already feel finished. At 100 the phone rings.

**Actually done** moves only at the desk (or when you tell a friend your plan, which really does count).

You can bring the first bar down in four ways: work, touch grass, shake off a message in time, or do a chore that truly mattered.

## The project

- Eight steps, written by the AI for your real task
- 6.4 seconds of holding still per step, falling to 3.2 at full flow
- Flow takes nine seconds to build and one message to lose
- Ignored for an hour of game time, it grows by a step, up to three times
- It is smug when you avoid it, sweats when you work, cries near the end, and finally waves a white flag

## Messages

The seriousness is the joke: the loudest one is never the important one.

| | Speed | Adds | Costs | To shake off | Behaviour |
|---|---|---|---|---|---|
| Meme | 72 | 5% | 4 min | 1 press | Drifts, laughs |
| Chat | 118 | 9% | 7 min | 2 | Wobbles towards you |
| Alert | 172 | 13% | 10 min | 3 | Nearly straight |
| URGENT | 246 | 22% | 18 min | 5 | A siren and an arrow first, then it dives |

You walk at 272, so everything can be outrun, but not while you are working. The later it gets and the more productive you feel, the more serious they become.

When one grabs you, a ring runs out. Press enough times and the larp is reset: no penalty, and a small bonus.

## The chores

Each one is needed on some evenings and larp on others. The clue never names the chore, and the object never tells you which it is tonight.

| Chore | Room | You play it by | It is needed when |
|---|---|---|---|
| Dishes | Kitchen | rubbing plates clean | there is no plate for breakfast |
| Dinner | Kitchen | inventing a dish, judged by AI | you last ate at noon |
| Trash | Kitchen to the driveway | carrying it out before the truck at 22:00 | the truck comes tonight |
| Laundry | Garage | sorting lights and darks | these are your last clean socks |
| Bike | Garage | timing three bolts | the first bus is cancelled |
| Mail | Front yard | sorting letters from junk | a sealed letter arrived on Monday |
| Dog | Garden to the sidewalk | walking to three paw marks | he has been staring at the gate |
| Lawn | Garden | mowing 72% of it | the city wrote twice |
| Grill | Garden | flipping burgers on time | the neighbours are coming |
| Plants | Living room | pouring at the right moment | they are not your plants |
| Vacuum | Living room | chasing dust bunnies that run | Grandma visits in the morning |
| Mirror | Bathroom | wiping it until you see yourself | you have a video call at eight |

## Traps and helpers

Traps are never on the note: one episode, a power nap, colour-coding the plan, reading about productivity, tomorrow's outfit, sorting screws, the focus playlist, checking on the carrots.

Helpers look just like traps: one coffee (you walk faster), putting the phone in a drawer (quiet for a while), telling a friend your plan (a real step).

## Events

Three per evening, picked by the seed: a power cut (the computer is dead, the breaker is in the garage), dead Wi-Fi (sixteen seconds of peace), the cat on the keyboard, the ice cream van, Mom. The garbage truck always comes at 22:00.

The van and Mom are there on purpose. Not every break is larp. Ice cream clears your head, and twenty minutes with your mother are worth the points.

## Tomorrow You

The heart of the game, and the reason it needs an AI: you explain yourself in your own words. The rules it judges by:

- Honest failure is **LEGIT**. "I was scared, so I mowed" is a good answer.
- Busyness without a result is **LARP**.
- It knows what you did, so claims that do not match get caught.
- An excuse works once. Ever.
- It teases what you did, never who you are.

## Fairness

- **Tonight** uses the date as its seed, so the clues, challenges and events are the same for everyone.
- An honest first evening should be won by almost anyone. Endless nights shorten by 14% each and start with what you left behind. More than five things left over ends the run.
- `npm run simulate` shows how three kinds of player do. If "larper" ever starts winning, the game has lost its point.

## Look and sound

Warm pixel art seen from above and slightly from the side, like a dollhouse without a roof. Parchment, cream, honey wood, oxblood for larp and olive for legit. The night is a real light simulation: lamps cut holes in the dark, the television flickers, fireflies come out over the lawn.

Cosy music until 22:45, then a ticking version of the same evening.
