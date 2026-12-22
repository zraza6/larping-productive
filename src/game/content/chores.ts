export type ChoreId =
  | "dishes" | "dinner" | "laundry" | "mail" | "grill" | "plants" | "mirror" | "bike" | "trash" | "mow" | "vacuum" | "dog";

export type Chore = {
  id: ChoreId;
  name: string;
  /** Where you stand to do it. */
  x: number;
  y: number;
  icon: string;
  /** Which mini-game it is, or "world" for the ones you do by walking around. */
  play: "scrub" | "sort" | "stop" | "cook" | "world";
  /** Said when it is one of tonight's real ones and you did it. */
  done: string;
};

/** Three of these are LEGIT every evening. */
export const CHORES: Chore[] = [
  { id: "dishes", name: "Dishes", x: 1762, y: 876, icon: "sponge", play: "scrub", done: "Breakfast will have a plate." },
  { id: "dinner", name: "Dinner", x: 1996, y: 872, icon: "spaghetti", play: "cook", done: "Fed people think better." },
  { id: "laundry", name: "Laundry", x: 2512, y: 548, icon: "tshirt", play: "sort", done: "Clean socks at 8 AM. Luxury." },
  { id: "mail", name: "Mail", x: 1600, y: 1348, icon: "letter", play: "sort", done: "You found the letter that mattered." },
  { id: "grill", name: "Burgers", x: 562, y: 494, icon: "patty", play: "stop", done: "The neighbours are impressed." },
  { id: "plants", name: "Plants", x: 1186, y: 1010, icon: "can", play: "stop", done: "They look less judgemental." },
  { id: "mirror", name: "Mirror", x: 1465, y: 390, icon: "towel", play: "scrub", done: "Now you can face the morning." },
  { id: "bike", name: "Bike", x: 2500, y: 735, icon: "wrench", play: "stop", done: "Tomorrow You arrives on two wheels." },
  { id: "trash", name: "Trash", x: 1672, y: 958, icon: "trash", play: "world", done: "The kitchen can breathe." },
  { id: "mow", name: "Lawn", x: 700, y: 600, icon: "mower", play: "world", done: "The city can stop writing letters." },
  { id: "vacuum", name: "Floors", x: 1268, y: 915, icon: "vacuum", play: "world", done: "Grandma will find nothing." },
  { id: "dog", name: "Walk Biscuit", x: 760, y: 500, icon: "ball", play: "world", done: "Best part of his day." },
];

export const chore = (id: ChoreId) => CHORES.find((c) => c.id === id)!;
