export type ChoreId =
  | "dishes" | "dinner" | "laundry" | "mail" | "grill" | "plants" | "mirror" | "bike" | "trash" | "mow" | "vacuum" | "dog";

export type Chore = {
  id: ChoreId;
  name: string;
  x: number;
  y: number;
  icon: string;
  /** How it is played: a mini-game, or something you do in the world. */
  play: "scrub" | "sort" | "stop" | "cook" | "world";
  /** What the object says to you. Never tells whether it matters tonight. */
  pitch: string;
  /** The clue on tonight's note when this chore is real. */
  clue: string;
  /** Said when it was not on tonight's note. */
  larp: string;
  /** Said when it really had to be done. */
  legit: string;
  voice?: string;
};

export const CHORES: Chore[] = [
  { id: "dishes", name: "Wash the dishes", x: 1762, y: 876, icon: "sponge", play: "scrub", pitch: "Three plates. Warm water. You could be so useful right now.", clue: "There is not one clean plate left for breakfast.", larp: "The plates sparkle. The deadline is unmoved.", legit: "Tomorrow You eats from an actual plate." },
  { id: "dinner", name: "Make dinner", x: 1996, y: 872, icon: "spaghetti", play: "cook", pitch: "Three random things in the fridge. One of them might be food.", clue: "You last ate at noon. It was a biscuit.", larp: "You were not hungry. You were hiding.", legit: "Fed people think better. Science, probably.", voice: "fridge" },
  { id: "laundry", name: "Sort the laundry", x: 2512, y: 548, icon: "tshirt", play: "sort", pitch: "Lights left, darks right. Finally, a problem with an answer.", clue: "You are wearing your last clean socks. They do not match.", larp: "Perfectly sorted. Nobody asked.", legit: "Clean socks at 8 AM. Luxury." },
  { id: "mail", name: "Go through the mail", x: 1600, y: 1348, icon: "letter", play: "sort", pitch: "It is just a quick look at the mail.", clue: "A letter with a red seal came on Monday. It is still outside.", larp: "You now know every pizza offer in town.", legit: "You found the letter that mattered." },
  { id: "grill", name: "Flip the burgers", x: 562, y: 494, icon: "patty", play: "stop", pitch: "The grill is already hot. It would be a waste not to.", clue: "The neighbours are coming at nine. You promised burgers.", larp: "Six burgers. One person. Zero pages.", legit: "The neighbours think you have your life together." },
  { id: "plants", name: "Water the plants", x: 1186, y: 1010, icon: "can", play: "stop", pitch: "Look at them. Drooping. Because of you.", clue: "The pots on the window sill look dead, and they are not yours.", larp: "The plants were fine. They just have that face.", legit: "Saved. They already look less judgemental." },
  { id: "mirror", name: "Clean the mirror", x: 1465, y: 390, icon: "towel", play: "scrub", pitch: "You cannot really see yourself in it. Maybe that is on purpose.", clue: "You have a video call at eight. The mirror is fogged with toothpaste.", larp: "Very shiny. Take a good look at who is avoiding work.", legit: "Now you can face the morning. And yourself.", voice: "mirror" },
  { id: "bike", name: "Fix the bike", x: 2500, y: 735, icon: "wrench", play: "stop", pitch: "Three loose bolts. You own a wrench. It is destiny.", clue: "The first bus is cancelled. You will need the bike.", larp: "It was already rideable. You just like the wrench.", legit: "Tomorrow You arrives on time, on two wheels." },
  { id: "trash", name: "Take out the trash", x: 1672, y: 958, icon: "trash", play: "world", pitch: "The bag is full. It has opinions.", clue: "The garbage truck comes at 22:00 sharp.", larp: "The truck comes on Thursday. It is not Thursday.", legit: "Out before the truck. The kitchen can breathe." },
  { id: "mow", name: "Mow the lawn", x: 700, y: 600, icon: "mower", play: "world", pitch: "The lawn is laughing at you.", clue: "The city left a letter about the height of your grass. The second one.", larp: "Beautiful stripes. It is almost dark and nobody can see them.", legit: "The city can stop writing letters.", voice: "mower-voice" },
  { id: "vacuum", name: "Vacuum the floors", x: 1268, y: 915, icon: "vacuum", play: "world", pitch: "There are dust bunnies. They have started a family.", clue: "Grandma visits in the morning. She looks under things.", larp: "You evicted the bunnies to avoid a blank page.", legit: "Grandma will find nothing. She will be devastated." },
  { id: "dog", name: "Walk the dog", x: 760, y: 500, icon: "ball", play: "world", pitch: "Biscuit has brought you the leash. In his mind you already said yes.", clue: "Biscuit has been staring at the gate for an hour.", larp: "Biscuit was asleep. You woke him up for an alibi.", legit: "Best part of the day, for at least one of you.", voice: "bark" },
];

export const chore = (id: ChoreId) => CHORES.find((c) => c.id === id)!;

export type Spot = {
  id: string;
  name: string;
  x: number;
  y: number;
  icon: string;
  pitch: string;
  /** Traps only feel like work. Helpers really help. */
  legit: boolean;
  result: string;
  minutes: number;
  voice?: string;
};

/** Things around the house that are never on the note. Most are traps, some quietly help. */
export const SPOTS: Spot[] = [
  { id: "tv", name: "One episode", x: 1095, y: 858, icon: "heart", pitch: "Twenty minutes. You work better when you are relaxed.", legit: false, result: "It was four episodes. It is always four.", minutes: 38, voice: "tv" },
  { id: "nap", name: "A quick power nap", x: 975, y: 494, icon: "pillow", pitch: "Every successful person naps. You read that somewhere.", legit: false, result: "You wake up in a different decade.", minutes: 45 },
  { id: "plan", name: "Colour-code the plan", x: 1898, y: 408, icon: "brochure", pitch: "Four highlighters. One plan. You would feel so in control.", legit: false, result: "The plan is gorgeous. The project has not noticed.", minutes: 30 },
  { id: "read", name: "Read about productivity", x: 1960, y: 512, icon: "flyer", pitch: "Chapter one: How to finally start.", legit: false, result: "You finished the chapter. You did not start.", minutes: 30 },
  { id: "outfit", name: "Choose tomorrow's outfit", x: 1200, y: 398, icon: "hoodie", pitch: "One less decision in the morning. That is just efficient.", legit: false, result: "You tried on nine things and picked the first.", minutes: 25 },
  { id: "screws", name: "Sort the screws by size", x: 2330, y: 480, icon: "bolt", pitch: "A place for everything. Everything in its place.", legit: false, result: "M4 with M4. M5 with M5. You with nothing.", minutes: 32 },
  { id: "playlist", name: "Build the focus playlist", x: 1200, y: 852, icon: "bolt-z", pitch: "You work better with the right music. Everyone does.", legit: false, result: "41 songs, sorted by mood. Zero steps done.", minutes: 28 },
  { id: "carrots", name: "Check on the carrots", x: 668, y: 342, icon: "tomato", pitch: "They grow better when somebody believes in them.", legit: false, result: "The carrots are the same. They are carrots.", minutes: 18 },
  { id: "coffee", name: "Make one coffee", x: 1668, y: 886, icon: "coffee", pitch: "One. You said one.", legit: true, result: "One coffee, back to it. You move faster for a while.", minutes: 6 },
  { id: "tell", name: "Tell a friend your plan", x: 1572, y: 846, icon: "postcard", pitch: "Say it out loud: when, where, and the first small step.", legit: true, result: "Said out loud, it got real. One step is already done.", minutes: 8 },
  { id: "phone", name: "Put the phone in a drawer", x: 1078, y: 398, icon: "key", pitch: "It would only be for a while. It feels rude.", legit: true, result: "The house goes quiet. No messages for a while.", minutes: 3 },
];

/** Four kinds of interruption. The more serious it pretends to be, the faster it flies. */
export const PINGS = [
  { name: "meme", speed: 72, size: 46, feels: 5, minutes: 4, mash: 1, hold: 1.7, life: 16, color: "#FAF4E6" },
  { name: "chat", speed: 118, size: 58, feels: 9, minutes: 7, mash: 2, hold: 1.9, life: 13, color: "#D8A83F" },
  { name: "alert", speed: 172, size: 66, feels: 13, minutes: 10, mash: 3, hold: 2.1, life: 10, color: "#D9682E" },
  { name: "urgent", speed: 246, size: 100, feels: 22, minutes: 18, mash: 5, hold: 2.6, life: 7, color: "#B3382C" },
] as const;

export const PING_TEXT: string[][] = [
  ["lol look at this", "this is so you", "new meme just dropped", "cat did a thing"],
  ["typing…", "u up?", "quick question", "are you coming or not"],
  ["flash sale ends soon", "next episode in 5", "your streak is ending", "3 people viewed you"],
  ["URGENT (it is not)", "99+ in Group Chat", "CALL ME NOW", "we need to talk"],
];

export type EventId = "power" | "wifi" | "cat" | "van" | "mom";
export const EVENTS: Record<EventId, string> = {
  power: "Power cut! The computer is off. The breaker is in the garage.",
  wifi: "The Wi-Fi is down. Listen to that silence. Go, go, go.",
  cat: "Pixel is asleep on your keyboard. You know the law.",
  van: "Is that the ice cream van? It will not wait long.",
  mom: "Mom is calling.",
};

/** Hidden around the house. True things, short enough to remember. */
export const NOTES = [
  { x: 128, y: 205, text: "Procrastination is mostly mood repair. You are dodging a feeling, not a task." },
  { x: 1978, y: 1030, text: "The more unpleasant a task feels, the easier it is to put off. Make it smaller, not nicer." },
  { x: 1392, y: 415, text: "If-then plans work: 'If it is seven o'clock, then I open the file.' Decide once." },
  { x: 2664, y: 1250, text: "You do not need to feel ready. Starting is what makes you feel ready." },
  { x: 2150, y: 660, text: "Being kind to yourself about yesterday makes it easier to start today." },
];

export type ChallengeId =
  | "grass" | "nolarp" | "urgent" | "shake" | "pets" | "early" | "notes" | "perfect" | "mirror" | "flow" | "wall";
export const CHALLENGES: Record<ChallengeId, { name: string; text: string; icon: string }> = {
  grass: { name: "Touch grass", text: "Go outside and reset your larp once", icon: "clover" },
  nolarp: { name: "Zero larps", text: "Finish without one fake task", icon: "trophy" },
  urgent: { name: "It can wait", text: "Never let an URGENT win", icon: "bolt-z" },
  shake: { name: "Shake it off", text: "Reset 3 messages that caught you", icon: "ball" },
  pets: { name: "Good human", text: "Pet Biscuit and Pixel", icon: "heart" },
  early: { name: "Early bird", text: "Finish the project before 22:30", icon: "coffee" },
  notes: { name: "Paper trail", text: "Find 3 hidden sticky notes", icon: "note" },
  perfect: { name: "Clean hands", text: "Do a chore without one mistake", icon: "plate" },
  mirror: { name: "Self-reflection", text: "Look in the mirror", icon: "towel" },
  flow: { name: "In the zone", text: "Reach full flow at the desk", icon: "bolt-z" },
  wall: { name: "Not now", text: "Send away 8 messages", icon: "cheese" },
};

export const HEROES = [
  { id: "a", name: "Maya", voice: "f" },
  { id: "b", name: "Leo", voice: "m" },
  { id: "c", name: "Ines", voice: "f" },
  { id: "d", name: "Theo", voice: "m" },
] as const;
export type HeroId = (typeof HEROES)[number]["id"];

export const FOODS = [
  "egg", "pickles", "pizza", "milk", "banana", "cheese", "mayo", "spaghetti", "tomato", "sausage", "cereal", "chocolate",
];

/** Tonight's project: what you are really avoiding, cut into small steps. */
export type Plan = {
  project: string;
  steps: string[];
  pings: string[];
  clues: Partial<Record<ChoreId, string>>;
  source: "ai" | "rules";
};

export const STEP_COUNT = 8;
