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
