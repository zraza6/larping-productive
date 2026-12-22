![LARPing Productive: a student mows the lawn at night while a giant paper monster waits behind them](docs/images/thumbnail.jpg)

# LARPing Productive

**One project. One night. A whole house full of things that feel like work.**

A pixel-art comedy you play in the browser. You type in the thing you are really avoiding. It becomes a monster and sits down at your desk. Then you walk around an American house at night and try to work, while the dishes, the lawn, the dog, your phone and a very persuasive television explain why you should do literally anything else.

Built solo in one day for [Larpathon 2026](https://larpathon1.devpost.com/).

## The real problem

I am a student, and I am excellent at looking busy. I colour-code the plan, open forty tabs, build the perfect focus playlist and deep-clean the desk. By midnight I feel amazing and the project is untouched.

That is not laziness. It is a costume. I was larping as a productive person.

So the game has two bars, and only one of them tells the truth:

| Bar | Fills when | What it really means |
|---|---|---|
| **Feels productive** | you do chores, plan, scroll, tidy | how good the costume is |
| **Actually done** | you do one small, boring, real step | how the night is going |

![At the desk, working on the project while four kinds of messages fly in](docs/images/desk.webp)

## How the game solves it

| In real life | In the game | What you practise |
|---|---|---|
| The task feels huge, so you avoid it | The monster shrinks one small step at a time, and grows if you ignore it | Cutting a task until it stops being scary |
| Everything looks like work | Twelve chores. A note on the fridge hints at the three that matter tonight. The rest is larp | Asking "does this matter tonight?" |
| Messages pretend to be urgent | Four kinds of flying notifications. The more serious one pretends to be, the faster it flies | Saying "Not now", and shaking one off before it eats your evening |
| Interruptions cost more than they look | Working without a break builds flow, up to double speed. One message resets it | Protecting a quiet stretch |
| You lie to yourself about it | Tomorrow You phones and asks what you really did | Being honest without beating yourself up |

And when the evening ends, the game hands you **the real first step for your real task and a real two-minute timer**. That part is not a game.

## Things you might not expect

- **It knows when you leave the tab.** Go and check a real message, and the game catches you: "You left the tab for 14 seconds. A real one got you." The tab title begs you to come back, too.
- **The third time you play in a day, it confronts you** about playing a game about avoiding your project instead of doing your project.
- **The bathroom mirror shows the truth.** Rested if you worked, exhausted if you did not, and dressed as a productivity guru if you only looked busy.
- **You can touch grass.** It resets your larp to zero.
- **It remembers your excuses** and never accepts the same one twice.
- **Tomorrow it asks** whether you kept the promise you left with.

| | |
|---|---|
| ![Mowing the lawn in the dark](docs/images/garden.webp) | ![The mirror shows a productivity guru covered in sticky notes](docs/images/mirror.webp) |
| ![A power cut: you have a flashlight and the breaker is in the garage](docs/images/powercut.webp) | ![An urgent message has grabbed you and you have to shake it off](docs/images/reset.webp) |

## What is in the house

- Six rooms, a garage, a garden, a front yard, a sidewalk and a street, lit from golden hour to midnight
- Twelve chores: eight hands-on mini-games, and four you do by walking (mowing, vacuuming, trash, the dog)
- Eight tempting traps and three things that quietly help
- Five surprise events: a power cut, dead Wi-Fi, a cat on the keyboard, an ice cream van, and Mom
- Eleven challenges to earn as stickers, and five hidden notes with true things about procrastination
- Four characters, and four kinds of Tomorrow You
- Three modes: **Tonight** (the same evening for everyone), **Endless nights** (what you leave undone is waiting tomorrow) and **No clock**
- Keyboard, mouse, touch and gamepad, on a phone, a tablet or a desktop

## Controls

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Walk | <kbd>WASD</kbd> or arrows | drag anywhere | left stick |
| Act, or hold to work | <kbd>E</kbd> | big button | A |
| Not now | <kbd>Space</kbd> | Not now | B |
| Shake off a message | <kbd>R</kbd> | Reset the larp | X |
| Tonight's note, pause | <kbd>Tab</kbd>, <kbd>Esc</kbd> | top right | |

## The AI

The AI does three jobs, and each one changes how the evening goes:

1. **It plans your night.** Your task becomes eight steps you could really do, plus clues and distractions written for that task.
2. **It is Tomorrow You.** It hears your excuse in your own words, compares it with what you did in the game, and rules **LEGIT** or **LARP**. A lie makes the project bigger. The truth buys you twenty minutes.
3. **It reviews your dinner.** Three random things from the fridge, one dish name, one dramatic food critic.

It uses free models from Google: `gemini-3.5-flash-lite` for planning and `gemma-4-31b-it` for judging, and each covers for the other. If both are down, slow or out of quota, hand-written house rules take over, so the game never stops. The game always shows who judged you. More in [docs/AI.md](docs/AI.md).

## Scoring

100 per real step, 200 per chore that mattered, 150 per challenge, 4 per minute left before midnight, and small bonuses for notes, resets and good chores. You lose 60 for every larp, 15 for every message that got you and 40 for really leaving the tab. If Tomorrow You believes you, everything is worth 20% more.

## How the puzzles are checked

Every evening comes from a seed, so it can be replayed and tested. `npm test` runs 65 checks in a few seconds:

- **Nothing is out of reach.** A path finder walks from the hallway to every chore, trap and hidden note on the real collision map. It caught an unreachable fridge on the first day.
- **The point of the game holds.** Robots play whole evenings through the real rules. The honest one wins, the one that does every chore first never does.
- **The AI cannot break the game.** Broken, rude, slow and empty answers are all tested, and so is the request limit.

```text
$ npm run simulate
night  style     wins  project  chores
1      honest    100%     100%     3.0
1      guesser     8%      61%     1.8
1      larper      0%      10%     3.0
```

## How it is built

```mermaid
flowchart LR
  Player -->|keys, touch, gamepad| UI[React screens]
  UI --> Engine[Game rules<br/>plain TypeScript]
  Engine --> Canvas[Canvas renderer<br/>light, grass, sprites]
  Engine --> Sound[Web Audio]
  UI -->|task, excuse, dish| API[Next.js API routes]
  API --> Gemini[Gemini and Gemma]
  API -.->|if anything fails| Rules[House rules]
  Robots[Tests and robots] --> Engine
```

| Folder | What lives there |
|---|---|
| `src/game/engine` | The rules. No React and no canvas, so robots can play too |
| `src/game/content` | Every word and number: chores, traps, messages, events, challenges |
| `src/game/render` | The night, 5,200 blades of grass and everything else you see |
| `src/components` | Screens, dialogs and the mini-games |
| `src/server`, `src/app/api` | The AI, kept on the server together with its key |
| `tools`, `tests` | Path finder, robots, balance simulator and tests |

TypeScript, React 19, Next.js 16, Canvas 2D, Web Audio and Tailwind CSS. No game engine. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. It works without a key. For the AI, copy `.env.example` to `.env.local` and add a free key from [Google AI Studio](https://aistudio.google.com/apikey).

## Known limits

- The free AI quota is shared by everyone who plays. When it runs out, the house rules take over until it resets.
- The request limit is kept in memory for each server instance, so it slows abuse down rather than stopping it.
- Scores, stickers and promises stay in your browser. There is no online leaderboard, and scores are not protected against cheating.
- The voices are recorded in English. Tomorrow You can answer in your language, but in text.
- For players 18 and over, because of the terms of the AI service.

## Credits

Designed and built by [zraza6](https://github.com/zraza6) with Claude Code as pair programmer. Pictures were generated for this game with Higgsfield (Nano Banana 3), and voices, sounds and music with ElevenLabs. Details in [docs/ART_AND_SOUND.md](docs/ART_AND_SOUND.md).

The advice on the hidden notes follows research on [procrastination and mood](https://pmc.ncbi.nlm.nih.gov/articles/PMC5608091), [how we weigh unpleasant tasks](https://www.psychologicalscience.org/news/releases/why-we-procrastinate-and-how-to-stop.html) and [if-then plans](https://www.psychologytoday.com/ca/blog/dont-delay/201001/implementation-intentions-facilitate-action-control).
